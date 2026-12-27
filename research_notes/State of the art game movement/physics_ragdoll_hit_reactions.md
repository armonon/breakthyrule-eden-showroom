# Physics-driven character animation: active ragdolls, hit reactions, knockdowns, get-ups (state of the art, late 2026) and what is feasible with JoltPhysics.js + Three.js

Research date: 2026-12-04. Reading guide: "Cited Findings" are only things read in a source during this session. "Inferences" are my reasoning; items marked **(recall, unverified)** come from background knowledge that I could not confirm against a primary source in this session and should be treated as leads, not facts. Several primary sources (GDC Vault talks, Wolfire blog, Valve wiki, Dot Esports, PC Gamer body text) were paywalled, returned 403, or truncated; those are listed under Gaps.

Local context used for the recipe: `/Users/lillypad/Projects/breakthyrule-eden-showroom/ragdoll-jolt.js` (14 parts, SwingTwist joints, position motors with spring frequency 7 Hz / damping 1, per-part torque limits 40-260 N m scaled by a strength factor `k`, `DriveToPoseUsingMotors(pose)` single-pose overload, plus a hand-written PD force/torque on the pelvis: stiffness 90·k, critical damping, torque 700·k / 70·k).

---

## 1. NaturalMotion Euphoria (GTA IV/V, RDR2, Max Payne 3): what it does, structure, cheap approximations

### Takeaway
Euphoria is not "a ragdoll with motors"; it is a library of several dozen named, parameterised behaviours (balance, stagger, catch-fall, brace, shot reactions, roll-up, writhe, teeter, grab) that the game selects and tunes per event, running on a simulated body with tunable muscle stiffness, and it hands back to canned animation once balance is regained. The individual behaviours most worth copying cheaply are: a staggering balance step, arms-out catch-fall, foetal/roll-up in the air, per-wound "shot" overlays, and a global strength/stiffness scalar.

### Cited Findings
- Euphoria is NaturalMotion middleware built on "Dynamic Motion Synthesis", integrated into Rockstar's RAGE for GTA IV; knocked-off-balance pedestrians stumble dynamically and grab objects or other people for support; once balance returns the character switches back to motion-capture animation (fan wiki / Wikipedia-level description, not a technical spec). — [GTA Wiki: Euphoria](https://gta.wiki/w/Euphoria), [Wikipedia: Euphoria (software)](https://en.wikipedia.com/wiki/Euphoria_(software))
- The GTA V NaturalMotion message set, as exposed by the ScriptHookVDotNet API, contains about 95 helper classes, i.e. the behaviour vocabulary. Names include: `BodyBalance`, `ConfigureBalance`, `StaggerFall`, `CatchFall`, `SetFallingReaction`, `BraceForImpact`, `BalancerCollisionsReaction`, `ArmsWindmill` / `ArmsWindmillAdaptive`, `BodyFoetal`, `BodyRollUp`, `BodyWrithe`, `BodyRelax`, `HighFall`, `SmartFall`, `RollDownStairs`, `FallOverWall`, `Teeter`, `Grab`, `Yanked`, `Dangle`, `PedalLegs`, `InjuredOnGround`, `Electrocute`, `OnFire`, `UpperBodyFlinch`, `HeadLook`, `StayUpright`, `LeanInDirection`/`HipsLean*`/`ForceLean*`, `ActivePose`, `AnimPose`, `ApplyImpulse`, `ApplyBulletImpulse`, `ForceToBodyPart`, and a whole family of shot behaviours: `Shot`, `ShotNewBullet`, `ShotSnap`, `ShotShockSpin`, `ShotInGuts`, `ShotFromBehind`, `ShotFallToKnees`, `ShotRelax`, `ShotHeadLook`, `ShotConfigureArms`, `ConfigureShotInjuredArm`, `ConfigureShotInjuredLeg`. — [SHVDN GTA.NaturalMotion namespace](https://docs.ragecoop.com/SHVDN/GTA.NaturalMotion.html)
- Documented one-liners from the same API: `BodyRelax` "sets how relaxed the whole body is"; `SetCharacterStrength` is a 0..1 scale ("granny to terminator"); `SetCharacterHealth` is a 0..1 dead-to-alive scale; `SetCharacterDamping` damps cartwheeling and somersaulting above a threshold; `SetStiffness` / `SetMuscleStiffness` set stiffness manually, e.g. before driving to an animated pose with `ActivePose`; `ShotShockSpin` spins or lifts the character "with cheat torques and forces"; `ShotNewBullet` sends new wound info to an in-progress shot reaction and can restart it in part or whole; `SmartFall` is a clone of `HighFall` with a wider range of operating conditions; `ConfigureBalance` sets parameters for any behaviour that uses dynamic balance. — [SHVDN GTA.NaturalMotion namespace](https://docs.ragecoop.com/SHVDN/GTA.NaturalMotion.html)
- `BraceForImpact`: `BraceDistance` (distance from the object at which the hands are raised) defaults to 0.5; `BraceOnImpact` braces if a shin or thigh is in contact with a car; catch-fall stiffness scales with a `BodyStiffness` setting whose default is 12.0. — [SHVDN BraceForImpactHelper](https://docs.ragecoop.com/SHVDN/GTA.NaturalMotion.BraceForImpactHelper.html)
- GTA V modders retune these through a `behaviours.xml`-style parameter file (community "Euphoria Ragdoll Overhaul"), confirming the game-side design is data-driven parameter sets per event rather than one controller. — [gta5-mods: Euphoria Ragdoll Overhaul](https://no.gta5-mods.com/misc/euphoria-ragdoll-overhaul-ero)

### Inferences
- Structure (inferred from the message list): (a) a physical body with per-joint "muscle" stiffness and a global strength scalar; (b) low-level helpers (impulses, stiffness, joint-limit edits, self-collision avoidance); (c) mid-level behaviours that each own a goal (stay balanced by stepping; catch a fall with the arms; curl up; look at the threat; reach for the wound); (d) game code that picks a behaviour per event and re-sends parameters as the situation changes (e.g. `ShotNewBullet`). The presence of "cheat torques and forces" (`ShotShockSpin`) and `StayUpright` strongly suggests that even Euphoria uses non-physical helper forces for drama and stability; a small team should feel free to do the same.
- Cheap approximations, in order of value per effort:
  1. **Global strength and stiffness scalars** (the project already has `k`). Ramp it down with damage and over the duration of a reaction, like `BodyRelax`/`SetCharacterHealth`.
  2. **Stagger**: keep the animated/capsule character authoritative, apply the hit as a velocity to the capsule and play/procedurally generate 1-3 recovery steps toward the centre-of-mass projection; go to full ragdoll only if the required step exceeds a threshold. This fakes `BodyBalance` + `StaggerFall` without a real balance controller.
  3. **Catch-fall**: when ragdolled and the chest velocity points at the ground within about half a metre (cf. the 0.5 brace distance above), change the motor target for the arms to a "hands toward ground / over face" pose and raise arm strength briefly, then relax.
  4. **Foetal / roll-up in the air**: on explosions and long falls, drive to a tucked pose at low strength while airborne; relax on first heavy contact.
  5. **Wound overlays**: for a short time after a bullet hit, target the hand nearest the wound toward the hit bone and add a head-look toward the shooter (`ShotHeadLook`, injured arm/leg configs).
  6. **Angular damping above a threshold** to stop cartwheeling (`SetCharacterDamping`).
- **(recall, unverified)** Euphoria's balancer is commonly described as an inverted-pendulum foot-placement controller that chooses step locations from centre-of-mass velocity; Red Dead Redemption 2 and GTA V are widely reported to use shorter Euphoria reactions blended with more mocap than GTA IV.

### Gaps
- No primary technical document from NaturalMotion/Rockstar was reachable (no public SDK docs or GDC paper found in this session). The behaviour list is from a modding API, which is accurate about names and parameters but not about internals.
- Exact balance algorithm, update rates, and how RDR2 layers Euphoria with animation: not found.
- Wolfire's "Why we are not using Euphoria" post (primary, David Rosen) returned HTTP 403: [moddb mirror](https://www.moddb.com/news/why-we-are-not-using-euphoria/).

---

## 2. Powered / active ragdoll techniques in engines and games

### Takeaway
Two families are in production: (A) animation-authoritative characters with a short-lived partial physics blend for hit reactions (Unreal's bone "Physics Blend Weight", ramped up to 1 and back to 0), and (B) always-simulated bodies whose joint motors track an animated pose (Unreal Physical Animation / Physics Control, Unity PuppetMaster, Jolt's "Ragdoll Driven to Animated Pose"), with world-space "pin" forces on the pelvis/spine to stay upright. Small teams almost always ship A for living characters and B only for knockdown, death and get-up.

### Cited Findings
- Unreal hit-reaction workflow (official): get the hit bone name; call *Set All Bodies Below Simulate Physics* from that bone; animate *Physics Blend Weight* "up to 1.0 and then back down to 0.0 so that the physics reaction blends in and then back out"; switch simulation off again when the weight is back at 0. At 1.0 the bone and everything below it is fully physics-driven; at 0.0 it is back to keyframe animation. The weight is usually driven every tick. Example: simulating from the left clavicle makes the arm below it go limp. — [Epic: Physics-Driven Animation](https://dev.epicgames.com/documentation/unreal-engine/physics-driven-animation-in-unreal-engine?lang=en-US)
- Unreal Physics Control plugin: "Controls" drive one body relative to another or to the world through spring/damper drives; "Body Modifiers" switch bodies between Kinematic (follow a kinematic target) and Simulated, and toggle gravity. — [Epic API: PhysicsControl](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/PhysicsControl), [UPhysicsControlComponent](https://dev.epicgames.com/documentation/unreal-engine/API/Plugins/PhysicsControl/UPhysicsControlComponent)
- A November 2026 community recipe for a "GTA IV / RDR2-style" always-on active ragdoll in UE5: kinematic layer (ALS + Control Rig Locomotor for foot targets + full-body IK) produces the goal pose; a pose snapshot is fed every tick to the Physical Animation Component, which drives the simulated body; Orientation Strength "around 1500-2000"; enable *Is Local Simulation* to remove jitter; disable collision between neighbouring bones; add hinge limits to knees/elbows and lock twist; do **not** add manual force/torque to the pelvis in tick ("rocket effect"). The author had not solved get-up. — [UE forum, 5 Nov 2026](https://forums.unrealengine.com/t/how-i-spent-weeks-fighting-ue5-physics-to-create-a-gta-4-rdr2-style-active-ragdoll-and-the-exact-blueprint-to-do-it/2851065)
- Unreal users report that blending physics weight on a whole character often misbehaves (spinning at high speed; twitching when blending back), and one working approach is to keep the blend weight at 1 and control influence through drive strength/physical animation profile instead. — [UE forum: blend weight spin](https://forums.unrealengine.com/t/using-blend-physics-weight-causes-skeletal-mesh-to-spin-at-high-speed/305703/14), [UE forum: PAC failing to blend back](https://forums.unrealengine.com/t/physical-animation-component-failing-to-blend-by-weight-back-to-non-physics-state/2349738)
- Unity PuppetMaster (RootMotion): each muscle has a *Pin Weight* (world-space pull to the animated position) and muscle spring; the developer suggests an unpinned-but-upright look by setting Pin Weight 0 on all muscles except pelvis and spine, enabling angular pinning to stop spinning, and raising muscle spring to about 200; `BehaviourPuppet` has Pinned/Unpinned states switched in code; `BehaviourBipedStagger` can re-balance and hand back to `BehaviourPuppet` ("Can Regain Balance"). — [Unity forum, PuppetMaster thread p.110](https://discussions.unity.com/t/puppetmaster-advanced-character-physics-tool-released/599766?page=110), [RootMotion patch notes 1.2](https://rootmotion.freshdesk.com/support/solutions/articles/77000484277-patches)
- Naughty Dog's GDC 2017 talk "Physics Animation in Uncharted 4" (Michal Mach) is about adding a layer of physics simulation on top of gameplay animation for fluidity and momentum, and driving physics objects with animation predictably. — [GDC Vault](https://gdcvault.com/play/1024087/Physics-Animation-in-Uncharted-4), [80.lv summary](https://80.lv/articles/gdc-physics-animation-in-uncharted)
- The Walking Dead: Saints & Sinners (Skydance, UE4, 2020): NPCs use partial- and whole-body hit reactions for attacks and a ragdoll for death; an active ragdoll lets characters react to small stimuli that fall short of a full hit-reaction animation. — [Unreal Engine tech blog, 24 Apr 2020](https://www.unrealengine.com/tech-blog/skydance-interactive-shows-how-it-injected-vr-physicality-and-melee-combat-in-the-walking-dead-saints-sinners?lang=de)
- Overgrowth (Wolfire, David Rosen, GDC 2014 "An Indie Approach to Procedural Animation"): Rosen first tried fully procedural animation, found it gave too little control, and settled on combining keyframe, procedural and physical animation; the talk shows responsive animation from about 13 keyframes and has a ragdoll section. — [GDC Vault session](https://gdcvault.com/play/1020049/contactUs), [Unity forum thread on the talk](https://discussions.unity.com/t/an-indie-approach-to-procedural-animation-gdc-video-talk/538228), [Polycount discussion](https://polycount.com/discussion/comment/2093086)
- Jolt ships exactly the family-B building block as samples: "Ragdoll Driven to Animated Pose" (motors match a sprint animation in local space), "Skeleton Mapper" (high-detail animation skeleton mapped to a low-detail ragdoll that drives motors, then mapped back), "Kinematic Ragdoll" (infinite mass, moved by velocities, pushes dynamic objects), and "160 Ragdolls Driven to Pose" (a pile driven to an animated death pose, "which gives them stiffness"). — [Jolt Samples.md](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Docs/Samples.md)

### Inferences
- **The additive "physical hit reaction" for a living character** (the cheapest, most reliable technique) is: keep the animation authoritative; on hit, start simulating the chain from the hit bone downward (or the whole upper body), give the hit body an impulse along the shot direction, and run a blend weight envelope: fast attack (about 0.03-0.08 s), short hold, release over 0.2-0.5 s. Epic's doc gives the up-then-down shape but no timings; the 0.2-0.5 s figure is from the task brief and matches common practice **(recall, unverified)**.
- With an articulated-motor ragdoll (Jolt) the same effect is obtained without a separate "blend weight" in the solver: run the ragdoll with motors tracking the animated pose and blend the *rendered* bone rotations per bone, `q_out = slerp(q_anim, q_phys, w_bone)`, where `w_bone` falls off with hierarchy distance from the hit bone. This avoids the "spin" failures reported in UE because physics never has to be pulled back to animation; only the visual weight returns to 0, after which the ragdoll is teleported (`SetPose`) or left kinematic.
- The UE post's warning against manual pelvis forces conflicts with the PuppetMaster "pin" model and with the project's existing pelvis PD in `drive()`. Both can be right: an external pelvis force is stable when it is a *critically damped spring relative to the target's velocity* with a capped magnitude (which the local code does: `damping = 2*sqrt(stiffness)`, target velocity subtracted). Unbounded or undamped forces produce the "rocket".
- Per-bone weights / strengths that tend to read well for a biped **(recall, unverified; tune by eye)**: pelvis and legs low physics weight while standing (0-0.2), spine 0.3-0.5, head/neck 0.5-0.7, arms 0.7-1.0; multiply by a hit envelope.
- **(recall, unverified)** Game-by-game notes that I could not source this session: Half-Life: Alyx and Boneworks use always-simulated hands/bodies tracked by PD drives; Gang Beasts / Human: Fall Flat / TABS use fully simulated bodies with an upright torque and PD joint drives, accepting wobble as style; Exanima simulates the full body with physically driven attacks; Hitman (Glacier) and Star Wars Jedi use animation with powered-ragdoll overlays for staggers and deaths; The Last of Us Part II combines motion-matched hit reactions with partial ragdoll. Treat all of these as leads.

### Gaps
- Epic's Physical Animation Component parameter documentation (orientation/angular-velocity/position/velocity strength, max force) was not on the page fetched; the Physics Control strength/damping-ratio field docs were not opened.
- PuppetMaster's official manual (root-motion.com puppetmasterdox: knock-out distance, collision resistance, regain pin speed, get-up) was not found by search.
- GDC Vault talks for Uncharted 4, TLOU2, Jedi, Hitman: only abstracts reachable; no gains or blend timings confirmed.
- No reachable primary source for Exanima, Gang Beasts, Human: Fall Flat, Half-Life: Alyx internals.

---

## 3. Get-up from ragdoll

### Takeaway
The standard recipe is: move the capsule/root to follow the ragdoll pelvis while it is down; when it settles, decide face-up vs face-down, re-orient the root yaw to the body, snapshot the ragdoll pose, start the matching get-up clip, and blend from the snapshot into the clip (or, better, inertialize the difference away).

### Cited Findings
- Unreal's Animation Pose Snapshot exists for exactly this: after physics has been applied, capture the skeletal mesh pose (all bone transforms) in Blueprint, then in the Animation Blueprint blend from that snapshot into a get-up animation and on to locomotion. — [Epic: Animation Pose Snapshot](https://dev.epicgames.com/documentation/unreal-engine/animation-pose-snapshot-in-unreal-engine)
- Community tutorial "Ragdolling and how to recover from it" (thread opened 10 Jul 2022, replies to Oct 2025): uses the pose snapshot "to blend from the last physical driven pose into a linear animation", with separate `Backward_Get_Up`, `Forward_Get_Up` and `Fetal` clips; needs care with tick order and "getting proper rotation"; the capsule should track the pelvis (store the pelvis-to-capsule offset when entering ragdoll), trace half a capsule down, and snap the capsule up when it would be underground; a spring on the camera made a visible camera glitch worse. In multiplayer a user reports the mesh on simulated proxies not re-attaching after recovery (unresolved). — [UE forum tutorial thread](https://forums.unrealengine.com/t/tutorial-ragdolling-and-how-to-recover-from-it/601613)
- Known failure: the snapshot can differ from the final resting ragdoll pose, causing a pop at the start of the blend; and going from ragdoll to animation can pass through bind pose if the snapshot is taken or consumed in the wrong frame. — [UE forum: snapshot differs](https://forums.unrealengine.com/t/snapshot-pose-saves-different-pose-than-in-ragdoll/475376), [UE forum: through T-pose](https://forums.unrealengine.com/t/going-from-ragdoll-simulate-physics-on-the-mesh-to-animation-always-goes-through-t-pose-bindpose/100232)
- Inertialization (Daniel Holden, 4 Mar 2021): at the transition record the offset between the source pose and the new animation (position and velocity), switch immediately to the new animation, add the offset, and decay the offset to zero each frame with a critically damped spring. Only one animation is evaluated, no transition timer is needed, and it usually looks smooth; the downside is no fixed duration and possible overshoot. Half-life to damping conversion: `damping = (4 * ln 2) / (halflife + eps)`. — [The Orange Duck: Spring-It-On / spring roll call](https://theorangeduck.com/page/spring-roll-call)
- Arma Reforger's vanilla behaviour is a cautionary data point: unconscious characters ragdoll briefly then snap into one identical animated prone pose, which players mod out ("Ragdoll unconscious state", "Keep Ragdoll Pose"); a "Better Ragdoll" mod needed a separate recovery patch because of "persistent ragdoll paralysis and unwanted weapon dropping". — [Reforger Workshop: Ragdoll unconscious state](https://reforger.armaplatform.com/workshop/68FEC022DFE198E5), [Better Ragdoll Recovery Patch](https://reforger.armaplatform.com/workshop/6AAF1125B1CA53D2-BetterRagdollRecoveryPatch)

### Inferences
- Concrete recipe for a Three.js + Jolt character (my synthesis; steps 2-4 are standard practice **(recall, unverified)** beyond what the sources above state):
  1. **While down**: every frame set the character root XZ to the ragdoll pelvis and ray-cast down for ground Y; do not parent the camera to a body.
  2. **Settle test**: pelvis speed below about 0.3 m/s and angular speed below about 1 rad/s for 0.3-0.5 s, with a hard timeout (2-3 s) so nobody is stuck; also abort if no ground under the pelvis.
  3. **Orientation**: face-up if the pelvis/chest forward axis dotted with world up is positive, otherwise face-down. Root yaw: face-up uses the direction from head to pelvis projected on the ground (feet direction), face-down uses pelvis to head, matching however the clips were authored.
  4. **Pose match**: with only two clips, start at frame 0. With more clips (on side, seated against wall), score each candidate first frame by summed position error of a few key joints (hands, feet, head) in root space and pick the best.
  5. **Blend**: capture the ragdoll's local bone rotations and the root offset; start the clip; for each bone output `clip * offset`, where the offset decays with a half-life of about 0.15-0.25 s (inertialization), or do a plain 0.3-0.5 s slerp from the snapshot. Inertialization also preserves the body's residual velocity, which a snapshot cross-fade throws away.
  6. **Physics during get-up**: do not switch physics off at once; keep the ragdoll motor-driven toward the get-up clip for the first 0.2-0.3 s with rising strength (this lifts limbs out of the ground and resolves interpenetration), then go kinematic/removed.
  7. **Interrupt**: a hit during get-up drops straight back to ragdoll with inherited velocities.
- A cheaper, very robust alternative used by many indies **(recall, unverified)**: skip the authored get-up; drive the ragdoll with motors toward a crouch pose while raising the pelvis PD target from the ground to standing height over about 0.6-1.0 s, then cross-fade to locomotion. It looks "powered" rather than acted but never mismatches.

### Gaps
- No reachable primary source that gives blend durations or settle thresholds; all numbers in the recipe are starting points.
- The official Epic community tutorial body (`dev.epicgames.com/community/learning/tutorials/mvvL`) and its blueprint images were not readable.
- GDC material on get-up pose matching (e.g. motion-matched get-ups) not located this session.

---

## 4. Explosion reactions in shooters; does the local player ragdoll; first-person camera handling

### Takeaway
I found solid evidence for only one shipped design that fully ragdolls the local player from explosions as a core mechanic, Helldivers 2 (third person), and its own community data shows the cost: players like the spectacle but resent loss of control, and Arrowhead had to reduce it. For first-person games I found no primary source describing a ragdolled first-person camera; the evidence available (player complaints, accessibility guidance) points toward decoupling the camera from the simulated head.

### Cited Findings
- Helldivers 2's director attributes its physics comedy to a philosophy of "simulating everything and just accepting the outcome"; the creative director's later position is summed up in the headline quote "realism can suck it". — [GamesRadar](https://gamesradar.com/as-fans-praise-the-unbelievable-and-silly-physics-helldivers-2-director-explains-its-the-result-of-simulating-everything-and-just-accepting-the-outcome), [PC Gamer](https://www.pcgamer.com/games/third-person-shooter/helldivers-2-creative-director-says-its-a-better-sillier-world-when-physics-bugs-can-kill-players-for-jumping-past-the-wrong-lamppost-realism-can-suck-it) (headlines only; article bodies were truncated in fetch)
- A developer-run Discord poll of about 69,000 Helldivers 2 players had over 70% asking for the ragdoll physics to be changed; Arrowhead called "excessive ragdolling" a top priority, and patch 01.001.004 reduced ragdolling from Impalers and rocket-armed Automatons. — [GamesRadar poll](https://gamesradar.com/games/third-person-shooter/helldivers-2-poll-sees-over-70-of-69000-players-complain-about-the-games-not-great-and-sometimes-even-awful-ragdoll-physics), [GamesRadar patch](https://www.gamesradar.com/games/third-person-shooter/new-helldivers-2-patch-finally-fixed-ragdolling-from-those-pesky-impalers-and-rocket-wielding-automatons)
- Helldivers 2 gives ragdolled or prone players 90% explosion damage reduction (community wiki), i.e. being thrown is partly the "price" paid instead of death. — [Helldivers wiki: Damage](https://helldivers.wiki.gg/Damage)
- Arma Reforger: the script API has distinct `CharacterCamera1stPersonUnconscious` and `CharacterCamera3rdPersonUnconscious` camera classes, so the unconscious state has its own dedicated camera rather than the ordinary first-person camera; experimental update 0.9.9.31 added head-aiming limits for unconscious characters. Explosion/fragmentation knockdown of *living* characters is a mod ("Better Ragdoll"), not vanilla. — [BI script API: 1st person unconscious camera](https://community.bistudio.com/wikidata/external-data/arma-reforger/ArmaReforgerScriptAPIPublic/interfaceCharacterCamera1stPersonUnconscious.html), [Reforger 0.9.9.31 notes](https://reforger.armaplatform.com/news/experimental-june-29), [Workshop: Better Ragdoll](https://reforger.armaplatform.com/workshop/A8E14CF1A4F2B10C)
- Player evidence on first-person ragdoll cameras: in Content Warning (first-person, physics ragdoll on the player) a player reports even a small amount of ragdoll camera movement triggers motion sickness, and the requested fix is a setting that attaches the camera to a non-physics object on the character while ragdolled. — [Steam discussion, Content Warning](https://steamcommunity.com/app/2881650/discussions/0/4362373914164810275)
- Xbox Accessibility Guideline 117 recommends offering both first- and third-person views where possible and avoiding repetitive side-to-side or up-and-down screen motion outside core gameplay. — [Xbox Accessibility Guidelines 117](https://devdocs.xbox.com/gaming/accessibility/xbox-accessibility-guidelines/117)

### Inferences
- Recommended camera design for a first-person local player who is thrown by a blast (synthesis; no primary source for the numbers):
  - Ragdoll the *body* for everyone else to see, but drive the local camera from a **filtered proxy**: position follows the ragdoll head/chest through a critically damped spring (half-life about 0.1-0.15 s); orientation keeps the player's own yaw and horizon, with only a damped fraction (about 20-35%) of the head's pitch/roll, capped at roughly 15-25 degrees of roll.
  - Or pull back to a short third-person chase camera for the duration of the knockdown (what Arma does by having a dedicated unconscious camera, and what the accessibility guidance supports). This is the safer default; offer the head-attached version as an option, plus a "reduce camera motion" setting that removes roll entirely.
  - Keep the knockdown short and give the player agency: allow look input throughout, allow an early "mash to recover", and grant damage resistance while down (cf. Helldivers' 90%).
- How far to throw the player: the Helldivers data says frequency matters more than distance; make full knockdown rare (close, large blasts only) and use a stagger/camera kick for everything else. In competitive PvP shooters loss of control on every explosion would be read as unfair.
- **(recall, unverified)** Background on other titles from the brief: Battlefield, Call of Duty and Halo do not ragdoll living players from explosions; they apply a velocity impulse to the character controller (Halo's is large and exploitable for grenade jumps) plus screen shake and audio ducking, and ragdoll only on death. PUBG, Squad and BattleBit likewise ragdoll only the dead. Dying Light and Mirror's Edge use authored first-person full-body animations for falls and knockdowns rather than a simulated camera. Half Sword and Bodycam attach the view to a simulated/animated head and are known for being disorienting. Star Citizen has knockdown ragdolls with get-ups; The Finals throws players with impulses but keeps control. None of these could be confirmed against a primary source in this session.

### Gaps
- No sourced throw distances or impulse magnitudes for Battlefield, Call of Duty, Halo, GTA.
- No developer source for how any first-person game filters the camera during a ragdoll (Squad, BattleBit, Bodycam, Half Sword, Far Cry, Dying Light not found).
- Battlefield 6 / 2042, The Finals, Star Citizen knockdown behaviour: search returned nothing usable.
- Full quotes from the Helldivers 2 directors (article bodies truncated; one URL 404).

---

## 5. Hit flinch for the local player in FPS games

### Takeaway
The trend across major shooters is to keep flinch as *feedback* and remove or limit it as an *aim penalty*: Treyarch moved the weapon with the screen so the aim point is unaffected; PUBG split the effect into a small persistent "aim shift" and a cosmetic camera shake and scales it by weapon class. Source-engine games implement it as a decaying "punch angle" spring.

### Cited Findings
- Call of Duty: Black Ops Cold War (2020): Treyarch's Tony Flame said flinch "is now primarily a feedback mechanism to help you understand you're taking damage, without affecting the aim position of your weapon"; the weapon moves with the screen to stay on target. Flinch throwing off aim had been a long-standing player complaint in earlier titles. — [Dot Esports](https://dotesports.com/call-of-duty/news/damage-flinch-redesigned-in-call-of-duty-black-ops-cold-war) (search excerpt; page itself returned 403), [MP1st](https://mp1st.com/news/black-ops-cold-war-flinch-has-been-redesigned-from-past-games-in-game-loadout-edits-confirmed)
- PUBG Dev Letter, 22 Jan 2025: aim punch is the camera movement when hit, simulating impact and suppression. It has two parts: **Aim Shift** (raises the aim point upward; not automatically restored) and **Camera Shake** (rotation, vertical/horizontal movement and FOV shake that do *not* move the aim point). The Early Access version was powerful but "visually unnatural" and hindered play; the toned-down live version did not differentiate weapons. The redesign makes motion smoother, uses separate values for ADS vs hip and armoured vs unarmoured targets (more shake when unarmoured, more impact in ADS), and ranks intensity by weapon class: sniper rifles strongest, then shotguns (per-pellet stacking), SMGs, 7.62 DMRs, 5.56 DMRs, 7.62 ARs/LMGs, 5.56 ARs/LMGs, with handguns/crossbows/melee weakest. — [PUBG Dev Letter: Aim Punch](https://pubg.com/en/news/8161)
- Source engine: `ViewPunch` adds angular velocity to the player's punch angle, which the engine then simulates and decays over time; it is exposed to mappers as `env_viewpunch`. — [Valve Developer Wiki: ViewPunch](https://developer.valvesoftware.com/wiki/ViewPunch) (search excerpt; page returned 403), [Env_viewpunch](https://developer.valvesoftware.com/wiki/Env_viewpunch)
- CS2: the AnimGraph 2 update made "armoured" aim punch noticeable enough to divide the community; `view_punch_decay` exists as a cheat-protected convar. — [skin.club news](https://community.skin.club/en/news/cs2-armored-aim-punch-ag2-debate), [lis-skins guide](https://lis-skins.com/blog/how-to-remove-hand-shake-in-cs2/) (both secondary)
- Apex Legends: players have repeatedly asked for aim punch removal, and for hit-stop to be removed with it; an EA community manager replied that removal was unlikely. — [EA forums thread](https://forums.ea.com/discussions/apex-legends-general-discussion-en/removal-of-aim-punch--move-speed-penalty/5435652), [EA forums: hit-stop](https://forums.ea.com/discussions/apex-legends-feedback-en/if-you-turn-off-the-aim-punch-turn-off-the-hit-stop-too-/8726228)

### Inferences
- A fair, readable local-player flinch (synthesis):
  - **Camera kick as a damped spring** (Source model): on hit add angular *velocity* to a punch-angle state, integrate with a critically damped or slightly under-damped spring, half-life about 0.08-0.15 s. Direction: pitch up a little plus roll/yaw *away from the damage source* (so the kick itself tells the player where it came from). Magnitude scaled by damage, clamped to about 1-3 degrees for bullets, 4-8 degrees for melee/explosions **(numbers are my starting points, not sourced)**.
  - **Do not move the aim** (Treyarch model): apply the kick to the view and the viewmodel together and leave the bullet direction on the pre-kick aim, or restore fully. If a penalty is wanted, use PUBG's split: a small non-restoring aim shift for heavy weapons only.
  - Layer the cheap channels: directional damage indicator, red vignette pulse from the hit side, a short low-pass/duck on audio, gamepad rumble scaled by damage, viewmodel additive flinch. These carry "I got hit" without stealing control.
  - Hit-stop on the *victim* is contentious (Apex complaints); keep it for melee hits on the attacker's side and at most 2-4 frames.
  - Third-person body of the local player: use the same partial physical flinch as NPCs (section 2) since it costs no control.
- **(recall, unverified)** In CS:GO/CS2, armour greatly reduces aim punch and being hit applies a movement slowdown ("tagging"); Halo uses no aim flinch for most weapons but descopes on hit.

### Gaps
- Valve's ViewPunch page (spring/damping constants) returned 403; exact constants not captured.
- Tony Flame's original tweet not retrieved; quote is via news reports.
- PUBG's numeric values are in an image on the page and were not readable.
- No GDC-level designer talk on "feel of being hit" located this session.

---

## 6. Jolt-specific: Ragdoll class, pose driving, SkeletonMapper, motors, JoltPhysics.js in browsers

### Takeaway
Everything needed for an active ragdoll is in Jolt and is exposed by JoltPhysics.js: `Ragdoll::DriveToPoseUsingMotors` (including a two-pose overload that also feeds target velocities), `DriveToPoseUsingKinematics`, `SetPose`/`GetPose`, `SkeletonMapper`, per-motor spring frequency/damping and torque limits, and official "Kinematic Rig" and "Powered Rig" web demos. Multithreaded WASM builds exist; I found no published browser benchmarks for ragdolls and no open-source Three.js + Jolt active-ragdoll character beyond the official rig demos.

### Cited Findings
- `Ragdoll` public API (header, master): `SetPose(pose)` instantly teleports to a pose; `GetPose` reads the pose from body transforms; `ResetWarmStart()` is intended after `SetPose`; `DriveToPoseUsingKinematics(pose, dt)` sets body velocities so the ragdoll reaches the pose in `dt`; `DriveToPoseUsingMotors(pose)` drives via constraint motors; **`DriveToPoseUsingMotors(prevPose, pose, dt)` drives both position and velocity** using the previous and target poses; `AddImpulse(impulse)` applies the impulse at the centre of mass of *each* body; `SetLinearAndAngularVelocity`, `AddLinearVelocity`, `GetRootTransform`, `GetConstraint(i)`. `RagdollSettings`: `Stabilize()`, `DisableParentChildCollisions(jointMatrices?, minSeparation)`, `CalculateConstraintPriorities(base)` (root-side constraints get higher solver priority than leaves), `CalculateBodyIndexToConstraintIndex()`, `CalculateConstraintIndexToBodyIdxPair()`. — [Jolt Ragdoll.h](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Physics/Ragdoll/Ragdoll.h)
- `MotorSettings`: spring defaults frequency 2.0 Hz, damping 1.0; torque limits default to ±FLT_MAX (effectively unlimited); `EMotorState` values: `Off`, `Velocity`, `Position` (spring-damper on position error and current velocity), and **`PositionAndVelocity`** (spring on position error plus damping on *velocity error*). — [Jolt MotorSettings.h](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Physics/Constraints/MotorSettings.h)
- `SkeletonMapper`: "Class that is able to map a low detail (ragdoll) skeleton to a high detail (animation) skeleton and vice versa". Directly mapped joints are copied in model space; chains of unmapped intermediate joints between two mapped joints are re-oriented; `MapReverse` uses only direct mappings; `LockAllTranslations()` / `LockTranslations()` pin animation-skeleton translations to the neutral pose to hide ragdoll stretch. — [Jolt SkeletonMapper.h](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Skeleton/SkeletonMapper.h)
- Jolt's native samples include "Ragdoll Driven to Animated Pose", "Skeleton Mapper", "Kinematic Ragdoll", "160 Ragdolls in a Pile" (with sleeping visualisation) and "160 Ragdolls Driven to Pose". No timings are published with them. — [Jolt Samples.md](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Docs/Samples.md)
- JoltPhysics.js demo site includes `rig/create_rig`, `rig/load_rig`, **`rig/kinematic_rig`** (animation on a kinematic ragdoll), **`rig/powered_rig`** (animation on a dynamic ragdoll with motors), `motor.html`, `character_virtual.html`, `snapshot.html` (save/restore simulation), and multithreaded stress tests. These demos render with three.js. — [JoltPhysics.js demos](https://jrouwe.github.io/JoltPhysics.js)
- JoltPhysics.js build flavours on npm: `wasm-compat` (WASM base64-embedded), `wasm` (separate file), `asm`, debug variants, and `wasm-compat-multithread` / `wasm-multithread`. SIMD is a build flag (`-DENABLE_SIMD=ON`), on by default in the multithreaded builds; "Safari 16.4 was the last major browser to support this (in March 2023)". `-DDOUBLE_PRECISION=ON` for worlds larger than a couple of km; `-DCROSS_PLATFORM_DETERMINISTIC=ON` "builds the library so that it produces the same results as the native version". `RagdollSettings`, `Ragdoll`, `Skeleton`, `SkeletonAnimation`, `SkeletonMapper` are listed among reference-counted classes (need correct release handling). — [JoltPhysics.js README](https://raw.githubusercontent.com/jrouwe/JoltPhysics.js/main/README.md)
- A user in the JoltPhysics.js multithreading discussion notes that keeping physics off the render thread means running Jolt in a separate worker and building your own message channel. — [JoltPhysics.js discussion #110](https://github.com/jrouwe/JoltPhysics.js/discussions/110)
- three.js ships a `JoltPhysics` addon (`three/addons/physics/JoltPhysics.js`); its docs cover rigid bodies only, not ragdolls. Community wrappers: `react-three-jolt`. A Rapier (not Jolt) three.js ragdoll write-up exists as a reference for bone-to-body syncing. — [three.js docs: JoltPhysics](https://threejs.org/docs/pages/JoltPhysics.html), [pmndrs/react-three-jolt](https://www.Github.com/pmndrs/react-three-jolt), [DEV: ragdoll in three.js (Rapier)](https://dev.to/mattvb91/realistic-ragdoll-physics-in-threejs-1pko)
- General handoff rule: if every body starts with zero velocity when switching from animation to ragdoll the result looks wrong; initial velocities must come from the character's motion. — [Vulkan tutorial: The Ragdoll Handoff](https://docs.vulkan.org/tutorial/latest/Advanced_glTF/Physics_Integration/04_ragdoll_handoff.html)

### Inferences
- Directly applicable to `ragdoll-jolt.js`:
  - It calls the single-pose `DriveToPoseUsingMotors(pose)` and sets `EMotorState_Position`. Switching to the two-pose overload `DriveToPoseUsingMotors(prevPose, pose, dt)` (which per the header drives velocity as well) should remove most of the lag when tracking a moving animation (walk/run flinch), because damping then acts on velocity *error* rather than absolute joint velocity. Check that the binding exposes the overload and what motor state it sets; this is the first thing to try.
  - Motor frequency 7 Hz at damping 1 is a soft-ish, critically damped drive. Typical useful range for pose tracking is roughly 4-6 Hz ("hurt, loose") to 10-20 Hz ("alive, stiff") **(recall, unverified)**; frequency must stay well below half the physics step rate (at 60 Hz, keep under about 20 Hz). The code currently varies only the torque limit; varying frequency per state as well gives a more natural stiffness dial, with the torque limit acting as "strength" (how big a hit overwhelms the muscle).
  - `Ragdoll.AddImpulse` hits every body equally (a whole-body shove). For bullets and punches apply the impulse to the single hit body via `BodyInterface.AddImpulse(bodyID, impulse, worldPoint)` so it produces torque about the joint; for explosions apply per-body impulses with distance falloff plus a small upward bias (the existing `impulse(y)` height function is this idea).
  - `CalculateConstraintPriorities()` is not called in the local setup; it is designed for ragdolls and may reduce stretch under hard hits. Cheap to try.
  - `DriveToPoseUsingKinematics` is the right tool for the *last* phase of a get-up or for a "kinematic ragdoll" that living characters use to shove debris and other ragdolls without being affected.
  - `SkeletonMapper` would replace the hand-written "unmapped bones ride rigidly with their parents" code only if stretch or spine/clavicle quality becomes a problem; with 14 parts it is optional.
- Performance expectation (inference, no benchmark found): Jolt simulates 160 ragdolls natively in its sample; a WASM single-threaded build is typically within a small factor of native for this workload, so tens of 14-body ragdolls at 60 Hz should be affordable on desktop and a handful on phones. The real browser costs are JS-WASM boundary calls (each `GetPosition`/`GetRotation` per body per frame; the local code makes several per body) and garbage from temporaries. Batch reads, reuse wrapper objects, and let settled ragdolls sleep.
- Multithreading in a browser requires `SharedArrayBuffer`, which requires cross-origin isolation headers (COOP/COEP) on the page **(recall; standard web platform rule, not stated in the Jolt README)**. On a static Netlify site that means adding headers, and it constrains third-party embeds. For a few ragdolls the single-threaded SIMD build is the pragmatic choice.
- `CROSS_PLATFORM_DETERMINISTIC` is relevant to this project's server-shared simulation rule, but ragdolls should be treated as cosmetic and kept out of the deterministic shared state (see section 8).

### Gaps
- No published JoltPhysics.js ragdoll benchmark (bodies/ms in Chrome/Safari, mobile).
- No open-source Three.js + Jolt *character* active ragdoll (hit reactions, get-up) found; only the official rig demos.
- Checked locally (grep, not run): the vendored binding `assets/vendor/jolt-physics-1.1.1/jolt-physics.wasm.js` contains `PositionAndVelocity`, `CalculateConstraintPriorities`, and a `DriveToPoseUsingMotors(a, b, d)` wrapper with 1- and 3-argument variants, so the velocity-aware overload appears to be available. Not verified by running it, nor which motor state it sets.
- Known-limits list (max bodies, memory growth settings) not documented in the README.

---

## 7. Research-level physically simulated characters and whether anything is shippable in a browser

### Takeaway
Learned physics controllers (DeepMimic, AMP, ASE, PHC, SuperTrack, DReCon) produce the best balance and recovery, but I found no evidence in this session of a shipped game using one for main characters, and nothing packaged for the browser. For a small web team they are a watch item, not a 2026-27 plan.

### Cited Findings
- DReCon (Bergamin, Clavet, Holden, Forbes; Ubisoft La Forge / McGill; SIGGRAPH Asia 2019; page dated 12 Nov 2019): a deep-RL policy drives a simulated character's joint actuators to track motion produced by Motion Matching, following user-directed trajectories. The policy outputs small *corrections* to the animation's joint targets, which feed "a simple open-loop control system", with corrections filtered over time. Training samples varied gamepad input "aggressively and randomly". Ubisoft describes "a surprisingly low runtime cost on today's hardware" (a per-character breakdown chart on a Xeon E5-1650 v3 exists but numbers are in an image). The page makes no claim that DReCon shipped in a game; it says the work is "only scratching the surface". — [Ubisoft La Forge: DReCon](https://www.ubisoft.com/en-us/studio/laforge/news/VjEIwquaIyEZZSw5RZI0V/drecon-datadriven-responsive-control-of-physicsbased-characters)
- The same Ubisoft page's statement about shipping refers to *Motion Matching* (first used in For Honor, now widely adopted), not to the physics controller. — [Ubisoft La Forge: DReCon](https://www.ubisoft.com/en-us/studio/laforge/news/VjEIwquaIyEZZSw5RZI0V/drecon-datadriven-responsive-control-of-physicsbased-characters)
- SuperTrack (2021, ACM TOG) is motion tracking for simulated characters using supervised learning (a learned world model) rather than RL; AMP uses a GAN-style discriminator as a style reward; ASE learns a latent space of reusable skills from a large motion corpus (secondary overview). — [TinMan Lab overview](https://tinmanlab.github.io/vision/posts/the-physics-of-learning-to-move)

### Inferences
- The one idea worth stealing now is DReCon's *architecture*: animation supplies PD targets; a small corrective layer adjusts them; output is low-pass filtered. A hand-written corrective layer (lean the spine target against the pelvis velocity error; bias hip targets toward the centre-of-mass error; step when error exceeds a threshold) gives a slice of the benefit with no ML.
- Blockers for the learned route in a browser: policies are trained against one simulator's contact and motor model (Isaac Gym/PhysX, MuJoCo, Bullet) at high step rates (commonly 60-120 Hz physics with 30 Hz policy **(recall, unverified)**) and do not transfer to Jolt without retraining in Jolt; training needs thousands of parallel environments; inference of a small MLP in JS/WASM/WebGPU is cheap, so runtime is not the blocker, training infrastructure is.
- **(recall, unverified)** PHC ("Perpetual Humanoid Control", Luo et al., ICCV 2023) is notable here because it explicitly handles fall and get-up recovery within one tracking controller; MaskedMimic (2024) and similar unify tracking and goal control. EA (SEED) and Ubisoft La Forge have published follow-ups; I know of no confirmed AAA title shipping a learned full-body physics controller for player characters as of this date, but could not verify either way.

### Gaps
- No verification of any 2025-2026 shipped title using learned physics controllers; searches returned only papers.
- Policy/sim rates, network sizes and training cost for DReCon, AMP, ASE, PHC were not captured from primary papers this session.
- No WASM/WebGPU demo of a tracking controller on Jolt was found.

---

## 8. Networking ragdolls in multiplayer

### Takeaway
The common approach is "replicate the event and the pelvis, simulate the rest locally": every client runs its own ragdoll from the same triggering impulse and is softly corrected to a replicated root; full-skeleton replication is avoided as expensive and jittery, and collisions with ragdolls are kept out of gameplay.

### Cited Findings
- Project Legion's multiplayer devlog (Photon Fusion 2): they sync only the hip and let each client's physics simulate the rest of the body, keeping performance high with several ragdolls on screen. — [itch.io devlog](https://itch.io/devlog/751303/synchronizing-a-ragdoll-in-networking-with-photon-fusion-2.amp)
- Unreal forum consensus: replicating the pelvis keeps the client ragdoll at the server's location "although only for the pelvis"; replicating the root and letting clients handle the rest "would probably be good enough for most games"; replicating the full skeleton is "extremely expensive" and appears jittery as simulations diverge; a middle option is replicating just enough points to fix orientation (e.g. waist and head); pelvis-only is insufficient if ragdolls must be able to hurt players by collision. — [UE forum: Multiplayer ragdoll physics](https://forums.unrealengine.com/t/multiplayer-ragdoll-physics/1892978), [UE forum: replicate the pelvis](https://forums.unrealengine.com/t/ragdoll-networking-how-can-i-replicate-the-pelvis-of-my-character/1292817), [UE forum: replication of a physics ragdoll](https://forums.unrealengine.com/t/replication-of-a-physics-ragdoll/290259)
- Roblox developers report the local character must ragdoll on its owning client, with other characters' ragdoll state replicated to that client (ownership matters). — [Roblox devforum](https://devforum.roblox.com/t/ragdoll-on-client-is-it-doable/3094136)
- A recovery-specific multiplayer bug in Unreal: on simulated proxies the mesh can fail to re-attach to the actor after get-up. — [UE forum tutorial thread](https://forums.unrealengine.com/t/tutorial-ragdolling-and-how-to-recover-from-it/601613)

### Inferences
- Fit for this project (server already authoritative for movement; ragdolls currently cosmetic):
  - **Hit flinch**: replicate nothing new; every client derives it from the damage event it already receives (hit bone or height, direction, magnitude).
  - **Knockdown**: the server decides "knocked down at tick T, impulse I, duration D, get-up at T+D" and moves the authoritative capsule along a simple ballistic/slide path (deterministic, no Jolt needed in the shared sim). Clients run the Jolt ragdoll locally and pull the ragdoll pelvis toward the replicated capsule with a soft, capped spring (the existing pelvis PD in `drive()` is the mechanism), so bodies end up where the server says they are without visibly rubber-banding.
  - **Get-up**: server sends the get-up event and facing yaw; each client chooses face-up/face-down from its own local ragdoll pose (cosmetic divergence is acceptable) and blends to the server's position.
  - **Death**: event plus impulse only; the corpse position is not gameplay-relevant.
  - Keep ragdolls out of `captureState`/`validateState`; they must not affect the deterministic shared simulation.

### Gaps
- No primary AAA source (GDC talk or engine doc) on ragdoll replication was found; evidence is forum practice and one indie devlog.
- No data on bandwidth or correction-spring tuning.

---

## 9. Practical recipe for a small team with the existing 14-body Jolt ragdoll (SwingTwist joints, position motors)

### Takeaway
Build four tiers that share one ragdoll and one strength dial: (1) flinch = rendered-pose blend of a motor-tracked ragdoll for 0.2-0.5 s; (2) stagger = capsule impulse plus stronger flinch; (3) knockdown = full ragdoll with a scripted behaviour timeline (tuck, brace, relax); (4) get-up = settle test, orientation pick, inertialized blend into a clip. Ship tiers 1 and 4 first; they give most of the perceived quality.

### Cited Findings
- The building blocks exist in Jolt: motor pose tracking with a velocity-aware overload, kinematic pose driving, instantaneous `SetPose`, per-motor spring frequency/damping and torque limits, per-constraint motor state. — [Jolt Ragdoll.h](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Physics/Ragdoll/Ragdoll.h), [Jolt MotorSettings.h](https://raw.githubusercontent.com/jrouwe/JoltPhysics/master/Jolt/Physics/Constraints/MotorSettings.h)
- The reference envelope for a hit reaction is "blend physics up to 1 then back to 0", starting simulation at the hit bone and below. — [Epic: Physics-Driven Animation](https://dev.epicgames.com/documentation/unreal-engine/physics-driven-animation-in-unreal-engine?lang=en-US)
- A running official web example of a motor-driven ragdoll following an animation exists to copy call order from. — [JoltPhysics.js demos: rig/powered_rig](https://jrouwe.github.io/JoltPhysics.js)
- Behaviour vocabulary to imitate (brace, catch-fall, foetal, roll-up, relax, strength 0..1, anti-cartwheel damping, wound-specific shot reactions). — [SHVDN GTA.NaturalMotion](https://docs.ragecoop.com/SHVDN/GTA.NaturalMotion.html)
- Transition smoothing by decaying an offset with a half-life spring. — [The Orange Duck](https://theorangeduck.com/page/spring-roll-call)

### Inferences
All numbers below are starting values to tune, not sourced measurements.

**Tier 1: flinch (bullets, light punches), character keeps control**
- On hit: `start({active:true})` with inherited bone velocities (already implemented via `remember()`), then apply the impulse to the *hit body only*, at the hit point. Impulse about 15-40 N s for bullets, 60-120 N s for punches, relative to the 70-80 kg total mass here.
- Each frame: `drive(k)` toward the animated pose using the two-pose (velocity-aware) overload; `k` about 0.6-0.8 so limbs give but the core holds. Keep the pelvis PD strong so the body does not drift from the capsule.
- Render: per-bone `slerp(anim, physics, w)`, with `w = envelope(t) * falloff(bone)`; envelope attack 0.05 s, release 0.25-0.4 s; falloff 1.0 at the hit bone, about 0.6 one joint away, 0.3 two away, 0 at legs/pelvis while standing.
- When the envelope reaches 0: `end()` (remove from the physics system). A second hit during the envelope calls `push()` and restarts the envelope from its current value.

**Tier 2: stagger (heavy hits, near-miss explosions)**
- Add a velocity to the *capsule* (authoritative, deterministic) of 1-3 m/s away from the source, decaying over 0.3-0.5 s; play an additive stumble or simply let locomotion animate the displacement.
- Same as tier 1 but full-upper-body weights and release of 0.5-0.8 s, `k` about 0.4-0.5.
- Escalate to tier 3 if the hit exceeds a threshold, the character is airborne, or the capsule would be pushed off an edge.

**Tier 3: knockdown (explosions, falls, finisher hits)**
- Enter full ragdoll with inherited velocities plus per-body blast impulse: direction from blast centre, magnitude falling with distance, plus an upward component (roughly 30-40% of the horizontal) so the body lifts rather than scrapes.
- Timeline of motor targets (the cheap Euphoria): airborne = tuck/foetal target at `k` 0.25-0.35; when the chest heads for the ground within about 0.5 m = arms-forward brace target, arms at `k` 0.6 for 0.2 s; after first heavy contact = ramp `k` to 0.05-0.1 over 0.3 s (limp but not noodle); on the ground and alive = low-strength writhe or a "pushing up" target. Dead = motors off (`limp()`), or a low-strength death pose as in Jolt's "driven to pose" sample.
- Clamp angular velocity or add damping above about 10-12 rad/s to stop cartwheels.
- Local player camera: per section 4 (filtered proxy or pull-back third person; reduce-motion option).

**Tier 4: get-up**
- Per section 3: settle test with timeout, face-up/down by chest forward vs world up, root yaw from the body axis, start the clip, inertialize with a half-life of 0.15-0.25 s, keep motors tracking the clip with `k` ramping 0.3 to 1.0 over the first 0.3 s, then finish with kinematic drive or remove.

**Engineering order and checks**
1. Swap in the velocity-aware motor drive and verify tracking lag on a running character.
2. Add single-body impulses at hit points; add `CalculateConstraintPriorities()`.
3. Implement the per-bone rendered blend and envelope (tier 1); test at 30 and 60 fps and on a phone.
4. Get-up with two clips and inertialization.
5. Knockdown timeline and camera.
6. Networking events (section 8).
- Keep everything behind the existing `?natural=0`-style switch and out of the shared deterministic simulation; none of this may introduce `Math.random` or wall-clock time into `player-motion.js`, `player-movement.js`, `parkour.js` or `movement-state.js` (project rule in `AGENTS.md`). Random variation in reactions should be seeded from the hit event.

### Gaps
- None of the tuning numbers are validated on this rig; they need a playtest pass (the project's `tools/motion/` filming rig is the natural place).
- The vendored JoltPhysics.js 1.1.1 appears (by grep) to expose the two-pose `DriveToPoseUsingMotors` overload and `PositionAndVelocity`; behaviour not tested. The ragdoll's part masses sum to 73.8 kg, which the impulse figures above assume.
- Get-up clips (face-up, face-down) may not exist in the project's animation set; not checked.
