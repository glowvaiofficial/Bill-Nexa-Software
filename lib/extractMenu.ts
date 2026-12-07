import { auth } from '@/lib/firebase';

// Thrown specifically when the server has confirmed the photo is not a menu at all (a person,
// an unrelated object, some other document...), as opposed to a blurry or unreadable menu photo.
// The menu dashboard shows a dedicated screen for this, not the usual toast.
export class InvalidMenuPhotoError extends Error {
  reason?: string;
  constructor(message: string, reason?: string) {
    super(message);
    this.name = 'InvalidMenuPhotoError';
    this.reason = reason;
  }
}

async function convertHeicFile(file: File): Promise<File> {
  const isHeic = /image\/(?:heic|heif)(?:-sequence)?/i.test(file.type) || /\.(?:heic|heif)$/i.test(file.name);
  if (!isHeic) return file;

  try {
    const heic2any = (await import('heic2any')).default;
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    return new File([blob], file.name.replace(/\.(?:heic|heif)$/i, '.jpg'), {
      type: 'image/jpeg',
      lastModified: file.lastModified,
    });
  } catch {
    throw new Error('This HEIC photo could not be opened. Please choose another photo or export it as JPEG.');
  }
}

async function resizeImageFile(file: File, maxDimension = 1400, quality = 0.85): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          const mimeType = file.type.toLowerCase() || "image/jpeg";
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
            return reject(new Error('This photo format could not be opened. Please upload a JPEG, PNG, WebP, or HEIC photo.'));
          }
          const raw = event.target?.result as string;
          return resolve({
            base64: raw.split(",")[1],
            mimeType,
          });
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        resolve({
          base64: dataUrl.split(",")[1],
          mimeType: "image/jpeg",
        });
      };

      img.onerror = () => {
        reject(new Error('This photo format could not be opened. Please upload a JPEG, PNG, WebP, or HEIC photo.'));
      };

      img.src = event.target?.result as string;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function extractMenuFromImage(file: File) {
  // Compress & resize high-resolution mobile camera photo to avoid payload body limits
  const convertedFile = await convertHeicFile(file);
  const { base64, mimeType } = await resizeImageFile(convertedFile, 1400, 0.85);

  // The route requires a real sign-in now (it used to accept any request with no auth at all).
  const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
  if (!idToken) {
    throw new Error('Sign in again to use the menu photo reader.');
  }

  let response: Response;
  try {
    response = await fetch("/api/extract-menu", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ imageBase64: base64, mimeType }),
    });
  } catch {
    throw new Error("Could not reach the menu reader. Check your internet connection and try again.");
  }

  const result = await response.json().catch(() => ({} as any));
  if (!response.ok || !result.success) {
    if (result.invalid_menu) {
      throw new InvalidMenuPhotoError(
        result.error || "This doesn't look like a food menu. Please upload a photo of your restaurant's own menu.",
        result.reason
      );
    }
    throw new Error(result.error || `Menu reading failed (HTTP ${response.status}). Please try again.`);
  }
  if (!result.data?.categories?.length) {
    throw new Error("No dishes were found in this photo. Use a brighter, straight-on photo of the menu card.");
  }
  return result.data;
}
