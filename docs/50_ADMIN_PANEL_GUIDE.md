# Admin guide

The admin panel is for Vyapar Deepam super admins. It shows every outlet's data for monitoring. It never opens an outlet's workspace.

Sign in at `/admin2006` with a super admin's Google account. The panel signs out after the idle time set in **Security**.

## Navigation

On a computer, the left sidebar lists the tabs. On a phone, use the menu button at the top right.

| Tab | What it shows |
|---|---|
| Outlets Directory | Every outlet, with search and filters: All, Google accounts, Online accounts, Paid, Expired, Free plan |
| Platform Analytics | Platform-wide figures |
| Terminal ESC/POS Controls | Printer and terminal checks |
| Global Broadcast | A message shown to every signed-in outlet |
| Payments | Every payment attempt, live, with totals, failed tries, reasons and the last automatic sync |
| Security | Rate limits, admin session timeout, sign out everywhere |
| Subscriptions | Every outlet's plan, price, payment status and dates; filters: All outlets, Pending, Paid, Free plan |
| Audit Log | Every admin action, with who did it, when and why |
| CSV Data Export | Outlet data as CSV |

## Outlets Directory

- Each row shows the outlet, owner, status (online or offline), orders and revenue, and the plan badge.
- **Details** opens the outlet's panel. It shows the plan and billing dates, payment status, last payment, total paid, the outlet's full account data, and the billing overrides.
- Press **Escape** or click outside the panel to close it.

## Billing overrides (from an outlet's panel)

Every override needs a reason of at least three characters, and is written to the Audit Log.

- **Sync from Razorpay:** pulls the latest payments for that outlet.
- **Extend trial:** adds days to the trial. Choose the number of days first.
- **Extend paid period:** adds days to the paid period.
- **Grant monthly / yearly:** gives a paid period with no payment. It's recorded as a manual grant.
- **Lock now:** ends access immediately.

## Payments

- **Waiting:** payments the owner has started and not finished. They're checked every minute while this tab is open.
- **Paid, all time:** the total of successful payments.
- **Failed attempts:** how many card or UPI attempts failed, with the last reason.
- **Sync now:** checks every open payment at once.
- Filter by status: Waiting, Partly paid, Paid, Expired, Cancelled.

## Subscriptions

- **Collected through Razorpay:** the total of successful payments.
- **Monthly recurring:** what paid, active outlets pay per month.
- **Waiting for payment:** outlets with a payment in progress.
- Each row has **Sync** and **Details**.

## Security

- **Rate limits:** how many times each billing action can run per visitor in a time window. Save to apply.
- **Admin sessions:** the idle sign-out time, from 5 to 480 minutes.
- **Sign out everywhere:** signs out this admin account on every device, including this one.

## Routine

1. Check Payments for waiting payments older than a day.
2. Check Subscriptions for pending outlets.
3. Read the Audit Log after any override.
4. Export CSV for records each month.
