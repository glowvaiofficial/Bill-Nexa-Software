# 41. WhatsApp Campaigns

## What it does

The outlet writes a message, chooses an audience, and sends it one customer at a time. Each send opens WhatsApp with the message filled in; the owner taps send in WhatsApp. The campaign records who was sent to.

## Where it lives

- Page: [app/campaigns/page.tsx](../app/campaigns/page.tsx) (Grow Your Business → WhatsApp Campaigns)
- Data: `campaigns` (recipients with `sent_at` for each)

## Placeholders

- `{name}` — the customer's name, or "there" if unknown.
- `{points}` — the customer's loyalty balance.
- `{outlet}` — the outlet's name.

## Audience

- Loyalty members, optionally only those with at least a set number of visits.
- Khata (credit) customers, added where they are not already a loyalty member.
- Only valid 10-digit mobile numbers are included.

## How to use

1. Type a campaign name and the message. Check the preview.
2. Choose the audience and any minimum visits.
3. Save campaign. The recipient count is shown.
4. Open the campaign from the list and press Send on WhatsApp for each person.
5. Sent entries are marked and the count updates.

## Consent

Only message customers who have agreed to hear from you. The page does not check consent.

## Limits

- Sending is manual, one tap per customer.
- Automatic sending needs the WhatsApp Business Cloud API from Meta. The outlet must apply and may pay per message.
- Khata customers are read from the browser, so a customer added on another device may be missing here.
