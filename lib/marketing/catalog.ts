// Marketing content for the public site: features, industries, and the navigation that links them.
// Every claim here is something the app does today, checked against the code. When a feature changes, change it here.
// Pictures are real screenshots of the app (see lib/marketing/shots.ts); a page without one shows a drawn illustration.
import type { ShotName } from './shots';

export interface Fact { value: string; label: string }
export interface QA { q: string; a: string }
export interface Section { title: string; text: string; points?: string[]; shot?: ShotName }
export interface Module { title: string; text: string }

export type FeatureGroup = 'sell' | 'kitchen' | 'stock' | 'money' | 'grow' | 'control';

export interface Feature {
  slug: string;
  name: string;
  group: FeatureGroup;
  short: string;
  intro: string;
  shot?: ShotName;
  points: string[];
  facts: Fact[];
  sections: Section[];
  modules: Module[];
  faqs: QA[];
  // Where in the app this lives, so a visitor knows what they are signing up for.
  appPath?: string;
}

export type IndustryGroup = 'dining' | 'counter' | 'shop';

export interface Industry {
  slug: string;
  name: string;
  group: IndustryGroup;
  short: string;
  intro: string;
  shot?: ShotName;
  pains: string[];
  solutions: string[];
  features: string[]; // feature slugs, most useful first
  highlights: Section[];
  faqs: QA[];
}

export const FEATURE_GROUPS: { id: FeatureGroup; name: string; blurb: string }[] = [
  { id: 'sell', name: 'Billing & orders', blurb: 'Take the order and the payment, wherever it comes from.' },
  { id: 'kitchen', name: 'Kitchen, tables & printing', blurb: 'Get every order to the right place.' },
  { id: 'stock', name: 'Menu & stock', blurb: 'Know what you sell and what you have.' },
  { id: 'money', name: 'Money & reports', blurb: 'See where every rupee went.' },
  { id: 'grow', name: 'Customers & growth', blurb: 'Bring your regulars back.' },
  { id: 'control', name: 'Staff & control', blurb: 'Stop leaks before they start.' },
];

export const INDUSTRY_GROUPS: { id: IndustryGroup; name: string }[] = [
  { id: 'dining', name: 'Restaurants & dining' },
  { id: 'counter', name: 'Counters, stalls & sweets' },
  { id: 'shop', name: 'Shops' },
];

const PRINT_FAQ: QA[] = [
  { q: 'Which printers work?', a: 'Thermal printers that use the standard ESC/POS commands, on 58, 72 or 80 mm paper. Direct printing works over USB or Bluetooth from Chrome or Edge, and any printer works through the browser’s print window.' },
  { q: 'Does the bill cut before the kitchen ticket prints?', a: 'Yes, with direct printing. The bill ends with a cut, the printer waits four seconds so the bill can be torn off, and then the kitchen ticket prints.' },
  { q: 'Why is my print cut off at the edge?', a: 'Printers keep a few millimetres of margin, so the bill is sized slightly narrower than the roll. In the browser’s print window, set Margins to None and switch off Headers and footers.' },
];

export const FEATURES: Feature[] = [
  // ---------------- Billing & orders ----------------
  {
    slug: 'counter-billing',
    name: 'Counter billing (POS)',
    group: 'sell',
    short: 'Bills in a few taps, with cash, UPI, card, split or credit.',
    intro: 'Tap the dishes, pick the portion and take the payment. Coupons, loyalty points, tips, extra charges and split payments are on the same screen, and the bill prints with your name, FSSAI number and GST.',
    shot: 'pos',
    points: [
      'Half, full and per-person portions on the same dish',
      'Cash, UPI, card, a split across two methods, or khata (credit)',
      'Coupons, loyalty points, tips and extra charges at checkout',
      'Temporary items for anything not on the menu, for that order only',
      'Discounts above your limit need a manager’s PIN, with the reason recorded',
      'Works in the browser on a computer, tablet or phone',
    ],
    facts: [
      { value: '4', label: 'ways to pay: cash, UPI, card and khata' },
      { value: '2', label: 'methods on one split bill' },
      { value: '1–4', label: 'printed copies per bill' },
    ],
    sections: [
      { title: 'Search, tap, bill.', text: 'Dishes sit in their categories with the price on each card, so a new cashier finds them on the first day. Search by name, or scan a barcode for packaged goods.', points: ['Category bar and search', 'Half and full portions on one card', 'Barcode scan for retail items'], shot: 'pos' },
      { title: 'Every way a customer pays.', text: 'Take cash, UPI or card, split one bill across two methods, or put it on the customer’s khata. Apply a coupon or redeem loyalty points before you close the bill.', points: ['Split payment across two methods', 'Khata for regulars, with a credit limit', 'Coupon codes and loyalty points', 'Tips, extra charges and service charge'], shot: 'receipt' },
      { title: 'A second counter in your pocket.', text: 'The same screen works on a phone. Use a spare phone as an extra counter on a busy day, or run a stall from it.', points: ['Same menu and bills on every device', 'Invoice numbers never repeat across counters'], shot: 'pos-phone' },
    ],
    modules: [
      { title: 'Invoice numbers', text: 'Your own prefix and one running number for the outlet. If the number counter cannot be reached for a moment, a short code is added so two bills never share a number.' },
      { title: 'GST on every bill', text: 'Your rate, split into CGST and SGST.' },
      { title: 'Customer details', text: 'Name, phone and delivery address when you need them.' },
      { title: 'Kitchen notes', text: 'Special requests print on the kitchen ticket.' },
      { title: 'Temporary items', text: 'A one-off dish or charge, without touching the menu.' },
      { title: 'Idle lock', text: 'A staff session locks after ten minutes until the PIN is entered.' },
    ],
    faqs: [
      { q: 'Does billing work without internet?', a: 'No. Every bill is saved to the cloud as it is made, so the counter needs an internet connection. A phone hotspot is enough. If a bill cannot be saved, the screen tells you so you can try again.' },
      { q: 'Can two counters bill at the same time?', a: 'Yes. Every device signed in to your outlet sees the same menu and orders, and invoice numbers come from one counter on our server, so they do not repeat.' },
      { q: 'Can my cashier give a discount?', a: 'Yes, up to the limit you set. Above it, a manager enters their PIN, and the discount, the reason and who approved it are recorded.' },
      { q: 'Can I sell something that is not on the menu?', a: 'Yes. A temporary item applies to that order only and does not change your menu.' },
    ],
    appPath: '/place-order',
  },
  {
    slug: 'table-ordering',
    name: 'Table QR ordering',
    group: 'sell',
    short: 'Guests order from their own phone. No app to install.',
    intro: 'Print one code for each table. Guests scan it, see your menu, order in rounds and ask for the bill. Each round goes to the kitchen, and the table’s total keeps adding up on the floor plan.',
    shot: 'guest-table',
    points: [
      'One QR code per table, ready to print',
      'No app and no login for guests',
      'Order in rounds, follow the order and ask for the bill',
      'Every round reaches the kitchen screen and the floor plan',
      'Switch table ordering off in Settings whenever you want',
    ],
    facts: [
      { value: '0', label: 'apps for guests to install' },
      { value: '1', label: 'QR code for each table' },
      { value: 'Live', label: 'table status on the floor plan' },
    ],
    sections: [
      { title: 'Your menu on the guest’s phone.', text: 'Guests see your current menu and prices. What they add goes to the kitchen as a ticket, and they can add another round later.', points: ['Your live menu and prices', 'Rounds added to the same table', 'Order tracking for the guest'], shot: 'guest-table' },
      { title: 'A code for every table.', text: 'Print the codes from the Table QR page and stick one on each table. Each code knows its table number.', shot: 'table-qr' },
      { title: 'The floor sees it too.', text: 'The floor plan shows which tables are ordering and which have asked for the bill, with the running total.', shot: 'floor' },
    ],
    modules: [
      { title: 'Bill request', text: 'Guests ask for the bill from the table.' },
      { title: 'Order tracking', text: 'Guests can follow their order after placing it.' },
      { title: 'Rounds', text: 'Every round adds to the same table bill.' },
      { title: 'Kitchen tickets', text: 'Guest orders appear on the kitchen screen, marked as from the table.' },
      { title: 'Release a table', text: 'Free the table for the next guests when they leave.' },
      { title: 'On or off', text: 'Pause table ordering in Settings at any time.' },
    ],
    faqs: [
      { q: 'Do guests pay online?', a: 'No. Guests order and ask for the bill from their phone; you take the payment at the table or the counter as usual. Your UPI ID can print on the bill as a QR code.' },
      { q: 'Can I stop table ordering for a while?', a: 'Yes. Switch it off in Settings. Guests who scan will see that ordering is closed.' },
      { q: 'What if guests leave without the table being cleared?', a: 'Release the table from the floor plan. Its orders stay in the order history.' },
    ],
    appPath: '/table-qr',
  },
  {
    slug: 'online-ordering',
    name: 'Online ordering page',
    group: 'sell',
    short: 'Your own menu and order page, with no commission on orders.',
    intro: 'Your menu gets its own page at your outlet’s link. Customers order with their name and phone number, and the order appears on your counter and kitchen screen like any other.',
    shot: 'online-order',
    points: [
      'A public menu and order page at your own link',
      'Orders appear on the ongoing orders list and the kitchen screen',
      'Prices and totals are worked out on our server from your menu',
      'Minimum order value, delivery on or off, and a pause switch in Settings',
      'Ordering closes by itself if your plan ends',
    ],
    facts: [
      { value: '₹0', label: 'commission on your online orders' },
      { value: '1', label: 'link to share on WhatsApp, Instagram or Google' },
      { value: 'Live', label: 'menu with your latest prices' },
    ],
    sections: [
      { title: 'Share one link.', text: 'Put your ordering link on your WhatsApp status, Instagram bio or Google profile. Customers always see your current menu and prices.', shot: 'online-order' },
      { title: 'Orders land where you work.', text: 'A new online order shows on the ongoing orders list and as a ticket on the kitchen screen, and Notifications reminds you if it waits too long.', shot: 'ongoing' },
    ],
    modules: [
      { title: 'Minimum order', text: 'Set the smallest order you accept.' },
      { title: 'Delivery switch', text: 'Offer delivery, or collection only.' },
      { title: 'Pause', text: 'Stop new orders when the kitchen is full.' },
      { title: 'Waiting alert', text: 'A reminder when an online order is not picked up in time.' },
      { title: 'Customer details', text: 'Name, phone and address with every order.' },
      { title: 'Server-side prices', text: 'Totals come from your menu, not from the customer’s phone.' },
    ],
    faqs: [
      { q: 'How do customers pay?', a: 'They pay you when they collect the order or when it is delivered. The page does not take card or UPI payments online.' },
      { q: 'Do you take a commission?', a: 'No. Online orders are part of your plan.' },
      { q: 'Can I stop orders when the kitchen is full?', a: 'Yes. Switch online ordering off in Settings, and switch it on again when you are ready.' },
    ],
  },
  {
    slug: 'aggregator-orders',
    name: 'Zomato & Swiggy orders',
    group: 'sell',
    short: 'Enter platform orders at the counter and see what you really earn.',
    intro: 'Enter each Zomato or Swiggy order with its platform order ID and dishes. It goes to the kitchen like any other order, the same order cannot be entered twice, and the day’s commission and net amount are worked out for each platform.',
    shot: 'aggregators',
    points: [
      'Platform order ID, dishes and commission for each order',
      'Duplicate check: entering the same platform order again is caught',
      'Shows on the kitchen screen as a delivery ticket',
      'Today’s orders, gross, commission and net for each platform',
      'Counted in your sales reports with everything else',
    ],
    facts: [
      { value: '3', label: 'choices: Zomato, Swiggy and other' },
      { value: 'Checked', label: 'every platform order for a repeat' },
      { value: 'Net', label: 'payout worked out for the day' },
    ],
    sections: [
      { title: 'One place for every platform.', text: 'Platform orders sit next to your own, so the day’s sales and stock include them, and you can see how much went to commission.', points: ['Gross, commission and net per platform', 'Commission recorded with each order'], shot: 'aggregators' },
      { title: 'Straight to the kitchen.', text: 'Each order you enter shows on the kitchen screen as a delivery ticket, next to dine-in and online orders.', shot: 'kitchen' },
    ],
    modules: [
      { title: 'Order ID check', text: 'The same platform order is refused the second time.' },
      { title: 'Commission', text: 'Recorded with each order, so different deals stay correct.' },
      { title: 'Net payout', text: 'Gross less commission, for each platform, for the day.' },
      { title: 'Other platforms', text: 'Any other app can be entered as “Other”.' },
      { title: 'Kitchen ticket', text: 'The kitchen sees it like any other order.' },
      { title: 'Reports', text: 'Platform sales are part of your daily figures.' },
    ],
    faqs: [
      { q: 'Do Zomato and Swiggy orders come in automatically?', a: 'No. Vyapar Deepam is not connected to Zomato or Swiggy. Someone at the counter enters each order from the platform’s app. It takes a few taps, and the duplicate check stops the same order going in twice.' },
      { q: 'Why enter them at all?', a: 'So your kitchen works from one screen, your sales and stock include platform orders, and you can see how much commission you paid today.' },
      { q: 'Can I change the commission?', a: 'Yes. It is entered with each order, so different rates are recorded correctly.' },
    ],
    appPath: '/aggregators',
  },
  {
    slug: 'whatsapp-bills',
    name: 'Bills on WhatsApp',
    group: 'sell',
    short: 'Send the bill to the customer on WhatsApp in one tap.',
    intro: 'After a bill is saved, WhatsApp opens with the bill link already written. The customer opens a clean digital bill with your name, address, GST and the items, the same as the printed one.',
    shot: 'receipt',
    points: [
      'The bill link opened in WhatsApp with the customer’s number',
      'A digital bill page for every bill',
      'Your outlet’s name, address, FSSAI number and GSTIN on the bill',
      'Saves paper on small bills, and works without a printer',
    ],
    facts: [
      { value: '1', label: 'tap to send' },
      { value: '0', label: 'printers needed' },
      { value: 'Every', label: 'bill gets its own link' },
    ],
    sections: [
      { title: 'A bill that does not fade.', text: 'Thermal paper fades; a link does not. Customers can open their bill again whenever they need it.', shot: 'receipt' },
    ],
    modules: [
      { title: 'Day summary', text: 'Share the Z-report summary on WhatsApp.' },
      { title: 'Alerts', text: 'Share a Theft Control alert in one tap.' },
      { title: 'Campaigns', text: 'Send offers to regulars from your own WhatsApp.' },
      { title: 'Support', text: 'Reach our team on WhatsApp.' },
    ],
    faqs: [
      { q: 'Do I need the WhatsApp Business API?', a: 'No. The bill opens in the WhatsApp already on your phone or computer, with the message written. You press send.' },
      { q: 'What does the customer see?', a: 'A bill page with your outlet’s details, the items, the tax and the total.' },
    ],
  },
  {
    slug: 'gst-billing',
    name: 'GST billing',
    group: 'sell',
    short: 'GST on every bill, numbered invoices and exports for your accountant.',
    intro: 'Set your GST rate once. Every bill shows the tax split into CGST and SGST, your GSTIN when you want it printed, and an invoice number with your own prefix. At month end, export the sales for your accountant.',
    shot: 'reports',
    points: [
      'Your GST rate on every bill, split into CGST and SGST',
      'GSTIN and FSSAI number printed on the bill',
      'Invoice numbers with your own prefix, in one running series that never repeats',
      'Every bill as CSV, and a GSTR-1 style JSON of B2C sales',
    ],
    facts: [
      { value: 'CGST + SGST', label: 'on every bill' },
      { value: '1', label: 'running invoice series for the outlet' },
      { value: 'CSV + JSON', label: 'exports for your accountant' },
    ],
    sections: [
      { title: 'On every bill.', text: 'The tax, its split and your GSTIN print on the bill and appear on the digital bill.', shot: 'receipt' },
      { title: 'Month end, sorted.', text: 'Download the sales as CSV, and a GSTR-1 style JSON of B2C sales, from the sales reports page.', shot: 'reports' },
    ],
    modules: [
      { title: 'Tax rate', text: 'Set once in Settings; 0 if you do not charge GST.' },
      { title: 'GSTIN on the bill', text: 'Printed, or left off, as you choose.' },
      { title: 'Invoice prefix', text: 'Your own letters before every invoice number.' },
      { title: 'FSSAI number', text: 'Printed on every food bill.' },
      { title: 'CSV export', text: 'Every bill in a spreadsheet.' },
      { title: 'GSTR-1 style JSON', text: 'B2C sales in the GSTR-1 format, for your accountant to check.' },
    ],
    faqs: [
      { q: 'Does Vyapar Deepam file my GST return?', a: 'No. It gives you the figures and the export files. Filing stays with you or your accountant, who should check them before filing.' },
      { q: 'Can I bill without GST?', a: 'Yes. Set the rate to 0 and leave the GSTIN off the bill.' },
      { q: 'Does it support IGST?', a: 'Bills are made for sales within your state, with CGST and SGST. Inter-state IGST invoices are not supported.' },
    ],
    appPath: '/sales-reports',
  },

  // ---------------- Kitchen, tables & printing ----------------
  {
    slug: 'kitchen-tickets',
    name: 'Kitchen tickets (KOT)',
    group: 'kitchen',
    short: 'Every order reaches the kitchen the moment it is placed.',
    intro: 'Each order prints as a kitchen ticket with the table, the items, the portions and any notes, in large type. With direct printing, the bill and the ticket come out of one printer, with a pause between them to tear the bill off.',
    shot: 'kitchen',
    points: [
      'Table number, items, portions and notes on every ticket',
      'Large type the line can read',
      'Bill and ticket together, with a pause to tear the bill off',
      'Print a ticket again if one is lost',
    ],
    facts: [
      { value: '4 s', label: 'pause to tear the bill before the ticket' },
      { value: '58–80 mm', label: 'paper widths' },
      { value: '1', label: 'printer is enough' },
    ],
    sections: [
      { title: 'Paper or screen, or both.', text: 'Print tickets, show them on the kitchen display, or do both while the kitchen gets used to the screen.', shot: 'kitchen' },
    ],
    modules: [
      { title: 'Special requests', text: '“Less spicy” reaches the cook, not just the cashier.' },
      { title: 'Portions', text: 'Half and full are printed clearly.' },
      { title: 'Order type', text: 'Dine-in with the table, takeaway or delivery.' },
      { title: 'Reprint', text: 'Print a lost ticket again.' },
    ],
    faqs: [
      { q: 'Can bar items print on a separate ticket?', a: 'Not yet. A ticket prints with the whole order. On the kitchen display, kitchen and bar items can be shown separately.' },
      ...PRINT_FAQ.slice(1, 2),
    ],
  },
  {
    slug: 'kitchen-display',
    name: 'Kitchen display screen',
    group: 'kitchen',
    short: 'Orders on a screen in the kitchen, from new to ready.',
    intro: 'Open the kitchen display on any tablet, laptop or TV with a browser. Orders from the counter, the tables and your online page appear as tickets, with a chime, the minutes since each order, and a red border once a ticket passes 15 minutes.',
    shot: 'kitchen',
    points: [
      'Tickets from the counter, table guests, online orders and platform orders',
      'New → Start cooking → Ready to serve',
      'Kitchen and bar stations shown separately',
      'A chime for new tickets, with sound on or off',
      'Tickets older than 15 minutes turn red',
      'Starting a ticket marks the order as cooking',
    ],
    facts: [
      { value: '15 min', label: 'and a ticket turns red' },
      { value: '2', label: 'stations: kitchen and bar' },
      { value: 'Any', label: 'screen with a browser' },
    ],
    sections: [
      { title: 'From new to ready.', text: 'Cooks tap once to start a ticket and once when it is ready. The oldest tickets sit first, so nothing is forgotten at the back.', points: ['Oldest first', 'Minutes since each order', 'Notes from the guest in amber'], shot: 'kitchen' },
      { title: 'The counter knows too.', text: 'When the kitchen starts a ticket, the order shows as cooking on the ongoing orders list.', shot: 'ongoing' },
    ],
    modules: [
      { title: 'Stations', text: 'Each dish is set to the kitchen or the bar.' },
      { title: 'Chime', text: 'A short sound for every new ticket.' },
      { title: 'Late tickets', text: 'Red after 15 minutes.' },
      { title: 'Order source', text: 'Table guest, online or counter, shown on the ticket.' },
    ],
    faqs: [
      { q: 'What screen do I need?', a: 'Any tablet, laptop or smart TV that runs Chrome or Edge, signed in to your outlet. A kitchen staff login can be used for it.' },
      { q: 'Do I still need a kitchen printer?', a: 'No. The display can replace paper tickets, or run alongside them.' },
    ],
    appPath: '/kitchen',
  },
  {
    slug: 'floor-plan',
    name: 'Floor plan & tables',
    group: 'kitchen',
    short: 'Every table at a glance: free, ordering or waiting for the bill.',
    intro: 'Lay out your tables by section with their seats. The floor plan shows which tables are free, which are ordering and which have asked for the bill, with the running total. Tap a table to take its order.',
    shot: 'floor',
    points: [
      'Tables by section, with seats',
      'Free, ordering and bill requested, updated live',
      'Running total for each table',
      'Tap a table to open its order on the billing screen',
      'Release a table when the guests leave',
    ],
    facts: [
      { value: '3', label: 'table states, live' },
      { value: '1 tap', label: 'from table to order' },
      { value: 'Any', label: 'number of sections' },
    ],
    sections: [
      { title: 'The whole floor on one screen.', text: 'Main hall, family room and terrace, each with its tables. Colours show what each table needs.', shot: 'floor' },
    ],
    modules: [
      { title: 'Sections', text: 'Group tables the way your floor is laid out.' },
      { title: 'Seats', text: 'Know which table fits a group of six.' },
      { title: 'Running total', text: 'Counter and QR orders for the table, added up.' },
      { title: 'Release', text: 'Free a table for the next guests.' },
    ],
    faqs: [
      { q: 'Do guests have to use QR for the floor plan to work?', a: 'No. Orders taken at the counter for a table also show on the floor plan.' },
      { q: 'Who can add or remove tables?', a: 'The owner and managers.' },
    ],
    appPath: '/floor',
  },
  {
    slug: 'printing',
    name: 'Thermal printing',
    group: 'kitchen',
    short: 'Bills and tickets on 58, 72 or 80 mm printers, over USB or Bluetooth.',
    intro: 'Connect a USB or Bluetooth thermal printer from Chrome or Edge and print without the browser’s print window. The bill ends with a cut, and the printer pauses before the kitchen ticket so the bill can be torn off. Any other printer works through the browser.',
    shot: 'settings',
    points: [
      'ESC/POS thermal printers on 58, 72 or 80 mm paper',
      'Direct printing over USB or Bluetooth from Chrome or Edge',
      'Reconnects to a USB printer you have used before',
      'Three fonts and three text sizes for the bill',
      '1 to 4 copies per bill',
      'Browser printing as a fallback, for any printer',
    ],
    facts: [
      { value: '3', label: 'paper widths' },
      { value: '2', label: 'connections: USB and Bluetooth' },
      { value: '4 s', label: 'tear pause between bill and ticket' },
    ],
    sections: [
      { title: 'Set up once.', text: 'Choose your paper width, font, text size and number of copies in Settings. The bill is sized slightly narrower than the roll, so nothing is cut off at the edge.', shot: 'settings' },
    ],
    modules: [
      { title: 'USB', text: 'Plug in, pair once from Chrome or Edge.' },
      { title: 'Bluetooth', text: 'Pair a Bluetooth thermal printer from the browser.' },
      { title: 'Paper', text: '58, 72 or 80 mm rolls.' },
      { title: 'Fonts', text: 'Clean, compact or monospace, in three sizes.' },
    ],
    faqs: PRINT_FAQ,
    appPath: '/printing',
  },

  // ---------------- Menu & stock ----------------
  {
    slug: 'menu-management',
    name: 'Menu management',
    group: 'stock',
    short: 'Categories, prices, portions and availability, all in one place.',
    intro: 'Add categories and dishes with full and half prices, switch dishes off when they run out, and choose whether each dish goes to the kitchen or the bar screen. Every price change is written to the audit log.',
    shot: 'menu',
    points: [
      'Categories with full and half prices',
      'Several menu cards, such as Main and Beverages',
      'Turn a dish off when it runs out',
      'Kitchen or bar station for each dish',
      'Track stock for the dishes you choose',
      'Price changes recorded in the audit log',
    ],
    facts: [
      { value: '2', label: 'prices per dish: full and half' },
      { value: '1 tap', label: 'to switch a dish off' },
      { value: 'Every', label: 'price change on record' },
    ],
    sections: [
      { title: 'The menu your staff bill from.', text: 'What you change here shows on the billing screen, the table menu and your online page straight away.', shot: 'menu' },
    ],
    modules: [
      { title: 'Menu from a photo', text: 'Start from a picture of your menu card.' },
      { title: 'Sample menu', text: 'A new outlet can try billing with a sample menu.' },
      { title: 'Availability', text: 'Sold out today, back tomorrow.' },
      { title: 'Audit', text: 'Who changed which price, and when.' },
    ],
    faqs: [
      { q: 'Can I load my menu from a photo?', a: 'Yes. Photograph your menu card and the dishes and prices are read for you. You check every item before it is saved.' },
      { q: 'Is there a sample menu to try?', a: 'Yes. A new outlet starts with a sample menu. Clear it whenever you like; it does not come back by itself.' },
    ],
    appPath: '/menu-dashboard',
  },
  {
    slug: 'menu-from-photo',
    name: 'Menu from a photo',
    group: 'stock',
    short: 'Photograph your menu card. The dishes and prices are read for you.',
    intro: 'Take a clear photo of your menu card or price board. Google’s Gemini AI reads the dishes, sections and prices, including half and full prices. You check every item, fix anything that was misread, and then add them to your menu or replace it.',
    shot: 'menu',
    points: [
      'Reads dishes, sections and prices from a photo',
      'Half and full prices where your card has them',
      'You check every item before anything is saved',
      'Add to your menu, or replace it',
      'Photos that are not menus are refused',
    ],
    facts: [
      { value: '1', label: 'photo to start' },
      { value: 'Every', label: 'item shown to you before saving' },
      { value: '0', label: 'photos stored in your account' },
    ],
    sections: [
      { title: 'Minutes, not an evening of typing.', text: 'A long menu card used to mean an evening of typing. Now it is a photo and a check.', shot: 'menu' },
    ],
    modules: [
      { title: 'Sections', text: 'Categories are kept as they are on your card.' },
      { title: 'Portions', text: 'Half and full prices are read when they are shown.' },
      { title: 'Review', text: 'Correct names and prices before saving.' },
      { title: 'Add or replace', text: 'Keep your current menu, or start fresh.' },
    ],
    faqs: [
      { q: 'What if a price is read wrong?', a: 'You see every dish and price before saving, and can correct it. You can also edit any dish later.' },
      { q: 'Is my photo kept?', a: 'No. The photo is sent to be read and is not stored in your account.' },
      { q: 'What makes a good photo?', a: 'The whole card, flat, in good light, with the prices readable. Photograph a long menu one page at a time.' },
    ],
    appPath: '/menu-dashboard',
  },
  {
    slug: 'inventory',
    name: 'Stock & ingredients',
    group: 'stock',
    short: 'Know what is running low before the rush.',
    intro: 'Track stock for the dishes you sell and the raw materials you buy. Set a minimum level for each ingredient, and see what is low on the Notifications page before service starts.',
    shot: 'raw-materials',
    points: [
      'Stock for the dishes you choose to track',
      'Raw materials with units and a minimum level',
      'Low stock and low ingredients listed in Notifications',
      'Evening stock count against sales, with an alert when they do not match',
      'A log of stock changes',
    ],
    facts: [
      { value: 'Min', label: 'level for every ingredient' },
      { value: 'Live', label: 'low-stock alerts' },
      { value: 'Daily', label: 'count checked against sales' },
    ],
    sections: [
      { title: 'Ingredients with a minimum.', text: 'Chicken below 25 kg, oil below 15 litres: low items are highlighted, and the dashboard warns you.', shot: 'raw-materials' },
      { title: 'Dish stock that sells down.', text: 'For dishes you track, stock goes down with every sale and shows on the billing screen.', shot: 'stock' },
      { title: 'Alerts in one place.', text: 'Notifications lists low ingredients, low products and expiring stock, and clears each one when it is fixed.', shot: 'notifications' },
    ],
    modules: [
      { title: 'Units', text: 'Kilograms, litres, pieces: whatever you buy in.' },
      { title: 'Stock count', text: 'Count what is left and compare it with sales.' },
      { title: 'Alerts', text: 'Low items on the dashboard and in Notifications.' },
      { title: 'Retail stock', text: 'Packaged goods with barcodes and batches.' },
    ],
    faqs: [
      { q: 'Does it deduct ingredients by recipe?', a: 'Not by your own recipes yet. For dishes you have set to track stock, the count goes down with each sale and a sold-out dish cannot be added to a bill. For ingredients you record what you buy and count. There is also an optional setting, off by default, that lowers rice, chicken, oil and masala by a standard estimate when matching dishes sell; a count corrects any difference.' },
      { q: 'Can I see what is low before service?', a: 'Yes. The dashboard and the Notifications page list every ingredient below its minimum.' },
    ],
    appPath: '/raw-materials',
  },
  {
    slug: 'retail-barcode',
    name: 'Retail products & barcodes',
    group: 'stock',
    short: 'Packaged goods with barcodes, sold from the same counter.',
    intro: 'Add packaged items with their barcode, price, cost, GST rate and stock. Scan them at the counter with any barcode scanner that types into the screen, and the batch that expires first is sold first.',
    shot: 'products',
    points: [
      'Barcode, category, price, cost and GST rate for each product',
      'Scan on the billing screen to add to the bill',
      'A low-stock level for each product, with an alert',
      'Batches with expiry dates; the one that expires first sells first',
      'Returned items go back on the shelf',
    ],
    facts: [
      { value: '1 scan', label: 'adds an item to the bill' },
      { value: 'FEFO', label: 'first-expiring stock sells first' },
      { value: 'Live', label: 'stock after every sale' },
    ],
    sections: [
      { title: 'A shelf next to your kitchen.', text: 'Water bottles, chips, sweets in boxes: sell packaged goods from the same bill as your food.', shot: 'products' },
    ],
    modules: [
      { title: 'Barcodes', text: 'Scan, or type the code.' },
      { title: 'Cost and price', text: 'Both recorded for every product.' },
      { title: 'Low stock', text: 'A warning level for each product.' },
      { title: 'Batches', text: 'Expiry dates from your purchase bills.' },
    ],
    faqs: [
      { q: 'Which barcode scanners work?', a: 'USB or Bluetooth scanners that act as a keyboard, which is how most scanners work out of the box. Click the scan box on the billing screen and scan.' },
      { q: 'Can I sell by weight?', a: 'Not with a weighing scale. Add items per pack or per weight (250 g, 500 g, 1 kg) as separate products, or use a temporary item for a one-off amount.' },
    ],
    appPath: '/products',
  },
  {
    slug: 'purchases-and-expiry',
    name: 'Purchases, expiry & returns',
    group: 'stock',
    short: 'Supplier bills, dated batches, expiry alerts and returns.',
    intro: 'Record each supplier bill with its items, cost and expiry dates. Every line becomes a dated batch, so you see what expires when and write off what has gone bad. Returns are taken against the original bill, and never for more than was sold.',
    shot: 'purchases',
    points: [
      'Suppliers with phone and GSTIN',
      'Purchase bills with items, cost, total and amount paid',
      'Each line becomes a batch with its expiry date',
      'An expiry list with your own warning days, and write-off',
      'Returns against a bill, never more than was sold',
      'The refund method and the reason recorded with each return',
    ],
    facts: [
      { value: 'Every', label: 'purchase line gets an expiry date' },
      { value: '7 days', label: 'default expiry warning, yours to change' },
      { value: '0', label: 'returns beyond what was sold' },
    ],
    sections: [
      { title: 'Supplier bills, kept.', text: 'Each purchase shows its supplier, invoice number, total and what you have paid, so the balance you owe is clear.', shot: 'purchases' },
      { title: 'Expiry before it hurts.', text: 'Batches that have expired or will soon are listed first, and expired stock can be written off in one step.', shot: 'expiry' },
      { title: 'Returns with a reason.', text: 'Choose the bill, the items and the quantity. The refund and the reason are recorded, and retail items go back to stock.', shot: 'returns' },
    ],
    modules: [
      { title: 'Suppliers', text: 'Name, phone and GSTIN.' },
      { title: 'Paid and due', text: 'What each purchase cost and what is still to pay.' },
      { title: 'Write-off', text: 'Expired stock removed from the shelf.' },
      { title: 'Refunds', text: 'Recorded against the original bill.' },
    ],
    faqs: [
      { q: 'Does it track what I owe suppliers?', a: 'Each purchase bill shows its total and the amount paid, so the difference is what is still due.' },
      { q: 'Can I change the expiry warning?', a: 'Yes. Set the number of days in Settings.' },
    ],
    appPath: '/purchases',
  },

  // ---------------- Money & reports ----------------
  {
    slug: 'cash-and-khata',
    name: 'Cash drawer & khata',
    group: 'money',
    short: 'Shift cash, cash drops, expenses and credit customers.',
    intro: 'Open the shift with a counted float. Cash bills go into the drawer by themselves; record cash in, cash out and cash drops, and close the shift against what is really in the drawer. Credit customers (khata) have their own page.',
    shot: 'cash-drawer',
    points: [
      'Open the shift with a counted float',
      'Cash bills added to the drawer automatically',
      'Cash in, cash out and mid-shift cash drops',
      'Close against counted cash, with a reason for any difference',
      'Expenses by category',
      'Khata: dues by customer, credit limits and payments',
    ],
    facts: [
      { value: 'Auto', label: 'cash bills added to the drawer' },
      { value: '1', label: 'reason recorded for any short or over' },
      { value: 'Limit', label: 'on credit for each khata customer' },
    ],
    sections: [
      { title: 'A drawer that adds itself up.', text: 'Opening float, cash bills, cash in and cash out: the expected cash is always on screen.', shot: 'cash-drawer' },
      { title: 'Khata without the notebook.', text: 'Every credit customer with what they owe, their limit and their payments. Record part payments as they come.', shot: 'khata' },
      { title: 'Expenses where you can see them.', text: 'Gas, vegetables, rent and repairs, by category, so the day’s profit is closer to the truth.', shot: 'expenses' },
    ],
    modules: [
      { title: 'Counted float', text: 'Start every shift from a known amount.' },
      { title: 'Cash drops', text: 'Move cash to the safe, on record.' },
      { title: 'Short or over', text: 'A reason is required for any difference.' },
      { title: 'Part payments', text: 'Customers can clear their due in parts.' },
    ],
    faqs: [
      { q: 'Can staff take cash out without me knowing?', a: 'Cash out can need a manager’s PIN, and every cash entry is written to the audit log.' },
      { q: 'Can a customer pay part of their due?', a: 'Yes. Record a payment of any amount against the customer’s due.' },
    ],
    appPath: '/cash-drawer',
  },
  {
    slug: 'reports-and-exports',
    name: 'Sales reports & exports',
    group: 'money',
    short: 'Today, this week, this month, with CSV and GSTR-1 exports.',
    intro: 'See sales for today, yesterday, this week or this month, the chart by day, month or year, the payment split and the top-selling items. Export every bill to a spreadsheet for your accountant.',
    shot: 'reports',
    points: [
      'Today, yesterday, this week and this month',
      'Charts by day, month or year',
      'Cash, UPI, card and credit split',
      'Top-selling items',
      'Every bill as CSV, and a GSTR-1 style JSON',
      'Order history with filters and reprint',
    ],
    facts: [
      { value: '4', label: 'quick periods, from today to this month' },
      { value: 'CSV', label: 'of every bill' },
      { value: 'Live', label: 'dashboard that refreshes itself' },
    ],
    sections: [
      { title: 'The numbers that matter.', text: 'Sales, the payment split and what sold best, for the period you choose.', shot: 'reports' },
      { title: 'Every bill, findable.', text: 'Search and filter the order history, open any bill and print it again.', shot: 'history' },
      { title: 'Today, at a glance.', text: 'The dashboard shows today’s revenue, orders, kitchen orders, cash and expenses, and refreshes itself.', shot: 'dashboard' },
    ],
    modules: [
      { title: 'Periods', text: 'Today, yesterday, this week, this month.' },
      { title: 'Payment split', text: 'Cash, UPI, card and khata.' },
      { title: 'Top items', text: 'Your best sellers, by quantity.' },
      { title: 'Exports', text: 'CSV and GSTR-1 style JSON.' },
    ],
    faqs: [
      { q: 'Can my accountant get the data?', a: 'Yes. Export the bills as CSV and the B2C sales as a GSTR-1 style JSON, and send both.' },
      { q: 'Can I see last month?', a: 'Yes. The chart can show months and years, and the Z-report shows any single day.' },
    ],
    appPath: '/sales-reports',
  },
  {
    slug: 'day-end-report',
    name: 'Day-end Z-report',
    group: 'money',
    short: 'One page that closes the day: sales, payments, cash and exceptions.',
    intro: 'At closing, the Z-report shows the day’s gross sales, discounts, tips and extras, the payment split, the cash that should be in the drawer, the top items, voided bills and anything unusual. Share the summary on WhatsApp in one tap.',
    shot: 'z-report',
    points: [
      'Gross sales, discounts, tips and extras',
      'Payment split and the cash expected in the drawer',
      'Opening float, cash in and cash out',
      'Voided bills and the day’s exceptions',
      'Top items',
      'Any past day, and a WhatsApp summary',
    ],
    facts: [
      { value: '1', label: 'page to close the day' },
      { value: '1 tap', label: 'to share on WhatsApp' },
      { value: 'Any', label: 'day, not just today' },
    ],
    sections: [
      { title: 'Close the day in a minute.', text: 'Everything you used to add up on paper at midnight, on one screen.', shot: 'z-report' },
    ],
    modules: [
      { title: 'Gross and net', text: 'Sales before and after discounts.' },
      { title: 'Expected cash', text: 'What the drawer should hold.' },
      { title: 'Voids', text: 'Every voided bill for the day.' },
      { title: 'Exceptions', text: 'Anything unusual, flagged.' },
    ],
    faqs: [
      { q: 'Who can see the Z-report?', a: 'The owner and managers.' },
    ],
    appPath: '/z-report',
  },

  // ---------------- Customers & growth ----------------
  {
    slug: 'loyalty',
    name: 'Loyalty points',
    group: 'grow',
    short: 'Points on every bill for customers who give their number.',
    intro: 'Choose how many points a customer earns for every ₹100 and what a point is worth. Points are added when the bill has a valid mobile number, and customers redeem them at the counter.',
    shot: 'loyalty',
    points: [
      'Points per ₹100, set by you',
      'The value of a point, set by you',
      'Earned automatically when a mobile number is on the bill',
      'Redeemed at checkout',
      'Members with points, visits and total spend',
    ],
    facts: [
      { value: 'Auto', label: 'points with a mobile number' },
      { value: 'Yours', label: 'earn rate and point value' },
      { value: 'Visits', label: 'and spend for every member' },
    ],
    sections: [
      { title: 'Know your regulars.', text: 'See who visits most and spends most, and how many points they have waiting.', shot: 'loyalty' },
    ],
    modules: [
      { title: 'Earn rate', text: 'Points per ₹100 spent.' },
      { title: 'Point value', text: 'What a point is worth at the counter.' },
      { title: 'Redeem', text: 'At checkout, up to the points available.' },
      { title: 'Campaigns', text: 'Send members an offer on WhatsApp.' },
    ],
    faqs: [
      { q: 'Do customers need a card or an app?', a: 'No. Their mobile number is their loyalty account.' },
    ],
    appPath: '/loyalty',
  },
  {
    slug: 'offers-and-coupons',
    name: 'Offers & coupons',
    group: 'grow',
    short: 'Percentage or flat discounts with a code, a minimum order and an end date.',
    intro: 'Create a coupon code for a percentage or a flat amount off, with a minimum order, an end date and a limit on uses. Pause it when the offer ends; uses are counted for you.',
    shot: 'coupons',
    points: [
      'Percentage or flat discounts',
      'Minimum order value',
      'Valid-until date',
      'Maximum number of uses, and a count of uses',
      'Pause and resume an offer',
    ],
    facts: [
      { value: '2', label: 'kinds: percentage and flat' },
      { value: 'Auto', label: 'count of uses' },
      { value: '1 tap', label: 'to pause an offer' },
    ],
    sections: [
      { title: 'Offers you can count.', text: 'Every code shows how often it has been used, so you know which offers bring people in.', shot: 'coupons' },
    ],
    modules: [
      { title: 'Codes', text: 'WEEKEND10, FLAT50: your own words.' },
      { title: 'Minimum order', text: 'Offers only above an amount you choose.' },
      { title: 'End date', text: 'Offers stop by themselves.' },
      { title: 'Use limit', text: 'Cap how many times a code works.' },
    ],
    faqs: [
      { q: 'How does the cashier apply a coupon?', a: 'They type the code at checkout. The discount is checked against the minimum order and the end date before it is applied.' },
    ],
    appPath: '/marketing',
  },
  {
    slug: 'whatsapp-campaigns',
    name: 'WhatsApp campaigns',
    group: 'grow',
    short: 'Send an offer to your regulars on WhatsApp.',
    intro: 'Write a message once and choose who receives it: loyalty members with a minimum number of visits, khata customers, or both. Each message opens in WhatsApp with the text filled in, you tap send, and the campaign remembers who has received it.',
    shot: 'campaigns',
    points: [
      'An audience from loyalty members and khata customers',
      'A minimum-visits filter',
      'Each message opens in WhatsApp, ready to send',
      'A record of who has been sent the message',
      'Only for customers who agreed to hear from you',
    ],
    facts: [
      { value: '₹0', label: 'per message from us' },
      { value: '1 tap', label: 'per customer to send' },
      { value: 'Sent', label: 'list kept for each campaign' },
    ],
    sections: [
      { title: 'Personal, not spam.', text: 'Messages go from your own WhatsApp, one customer at a time, to people who already know you.', shot: 'campaigns' },
    ],
    modules: [
      { title: 'Audience', text: 'Loyalty members, khata customers, or both.' },
      { title: 'Visits filter', text: 'Only customers who come often.' },
      { title: 'Ready text', text: 'The message is filled in for every customer.' },
      { title: 'Sent list', text: 'See who has received it.' },
    ],
    faqs: [
      { q: 'Is this bulk messaging?', a: 'No. Each message opens in your own WhatsApp and you press send, one customer at a time. Send only to customers who have agreed to hear from you.' },
    ],
    appPath: '/campaigns',
  },
  {
    slug: 'multi-branch',
    name: 'Multiple branches',
    group: 'grow',
    short: 'See today’s totals for every branch in one place.',
    intro: 'Each branch keeps its own account, menu and staff. A branch links to the group owner with an Outlet ID, and the owner sees today’s bills, sales, cash and refunds for every linked branch together. A branch can stop sharing at any time.',
    points: [
      'Each branch keeps its own account and data',
      'Branches link with an Outlet ID',
      'Group totals for today: bills, sales, cash in and refunds',
      'Each branch’s figures side by side',
      'A branch can stop sharing whenever it wants',
    ],
    facts: [
      { value: '1', label: 'view for every branch' },
      { value: 'Own', label: 'account and data per branch' },
      { value: 'Any time', label: 'a branch can stop sharing' },
    ],
    sections: [],
    modules: [
      { title: 'Outlet ID', text: 'The key a branch uses to link.' },
      { title: 'Group totals', text: 'Today’s figures across branches.' },
      { title: 'Per branch', text: 'Bills, sales and cash in for each.' },
      { title: 'Privacy', text: 'Shared only when the branch chooses.' },
    ],
    faqs: [
      { q: 'Does each branch need its own plan?', a: 'Yes. Each branch is its own outlet account with its own plan.' },
    ],
    appPath: '/branches',
  },

  // ---------------- Staff & control ----------------
  {
    slug: 'staff-and-security',
    name: 'Staff roles & PINs',
    group: 'control',
    short: 'Each person has a PIN and a role. Each action is recorded.',
    intro: 'Give every person a role and a four-digit PIN, and choose what each role may do. Staff sign in from their own link or a shared device, and the counter locks after ten minutes idle until the next person enters their PIN.',
    shot: 'staff',
    points: [
      'Roles: owner, manager, cashier, waiter and kitchen',
      'A permissions grid you can change for each role',
      'Each staff member’s own sign-in link, with a PIN keypad',
      'The PIN locks after three wrong tries',
      'The counter locks after ten minutes idle',
      'An employee register with roles and salaries',
    ],
    facts: [
      { value: '5', label: 'roles' },
      { value: '3', label: 'wrong PINs and the PIN locks' },
      { value: '10 min', label: 'idle and the counter locks' },
    ],
    sections: [
      { title: 'Everyone signs in as themselves.', text: 'Each bill, void and discount carries the name of the person who did it.', shot: 'staff' },
      { title: 'A PIN, not a password.', text: 'Staff open their link on the counter or their own phone and enter their four-digit PIN.', shot: 'staff-login' },
      { title: 'Your team, on record.', text: 'Keep each employee’s role, phone number, salary and joining date in one place.', shot: 'employees' },
    ],
    modules: [
      { title: 'Permissions', text: 'Decide what each role can open and do.' },
      { title: 'Approvals', text: 'Manager PIN for voids, big discounts and cash out.' },
      { title: 'Lockout', text: 'Three wrong PINs lock it for a few minutes.' },
      { title: 'Shared devices', text: '“Who is working?” before the counter opens.' },
    ],
    faqs: [
      { q: 'Can a waiter see the sales reports?', a: 'Only if you allow it. You set each role’s permissions, and the audit log and Theft Control are for the owner only.' },
      { q: 'What if someone forgets their PIN?', a: 'The owner sets a new one from Staff & PINs.' },
    ],
    appPath: '/staff-access',
  },
  {
    slug: 'theft-control',
    name: 'Theft Control',
    group: 'control',
    short: 'Approvals, alerts and a full audit log for the owner.',
    intro: 'Voids, big discounts and cash going out can need a manager’s PIN. Every sensitive action goes into an audit log that cannot be edited, unusual patterns are flagged as exceptions, and any alert can be shared on WhatsApp in one tap.',
    shot: 'theft',
    points: [
      'Manager PIN for voids, discounts above your limit and cash out',
      'Audit log of voids, discounts, approvals, cash drops, staff meals and price changes',
      'Daily exceptions: a high void rate, a low average bill, discounts bunched in the afternoon, a falling cash share, repeat refunds',
      'Alerts with a one-tap WhatsApp share',
      'Staff meals and mid-shift cash drops on record',
      'Evening stock count checked against sales',
    ],
    facts: [
      { value: 'Every', label: 'void and big discount needs a reason' },
      { value: '0', label: 'edits possible to the audit log' },
      { value: 'Owner', label: 'reads it; staff sessions never do' },
    ],
    sections: [
      { title: 'The day, checked for you.', text: 'Voids against yesterday, discounts given, unread alerts and each cashier’s figures, on one screen.', shot: 'theft' },
      { title: 'A record nobody can edit.', text: 'Every sensitive action with who did it, who approved it, when, and the amount. Filter it, and export it.', shot: 'audit' },
    ],
    modules: [
      { title: 'Void approval', text: 'Choose who can void, and when a manager must approve.' },
      { title: 'Discount limit', text: 'Above your limit, a manager’s PIN is needed.' },
      { title: 'Exceptions', text: 'Patterns flagged only when there is enough data.' },
      { title: 'Alert settings', text: 'Choose which alerts you receive.' },
    ],
    faqs: [
      { q: 'Who can see Theft Control?', a: 'The owner. Staff sessions never see it. Platform administrators can open it when they support you.' },
      { q: 'Will one mistake raise an alarm?', a: 'No. Each check waits for enough data, so a single slip on a quiet day is not reported as a pattern.' },
    ],
    appPath: '/theft-control',
  },
];

export const INDUSTRIES: Industry[] = [
  // ---------------- Restaurants & dining ----------------
  {
    slug: 'restaurant',
    name: 'Restaurant',
    group: 'dining',
    short: 'Dine-in service with tables, kitchen and counter on one system.',
    intro: 'For restaurants and dhabas where guests sit at tables, order, and pay at the counter. Tables, kitchen tickets and the bill stay in step.',
    shot: 'floor',
    pains: ['Orders get lost between the floor and the kitchen', 'Bills take long at the end of the night', 'No clear view of what sold and what was wasted'],
    solutions: ['Tables and kitchen tickets on the same order', 'Bill at the counter or from the table', 'Daily sales, cash and stock in one place'],
    features: ['floor-plan', 'kitchen-display', 'counter-billing', 'table-ordering', 'theft-control', 'day-end-report', 'gst-billing', 'inventory'],
    highlights: [
      { title: 'From the table to the kitchen in one tap.', text: 'Tap a table on the floor plan, add the dishes, and the kitchen sees the ticket at once, with the table number and any notes.', points: ['Live table status', 'Kitchen display or printed KOT', 'Running total per table'], shot: 'floor' },
      { title: 'Close the night in a minute.', text: 'The Z-report adds up the day: sales, the payment split, expected cash, voids and anything unusual.', shot: 'z-report' },
    ],
    faqs: [
      { q: 'Can waiters take orders on their phone?', a: 'Yes. A waiter signs in with their own link and PIN and takes the order on the billing screen. It reaches the kitchen like any other order.' },
      { q: 'Can guests order from the table?', a: 'Yes, with table QR ordering. Each round goes to the kitchen and adds to the table’s bill.' },
    ],
  },
  {
    slug: 'fine-dining',
    name: 'Fine dining',
    group: 'dining',
    short: 'Sections, seats, service charge and a quiet, exact bill.',
    intro: 'For family restaurants and fine-dining rooms with sections, larger tables and a service charge. Staff see every table’s status, the kitchen sees every note, and the bill is exact.',
    shot: 'floor',
    pains: ['Tables in several rooms that nobody sees at once', 'Special requests that never reach the kitchen', 'Discounts and voids that the owner hears about later'],
    solutions: ['A floor plan by section, with seats and live status', 'Notes printed on the ticket and shown on the kitchen screen', 'Manager PIN for voids and big discounts, on record'],
    features: ['floor-plan', 'kitchen-display', 'counter-billing', 'theft-control', 'gst-billing', 'whatsapp-bills', 'loyalty', 'staff-and-security'],
    highlights: [
      { title: 'Every room on one screen.', text: 'Main hall, family room, terrace: each section with its tables, seats and status.', shot: 'floor' },
      { title: 'Service charge, done right.', text: 'Set a service charge percentage once; it is added at checkout and shown on the bill.', shot: 'pos' },
    ],
    faqs: [
      { q: 'Can I add a service charge?', a: 'Yes. Set the percentage in Settings and it is added at checkout.' },
      { q: 'Can the bill be sent instead of printed?', a: 'Yes. Send it on WhatsApp as a digital bill.' },
    ],
  },
  {
    slug: 'qsr',
    name: 'Quick service (QSR)',
    group: 'dining',
    short: 'A fast counter, a busy kitchen and orders from every direction.',
    intro: 'For quick-service restaurants and fast-food counters: short queues, quick bills, a kitchen that works from a screen, and orders from your own online page and the delivery platforms.',
    shot: 'pos',
    pains: ['Queues at lunch and dinner', 'Orders from the counter, phone and delivery apps in different places', 'A kitchen that loses track at peak time'],
    solutions: ['Quick item taps and search on the billing screen', 'Online and platform orders on the same kitchen screen', 'Late tickets turn red after 15 minutes'],
    features: ['counter-billing', 'kitchen-display', 'online-ordering', 'aggregator-orders', 'offers-and-coupons', 'reports-and-exports', 'printing', 'loyalty'],
    highlights: [
      { title: 'Faster at the counter.', text: 'Categories, search and big buttons, built for a queue.', shot: 'pos' },
      { title: 'One kitchen screen for every order.', text: 'Counter, online and platform orders, oldest first, with the minutes since each one.', shot: 'kitchen' },
    ],
    faqs: [
      { q: 'Can I take Zomato and Swiggy orders here?', a: 'You can enter them at the counter so they reach the kitchen and your reports. They are not received automatically.' },
    ],
  },
  {
    slug: 'cafe',
    name: 'Café',
    group: 'dining',
    short: 'Fast counter service for coffee, snacks and meals.',
    intro: 'For cafés where customers order at the counter and collect their food. Quick bills, a clear menu and a ticket for the kitchen and the coffee bar.',
    shot: 'pos',
    pains: ['A long queue at the counter', 'Mistakes between the counter and the coffee bar', 'Hard to track the day’s best sellers'],
    solutions: ['Quick item taps, and half or full portions', 'Kitchen and bar items split on the kitchen screen', 'Top items in the reports'],
    features: ['counter-billing', 'kitchen-display', 'loyalty', 'offers-and-coupons', 'reports-and-exports', 'whatsapp-campaigns', 'printing', 'online-ordering'],
    highlights: [
      { title: 'The bar sees only the drinks.', text: 'Set each drink to the bar station, and the bar’s screen shows only what it needs to make.', shot: 'kitchen' },
      { title: 'Regulars who come back.', text: 'Points on every bill with a mobile number, and an offer on WhatsApp when it is quiet.', shot: 'loyalty' },
    ],
    faqs: [
      { q: 'Can the coffee bar have its own screen?', a: 'Yes. Open the kitchen display on a second screen and filter it to the bar station.' },
    ],
  },
  {
    slug: 'bar-and-pub',
    name: 'Bar & pub',
    group: 'dining',
    short: 'Tables, tabs and a manager PIN for voids and discounts.',
    intro: 'For bars and pubs where guests run a tab, order at the table and pay at the end. Voids and discounts need a manager’s PIN, and the owner sees every one.',
    shot: 'theft',
    pains: ['Staff can void or discount without anyone knowing', 'Tabs get lost or disputed', 'Cash does not match at the end of the shift'],
    solutions: ['Manager PIN for voids and large discounts, with a reason', 'Open table bills that add up through the night', 'Cash counted at the start and end of the shift'],
    features: ['theft-control', 'floor-plan', 'staff-and-security', 'cash-and-khata', 'kitchen-display', 'day-end-report', 'counter-billing', 'reports-and-exports'],
    highlights: [
      { title: 'Every void has a name on it.', text: 'Who voided, who approved, the amount and the reason, in a log that cannot be edited.', shot: 'audit' },
      { title: 'A drawer that tallies.', text: 'Counted float, cash drops to the safe, and a reason for every short or over.', shot: 'cash-drawer' },
    ],
    faqs: [
      { q: 'Can a table run a tab all evening?', a: 'Yes. Orders keep adding to the table until you bill and release it.' },
    ],
  },
  {
    slug: 'cloud-kitchen',
    name: 'Cloud kitchen',
    group: 'dining',
    short: 'Delivery and online orders without a dining room.',
    intro: 'For kitchens that cook for delivery: your own online page and the platforms, all on one kitchen screen, with the commission worked out every day.',
    shot: 'aggregators',
    pains: ['Orders from several apps to track', 'Packing errors on busy days', 'Not knowing what the platforms really cost you'],
    solutions: ['Your own online ordering page with no commission', 'Platform orders entered once and sent to the kitchen', 'Gross, commission and net for each platform, every day'],
    features: ['aggregator-orders', 'online-ordering', 'kitchen-display', 'inventory', 'reports-and-exports', 'menu-management', 'whatsapp-campaigns', 'gst-billing'],
    highlights: [
      { title: 'What the platforms really cost.', text: 'Each platform order carries its commission, so the day’s net payout is clear.', shot: 'aggregators' },
      { title: 'Your own orders, no commission.', text: 'Share your ordering link with regulars, and keep the whole bill.', shot: 'online-order' },
    ],
    faqs: [
      { q: 'Do platform orders arrive automatically?', a: 'No. They are entered at the counter, which takes a few taps, and the same order cannot be entered twice.' },
    ],
  },
  {
    slug: 'tiffin-centre',
    name: 'Tiffin centre',
    group: 'dining',
    short: 'A morning rush of idli, dosa and parcels, and regulars on credit.',
    intro: 'For tiffin centres and breakfast counters: dozens of small bills before ten, parcels going out all morning, and regular customers who settle at the end of the month.',
    shot: 'pos',
    pains: ['A queue of small bills every morning', 'Parcels and dine-in mixed up', 'Monthly accounts kept in a notebook'],
    solutions: ['Quick taps for a short, fast menu', 'Takeaway and dine-in on the same screen', 'Khata with a running due for each regular'],
    features: ['counter-billing', 'cash-and-khata', 'kitchen-tickets', 'reports-and-exports', 'printing', 'whatsapp-bills', 'inventory', 'day-end-report'],
    highlights: [
      { title: 'Small bills, fast.', text: 'Idli, dosa, vada, coffee: tap, take the payment, print or send. The next customer is already waiting.', shot: 'pos' },
      { title: 'Monthly accounts, kept.', text: 'Regulars’ dues add up on their khata, and part payments are recorded as they come.', shot: 'khata' },
    ],
    faqs: [
      { q: 'Can I run it on one phone?', a: 'Yes. The billing screen works on a phone, and a Bluetooth printer is optional.' },
    ],
  },
  {
    slug: 'caterer',
    name: 'Caterer',
    group: 'dining',
    short: 'Event orders, advance payments and a clear record for each function.',
    intro: 'For caterers who cook for weddings and functions. Keep each order with its items, its payments and its dues.',
    shot: 'khata',
    pains: ['Advance payments spread across notebooks', 'Dues from families that are hard to chase', 'Stock bought for one event and not used'],
    solutions: ['Orders with items and payments', 'Khata for dues by customer', 'Purchases and stock for what you buy'],
    features: ['cash-and-khata', 'counter-billing', 'purchases-and-expiry', 'inventory', 'whatsapp-bills', 'gst-billing', 'reports-and-exports', 'day-end-report'],
    highlights: [
      { title: 'Dues you can see.', text: 'What each family or company owes, their limit and every part payment.', shot: 'khata' },
      { title: 'What you bought for the event.', text: 'Supplier bills with their totals and what you have paid.', shot: 'purchases' },
    ],
    faqs: [
      { q: 'Can I record an advance?', a: 'Bill the order and record the payment received; the balance stays on the customer’s khata until it is paid.' },
    ],
  },

  // ---------------- Counters, stalls & sweets ----------------
  {
    slug: 'bakery',
    name: 'Bakery',
    group: 'counter',
    short: 'Counter sales, fresh stock, packaged goods and credit accounts.',
    intro: 'For bakeries that sell over the counter, to walk-in customers and to shops on credit, with packaged goods on the shelf.',
    shot: 'products',
    pains: ['Counting stock by hand each morning', 'Credit customers kept in a notebook', 'Packaged goods that expire on the shelf'],
    solutions: ['Stock for the items you track', 'Khata for credit customers', 'Batches with expiry dates, and alerts before they expire'],
    features: ['counter-billing', 'retail-barcode', 'purchases-and-expiry', 'cash-and-khata', 'inventory', 'reports-and-exports', 'loyalty', 'printing'],
    highlights: [
      { title: 'The shelf and the oven, together.', text: 'Bill fresh items and barcoded packs on the same bill.', shot: 'products' },
      { title: 'Nothing expires unnoticed.', text: 'Batches close to their expiry date are listed first, and Notifications warns you.', shot: 'expiry' },
    ],
    faqs: [
      { q: 'Can I sell cakes by weight?', a: 'Not with a scale. Add each size (500 g, 1 kg) as its own item, or use a temporary item for a custom order.' },
    ],
  },
  {
    slug: 'sweet-shop',
    name: 'Sweet shop',
    group: 'counter',
    short: 'Counter billing, khata and the cash drawer for festival rushes.',
    intro: 'For sweet shops that sell by the box and by the piece, and run a busy counter in festival season.',
    shot: 'pos',
    pains: ['Long queues on festival days', 'Credit from regular customers', 'Cash that does not tally at closing'],
    solutions: ['Quick billing with a second counter on a phone', 'Khata for regular customers', 'Shift cash counted at open and close'],
    features: ['counter-billing', 'cash-and-khata', 'retail-barcode', 'printing', 'whatsapp-campaigns', 'day-end-report', 'reports-and-exports', 'loyalty'],
    highlights: [
      { title: 'Festival rush, two counters.', text: 'Open the billing screen on a second phone or tablet; invoice numbers never repeat.', shot: 'pos' },
      { title: 'Tell regulars before the festival.', text: 'Send a pre-order message to loyalty members from your own WhatsApp.', shot: 'campaigns' },
    ],
    faqs: [
      { q: 'Can I bill by weight?', a: 'Not with a weighing scale. Add each pack size (250 g, 500 g, 1 kg) as its own item.' },
    ],
  },
  {
    slug: 'ice-cream-and-desserts',
    name: 'Ice cream & desserts',
    group: 'counter',
    short: 'Scoops, sundaes and shakes at a quick counter, with points for regulars.',
    intro: 'For ice cream parlours and dessert counters: a short menu, quick bills, and families who come back every weekend.',
    shot: 'loyalty',
    pains: ['Weekend crowds and small bills', 'Offers that nobody measures', 'Regulars who are never thanked'],
    solutions: ['Quick taps for a short menu', 'Coupon codes with a count of uses', 'Loyalty points on every bill with a mobile number'],
    features: ['counter-billing', 'loyalty', 'offers-and-coupons', 'whatsapp-campaigns', 'retail-barcode', 'reports-and-exports', 'printing', 'whatsapp-bills'],
    highlights: [
      { title: 'Weekend offers that work.', text: 'Run a code like WEEKEND10 and see how many people used it.', shot: 'coupons' },
      { title: 'Families who come back.', text: 'Points on every visit, and a message when you have something new.', shot: 'loyalty' },
    ],
    faqs: [
      { q: 'Can I sell packaged tubs and cones too?', a: 'Yes. Add them as retail products with barcodes and sell them on the same bill.' },
    ],
  },
  {
    slug: 'juice-and-snack-bar',
    name: 'Juice & snack bar',
    group: 'counter',
    short: 'A quick counter, a short menu and clear bills.',
    intro: 'For juice corners and snack bars with a short menu, a busy counter and a lot of small bills.',
    shot: 'pos-phone',
    pains: ['Small bills that add up to a lot of paper', 'Items sold out without anyone noticing', 'Cash counted by hand'],
    solutions: ['Quick taps on a short menu, or bills on WhatsApp', 'Switch an item off the moment it runs out', 'Cash drawer with a counted float'],
    features: ['counter-billing', 'whatsapp-bills', 'cash-and-khata', 'inventory', 'printing', 'day-end-report', 'loyalty', 'menu-management'],
    highlights: [
      { title: 'A counter in your pocket.', text: 'Run the counter from a phone, and print only when you need to.', shot: 'pos-phone' },
      { title: 'Paper-free bills.', text: 'Send the bill on WhatsApp instead of printing a small slip.', shot: 'receipt' },
    ],
    faqs: [
      { q: 'Do I need a printer?', a: 'No. Send bills on WhatsApp, and add a printer later if you want one.' },
    ],
  },
  {
    slug: 'food-truck-and-stall',
    name: 'Food truck & stall',
    group: 'counter',
    short: 'Run a stall or truck from a phone, with printing when you need it.',
    intro: 'For food trucks and stalls that move around. The bill works on a phone, and a Bluetooth printer is optional.',
    shot: 'pos-phone',
    pains: ['No power or space for a computer', 'Bills on paper that get lost', 'Not sure which day made money'],
    solutions: ['Works on a phone in the browser', 'Bluetooth printing when a printer is connected', 'Sales by day, with the Z-report for each'],
    features: ['counter-billing', 'printing', 'whatsapp-bills', 'day-end-report', 'cash-and-khata', 'reports-and-exports', 'menu-management', 'loyalty'],
    highlights: [
      { title: 'Everything on one phone.', text: 'Menu, bills, cash and reports, on the phone in your pocket.', shot: 'pos-phone' },
    ],
    faqs: [
      { q: 'What do I need to start?', a: 'A phone with Chrome and an internet connection. A Bluetooth thermal printer is optional.' },
    ],
  },

  // ---------------- Shops ----------------
  {
    slug: 'kirana-and-grocery',
    name: 'Kirana & grocery',
    group: 'shop',
    short: 'Barcodes, stock, supplier bills, expiry and credit for a neighbourhood shop.',
    intro: 'For kirana shops and grocery stores that sell many items over the counter, buy from several suppliers and keep credit for regulars.',
    shot: 'products',
    pains: ['Stock that is not counted until it runs out', 'Credit in a notebook', 'Goods that expire on the shelf'],
    solutions: ['Barcodes and stock for every product, with low-stock levels', 'Khata for regular customers', 'Supplier bills that create dated batches, with expiry alerts'],
    features: ['retail-barcode', 'purchases-and-expiry', 'cash-and-khata', 'counter-billing', 'reports-and-exports', 'gst-billing', 'loyalty', 'inventory'],
    highlights: [
      { title: 'Scan and sell.', text: 'Every product with its barcode, price, cost, GST rate and stock.', shot: 'products' },
      { title: 'Know what you owe suppliers.', text: 'Each purchase bill with its total and what is paid.', shot: 'purchases' },
    ],
    faqs: [
      { q: 'Is this only for restaurants?', a: 'No. The retail side (barcodes, purchases, batches, returns) works for any shop, and the food side is there if you need it.' },
    ],
  },
];

export const FEATURE_BY_SLUG: Record<string, Feature> = Object.fromEntries(FEATURES.map((f) => [f.slug, f]));
export const INDUSTRY_BY_SLUG: Record<string, Industry> = Object.fromEntries(INDUSTRIES.map((i) => [i.slug, i]));

// The mega menu. Industry and Features come from the catalogue above, so they never drift apart.
export const MEGA_MENU = {
  industry: INDUSTRY_GROUPS.map((g) => ({
    group: g.name,
    items: INDUSTRIES.filter((i) => i.group === g.id).map((i) => ({ label: i.name, href: `/industries/${i.slug}`, blurb: i.short })),
  })),
  features: FEATURE_GROUPS.map((g) => ({
    group: g.name,
    items: FEATURES.filter((f) => f.group === g.id).map((f) => ({ label: f.name, href: `/features/${f.slug}`, blurb: f.short })),
  })),
  company: [
    { label: 'About us', href: '/about', blurb: 'Who we are and why we built this' },
    { label: 'Book a demo', href: '/demo', blurb: 'See it running for your outlet' },
    { label: 'Contact', href: '/contact', blurb: 'Talk to us about your outlet' },
    { label: 'Careers', href: '/careers', blurb: 'Work with us on software for food outlets' },
    { label: 'Login', href: '/login', blurb: 'Sign in to your workspace' },
  ],
  resources: [
    { label: 'How it works', href: '/how-it-works', blurb: 'From sign-in to your first bill' },
    { label: 'Help centre', href: '/help', blurb: 'Step-by-step guides for every screen' },
    { label: 'FAQ', href: '/faq', blurb: 'Common questions, answered' },
    { label: 'Hardware', href: '/hardware', blurb: 'Phones, tablets, printers and scanners that work' },
    { label: 'Printing setup', href: '/printing', blurb: 'Connect your thermal printer' },
    { label: 'Integrations', href: '/integrations', blurb: 'Google, Razorpay, UPI, WhatsApp and more' },
    { label: 'Blog', href: '/blog', blurb: 'Practical notes for outlet owners' },
    { label: 'Security', href: '/security', blurb: 'How your data and money are protected' },
  ],
};

// What Vyapar Deepam connects to. Each one is something the product really uses today.
export const INTEGRATIONS: { slug: string; name: string; what: string; detail: string }[] = [
  { slug: 'google-sign-in', name: 'Google sign-in', what: 'No password to keep', detail: 'Owners sign in with their Google account. There is no password for us to store and none for you to forget.' },
  { slug: 'razorpay', name: 'Razorpay', what: 'Plan payments', detail: 'Plans are paid through Razorpay’s payment page. Vyapar Deepam never sees or stores card or UPI details.' },
  { slug: 'upi-qr', name: 'UPI QR on bills', what: 'Customers scan and pay', detail: 'Your UPI ID prints on the bill as a QR code, so customers can pay straight from their phone.' },
  { slug: 'whatsapp-bills', name: 'WhatsApp', what: 'Bills, offers and support', detail: 'Send bills, campaign messages and the day’s summary from your own WhatsApp, and reach our team there.' },
  { slug: 'printing', name: 'Thermal printers', what: 'USB and Bluetooth, 58 to 80 mm', detail: 'ESC/POS printers print directly from Chrome or Edge, and any printer works through the browser’s print window.' },
  { slug: 'menu-from-photo', name: 'Google Gemini', what: 'Menu from a photo', detail: 'Gemini reads the dishes and prices from a photo of your menu card. You check every item before it is saved.' },
  { slug: 'aggregator-orders', name: 'Zomato & Swiggy', what: 'Entered at the counter', detail: 'Platform orders are entered with their order ID, sent to the kitchen and counted in your reports. They are not received automatically.' },
  { slug: 'retail-barcode', name: 'Barcode scanners', what: 'Scan to bill', detail: 'USB and Bluetooth scanners that type into the screen add products to the bill.' },
  { slug: 'reports-and-exports', name: 'CSV & GSTR-1 export', what: 'For your accountant', detail: 'Export every bill as CSV and B2C sales as a GSTR-1 style JSON.' },
];

// The steps from sign-in to the first bill, in order.
export const SETUP_STEPS: { slug: string; title: string; text: string; shot?: ShotName }[] = [
  { slug: 'google-sign-in', title: 'Sign in with Google', text: 'Create your outlet with your Google account. The first seven days are free, with no card needed.' },
  { slug: 'restaurant', title: 'Fill in your outlet details', text: 'Your name, address, FSSAI number, UPI ID, tables and paper width. They print on every bill, so each field is checked as you type.', shot: 'dashboard' },
  { slug: 'menu-from-photo', title: 'Load your menu', text: 'Photograph your menu card and check each dish, or add dishes by hand. A new outlet also starts with a sample menu to try.', shot: 'menu' },
  { slug: 'printing', title: 'Pair your printer', text: 'Connect a USB or Bluetooth thermal printer from Chrome or Edge once, or print through the browser with any printer.', shot: 'settings' },
  { slug: 'staff-and-security', title: 'Add your staff', text: 'Give each person a role and a four-digit PIN, and choose what each role may do.', shot: 'staff' },
  { slug: 'counter-billing', title: 'Take your first bill', text: 'Tap the items, take the payment, and print the bill and the kitchen ticket. Your reports start filling from that first bill.', shot: 'pos' },
];

// Plan facts, used by the pricing page and anywhere a price is mentioned. Must match lib/billingPrepaid.ts.
export const PLAN = {
  trialDays: 7,
  monthly: 499,
  yearly: 4999,
  options: [
    { months: 1, price: 499, label: '1 month' },
    { months: 3, price: 1497, label: '3 months' },
    { months: 6, price: 2994, label: '6 months' },
    { months: 12, price: 4999, label: '12 months' },
  ],
};
