// Staff PIN hashing. Server only: these hashes are never sent to a browser.
//
// New PINs are stored as `s1$<salt hex>$<scrypt hex>`: a random per-person salt and a deliberately slow hash.
// A 4-digit PIN is a tiny space, so the slow hash alone is not the defence. The defence is that the hash lives in
// staff_pins/{id}, which no browser can read, and that wrong guesses are locked out (see lib/theft/pinGuard.ts).
//
// Older PINs are a bare sha256 of `${ownerUid}:${pin}`. They still verify, and are upgraded to the format above the
// next time that person signs in with the right PIN.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'crypto';

const SCHEME = 's1';
const KEY_LENGTH = 32;

function scryptAsync(pin: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(pin, salt, KEY_LENGTH, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

export function legacyPinHash(ownerUid: string, pin: string): string {
  return createHash('sha256').update(`${ownerUid}:${pin}`).digest('hex');
}

export function isSecureHash(stored: unknown): stored is string {
  return typeof stored === 'string' && stored.startsWith(`${SCHEME}$`);
}

export async function hashPinSecure(pin: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(pin, salt);
  return `${SCHEME}$${salt.toString('hex')}$${key.toString('hex')}`;
}

function sameBytes(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

// True when `pin` matches a stored hash in either format. Compares in constant time.
export async function verifyPin(stored: unknown, ownerUid: string, pin: string): Promise<boolean> {
  if (typeof stored !== 'string' || !stored) return false;
  if (isSecureHash(stored)) {
    const [, saltHex, keyHex] = stored.split('$');
    if (!saltHex || !keyHex) return false;
    const key = await scryptAsync(pin, Buffer.from(saltHex, 'hex'));
    return sameBytes(key, Buffer.from(keyHex, 'hex'));
  }
  return sameBytes(Buffer.from(legacyPinHash(ownerUid, pin)), Buffer.from(stored));
}

// A staff login link code: 24 hex characters from the system random source.
export function newLoginCode(): string {
  return randomBytes(12).toString('hex');
}
