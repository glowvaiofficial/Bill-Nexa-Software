import type { Metadata } from 'next';
import { LegalPage, type LegalSection } from '@/components/site/LegalPage';
import { SITE } from '@/components/site/siteConfig';
import { PLAN } from '@/lib/marketing/catalog';

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy | Vyapar Deepam',
  description: 'How plans are paid for, how to stop, and when a payment is refunded.',
  alternates: { canonical: '/refund-policy' },
};

const SECTIONS: LegalSection[] = [
  {
    heading: 'How plans are paid',
    paragraphs: [
      `Every new outlet gets ${PLAN.trialDays} days free. After that, you pay in advance for 1, 3, 6 or 12 months through Razorpay. There is no autopay: nothing is charged again unless you choose to pay again.`,
      'If you pay before your current period ends, the new months are added to the end of the period you already have.',
    ],
  },
  {
    heading: 'Cancelling',
    paragraphs: [
      'There is nothing to cancel. When your paid period ends, it simply is not renewed unless you pay again. You can also ask us to close your account at any time.',
    ],
  },
  {
    heading: 'Refunds',
    paragraphs: ['Payments for a period that has started are not refunded. We refund a payment in full when:'],
    bullets: [
      'you were charged twice for the same period;',
      'a payment was taken but your paid period was not extended, and we cannot correct it;',
      'a payment was taken in error and you tell us within 7 days, before you have used the paid period.',
    ],
  },
  {
    heading: 'How refunds are made',
    paragraphs: [
      'Approved refunds go back to the original payment method through Razorpay, usually within 5 to 7 working days of approval. Your bank may take longer to show it.',
      `To ask for a refund, call ${SITE.phoneDisplay} or message us on WhatsApp with your outlet name and the payment date.`,
    ],
  },
  {
    heading: 'Delivery of the service',
    paragraphs: [
      'Vyapar Deepam is an online service. Your paid period starts as soon as the payment is confirmed, and nothing is shipped.',
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Cancellation & Refund Policy"
      intro="How you pay for Vyapar Deepam, how to stop, and when a payment is refunded."
      sections={SECTIONS}
    />
  );
}
