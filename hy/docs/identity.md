# hy identity system

**Name.** hy, always lowercase, including at the start of a sentence in running copy where it can be avoided.

**Idea.** Plain clothing, cut properly. The product is the picture; the brand stays out of its way.

**Wordmark.** Two letters from one shape: the y is the h turned 180°, so the mark is the same upside down. It is
drawn as a single 15-unit stroke with square ends (`public/brand/hy-wordmark.svg`, uses `currentColor`;
`-ink` and `-paper` are fixed-colour versions). Clear space: one stem width on every side. Minimum height 14 px on
screen, 5 mm in print. Do not outline, tilt, tint or set it in a typeface.

**Colour.** Ink `#111111`, Paper `#f6f5f2`, Tile `#e9e9e6` (the ground behind every product image), Soft
`#5f5f5c` (secondary text, 5.8:1 on Paper, 5.2:1 on Tile), hairlines at 14% ink. No accent colour. Focus ring `#1f5fd6`.
Product black renders at `#1a1a1a` and product white at `#dcdbd6` under the studio light so seams and ribs stay
visible on Tile.

**Type.** Inter (variable, self-hosted, SIL OFL). Headings 600 weight, tracking −0.03em, line height 1.08. Body
400, 16 px, tracking −0.011em. Numbers tabular wherever prices or measurements line up.

**Layout.** Wide margins, a 4-column product grid (2 on phones), 4:5 image tiles with a 6 px radius, hairline
rules instead of boxes, pill buttons 48 px high. Motion is limited to a slow image scale and colour cross-fade on
hover, and is off under reduced-motion.

**Imagery.** One studio set-up for everything (`tools/hy/render.html`): transparent background over Tile, key light
upper left, the same lens and margin for every product, views named front, back, quarter, side, detail-top,
detail-hem. Products with no model yet are shown as line drawings in the same two colours. Images are labelled as
renders or drawings on the page; none is presented as a photograph.

**Voice.** Short, plain, specific. Say what the garment is and how it is cut. No claims about quality, material,
origin, sustainability or performance until the business has confirmed the fact. No slogans on product pages.

**Naming.** `<Product>` for the family (Tee), `<Product> — <Fit>` when the fit matters (Tee — Oversized). Fits are
Slim, Oversized, Loose. Colours are Black and White; hardware finishes are named when confirmed. Product ids are
`hy-<slug>`; a variant is `hy-<slug>:<fit>:<colour>:<size>`. Orders are `HY-XXXXXXXX`, bulk requests `HYQ-XXXXXXXX`.

**Applications.**
- Neck label: wordmark in Paper on Ink woven label, 12 mm high mark, size beneath in Inter 500. (Proposed.)
- Packaging: unprinted bag or box, one Ink wordmark sticker, 20 mm. (Proposed.)
- Order messages: plain text, subject `hy order HY-…`, lines exactly as on the order page.
- Product documentation: catalog field names, three readiness states, "proposed" until confirmed.
- Favicon `public/brand/favicon.svg`; social card `public/brand/hy-social.png` (1200 × 630).
