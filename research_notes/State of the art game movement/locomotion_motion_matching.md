# Data-driven locomotion animation for games (state of the art, late 2026) and what is feasible in a browser

Researched 2026-12-04. Every cited finding was read from the linked page in this session unless marked otherwise. Where a primary source (GDC Vault video, a PDF over the fetch limit, a page returning 403) could not be read, that is listed under Gaps rather than filled from memory. Items the researcher recalls but did not verify are labelled "unverified recollection" and appear only under Gaps or Inferences.

## Motion matching: how it works, what is matched, how much data, cost per character

### Takeaway
Motion matching is a nearest-neighbour search, a few times per second, over a table with one small feature vector (about 24 to 60 floats: foot positions and velocities, hip velocity, a short future trajectory) per animation frame; playback then continues from the winning frame and a transition smoother hides the jump. The only fully published budgets found are small ones (30 features per frame in Holden's demo; 59 features, 108,000 frames, 24.3 MB in O3DE), and shipped-game budgets for For Honor and The Last of Us Part II could not be confirmed from primary sources in this session.

### Cited Findings

Origin and shipped use
- The technique was presented by Simon Clavet (Ubisoft Montreal) at GDC 2016 as "Motion Matching and The Road to Next-Gen Animation" (Programming track). — [GDC Vault](https://www.gdcvault.com/play/1022985/Motion-Matching-and-The-Road)
- A 2025 arXiv paper describes the lineage as: introduced by Büttner and Clavet (2015) as a greedy approximation of Motion Fields (Lee et al. 2010), then "significantly advanced" for For Honor (Clavet 2016). — [arXiv 2510.22632](https://arxiv.org/html/2510.22632v1)
- Contemporary Japanese press coverage of the GDC 2016 talk describes it as searching all motion-capture data every frame for the best frame to jump to, with a large data footprint and substantial CPU cost for the search. (Secondary source, paraphrased from Japanese.) — [Game Watch, March 2016](https://game.watch.impress.co.jp/docs/news/749136.html)
- Naughty Dog presented "Motion Matching in The Last of Us Part II" at GDC 2021, describing the switch to what was then "pretty experimental". — [GDC Vault](https://gdcvault.com/play/1027118/Motion-Matching-in-The-Last); [Naughty Dog, GDC 2021](https://www.naughtydog.com/blog/naughty_dog_at_gdc_2021)

The reference small implementation (Daniel Holden, `orangeduck/Motion-Matching`, article dated 23 Sep 2021)
- Feature vector is 30 floats per frame, in the character's root frame: left and right foot position (3 + 3), left and right foot velocity (3 + 3), hip velocity (3), future root position on the ground plane at +20, +40 and +60 frames (2 × 3 = 6), future root facing direction at the same three frames (2 × 3 = 6). — [database.h](https://raw.githubusercontent.com/orangeduck/Motion-Matching/main/database.h)
- Normalisation: per feature group, subtract the per-dimension mean and divide by one shared standard deviation (the average of the group's per-dimension deviations) divided by the group's weight, so a higher weight means more influence. — [database.h](https://raw.githubusercontent.com/orangeduck/Motion-Matching/main/database.h)
- Search is exact, accelerated by two levels of axis-aligned bounding boxes over consecutive frames (64-frame boxes, then 16-frame boxes); a box whose lower-bound distance is not below the current best is skipped, and per-frame comparisons exit early on partial sums. Cost is squared Euclidean distance plus an optional transition cost. The last 20 frames of each clip range and the 20 frames around the current frame are excluded. — [database.h](https://raw.githubusercontent.com/orangeduck/Motion-Matching/main/database.h)
- The database stores, per frame and bone: position, velocity, rotation, angular velocity; plus parent indices, clip range starts and stops, foot contact states, the feature table, feature offset and scale, and the two bounding-box tables. — [database.h](https://raw.githubusercontent.com/orangeduck/Motion-Matching/main/database.h)
- Transitions happen roughly five times per second in a motion-matching controller. — [Ubisoft La Forge, 30 Jul 2020](https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching)

O3DE (open-source engine) implementation, blog dated 12 May 2022, author Benjamin Jillich
- Default schema has 59 features. A one-hour database sampled at 30 Hz is 108,000 frames; the feature matrix holds about 6.4 million values and takes about 24.3 MB. — [O3DE blog](https://docs.o3de.org/blog/posts/blog-motionmatching/)
- Trajectory query uses 4 past samples over 0.7 s and 6 future samples over 1.2 s. Search runs "a few times per second" (the example uses 5 per second). — [O3DE blog](https://docs.o3de.org/blog/posts/blog-motionmatching/)
- Capture is organised with "dance cards"; more features improve matches but slow the search and raise memory; motion matching "takes away some control" and needs data visualisation to debug. — [O3DE blog](https://docs.o3de.org/blog/posts/blog-motionmatching/)

Unreal Engine 5 Pose Search (documentation read was the UE 5.9 version)
- A schema is built from channels: Trajectory (samples at positive and negative time offsets, each with flags and a weight), Pose (per-bone velocity, position, rotation, phase; default bones are `foot_l` and `foot_r`), plus Position, Velocity, Heading, Phase and others. — [Epic docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine)
- The documented workflow example weights Pose 1.0 and Trajectory 3.0. — [Epic docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine)
- Search modes: Brute Force; PCAKDTree (project poses to a chosen number of principal components, build a KD-tree, take K nearest neighbours and score those fully; a similarity threshold prunes near-duplicate poses to save memory); VPTree (experimental). — [Epic docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine)
- Tuning controls: Continuing Pose Cost Bias (negative favours staying in the current clip), Looping Cost Bias, Search Throttle Time, Blend Time, and an option to use inertial blending. Epic's own advice: "It is recommended that you use as few samples as possible." — [Epic docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine)
- Databases are split by type (for example walk and run) and tied together with a Normalization Set; the active set can be swapped at run time with a chooser. — [Epic docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine)

Epic's Game Animation Sample Project (GASP)
- First released June 2024 with "over 500" animations, a working character and animation Blueprint, and several motion-matching databases; an August 2026 Epic tech blog announces an update for UE 5.8. — [Epic blog](https://www.unrealengine.com/blog/game-animation-sample?lang=en); [Epic tech blog, Aug 2026](https://www.unrealengine.com/tech-blog/download-the-latest-game-animation-sample-project-now-updated-for-ue-5-8) (both known from search-result summaries; the blog page itself returned 403)
- The sample covers walk and run, starts, stops, pivots, turn-in-place (played after a stop as a "stick flick"), jumps, light and heavy landings and traversal. A chooser table picks which databases the node may search from gameplay context (walk databases only while walking); pivots have their own database so start logic does not interrupt them. — [Epic docs, GASP](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine)
- Layered on top of motion matching in the sample: orientation warping (to fill coverage gaps), steering toward a predicted facing, an experimental offset root bone that keeps mesh and capsule aligned, leg IK, aim offset, a simple additive lean from lateral acceleration, and dead blending for aim-offset transitions. — [Epic docs, GASP](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine)

Unity
- Kinematica's public documentation stops at preview version 0.8.0; older Unity pages warn preview packages may not be safe for production. — [Unity docs, Kinematica 0.8](https://docs.unity3d.com/Packages/com.unity.kinematica@0.8/manual/Overview.html)
- A community-maintained "Motion Matching for Unity" (MxM) fork states it is tested on Unity 6. — [MxM FAQ](https://motion-matching-for-unity.readthedocs.io/en/latest/faq/)

### Inferences
- The feature sets agree across Holden, O3DE and Unreal: feet (position and velocity), one body velocity, and a future trajectory of 3 to 6 samples spanning roughly 0.3 to 1.2 s. For a 60 Hz database Holden's +20/+40/+60 frames are +0.33/+0.67/+1.0 s (the frame rate of his database was not confirmed in this session).
- O3DE's figures are internally consistent: 108,000 frames × 59 floats × 4 bytes ≈ 25.5 million bytes ≈ 24.3 MiB. The same arithmetic gives 0.12 MB per 1,000 frames for Holden's 30-float schema. Pose data dominates memory, not features.
- Published guidance on "how much data" is expressed as capture time, not clip count: O3DE's example is one hour; an unsourced Three.js tutorial says 20 to 60 minutes (see the web section). No primary source read here gives a minimum.
- Search cost at small scale is negligible: brute force over N frames × F floats is N × F multiply-adds per search, a few times per second. This is arithmetic, not a benchmark.

### Gaps
- For Honor's actual numbers (minutes of mocap, memory, search time, whether a KD-tree was used) were not found; the GDC Vault recording and slides were not readable. Do not quote figures for it.
- The Last of Us Part II: only the existence of the GDC 2021 talk was confirmed; no feature, database or cost detail was retrieved.
- Unreal's default Sample Rate, Blend Time and Search Throttle Time values are not on the documentation page read.
- GASP licence terms (whether the animations may be used outside Unreal Engine) were not confirmed; the Epic blog returned 403. Unverified recollection: Epic's sample content is normally licensed for use in Unreal Engine products only. This must be checked before any plan to retarget those clips to a Three.js game.
- Whether Unity formally discontinued Kinematica was not confirmed by an official notice.
- No source read gives a measured per-character CPU cost for classic motion matching in a shipped game.

## Learned Motion Matching and Holden's open-source work: smallest practical implementation, and web ports

### Takeaway
Holden's `Motion-Matching` repository is the smallest complete reference: one C++ controller file plus a handful of headers, MIT-licensed, and it already builds to WebAssembly with Emscripten. Learned Motion Matching trades the animation database for three small networks (590 MB down to 17 MB, or 8.5 MB quantised, in Ubisoft's largest test), which solves a memory problem a 95-clip game does not have.

### Cited Findings
- Learned Motion Matching (Holden, Kanoun, Perepichka, Popa; SIGGRAPH 2020) is described by its author as "a drop-in alternative to Motion Matching which scales to very large data sets"; only network weights are stored. — [theorangeduck.com, 1 Aug 2020](https://theorangeduck.com/page/learned-motion-matching)
- Three networks: Decompressor (feature vector plus learned extra features to full pose), Stepper (advance the feature vector one frame), Projector (query to nearest feature vector, replacing the search). — [Ubisoft La Forge, 30 Jul 2020](https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching)
- Memory in Ubisoft's full controller test (47 extra hand and finger joints, about 30 locomotion styles): 590 MB for motion matching versus about 17 MB of weights, 8.5 MB with 16-bit quantisation, about 70 times smaller; about 10 times for the simpler path-following example. CPU cost is described as constant with database size; no timings are given on that page. — [Ubisoft La Forge, 30 Jul 2020](https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching)
- Stated limits: it only matches motion matching if each network is trained accurately; without the extra features the decompressor shows visible errors such as hand positions; it still needs inertialization to hide switches. — [Ubisoft La Forge, 30 Jul 2020](https://www.ubisoft.com/en-us/studio/laforge/news/6xXL85Q3bF2vEj76xmnmIu/introducing-learned-motion-matching)
- The `orangeduck/Motion-Matching` repository contains `controller.cpp`, `database.h`, `lmm.h`, `nnet.h`, `character.h`, `spring.h`, `quat.h`, `vec.h`, `array.h`, `common.h`, a `Makefile`, `shell.html` and `wasm-server.py`. Dependencies are raylib and raygui. It builds for the web with `make PLATFORM=PLATFORM_WEB` and is served at `localhost:8080/controller.html`. Code is MIT; the animation data comes from the Ubisoft La Forge Animation Dataset, which is CC BY-NC-ND 4.0. Training scripts: `train_decompressor.py`, `train_stepper.py`, `train_projector.py`. — [GitHub](https://github.com/orangeduck/Motion-Matching)
- Trajectory prediction in that demo: stick input becomes a desired velocity that is the goal of a critically damped spring; the spring's velocity drives the character; future positions come from evaluating the spring's integral at larger time steps. Switching animations uses a decaying-offset inertializer. — [Spring-It-On: The Game Developer's Spring-Roll-Call, 4 Mar 2021](https://theorangeduck.com/page/spring-roll-call)
- Code-driven versus data-driven displacement (23 Sep 2021): a simulation object (capsule) moves by code (spring-smoothed input); the visible character moves as the animation's root motion says. A "simulation bone" is added to the data by projecting an upper spine bone to the ground and smoothing it with a Savitzky-Golay filter; this works best on long takes that start and stop standing, not on looping or pre-cut clips. — [theorangeduck.com](https://theorangeduck.com/page/code-vs-data-driven-displacement)
- Reconciling the two: pull the character toward the simulation with a damper (position and rotation separately, rotation usually slower); cap that pull at a ratio of the character's own velocity (the demo uses 0.5) so it only corrects while the character is moving; clamp to a maximum distance and angle. Full synchronisation gives the most direct control but looks floaty with foot sliding; letting the simulation follow the animation reduces sliding but feels sluggish. Holden calls foot locking a last resort that is hard to get right, and notes a little sliding often looks less odd than poor posing. — [theorangeduck.com](https://theorangeduck.com/page/code-vs-data-driven-displacement)
- Fitting code movement to data (7 Feb 2022): measure the maximum sustained velocity (for example over 0.5 s) and the peak smoothed acceleration from the clips, convert to a spring half-life, and overlay to check. His stand-to-run clip gives about 4.86 m/s top speed and a half-life of about 0.63 s; a 180-degree plant-and-turn gives about 0.60 s for facing. — [theorangeduck.com](https://theorangeduck.com/page/fitting-code-driven-displacement)

Web ports found
- Holden's own repository ships the Emscripten build path and an HTML shell (above), so motion matching plus LMM inference has been running in browsers through WASM since 2021. — [GitHub](https://github.com/orangeduck/Motion-Matching)
- `sweriko/ai4anim-webgpu`: a TypeScript, three.js WebGPU inference port of the biped and quadruped "neural motion matching" demos from Meta's AI4AnimationPy. One batched compute dispatch per prediction tick for all agents, fp16 weights with an fp32 accumulator, all agents in one instanced SkinnedMesh. Licence CC BY-NC 4.0 (non-commercial). 264 stars, 6 commits; live demo at motionsynth.sweriko.com. No performance figures are stated. — [GitHub](https://github.com/sweriko/ai4anim-webgpu)
- Epic's whole UE 5.8 Game Animation Sample was shown compiled to WebAssembly with WebGPU rendering (forum post, 8 Oct 2026, by user "Ansjj"): motion matching over the 500+ clip database, with JS heap 371 to 385 MB, 1,191.8 MiB WASM memory and about 400 MiB GPU memory on an Intel i5-1235U laptop. No repository, no download size, no laptop frame rate given. Self-reported and unverified. — [Epic forums](https://forums.unrealengine.com/t/running-ue-5-8-natively-in-the-browser-via-webassembly-webgpu-game-animation-sample/2838620)
- A Three.js tutorial series states "Nothing ships in Three.js specifically" for motion matching and suggests offline feature extraction from glTF clips with a JS or WASM search; its numbers (24 floats, 10 Hz search, 0.2 s crossfade) are illustrative, unsourced, and it links no working implementation. Undated, no named author. — [MasterAllArts, Three.js From Zero S3-07](https://masterallarts.pages.dev/learn/threejs-from-zero/s3-07-motion-matching/)

### Inferences
- The smallest practical implementation is: an offline step that samples each clip, computes the 30-float features, normalises and writes a flat Float32Array; a run-time step that builds the query from the current pose and a spring-predicted trajectory, scans the table every 0.1 to 0.2 s (or on sharp input change), and hands the result to an inertializer. All of that is plain array maths with no DOM, clock or randomness, so it fits a deterministic shared-simulation rule.
- Learned Motion Matching is not worth building for a 95-clip set: its benefit is memory at hundreds of megabytes, it adds a training pipeline, and its failure mode is visible pose error.
- Holden's La Forge data is CC BY-NC-ND, so his demo's database cannot ship in a commercial game; only the MIT code can be reused.
- Pre-cut, looping clips are the weak point for a small team: motion matching needs the frames between gaits (starts, stops, pivots, turns) to exist in the data, and Holden's root extraction assumes long takes.

### Gaps
- The LMM paper PDF exceeded the fetch size limit, so network sizes, latent size and per-frame microsecond timings are not cited here.
- Line counts for Holden's repository were not measured.
- No pure JavaScript (non-WASM) motion-matching library for three.js or Babylon.js was found. Absence in two searches is not proof none exists.
- The architecture used by AI4AnimationPy's biped demo (and therefore by the WebGPU port) is not stated on either page read.

## Inertialization and dead blending: replacing crossfades

### Takeaway
Both techniques evaluate only the destination animation after a switch and hide the discontinuity as a post-process, so a transition costs one pose evaluation instead of two and no blend tree is needed. Dead blending is the simpler one to implement: it needs only the current pose and its velocity at the moment of the switch.

### Cited Findings
- David Bollo (The Coalition, Microsoft) presented "Inertialization: High-Performance Animation Transitions in Gears of War" at GDC 2018, covering the maths for vectors and quaternions; the same approach appeared as a SIGGRAPH 2017 talk, "High Performance Animation in Gears of War 4". — [GDC Vault](https://gdcvault.com/play/1025165/Inertialization-High-Performance-Animation-Transitions); [SIGGRAPH 2017 talk PDF](https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf)
- Bollo's method is an additive post-process that matches the outgoing pose's position and velocity and brings the offset to zero with a fifth-order polynomial enforcing zero jerk; transition duration is its only tunable; it can over-smooth valid fast motion and overshoot, which Bollo partly handles by zeroing the velocity when it would move the value away from the target. A February 2026 paper calls it "the current industry standard". — [Lasagno, "Half Pound Filter for Real-Time Animation Blending", arXiv 2602.21702, 25 Feb 2026](https://arxiv.org/html/2602.21702)
- Spring version (Holden): at the switch, new offset = old offset + source − destination, for both value and velocity; each frame decay the offset toward zero with an exact critically damped spring controlled by a half-life, and output destination + offset. No blend time is stored; it can overshoot; it is very fast when all bones share half-life and time step. — [Spring-It-On: The Game Developer's Spring-Roll-Call, 4 Mar 2021](https://theorangeduck.com/page/spring-roll-call)
- Dead blending (Holden, 25 Feb 2023): at the switch record each joint's position, velocity, rotation and angular velocity and set t = 0. Each frame while t is below the blend time: optionally decay the velocity by `exp(-ln2 * dt / halflife)`, extrapolate (`pos += vel * dt`; rotation multiplied by the angular velocity step), then output `lerp/slerp(extrapolated, destination, smoothstep(t / blendtime))`. — [theorangeduck.com](https://theorangeduck.com/page/dead-blending)
- Compared with offset inertialization it does not need the destination's velocity on the switch frame, and because it is a true cross-fade the result stays between the two poses, which Holden suggests reduces knee pops and floatiness. He calls 0.2 s a normal blend time. Pitfalls: long extrapolation gives bad poses; shortest-path quaternion flips cause pops, fixed with a slerp that remembers the blend direction; cross-fading can still damp detail and slide feet. — [theorangeduck.com](https://theorangeduck.com/page/dead-blending)
- A learned extrapolator variant: 2 layers of 128 units, about 300 KB, about 30 microseconds per frame on the author's laptop. — [theorangeduck.com](https://theorangeduck.com/page/dead-blending)
- Unreal's motion-matching node offers inertial blending, and GASP uses dead blending for aim-offset transitions. — [Epic docs](https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine); [Epic docs, GASP](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine)
- Bollo's SIGGRAPH 2017 talk reports the approach as 60% cheaper to compute overall (as summarised in search results; the PDF itself was not opened). — [SIGGRAPH 2017 talk PDF](https://history.siggraph.org/wp-content/uploads/2022/09/2017-Talks-Bollo_High-Performance-Animation-in-Gears-of-War-4.pdf)
- The Half Pound Filter (2026) is a proposed alternative: a speed-adaptive low-pass filter applied only when derivative bounds are violated. In its own table it is roughly level with automatically triggered Bollo inertialization (MSE 0.0006 against 0.0005) and worse than Bollo with a fixed window (0.0032 against 0.0017). No run-time cost is reported. — [arXiv 2602.21702](https://arxiv.org/html/2602.21702)

### Inferences
- Per-character state for dead blending on a 52-bone rig is 52 × (3 + 3 + 4 + 3) = 676 floats plus one timer and one direction quaternion per bone if the flip fix is used; the per-frame work is one extrapolate and one lerp/slerp per bone. This is arithmetic from the algorithm, not a measurement.
- Either method removes the need for three.js `AnimationAction.crossFadeTo` pairs during locomotion switches: play one action, capture the pre-switch pose, and apply the smoother to bone transforms after the mixer updates.
- Velocities can be taken by finite difference of the last two output poses, which also makes it robust to switches that happen mid-transition.
- The Half Pound Filter is a single 2026 preprint with no shipped use reported; treat as speculative.

### Gaps
- The GDC 2018 recording and slides were not read directly; Bollo's formulae are cited through the 2026 paper's description.
- No three.js or Babylon.js inertialization code was found in the searches run.

## The non-motion-matching toolkit of AAA shooters and which parts pay off most

### Takeaway
The documented Epic lineage (Paragon 2016, then Unreal's Animation Warping and Distance Matching, used again on top of motion matching in the 2024 sample) is: directional sets, orientation warping, stride warping, distance-matched starts, stops and pivots, foot sync markers, lean, turn-in-place and leg IK. No primary sources were retrieved for Overwatch, Valorant, Apex or Titanfall, so claims about those games are not made here.

### Cited Findings
- Paragon (Laurent Delayen and Ray Arnett, Epic, 2016): the talk's topics were transitions, synchronisation markers, turns, speed warping, slope warping, jumps and the AnimGraph. Speed warping moves the foot bones with IK according to a speed scale so a slow character takes shorter steps instead of the clip playing slower. Slope warping adjusts foot placement on slopes with IK, paired with a lean blend space. Sync markers record which foot is down so blends keep feet aligned. (Unofficial listening notes whose author warns of possible errors.) — [cnblogs notes on the talk](https://cnblogs.com/corgi/p/5405448.html)
- Orientation Warping (Unreal): rotates the lower body to the movement direction and counter-rotates the spine across several bones, so one forward jog covers a wide arc; the documented example gets 180 degrees of lower-body coverage from a single forward clip. Input is the locomotion angle; a default threshold of 90 degrees prevents over-rotation; a rotation interpolation speed smooths it. — [Epic docs, Pose Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine)
- Stride Warping (Unreal): stride scale = locomotion speed ÷ root-motion speed of the clip; feet are moved along the stride direction with IK and the pelvis is lowered by a small iterative solve so legs do not over-extend; has a minimum speed threshold, clamps and separate interpolation speeds for increasing and decreasing. A scale of 0.5 halves the stride and 2 doubles it; no recommended clamp is given. — [Epic docs, Pose Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine)
- Slope Warping is documented as still in development and for test use only. — [Epic docs, Pose Warping](https://dev.epicgames.com/documentation/en-us/unreal-engine/pose-warping-in-unreal-engine)
- Distance Matching (Unreal): each clip gets a distance curve; instead of advancing by time, the clip is advanced by the distance the character actually travelled this frame ("Advance Time By Distance Matching"), or the pose is picked by remaining distance to a target ("Distance Match to Target", for example distance to the stop point or to the ground when landing). Epic describes the horizontal variant as useful for stops, starts and pivots. — [Epic docs, Distance Matching](https://dev.epicgames.com/documentation/en-us/unreal-engine/distance-matching-in-unreal-engine)
- GASP layers orientation warping, steering, offset root bone, leg IK, aim offset and an additive lean from lateral acceleration on top of motion matching, and plays turn-in-place after stops. — [Epic docs, GASP](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine)
- Holden on priorities: velocity-limited adjustment reduces sliding in plant-and-turns and start-stops; an over-the-shoulder camera hides the feet; foot locking is a last resort. — [theorangeduck.com, 23 Sep 2021](https://theorangeduck.com/page/code-vs-data-driven-displacement)

### Inferences
Ranking by visible gain per unit of work for a third-person game with code-driven movement and a fixed clip set (researcher's judgement built on the sources above, not a sourced ranking):
1. Play-rate and stride matching: scale cycle playback so foot speed equals capsule speed, within a clamp, and add stride warping outside it. Removes the most common fault, foot sliding at off-nominal speeds. Needs each clip's root speed, which can be measured offline.
2. Inertialized or dead-blended switches instead of crossfades. Small code, improves every transition at once.
3. Directional coverage: an 8-way or 4-way blend space with foot-phase sync, or one forward and one backward cycle plus orientation warping. Orientation warping is cheaper in clips; blend spaces are cheaper in code.
4. Distance-matched stops, starts and pivots, if those clips exist. Stops are the most visible; they need a predicted stop point, which a spring model gives exactly.
5. Additive lean from lateral acceleration and turn rate. Very cheap.
6. Turn-in-place with a root-yaw offset that decays. Matters mainly for aiming in strafe mode.
7. Foot IK to ground, and foot locking last, per Holden's warning.

### Gaps
- No primary material was retrieved for Overwatch, Valorant, Apex Legends or Titanfall locomotion; the brief's attribution of "Animation Bootcamp" to Overwatch could not be checked. Unverified recollection: David Rosen's GDC 2014 "Animation Bootcamp: An Indie Approach to Procedural Animation" concerns Overgrowth (Wolfire), not Overwatch.
- Lyra and Fortnite specifics were not read directly; the Unreal documentation pages for the shared nodes stand in for them.
- The Paragon talk itself was read only through unofficial notes; turn-in-place details were not found.
- No source quantifies the relative visual benefit of these techniques.

## Neural approaches for locomotion and whether they run in a browser

### Takeaway
The research line runs PFNN (2017), MANN (2018), Local Motion Phases (2020), Learned Motion Matching (2020), DeepPhase (2022), Categorical Codebook Matching (2024) and autoregressive diffusion controllers (2024 to 2025). One confirmed browser port of a neural controller exists (three.js with WebGPU compute, non-commercial licence), and ONNX exports of diffusion models for ONNX Runtime Web exist, but no browser frame-time measurements were found.

### Cited Findings
- AI4Animation (Sebastian Starke) lists: PFNN, SIGGRAPH 2017 (Holden, Komura, Saito; terrain-adaptive locomotion); Mode-Adaptive Neural Networks, SIGGRAPH 2018 (quadrupeds, blended expert weights, no gait labels); Neural State Machine, SIGGRAPH Asia 2019 (scene interaction); Local Motion Phases, SIGGRAPH 2020 (multi-contact movement without manual phase labels); Neural Animation Layering, SIGGRAPH 2021; DeepPhase / Periodic Autoencoders, SIGGRAPH 2022 (unsupervised phase manifold from unstructured mocap); Categorical Codebook Matching, SIGGRAPH 2024 (full-body motion from sparse sensors, with joystick and goal control); and AI4AnimationPy, 2026, a Python remake on NumPy or PyTorch with web demos on Hugging Face. The repository is for research or education only and its mocap data is CC BY-NC 4.0. — [GitHub, AI4Animation](https://github.com/sebastianstarke/AI4Animation)
- `sweriko/ai4anim-webgpu` runs the AI4AnimationPy biped and quadruped networks in the browser with three.js WebGPU compute, batched across agents; CC BY-NC 4.0; no fps or model size stated. — [GitHub](https://github.com/sweriko/ai4anim-webgpu)
- "Taming Diffusion Probabilistic Models for Character Control" (CAMDM, SIGGRAPH 2024) is a conditional autoregressive motion diffusion model for real-time character control. — [arXiv 2404.15121](https://arxiv.org/html/2404.15121v1)
- MotionPersona (2025) is a diffusion-based real-time locomotion controller covering stop, walk and run; the search summary reports a 3 million parameter, 22 MB ONNX model. Browser deployment was not confirmed. — [arXiv 2506.00173](https://arxiv.org/html/2506.00173v1)
- A FlowMDM export to a single ONNX file for ONNX Runtime Web with WebGPU exists on Hugging Face; no browser controller demo was shown in the result. — [Hugging Face](https://huggingface.co/dasilva333/flowmdm-onnx)
- NVIDIA Metatron v1 is an ONNX policy for physics-based humanoid control that runs with MuJoCo WASM and ONNX Runtime Web, WebGPU recommended. (From search summary only.) — [Hugging Face](https://huggingface.co/nvidia/Metatron-v1)
- A small network is cheap on CPU: Holden's 2 × 128 extrapolator is about 300 KB and about 30 microseconds per frame natively. — [theorangeduck.com, 25 Feb 2023](https://theorangeduck.com/page/dead-blending)

### Inferences
- Network inference is not the blocker in a browser; LMM-scale networks (megabytes of weights) are within WASM or WebGPU reach, as the WebGPU port demonstrates. The blockers for a small team are data and licences: every public model and dataset read here is non-commercial (CC BY-NC or CC BY-NC-ND), and training a controller needs tens of minutes of consistent mocap on the game's own skeleton.
- A neural controller is also harder to keep deterministic across browser and server than table lookups, because floating-point results of GPU or SIMD inference can differ between machines. This is a general property, not sourced to a specific report.
- Diffusion controllers in a browser are speculative as of this research: exports exist, measured real-time browser control does not appear in the sources found.

### Gaps
- No measured per-character milliseconds for any neural locomotion controller in a browser.
- Codebook Matching's run-time cost and whether its locomotion demo matches the WebGPU port's networks were not confirmed.
- 2026 diffusion-controller papers were not surveyed beyond the search summary; the Ardy repository's runtime was not checked.

## Existing web / Three.js / Babylon.js implementations and what a small team could build with a 52-bone rig and about 95 baked clips

### Takeaway
The web has IK building blocks and one neural demo port, but no ready motion-matching, blend-space or inertialization library was found for three.js; these would be written in-house, and all are small. With about 95 pre-cut clips the realistic best result is the shooter toolkit (speed and stride matching, dead blending, directional coverage, distance-matched stops, lean) with an optional small motion-matching search limited to choosing transition clips and entry frames.

### Cited Findings
- three.js ships `CCDIKSolver`, a CCD solver for `SkinnedMesh` with a per-chain or global blend factor. — [three.js docs](https://threejs.org/docs/pages/CCDIKSolver.html)
- `three-ik` is a general IK package for three.js on npm. — [npm](https://www.npmjs.com/package/three-ik)
- Community threads show leg IK for walking with separate foot targets, and a procedural leg IK built with three.js and Rapier. — [three.js forum](https://discourse.threejs.org/t/help-with-walk-animation-using-ik-solver/17753); [three.js forum](https://discourse.threejs.org/t/procedural-leg-ik-in-three-js-rapier/91203)
- A package named `three-locomotion` (jmschrack) appears in an index of projects; its contents were not read. — [ecosyste.ms listing](https://awesome.ecosyste.ms/projects/github.com%2Fjmschrack%2Fthree-locomotion)
- A three.js tutorial states that nothing for motion matching ships in three.js. — [MasterAllArts S3-07](https://masterallarts.pages.dev/learn/threejs-from-zero/s3-07-motion-matching/)
- Motion matching in the browser through WASM is demonstrated by Holden's Emscripten build and, at full engine scale, by the UE 5.8 sample port (over 1 GiB of WASM memory, self-reported). — [GitHub](https://github.com/orangeduck/Motion-Matching); [Epic forums, 8 Oct 2026](https://forums.unrealengine.com/t/running-ue-5-8-natively-in-the-browser-via-webassembly-webgpu-game-animation-sample/2838620)
- Motion matching needs gaps filled with data: O3DE notes that high feature costs indicate missing recordings, and Epic uses orientation warping in GASP specifically to fill coverage gaps. — [O3DE blog](https://docs.o3de.org/blog/posts/blog-motionmatching/); [Epic docs, GASP](https://dev.epicgames.com/documentation/en-us/unreal-engine/game-animation-sample-project-in-unreal-engine)
- Root extraction for motion matching works best on long takes, not on looping or pre-cut clips. — [theorangeduck.com, 23 Sep 2021](https://theorangeduck.com/page/code-vs-data-driven-displacement)

### Inferences
Sizing for this project (assumptions stated; the clip lengths are not known to the researcher):
- If the 95 clips average 2 s at 30 Hz, that is about 5,700 frames. A 30-float feature table is about 0.7 MB as Float32; a brute-force search is about 171,000 multiply-adds, a few times per second per character. Even at 60 Hz sampling and for dozens of characters this is far below a millisecond-scale budget in plain JavaScript typed arrays, without WASM or a KD-tree. This is arithmetic, not a measurement, and should be confirmed with a profile.
- Two minutes to five minutes of mostly looping clips is one to two orders of magnitude less data than the 20 to 60 minutes cited for general motion matching. A full motion-matching controller on this set would mostly jump between the same loops and would not produce starts, stops and turns that are not in the data.

What is feasible today, in order of confidence:
1. Certain: dead blending or spring inertialization on the 52 bones as a post-process after the mixer; play-rate matching from measured clip root speeds; additive lean; spring-smoothed velocity and facing with half-lives fitted to the clips (Holden's 0.6 s figures are for realistic mocap and will feel heavy in an arcade game; tune shorter).
2. Certain: a 2D directional blend with foot-phase synchronisation, if forward, backward and strafe cycles exist among the clips.
3. Likely: stride warping and orientation warping with a two-bone leg IK and a pelvis drop. More work than the above because it needs reliable foot IK, but it lets one cycle cover a range of speeds and directions.
4. Likely: distance-matched stop, start and pivot clips, if present, driven by the stop point predicted from the movement spring.
5. Worth a prototype: "motion matching lite", a feature table over only the transition clips (starts, stops, pivots, turns) used to pick which clip and which entry frame best fits the current foot positions, foot velocities and predicted trajectory, with loops still handled by the blend space. This uses the same 30-float schema and search as Holden's demo and keeps the data requirement small.
6. Not recommended now: full motion matching as the only locomotion system (data too thin), Learned Motion Matching (solves a memory problem that does not exist at this scale), neural or diffusion controllers (non-commercial data and code, training pipeline, determinism risk).

Determinism note: feature tables, springs with exact (closed-form) dampers, table search and dead blending use no randomness, clock or DOM. If any of this runs in shared simulation code, the search must be tie-broken deterministically (lowest index wins) and the feature data must be loaded identically on both sides; animation that is purely visual should stay out of the shared simulation.

### Gaps
- The actual contents of the project's 95 clips (which starts, stops, pivots, strafes exist; clip lengths; whether root motion is baked in or stripped) were not inspected; the assessment above depends on it.
- No Babylon.js motion-matching, blend-space-with-sync or inertialization library was found; Babylon was not searched specifically beyond the combined query.
- `three-locomotion` was not opened, so what it implements is unknown.
- No measured JavaScript benchmark of a motion-matching search or of per-bone inertialization in three.js was found; the cost statements are arithmetic.
- Whether the Epic sample's 500+ animations may legally be retargeted into a non-Unreal web game is unconfirmed and should be assumed not permitted until the licence is read.
