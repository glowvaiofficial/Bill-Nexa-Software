# 26. Public Pages, Login and Registration

## What it does

The public website introduces HFC and sends visitors to sign up. The login and register pages let an owner sign in with Google, with clear errors and a way back to the homepage.

## Public routes

Listed in `PUBLIC_ROUTES` and `PUBLIC_PREFIXES` in [components/layout/AppShell.tsx](../components/layout/AppShell.tsx). A page missing from this list sends signed-out visitors to login.

| Route | File | Purpose |
|---|---|---|
| `/` | [app/page.tsx](../app/page.tsx) | Home |
| `/features` | [app/features/page.tsx](../app/features/page.tsx) | Every module |
| `/printing` | [app/printing/page.tsx](../app/printing/page.tsx) | Printer setup |
| `/pricing` | [app/pricing/page.tsx](../app/pricing/page.tsx) | Plans (placeholder prices) |
| `/about` | [app/about/page.tsx](../app/about/page.tsx) | Company |
| `/contact` | [app/contact/page.tsx](../app/contact/page.tsx) | Contact form that opens WhatsApp |
| `/login` | [app/login/page.tsx](../app/login/page.tsx) | Google sign-in |
| `/register` | [app/register/page.tsx](../app/register/page.tsx) | Google sign-up |
| `/order/[outletId]` | [app/order/[outletId]/page.tsx](../app/order/%5BoutletId%5D/page.tsx) | Online ordering |
| `/staff/[code]` | [app/staff/[code]/page.tsx](../app/staff/%5Bcode%5D/page.tsx) | Staff login |

## Shared components

- [components/site/Site.tsx](../components/site/Site.tsx): header (tone-aware), footer, buttons, eyebrow, section number, floating WhatsApp button.
- [components/site/siteConfig.ts](../components/site/siteConfig.ts): company details, WhatsApp link, phone, FSSAI.

## Login and register behaviour

- Google sign-in only. Sign-up is the same as sign-in; the first sign-in creates the outlet profile.
- Failed sign-in shows the Firebase error code with a plain explanation (see [lib/authErrors.ts](../lib/authErrors.ts)).
- A spinner shows while sign-in is in progress.
- A "Back to homepage" link and a help line with the WhatsApp number appear on both pages.

## How to use

- Visitors read the site from the header and the footer. The WhatsApp button is always visible.
- To sign in, use Continue with Google. A first-time owner uses Register New Outlet, which leads to the same Google flow.

## Setup needed

- Firebase Console → Authentication → Sign-in method → Google → enable, and add the site's domain to Authorized domains.

## Limits

- Pricing figures on `/pricing` are placeholders until confirmed.
- Enquiries from the contact form are not stored; they open WhatsApp.
- Testimonials and public statistics are deliberately absent until they can be verified.
