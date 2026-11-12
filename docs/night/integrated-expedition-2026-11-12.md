# Existing game expedition integration

Changes are in the running Garden of Eden game (museum/tv-wall), not in the standalone arena prototype. Existing garden, museum, landmarks, character rendering, movement and menus remain in use.

## Integrated
- PLAY > Beyond Eden > Enter alone starts safe exploration in the existing district.
- A brass bell outside the Moon Temple at (-12, -32.5) starts the solo hunt deliberately with E or the touch action. The Attendant stays hidden and pages cannot be collected before ringing.
- Three nonlethal flares, G or the HUD button. Clear view, forward aim and range 14m required; four-second repel, six-second cooldown. F retains flashlight.
- Existing eight-page collection, pyramid exit, retry and return-to-garden flow preserved.

## Checks
Eight new real-layout simulation/controller regressions pass; four existing world regressions pass. Syntax and whitespace checks pass. Installed Chrome verified original garden, existing Play-menu entry, exploration lasting beyond 16 seconds without automatic pursuit, three initial flares and return to garden, with no page errors. HUD label sizing checked separately at mobile width.

## Still open
This is a focused integration, not completion of the full original plan. Party-server protocol is unchanged; bell and flares apply to browser-solo only. Multiplayer parity, authoritative vertical parkour, jointed player ragdoll, authored animation, sustained performance, six-player soak and full human course runs remain unfinished. Existing hunt behavior continues during menus. No remote push or production deployment was performed.
