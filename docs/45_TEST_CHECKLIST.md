# 45. Test Checklist

Run these on the live site after publishing the rules, with a test outlet and a test staff login. Tick each item. Note anything that fails and when.

## Sign-in and access

- [ ] Google sign-in works on desktop and on a phone.
- [ ] A signed-out visitor opening a dashboard page is sent to login.
- [ ] A frozen outlet sees "Account on hold".
- [ ] A staff login link opens the PIN keypad. A wrong PIN is refused. The right PIN signs in.
- [ ] A cashier cannot open Staff Access or Settings.
- [ ] A kitchen staff member sees only the kitchen display.
- [ ] Settings → Your Data & Account → Sign out of every device signs out this device and asks for sign-in again.

## Settings

- [ ] Restaurant Profile saves; the name and phone appear in the sidebar and on a new bill.
- [ ] Public links: Open and Copy work for the online ordering page and the table QR setup.
- [ ] Business preferences save and show "Saved".
- [ ] Setting a cashier discount limit: a cashier cannot discount above it; a manager can.
- [ ] A service charge appears on a new bill as its own line and in the total.
- [ ] Turning off "Show GSTIN on the bill" removes the GSTIN from the next receipt.
- [ ] The bill footer message appears on the receipt and on a thermal print.
- [ ] A UPI ID set in Settings shows a payment QR on the digital receipt and the table bill screen. With no UPI ID, no payment block shows.
- [ ] Download backup gives a JSON file with the outlet's data and no staff PINs.
- [ ] Master reset asks for the 10-second wait and the typed word before it runs.

## Billing

- [ ] A bill adds items, shows the correct total, and prints.
- [ ] GST appears with CGST and SGST when a rate is set; the invoice number increases.
- [ ] Two devices placing sales at the same time get different invoice numbers.
- [ ] A split bill with cash and UPI records both parts; the cash drawer takes only the cash.
- [ ] A coupon applies, counts once, and is refused when expired or used up.
- [ ] A bill for a customer with a number earns points; redeeming points reduces the next bill.
- [ ] Deleting a bill appears in the Z-report's voids.
- [ ] A double tap on Complete Order creates one order.

## Printing

- [ ] Test print from Settings prints at the chosen width.
- [ ] A bill and a KOT print with the right layout.
- [ ] With no printer connected, the browser print dialog opens and a message says so.

## Menu

- [ ] A new outlet with no menu shows an empty dashboard with a Load Sample Menu button. No items appear and disappear.
- [ ] Adding, editing and deleting an item updates the list on a second device.
- [ ] Importing a menu photo with Replace clears the old items and shows the new ones once, with no flicker.
- [ ] An item set to Bar appears on the kitchen display under Bar only.

## Kitchen and floor

- [ ] A new POS order appears on the kitchen display with a chime.
- [ ] Start cooking and Ready to serve move the ticket.
- [ ] The station filter (All, Kitchen, Bar) shows only the right items.
- [ ] A floor table opens a dine-in order for that table.
- [ ] A QR guest order and its bill request show on the floor and the kitchen display.

## Guest ordering (QR and online)

- [ ] Scanning a table QR opens the outlet's own menu and name.
- [ ] A guest's round is priced from the menu. Changing a price in the browser does not change the bill.
- [ ] With table ordering paused, a guest cannot open a new table.
- [ ] The online ordering page shows the outlet name and menu and accepts a test order.
- [ ] With online ordering paused, the page refuses orders with a clear message.
- [ ] With delivery off, the Delivery option is hidden.
- [ ] An order below the minimum is refused with the minimum shown.
- [ ] A burst of more than 10 online orders in 10 minutes from one device is refused with a 429.
- [ ] The test order appears in Ongoing Orders and on the kitchen display.

## Retail

- [ ] Add a product with a barcode; scan it at the POS; the product enters the cart.
- [ ] The product's stock falls after the sale.
- [ ] A purchase with an expiry date raises stock, sets cost, and creates a batch.
- [ ] The Expiry page shows the batch; a write-off reduces stock.
- [ ] A return restores stock and records a cash refund in the drawer.

## Alerts

- [ ] An expiring batch appears in Notifications within the warning days set in Settings.
- [ ] An online order waiting longer than the urgent minutes is shown as urgent.
- [ ] A low-stock product appears in Notifications.

## Reports and growth

- [ ] The Z-report totals match the bills, payments, refunds and alerts for the day.
- [ ] Sales Reports GSTR-1 export shows the outlet's own GSTIN.
- [ ] A campaign saves; Send on WhatsApp opens the chat and marks the recipient sent.
- [ ] Two branch accounts: one links to the other; group figures show; stopping sharing removes access.

## Admin

- [ ] Super admin can change a plan and freeze an outlet; both appear in the Audit Log.
- [ ] A broadcast appears as a banner in an outlet's app.

## Automated

- [ ] `npm test` passes (see [48](48_AUTOMATED_TESTS.md)).
- [ ] `npm run build` passes before the deploy.
