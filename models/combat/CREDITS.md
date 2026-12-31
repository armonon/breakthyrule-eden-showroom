# Combat models: credits and licences

| file | model | author | licence |
|---|---|---|---|
| `arms_military.glb` | First-person arms of the `Military_Male_03` avatar from the [Microsoft Rocketbox Avatar Library](https://github.com/microsoft/Microsoft-Rocketbox). Sleeve insignia painted out. | Microsoft | MIT (notice below) |
| `arms_tactical.glb`, `arms_tactical_lite.glb` | The same arms, modified: subdivided, cloth folds pressed into the sleeves (`tools/combat/refine-arms.py`), dyed in `combat-arms.js`. | Microsoft, modified for Break Thy Rule | MIT (notice below) |
| `pistol.glb` | [Service Pistol](https://polyhaven.com/a/service_pistol) | Mateusz Sadek, Poly Haven | CC0 |
| `shotgun.glb` | Mossberg 500, from the 3D Model Haven gun pack ([archive](https://archive.org/details/gun_models.7z)) | Rajil Jose Macatangay | CC0 |
| `hatchet/` | [Hatchet](https://polyhaven.com/a/hatchet), 1k glTF | Poly Haven | CC0 |
| `variants/1911.glb`, `variants/tec9.glb`, `variants/mp5.glb`, `variants/mac10.glb`, `variants/m14.glb`, `variants/m700.glb`, `variants/leveraction.glb` | [Free Classic Weapons Pack](https://stein-indie.itch.io/classic-weapons-pack) v1.2 | Stein Games | CC0 |
| `variants/luger.glb`, `variants/makarov.glb`, `variants/greasegun.glb`, `variants/suomi.glb`, `variants/m4a1.glb`, `variants/shotgun870.glb`, `variants/fraggrenade.glb`, `variants/pipebomb.glb` | [Free CC0 Guns & Explosives Pack](https://3dmodelscc0.itch.io/free-cc0-guns-explosives-pack) | 3DModelsCC0 | CC0 |
| `variants/baseball_bat/` | [Baseball Bat](https://polyhaven.com/a/baseball_bat), 1k glTF | Enrique Martín, Poly Haven | CC0 |
| `variants/revolver357.glb` | [Revolver Game Asset](https://opengameart.org/content/revolver-game-asset) | loafbrr1 (TheLoafbrr) | CC0 |
| `variants/chainsaw.glb` | [Chainsaw](https://opengameart.org/content/chainsaw-1) | loafbrr1 (TheLoafbrr) | CC0 |
| `variants/doublebarrel.glb` | [Double Barrel Shotgun](https://opengameart.org/content/double-barrel-shotgun) | jean-pfp | CC0 |

The arms, pistol and shotgun GLBs are the first-person conversions published in
[vvanghelue/mini-cry](https://github.com/vvanghelue/mini-cry) (`public/models/fp`): re-oriented into
weapon space (−Z forward, origin at the firing hand), with textures resized. The C4 charge is
generated in code (`combat.js`).

The `variants/` guns were converted for Break Thy Rule: textures resized to 1024 px and packed for glTF, rigs
removed, and each gun turned and moved into weapon space so its grip sits where its class's hands go
(`VARIANTS` in `combat.js` lists their muzzle and sight points). The revolver, chainsaw and double barrel were
converted with Blender (rig, animations and spare parts removed, turned to face −Z, textures at 1024 px) and are
put in the hand by each variant's `place` in `combat.js`. `mp5.glb`, `m14.glb` and `mac10.glb` were later simplified with gltf-transform (`simplify`) to about 10k
triangles each, for BREAKLINE's first-person budget.

## Microsoft Rocketbox: MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Explosion and smoke flipbooks (`vfx/`)

`explosion01_5x5.webp`, `explosion02_5x5.webp`, `cloud01_8x8.webp`, `wispysmoke01_8x8.webp`: Houdini
simulations from Unity Labs' [free VFX image sequences and flipbooks](https://unity.com/blog/engine-platform/free-vfx-image-sequences-flipbooks),
released under CC0. Converted from TGA to WebP (cloud and wisp sheets resized to 512 px).

## Arena guns

| file | model | author | licence |
|---|---|---|---|
| `smg.glb` | Kriss Vector (without suppressor), 3D Model Haven gun pack ([archive](https://archive.org/details/gun_models.7z)) | Rajil Jose Macatangay | CC0 |
| `rifle_ak.glb` | [AKM](https://opengameart.org/content/akm) | LonesomeDucky | CC0 |
| `sniper.glb` | [Bolt Action Rifle 7.62](https://polyhaven.com/a/bolt_action_rifle_7_62) | Mateusz Sadek, Poly Haven | CC0 |
| `variants/haven-pistol.glb`, `variants/haven-pocket.glb`, `variants/haven-pump.glb` | Glock, Walther PPK with suppressor, Mossberg 500, 3D Model Haven gun pack ([archive](https://archive.org/details/gun_models.7z)); low-poly meshes, 8-bit textures at 1K and below (`tools/breakline/guns/convert.py`) | Rajil Jose Macatangay | CC0 |

First-person conversions from [vvanghelue/mini-cry](https://github.com/vvanghelue/mini-cry) (`public/models/fp`), with their grip data.
