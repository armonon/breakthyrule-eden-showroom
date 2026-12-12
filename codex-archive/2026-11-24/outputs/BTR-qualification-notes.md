# BREAKTHYRULE qualification follow-up

November 24, 2026. A bounded local test-harness repair, not a product release.

The missing `heldStrike` binding is fixed in the isolated `codex/operator-btr-qualification` branch. The original repository remains clean at `3fe4f04de35df1da3ee4ae45ed1fad23f382f5e9`. The audit baseline is `e65dc970d4c575d5e9b28475f4ee4119ecedb7ca`; local repair commit is `8da4f9bea966f740d0dc080e6632af8de21c4fe5`. No main push or deployment occurred.

The actual battle listener calls `heldStrike`, but the extracted-listener fixture omitted it. This input-mapping test has no active hold, so its fixture now returns false for that dependency. Every existing assertion and product source file is unchanged. The failure was reproduced first: 5 pass / 1 fail. After repair, the failing suite and three adjacent binding suites pass: **27 pass / 0 fail**. This is a targeted recheck, not a repeated full portfolio suite.

```sh
node --test tools/expedition/combat-bindings-test.mjs tools/expedition/game-bindings-test.mjs tools/expedition/upstream-interaction-bindings-test.mjs tools/expedition/showroom-click-bindings-test.mjs
```

The existing `tools/vendor/copy-three.mjs` regenerated the missing local manifest from the already installed task-local `three@0.187.0`, with no network or package lifecycle execution. It copied 518 package files (16,281,439 bytes); every copied file matches the pinned dependency byte for byte. The generated timestamp is observational, while asset bytes are fixed by the package. The 20 prior generated files were archived before replacement and the tracked `.gitkeep` restored.

```sh
node tools/vendor/copy-three.mjs
node tools/pipeline/check-runtime.mjs
```

The runtime check now reports the correct vendor version, 15/15 optimized GLBs and 3/3 tree derivatives with no pending message. **This resolves the isolated checkout’s vendor prerequisite only.** Vendor output is gitignored; the current Netlify build command does not invoke this copy step. Production availability still requires an explicit reproducible delivery decision and qualification. No live gameplay, WebGPU, physical phone, payment, multiplayer or music-relay behavior was tested.

The [patch](BTR-qualification.patch) changes only the fixture; [evidence](BTR-qualification-evidence.json) records commands, commit, limits and preservation checks. Detailed logs, previous generated assets and per-file hashes remain in task `work/brand-audit-evidence/btr-qualification/`.
