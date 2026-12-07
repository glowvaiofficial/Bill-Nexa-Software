import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/site/LegalPage';
import { SITE } from '@/components/site/siteConfig';

export const metadata: Metadata = {
  title: 'Terms of Service | Vyapar Deepam',
  description: 'The terms for using Vyapar Deepam: your account, your data, payments, acceptable use and limits.',
};

const SECTIONS: LegalSection[] = [
  {
    heading: 'Agreement',
    paragraphs: [
      `These terms are between you (the outlet owner who creates an account) and ${SITE.company}, which runs ${SITE.name}. By creating an account or using the service you agree to them. If you do not agree, please do not use the service.`,
    ],
  },
  {
    heading: 'Your account',
    bullets: [
      'You sign in with a Google account. Keep it secure; what happens under your account is your responsibility.',
      'You are responsible for the staff you add, the roles you give them and the PINs they use.',
      'Give correct information about your outlet. You must be allowed to run the business you register.',
    ],
  },
  {
    heading: 'What the service does',
    paragraphs: [
      'Vyapar Deepam helps you take orders, print bills and kitchen tickets, track stock, cash and credit, and see reports. It is a tool for your business. You remain responsible for your own tax filings, GST invoices, licences and legal compliance. Reports from the app help you, but are not tax or legal advice.',
    ],
  },
  {
    heading: 'Plans and payments',
    bullets: [
      'Every new outlet gets a free trial. After it, you pay in advance for the months you choose, at the prices on the Pricing page. Nothing renews by itself.',
      'Payments are taken through Razorpay. We never see or store your card or UPI details.',
      'When a paid period ends, billing and online ordering pause until you pay again. We will not delete your data for that reason alone.',
      'Refunds follow the Cancellation & Refund Policy.',
    ],
  },
  {
    heading: 'Your data',
    paragraphs: [
      'Your outlet\'s data belongs to you. You allow us to store and process it only to provide the service, as described in the Privacy Policy. You can export your reports at any time.',
    ],
  },
  {
    heading: 'Acceptable use',
    paragraphs: ['You agree not to:'],
    bullets: [
      'break the law, or use the service to record or hide unlawful sales;',
      'try to reach another outlet\'s data, or to interfere with the service or its security;',
      'copy, resell or reverse engineer the service;',
      'upload content you do not have the right to use.',
    ],
  },
  {
    heading: 'Suspension and removal',
    paragraphs: [
      'We may pause, lock or remove an account that breaks these terms, is used to harm others, or stays unpaid after notice. You may ask us to close your account at any time. Removing an account deletes its data, so export what you need first.',
    ],
  },
  {
    heading: 'Availability',
    paragraphs: [
      'We work to keep the service running, but it depends on the internet and on providers we do not control, so we cannot promise it will always be available or error free. Keep a way to take orders if the internet or power fails at your counter.',
    ],
  },
  {
    heading: 'Limits of our responsibility',
    paragraphs: [
      'To the fullest extent the law allows, the service is provided as it is, and we are not liable for lost sales, lost profit or indirect loss. Our total liability for any claim is limited to the amount you paid us in the three months before the claim.',
    ],
  },
  {
    heading: 'Changes',
    paragraphs: [
      'We may update these terms. We will change the date above, and for a major change we will tell account owners in the app. Using the service after a change means you accept it.',
    ],
  },
  {
    heading: 'Law and contact',
    paragraphs: [
      `These terms are governed by the laws of India. For any question, call ${SITE.phoneDisplay}, message us on WhatsApp, or use the contact page.`,
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro="The rules for using Vyapar Deepam, written to be read."
      sections={SECTIONS}
    />
  );
}
