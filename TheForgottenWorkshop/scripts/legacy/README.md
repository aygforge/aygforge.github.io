# Legacy scripts (Phase 01–06 rules) — NOT runnable against Phase 06.1

These scripts drive or package the Phase ≤06 rules that Phase 06.1 removed (part targeting, quality
materials, Satchel/pending loot, 8-tab Workshop, modules). They are kept for history only; their
outputs live in `release/phase0*` and the `phase06-v0.6.0` tag.

| Script | Replaced by (Phase 06.1) |
|---|---|
| balance-fullrun.mjs, balance-p06.mjs | `scripts/balance-p061.mjs` (each execution counts toward the 12–18 full-run budget) |
| make-fullrun-trace.mjs, merge-browser-reruns.mjs, make-stage-save.mjs | browser suite imports real saves exported by `balance-p061.mjs` (`tests/fixtures/save_p061_boss_tailor.json`) |
| package-phase.mjs | `scripts/package-p061.mjs` |

`tests/fixtures/legacy/traces/*` are Phase 05/06 full-run command traces (part targets); they no longer replay.
