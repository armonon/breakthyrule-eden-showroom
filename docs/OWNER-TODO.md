# What only the owner can do

Things the agents cannot do from here, in order of payoff. Tick them off or delete them when done.

## 1. Netlify snippets (tidy-up; the speed win is already live)

**Already handled for visitors:** since 18 December an edge function (`netlify/edge-functions/snippet-hosts.js`)
makes these exact changes to every page as it is sent, so the site no longer loads from the old deploys. Doing
the steps below in the Netlify UI makes it permanent at the source; after that the function does nothing and
can be deleted.

Netlify → your site → **Site configuration → Build & deploy → Post processing → Snippet injection**.

1. **Delete** the snippet whose tag starts
   `<script data-breakthyrule-instagram-gallery="20261113-gallery-toolbar" src="https://6af8781d…`.
   The site now loads the same gallery from git (`site/gallery-wall.js`).
2. In the **other** snippets, find and replace:
   - `https://apple-cover-assets--breakthyrule-eden-showroom.netlify.app/` → `https://breakthyrule.com/site/netlify-snippets/`
   - `https://6af7f5f571b8f70fe0b07b0c--breakthyrule-eden-showroom.netlify.app/` → `https://breakthyrule.com/site/netlify-snippets/`
   - `https://instagram-gallery-assets--breakthyrule-eden-showroom.netlify.app` → (delete it, so the paths start with `/images/`)
3. Save. Netlify applies it on the next publish of `main` (or press **Trigger deploy → Deploy site**).
4. Check: open breakthyrule.com, the gallery and a product page; the splash, cursive hero and gallery should
   look the same as before.

Why: those addresses are old one-off deploys. If Netlify ever removes them, parts of the site disappear;
the copies in git can't. Details: `docs/netlify-snippets.md`.

## 2. Let cloud sessions use your Mac (needed to measure the game on a real graphics chip)

On the MacBook Air, in the **Claude desktop app → Settings → Claude Code → Remote Control**:

- update the app if it offers an update;
- allow cloud sessions to run commands on this computer;
- share a folder that is not hidden and not in `~/Library` (for example a `breakthyrule` folder in your home
  folder or Documents).

Then tell the agent "the Mac is ready". Without this, game speed is only measured on a server without a
graphics chip, which makes everything look slower than it is.

## 3. Decide: the squashed ad banners

The ad boxes between sections (`a.ad-break`) show their pictures squashed about 30% shorter on purpose
(`object-fit: fill`). Lighthouse marks this as an error ("image displayed with incorrect aspect ratio"),
which is the only thing keeping "Best practices" at 96 instead of 100 on the product and gallery pages.

- Keep the squash (it's a look) → nothing to do.
- Or tell the agent "unsquash the ad banners" → they'll be cropped instead (same height, no distortion).

## 4. Optional: Google Search Console

The site now has `robots.txt`, a sitemap and one address per page (breakthyrule.com). To get it into Google
faster: https://search.google.com/search-console → add `breakthyrule.com` (Domain) → verify with the DNS
record it gives you at your domain registrar → **Sitemaps** → submit `https://breakthyrule.com/sitemap.xml`.

## 5. Decide: what a shared link to a collection shows (from the site review)

Opening `/belts.html`, `/core.html` or `/accessories.html` from outside the site shows the full-screen apple
cover first, not the products. Tell the agent which you want:

- keep the cover on every first visit (as now);
- show the cover only on the home page;
- keep it, with a clear "Continue to Belts" (or Core, Accessories) button.

## 6. Decide: Knowledge Tree 18+ by default

The Knowledge Tree opens with "Frank adult analysis is on" for a first-time visitor. Turning it off by default
is the safer choice for a store. The switch is `data-adult-default` in the Knowledge Tree's build, outside this repo.

## 7. Game host

The multiplayer host on the Mac is offline, so every visitor plays the game alone. Start it again to bring
multiplayer back (`docs/MULTIPLAYER-HOSTING.md`).

The whole review, with scores per page: `docs/SITE-REVIEW.md`.
