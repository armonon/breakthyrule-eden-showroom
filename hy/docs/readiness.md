# hy product readiness

Three separate states per product. A product may be sold only when all of: an approved design, a price, confirmed supply or production, and a fulfilment process. Today **no product meets that**, so nothing is published and nothing has a price.

| Product | Fits (status) | Design | Storefront | Physical fulfilment | Outstanding before it can be sold |
|---|---|---|---|---|---|
| Tee | Oversized (has imagery), Slim (proposed), Loose (proposed) | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | fabric and weight; supplier or factory; graded measurements for each fit; neck label and care label |
| Thermal | Slim (has imagery), Oversized (proposed) | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | fabric and weight; supplier or factory; graded measurements; a clean hy mesh export without the hidden artwork meshes |
| Polo | Slim (proposed), Oversized (proposed) | Proposed: drawing only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | fabric; collar construction; buttons; pattern and grading; factory |
| Crewneck | Oversized (has imagery), Loose (proposed) | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | fabric and weight; supplier or factory; graded measurements; labels |
| Hoodie | Oversized (has imagery), Loose (proposed) | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | fabric and weight; whether the hood has a drawcord; supplier or factory; graded measurements |
| Zip Hoodie | Oversized (proposed) | Proposed: drawing only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | zip type and finish; fabric; pattern and grading; factory |
| Sweatpants | Loose (has imagery), Slim (proposed) | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | fabric and weight; inseam and length per size (the supplier chart omits length); supplier or factory |
| Sweat Shorts | Loose (study) | Proposed: study only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | a real shorts model with a finished hem; inseam; supplier or factory |
| Waxed Denim | Slim (proposed), Loose (proposed) | Proposed: drawing only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | denim weight and coating; whether white is achievable in a coated finish; hardware finish; waist and inseam grading; factory |
| Trucker Jacket | Oversized (proposed) | Proposed: drawing only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | shell fabric; button finish; pattern and grading; factory |
| Boots | — | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | upper, lining and sole materials; last and size run (US, EU or UK); whether half sizes exist; factory; black colourway approval |
| Belt | — | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | strap material; buckle and keeper metal and finish; length per size; whether a white strap is offered; maker |
| Chain | — | Shape recovered from existing work | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | metal and finish; link width; lengths offered; clasp design; maker |
| Backpack | — | Proposed: drawing only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | shell fabric; capacity and dimensions; zip and buckle finish; maker |
| Underwear | — | Proposed: drawing only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | fabric; waistband; pack size (single or multi-pack); grading; factory |
| Socks | — | Proposed: drawing only | Page, images and variants built; unpublished | Not started: no supplier, sample, stock or price | yarn; cushioning; size ranges; pack size; mill |

Fit drawings for every named fit are in each product's image folder (`fit-<fit>.svg`). They are proposals for pattern-making, not patterns.

## Production packets

Each product's packet is in `hy/catalog/products.json` under `productionPacket` (proposed construction, items to confirm, hardware, sample status) with its approved views in `hy/public/images/products/<product>/`. Everything in a packet is **proposed** until the business confirms it.

## How a product becomes sellable

1. Confirm the supplier or factory, materials, sizes and a sample. Update the product in `products.json` (details, sizes, colours) and set `sizeChartConfirmed: true` if the supplier chart applies.
2. Set `"published": true` and rebuild.
3. In `/admin.html`, set the offer: `in-stock` (then enter stock per variant) or `made-to-order` (with lead time), the price, and the fits, colours and sizes actually offered.
4. "Ready to ship" is shown only for an in-stock variant with units on hand.
