# Netlify snippet injection: what moved into git

Netlify adds about 25 tags to every page at publish time (Site configuration → Build & deploy →
Post processing → Snippet injection). They are not in git, and several loaded files from other Netlify
deploys (`apple-cover-assets--…`, `6af7f5f571b8f70fe0b07b0c--…`, `6af8781d8dcc6095494f6252--…`,
`instagram-gallery-assets--…`). Those deploys can disappear, and every one is another connection before
the page can paint. Copies of all of them are now in git:

| Was on another deploy | Now in git |
|---|---|
| `6af8781d…/site/enhancements/snippet-1-0594d7966bf51b5e.js` (gallery wall, render-blocking, 168 KB) | `site/gallery-wall.js`, loaded `defer` by `index.html` and `gallery.html`; its photos come from this site |
| `instagram-gallery-assets--…/images/…` (110 photos) | `images/…` at the same paths, 480 px copies in `images/thumb/`; `site/data/gallery.json` holds the same list |
| `apple-cover-assets--…/{ballet-type,video-hero,site-feel-performance,lab-flow,btr-dynamic-wide-ad}.css`, `ballet-type.js`, `site-feel-performance.js`, `hero-film-poster.jpg`, `fonts/*.woff2`, `world-videos/*` | `site/netlify-snippets/` (same names) |
| `6af7f5f5…/splash-ads.js`, `splash-motion.css` | `site/netlify-snippets/` |
| `apple-cover-assets--…/apple-cover-performance.js`, `apple-leaf-optimized.glb` (the cover's 3D apple, 6.56 MB) | `site/netlify-snippets/`; the apple is 3.17 MB there (WebP texture, 8-bit normals, lossless meshopt; positions, UVs and vertex order unchanged, which the cover's pupil and leaf code rely on) |

`site/gallery-wall.js` does nothing while the old snippet tag is still injected, so the two never run together.

## Until then: `netlify/edge-functions/snippet-hosts.js`

Since 18 December 2026 an edge function makes the same three changes to every page on its way out (drops the old
gallery script, points the other snippets at `site/netlify-snippets/`, serves the photos from `/images/`). The
Netlify UI settings themselves are untouched. Once the UI change below is made, none of the old addresses
appear and the function passes pages through as they are; it can then be deleted. Any error passes the page
through unchanged.

## The change to make in the Netlify UI (after this is on main)

1. Delete the snippet whose tag is
   `<script data-breakthyrule-instagram-gallery="20261113-gallery-toolbar" src="https://6af8781d…/snippet-1-0594d7966bf51b5e.js">`.
   The page loads `site/gallery-wall.js` itself from then on.
2. In the remaining snippets, find and replace:
   - `https://apple-cover-assets--breakthyrule-eden-showroom.netlify.app/` → `https://breakthyrule.com/site/netlify-snippets/`
   - `https://6af7f5f571b8f70fe0b07b0c--breakthyrule-eden-showroom.netlify.app/` → `https://breakthyrule.com/site/netlify-snippets/`

   Use the full address, not `/site/…`: the inline cover script does `new URL('world-videos/', assetScriptURL)`,
   which needs an absolute base (its clips are in `site/netlify-snippets/world-videos/`).
   - `https://instagram-gallery-assets--breakthyrule-eden-showroom.netlify.app` → (nothing, so the paths start with `/images/`)
3. Save; Netlify applies snippets on the next deploy of `main`.

## What can be deleted in the Netlify UI

Until it is, `lighten()` in `netlify/edge-functions/snippet-hosts.js` takes these out of every page on its way out: the snippets
marked `data-btr-apple-cover`, `data-btr-splash-motion`, `data-btr-logo-codex`, `data-btr-button-font`, `data-btr-ballet-font`,
`data-btr-copy-cleanup`, `data-btr-editorial-cleanup` and the Google font links (`site/fonts/house.css` replaces them). The bitmap
hero's tags stay on the home page only, `data-btr-dynamic` on the gallery, the product pages, the Lab and Eden.
