# Lillypad local integration, 12 November 2026

This worktree is based on clean local `museum/tv-wall` commit `8d48db4855665537946622c68a08096a4b58a3fe`. The September Documents path no longer exists. The primary showroom folder is on a divergent browser-realism branch; the garment-site folder contains separate newer site work. No existing worktree was overwritten or switched.

Run `node server/arena-v2-service.mjs --port 8788`, then open http://127.0.0.1:8788/arena-v2/ on this Mac. The server is loopback-only and rooms are ephemeral. This is an independent graybox preview, not the completed production game.

## Verified on Lillypad
- All 40 arena tests and 4 legacy world tests passed on Node 22.22.2.
- Isolated installed Chrome headless smoke passed: solo movement, settings pause, manual bail, no Eden-only asset imports, and two tabs joining one shared room. No page errors.
- Screenshot inspected: HUD and graybox world render. This is not final art or a performance certification. Startup p99 exceeded the target; sustained performance, six-browser soak, mobile controls, full real-world eight-page runs, and final asset integration remain open.
- Python smoke timing corrected to wait for dialog closure and the next simulation frame.

No production deployment, remote push, scheduled startup, paid resource, or existing server restart was performed.
