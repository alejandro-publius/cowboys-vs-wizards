---
name: showdown-update-review
description: Review a draft Cowboys vs. Wizards Showdown update proposal (a weekly Wanted outlaw, map region, card, attack or balance change) with scripts/review-showdown-update.mjs before anyone builds or ships it. Use only when a developer asks to review, report on, digest or check approval for a Showdown update draft such as tasks/showdown-updates/*.json or a Kiro draft .jsonl. Not for playing duels, card forge drafts, Wanted bounty packages, contest balance or publishing.
license: MIT
compatibility: Run from the repository root with Node and the repository's installed dependencies (three). Reads src/game/showdown/ and writes nothing except an optional silhouette sheet under .artifacts/.
metadata:
  game: cowboys-vs-wizards
  version: "1"
---

# Review a draft Showdown update

A draft is a hypothesis. The current engine is fact. Keep the two apart in every
sentence: the shipped rules and decks live in `src/game/showdown/` (cards.js,
trail.js, progress.js), and the rulebook is `prototypes/showdown/RULEBOOK.md`.
Nothing in a draft is in the game until an owner approves it and someone
implements it. Background: `docs/design/showdown-update-proposals.md`.

## Commands (run from the repository root)

Use only these. `<draft>` is a proposal `.json` or a Kiro CLI stream-json `.jsonl`.

| Step | Command | Result |
| --- | --- | --- |
| Brief for a new draft | `node scripts/review-showdown-update.mjs brief '<request>'` | Prompt text built from the current catalog. Prints only; drafts nothing. |
| Validate | `node scripts/review-showdown-update.mjs review <draft>` | JSON: references, impacts, deck exposure. Exit 1 with a message if invalid. |
| Developer report | `node scripts/review-showdown-update.mjs report <draft>` | Markdown report. Always says zero bot duels run. |
| Approval fingerprint | `node scripts/review-showdown-update.mjs digest <draft>` | `proposalId`, `proposalSha256`, `snapshotSha256`, `approvalDigest`; plus `presentationSha256` when an attack change binds a `presentation` card and gallery mode. |
| Approval check | `node scripts/review-showdown-update.mjs check-approval <draft> <decision.json>` | Exit 0 only for `"decision": "approved"`, a named `reviewer` and matching digests; exit 2 otherwise. Always `deployPermission: false`. |
| Silhouette sheet | `node scripts/showdown-silhouettes.mjs --out .artifacts/showdown-silhouettes [--before <roster.json>]` | Run only after a troop or outlaw candidate has a model. Before that, silhouette checks stay "planned". |
| Implemented candidate | `node scripts/check-showdown-proposal-silhouettes.mjs --proposal <draft> --candidate <troop-id>` | Exact-duplicate check, contact sheet and pinned mask evidence. Visual approval stays with the developer. |
| Draft queue | `node scripts/showdown-update-queue.mjs <draft-directory> --format md` | Collect draft and decision states with the pending silhouette and replay checks. |

Worked example: `node scripts/review-showdown-update.mjs report tasks/showdown-updates/rail-yard.json`
reproduces `docs/evidence/showdown-rail-yard-proposal.md`.

If `review` fails, report the script's exact error (for example an unknown
reference or a missing `may-lose` impact) and stop. Do not repair the draft
unless the developer asks.

## Answer in this order

1. **Public patch wording (draft).** First, two to five short lines a player
   would read in patch notes: what changes on the board, in player terms (troop
   slots, Take Cover, Guard, orbs, Base). Head it "Proposed, not in the game yet".
   No card IDs, digests or internal hypotheses here.
2. **Current engine vs draft.** For each change, say what the shipped game does
   today (from the report's exposure section or the source files) and what the
   draft would add. Label every balance effect as a hypothesis with its
   direction (may gain, may lose, uncertain).
3. **Targeted checks.** List only the checks the draft names: its impact
   checks, replay checks (telegraph, impact timing, orb changes, fallback) and
   planned silhouette checks. Suggest a few fixed positions or one replay per
   check, with both opening seats where turn order matters.
4. **Owner approval.** State the `check-approval` result. Gameplay decisions go
   to Alex. Any `src/game/` change also needs a spec approved in writing by Fable
   (issue 143) or the user. A passing check approves only that exact draft and
   shipped data; any digest mismatch means a fresh decision is needed.

## Out of scope

- Do not publish, deploy, push, open PRs, schedule releases or set up recurring
  "weekly" jobs. The approval check grants no deployment permission.
- Do not run bulk bot batches or simulators (contest balance, field trials,
  seat audits, large duel runs). They come after targeted checks pass and an
  owner asks for them.
- Do not edit `src/game/`, card specs, decks or assets, and do not write or
  edit a decision record's `decision` or `reviewer` on the owner's behalf.
- Do not claim a new silhouette, attack or art has been rendered, or invent
  win rates, play rates or turn lengths. They are unmeasured until a run exists.
