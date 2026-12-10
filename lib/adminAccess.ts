// Who may open the super admin panel (/admin2006). Only these Google accounts are ever promoted to super admin
// from the browser. firestore.rules holds the same list (isBootstrapSuperAdminEmail): to add someone, change both.
export const ADMIN_EMAILS = ['sathveek12345@gmail.com', 'signalglowtrader@gmail.com'] as const;

export function isAdminEmail(email?: string | null): boolean {
  return !!email && (ADMIN_EMAILS as readonly string[]).includes(email.toLowerCase());
}
