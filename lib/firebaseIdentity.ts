export interface FirebaseIdentityClaims {
  email_verified?: unknown;
  firebase?: { sign_in_provider?: unknown };
  owner_id?: unknown;
  staff_id?: unknown;
}

export type FirebaseIdentityKind = 'google_owner' | 'staff' | 'denied';

export function firebaseIdentityKind(claims: FirebaseIdentityClaims): FirebaseIdentityKind {
  if (typeof claims.owner_id === 'string' && claims.owner_id && typeof claims.staff_id === 'string' && claims.staff_id) {
    return 'staff';
  }

  if (
    claims.owner_id == null &&
    claims.staff_id == null &&
    claims.email_verified === true &&
    claims.firebase?.sign_in_provider === 'google.com'
  ) {
    return 'google_owner';
  }

  return 'denied';
}
