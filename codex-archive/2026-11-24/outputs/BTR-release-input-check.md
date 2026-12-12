# BREAKTHYRULE release input check

November 24, 2026. Isolated branch `codex/operator-btr-qualification`, commit `01fa2a1`.

The release checker now includes `beyond-eden.html`, reads its import map, resolves mapped JavaScript imports, and enforces `--require-tracked` for those files. The check passed with 679 validated files, including 15 Three.js vendor files (4,214,483 bytes) that are committed to Git. The published build check invoked by `tools/ship.sh` uses this tracked-file gate. The separately generated, ignored vendor files remain local development material; the checked runtime imports use tracked files.

This closes the specific import-map visibility gap in the release validator. It does not qualify gameplay, asset loading in an actual browser or phone, multiplayer, music relay, Lab commerce, or a live deployment. Nothing was pushed to `main` or published.
