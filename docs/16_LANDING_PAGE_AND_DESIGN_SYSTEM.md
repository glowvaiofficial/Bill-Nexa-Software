# 16. Public Website and Design System

This document covers the public marketing website: its pages, sections, design system, components and content rules. The product itself is documented in docs 01 to 15.

---

## 1. Purpose

The marketing site introduces HFC Billing to restaurant, café and food-outlet owners, explains what the product does, shows how printing works, lists plans, and sends visitors to sign up or contact HFC. It is public: nothing on it requires sign-in.

## 2. Pages

| Route | File | Purpose |
|---|---|---|
| `/` | [app/page.tsx](../app/page.tsx) | Home: hero, product pillars, business types, how it works, printing band |
| `/features` | [app/features/page.tsx](../app/features/page.tsx) | Modules in detail |
| `/printing` | [app/printing/page.tsx](../app/printing/page.tsx) | Thermal printer setup and what to check before buying a printer |
| `/pricing` | [app/pricing/page.tsx](../app/pricing/page.tsx) | Plans with a monthly and yearly toggle (placeholder prices, see section 6) |
| `/about` | [app/about/page.tsx](../app/about/page.tsx) | HFC Consultancy Services and the values |
| `/contact` | [app/contact/page.tsx](../app/contact/page.tsx) | Contact form that opens WhatsApp with the details filled in |

Every public page must be listed in `PUBLIC_ROUTES` in [components/layout/AppShell.tsx](../components/layout/AppShell.tsx). A page missing from that list sends signed-out visitors to `/login`.

Other public routes that belong to the product, not the marketing site: `/login`, `/register`, `/forgot-password`, `/receipt`, `/table/*`, `/order/*`, `/staff/*`.

## 3. Shared Components

[components/site/Site.tsx](../components/site/Site.tsx) provides:
- `SiteHeader`: fixed header, transparent over the hero and solid after scrolling, with a mobile menu.
- `SiteFooter`: company block, phone and WhatsApp buttons, link columns, the FSSAI number when one is set, and the copyright line.
- `PrimaryCTA`, `GhostCTA`: pill buttons.
- `Eyebrow`: the small red label above section headings.
- Floating WhatsApp button on public pages.

[components/site/siteConfig.ts](../components/site/siteConfig.ts) holds the plain values shared by the pages: company name, tagline, phone, WhatsApp link, FSSAI (currently empty, so the footer omits it), and the CSS keyframes. The keyframes stop under reduced-motion preferences.

Plain values are kept out of `Site.tsx` because it is a client module, and server-rendered pages cannot import plain values from one.

## 4. Design System

**Brand source:** the HFC logo at [public/hfc_red_logo.png](../public/hfc_red_logo.png) and the tagline "Your Growth, Our Responsibility. All Within Your Budget."

| Token | Value | Use |
|---|---|---|
| Brand red | `#DC2626` (hover `#B91C1C`) | Primary buttons, eyebrows, highlights |
| Charcoal | `#0B0B0F` | Hero, dark sections, footer |
| Light red | `#F87171`, `#FCA5A5` | Accent text on dark backgrounds |
| Ink | `#111827`, `#1F2937` | Body and headings on white |
| Muted | `#4B5563`, `#6B7280` | Supporting text |
| Surface | `#FAFAFA` | Alternating section backgrounds |
| Success | `#16A34A`, `#34D399` | Checkmarks, WhatsApp button |

**Type:** Plus Jakarta Sans for all text. Headings are `font-black` with tight tracking.

**Layout:** content sits in `max-w-7xl` containers, with `px-5` on mobile and `px-8` on desktop. Sections use `py-24` to `py-28`.

**Motion:** a soft floating animation on hero mockups, a fade-and-rise on load, and a glow. All of it stops under `prefers-reduced-motion`.

## 5. Content Rules

Marketing copy must describe only what the product does today. Check every claim against the code or the module doc before adding it.

**Not to be reinstated unless verifiable:**
- Customer, bill or rating counts. None came from a source the project controls.
- Named testimonials. Add real ones, with permission, when available.
- Speed claims such as "print in 0.05 seconds". No measurement supports them.
- Plan limits the code does not enforce. The only limit enforced in code is the menu item limit per plan (15, 100, unlimited).
- Features that do not exist, such as a multi-outlet dashboard for a single account.

**Claims that match the code:**
- Counter billing with half and full portions, discounts, service charge, extra charges and tips; cash, UPI, card, split payments and khata.
- Bills shared on WhatsApp, with a UPI QR when the outlet has set a UPI ID.
- KOT printing, ongoing orders, and a kitchen display with bar and kitchen stations.
- Table QR ordering with a live table grid and a release action.
- Menu from a photo (AI extraction), with a manual fallback.
- Raw material tracking with low-stock warnings; retail products with barcodes, purchases and expiry batches.
- Cash drawer, khata, expenses, employees.
- Sales reports with CSV export and a GSTR-1 JSON export.
- Bluetooth and USB thermal printing from Chrome or Edge, with 58 mm, 72 mm and 80 mm paper.
- Online ordering page with the outlet's own switches, and a daily Z-report.

## 6. Pricing

[app/pricing/page.tsx](../app/pricing/page.tsx) shows three plans. The prices and plan names are **placeholders awaiting the business's confirmation**. Confirm them before promoting the site.

| Plan | Monthly | Yearly | Menu items |
|---|---|---|---|
| Starter | ₹0 | ₹0 | 15 |
| Growth | ₹499 | ₹399 | 100 |
| Enterprise | ₹999 | ₹999 | Unlimited |

Feature lists name only features that exist. Enterprise sends visitors to WhatsApp instead of sign-up.

## 7. Contact and Business Details

- Phone and WhatsApp: set in `components/site/siteConfig.ts`. Confirm that this is the sales line you want (see [43](43_OPEN_ITEMS.md)).
- FSSAI: not set. The footer shows it only when a value is configured.
- Company: HFC Consultancy Services.

## 8. Legacy Files

The earlier landing page used the components in `components/landing/`. The current pages do not import them. Those files are unused and should be deleted, along with `components/providers/` if nothing else uses it.

## 9. Adding a Page

1. Create `app/<route>/page.tsx` as a server component. Add `export const metadata` for the title and description.
2. Import `SiteHeader`, `SiteFooter`, `SITE` and `siteStyles` from `components/site/`, and place `<style dangerouslySetInnerHTML={{ __html: siteStyles }} />` at the top.
3. Add the route to `PUBLIC_ROUTES` in `AppShell.tsx`.
4. Add a link in `NAV` (in `Site.tsx`) for the header, and in the footer if it belongs there.
5. Add a row to the page table in this document.

## 10. Verification

Each marketing route returns HTTP 200 on the production server and renders without sign-in. Checked with `next build` and `next start`. A visual review on a phone and a desktop is still required, because the build cannot check layout or colour.
