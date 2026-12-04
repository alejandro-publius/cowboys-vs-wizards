---
inclusion: fileMatch
fileMatchPattern:
  - "tasks/showdown-bounties/**"
  - "scripts/verify-showdown-bounty-draft.mjs"
  - "tests/game/showdown-bounty-draft.test.js"
  - ".kiro/specs/showdown-bounty-pipeline/**"
---

# Wanted bounty data

Use when drafting, checking or repairing a Wanted boss package. A package of five hunts against one boss is this project's mission data. Drafts live in `tasks/showdown-bounties/<id>/`. Live bounties are `BOUNTIES` in `src/game/showdown/progress.js`, and a draft changes nothing in the game.

- A package holds `bounty.json`, `reward.md`, `portrait-brief.md` and `model-brief.md`. Its ID and name must not repeat a live bounty. The boss must be a Wizard type and the reward a Cowboy type in `TYPES` (SBP-4).
- The escort deck is 16 Wizard cards, each copy count a positive whole number inside the card's rarity cap. The boss enters on the `"board"`, or with `"lands"` and a whole-number `lands` from 2 to 8 (SBP-5).
- Exactly five hunts: bot level 0, 1, 1.5 or 2, Base orbs 3–6, boss orbs 1–12, and neither level nor orbs falls from hunt 1 to hunt 5 (SBP-6).
- The portrait and model briefs must each say that no portrait, model or asset is made before human approval. The pipeline generates no art.
- Winnability is measured: the verifier plays every hunt against the post-Trail Cowboy deck on seeds 0–23 and needs at least one Cowboy win and no engine error per hunt (SBP-7). Its win rates are estimates for that cohort, not a difficulty rating.
- The drafter writes only `tasks/showdown-bounties/**` and has no shell. The reviewer runs only `prepare` and `verify` (SBP-2, SBP-3). To draft a new boss, put `{"id": …, "brief": …}` in `tasks/showdown-bounties/active-brief.json` and leave it there through verification. Without it, the workflow checks the tracked Bone Marshal example.

Checks: `node scripts/verify-showdown-bounty-draft.mjs verify tasks/showdown-bounties/<id>`; `node --test tests/game/showdown-bounty-draft.test.js`.

Sources: [bounty requirements](../specs/showdown-bounty-pipeline/requirements.md) · [design](../specs/showdown-bounty-pipeline/design.md) · [bounty draft workflow](../workflows/showdown-bounty-draft.workflow.json) · [Bone Marshal example](../../tasks/showdown-bounties/bone-marshal/bounty.json)
