# Billing setup (Razorpay, prepaid months)

How owners pay, how each payment is recorded, and what to configure in Razorpay and on the servers.

## 1. The model

- **Free trial:** 7 days from account registration. No card needed.
- **Paid:** the owner pays once for 1, 3, 6 or 12 months. Prices: ₹499 per month, ₹1,497 for 3 months, ₹2,994 for 6 months, ₹4,999 for 12 months.
- **Extension:** a payment extends the paid period from its current end (or from now, if it has ended). Paying early loses no time.
- **No autopay.** Nothing is charged again until the owner pays again.
- **Expiry:** when the paid period ends, the outlet locks until the next payment. Trial end without payment locks the outlet the same way.

## 2. The flow

1. Owner opens **Billing plan** and chooses months. The server creates a Razorpay **payment link** (amount = months × ₹499, or ₹4,999 for 12 months), stores a `billing_payments` record with status `created`, and returns the link.
2. The owner pays on Razorpay's page. Razorpay returns them to `/billing`, with the payment details in the URL.
3. The page sends those details to `/api/billing/payment-return`. The server checks Razorpay's signature, checks that the payment belongs to this owner, and reads the link's status from Razorpay.
4. If Razorpay says the link is paid, the server extends the period once, writes a ledger row (`billing_ledger`, type `invoice.paid`), and updates the outlet's totals. The owner is taken into the POS.

Razorpay's webhooks and the scheduled sync run the same sync, so the outcome can't differ depending on which runs first, and a repeat never extends the period twice.

## 3. Payment outcomes

| Outcome | Recorded as | What the owner sees | Access |
|---|---|---|---|
| Paid | `paid` | "Payment successful", then the POS | Period extended |
| Failed attempt | `created`, with the failed-try count and reason | "Your last attempt did not go through: …" and a continue link | Unchanged |
| Partly paid | `partial` | "Partly paid. The rest is still due." | Unchanged until the full amount is paid |
| Cancelled by the owner | `cancelled` | "Cancelled. Nothing was charged." | Unchanged |
| Cancelled on Razorpay | `cancelled` | As above | Unchanged |
| Link expired (2 days) | `expired` | "Link expired. Choose the months again." | Unchanged |

A payment is pending while a `created` or `partial` record exists. Its status is checked with Razorpay every minute while the admin panel is open, every 10 seconds on the owner's Billing page while it's open, on every webhook, and every five minutes by the scheduled job.

## 4. Environment variables

Set in `.env` for local work and in Vercel (Production) for the live site. Values are never in code or docs.

| Name | Used for | Where |
|---|---|---|
| `RAZOR_PAY_KEY` | Razorpay key id | Server |
| `RAZOR_PAY_VALUE_SECRET` (or `RAZOR_PAY_VALUE`) | Razorpay key secret | Server only |
| `RAZORPAY_WEBHOOK_SECRET` | Verifying webhook signatures | Server only |
| `CRON_SECRET` | Authorising the scheduled sync | Server only |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Server database access | Server only |

## 5. Razorpay dashboard: webhook

**Razorpay Dashboard → Settings → Webhooks → Add New Webhook**

- **URL:** `https://<your-vercel-domain>/api/billing/razorpay-webhook`
- **Secret:** the value of `RAZORPAY_WEBHOOK_SECRET` (copy it exactly)
- **Events:** `payment_link.paid`, `payment_link.partially_paid`, `payment_link.expired`, `payment_link.cancelled`, `payment.failed`, `invoice.paid`, and the `subscription.*` events if legacy subscriptions are still in use.

Razorpay signs every call with the secret. The app refuses unsigned or wrongly signed calls, and records each event once so retries are harmless.

## 6. Scheduled sync

- **GitHub Actions** (`.github/workflows/payment-sync.yml`) calls `/api/billing/cron-sync` every five minutes with `CRON_SECRET`. The repository needs the same value as its `CRON_SECRET` secret.
- **Vercel** (`vercel.json`) runs the same route daily, because the free plan allows one scheduled job per day.

## 7. Money and records

- `billing_payments/{reference}`: one record per payment attempt, with months, amount, status, the Razorpay link id, failed tries and the last reason. Owners read their own; super admins read all. Only the server writes.
- `billing_ledger`: one row per paid invoice (`invoice.paid`) and per subscription event. Owners read their own.
- The outlet's totals (`last_paid_at`, `paid_total_paise`) come from the ledger, so repeated syncs never double count.

## 8. Testing

See 54_TESTING_GUIDE.md. Payments use live Razorpay keys, so every real payment is a real charge.

## 9. Legacy subscriptions

Before the prepaid model, outlets could start a recurring Razorpay subscription. Those routes (`/api/billing/subscribe`, `/api/billing/verify`, and the `subscription.*` webhook branch) still exist so existing records stay consistent. The owner screens no longer offer them.

## Payments now run on Cashfree

One-time prepaid payments (1, 3, 6 or 12 months) are created as Cashfree Payment Links (`lib/cashfree.ts`, `lib/billingPrepaid.ts`).

- Environment: `CASHFREE_APP_ID`, `CASHFREE_SECRET_KEY` (production). Set `CASHFREE_ENV=sandbox` to use test keys.
- Webhook: in the Cashfree dashboard (Developers, Webhooks) add `https://<your-domain>/api/billing/cashfree-webhook`. It is signed with the same secret key. The server never trusts the event body: it reads the payment link back from Cashfree before extending a plan.
- The return page is `/billing?ref=<reference>`; the server confirms the payment with Cashfree before anything is applied.
- The old Razorpay subscription routes remain in the code but are unused.
