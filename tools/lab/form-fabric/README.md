# Form Studio fabric engine in the Garment Lab

The **Make your garment** tab of `/lab` (`site/lab-make.mjs`) runs Form Studio's Fabric Studio engine:
pattern pieces in millimetres, seams, grading to a body, PNG artwork on pieces, and the cloth solver that drapes
the sewn garment on a fitting body. The engine is bundled from the `armonon/form-studio` repository into two files:

| File | What it is |
| --- | --- |
| `site/form/form-fabric.mjs` | Pattern, seam, graphics, grading, topology (`buildGarmentClothTopology`) and fitting-body code (`entry.ts` lists the exports). Uses the page's `window.THREE` (r187) instead of its own copy, so garments share one three.js with the lab. Includes the 1.3 MB fitting-body data. |
| `site/form/form-fabric-worker.mjs` | Form's cloth solver worker (`app/fabric-solver.worker.ts`). |

It also includes **cdt2d** (MIT, cuts pattern pieces into triangles) and **three-mesh-bvh** (MIT, fast cloth-to-body
queries), approved by the owner on 2026-12-02. These are build-time only; the site's own `package.json` is unchanged.
Form's body-model import (GLTF/OBJ/STL/FBX loaders) is stubbed out: the lab uses Form's procedural fitting bodies.

## Rebuild after Form Studio changes

```bash
cd tools/lab/form-fabric
npm install
node build.mjs ../../../../form-studio
```

The argument is the path to a `form-studio` checkout (default: `../form-studio` beside this repository). Then load
`/lab#make` and check that a T-shirt drapes, and run `node --test server/lab/commissions.test.mjs`.

## Bodies

- **Your model**: the visitor's Eden character from the showroom creator (localStorage `eden-character-worn-v2-*` /
  `eden-character-draft-v2-*`), mapped onto Form's fitting body: sex, build (weight, belly), height, and shoulders,
  waist, hips and bust adjustments (`bodyFromCharacter` in `site/lab-make.mjs`).
- **Random model**: random sex, build and height.
- **Studio fit model**: Form's size presets (XS–XL).
- **Garment only** hides the body; the cloth still drapes on it.

Switching bodies grades the pattern to the new measurements (Form's `gradeGarment`).

## Commissions

**Request a quote** posts the Form project (`serializeGarment`), a 3D preview and contact details to
`POST /api/lab/commissions` (`server/lab/commissions.mjs`). Staff see them in `/lab-admin` → Commissions, download the
pattern (1:1 SVG, millimetres) and the Form project, quote a price and move the request through its statuses. Nothing is
charged when a request is sent.
