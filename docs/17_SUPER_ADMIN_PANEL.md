# 17. Super Admin Directory (`/admin2006`)

## Overview

The platform owner's control panel. One page, `app/admin2006/page.tsx`, gives cross-outlet visibility: every outlet's account details, subscription plan and basic figures. The panel is described in [22](22_SUPER_ADMIN_PANEL_UPGRADE.md), which covers the tabs and actions.

## Access control

Access requires both:

1. A signed-in Firebase Auth user (Google sign-in, the same as the rest of the app).
2. That user's `users/{uid}` document has `is_super_admin: true`.

The page checks both. The rules check the second one too: reading the outlet directory (the `users` collection's `list` operation) is allowed only for `is_super_admin == true`, so a client that skipped the page's own check would still be refused by the database.

**Setup:** there is no screen that grants `is_super_admin`. Set it by hand on your own `users/{uid}` document in the Firebase console, after your first Google sign-in. This is deliberate: nothing inside the app can grant it.

**Not a security boundary:** the route path (`/admin2006`) is not secret, and the route is not a PIN. The old client-side PIN (`2006`) has been removed. It was checked in the browser and could be bypassed.

## Metrics

1. **Total outlets:** the count of outlet documents.
2. **Paid, expired and trial counts:** from each outlet's `plan`, `subscription_status` and `subscription_expires_at`.
3. **Network orders and revenue:** totals from the order data the admin can read.

The "cashiers online" figure was removed. It depended on a browser-local key and did not measure real users across outlets.

## Management actions

- **Plan switching and trial overrides:** writes `plan`, `subscription_status`, `subscription_expires_at` and `menu_limit` on the outlet's document.
- **Freeze or unfreeze:** toggles `is_frozen`. A frozen outlet sees "Account on hold".
- **Outlet search and filter:** on the loaded outlet list.
- **Switch workspace (impersonation):** not available. It would need a server-issued token for the outlet's uid. The button explains this.

## Security model

- Protected by Firebase Auth and the `is_super_admin` flag, checked in the page and in `firestore.rules`.
- The route is not protected by obscurity or a PIN. The proxy (`proxy.ts`) passes requests through; the real checks are in the page and the rules. See [18](18_MULTITENANT_AUTH_AND_SECURITY.md) and [21](21_SECURITY_AND_RULES.md).
