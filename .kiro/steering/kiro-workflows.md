---
inclusion: fileMatch
fileMatchPattern:
  - ".kiro/workflows/**"
---

# Kiro workflow recipes

Use when adding or editing a saved recipe in `.kiro/workflows/`. Each step runs in a fresh session ([workflow docs](https://kiro.dev/docs/workflows/)), so a later step checks evidence instead of trusting a summary.

- Give each step one role and a fenced agent: a writer limited to its output path, and a separate reviewer or verifier that only runs named commands. Reuse an existing agent before adding one (`kiro-agents.md`).
- Treat inputs as data. Use a key such as a card name as a file reference only if it matches a fixed pattern and names an existing file. Never interpolate an input into a shell command (R5 in the card pipeline spec). A SHA input is exactly 40 lowercase hex characters.
- A later stage reads the earlier stage's artifact and checks its build, fixture, action and digest. It rejects a wrong build even when the result looks right (KNA-04). A join accepts only the receipts it expects, as the practice replay join does.
- Bound every loop: a `repeat` with `maxIterations`, `"onMaxIterations": "abort"` and a `stopCondition` read from a status file, as in `night-shift-review`.
- Start a release-sensitive recipe with the release-gate preflight (`node scripts/contest-release-gate.mjs release`, run once). Report only exit statuses the shell actually returned.
- Write outputs under `.artifacts/<area>/`. A recipe never merges, pushes, deploys, opens a PR or applies a candidate. Owners decide.
- The lane recipes listed in `docs/AGENT-ROUTER.md` are retired. Do not restore them.

Checks: parse the file (`node -e 'JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"))' <recipe>`); run the test that reads it: `tests/game/showdown-balancer-loop.test.js` (night-shift-review), `tests/game/field-trial-repair.test.js` (night-shift-field-trial) or `tests/game/showdown-smoke.test.js` (card-summoning-circle). Editing `card-summoning-circle.workflow.json` makes the release-gate stamp stale.

Sources: [card pipeline R5](../specs/duel-card-pipeline/requirements.md) · [KNA-04](../specs/native-kiro-adoption/requirements.md) · [practice replay recipe](../workflows/showdown-practice-replay.workflow.json) · [bounded repeat](../workflows/night-shift-review.workflow.json)
