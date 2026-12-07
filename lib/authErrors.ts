const MESSAGES: Record<string, string> = {
  'auth/unauthorized-domain':
    'This website domain is not authorized in Firebase. Add it in Firebase Console > Authentication > Settings > Authorized domains.',
  'auth/operation-not-allowed':
    'Google sign-in is disabled for this Firebase project. Go to Firebase Console > Authentication > Sign-in method, enable Google, and select a Project Support Email.',
  'auth/configuration-not-found':
    'Firebase Authentication is not set up for this project yet. Enable Authentication and the Google provider in Firebase Console.',
  'auth/popup-blocked':
    'Your browser blocked the sign-in popup. Please allow popups for this site or try redirect sign-in.',
  'auth/popup-closed-by-user':
    'The Google sign-in window was closed before finishing. Please try again.',
  'auth/network-request-failed':
    'Network error while contacting Google. Check your internet connection and try again.',
  'auth/invalid-api-key':
    'Invalid Firebase API Key. Please verify NEXT_PUBLIC_FIREBASE_API_KEY in your .env file.',
  'auth/app-not-authorized':
    'This app is not authorized to use Firebase Authentication with the provided API key.',
};

export function describeAuthError(err: unknown): string {
  if (!err) return 'An unknown authentication error occurred.';
  
  const code = (err as { code?: string })?.code;
  const msg = (err as { message?: string })?.message;

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  if (code === 'auth/unauthorized-domain') {
    return `Domain "${currentHost}" is not authorized in Firebase. Add "${currentHost}" in Firebase Console > Authentication > Settings > Authorized domains. (auth/unauthorized-domain)`;
  }
  
  if (code && MESSAGES[code]) {
    return `${MESSAGES[code]} (${code})`;
  }
  
  if (code) {
    return `Google sign-in failed [${code}]: ${msg || 'Please check your Firebase Console authentication settings.'}`;
  }

  if (msg) {
    return `Google sign-in failed: ${msg}`;
  }

  return 'Google sign-in failed. Please check your browser console and Firebase Console configuration.';
}

