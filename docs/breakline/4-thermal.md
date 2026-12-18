# 4 · Thermal scope and smoke

Aiming a scoped weapon turns the lens into a heat camera: the world goes cold and dark, bodies glow white-hot. Smoke grenades are what it plays against.

Look at: `eden-styles.js` style 9 (the iron palette), `main.js` `showViewModel`, `placeCamera` (zoom), the sniper scope markup in `breakline.html` and CSS, `throwFrag`/`stepNades`.

1. Weapons: HALFLIGHT (5×) and LANCER (2.2×) get `thermal: true` in `rules.js`. No other weapon.
2. Picture: in `thermal.js`, via `ctx.drawWorld`, only while `P.aim` with a thermal weapon and after the zoom has nearly arrived. Draw the world cold (dark blue-black to violet from
   brightness and depth) and living fighters hot (white-yellow core, orange edges; enemies and friends told apart by a small friendly tick, not by heat). Bodies fade to warm over 6 s after death; fresh muzzle flashes, blasts and grenades glow.
   Use real heat from a mask or an override material per kind of object, not guesswork from colour, so it works for any character and map. Never through walls. Cost under 1 ms, nothing at all when not scoped; targets allocated at match start.
3. Lens: a round scope, dark outside, fine reticle with range ticks and a range number, faint sensor grain, a quick shutter on opening. Reduced motion: no flicker. LANCER's is a smaller window with more of the normal view left around it.
4. Fairness: the user of a scope loses side vision, hip spread is unchanged, and an enemy scoped within 60 m and looking within 12° of you shows a lens glint (a sprite, one pool). Bots show and react to glints.
5. Smoke: one smoke grenade per life (key and pad button, HUD count, pickup beside the frags). A cloud of about 4.5 m radius within 0.6 s for 12 s, soft instanced sprites, at most 3 clouds, no overdraw blow-up when standing inside.
   It blocks the eye and bots without thermal (`ctx.sightBlocked`); bots with a thermal weapon aimed see through it. In the thermal picture smoke is only a faint haze. Bullets pass through.
6. Setting: "Thermal scope" on/off in the menu (off = ordinary scope), colour choice iron or white-hot.

Done when: both scopes work on the Proving Hall with any figure, bodies behind walls never show, smoke hides from the eye and not from thermal, bots respect smoke, no hitch on first scope or first smoke, and pictures show: ordinary view, the same view scoped, through smoke with and without thermal, the glint.
