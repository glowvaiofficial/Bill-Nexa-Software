# Operations

## 1. Environment variables

Local work reads `.env`. Production reads Vercel's Production environment. Keep both in step, and never commit `.env`.

| Name | Purpose | Notes |
|---|---|---|
| `NEXT_PUBLIC_FIREBASE_*` | Firebase web configuration | Public by design |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Server database and auth | Secret |
| `RAZOR_PAY_KEY` | Razorpay key id | Public-ish; not a secret on its own |
| `RAZOR_PAY_VALUE_SECRET` | Razorpay key secret | Secret. The app also accepts `RAZOR_PAY_VALUE`. |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook signature check | Secret |
| `CRON_SECRET` | Scheduled sync | Secret; must match the GitHub repository secret |
| `GEMINI_API_KEY`, `GEMINI_API_KEY_1` to `_5` | Menu photo import | Secret |
| `GROQ_API_KEY*`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_*` | Not used by the code any more. Remove them from Vercel and your `.env`, and rotate the secrets if they were ever shared | Remove |

Never add a secret with the `NEXT_PUBLIC_` prefix: those values are sent to every browser.

## 2. Deploying

```bash
npx tsc --noEmit && npm test && npx next build   # must pass
git push origin main                             # GitHub
vercel --prod --yes                              # production (Vercel deployment)
firebase deploy --only firestore:rules --project hfc-billing-software   # when rules change
firebase deploy --only firestore:indexes --project hfc-billing-software # when indexes change
```

Deploy the app before the rules when a change adds a route the app needs. Deploy the rules before the app when a change tightens access.

## 3. Schedules

| Schedule | Where | What it does |
|---|---|---|
| Every five minutes | GitHub Actions (`.github/workflows/payment-sync.yml`) | Checks every open payment with Razorpay |
| Daily at 03:00 | Vercel cron (`vercel.json`) | Same check; the free plan allows only daily jobs |

Each run records its time, source and result in `system/payments_sweep`, which the admin Payments tab shows.

## 4. Webhooks

Razorpay → Webhooks → `https://<your-vercel-domain>/api/billing/razorpay-webhook`. Events and secret: see BILLING_SETUP.md. A signature mismatch returns 400 and records nothing, so check the delivery log in Razorpay if payments don't appear.

## 5. Rate limits

Defaults are in `lib/rateLimits.ts`. The super admin can change them in **Admin → Security**. Changes apply within a minute. The limits cover starting a payment, status checks, the return page and admin billing changes.

## 6. Sessions

- **Admin:** signs out after the configured idle time (default 30 minutes, set in Admin → Security).
- **Sign out everywhere:** Admin → Security revokes all sessions of the admin account.
- **Owners:** Settings → Account safety can sign out every device.

## 7. Indexes and rules

- `firestore.rules` is the source of truth for database access. Test rule changes with the live checks in 54_TESTING_GUIDE.md before deploying.
- `firestore.indexes.json` lists the composite indexes. Add an index when a query fails with a "requires an index" error.

## 8. Backups

Owners download their own data from Settings → Account safety. Super admins export outlet data from the admin panel (Backup JSON) and CSV from the export tab.

## 9. Routine checks

- Admin → Payments: waiting payments older than a day should be checked, and expired or cancelled ones are normal.
- Admin → Subscriptions: "Pending" outlets with a waiting payment may need a status check.
- Vercel and GitHub: the schedules should show recent successful runs.
