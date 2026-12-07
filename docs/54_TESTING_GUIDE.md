# Testing

## 1. Automated checks (run before every deploy)

```bash
npm run lint          # ESLint (errors fail; warnings are a backlog)
npx tsc --noEmit      # types
npm test              # unit tests (vitest), about 230 tests
npx next build        # production build
```

Unit tests cover the bill and refund maths, sales reports and the GSTR-1 draft, PIN hashing, printing layout, receipts, staff roles, outlet profile rules, billing access and status rules, prepaid pricing and period extension, payment-return signatures, and table tokens. Rules and route tests run in the Firebase emulators; see [48](48_AUTOMATED_TESTS.md).

## 2. Live checks

These run against the live site and the live Razorpay account, using temporary accounts that are removed at the end. They need the `.env` file and the Playwright browser (installed with the project).

| Check | What it proves |
|---|---|
| Payment amounts for 1, 3, 6 and 12 months | Razorpay records the right amount for each option |
| Cancel a waiting payment | The owner's cancel closes the link on Razorpay and the record |
| Payment outcomes (create, cancel, return, scheduled sync, admin sync) | Every outcome is recorded correctly |
| Trial, pop-up and admin override | Trial starts at registration; the pop-up shows; admin overrides need a reason |
| Closed outlet refuses orders | Expired outlets refuse new customer orders and reopen when extended |
| Guest table flow | Opening, adding items and requesting a bill work; wrong tokens are refused; the stored record holds no usable token |
| Security probe | Protected routes refuse anonymous calls; protected collections refuse anonymous lists |
| Full-screen audit | Every public, workspace and admin page loads at desktop and phone widths |

Keep test runs small: each creates real records in production and cleans them up.

## 3. Manual checks

Some things need a real person and a real device:

- A real payment (₹499 or any amount) from the Billing page, and the outcome in the Payments tab.
- A failed card or UPI attempt, to see the reason and the continue link.
- Printing a bill and a kitchen ticket on the thermal printer.
- Mobile layouts on a physical phone, for the screens you use most.

## 4. Adding a check

Put the script in a scratch folder outside the repository, use a disposable outlet, and delete everything it creates. Add a line to the table above when it becomes part of the routine.
