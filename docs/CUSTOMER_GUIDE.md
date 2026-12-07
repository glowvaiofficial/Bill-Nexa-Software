# Vyapar Deepam — Customer Guide

This guide takes you from your first sign-in to running a full day of billing, kitchen orders, stock and reports. Read the **Getting started** part once. After that, use the section for whatever you need that day.

---

## 1. What Vyapar Deepam does

Vyapar Deepam is the point-of-sale (POS) system for food outlets: restaurants, cafés, cloud kitchens, bars and bakeries. In one place it covers:

- **Billing** at the counter, with bills and kitchen tickets printed on a thermal printer.
- **Table orders** from guests who scan a QR code at their table.
- **Online orders** from your own public ordering page, and Zomato and Swiggy orders entered by hand.
- **Kitchen display**, so the kitchen sees every order live.
- **Stock**: menu items, raw materials, retail products, purchases, expiry dates.
- **Money**: cash drawer, expenses, customer dues (khata), refunds, end-of-day report.
- **Staff**: a PIN and a role for each person, so every bill records who took it.
- **Growth tools**: offers and coupons, loyalty points, WhatsApp campaigns, multiple branches.

Everything you record is stored against your outlet's account. Nothing is kept only on one device.

---

## 2. Getting started

### 2.1 Sign in

1. Open **vyaparadeepam.in** and choose **Sign in**.
2. Sign in with the Google account you want to own the outlet account. Use an account you will keep. The owner account is the one that can see every report and change every setting.
3. Your first sign-in creates the account. You are then taken to setup.

### 2.2 Set up your outlet (required)

The app will not open the dashboard until these details are complete. You fill them in once and can change them later in **Settings**.

| Detail | What it is for | Rule |
|---|---|---|
| Your name | Shown as the account owner | At least 2 letters |
| Restaurant / outlet name | Printed on every bill and kitchen ticket | Required |
| What kind of place it is | Restaurant, Café, Cloud Kitchen, Bar & Pub, Bakery, Retail Store or Other | Pick one |
| Phone number | Printed on bills, used on WhatsApp | 10-digit Indian mobile number (starts with 6, 7, 8 or 9). You can type +91 in front. |
| Full address | Printed on every bill | At least 10 characters |

These optional details are asked during setup too. They are not needed to open the dashboard, but they complete your bill and count toward your profile percentage:

- **FSSAI licence number**: printed on the bill if you have one.
- **GSTIN** and **default GST rate (%)**: if you are GST-registered. Enter 0 if you are not yet.

Your profile completion percentage appears on the dashboard. It goes up as you fill in the optional details, including your **UPI ID** and **receipt footer message** in Settings.

### 2.3 Your free trial

- The 7-day free trial starts the day you register. It cannot be restarted.
- The end date is shown on your dashboard.
- Paid plans: **₹499 per month**. Pay for 3, 6 or 12 months at once: 3 months is ₹1,497, 6 months is ₹2,994, and 12 months is ₹4,999.
- You pay once on Razorpay's secure page. Nothing is charged again until you pay again, so there is no automatic renewal.
- Paying early adds to the time you already have. Your paid period is shown on the **Billing plan** page.
- When the trial ends with no paid plan, the workspace pauses until you choose a plan. Your data is kept. Customers can't place new orders with your outlet until you pay.
- Use **Billing plan** in the sidebar to pay, see every payment, and cancel a payment you started but did not finish.

### 2.4 The dashboard

The dashboard is the first screen after sign-in. It shows:

- Sales, bills and payments for **Day**, **Month** or **Year**, with a comparison to yesterday for Day.
- The opening cash float for today, from the Cash Drawer.
- Your profile completion card, with a link to whatever is still missing.

---

## 3. Printing (bills and kitchen tickets)

### 3.1 Printers that work

- **Direct Bluetooth or USB thermal printer**: connect it from **Settings → Printer**. Bills and kitchen tickets go straight to it, with no print dialog.
- **Any printer through the browser**: if you do not connect a direct printer, the print dialog opens. Choose your thermal printer there and set paper to the width you use.

Paper width: **58 mm** or **80 mm**. Set this in Settings to match your roll.

### 3.2 Print settings

Set these in **Settings → Receipt & printing**. They apply to every bill and kitchen ticket on that device.

- **Font size**: **Large** is recommended and is the default. Normal and Compact fit more items on one line.
- **Font**: the font style used for the printed text.
- **Copies**: how many copies of the bill print each time.
- Print settings are saved per device, so set them on each counter computer.

### 3.3 What prints, and in what order

- Each sale prints the **bill first**, then the **kitchen ticket (KOT)** for the kitchen.
- Each section starts on its own upright slip. A short KOT is not printed sideways.
- The printer cuts the paper after each section when the printer supports auto-cut.

### 3.4 If something does not print right

- **Nothing prints**: check the printer is on, paper is loaded, and the Bluetooth or USB connection is active. Reconnect from Printing Setup.
- **Text is too big or wraps badly**: change the font size to Normal or Compact.
- **No auto-cut**: the cut depends on the printer model and driver. Check the printer's own cut setting.
- **Print dialog opened instead of the printer**: the direct printer is not connected on this device. Connect it, or choose the printer in the dialog.

---

## 4. Billing at the counter (POS)

1. Open **Place Order** from the sidebar.
2. Tap the items the customer orders. Change the quantity with + and −. Items with variants (size, portion) ask you to choose one.
3. Choose a **customer** (optional). Enter a mobile number to link the bill to that customer's loyalty points and dues.
4. Apply a **coupon** or a manual discount if you have one. A discount above the maximum set in Settings needs the owner or a manager.
5. Choose the payment: **cash**, **UPI**, or **due** (on khata). A bill can be split across more than one payment.
6. Tap **Charge** / **Save**. The bill prints (bill first, then KOT).

Every bill gets a sequential invoice number. Your **invoice prefix** is set in Settings.

**Refunds and returns**: open **Returns & Refunds**, find the bill by its number, choose the items coming back, and record the refund. Retail stock is restored and cash refunds come out of the drawer. Returns are kept as a record and cannot be edited or erased later.

---

## 5. Floor plan, table orders and the kitchen

### 5.1 Floor Plan

- **Floor Plan** shows your tables with their live status.
- Tap a table to take its order. Its status changes when guests order or ask for the bill.
- The owner or a manager lays out the tables.

### 5.2 Table QR codes

- Open **Table QR** and print one QR code per table. Each code opens your digital menu for that table.
- Guests scan, browse the menu, place an order, and can request the bill. Their orders appear on the Floor Plan and in the Kitchen display.
- Guests need no app and no account.
- You can switch table ordering off in **Settings → Online ordering and tables**.

### 5.3 Table Dashboard

- **Table Dashboard** (under Operations) shows the state of every table and lets staff free a table when a guest has left.
- Freeing every table asks for confirmation. Open QR orders stay on the bill.

### 5.4 Ongoing Orders

- **Ongoing Orders** lists orders that are not yet paid or completed, from the counter, tables, online orders and platforms.

### 5.5 Kitchen Display

- **Kitchen Display** shows live tickets from the POS, table guests and online orders.
- Kitchen staff move each ticket on as it is prepared, until it is marked ready to serve.
- A kitchen staff login sees only this screen.

### 5.6 Order History

- **Order History** lists every bill you have made, with its details.

---

## 6. Your public ordering page

- Your outlet has its own public online ordering page, built from your menu.
- Find the link in **Offers & Coupons → Marketing** (under Grow Your Business) and in **Menu Dashboard → Share Menu**. Share it on WhatsApp, Instagram or your Google listing.
- Customers choose takeaway or delivery, enter a name and mobile number, and place the order. It goes to Ongoing Orders and the kitchen.
- You control this in **Settings**: **Accepting online orders**, **Delivery**, and a **minimum order amount**. Turn off accepting orders when you are closed.
- Prices and totals are always worked out from your menu, not from the customer's device.

---

## 7. Menu and products

### 7.1 Menu Dashboard

- **Menu Dashboard** holds your menu: categories and dishes, each with a name, price and variants.
- Add a dish by hand, or upload a **photo of your printed menu**. The app reads the photo and fills in dishes and prices. Check every item after an upload, because the reading can make mistakes.
- Use **Share Menu** to copy your public ordering link.
- Turn off a dish's availability to hide it from the online and table menus. It stays in your records.

### 7.2 Items Stock

- **Items Stock** tracks the quantity of each menu item you prepare or keep in stock.
- Every stock change you save appears here.

### 7.3 Raw Materials

- **Raw Materials** holds ingredients (flour, oil, rice, paneer and so on) with their quantities and units.
- Purchases add to raw material stock.

### 7.4 Retail Products

- **Retail Products** is for packaged goods you sell by barcode.
- Scan the barcode at the POS. Stock falls automatically with each sale.

### 7.5 Purchases & Suppliers

- Record each **supplier** and each **purchase bill**.
- Receiving a purchase adds its quantities to stock and updates the cost of each product.
- Owner or manager only.

### 7.6 Expiry Tracking

- Each stock batch can have an expiry date. Stock is sold oldest-expiry first.
- Write off anything that can no longer be sold. The write-off is recorded.
- Receive stock with an expiry date on the Purchases page to create the batch.

---

## 8. Money

### 8.1 Cash Drawer

- Set the **opening float** for the day. It appears on the dashboard.
- Record cash in and cash out during the day, with a reason for each.
- Close the day from the **Z-Report**.

### 8.2 Expenses

- Record each expense you pay, such as rent, electricity, gas, salaries or supplies, with the amount and a note.

### 8.3 Due & Customers (khata)

- **Due & Customers** holds every customer and the amount they owe you.
- Record a due when a customer pays later. Settle the due when they pay.
- A customer is identified by their mobile number.

---

## 9. Staff, roles and PINs

### 9.1 Set up staff

1. Open **Staff Access** (owner or manager only).
2. Add each person with a **name**, a **4-digit PIN**, and a **role**.
3. Add yourself as **Owner** so you can use the POS with your PIN too.

### 9.2 Roles

| Role | What they can open |
|---|---|
| **Owner** | Everything |
| **Manager** | Everything, including Settings and Staff Access |
| **Cashier** | Dashboard, Floor Plan, Returns, Place Order, Ongoing Orders, Order History, Cash Drawer, Due & Customers, Receipt |
| **Waiter** | Floor Plan, Place Order, Ongoing Orders, Table QR, Table Dashboard |
| **Kitchen** | Kitchen Display |

### 9.3 Working on the POS

- When staff exist, the POS asks who is working. Each person picks their name and enters their PIN.
- Every bill records who took it.
- Staff who are not managers cannot open Settings or Staff Access.

### 9.4 Employees

- **Employees** holds your team's details.

---

## 10. Reports

- **Sales Reports**: sales for the period you pick (day, month or year).
- **Order History**: every bill with its details.
- **Z-Report** (End-of-Day): sales, payments, cash and exceptions for one day, from your live POS data. Run it at the end of every day.

---

## 11. Grow your business

### 11.1 Offers & Coupons

- Create a coupon with a code, a discount, and a validity period.
- Apply it at the cart. Each bill that uses one is counted, so you can see which offers work.

### 11.2 Zomato & Swiggy

- Enter each platform order under **Zomato & Swiggy**. It goes to Ongoing Orders and the kitchen.
- Enter the platform's commission. Today's earnings are shown after commission.

### 11.3 Loyalty Points

- Customers are identified by their mobile number.
- They earn points on each bill. Points can pay part of a later bill.
- Set how many points are earned per ₹100 and what each point is worth in **Settings**.

### 11.4 WhatsApp Campaigns

- Write an offer for your regulars. Use `{name}`, `{points}` and `{outlet}` to personalise it.
- Each message opens in WhatsApp with the text filled in. You tap send.
- Only message customers who have agreed to hear from you.

### 11.5 Multiple Branches

- Each branch keeps its own account and data.
- A branch can link to a group owner, who can then see the branch's figures. The branch can stop the link at any time.
- Give your group owner the **Outlet ID** shown on the Multiple Branches page.

---

## 12. Notifications

- **Notifications** shows live alerts from your stock, orders and cash.
- Nothing is stored here. Each alert clears when its cause is fixed.

---

## 13. Settings

Open **Settings** from the sidebar (owner or manager).

- **Outlet details**: name, phone, address, FSSAI, GSTIN, default GST rate.
- **Billing**: invoice prefix, service charge, maximum discount, expiry warning days, pending-order alert time.
- **Receipt & printing**: paper width, font size, font, copies, receipt footer, show GSTIN on bill.
- **Payments**: UPI ID (printed as a QR code on the bill).
- **Online ordering and tables**: accepting online orders, delivery, minimum order, table ordering on or off.
- **Loyalty**: points per ₹100 and value per point.
- **Account safety**: download a full backup of your outlet's data, and sign out of every device. Only the owner account can sign out every device.

Changes apply everywhere at once. Save after each change.

---

## 14. Keeping your data safe

- **Sign out on shared devices**, especially counter computers that others use.
- **Give staff their own PIN.** Never share the owner's Google sign-in.
- **Do the Z-Report every day** so your cash and sales are checked.
- **Connect the printer on each counter device**, since printer and print settings are saved per device.
- **Download a backup** from Settings → Account safety before you change the menu in bulk.

---

## 15. Daily routine

**Opening**
1. Sign in and check the dashboard for the day's opening float.
2. Enter the opening float in the Cash Drawer.
3. Check Notifications for stock, order and cash alerts.
4. Check Ongoing Orders for anything left over from yesterday.

**During service**
- Bill every sale from Place Order, or from a table on the Floor Plan.
- Keep the Kitchen Display open on the kitchen screen.
- Record cash in and out, and expenses, as they happen.

**Closing**
1. Settle or record any open dues.
2. Count the cash and check it against the Z-Report.
3. Run the Z-Report for the day.
4. Check that every bill is in Order History.

---

## 16. How to make the most of Vyapar Deepam

- **Fill in the optional details.** Your UPI ID and receipt footer make every bill more useful, and they raise your profile percentage.
- **Print the table QR codes.** Guests can browse and order from their table without waiting to flag someone down.
- **Share your online ordering link** on WhatsApp and your Google listing. Repeat customers order without a phone call.
- **Use coupons for slow hours**, and check Sales Reports to see which days are slow.
- **Build your khata and loyalty list** from every bill, so regulars come back.
- **Watch expiry and low stock** in Notifications. Less waste means more profit.
- **Read the Z-Report every day.** Small daily checks catch cash mistakes early.

---

## 17. Getting help

- Contact Vyapar Deepam Consultancy Services from the contact page on **vyaparadeepam.in**.
- Have your outlet name and the bill number ready when you write to us.
