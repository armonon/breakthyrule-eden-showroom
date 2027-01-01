# Archive Collection 01 — local fit review

Run a local static server from the repository root on loopback and open /archive-01/.
Each piece has a query URL and shares the site's gallery viewer. There is no checkout or public navigation.
The six products cover Cetus and Celtic Cross only. Other cuts are shown as unavailable.

The supplied kit is the texture source. Set KIT and COL to the handoff and approved Collection 01 directories.
Use a Python environment with Pillow, NumPy, SciPy and macOS Courier or set TYPEWRITER to a matching font collection.

    python tools/archive01/build.py
    node tools/archive01/check.mjs

The generator uses metres for both axes, then divides by each body's own trunk measurements.
The sleeve geometry comes from tools/site/garment-bodies/pattern.py. One half of each
band is placed on each side of the overarm seam. If the body changes recheck the UV layout.
The fallback thumbnails are viewer captures. The optional comparison sheet uses sharp with
PROOF pointing to the directory of captures named ID-front.webp, ID-back.webp and ID-angle.webp.
Only the sheet uses approved mockups for side-by-side comparison.

    node tools/archive01/proofs.cjs 440

Do not expand the selection before owner review. Reconstruct the four missing sides from their
scans before adding those designs. Do not use a mockup as artwork. These are screen previews.
