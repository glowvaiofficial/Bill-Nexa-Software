# 18. Multi-Tenant Architecture & Authentication System

## 🏢 Multi-Tenant Data Isolation

The HFC Billing Software platform is a multi-tenant SaaS: each restaurant outlet is one Firebase Auth user (`uid`), and its data is scoped by an `owner_id` field equal to that `uid` on every document it owns.

- **Workspace Data Scope**: orders, cash drawer entries, due-customer khata, and the menu catalog (`menu_items` / `menu_categories`) all carry `owner_id` and are both queried and rule-enforced against it. See [`firestore.rules`](../firestore.rules) and docs/01.
- **Cloud-scoped:** raw materials, expenses, employees, khata customers and manual cash entries are stored in the cloud under the outlet, alongside orders and menu. Offline use is not supported (see [43](43_OPEN_ITEMS.md)). Settings are stored in the outlet's own documents.
- **The enforcement layer is Firestore rules, not the UI.** Any client-side check (route guards, page gates) is a convenience; a request that doesn't carry the right `request.auth.uid` is rejected by Firestore itself regardless of what called it.

---

## 🔒 Authentication

### Google Sign-In only (Firebase Auth)
- `lib/firebase.ts` exports `signInWithPopup(auth, googleProvider)`, used identically by `app/login/page.tsx` and `app/register/page.tsx` — signing up **is** signing in with Google; there is no separate registration step. The first sign-in auto-creates a `users/{uid}` Firestore profile (owner name, restaurant name, default plan) in `lib/store.tsx`.
- **There used to be two other auth paths, both removed:**
  1. A parallel **NextAuth.js** Google OAuth session, entirely separate from Firebase Auth. Firestore security rules check `request.auth`, which is the *Firebase* Auth identity — a NextAuth-only session was invisible to Firestore rules, which is exactly why the old rules had to be wide open (`allow read, write: if true`) to function at all.
  2. A **fake local login** (`app/login/page.tsx`, pre-rewrite): checked `localStorage.hfc_registered_users` with a plaintext password comparison, and silently created a logged-in session for *any* email with no matching account — zero real verification.
- Both are gone. `components/providers/SessionProvider.tsx`, `lib/auth.ts`, `types/next-auth.d.ts`, and the `app/api/auth/[...nextauth]` route are now inert one-line stubs (kept because this environment can't delete files; safe to delete by hand).

### Session & route guarding
- `components/layout/AppShell.tsx` watches `onAuthStateChanged` via `lib/store.tsx`'s `currentUser`, and redirects a signed-out visitor on a non-public route to `/login`. This is UX only.
- There is **no server-verified session cookie** for Firebase Auth in this app (that would need a Firebase Admin SDK service account to mint/verify one), so `proxy.ts` (Next 16's name for middleware) cannot itself distinguish a logged-in request from a logged-out one. It passes every request through and says so in a comment. The actual data-access boundary is Firestore rules, which are enforced regardless of what any page or middleware does.

---

## 🛡️ Production Firestore Security Rules

See the full current file at [`firestore.rules`](../firestore.rules) (reproduced in docs/01). Summary:

| Collection | Read | Write |
|---|---|---|
| `users/{uid}` | self or super-admin | self or super-admin; **list** (e.g. the super-admin outlet directory) requires `is_super_admin` |
| `orders` | owner or super-admin | create: the owner's own session, or the server; update: status and payment fields only for staff; delete: owner only. No unauthenticated create |
| `cash_drawer`, `customers` | owner or super-admin | owner-stamped create; owner/super-admin update/delete |
| `menu_items`, `menu_categories` | owner and staff of that outlet (guests use `app/api/public-menu`) | owner or manager |
| `table_sessions`, `receipts` | by id only (no listing) | the server (guests) or the outlet; receipts need a random 32-hex id |
| everything else | denied | denied |

**Rotate this if you haven't already**: `lib/auth.ts` used to contain a hardcoded `NEXTAUTH_SECRET` and Google OAuth client secret as fallback literals, committed to source. They're removed from the code now, but if this repo's git history is public or was ever shared, treat those two values as burned and rotate them in Google Cloud Console / wherever `NEXTAUTH_SECRET` was generated.
