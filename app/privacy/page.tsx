import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/site/LegalPage';
import { SITE } from '@/components/site/siteConfig';

export const metadata: Metadata = {
  title: 'Privacy Policy | Vyapar Deepam',
  description: 'What information Vyapar Deepam keeps, why, who can see it, and how to ask for it to be removed.',
};

const SECTIONS: LegalSection[] = [
  {
    heading: 'Who we are',
    paragraphs: [
      `${SITE.name} is a billing and outlet management service run by ${SITE.company}. This page explains what information the service keeps, why, and what you can ask us to do with it.`,
    ],
  },
  {
    heading: 'What we keep',
    bullets: [
      'Your account: the name, email address and profile picture from the Google account you sign in with. We do not receive or store your Google password.',
      'Your outlet: its name, address, tax details you enter, printer and receipt settings, tables, and staff names with their roles.',
      'Your menu and stock: items, prices, categories, photos you upload, and stock quantities.',
      'Your sales: bills, orders, payment method, discounts, refunds, cash drawer entries, expenses, shifts and reports.',
      'Your customers: the names and phone numbers you enter for loyalty, khata (credit) or delivery, and what they ordered.',
      'Staff security records: staff PINs are kept only as one-way scrambled values on our servers, never shown and never sent to a browser, together with an activity log of sensitive actions such as voids, discounts and approvals.',
      'Customers who order through your table or online link: the items they order and any name or phone number they type in.',
    ],
  },
  {
    heading: 'Why we keep it',
    paragraphs: [
      'To run the service you signed up for: to show your bills, print your receipts, keep your reports and stock correct, and to protect your outlet from misuse. We use it for nothing else, and we do not sell it.',
    ],
  },
  {
    heading: 'Who can see it',
    bullets: [
      'You, as the outlet owner, and the staff you give access to, limited by the role you set for each person.',
      'Customers can open a bill only through its own private link. Anyone who has that link can open that one bill, so share it only with the customer it belongs to.',
      'Our platform administrators can see an outlet\'s account status and usage, and can open and export an outlet\'s records when that is needed to support you or to look into a problem. Access is limited to named administrators, and changes made from the admin console are recorded.',
      'The service providers that run the product for us, listed below.',
    ],
  },
  {
    heading: 'Service providers',
    paragraphs: [
      'The product is built on the following providers. Each handles data only as needed to do its job.',
    ],
    bullets: [
      'Google Firebase (sign-in and the database where your data is stored).',
      'Vercel (hosting of the website and the application).',
      'Razorpay (subscription and online payments). Card and UPI details are entered on Razorpay\'s own screens. We never see or store them.',
      'Google (for sign-in, and for AI menu import if you choose to use it; the photo you upload is processed to read the menu).',
    ],
  },
  {
    heading: 'How long we keep it',
    paragraphs: [
      'We keep your outlet\'s data while your account exists. When an account is removed from the admin console, its data is deleted from our database. Billing records you are required to keep for tax or audit are your responsibility, so export your reports before asking for removal.',
    ],
  },
  {
    heading: 'Your choices',
    bullets: [
      'Export your sales and reports at any time from the app.',
      'Ask us to correct or remove your account and outlet data.',
      'Ask what we hold about you.',
    ],
    paragraphs: [
      `To make any of these requests, call us on ${SITE.phoneDisplay}, message us on WhatsApp, or use the contact page. We will confirm it is you before acting.`,
    ],
  },
  {
    heading: 'Security',
    paragraphs: [
      'Data is sent over an encrypted connection. Access to each outlet\'s data is checked on our servers, so one outlet cannot read another\'s. No system is perfectly safe, so we do not promise absolute protection; the Security page explains what we do.',
    ],
  },
  {
    heading: 'Cookies and tracking',
    paragraphs: [
      'The site uses only what is needed to keep you signed in and to remember your settings. We do not run advertising trackers.',
    ],
  },
  {
    heading: 'Changes to this page',
    paragraphs: [
      'If we change how we handle information, we will update this page and its date. For a major change we will also tell account owners inside the app.',
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="A plain description of what Vyapar Deepam keeps about your outlet, why, and what you can ask us to do."
      sections={SECTIONS}
    />
  );
}
