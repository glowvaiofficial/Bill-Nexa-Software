# 46. Permissions Matrix

Who can do what. "Yes" means both the page (the sidebar and the page guard, from `ROLE_PAGES` in [lib/staff.ts](../lib/staff.ts)) and the database rules (from [firestore.rules](../firestore.rules)) allow it. "Read" means the page or data can be seen but not changed.

| Action | Owner | Manager | Cashier | Waiter | Kitchen | Guest | Super admin |
|---|---|---|---|---|---|---|---|
| Dashboard | Yes | Yes | Yes | No | No | No | No |
| Take a POS order (dishes) | Yes | Yes | Yes | Yes | No | Online or QR | No |
| Scan retail products at the POS | Yes | Yes | Yes | Yes | No | No | No |
| Apply a coupon | Yes | Yes | Yes | Yes | No | No | No |
| Create or pause a coupon | Yes | Yes | No | No | No | No | No |
| Earn and redeem loyalty points | Yes | Yes | Yes | Yes | No | No | No |
| Discount above the cashier limit | Yes | Yes | No | No | No | No | No |
| Floor plan (view and open a table) | Yes | Yes | Yes | Yes | No | No | No |
| Floor plan (add or remove tables) | Yes | Yes | No | No | No | No | No |
| Ongoing orders (view, mark served, cancel) | Yes | Yes | Yes | Yes | No | No | No |
| Order history (view, reprint) | Yes | Yes | Yes | No | No | No | No |
| Kitchen display | Yes | Yes | No | No | Yes | No | No |
| Table QR setup and table view | Yes | Yes | No | Yes | No | No | No |
| Products catalogue (add, edit, delete) | Yes | Yes | No | No | No | No | No |
| Items and dish stock | Yes | Yes | No | No | No | No | No |
| Raw materials | Yes | Yes | No | No | No | No | No |
| Purchases and suppliers | Yes | Yes | No | No | No | No | No |
| Returns and refunds (server checks the role permission) | Yes | Yes | Yes | No | No | No | No |
| Expiry (view, write off) | Yes | Yes | No | No | No | No | No |
| Z-report | Yes | Yes | No | No | No | No | No |
| Close a shift (cash count) | Yes | Yes | Yes | No | No | No | No |
| Cash drawer | Yes | Yes | Yes | No | No | No | No |
| Khata (due customers) | Yes | Yes | Yes | No | No | No | No |
| Expenses | Yes | Yes | No | No | No | No | No |
| Employees (add, edit, remove) | Yes | Yes | No | No | No | No | No |
| Menu (add, edit, delete) | Yes | Yes | No | No | No | Read (public menu) | No |
| Sales reports and GSTR-1 export | Yes | Yes | No | No | No | No | No |
| Staff access (links and PINs): owner's own Google session only | Yes | No | No | No | No | No | No |
| Settings (Restaurant Profile and System Settings); resets and UPI / GSTIN are owner-only | Yes | Yes | No | No | No | No | No |
| Sign out of every device | Yes | No | No | No | No | No | No |
| Campaigns (WhatsApp) | Yes | Yes | No | No | No | No | No |
| Zomato and Swiggy entry | Yes | Yes | No | No | No | No | No |
| Multiple branches (link, stop, view group) | Yes | Yes | No | No | No | No | No |
| Platform admin panel | No | No | No | No | No | No | Yes |

## Notes

- **Owner** is the Google account that created the outlet. Staff act under the outlet through their personal link and PIN.
- **Manager** is a staff role with management access. Managers can open Settings and change menu, products and other manager-level records. They cannot create or edit staff (the rules and `app/api/staff/manage` accept only the owner's own session), and cannot change `upi_id`, `gstin`, the permission matrix, the discount limit or billing fields.
- **Sign out of every device** is owner-only: the server route refuses staff tokens (see [15](15_SETTINGS.md)).
- **Discount limit** applies to every staff role except owner. It is enforced by the server (`app/api/pos/order`, with a manager PIN approval above the limit), and the server also re-adds every bill so a changed total cannot slip a discount through. See [21](21_SECURITY_AND_RULES.md).
- **Roles can be tuned** per outlet in Staff & Security > Roles & Permissions (`lib/staffPermissions.ts`); the defaults match this table, and owner-only actions can never be given to staff.
- **Guests** see only the public menu, public outlet details, and their own order or bill.
- **Kitchen** sees only the kitchen display.
- Changing a role's access means changing `ROLE_PAGES` in `lib/staff.ts` and, if data is involved, `firestore.rules`. Change both, and update this table.
