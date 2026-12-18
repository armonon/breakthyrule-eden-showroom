# 6 · Game feel and full rules

Look at: `main.js` (`fire`, `placeCamera`, `pollPad`, round flow, `medal`), `rules.js`, `combat.js` (kick, pattern, `configureAssist`, early clicks), `announcer.js` with `assets/audio/announcer/lines.json` and its `manifest.json`, `touch-controls.js`.

1. Recoil: a short learnable pattern per weapon plus small jitter, recovery to the starting point unless the player corrects, first-shot accuracy, spread shown by the crosshair. Keep kill times as they are (STINGER, LANCER, WARDEN within 10% of today; measure it).
2. Input: clicks up to 0.14 s early are kept, hold/toggle aim, sensitivity while aiming, invert, rebindable keys stored in settings.
3. Controller: full layout on a controls card, response curve and dead zone, aim assist (slow-down and gentle pull by range and weapon; never through walls or smoke (`ctx.sight`), never on mouse), rumble for shots, hits and blasts.
4. Hit feedback: distinct shield, flesh, head and kill cues in sound and marker; hit direction; a tiny hold of the weapon on a kill; nothing that moves the aim.
5. Rounds: sides swap after the 4th round (spawns, pads, colours kept by team, correct for bots and flag), match point call, overtime when time runs out with both teams alive and the flag carried (until dropped), at 4–4 a deciding
   round, a tie at time still follows the standing rule. Scoreboard (Tab) with kills, deaths, damage, flags; end screen with best player and three notable moments. Rematch.
6. Death replay: 4 s from the killer's eyes out of a ring buffer of positions, aim and shots (fixed arrays, 10 s at 20 Hz), drawn with the same figures; skip with any key; never holds up the round; off in settings.
7. Announcer: only lines already recorded in the manifest, for round start, match point, last one standing, flag taken, win and loss. Write the missing lines as new entries in a separate list `docs/breakline/lines-to-record.md`. Never call a recording service.
8. Touch: move stick, look area, fire, aim, jump, crouch, grenade, melee, swap, use; readable at 844×390; hide the keyboard notice there. Auto-fire as an option.
9. Settings kept in `breakline-settings-v1` with defaults for older saves; menu stays one screen and calm.

Put logic in `feel.js` (split into more files if it grows); edit `main.js` only where the round flow needs it. Parts 1 and 2 change how bodies and guns look at the same time: use hooks, not their internals.

Done when: whole matches with swaps, overtime and a 4–4 decider end correctly (a Node or page script forces each case), kill times are measured before and after, replay shows the real kill, pad and touch can play a full round, pictures of scoreboard, end screen, replay, touch layout and settings.
