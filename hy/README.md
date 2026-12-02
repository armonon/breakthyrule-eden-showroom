# hy storefront

hy is a separate brand and store: plain clothing in black and white, sold singly and in bulk. This folder is the
whole store and is deployed as its own Netlify site. It shares no pages, cart, orders or stock with BreakThyRule.

| Path | What it is |
|---|---|
| `catalog/products.json` | The catalog: 16 product families, fits, colours, sizes, copy, readiness, sources, production packets |
| `catalog/business.json` | Approved business facts (contact, shipping, returns, policies). `null` = not confirmed, left off the site |
| `catalog/size-charts.json` | Supplier reference charts, not yet confirmed for hy |
| `build.mjs` | Builds every page into `public/` from the catalog |
| `public/` | The site: pages, `css/hy.css`, `js/hy.js`, images, brand assets |
| `server/api.mjs` | Commerce API: offers, stock, checkout, orders, bulk requests, admin |
| `netlify/functions/api.mjs`, `netlify.toml` | Netlify entry point and site configuration |
| `docs/` | Identity, asset inventory, readiness, launch dependencies |
| `public/models/`, `public/js/viewer.js` | Clean hy 3D models and the on-demand 3D viewer (three.js loads only when a customer presses Inspect in 3D) |
| `../tools/hy/` | Asset pipeline: `render.mjs` (3D renders), `thumbs.sh` (640 px copies), `flats.mjs` (drawings, fit drawings), `export-models.mjs` (3D models), `procedural.mjs` (boots) |

## Run it locally

```bash
node hy/server/dev.mjs            # http://127.0.0.1:8796, exactly as a fresh deployment: nothing for sale
node hy/server/dev.mjs --seed     # loads catalog/test-offers.json (TEST prices) and the test payment page
node hy/build.mjs && node --test hy/server/api.test.mjs hy/server/site.test.mjs
node hy/server/e2e.mjs            # headless Chrome: whole customer journey, admin, accessibility, phone layout
```

Local admin token: `local-admin-token-hy-dev` at `/admin.html`.

## Operating guide

**Add or change a product.** Edit `catalog/products.json` (name, summary, details, fits, colours, sizes). Add images
under `public/images/products/<slug>/<colour>-<view>.<ext>` and list the views in `media`. Run `node hy/build.mjs`.
A product appears on the live site only with `"published": true`.

**Set what is for sale.** `/admin.html` → Offers. Choose the state, the price in cents, and tick the fits, colours
and sizes on offer. States: `review` (not for sale), `inquiry` (bulk request only), `made-to-order` (needs a lead
time in days), `in-stock`. Prices and stock live in the site's data store, not in the catalog file.

**Set bulk quantity pricing (optional).** In the same Offers row, enter tiers as `units:cents`, e.g.
`24:3000, 100:2600`. Each tier must be cheaper than the one before. The Bulk page then shows customers an estimate,
counting all units of a product across colours and sizes; the request records it; the quote confirms the price.

**Change stock.** `/admin.html` → Stock lists every variant of every in-stock offer. Enter units on hand and press
Set. Units are held while a customer is paying and released after 40 minutes if they do not finish.
"Ready to ship" shows only when a variant has units on hand.

**Handle an order.** A paid order is sent to the business by email and/or webhook and listed under Orders with the
customer's email and note. Pack it, enter the carrier and tracking number, press Mark shipped: the customer's order
page updates and, when email is configured, they get a shipping message. The shipping address is collected by the
payment provider and is in its dashboard. An order marked REVIEW was paid with an amount that did not match: check it
in the payment dashboard before shipping.

**Refunds and cancellations** are made in the payment provider's dashboard. This store does not issue refunds itself.

**Bulk requests** arrive the same way and are listed under Bulk requests with products, quantities, destination,
timeline and contact. Reply by email, then set the status to answered or closed.

**Customer order status.** Every order has a private link (`/order.html?ref=…&key=…`) shown after payment and sent
in the confirmation email.

**Regenerate images and models** after changing a source: `node tools/hy/render.mjs`, `tools/hy/thumbs.sh`,
`node tools/hy/flats.mjs`, `node tools/hy/export-models.mjs`, then `node hy/build.mjs`.

**Colour collections** (`/collections/black.html`, `/collections/white.html`) are built from each product's colours.

## Deploying

The store's Netlify site is **hy-storefront** (https://hy-storefront.netlify.app, team OGT). It was first deployed
from this folder with `netlify deploy --build --prod` and is not yet linked to GitHub; once it is, deploys follow git
like the BreakThyRule site and should not be made by hand. `HY_PUBLIC_URL` is set; nothing else is.


Create a new Netlify site from this repository with **base directory `hy`** (build command and publish folder come
from `hy/netlify.toml`). Settings to add in Netlify (never in git):

| Variable | Purpose |
|---|---|
| `HY_SITE_MODE` | `live` to launch; anything else is a review build (banner, noindex, all designs visible) |
| `HY_PUBLIC_URL` | The store's address, e.g. `https://<domain>` |
| `HY_ADMIN_TOKEN_SHA256` | SHA-256 of the admin token: `printf %s 'your-long-token' \| shasum -a 256` |
| `HY_SHIPPING_US_CENTS`, `HY_SHIPPING_INTERNATIONAL_CENTS` | Flat shipping rates; leave international unset to sell in the US only |
| `HY_TAX_MODE` | `none` or `square-catalog` (then `SQUARE_TAX_IDS`) |
| `SQUARE_ENVIRONMENT`, `SQUARE_ACCESS_TOKEN`, `SQUARE_LOCATION_ID`, `SQUARE_WEBHOOK_SIGNATURE_KEY`, `SQUARE_WEBHOOK_URL` | Square hosted checkout. Webhook URL is `<HY_PUBLIC_URL>/api/square-webhook`, subscribed to `payment.updated` |
| `HY_RESEND_API_KEY`, `HY_FROM_EMAIL`, `HY_ORDERS_EMAIL` and/or `HY_NOTIFY_WEBHOOK_URL` | Order and bulk-request routing, customer confirmation emails |
| `HY_ALLOW_TEST_GATEWAY` | `1` on a preview site only: enables the fake payment page. Ignored in production |

Checkout stays closed, and says why in `/admin.html`, until shipping, tax, payment and order routing are all set.
The BreakThyRule site does not serve this folder (`/hy/*` is a 404 there) and its build does not touch it.
Publishing is done by connecting the Netlify site; nothing here pushes to `main`.

## Known limits

- Square checkout is covered by tests against a mocked Square API. It has not been run against a real Square
  sandbox account, because no hy credentials exist yet.
- Tax is either none or Square catalog taxes. There is no per-region tax calculation in this code.
- Shipping is a flat rate per order for two regions.
