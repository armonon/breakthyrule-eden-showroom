# Site review, 18 December 2026

Every public page type on breakthyrule.com, checked on the live site:

- **Lighthouse:** mobile preset, which throttles the network and CPU and draws 3D on the CPU.
- **Real browser:** a phone screen (390 px) and a desktop screen (1440 px), checking for errors, failed requests and broken links (none broken).
- **Screenshots:** both sizes, reviewed by eye.

Scores are out of 10 and weigh how it looks, how fast it is on a phone, how clear it is, accessibility and search.
"Fixed" means fixed on the branch in this review, live once shipped.

## Scores

Second pass the same day (all changes below live). Lighthouse is the live mobile run after the changes;
the first-pass figure is in brackets.

| Page | Score | Lighthouse perf (first pass) | Size | What still holds it back |
|---|---|---|---|---|
| Size guide | 9 | 94 (88) | 0.4 MB | Nothing serious. |
| About | 9 | 85 (82) | 0.6 MB | Nothing serious. |
| Game start page | 8 | 100 (95) | 0.2 MB | Every mode says "server offline" until the game host on the Mac is back. |
| Library / Archive | 8 | 89–93 (92) | 1 MB | Small type and blank cover fixed. |
| Home (Products) | 8 | 76 (69) | 4.9 MB (13.3) | The largest image at 4.7 s on a slow phone. |
| Gallery | 8 | 73 (69) | 2.2 MB (3.7) | The largest image at 6.6 s (8.1). |
| Garment Lab | 8 | 73 (80, varies run to run) | 1.1 MB | Dense by nature; small type fixed. |
| 404 page | 8 | — | | Fixed: site header and links. |
| Product pages | 7.5 | 44–77 (34–53) | 2–4.8 MB | The picture now paints at about 3 s (6–7 s; belt 16.8 s). 3D still blocks the main thread for 0.5–3 s on phones without a graphics card. |
| Knowledge Tree | 7 | 87 (86) | 0.4 MB | 18+ mode is on by default (owner decision). |
| Account, Passport | 7 | | | Kept out of search on purpose. |
| Core, Accessories, Belts | 6.5 | 40–48 (31–34) | 7–9 MB (20–22) | The cover still opens on a first visit (it now has Continue). Its 3D apple (3.1 MB) and sticker wall are the weight. |
| **Whole site** | **8** | | | (6.5 in the first pass.) |

## Fixed in the second pass

- **Product pages** (`netlify/edge-functions/product-meta.js`): each `/product?item=…` is sent with its own title,
  description, link-preview picture and heading, and its picture starts loading with the page. Tee page, real
  slow-4G throttling: the main picture at 3.7 s instead of 6.8 s. Belts show their still picture while the 3D loads.
  Belt reflection maps are 64 px without a graphics card (5.8 s → 2 s of blocked time).
- **Netlify snippets** (`netlify/edge-functions/snippet-hosts.js`): the change `docs/netlify-snippets.md` asks for
  in the Netlify UI is made to every page as it is sent. Nothing loads from the old deploys any more: no
  render-blocking gallery script, the 3.17 MB apple instead of 6.56 MB, and the gallery's photos from this site.
- **Weight**:
  - The cover's sticker wall loads stickers as they scroll near (it fetched all ~400, about 10 MB).
  - The cover's rails use 240 px copies and load only when the cover opens; so do the ad boxes.
  - The home page's garment strip and the product gallery use the 480 px copies.
- **Deep links**: Core, Accessories and Belts opened from a link get "Continue to the page you opened" on the cover.
- **Type**: nothing a buyer reads or presses on the product options, the Lab or the Archive is below 12 px (`site/legible.css`).
- **404 page**: the site header, cart and links into the shop.
- **Archive**: the blank fourth book cover (black type on transparency) is on paper.
- **Accessibility**: the Core 3D stage has a role; collection slots no longer repeat their name as alt text.

## Fixed in the first pass

- **3D viewers spinning without a graphics card.** Without a real graphics card (`site/gpu.js`), every 3D viewer now holds a still frame; Spin still starts it by hand. Viewers fixed: product, Core, Belts, Accessories and the Daily Apple pack.
  - Core Hoodie page: 145 s → 1.1 s of blocked time (Lighthouse, local).
  - Accessories page: 119 s → 1 s.
- **The cover without a graphics card.** The 3D apple starts paused (PLAY starts it) and the sticker wall doesn't auto-scroll.
- **Missing cover files.** `docs/netlify-snippets.md` step 2 would have broken the cover: `apple-cover-performance.js` and the 3D apple were missing from `site/netlify-snippets/`. Both are there now, and the apple is 3.17 MB instead of 6.56 MB (identical shape).
- **Search and link previews.**
  - Core, Accessories and Belts had no search description; they have one now.
  - 11 main pages had no link-preview tags, so links shared to iMessage, Instagram or WhatsApp showed a bare preview. They now have them.
  - The home page's preview image used a relative address; it's now a full one.
- **Product names.** Gunho, Orange, Prem, Shoota, Stickman and Sara la Kali (belts and pendants) were lowercase, taken straight from file names. Now capitalised.
- **Accessibility.**
  - The cart button's spoken name didn't contain its visible text, on every page.
  - The accessory 3D viewer had no role.
  - The hat credits link failed contrast.

## What is left, most valuable first

1. **Game host.** The Mac that hosts multiplayer is offline, so every visitor plays alone (`docs/OWNER-TODO.md`).
2. **Knowledge Tree 18+ default** (owner decision; set outside this repo, `data-adult-default`).
3. **The cover on Core, Accessories and Belts.** It opens on a first visit by design (the brand's front door) and
   now has Continue. Showing it only on the home page would make those three pages about as fast as a product
   page. Decision for the owner.
4. **Netlify UI tidy-up.** Optional now: making the snippet change at the source lets the snippet-hosts edge
   function be deleted (`docs/OWNER-TODO.md` step 1).
5. **A real-phone measurement.** Every Lighthouse figure here draws 3D on the CPU; a phone with a graphics card
   blocks far less. The Mac step in `docs/OWNER-TODO.md` lets the game and the 3D pages be measured on real hardware.

## How it was measured

- **Lighthouse:** `run.sh` (Lighthouse 12, mobile preset) against the live site.
- **Real-browser checks:** a Playwright crawl at 390 px (as a phone) and 1440 px, recording page errors, failed requests and the alt text, titles and descriptions of each page; then every link found was fetched.
- **3D frame loops:** timed by counting `requestAnimationFrame` callers with software graphics.
- **Caveat:** Lighthouse here draws 3D on the CPU, so its blocked-time figures for 3D pages overstate what a phone with a graphics card sees. They're what a phone without one, or a busy one, sees.
