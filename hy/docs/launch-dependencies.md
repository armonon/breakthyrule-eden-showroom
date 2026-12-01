# hy launch dependencies and test results

Status on 2026-11-30, branch `claude/hy-storefront` (from `armonon/breakthyrule-eden-showroom@8eb293f`).

## What is needed, and what each item blocks

| Missing fact or access | Blocks |
|---|---|
| **Supply for each product**: supplier or factory, materials, sample, sizes actually offered | Selling that product. Today this is all 16; see `readiness.md` |
| **Prices** (retail, and any bulk quantity pricing and minimums) | Every purchasable offer; showing quantity pricing on the Bulk page |
| **Domain decision.** `hy.contact` resolves today to an unrelated-looking site titled "Hy – Reach the right person at any company". Either confirm you control it and want to repurpose it, or name another domain you own. No domain has been bought | Canonical URLs, sitemap, social previews, Square return and webhook addresses, launch |
| **A Netlify site for hy** (new site, base directory `hy`) and access to set its environment variables | The independent preview deployment and everything after it |
| **Square account for hy** (location, access token, webhook key), or confirmation to use BreakThyRule's | Live checkout; a real sandbox run of the Square path |
| **Shipping**: regions, flat rates, carrier, dispatch time | Checkout opening; the Shipping page |
| **Tax treatment** (none, or Square catalog taxes) | Checkout opening |
| **Order routing**: the business email for orders and bulk requests, and a sending service (Resend key and from-address) or a webhook | Checkout opening; confirmation emails; bulk requests being delivered rather than only stored |
| **Support email and legal business name** | Support page contact; policies |
| **Returns policy, privacy policy, terms of sale** (approved text) | Those pages (they are noindex and empty until supplied); launch |
| **Fit decisions**: which of Slim / Oversized / Loose go to pattern for each product | Publishing fits that have no pattern yet |
| **Boots**: materials, size system, factory; approval of the black colourway | Selling boots; publishing black |
| **Photography or on-body imagery** | On-body and styled views; replacing renders once goods exist |

## What was tested

| Check | Result |
|---|---|
| `node --test hy/server/api.test.mjs` | 12 of 12 pass: nothing purchasable by default, admin auth, offer rules, stock holds and release, idempotent checkout, out-of-stock, quantity limits, made-to-order, closed-until-configured, test gateway off in production, live mode hides unpublished products, Square payment link and signed webhook (mocked), bulk request stored and routed |
| Browser, local test build: product → bag → checkout → test payment → order page | Passed. Stock went 5 → 3 for 2 units; order page showed paid |
| Browser: declined and cancelled test payments | Passed. Order shown failed / cancelled, held stock returned |
| Browser: overselling attempt | Refused with "out of stock" |
| Browser: bulk request form (250 units) | Stored, listed in admin, message correctly said saved, not routed (no routing configured locally) |
| Browser: product states (in stock, made to order, bulk request only, in development) | Each showed the right label and the right controls |
| Browser: admin page (offers, stock, orders, bulk requests) | Loaded and listed the test orders and request |
| Phone width (375 px), 7 pages | No horizontal overflow; menu, gallery and forms usable |
| Console errors | None, other than the expected 409 from the overselling test |
| Launch build with nothing published | Builds 21 pages, no product pages |
| BreakThyRule: `tools/release/check-release.mjs`, lab and site tests | Release check passes; 29 of 29 tests pass. Only shared change is one `_redirects` line that keeps `/hy/*` off the BreakThyRule site |

## Not tested

- A real Square sandbox payment and webhook (no hy Square credentials).
- Email delivery (no sending service configured).
- A deployed Netlify preview, Netlify Blobs storage, HTTPS and domain routing (no hy Netlify site exists yet).
- Screen-reader and full keyboard walkthrough. Pages use native controls, labels, focus styles and a skip link, but
  this was not audited end to end.
