// Step-by-step guides for the help centre. Screen names match the app's sidebar. Keep them in step with the app.
import type { ShotName } from './shots';

export interface Guide {
  slug: string;
  title: string;
  category: string;
  minutes: number;
  intro: string;
  steps: { title: string; text: string }[];
  tips?: string[];
  shot?: ShotName;
  feature?: string; // related feature slug
}

export const GUIDE_CATEGORIES = ['Getting started', 'Billing & orders', 'Kitchen & tables', 'Menu & stock', 'Money', 'Staff & security'];

export const GUIDES: Guide[] = [
  {
    slug: 'set-up-your-outlet',
    title: 'Set up your outlet',
    category: 'Getting started',
    minutes: 5,
    intro: 'Create your outlet and fill in the details that print on every bill.',
    steps: [
      { title: 'Sign in with Google', text: 'Open vyaparadeepam.in and choose Start free. Sign in with the Google account you want to own the outlet. Your seven free days start now.' },
      { title: 'Fill in outlet setup', text: 'Enter your name, mobile number, outlet name, type of business, address, state, 14-digit FSSAI number, the order types you take, the number of tables, your UPI ID and your printer’s paper width. Each field is checked as you type.' },
      { title: 'Add optional details', text: 'In Settings, add your GSTIN and GST rate, an invoice prefix, a message for the foot of the bill, and your loyalty and service-charge settings.' },
      { title: 'Open the dashboard', text: 'The dashboard shows today’s sales, orders, kitchen orders, cash and expenses. A sample menu is ready so you can try a bill straight away.' },
    ],
    tips: ['The FSSAI number and address print on every bill, so check them carefully.', 'You can change any detail later from Settings.'],
    shot: 'dashboard',
  },
  {
    slug: 'load-your-menu-from-a-photo',
    title: 'Load your menu from a photo',
    category: 'Menu & stock',
    minutes: 10,
    intro: 'Turn a photo of your menu card into your menu, checking every dish before it is saved.',
    steps: [
      { title: 'Open Menu Dashboard', text: 'From the sidebar, open Menu Dashboard.' },
      { title: 'Upload a clear photo', text: 'Choose the photo upload and pick a photo of your menu card or price board: the whole card, flat, in good light. Photograph a long menu one page at a time.' },
      { title: 'Check every dish', text: 'The dishes, sections and prices that were read are shown to you. Correct any name or price, and remove anything you do not want.' },
      { title: 'Add or replace', text: 'Add the dishes to your current menu, or replace the menu (for example the sample menu) with them.' },
      { title: 'Set stations and stock', text: 'For each drink, choose the bar station so it shows on the bar’s kitchen screen. Turn on stock tracking for dishes you make in fixed numbers.' },
    ],
    tips: ['Photos that are not menus are refused.', 'The photo is not stored in your account.'],
    shot: 'menu',
    feature: 'menu-from-photo',
  },
  {
    slug: 'connect-a-thermal-printer',
    title: 'Connect a thermal printer',
    category: 'Getting started',
    minutes: 5,
    intro: 'Print bills and kitchen tickets directly over USB or Bluetooth from Chrome or Edge.',
    steps: [
      { title: 'Use Chrome or Edge', text: 'Direct printing needs Chrome or Edge on a computer or an Android device. On iPhone and iPad, use browser printing.' },
      { title: 'Choose your paper and style', text: 'In Settings, choose your paper width (58, 72 or 80 mm, or the Retsol RTP-80 setting), the font, the text size and the number of copies.' },
      { title: 'Pair the printer', text: 'In the direct printer section of Settings, choose USB or Bluetooth and pick your printer from the browser’s list. A USB printer is reconnected by itself next time.' },
      { title: 'Print a test bill', text: 'Take a small bill on Place Order and print it. With bill and KOT together, the bill is cut, the printer waits four seconds, and the kitchen ticket prints.' },
    ],
    tips: ['If the edge of the print is cut off, choose the next smaller width.', 'Any printer works through the browser’s print window: set Margins to None and switch off Headers and footers.'],
    shot: 'settings',
    feature: 'printing',
  },
  {
    slug: 'take-your-first-bill',
    title: 'Take your first bill',
    category: 'Billing & orders',
    minutes: 3,
    intro: 'Bill a dine-in, takeaway or delivery order, take the payment and print or send the bill.',
    steps: [
      { title: 'Open Place Order', text: 'From the sidebar, open Place Order. Choose Dine-In, Takeaway or Delivery at the top of the order, and the table for dine-in.' },
      { title: 'Add the dishes', text: 'Tap Add on a dish, or + Half for a half portion. Use the category bar or search to find dishes, or scan a barcode for packaged goods.' },
      { title: 'Add the customer if you need to', text: 'Enter the guest’s name and mobile number to earn loyalty points or to bill on khata.' },
      { title: 'Take the payment', text: 'Go to checkout. Apply a coupon or points if the customer has them, then choose cash, UPI, card, a split between two methods, or khata.' },
      { title: 'Print or send', text: 'Print the bill and the kitchen ticket, or send the bill on WhatsApp.' },
    ],
    tips: ['Discounts above your limit ask for a manager’s PIN.', 'For a dish that is not on the menu, add a temporary item.'],
    shot: 'pos',
    feature: 'counter-billing',
  },
  {
    slug: 'set-up-table-qr-ordering',
    title: 'Set up table QR ordering',
    category: 'Kitchen & tables',
    minutes: 10,
    intro: 'Let guests order from their own phone at the table.',
    steps: [
      { title: 'Lay out your tables', text: 'Open Floor Plan and add each table with its number, section (for example Main Hall or Terrace) and seats.' },
      { title: 'Print the codes', text: 'Open Table QR and print the code for each table. Stick each code on its table.' },
      { title: 'Guests scan and order', text: 'Guests scan the code, choose the number of guests, see your menu and order. Each round reaches the kitchen.' },
      { title: 'Watch the floor plan', text: 'Tables show as Free, Ordering or Bill requested, with the running total. Tap a table to add to its order at the counter.' },
      { title: 'Bill and release', text: 'Take the payment, then release the table so it is free for the next guests.' },
    ],
    tips: ['Switch table ordering off in Settings when you need to.'],
    shot: 'floor',
    feature: 'table-ordering',
  },
  {
    slug: 'run-the-kitchen-display',
    title: 'Run the kitchen display',
    category: 'Kitchen & tables',
    minutes: 5,
    intro: 'Show orders on a screen in the kitchen instead of, or as well as, paper tickets.',
    steps: [
      { title: 'Sign in on the kitchen device', text: 'On a tablet, laptop or TV with Chrome, sign in to your outlet, for example with a kitchen staff login.' },
      { title: 'Open Kitchen Display', text: 'New tickets appear on the left, cooking tickets on the right, oldest first, with a chime for each new one.' },
      { title: 'Filter by station', text: 'Choose Kitchen or Bar to show only that station’s items. Each dish’s station is set in Menu Dashboard.' },
      { title: 'Start and finish', text: 'Tap Start cooking when you begin and Ready to serve when it is done. Tickets older than 15 minutes turn red.' },
    ],
    shot: 'kitchen',
    feature: 'kitchen-display',
  },
  {
    slug: 'enter-zomato-and-swiggy-orders',
    title: 'Enter Zomato and Swiggy orders',
    category: 'Billing & orders',
    minutes: 3,
    intro: 'Send platform orders to the kitchen and see the day’s commission.',
    steps: [
      { title: 'Open Zomato & Swiggy', text: 'From the sidebar, open Zomato & Swiggy.' },
      { title: 'Enter the order', text: 'Choose the platform, type the order ID exactly as the platform app shows it, add the dishes and check the commission percentage.' },
      { title: 'Save', text: 'The order goes to the kitchen as a delivery ticket. If the same order ID is entered again, it is refused.' },
      { title: 'Check the day', text: 'The summary shows today’s orders, gross, commission and net for each platform.' },
    ],
    tips: ['Orders are not received from the platforms automatically; they are entered here.'],
    shot: 'aggregators',
    feature: 'aggregator-orders',
  },
  {
    slug: 'open-and-close-a-shift',
    title: 'Open and close a cash shift',
    category: 'Money',
    minutes: 5,
    intro: 'Start the day from a counted float and close it against the cash in the drawer.',
    steps: [
      { title: 'Open the shift', text: 'Open Cash Drawer and start the shift with the float you counted. A manager or the owner confirms it with their PIN.' },
      { title: 'Bill as usual', text: 'Cash bills are added to the drawer by themselves.' },
      { title: 'Record cash movements', text: 'Record cash in, cash out and mid-shift cash drops to the safe. These can need a manager’s PIN.' },
      { title: 'Close the shift', text: 'Count the drawer and enter the amount. If it does not match the expected cash, give the reason.' },
      { title: 'Read the Z-report', text: 'Open Z-Report for the day’s sales, payments, expected cash, voids and exceptions, and share the summary on WhatsApp.' },
    ],
    shot: 'cash-drawer',
    feature: 'cash-and-khata',
  },
  {
    slug: 'keep-khata-for-regulars',
    title: 'Keep khata for regular customers',
    category: 'Money',
    minutes: 3,
    intro: 'Give credit to regulars and record their payments.',
    steps: [
      { title: 'Add the customer', text: 'Open Due & Customers and add the customer with their mobile number and a credit limit.' },
      { title: 'Bill on credit', text: 'At checkout, choose khata (credit) as the payment. The bill is added to the customer’s due.' },
      { title: 'Record a payment', text: 'When they pay, record the amount against their due. Part payments are fine.' },
    ],
    shot: 'khata',
    feature: 'cash-and-khata',
  },
  {
    slug: 'add-staff-and-pins',
    title: 'Add staff and PINs',
    category: 'Staff & security',
    minutes: 5,
    intro: 'Give each person a role and a PIN, and choose what each role can do.',
    steps: [
      { title: 'Add a person', text: 'Open Staff Access, add the person with their name, role (manager, cashier, waiter or kitchen) and a four-digit PIN.' },
      { title: 'Share their sign-in link', text: 'Each person has their own sign-in link. They open it on the counter or their own phone and enter their PIN.' },
      { title: 'Set permissions', text: 'In the permissions grid, choose what each role may open and do.' },
      { title: 'Set approvals', text: 'In Settings, set the discount limit and who may void a bill, so larger discounts and voids need a manager’s PIN.' },
    ],
    tips: ['Three wrong PINs lock the PIN for a few minutes.', 'A staff session locks after ten minutes idle.'],
    shot: 'staff',
    feature: 'staff-and-security',
  },
  {
    slug: 'use-theft-control',
    title: 'Check the day in Theft Control',
    category: 'Staff & security',
    minutes: 5,
    intro: 'See voids, discounts, alerts and exceptions for the day, and read the audit log.',
    steps: [
      { title: 'Open Theft Control', text: 'As the owner, open Theft Control. Staff sessions do not see it.' },
      { title: 'Read the day', text: 'See today’s voids against yesterday, the discounts given, unread alerts and each cashier’s figures.' },
      { title: 'Look at exceptions', text: 'Unusual patterns, such as a high void rate or a falling cash share, are listed once there is enough data.' },
      { title: 'Open the audit log', text: 'Every sensitive action with who did it, who approved it, when and the amount. Filter by person or action.' },
      { title: 'Share an alert', text: 'Send any alert to WhatsApp in one tap.' },
    ],
    shot: 'theft',
    feature: 'theft-control',
  },
  {
    slug: 'track-stock-and-expiry',
    title: 'Track stock, purchases and expiry',
    category: 'Menu & stock',
    minutes: 10,
    intro: 'Set minimum levels, record supplier bills and catch stock before it expires.',
    steps: [
      { title: 'Set ingredient minimums', text: 'Open Raw Materials and add each ingredient with its unit, quantity and minimum level.' },
      { title: 'Add packaged products', text: 'Open Retail Products and add each product with its barcode, price, cost, GST rate, stock and low-stock level.' },
      { title: 'Record supplier bills', text: 'Open Purchases & Suppliers, add the supplier and record the bill with each item, its cost and its expiry date.' },
      { title: 'Watch expiry', text: 'Expiry Tracking lists batches that have expired or will soon. Write off expired stock.' },
      { title: 'Check Notifications', text: 'Notifications lists low ingredients, low products and expiring stock, and clears each one when it is fixed.' },
    ],
    shot: 'purchases',
    feature: 'purchases-and-expiry',
  },
];

export const GUIDE_BY_SLUG: Record<string, Guide> = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));
