# 44. Runbook: Setup, Deploy and Troubleshooting

## Requirements

- Node.js 22 or newer (`firebase-admin` 14 requires it; the project was built and tested on 22.18).
- npm.
- A Firebase project with Firestore and Google sign-in enabled.
- A Vercel project for hosting (`hfc-billing-software`).

## Environment variables

Set these in the Vercel project settings for production. A local `.env` (copy `.env.example`) is for development only and is never deployed or committed.

| Variable | Used for | Required |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | Firebase in the browser | Yes. The app stops with a clear error if the key or project id is missing. |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Server routes: staff login, online ordering, table ordering pricing, sign-out-everywhere, rate limits | Yes, for those features. Store the whole JSON as one value. Never commit it. |
| `GEMINI_API_KEY`, `GEMINI_API_KEY_1` to `GEMINI_API_KEY_5` | Menu photo import | Only for photo import |
| `RAZOR_PAY_KEY`, `RAZOR_PAY_VALUE_SECRET` (or `RAZOR_PAY_VALUE`) | Razorpay key id and secret | Yes, for billing |
| `RAZORPAY_WEBHOOK_SECRET` | Verifying Razorpay webhooks | Yes, for billing |
| `CRON_SECRET` | The scheduled payment sync | Yes, for the sync |

## Firebase console steps

1. **Authentication → Sign-in method → Google:** enable it and choose a support email.
2. **Authentication → Settings → Authorized domains:** add the site's domain.
3. **Firestore → Rules:** paste the contents of `firestore.rules` and publish. Required after every rules change.
4. **Firestore → TTL policies:** add `rate_limits` on `expires_at`. Recommended.
5. **Project settings → Service accounts:** generate a key only for the server. Put the JSON in `FIREBASE_SERVICE_ACCOUNT_JSON`.

## Local development

```bash
npm ci
npm run dev          # http://localhost:3000
npm run lint         # ESLint
npm test             # unit tests
npx tsc --noEmit     # type check
```

## Deploy

```bash
npm run build                 # must pass
npm test                      # must pass
git add -A && git commit -m "message"
git push origin main
vercel --prod --yes           # deploys to hfc-billing-software.vercel.app
```

Vercel does not publish the Firestore rules. Publish them with `firebase deploy --only firestore:rules` (or in the Firebase console) **after** the app is deployed, because some rules close paths older pages used (staff, returns and receipt writes). After the audit release also run the two data scripts, `scripts/migrate-staff-secrets.mjs` and `scripts/privacy-cleanup.mjs`, before the rules. See [55](55_AUDIT_FIXES_2026-12.md).

## First-time owner setup

1. Open the site and sign in with Google.
2. **Settings → Restaurant Profile:** outlet name, phone, address, FSSAI and GSTIN. Save.
3. **Settings → System Settings:** GST rate, printer width and copies, UPI ID, invoice prefix, service charge, discount limit, online and table ordering switches. Save.
4. **Menu Dashboard:** upload a menu photo, or add dishes. Set each item's station (kitchen or bar).
5. **Floor Plan:** add tables (managers only).
6. **Staff Access:** create login links for cashiers, waiters and kitchen staff.
7. **Products, Suppliers, Coupons, Loyalty:** set up whichever you use.
8. Platform owner only: set `is_super_admin: true` on the user document.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Sign-in fails with "not authorized domain" | Domain missing from Authorized domains | Add the domain |
| Sign-in fails with "provider disabled" | Google sign-in not enabled | Enable it in Authentication |
| Permission errors on save, or data missing on another device | Rules not published, or a rule mismatch | Publish `firestore.rules`; test in the Rules Playground |
| Staff link says the service key is not set | `FIREBASE_SERVICE_ACCOUNT_JSON` missing | Add it and redeploy |
| Staff PIN refused | Wrong PIN, or the staff member is inactive | Check the staff page; regenerate the link if needed |
| Online orders say "not configured" | `FIREBASE_SERVICE_ACCOUNT_JSON` missing | Add it and redeploy |
| Online orders say "paused" or "delivery not available" | Switched off in System Settings | Turn the switch back on |
| Table QR says "table ordering is paused" | Switched off in System Settings | Turn it back on |
| Requests return 429 "Too many requests" | Rate limit reached for that IP or login link | Wait for the window (shown in `Retry-After`) |
| Menu photo says AI not configured | No `GEMINI_API_KEY` on the server | Add it and redeploy |
| Menu photo says could not read right now | Gemini busy or key limit reached | Try again; add more keys |
| Bill prints too narrow or wide | Paper width setting | System Settings → printer width |
| Printer does not connect | Browser is not Chrome or Edge, or the printer is not paired | Pair from Chrome or Edge |
| Invoice numbers repeat across devices | Counter rule not published, or the device was offline | Publish the rules; check the device's connection. An offline device adds a short code to its number so numbers still never repeat |
| A cashier sees "The bill total does not match its items. Refresh the page" | The page was opened before the audit release, or a menu price or GST rate changed | Refresh the page |
| Staff sign-in says the account is paused after the audit release | The migration script has not run | Run `scripts/migrate-staff-secrets.mjs --apply`, or have the owner open Staff Access once |
| Two different outlets' menus or sessions appear mixed | A QR code printed before per-outlet links | Reprint QR codes from the Table QR page |
| Build fails after a dependency change | Node version or lockfile mismatch | Use Node 22; run `npm install` and rebuild |

## Rollback

Vercel keeps previous deployments; promote an earlier one in the Vercel dashboard. For rules, paste an earlier version of `firestore.rules` from git history and publish it. For code, `git revert` the bad commit and deploy.
