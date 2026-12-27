# First-person body presence: full-body-awareness cameras, first-person parkour animation and camera craft (notes as of 2026-12-04)

Reading guide for the report writer:
- "Fetched" means I opened the page and the claim comes from its text. "Search snippet" means the claim comes only from a search-result summary of that page and was not opened; treat those as weaker.
- Several games in the brief (Halo Infinite, Call of Duty MW 2019+, Battlefield 6, The Finals, Bodycam, Half Sword, Kingdom Come Deliverance, Star Citizen, SCUM, Arma, Avowed, Neon White, Rollerdrome, Echo Point Nova) returned no primary developer source in this pass. They are listed under Gaps, with what I recall from general knowledge clearly marked as unverified. Nothing in "Cited Findings" comes from memory.
- Two GDC talks that are the best primary sources for this topic are video-only and could not be transcribed here: Bartosz Kulon (Techland), "Parkour: How to Improve Freedom of Movement in First-Person Games in 20 Simple Steps" (GDC 2018) and Matt Boehm (Blizzard), "Animation Bootcamp: The First Person Animation of Overwatch" (GDC 2017). Both are free on GDC's YouTube channel and are worth watching by a person before implementation.

## Mirror's Edge (2008) and Catalyst: how DICE built first-person body awareness

### Takeaway
DICE tried and rejected "mocap with the camera parented to the head" and "camera aim-constrained at a far point"; the shipped approach was a separate first-person rig and mesh with hand-animated camera motion that depicts how the eyes compensate for the body, not the head's real movement. Comfort came from predictable camera behaviour, a wide field of view and a steady centre dot driven by a distant focal point.

### Cited Findings
- DICE tested three camera approaches in order: (1) mocap with the camera parented to the head, which looked poor because the camera shook with the head; (2) an aim constraint on the camera pointed at a spot about 15 metres ahead, which was steadier but looked dull and unlike a real run; (3) hand-animating "the perception of movement", meaning how the eyes compensate for body motion, tuned by eye on screen. The third shipped. Speakers: Tobias Dahl (lead animator) and Jonas Åberg (lead programmer). Fetched. — [DICE, "Creating First Person Movement for Mirror's Edge" slides](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- First person and third person were separate assets: one Maya scene held the first-person mesh and the third-person Faith mesh together, and the third-person rig was used for the shadow. Fetched. — [DICE slides](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- The first-person rig supported weapon space, world space and body space for the arms, with an FK/IK blend and an IK-driven head. Fetched. — [DICE slides](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- First-person hands were a quality focus: no volume loss, visible muscle and tendon movement, normal-map blending by joint rotation and then blendshapes; three hand-mesh versions were compared. Fetched. — [DICE slides](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- Process: feature teams of 5 to 6 (typically one designer, one animator, one engineer per move), two-week sprints with 2 to 3 moves each, most moves iterated 5 to 6 times, about a year for the move set, all tested in a fast-loading "Whiteroom" level. Fetched. — [DICE slides](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- Early on "the camera moved far too much"; the lessons listed are that moves must visually connect and feel fluid. A "guided camera" is mentioned for aiming and wall runs. Fetched. — [DICE slides](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- Producer Tom Farrer (interview at Games Convention Asia, about a month before the November 2008 release; page itself undated): because Faith has a spine, neck and shoulders, the team "had to build quite a different first-person rig", and worked on how her shoulders affect her head. Fetched. — [IndianVideoGamer interview with Tom Farrer](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp)
- Farrer: an early camera plane made him feel sick within about 15 seconds and was replaced. Fetched. — [IndianVideoGamer](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp)
- Farrer on the roll: it was animated so Faith snaps her head to a focal point, like a ballet pirouette (spotting), to reduce nausea. Fetched. — [IndianVideoGamer](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp)
- Farrer on the reticle: it is only partly attached to the camera and is controlled by a distant focal point, so it moves a little but gives the eyes a steady centre to rest on; he says this reduces the strain of reading a 2D screen as 3D. It is the only HUD element; a ring is added around the dot when holding a weapon; some staff played with it off. Fetched. — [IndianVideoGamer](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp)
- Farrer calls the problem "simulation sickness" and names camera control as the biggest factor: when the player expects a camera movement it should happen, and the team identified camera behaviours that reliably cause nausea. Fetched. — [IndianVideoGamer](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp)
- Farrer on field of view: narrow fields of view (he cites about 40 degrees in another game) make players feel lost and sick; Mirror's Edge opens the field of view as wide as possible before the image starts to bend. Fetched. — [IndianVideoGamer](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp)

### Inferences
- The DICE result is the single clearest primary statement that a raw head-bone camera fails for athletic movement. The camera track should be authored (or procedurally generated) as what stabilised eyes would see: mostly translation, with small, deliberate rotations.
- The "spotting" roll is the general answer to full rotations: do not rotate the view smoothly through 360 degrees; hold on a fixed point, then whip quickly to the next fixed point.
- A centre dot that is world-stabilised (aimed at a far focal point rather than glued to the screen) is cheap in a browser game: project a point about 15 m along the smoothed aim direction and draw the dot there.
- For a Three.js game with a full rig and floating arms, Mirror's Edge supports keeping two representations: a dedicated first-person view and the full rig used only for shadow (and for other players).

### Gaps
- Catalyst: the EA article "The World from Faith's Perspective" returned 404; no Catalyst-specific technical source was read.
- Owen O'Brien interviews (Game Developer, "Living on the Edge" and "The Philosophy of Faith") were found but not opened: [Living on the Edge](https://www.gamedeveloper.com/design/living-on-the-edge-dice-s-owen-o-brien-speaks).
- The MTV piece on sickness concerns no longer resolves to the article.
- No numbers found for Mirror's Edge field of view, camera roll limits or roll duration.

## Dying Light 1/2 (Techland): first-person parkour animation and camera

### Takeaway
Techland also found that a camera on an actor's head does not work, went through a dozen or more camera-wobble iterations with custom interpolation, and made the decisive feel fix by not locking or re-centring the camera during parkour animations. Arms (and sometimes feet) are all the player sees, so limb animation carries the sense of body.

### Cited Findings
- Maciej Binkowski (2014): the team thought they could put a camera on an actor's head and replay what it saw, "but that doesn't work". Search snippet. — [TheSixthAxis interview, 4 Dec 2014](https://www.thesixthaxis.com/2014/12/04/techlands-maciej-binkowski-on-dying-lights-zombies-survival-parkour/)
- The team went through at least a dozen iterations of camera wobble and wrote interpolation algorithms to keep the camera moving naturally. Search snippet. — [PlayStation Blog, 4 Dec 2014](https://blog.playstation.com/archive/2014/12/04/challenges-implementing-natural-movement-dying-light)
- Early playtests: each movement animation locked the player until it finished, so players felt like passengers. Animations were shortened, but the decisive fix was releasing the camera during animations so it no longer re-centres and locks. Fetched; authors Binkowski, Kulon, Milewski; 2 June 2016. — [Game Developer, Game Design Deep Dive: Natural Movement](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system)
- Motion sickness was handled by adjusting motion blur, camera movement, reticle positioning, field of view and screen filters. Fetched. — [Game Developer deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system)
- Kulon: motion sickness was one of the main challenges; mitigation combined HUD position and size, motion blur, and the speed and type of parkour animations. Fetched; 18 May 2016. — [MCV/DEVELOP, "The Vaulting Dead"](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/)
- Binkowski: only two arms and sometimes feet are visible, so limb animation carries the sense of presence; without it the character "could feel like a floating camera". The team considered switching to third person and decided against it. Fetched. — [MCV/DEVELOP](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/)
- Kulon: players look ahead or up at their target, so they cannot see the ledge at the last moment and pressed jump too early; the team added a slight deliberate delay to the button response, tuned in very small steps. Fetched. — [MCV/DEVELOP](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/)
- Reference: GoPros on parkour athletes, professional traceurs, and David Belle as consultant, steering toward practical movement over tricks. Fetched. — [MCV/DEVELOP](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/)
- Ledge detection: 50,000+ hand-placed hooks on a quarter of the map were replaced by a real-time scan of geometry around the player that picks climb / vault / slide by geometry, speed and position ("anything that looked climbable will be climbable"). Because surfaces were no longer controlled, many animations clipped and had to be redone. About a year and a half of work. Fetched. — [Game Developer deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system)
- Dying Light 2 (Kulon, 8 Feb 2022): the scan still runs in real time with no offline calculation, the algorithms are more precise, and thousands of parkour "helpers" in the city were checked one by one. Fetched. — [Game Developer, Dying Light 2 parkour](https://www.gamedeveloper.com/programming/climbing-to-new-heights-with-dying-light-2-s-improved-parkour-system)
- Kulon's GDC 2018 talk exists as a free recording. Not transcribed. — [GDC Vault](https://www.gdcvault.com/play/1025208/Parkour-How-to-Improve-Freedom), [YouTube](https://www.youtube.com/watch?v=uikbLyi-cug)

### Inferences
- "Never take look control away during a move" is the common rule between Techland and Respawn (below). Authored camera motion should be additive on top of player look, not a replacement for it.
- Input timing forgiveness (buffering an early jump press, or delaying its effect) is part of first-person feel because the player cannot see their feet or the ledge.
- Animation length is a comfort and agency lever: shorter moves, cancellable early.

### Gaps
- No source read on how Dying Light places hands on ledges (IK or authored), how the roll and dropkick cameras are built, or how much real head rotation is passed through. The GDC 2018 talk likely covers some of this; it needs a person to watch it.
- No animation counts for Dying Light 2 in the sources read.
- Dying Light: The Beast (2025) not researched.

## Titanfall 2 / Apex Legends (Respawn): wall-run tilt, slide, landing, viewmodel

### Takeaway
Respawn uses camera roll as a signal (tilt away from the wall, starting before contact), keeps view bob small because bob with a fixed centre crosshair reads as constant looking left and right, and uses the gun's pose (canted about 45 degrees in a slide) to tell the player what their body is doing.

### Cited Findings
- The view tilts away from the wall to show the player is wall-running. Todd Alderman suggested starting the tilt as the player jumps toward a wall, before the run begins, so players anticipate it; the team said this made the system feel much better. Fetched; article by Alex Wiltshire, 9 March 2017. — [Game Developer, "Getting Titanfall's controls just right"](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- John Haggerty: "Any time we move the view without your input that can cause motion sickness." Fetched. — [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- View bob was added for physicality but kept restrained; Respawn found that bob with a fixed centre crosshair felt like constantly looking left and right and could cause nausea. Fetched. — [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Landing: the view springs down and back after a long fall, with depth scaled by fall height. Rayme Vinson's experiment of bobbing the view when firing made actions feel more real without changing movement code. Fetched. — [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Slide: a baseball slide looked odd in first person, so the pose is a John Woo style knee slide, and in first person the gun cants down about 45 degrees to signal the pose. Mark Grigsby: "It's the movie in their head." Fetched. — [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Wall-run arms: pilots hold the gun in one hand and touch the wall with the other. Fetched. — [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Wall-run mechanics: it began as walking on walls by pulling toward them instead of down; gravity was added back gradually over time; wall-running and wall jumps give speed; players did not trust the wall and had to be taught by level design. Fetched. — [Game Developer](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)

### Inferences
- Unrequested camera motion should be (a) small, (b) a direct consequence of a player action, and (c) informative. Wall-run roll passes all three; idle bob fails (c).
- Bob is better put on the weapon than on the camera, since the crosshair stays fixed either way.
- Hand contact (palm on the wall) plus a pose change of the viewmodel is enough to imply a whole body without drawing it.

### Gaps
- No primary Respawn source read on "viewmodel separate from world model", viewmodel field of view, mantle animation or Apex. From general knowledge, unverified: Titanfall and Apex run on a modified Source engine, which draws a separate first-person arms-and-weapon model with its own field of view and does not draw the player's world model to the player (Titanfall 2 shows legs in some moves). The Source SDK forum thread ["Are viewmodels real?"](https://steamcommunity.com/app/211/discussions/0/1606022547923953277/) was surfaced by search but not opened.
- No degrees found for wall-run tilt. From memory, unverified: roughly 10 to 15 degrees.

## Which games use a true full-body first-person rig and which use viewmodel arms (and the trade-offs)

### Takeaway
Primary confirmations found: Mirror's Edge uses a separate first-person mesh with the third-person rig for shadow; Cyberpunk 2077 hand-keys first-person animation and re-creates it on a simple body for shadows; Indiana Jones and the Great Circle authors every animation as full body; Overwatch cheats first-person poses freely because they are never seen from outside. For most other named games no developer statement was found.

### Cited Findings
- Cyberpunk 2077 (Daniele Duri, principal gameplay animator; summary article 8 Nov 2020): all first-person animations were made frame by frame; mocap did not carry over to first person, so the team used head- or torso-mounted GoPro video as reference; small head movements when V stands up or stops were added by hand; an animator re-created all the first-person animations on a basic 3D model so shadows fall correctly, because the head is the camera. Fetched (secondary summary of an interview). — [Pure Cyberpunk, interview with Daniele Duri](https://cyberpunk.puredmg.com/interview-with-cyberpunk-2077-principal-gameplay-animator-daniele-duri/)
- Cyberpunk 2077: Paweł Sasko describes "body presence" (for example, when V sits, the arm moves first and the body follows). Search snippet. — [PC Gamer, "Story comes first in the making of Cyberpunk 2077"](https://www.pcgamer.com/story-comes-first-in-the-making-of-cyberpunk-2077/)
- Cyberpunk 2077, community inference: mod descriptions state V's head is not drawn in the player's view but appears in shadows and ray-traced reflections. Search snippet; not a developer source. — [Nexus Mods, True First Person Camera 2.0](https://www.nexusmods.com/cyberpunk2077/mods/30558)
- Indiana Jones and the Great Circle (John Jennings, production director): immersion depends on full-body awareness, and all animations are full-body animations even when seen in first person, which stops the team cheating and makes movement feel more natural. The game cuts to third person for some traversal. Search snippets. — [Xbox Wire interview, 29 Nov 2024](https://news.xbox.com/en-us/2024/11/29/indiana-jones-and-the-great-circle-inside-indy-mind-interview/), [Dexerto](https://dexerto.com/gaming/great-circle-devs-created-perfect-indiana-jones-game-3004760)
- Overwatch (Matt Boehm, GDC 2017): first-person and third-person animation are separate; seen from outside, the first-person poses are impossible (Reinhardt's hand passes through the other; Winston's walking arm never reaches the ground). Rules: do not clutter the screen; nothing may block the reticle, including during reloads (Soldier: 76's reload hand was swapped and Widowmaker's rifle moved for this); exaggerate with stretch (Genji's blade, McCree's arm before firing). Fetched (press summary of the talk). — [Inven Global, GDC 2017](https://www.invenglobal.com/articles/1187/how-overwatchs-first-person-animation-breathed-life-into-heroes); talk listing: [GDC Vault](https://www.gdcvault.com/play/1024319/)
- Escape from Tarkov, community inference from datamined files: only the upper body is animated in the first-person animation files. Search snippet. — [Knockout forum thread](https://knockout.chat/thread/2693/10)
- A developer forum thread says gun handling under a "true first person" camera tends to look stiff, and points to a Tarkov developer diary on the issue. Search snippet. — [Unreal forums, true first person gun handling](https://forums.unrealengine.com/t/how-should-problems-with-true-first-person-gun-handling-animation-weighting-inertia-be-fixed/111525)
- Ready or Not: a community Blender rig for its first-person animations has full IK, head stabilisation and procedural twist bones. Search snippet; describes a modding tool, not the game's runtime. — [Nexus Mods, RoN First Person Animation Rig](https://www.nexusmods.com/readyornot/mods/708)
- Trade-offs as documented by a commercial FPS framework (NeoFPS), which supports three body types. Full body: most realistic, only option with an accurate shadow, but weapons rotate away from the body when looking up or down unless aligned to the upper chest, and sit low on screen. Torso and legs with separate weapon arms: weapon stays framed on the camera and you can see your feet, but the shadow is wrong because arms disconnect when looking far up or down. Arms only: easiest, no feet. Fetched. — [NeoFPS manual, First Person Body](https://docs.neofps.com/manual/fpcharacters-firstpersonbody.html)
- Different weapon field of view makes shadows wrong (floating hands and gun cast onto the world); one shipped fix is a separate set of invisible shadow casters. Fetched. — [90s.graphics, Peripeteia first person renderer, 13 Mar 2021](https://90s.graphics/2021/03/13/first-person-renderer/)

### Inferences
- The split that matters is not "true first person or not" but three separate choices: where the camera position comes from, where its rotation comes from, and which mesh the player sees. Studios with the most praised feel (DICE, CDPR, Blizzard, Respawn) author first-person animation specifically for the eye view and use a second representation for shadows and other players.
- For a game that already has a full rig and floating arms, the cheapest high-value hybrid is: floating arms and weapon as now; full rig drawn to the local player with head and arms hidden (legs and torso visible when looking down); the full rig, unhidden, as shadow caster.
- "Full-body authored" (MachineGames) is a discipline that prevents impossible moves; "cheat for the lens" (Blizzard) gives better composition. A small team with existing third-person parkour animation is closer to the MachineGames position by default and should add Blizzard-style overrides only for the arms.

### Gaps
- No primary source found in this pass for Kingdom Come Deliverance, Arma, Star Citizen, SCUM, Avowed, Halo Infinite, Call of Duty MW (2019+) tac sprint and mantle, Battlefield 6, The Finals, Bodycam, Half Sword, Doom Eternal, Ghostrunner or Neon White on which rig type they use.
- From general knowledge, unverified, for the writer to flag as such if used: Arma, Star Citizen, SCUM, Kingdom Come Deliverance, Tarkov and Ready or Not are commonly described as single-skeleton "true first person" games with the camera at the head; Star Citizen has publicly discussed head and eye stabilisation for its unified rig; Call of Duty, Halo, Doom, Apex, The Finals and Battlefield use separate first-person arms; Bodycam places the weapon independently of the view centre to imitate a chest camera. None of this was confirmed here.

## Standard techniques: camera attachment, stabilisation, viewmodel rendering, FOV, comfort

### Takeaway
The repeatable recipe is: camera position from the head (or a stabilised proxy of it) with damping, camera rotation from input only, head mesh hidden from the view but kept as a shadow caster, weapon and arms drawn with their own field of view and a near depth range, and every unrequested camera motion kept small, short and tied to a player action.

### Cited Findings
- Head-proxy constraint with position strength 1 and rotation strength 0 "so head rotation doesn't move the view and cause motion sickness", damping about 0.25 to remove jitter, and all other head-bob components removed. Fetched. — [NeoFPS manual](https://docs.neofps.com/manual/fpcharacters-firstpersonbody.html)
- Body steering: a separate yaw transform for the upper body, with the lower body turning toward the look direction over time (steering rate example 0.25). Fetched. — [NeoFPS manual](https://docs.neofps.com/manual/fpcharacters-firstpersonbody.html)
- Head as a separate mesh set to "shadows only", receive shadows off. Fetched. — [NeoFPS manual](https://docs.neofps.com/manual/fpcharacters-firstpersonbody.html)
- In a full-body setup the weapon should be aligned to an anchor under the upper chest bone, with rotation from the aim controller, and aim-down-sights needs a camera-constraint aimer to line the optic up with the eye. Fetched. — [NeoFPS manual](https://docs.neofps.com/manual/fpcharacters-firstpersonbody.html)
- A stabilised "point of view" virtual bone: write a steadier target to a separate bone and drive the camera from that while the real head keeps animating (translation only is stabilised in this plug-in). Search snippet; commercial listing. — [Fab, Vision Stabilizer](https://www.fab.com/listings/6f65266d-cf09-49f7-87e8-f511b7e2c5fa)
- Community practice: parenting the camera to the head gave too much bob; using head position plus a forward offset with a dead zone (small head moves ignored, large ones such as leaning passed through) worked better. Search snippet; forum. — [gamedev.net, ways to set up a true first person viewpoint](https://gamedev.net/forums/topic/669278-ways-to-setup-true-first-person-viewpoint/)
- Community practice: to truly remove bob the camera must be unparented from the head bone; an IK target bone can be used for camera location. Search snippet; forum. — [Unreal forums, removing head bob from a true first person character](https://forums.unrealengine.com/t/thoughts-on-how-to-remove-head-bob-from-a-true-first-person-character/126673)
- FocalRig (Control Rig plug-in by Maks Maisak) converted Epic's Game Animation Sample third-person character to first person while keeping motion matching, foot placement, vaulting and sliding; the camera "can follow the animation through a vault or a takedown" and then return control; features listed include head bob, idle sway, landing dip and world collision. Fetched; 19 Aug 2026. — [80 Level](https://80.lv/articles/true-first-person-mode-in-unreal-engine-s-game-animation-sample-project)
- Weapon with its own field of view keeps its size and position on screen constant whatever the player's world field of view. Problems of the plain second-camera method in one shipped game: no real-time shadows on the weapon, clipping into desks and walls, guns vanishing at field of view 60 and distorting at 100. Fetched. — [90s.graphics](https://90s.graphics/2021/03/13/first-person-renderer/)
- Things that leave the weapon (ejected casings) start at the weapon's field of view (default 60 there) and blend to the world field of view as they fly. Fetched. — [90s.graphics](https://90s.graphics/2021/03/13/first-person-renderer/)
- Depth-range variant: draw the weapon with its own projection and a 1 cm near plane, squeezed into the nearest slice of the world depth buffer (one issue suggests 0.0 to 0.1), so it never enters walls yet still self-occludes and shares lighting and post-processing; simply ignoring depth breaks the weapon's own depth sorting. Search snippets; engine pull request and issue. — [CyberdyneEngine PR 140](https://github.com/CyberdyneCorp/CyberdyneEngine/pull/140), [mirai issue 121](https://github.com/mirai-engine/mirai/issues/121)
- Three.js: the usual pattern is render the world, clear only depth (`autoClear = false`, `clearDepth()`), then render the weapon scene with its own camera; layers alone do not combine two cameras. Disabling depth test on the gun is an alternative but breaks occlusion by things like smoke. Search snippets; forum. — [three.js forum, rendering a gun on another layer](https://discourse.threejs.org/t/rendering-a-gun-on-another-layer/80805), [three.js forum, multiple scenes](https://discourse.threejs.org/t/multiple-scenes-front-scene-clips-back-scene/29688)
- Doom Eternal, player report: world field of view can be raised but the weapon model does not scale with it; one player blamed that mismatch for discomfort. The game also has a centred-weapon option. Search snippet; forum, not developer. — [ResetEra, first person and motion sickness](https://www.resetera.com/threads/first-person-and-motion-sickness.295178/page-2)
- Comfort rules stated by developers: unrequested view movement can cause sickness (Respawn); expected camera movements must happen and field of view should be wide (DICE); a steady centre point helps (DICE); motion blur, HUD size and position, animation speed and type, reticle position, field of view and screen filters are all levers (Techland). Fetched. — [Game Developer on Titanfall](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right), [IndianVideoGamer on Mirror's Edge](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp), [MCV/DEVELOP on Dying Light](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/)

### Inferences
Implementation sketch for Three.js with a full rig plus floating arms (my synthesis from the findings above; numbers are starting points, not sourced):
- Camera position = smoothed head-anchor position. Take the head bone's world position (or a "camera bone" if the animations carry one), apply a critically damped spring, and consider a dead zone of a few centimetres so idle and run cycles do not shake the view while crouch, lean, vault and mantle do move it.
- Camera rotation = player yaw and pitch, plus a small additive layer. The additive layer is the sum of: authored per-move curves (pitch and roll over normalised move time), wall-run roll, strafe roll, landing dip, recoil. Clamp the total and scale it all by one "camera motion" setting that can go to zero.
- Never pass head-bone rotation through directly. If authored rotation is wanted, pass a small fraction of the delta from the head's rest pose, low-pass filtered.
- Hide the head (and the rig's arms if floating arms are drawn) from the main camera with a layer mask or by scaling the head bone to zero for the local view; keep an unhidden copy or shadow-only material in the shadow pass so the shadow has a head and arms.
- Viewmodel: second `PerspectiveCamera` with fixed field of view (about 55 to 65) and near plane about 1 cm; render after the world with depth cleared, or remap its depth into a near slice if it must share post-processing. Viewmodel should not cast shadows; the full rig casts them.
- World field of view: add a few degrees with speed, eased, with a comfort toggle; viewmodel field of view stays fixed.
- Comfort menu: camera motion scale, bob off, roll off, field of view slider, motion blur off, centre dot always on, speed field-of-view change off.

### Gaps
- No primary source found on authored "camera bone" tracks (camera animation exported with the clip), though it is standard practice in Source, id Tech and Call of Duty engines from general knowledge; unverified here.
- No sourced numbers for speed-based field-of-view change, strafe roll or landing-dip size.
- No formal comfort guideline document (for example platform accessibility guidelines) was read.

## First-person parkour animation craft: hands, head leading, vault / mantle / roll / slide / wall-run / flips

### Takeaway
The sourced rules are few but consistent: author the eye's view rather than the head's; let the player keep look control during moves; spot a fixed point during rolls; start wall-run tilt before contact; show the body through the hands and weapon pose. No primary source was found on first-person flips.

### Cited Findings
- Roll: head snaps to a focal point like a pirouette, to reduce nausea (Mirror's Edge). Fetched. — [IndianVideoGamer](https://www.indianvideogamer.com/features/the-most-comprehensive-mirrors-edge-interview/333/amp)
- Animate how the eyes compensate, not the body's real head motion; a 15 m aim-constrained camera is steadier but dull (Mirror's Edge). Fetched. — [DICE slides](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- Do not re-centre or lock the camera during parkour moves; shorten moves (Dying Light). Fetched. — [Game Developer deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system)
- Wall-run: roll away from the wall, beginning during the approach jump; one hand on the wall (Titanfall). Fetched. — [Game Developer on Titanfall](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Slide: choose the pose for how it reads from the eyes; cant the weapon about 45 degrees (Titanfall). Fetched. — [Game Developer on Titanfall](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Landing: view spring scaled by fall height (Titanfall). Fetched. — [Game Developer on Titanfall](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Mocap does not transfer to first person; head-mounted GoPro footage is used as reference and animation is keyed by hand (Cyberpunk 2077; Dying Light also used GoPros on athletes). Fetched. — [Pure Cyberpunk](https://cyberpunk.puredmg.com/interview-with-cyberpunk-2077-principal-gameplay-animator-daniele-duri/), [MCV/DEVELOP](https://www.mcvuk.com/development-news/the-vaulting-dead-implementing-first-person-parkour-in-dying-light/)
- Open geometry (anything climbable) means authored hand positions clip; Techland redid many animations for this reason. Fetched. — [Game Developer deep dive](https://www.gamedeveloper.com/design/game-design-deep-dive-i-dying-light-i-s-natural-movement-system)
- Ghostrunner, player-side description only: wall-running tilts the camera and dashes move the viewpoint forward abruptly; players report sickness. Search snippet; aggregator and forum, not developer. — [Dizzout on Ghostrunner](https://dizzout.com/motion-sickness/gaming/ghostrunner)

### Inferences
Suggested curves for a small team (synthesis and my own judgement, not sourced numbers):
- Vault: camera rises along the head anchor; pitch dips slightly toward the obstacle top at hand plant, then eases back; a few degrees of roll toward the planted hand. Hands placed by IK on the obstacle's top edge, taken from the same collision data movement uses.
- Mantle: two beats. Hands land on the ledge (IK to the traced ledge line), slight pitch down as the body pulls up, small forward dip at the top, then level. Player look stays live throughout.
- Roll: do not rotate pitch through 360 degrees. Dip pitch quickly toward the ground, hold on a ground point for the middle of the roll while the position anchor drops and travels, then whip back up to the horizon; arms sweep across the frame to sell the rotation.
- Slide: drop the position anchor, slight backward pitch and a little roll, weapon canted.
- Wall-run: roll away from the wall, eased in from the moment the wall is predicted, eased out on exit; wall-side hand to the surface by IK.
- Flips: with no primary source, the cautious rule is to follow the roll rule (short, fast whip between two held gaze targets, with a comfort option to replace the rotation with a pitch dip and arm animation only). This project already has a flip (`foot.flipJump` in COWNinja), so it should be gated behind the camera-motion setting.
- Head leading: turn the full rig's head and upper spine toward the look direction first and let the hips follow (the steering-rate idea from NeoFPS), which also makes the visible torso and shadow look right.

### Gaps
- No primary sources on first-person flips or rolls in Dying Light 2, Ghostrunner, Rollerdrome (which is third person as far as I recall, unverified), Echo Point Nova or Titanfall executions.
- No primary source on hand IK to ledges in any of the named games.
- Kulon's 20 steps were not obtained in text form.

## Weapon feel layers in first person

### Takeaway
The well-documented pattern is a stack of additive layers on a base pose, each driven by a spring toward a target computed from player state: movement sway, look sway, fall or jump offset, recoil, plus IK to keep hands on the weapon.

### Cited Findings
- Overwatch-inspired framework (independent write-up citing Matt Boehm's GDC talk): base pose from a small locomotion blend, plus three additive sets: movement sway (from local velocity normalised to max speed), aim sway (from yaw and pitch speed in degrees per second), and falling offset (one spring driven by vertical velocity normalised to jump velocity, replacing a jump state machine). Additive poses are single frames around a neutral "aim forward" pose. Fetched. — [sreitich, first-person procedural animation](https://sreitich.github.io/fpp-animation)
- Each layer has a current value, a target value and a spring state; spring parameters are interpolation speed (signed, so negative makes the weapon lead instead of lag), stiffness, critical damping factor and mass. Defaults in that write-up: stiffness 25 (scaled by 35), damping factor 0.5, mass 10; max aim speed for normalising 720 degrees per second yaw and 360 pitch; spring step clamped to a 10 fps minimum; aim speed zeroed on the first frame to avoid a spike. Springs are preferred to linear interpolation because targets change sharply. Fetched. — [sreitich](https://sreitich.github.io/fpp-animation)
- CryEngine's documented procedural weapon animation: a spring keeps the weapon near its neutral point and a damper filters quick movements; weapon sway turns player movement and camera rotation into weapon movement. Search snippet. — [CryEngine docs, Procedural Weapon Animations](https://cryengine.com/docs/static/engines/cryengine-3/categories/1114113/pages/1605638)
- Recoil as a spring applied to the weapon-and-arms transform. Search snippet; forum reading of CryEngine code. — [Unity forum, weapon recoil as spring](https://forum.unity.com/threads/weapon-recoil-as-spring.543542/)
- Camera kick on firing adds physicality cheaply (Titanfall). Fetched. — [Game Developer on Titanfall](https://www.gamedeveloper.com/design/designer-interview-getting-i-titanfall-i-s-controls-just-right)
- Keep the area round the reticle clear in every weapon animation, reloads included (Overwatch). Fetched. — [Inven Global](https://www.invenglobal.com/articles/1187/how-overwatchs-first-person-animation-breathed-life-into-heroes)
- Full-body rigs: weapon anchored to the upper chest, hands matched to the weapon with per-weapon hand offsets and IK; aim-down-sights done by constraining the camera to the optic. Fetched. — [NeoFPS manual](https://docs.neofps.com/manual/fpcharacters-firstpersonbody.html)
- Tooling that documents the same layer model: Kinemation's FPS add-on has a spring sway modifier with damping and procedural recoil. Search snippet. — [Kinemation docs, Sway Modifier](https://kinemation.gitbook.io/character-animation-system-docs/fps-addon/modifiers/sway-modifier)

### Inferences
- A browser implementation needs one small spring function and four to six scalar or vector channels on the viewmodel root: look-lag (yaw, pitch), move sway (x, z), vertical velocity offset, bob (procedural, phase tied to footfalls from the full rig), recoil (position and rotation impulse), and wall retract.
- Weapon retract near walls: with a separately rendered viewmodel the weapon cannot clip, so retract is a feel choice, not a necessity. A short ray from the eye along aim, pulling the weapon back and up as distance shrinks, reads as the body noticing the wall.
- Tie bob phase to the full rig's foot contacts so arms, visible legs, shadow and footstep sound agree.

### Gaps
- No primary source read on weapon collision or retract, or on aim-down-sights with a full-body rig in a shipped game.
- Blizzard's own figures and layer list were not obtained; the write-up above is an independent reconstruction.

## Talks, articles and open-source examples on procedural first-person animation

### Takeaway
The strongest references are two free GDC talks (Techland 2018, Blizzard 2017), the DICE slide deck, one detailed independent spring-layer write-up and engine or framework documentation. No mature open-source Three.js first-person body or procedural weapon example was found.

### Cited Findings
- Bartosz Kulon, "Parkour: How to Improve Freedom of Movement in First-Person Games in 20 Simple Steps", GDC 2018, Design track; free recording. — [GDC Vault](https://www.gdcvault.com/play/1025208/Parkour-How-to-Improve-Freedom), [YouTube](https://www.youtube.com/watch?v=uikbLyi-cug)
- Matt Boehm, "Animation Bootcamp: The First Person Animation of Overwatch", GDC 2017. — [GDC Vault](https://www.gdcvault.com/play/1024319/)
- Tobias Dahl and Jonas Åberg, "Creating First Person Movement for Mirror's Edge", 47 slides with notes. — [SlideShare](https://www.slideshare.net/slideshow/creating-first-person-movement-for-mirrors-edge-3151885/3151885)
- Independent spring-layer tutorial with code and parameters. — [sreitich](https://sreitich.github.io/fpp-animation)
- Engine and framework documentation: [CryEngine procedural weapon animations](https://cryengine.com/docs/static/engines/cryengine-3/categories/1114113/pages/1605638), [NeoFPS first person body](https://docs.neofps.com/manual/fpcharacters-firstpersonbody.html), [Kinemation procedural animation setup](https://kinemation.gitbook.io/character-animation-system-docs/fps-addon/quickstart/procedural-animation-setup)
- Open-source engine work describing a stack of procedural layers on a gun bone (recoil, sway, bob, lean) with IK holding both hands on the weapon. Search snippet. — [TartarusEngine PR 379](https://github.com/JCamberos27/TartarusEngine/pull/379)
- Renderer write-ups for the weapon view: [90s.graphics, Peripeteia](https://90s.graphics/2021/03/13/first-person-renderer/), [Imaginary Blend, Weapon FOV](https://imaginaryblend.com/2018/10/16/weapon-fov/) (second one search snippet only).
- Three.js forum threads on rendering a gun in a second pass. — [Rendering a gun on another layer](https://discourse.threejs.org/t/rendering-a-gun-on-another-layer/80805), [Rendering two cameras on top of each other](https://discourse.threejs.org/t/rendering-two-cameras-on-top-of-each-other/66739)
- A 2025 patent application on programming realistic weapon movements in games was surfaced but not read. — [Justia, US 20250099852](https://patents.justia.com/patent/20250099852)

### Inferences
- The absence of a Three.js reference means the project would be adapting Unreal and Unity practice; the maths (springs, additive offsets, second camera pass) ports directly.

### Gaps
- Receiver (Wolfire) and its open-source procedural weapon code, Tarkov's developer diary on procedural weapon animation, and Squad / Insurgency sources were not found or opened in this pass. From general knowledge, unverified: Receiver's source was released by Wolfire and David Rosen's GDC 2014 talk "An Indie Approach to Procedural Animation" is the usual companion reference.
- Digital Foundry, studio tech blogs and GDC material for Halo Infinite, Call of Duty, Battlefield 6 and The Finals were not searched for lack of budget.
