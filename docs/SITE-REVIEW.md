# Site review, 18 December 2026

Every public page type on breakthyrule.com, checked on the live site:

- **Lighthouse:** mobile preset, which throttles the network and CPU and draws 3D on the CPU.
- **Real browser:** a phone screen (390 px) and a desktop screen (1440 px), checking for errors, failed requests and broken links (none broken).
- **Screenshots:** both sizes, reviewed by eye.

Scores are out of 10 and weigh how it looks, how fast it is on a phone, how clear it is, accessibility and search.
"Fixed" means fixed on the branch in this review, live once shipped.

## Scores

| Page | Score | Lighthouse (perf / a11y / best / SEO) | What holds it back |
|---|---|---|---|
| About | 8 | 82 / 100 / 100 / 100 | Nothing serious. |
| Size guide | 8 | 88 / 100 / 100 / 100 | Nothing serious. |
| Home (Products) | 7 | 69 / 99 / 100 / 100 | 13 MB on first visit. The largest image shows at 4.9 s. The Netlify gallery snippet holds up the first paint by about 1.6 s (owner step 1). |
| Gallery | 7 | 69 / 100 / 96 / 100 | The largest image shows at 8.1 s, because the Netlify snippet still serves full-size photos (owner step 1 switches to the 480 px copies). |
| Garment Lab | 7 | 80 / 100 / 96 / 100 | Powerful but dense. Lighthouse flags text too small to read on a phone, and it's small on desktop too. |
| Library / Archive | 7 | 92 / 96 / 96 / 100 | Fast. Small type and small tap targets. One of the four featured books shows a blank cover. |
| Game start page | 7 | 95 / 100 / 96 / 100 | Fast and clear, but every mode says "server offline": the game host on the Mac is down, so multiplayer-first falls back to solo. |
| Knowledge Tree | 7 | 86 / 100 / 100 / 100 | Fast and rich. **18+ mode is on by default** for a first-time visitor (owner decision). |
| Account, Passport | 7 | 87, 73 / 100 / 100 / 69, 66 | Kept out of search on purpose (noindex), which is right for these pages. |
| Product pages | 6 | 34–53 / 92–100 / 96 / 100 | 3.4–5.4 MB. The largest image shows at 6–7 s (belt: 16.8 s). The options panel uses very small type. Every product shares one link preview. 3D blocked the page for up to 154 s on phones without a real graphics card (fixed). |
| Core, Accessories, Belts | 5 | 31–34 / 100 / 93 / 92 | A first visit straight to these pages lands on the full-screen apple cover, not the products. 20–22 MB, mostly the cover's 6.56 MB apple. 117–119 s of blocked time without a real graphics card (fixed). No search description (fixed). |
| 404 page | 5 | — | No site header or links beyond two text links; it looks like a different site. |
| **Whole site** | **6.5** | | Strong, unmistakable identity. Weight and Netlify snippets are what keep it from 8+. |

The cart and checkout were not tested on the live site: it takes real money.

## Fixed in this review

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

## Recommendations, most valuable first

1. **Do the Netlify snippet steps** (`docs/OWNER-TODO.md`, step 1). This is the biggest remaining speed win, and only you can do it.
   - It removes the render-blocking gallery script (about 1.6 s on the home page).
   - It halves the cover apple's download.
   - It serves the gallery's small photos.
   - It stops loading files from old deploys that could disappear.
2. **Decide what a deep link shows** (decision needed). Someone opening a shared link to `/belts.html` from outside the site sees the cover first. The cover is the brand's front door and works well on the home page. Options:
   - keep it everywhere;
   - show it only on the home page;
   - keep it but add a clear "Continue to Belts" button.

   Core, Accessories and Belts get the cover because they're marked `data-page="home"`.
3. **Per-product link previews.** A shared product link currently shows the generic apple preview and the title "Garment". A small Netlify edge function could put each product's name, price and photo into the page for link previews. I can build it.
4. **Product page weight on phones.** The largest image shows at 6–7 s on a slow phone. The 3D model loads before the product photo. Showing the product photo first and loading 3D after it would roughly halve that.
5. **Type size.** The product options panel, the Lab and the Library use 9–11 px text in places. Raising the smallest sizes to 12–13 px would help most visitors, especially on phones.
6. **Game host.** The Mac that hosts multiplayer is offline, so every visitor plays alone.
7. **Knowledge Tree 18+ default** (decision needed). It opens with "Frank adult analysis is on". Turning it off by default is the safer choice for a store; the setting lives where the Knowledge Tree is built, outside this repo (`data-adult-default`).
8. **404 page.** Give it the site header and a few links (products, gallery, archive).

## How it was measured

- **Lighthouse:** `run.sh` (Lighthouse 12, mobile preset) against the live site.
- **Real-browser checks:** a Playwright crawl at 390 px (as a phone) and 1440 px, recording page errors, failed requests and the alt text, titles and descriptions of each page; then every link found was fetched.
- **3D frame loops:** timed by counting `requestAnimationFrame` callers with software graphics.
- **Caveat:** Lighthouse here draws 3D on the CPU, so its blocked-time figures for 3D pages overstate what a phone with a graphics card sees. They're what a phone without one, or a busy one, sees.
