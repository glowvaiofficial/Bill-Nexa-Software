# 15. Settings

## Where it lives

- Page: [app/settings/page.tsx](../app/settings/page.tsx)
- Business preferences card: [components/settings/BusinessSettings.tsx](../components/settings/BusinessSettings.tsx)
- Data and account card: [components/settings/AccountSafety.tsx](../components/settings/AccountSafety.tsx)
- Sign-out-everywhere route: [app/api/revoke-sessions](../app/api/revoke-sessions/route.ts)

## Layout

The page has two areas, chosen with the tabs at the top.

| Area | Who sees it | Contents |
|---|---|---|
| **Restaurant Profile** | Owner and manager | Outlet details, public links, branches |
| **System Settings** | Owner and manager (staff are sent away) | Tax and printer, business preferences, your data and account, reset tools |

**Save All Settings** sits below both areas and saves the profile and GST fields. The business preferences and the data card save on their own buttons.

## Restaurant Profile

- **Outlet details:** restaurant name (bill header), phone, address, FSSAI number, GSTIN. Saved to the outlet's `users` document and its `public_outlets` document, so the sidebar, receipts and public pages all show the same details.
- **Your public links:** the online ordering page (`/order/<outlet id>`) and the table QR setup page (`/table-qr`), each with Open and Copy buttons. Both can be paused in System Settings.
- **Branches:** the owner's list of outlet variants. This list is kept in the browser only. Switching branch from it is not active. Multi-branch reporting is described in [42](42_MULTI_BRANCH.md).

## System Settings

### Tax and printer

- **Default GST rate (%):** added on top of menu prices. The bill shows CGST and SGST as halves. Default 0.
- **Thermal printer:** paper width (58, 72 or 80 mm), copies per bill, Bluetooth or USB pairing, test print. The width is saved per browser.
- Receipt font and size.

### Business preferences

| Group | Setting | Effect |
|---|---|---|
| Billing controls | Cashier discount limit (%) | Cashiers and waiters cannot discount above it. Owners and managers are not limited. Blank means no limit. Enforced in the POS screen. |
| Billing controls | Service charge (%) | Added to every bill as its own line. 0 turns it off. |
| Billing controls | Show GSTIN on the bill | Turns the GSTIN line on or off on receipts and ESC/POS prints. |
| Billing controls | Bill footer message (up to 120 characters) | Replaces the "Thank you" line on receipts and thermal prints. |
| Payments | UPI ID | Bills and the table bill screen show a scan-to-pay QR for it. Blank means no payment code is shown. |
| Loyalty and invoices | Invoice prefix | Bills are numbered `PREFIX-00001`. |
| Loyalty and invoices | Points per ₹100, value of one point | Loyalty earning and redemption on the POS. |
| Online ordering and table QR | Accept online orders | Off pauses the public order page. The server refuses new orders. |
| Online ordering and table QR | Offer delivery | Off hides delivery on the public page and refuses delivery orders. |
| Online ordering and table QR | Table QR ordering | Off stops guests from opening a new table. |
| Online ordering and table QR | Minimum online order (₹) | The server refuses smaller orders. |
| Alerts | Expiry warning (days ahead) | Used by Notifications for expiring batches. |
| Alerts | Urgent online order (minutes) | An online order waiting longer than this is marked urgent in Notifications. |

Business preferences save billing, loyalty and alert values to the owner's `users` document, and the online, table QR and UPI values to the `public_outlets` document, because the public pages and API read those without signing in.

### Your data and account (owner only)

- **Download backup:** a JSON file with the outlet's orders, menu, customers, stock, expenses, loyalty, campaigns and related records. Staff records are left out because they hold PIN hashes. If a collection cannot be read, the file names it.
- **Sign out of every device:** revokes the owner's sign-in everywhere, including this device. Staff logins are not affected; turn them off on the staff page.

### Reset tools

- **Granular resets:** clear one area without touching the rest (dashboard sales and orders, menu cards, table sessions, item stock, due customers, cash drawer, order history).
- **Master reset:** wipes the outlet's business data. It needs a 10-second wait and the typed words `RESET` or `RESET WORKSPACE`. Download a backup first; the reset cannot be undone.

## Not in Settings yet

Listed in [43 Open Items](43_OPEN_ITEMS.md): manager PIN for voids and refunds, cash float and variance rules, timezone and day-end time, staff PIN reset from settings, price-includes-GST choice.
