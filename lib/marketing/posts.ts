// Content the owner adds over time. Nothing here is invented: empty lists simply hide the section or show an honest note.
// Articles are practical advice for outlet owners; anything they say about the product must be true of the app today.
import type { ShotName } from './shots';

export interface Post {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  summary: string;
  body: string[]; // paragraphs; a paragraph starting with "## " is a subheading
  photo?: string; // optional picture under /public
  shot?: ShotName; // a screenshot of the app that goes with the article
  feature?: string; // related feature slug
}

// Articles, newest first. The blog index and each post page appear automatically.
export const POSTS: Post[] = [
  {
    slug: 'five-ways-cash-goes-missing-at-the-counter',
    title: 'Five ways cash goes missing at the counter, and how to stop each one',
    date: '2026-10-28',
    summary: 'Most counter losses are not dramatic. They are small, regular and hard to see. Here is where they usually hide.',
    shot: 'theft',
    feature: 'theft-control',
    body: [
      'Most owners who lose money at the counter never catch a single big theft. What they notice is that the cash is a little short, most weeks, and nobody can say why. The leaks are small and regular, and they hide in the same few places.',
      '## 1. The bill that is voided after the customer has paid',
      'A customer pays cash, the bill is printed, and later the bill is voided as if the customer had walked out. The cash stays in someone’s pocket. The fix is to make voids visible: require a manager’s approval for a void, record the reason, and look at voids every evening, especially voids of bills that were already printed.',
      '## 2. The discount that was never given',
      'A bill is rung up with a discount the customer never received, and the difference is taken from the drawer. Set a discount limit for cashiers, require a manager’s PIN above it, and record the reason with every discount. A cashier whose discounts bunch into one quiet part of the afternoon deserves a closer look.',
      '## 3. Cash that turns into UPI',
      'If a cashier marks a cash payment as UPI or card, the drawer will balance while the cash disappears. Watch the share of cash in your sales. If it falls well below its usual level for no reason, check the day’s bills.',
      '## 4. Cash taken out without a record',
      'Small amounts for vegetables, a delivery boy’s petrol or change for a large note leave the drawer every day. Record every one of them as cash out or as an expense, with who took it, and close each shift against counted cash with a reason for any difference.',
      '## 5. Meals and favours',
      'Staff meals and free food for friends are not theft when they are agreed, but unrecorded they make your stock and food cost impossible to read. Log staff meals like any other item, so the evening stock count matches the sales.',
      '## Make the record the habit',
      'None of this needs suspicion of your team. It needs a record that everyone knows exists. In Vyapar Deepam, voids, larger discounts and cash out can require a manager’s PIN, every sensitive action goes into an audit log that cannot be edited, and Theft Control flags unusual patterns, such as a high void rate or a falling cash share, once there is enough data to be fair.',
    ],
  },
  {
    slug: 'bill-and-kot-on-one-printer',
    title: 'The bill and the KOT on one printer, without the tangle',
    date: '2026-10-28',
    summary: 'Many small restaurants have one thermal printer for both the bill and the kitchen ticket. Here is how to make that work smoothly.',
    shot: 'kitchen',
    feature: 'kitchen-tickets',
    body: [
      'A second printer for the kitchen is a luxury for many outlets. With one printer, the bill and the kitchen order ticket (KOT) come out of the same slot, one after the other, and the cashier tears them apart. Done badly, the two run into each other and the kitchen gets half a bill.',
      '## Cut between them, and pause',
      'The simplest fix is a cut after the bill and a short pause before the ticket. In Vyapar Deepam, direct printing ends the bill with a cut, waits four seconds so the bill can be torn off, and then prints the kitchen ticket. The cashier hands the bill to the customer and the ticket to the kitchen.',
      '## Make the ticket readable from a distance',
      'A kitchen ticket is read by someone holding a ladle. Use large text, put the table number at the top, and print special requests such as “less spicy” where they cannot be missed.',
      '## Choose the right paper width',
      'An 80 mm roll gives the kitchen ticket room to breathe; 58 mm suits a stall. Every printer keeps a few millimetres of margin, so the text should be sized slightly narrower than the roll. If the edge of your print is cut off, choose the next smaller width setting.',
      '## Or skip paper in the kitchen',
      'A tablet on the kitchen wall can show the same orders as tickets, oldest first, with the minutes since each order. Many kitchens run both for a while: paper for the cooks who prefer it, the screen for the rest.',
    ],
  },
  {
    slug: '58mm-or-80mm-choosing-a-thermal-printer',
    title: '58 mm or 80 mm? Choosing a thermal printer for your outlet',
    date: '2026-10-28',
    summary: 'What to look for in a billing printer: paper width, connection, cutter and ESC/POS support.',
    shot: 'settings',
    feature: 'printing',
    body: [
      'Thermal printers need no ink. They print on heat-sensitive paper, which is why they are fast, quiet and cheap to run. Choosing one comes down to four things.',
      '## Paper width',
      '80 mm rolls give a clearer bill with longer item names on one line, and they suit a restaurant counter. 58 mm printers are smaller and often run on a battery, which suits a stall, a food truck or a second counter. 72 mm sits between them.',
      '## Connection',
      'A USB printer is the most dependable choice for a fixed counter with a computer. A Bluetooth printer pairs with a phone or tablet and needs no cable. In Vyapar Deepam, both connect directly from Chrome or Edge; on iPhone and iPad, the browser does not allow this, so plan on an Android device or a computer if you want direct printing.',
      '## An auto-cutter',
      'A cutter saves the tearing and lets the bill and kitchen ticket come out cleanly one after the other. For a restaurant using one printer for both, it is worth paying for.',
      '## ESC/POS support',
      'ESC/POS is the common language most billing printers understand. Check that the printer you buy supports it; nearly all printers sold for billing do.',
      '## Paper',
      'Thermal paper fades with heat and time. If customers need to keep their bill, send it on WhatsApp as well: a link does not fade.',
    ],
  },
  {
    slug: 'table-qr-ordering-what-changes-for-waiters',
    title: 'Table QR ordering: what changes for your waiters',
    date: '2026-10-28',
    summary: 'QR ordering does not replace your staff. It changes what they spend their time on.',
    shot: 'floor',
    feature: 'table-ordering',
    body: [
      'Owners worry that table QR ordering will confuse older guests or make waiters feel replaced. In practice it changes where the waiters spend their time: less writing and walking to the kitchen, more serving and clearing.',
      '## Guests order when they are ready',
      'Instead of waiting for a waiter to come back, guests scan the code on the table, see the menu with prices and order. When they want more, they order another round. Each round reaches the kitchen straight away.',
      '## Waiters watch the floor, not the notepad',
      'A floor plan shows which tables are free, which are ordering and which have asked for the bill, with the running total for each. Waiters go where they are needed. Guests who prefer to order by talking to someone still can: the waiter adds their order from the counter or a phone.',
      '## The bill is still yours',
      'Guests ask for the bill from their phone, but the payment happens the usual way, at the table or the counter. Your UPI QR on the printed bill makes paying quick.',
      '## Start small',
      'Try it on a few tables first, or in one section. Print the codes, stick them on, and watch how guests use it for a week. You can switch table ordering off at any time.',
    ],
  },
  {
    slug: 'khata-without-the-notebook',
    title: 'Khata without the notebook: running credit for regulars',
    date: '2026-10-28',
    summary: 'Credit keeps regulars coming back. A notebook makes it easy to lose track. Here is a better way to keep it.',
    shot: 'khata',
    feature: 'cash-and-khata',
    body: [
      'Credit for regular customers is part of how business works in India: the office that settles at month end, the hostel that orders every day, the family that has eaten with you for years. The problem is rarely the customer. It is the notebook.',
      '## Write it once, at the counter',
      'When the credit is recorded at the moment of billing, there is nothing to copy later. In Vyapar Deepam, choosing khata at checkout adds the bill to that customer’s due.',
      '## Set a limit for each customer',
      'A credit limit protects you from a due that grows quietly. Agree it with the customer when you open their account.',
      '## Record part payments',
      'Customers often clear a due in parts. Record each payment against their due, so both of you know exactly what remains.',
      '## Look at the list every week',
      'A list of every customer with money due, sorted by the amount, takes a minute to read and tells you who to call.',
    ],
  },
  {
    slug: 'what-zomato-and-swiggy-really-cost-you',
    title: 'What Zomato and Swiggy really cost you each day',
    date: '2026-10-28',
    summary: 'Platform orders can look like pure extra sales. Here is how to see what you keep after commission.',
    shot: 'aggregators',
    feature: 'aggregator-orders',
    body: [
      'Delivery platforms bring orders you would not get otherwise. They also take a commission on each one, and many owners only see the total when the weekly payout arrives.',
      '## Record each platform order where you record everything else',
      'When platform orders sit outside your billing, your sales, stock and kitchen are all incomplete. Enter each one at the counter with the platform’s order ID, and it goes to the kitchen like any other order and counts in your reports.',
      '## Write the commission down with the order',
      'Your commission rate depends on your contract with each platform. Recording it with each order means the day’s gross, commission and net are worked out for you, for each platform.',
      '## Compare with your own channel',
      'Your own online ordering page, shared with regulars on WhatsApp and Instagram, carries no commission. Knowing what the platforms cost each day tells you how much it is worth moving your regulars to it.',
      '## A note on how this works',
      'Vyapar Deepam does not receive orders from Zomato or Swiggy automatically. The order is entered once at the counter, and the same platform order ID cannot be entered twice.',
    ],
  },
];

export interface Testimonial {
  quote: string;
  name: string;
  outlet: string;
  place?: string;
  photo?: string;
}

// Add real quotes, with the person's permission. While this list is empty, the home page shows no testimonials section.
export const TESTIMONIALS: Testimonial[] = [];

// Open roles for the careers page. While this list is empty, the page says there are no open roles.
export interface Role {
  title: string;
  place: string;
  type: string;
  summary: string;
}
export const ROLES: Role[] = [];

// The date the privacy policy, terms and refund policy were last changed. Change it whenever those pages change.
export const LEGAL_UPDATED = '2026-10-28';
