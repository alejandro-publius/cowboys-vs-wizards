---
inclusion: fileMatch
fileMatchPattern:
  - "apps/night-watch/**"
  - "apps/replay-room/**"
  - "scripts/night-watch-crew/**"
---

# Kiro Crew apps

Use when changing the optional Kiro Crew apps, Night Watch and Replay Room, or the Night Watch Crew trial in `scripts/night-watch-crew/`.

- Night Watch compares two committed revisions on the same seeds. Use Showdown mode: each deal twice, once per opener, through the commit's `prototypes/showdown/rules.js` and level-2 bot. Its lane mode is history and gives no current evidence.
- Its results describe the chosen CPU policies and seeds. No design target band is approved, so the lean verdict stays empty unless a run supplies a band. Never present a supplied band as an adopted target.
- Cite a run's `night-watch-receipt/1`. It holds the full SHAs, the rules blob, the seed range, the raw two-seat counts and the commands that reproduce them.
- `issues --publish` files GitHub issues and `schedule` registers a Crew job. Both are the owner's decision. Agent work uses the dry run (`issues --receipt <file>` without `--publish`) and never the `kiro` label or a `/kiro` line.
- Replay Room's `apps/replay-room/ui/index.mjs` is built from `apps/replay-room/src/`, and `apps/replay-room/src/lessons.json` is generated from `experiments/showdown-dragon-strategy/rival-cases.json`. Edit those sources, then run `build.mjs` or `generate-lessons.mjs`. Lessons carry only whitelisted public fields.
- In the Crew trial, workers write receipts and `check` reads them as data, asking to rerun only stale items (KNA-05, KNA-06). Its Boot Hill case counts DOM mutations in headless Chrome and runs no screen reader.

Checks: `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s apps/night-watch/backend -p 'test_*.py' -v`; `node --check apps/night-watch/ui/index.mjs`; `node --test apps/replay-room/test/*.test.mjs`; `node apps/replay-room/generate-lessons.mjs --check`. After `npm ci`: `node apps/replay-room/build.mjs --check` and `node --test scripts/night-watch-crew/receipts.test.mjs`.

Sources: [Night Watch README](../../apps/night-watch/README.md) · [Crew job](../../scripts/night-watch-crew/CREW-JOB.md) · [lesson generator](../../apps/replay-room/generate-lessons.mjs) · [CI steps](../../.github/workflows/ci.yml)
