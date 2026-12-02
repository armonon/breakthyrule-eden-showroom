#!/bin/sh
# Smaller copies of every rendered hy product image (<name>-640.webp), used by the grids and on phones through srcset.
# Needs cwebp (brew install webp). Run after tools/hy/render.mjs.
cd "$(dirname "$0")/../../hy/public/images/products" || exit 1
n=0
for f in */*.webp; do
  case "$f" in *-640.webp) continue;; esac
  out="${f%.webp}-640.webp"
  [ "$out" -nt "$f" ] && continue
  cwebp -quiet -q 82 -alpha_q 90 -resize 640 0 "$f" -o "$out" && n=$((n+1))
done
echo "made $n small images"
