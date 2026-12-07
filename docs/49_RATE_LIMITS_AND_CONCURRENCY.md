# 49. Rate Limits and Concurrency

This page explains the server-side limits on public endpoints and the transactions that keep shared numbers correct across devices.

## Rate limits

Source: [lib/rateLimit.ts](../lib/rateLimit.ts).

- A fixed-window counter is stored in Firestore under `rate_limits`, so every serverless instance shares it. The key is `{bucket}_{hash of ip|extra}`.
- Limits when the window is full: the route returns **429** with a `Retry-After` header and the message "Too many requests".
- `clientIp` reads the first address in `x-forwarded-for`.
- If the admin SDK is not configured (missing `FIREBASE_SERVICE_ACCOUNT_JSON`), the limiter **fails open**, so table ordering keeps working. Staff login and revoke-sessions fail closed on their own without the key.

| Route | Bucket | Limit |
|---|---|---|
| `staff-login` (per IP) | `staff_ip` | 30 per 15 minutes |
| `staff-login` (per login link) | `staff_code` | 10 per 15 minutes |
| `online-order` | `online_order` | 10 per 10 minutes per IP |
| `table/*` (all five routes) | `table` | 60 per minute per IP |
| `revoke-sessions` | `revoke_sessions` | 5 per hour per IP |

**Setup:** add a TTL policy on `rate_limits.expires_at` in the Firebase console (Firestore → TTL policies). Without it, old counter documents stay in the database. They do no harm, but they accumulate.

## Server-side pricing

- Online orders: `app/api/online-order` loads the outlet's menu with the admin SDK, prices each line from it, and computes the total. The browser's prices are not used. Items marked unavailable are refused with 409.
- QR table orders: `app/api/table/add-items` does the same for each round. It also checks that each item belongs to the outlet and that the quantity is between 1 and 50.

## Transactions

Shared numbers use Firestore transactions, so two devices cannot take the same value.

| What | Where | How |
|---|---|---|
| Invoice numbers | `lib/store.tsx` `allocateInvoiceSeq` | One counter per outlet at `counters/{uid}_invoice`. Starts from the highest invoice already used on the device. |
| Batch stock on sale | `takeStock` | Each batch is read and reduced inside its own transaction, earliest expiry first. |
| Raw material stock on sale | `takeStock` | Same pattern on `raw_materials.quantity`, rounded to two decimals. |

**Invoice fallback:** if the counter cannot answer within 5 seconds (for example offline), the sale still completes and uses the device's count. Two devices working offline at the same time could then number bills the same. Offline mode is not built; see [43](43_OPEN_ITEMS.md).

**Double tap:** the place-order screen ignores a second checkout while the first is saving.

## Known limits

- Coupon use caps are checked against the device's copy of the coupon. Two tills racing for the last use can both pass. Coupon counts themselves are updated with an atomic increment.
- Product stock uses an atomic increment without a floor, so stock can go negative if sold faster than it is recorded.
- Loyalty points use an atomic increment; the redemption check reads the device's copy.

## Rules that support this

- `counters`: readable and writable by the outlet only.
- `rate_limits`: no client access; only the admin SDK writes it.
- `orders` and `kitchen_tickets`: guests may create only `qr_order` records. Online orders use the server route, so the browser cannot set the total.

## Testing

- Unit tests (`npm test`) cover coupon rules and PIN hashing. They do not run the transactions.
- Live checks are in [45](45_TEST_CHECKLIST.md): place two sales on two devices and confirm the invoice numbers differ; send a burst of online orders and confirm a 429.
