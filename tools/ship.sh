#!/usr/bin/env bash
# Ship to the live site: sync with main, refresh cache versions, check, push. Netlify publishes main on its own.
# Every agent (Claude, Codex) and person uses this instead of a manual Netlify deploy. See AGENTS.md.
#   tools/ship.sh            merge origin/main, refresh versions, syntax-check, push HEAD to main
#   tools/ship.sh --dry-run  everything except the push
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
dry=false;[[ "${1:-}" == "--dry-run" ]]&&dry=true
if [[ -n "$(git status --porcelain --untracked-files=no)" ]];then echo "Commit your work first (tracked files have changes)." >&2;exit 1;fi
for attempt in 1 2 3 4;do
 git fetch -q origin main
 if ! git merge --no-edit -q origin/main;then
  echo "Merge conflict with main. Resolve it keeping both sides' work (AGENTS.md: union, then refresh versions), commit, rerun." >&2;exit 1
 fi
 node tools/site/build-icons.mjs >/dev/null
 node tools/expedition/build-revision.mjs >/dev/null
 node tools/breakline/version.mjs >/dev/null
 node tools/refresh-css-versions.mjs >/dev/null
 # Product names and pictures for the /product edge function (netlify/edge-functions/product-meta.js).
 node tools/site/build-product-pages.mjs >/dev/null
 node tools/site/build-garment-wall.mjs >/dev/null
 node tools/site/build-size-guide.mjs >/dev/null
 # The Library's reading room: book text for archive.html (from knowledge/books) and one cache version for its modules.
 node tools/site/build-reading-room.mjs >/dev/null
 node tools/site/version-reading-room.mjs >/dev/null
 git add -A site/data/reading
 # Check collections, chapters, museum catalogs and media against the complete release baseline.
 node tools/release/check-release.mjs --require-tracked
 # The guide pages (/clothing, /library, /make, /games) are written in the Netlify build: make sure they can be.
 node tools/seo/build.mjs --check
 node --test tools/seo/*.test.mjs >/dev/null
 # Syntax-check every top-level script the game pages load.
 node tools/release/check-game-scripts.mjs
 bad=0
 # The build joins each public page's stylesheets and announces its modules; a page it had to leave alone (one stray bracket did it to the home page) opens seconds later.
 speed=$(node tools/release/speed.mjs --dry-run);if grep -q 'left as it is' <<<"$speed";then grep 'left as it is' <<<"$speed" >&2;bad=1;fi
 # Every local file the pages reference must exist in the repo (nothing may live only on Netlify).
 for f in $(grep -ohE '(src|href)="/[^"?#]+\.(js|mjs|css|png|webp|jpg|svg|json)' index.html showroom.html expedition.html valley.html product.html breakline.html|sed -E 's#^(src|href)="/##'|sort -u);do [[ -e "$f" ]]||{ echo "referenced but not in repo: $f" >&2;bad=1; };done
 ((bad))&&{ echo "Fix the problems above before shipping." >&2;exit 1; }
 if [[ -n "$(git status --porcelain --untracked-files=no)" ]];then git add -u showroom.html expedition.html valley.html breakline.html open-world.html one-world.html breakline expedition-build.js assets/lucide-eden.js netlify/edge-lib site/data/garment-wall.json site/data/reading archive.html site/reader.mjs site/book-pages.mjs site/page-book.mjs site/book-view.mjs site/reading-room.mjs site/reading-room.css site/reading-ui.mjs site/reading-data.mjs site/reading-store.mjs site/reading-notes.mjs site/quote-card.mjs site/reading-sync.mjs site/collection.mjs site/old-pictures.mjs site/bookcase.mjs site/bookcase-art.mjs site/bookcase-still.mjs site/reading-speech.mjs site/reading-voice.mjs site/voice/worker.mjs site/reading-pictures.mjs site/reading-places.mjs;git commit -q -m "Refresh cache versions";fi
 $dry&&{ echo "Dry run: ready to push $(git rev-parse --short HEAD) to main.";exit 0; }
 if git push -q origin HEAD:main;then echo "Shipped $(git rev-parse --short HEAD) to main; Netlify publishes it in about a minute.";exit 0;fi
 echo "main moved while shipping; syncing again ($attempt)…" >&2;sleep $((attempt*2))
done
echo "Could not push to main after 4 attempts." >&2;exit 1
