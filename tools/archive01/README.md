# Archive Collection 01 · local preview

Serve the repository root on loopback and open /archive-01/. No checkout, price data, storefront navigation, sitemap or feed changes are needed. Each piece has its own ?piece= URL. 30 plates have five cuts each. The tee and long-open variants reuse each crew's texture pair at their own physical scale. Hoodies use hood-up and the back print area extends from .086 to .88 of the trunk, centered at (.5,.483) including credit. The web previews are not production separations.

Use KIT for the supplied Archive-Collection-3D-Handoff directory and COL for the approved Archive-Collection-01. Run from the project root with a Python environment containing Pillow, NumPy, SciPy and OpenCV. The generator imports the supplied local artwork engine and uses macOS Courier or TYPEWRITER. The original kit stays unmodified.

    PYTHONDONTWRITEBYTECODE=1 python tools/archive01/build.py

Run a loopback server on port 8871. Use PW for the absolute path to a local playwright-core package if necessary. The captures use the site's renderer. Install the repo dependencies for sharp. ONLY optionally filters the render job by ID regex.

    mkdir -p ../full
    node tools/archive01/render.cjs
    node tools/archive01/check.mjs
    node tools/archive01/browser.cjs
    node tools/archive01/sheets.cjs hoodie crewneck thermal tee long
    node tools/archive01/originals.cjs

Only originals.cjs reads mockup JPGs, to show the four scan-derived interpretations beside their targets. The optional browser test checks all 150 catalog links and loads ten complete detail views on two representative plates. The render job tests all 150 models in three positions.
