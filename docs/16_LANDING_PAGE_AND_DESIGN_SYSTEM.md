# 16. Public Website and Design System

This document covers the public marketing website: its pages, sections, design system, components and content rules. The product itself is documented in docs 01 to 15.

---

## 1. Purpose

The marketing site introduces Bill Nexa to restaurant, café and food-outlet owners, explains what the product does, shows how printing works, lists plans, and sends visitors to sign up or contact Glowvai. It is public: nothing on it requires sign-in.

## 2. Pages

| Route | File | Purpose |
|---|---|---|
| `/` | [app/page.tsx](../app/page.tsx) | Home: hero, product pillars, business types, how it works, printing band |
| `/features` | [app/features/page.tsx](../app/features/page.tsx) | Modules in detail |
| `/printing` | [app/printing/page.tsx](../app/printing/page.tsx) | Thermal printer setup and what to check before buying a printer |
| `/pricing` | [app/pricing/page.tsx](../app/pricing/page.tsx) | Plans with a monthly and yearly toggle (placeholder prices, see section 6) |
| `/about` | [app/about/page.tsx](../app/about/page.tsx) | Glowvai and the values |
| `/contact` | [app/contact/page.tsx](../app/contact/page.tsx) | Contact form that opens WhatsApp with the details filled in |

Every public page must be listed in `PUBLIC_ROUTES` in [components/layout/AppShell.tsx](../components/layout/AppShell.tsx). A page missing from that list sends signed-out visitors to `/login`.

Other public routes that belong to the product, not the marketing site: `/login`, `/register`, `/forgot-password`, `/receipt`, `/table/*`, `/order/*`, `/staff/*`.

## 3. Shared Components

All in [components/site/](../components/site/):
- `Site.tsx`: `SiteHeader` (announcement bar + header with a mega-menu, mobile drawer), `SiteFooter` (call-to-action card, link columns, outlined wordmark; `cta={false}` hides the card), `BrandMark` / `Wordmark` (the logo is an SVG, not an image), `PrimaryCTA`, `GhostCTA`, `Eyebrow`, `SectionNumber`, floating WhatsApp button.
- `MegaNav.tsx`: desktop panels and mobile accordion, fed by `MEGA_MENU` in `lib/marketing/catalog.ts`.
- `PageShell.tsx`: `PageShell`, `PageHero`, `Band`, `SectionTitle`, `TopicCard`, `CheckList`, `FactRow`, `SplitSection`, `FAQList`, `ClosingCTA`, `Breadcrumbs`, `JsonLd`.
- `Shot.tsx` (real screenshots in a browser or phone frame), `Art.tsx` (drawn fallback pictures, `iconFor`, `toneFor`), `ShowcaseTabs.tsx` (home page product tabs), `AuthShell.tsx` (sign-in, register and reset-password frame), `DemoForm.tsx`, `LegalPage.tsx`.
- `siteConfig.ts`: company name, phone, WhatsApp link and sign-in/register URLs.

Every public page is wrapped in `.nx-site` (set by `PageShell`), which switches headings and body text to the site's own typefaces. The app's dashboard is not affected.

## 4. Design System

**Idea:** a bright "ledger and signal" look: midnight ink, ultramarine, marigold, drawn on faint grid paper, with solid offset shadows and thick ink outlines. The mark is an "N" drawn as one connected line with a gold node.

| Token (Tailwind) | Value | Use |
|---|---|---|
| `nx-ink` | `#0B1026` | Text, borders, dark sections, hard shadows |
| `nx-canvas` | `#F4F6FC` | Page background |
| `nx-blue` / `nx-blue-dark` / `nx-blue-tint` | `#3347FF` / `#2231D9` / `#E6E9FF` | Primary buttons, links, highlights |
| `nx-gold` / `nx-gold-tint` | `#FFB81C` / `#FFF0C7` | Accent, marker highlight, shadows on dark |
| `nx-mint` / `nx-mint-tint` | `#0FB68A` / `#D5F5EA` | Success and checkmarks |
| `nx-coral` / `nx-coral-tint` | `#FF5C5C` / `#FFE1E1` | Errors and "before" lists |
| `nx-line` | `#D9DDF0` | Hairline borders |

Contrast rules: white text only on `nx-blue` or `nx-ink`; ink text on gold, mint and the tints.

**Type:** Bricolage Grotesque (`font-head`, headings, extra-bold, tight tracking) and Instrument Sans (`font-body`, reading text). Both load in `app/layout.tsx`. The app keeps its own fonts.

**Shapes and motifs** (classes in the `nx-*` block at the end of [app/globals.css](../app/globals.css)):
- `nx-card`, `nx-card-hover`, `nx-flat`: 1.5 px ink outline and a solid offset shadow (cards), or a plain hairline card.
- `nx-btn` with `nx-btn-primary`, `nx-btn-gold`, `nx-btn-light`, `nx-btn-sm`: rectangular buttons that press into their shadow.
- `nx-kicker`: the small label with a diamond. `nx-mark`: the gold marker highlight on a word in a heading. `nx-chip`: the only pill-shaped element.
- `nx-gridbg`, `nx-gridbg-dark`, `nx-dots`: grid paper backgrounds. `nx-dark`, `nx-blue-bg`: full-colour sections.
- `nx-marquee`, `nx-rise`, `nx-pop`, `nx-bob`: motion. All of it stops under `prefers-reduced-motion`.

**Layout:** content in `max-w-[1280px]`, `px-5` on mobile and `px-10` on desktop. The header is 104 px tall (36 px announcement bar plus 68 px bar), so page heroes start at about 132 px.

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
- Company: Glowvai.

## 8. Adding a Page

1. Create `app/<route>/page.tsx` as a server component. Add `export const metadata` for the title and description.
2. Wrap the content in `PageShell` from `components/site/PageShell.tsx` (it adds the header, footer, WhatsApp button and the `.nx-site` styling).
3. Add the route to `PUBLIC_ROUTES` in `AppShell.tsx`.
4. Add a link in `MEGA_MENU` (`lib/marketing/catalog.ts`) for the header, and in the footer (`Site.tsx`) if it belongs there.
5. Add a row to the page table in this document.

## 9. Verification

Each marketing route returns HTTP 200 on the production server and renders without sign-in. Checked with `next build` and `next start`. A visual review on a phone and a desktop is still required, because the build cannot check layout or colour.
