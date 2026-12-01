# Showdown update proposals

Kiro can draft a new region, Wanted outlaw, card or attack concept. The local reviewer checks the draft's existing references and pairs each proposed trade-off with the affected cards, their types and their appearances in shipped decks. The report includes replay checks for proposed attacks.

## Draft and review an update

From the repository root, generate a small brief from the current Showdown catalog. Kiro needs one model turn to draft the proposal.

```sh
brief="$(node scripts/review-showdown-update.mjs brief 'Pitch a new map region and a Wanted outlaw. Show trade-offs across troops, spells and traps.')"
draft_dir="$(mktemp -d)"
(
  cd "$draft_dir"
  kiro-cli chat --v3 --model claude-opus-5.5 --effort low --trust-tools '' --output-format stream-json "$brief" > proposal.jsonl
)
node scripts/review-showdown-update.mjs report "$draft_dir/proposal.jsonl"
```

Use `review` in place of `report` for JSON. The same commands accept a saved proposal JSON file. Each change names a comparable existing region, outlaw, card or attack. Each balance hypothesis names current card IDs, a possible gain or drawback, and a way to check it. Attack proposals include replay checks.

## Review character silhouettes

Kiro's `showdown-update/2` brief includes the closest silhouettes from the current roster at phone scale. For each Wanted outlaw or troop-card change, the draft names two existing troops to compare, a recognizable outline or gap, and what to look for at phone board size. A troop-card draft includes its referenced troop in those two comparisons. The report labels these checks as planned until a developer has a model to review.

After implementing a candidate, run `node scripts/showdown-silhouettes.mjs --out .artifacts/showdown-silhouettes`. Compare the candidate with both named troops in solid black at desktop and phone sizes, and check it in an actual replay for prop alignment and clarity during motion. If updating an existing troop, pass the earlier run's `roster.json` with `--before` to see both versions in the contact sheet. The [full roster pass](../evidence/showdown-roster-silhouettes.md) is the first example.

The draft digest includes its silhouette plan and the masks of the two shipped comparisons. Changes to the plan or those silhouettes require a fresh draft decision. A rendered candidate still needs visual review before shipping.

For a candidate with a registered troop model, run the mechanical check against the two comparisons named in the draft.

```sh
node scripts/check-showdown-proposal-silhouettes.mjs --proposal draft.json --candidate candidate-troop-id
```

The command writes a contact sheet and a JSON receipt with the checkout SHA, working-tree state, draft digest and mask hashes. It refuses exact duplicate masks. The overlap percentages help developers choose what to inspect. Use `--change` with a zero-based index when the proposal has more than one silhouette plan.

## Approve a change before testing it at scale

1. Review the player decision the proposal adds and the matchups it could make worse. The local report shows current deck exposure. Effects on win rates, play rates and turn length are hypotheses until measured.
2. Choose a small gameplay change or a single attack preview. Check the named interactions on a few fixed positions. Compare both opening seats when the change can affect turn order. Review visual timing against the actual hit, counterattack and orb events.
3. Run large local bot batches after the candidate stabilizes and the proposed rule changes have cleared the targeted checks. This drafting and review flow runs zero duels. The existing Node simulator is the tool for a later balance pass.

To record a review against a specific draft and its referenced game data, first generate its digest.

```sh
node scripts/review-showdown-update.mjs digest tasks/showdown-updates/rail-yard.json
node scripts/review-showdown-update.mjs check-approval tasks/showdown-updates/rail-yard.json decision.json
```

An attack change can also bind the presentation the reviewer compared against. Add `"presentation": {"card": "wizard-wizard", "mode": "attack", "cue": "...", "contact": "..."}` with a current card and one of its gallery modes. The digest then gains `presentationSha256`, computed from that gallery fixture's display beats: kind, duration, contact time, source, targets and the orbs before and at contact. A later change to that timing or targeting makes the decision stale. Drafts without `presentation`, such as Rail Yard, keep the same four fields and digest. The binding covers engine-derived timing data, not rendered pixels.

Keep every digest field in the decision JSON and add `reviewer` and `decision`. The check passes when the reviewer has recorded `"decision": "approved"` and both the draft and its referenced shipped data still match. It checks the supplied record and grants no deployment permission. The [preflight evidence](../evidence/kiro-high-roi-implementations.md) shows how to run the targeted combat and player-report checks.

## Pick up the next draft

```sh
node scripts/showdown-update-queue.mjs tasks/showdown-updates --format md
```

The queue carries forward affected cards, silhouette comparisons, replay checks and the state of each decision. Put `*.decision.json` records alongside their drafts, or pass `--decisions <directory>`. The [Showdown update-review skill](../../.kiro/skills/showdown-update-review/SKILL.md) gives Kiro the same review steps and leads with what the player would notice.

## Worked example

[Rail Yard proposal](../../tasks/showdown-updates/rail-yard.json) and [developer report](../evidence/showdown-rail-yard-proposal.md). It shows how extra prevention could stall a Guard matchup, how a spell might clear the charge for a troop, and how a slower game could affect traps. The draft stays in the proposal folder while the team decides which rule and visual checks to try.

Kiro CLI 3.8.0 on Opus 5.5 drafted the region, outlaw, card and attack concepts. The two drafting calls used 0.719 credits in total. Codex checked the proposal against the current cover, trap and counterattack rules and edited the worked example. The final Kiro draft came from session `sess_7bf86200-1825-4930-b62f-5d74177ef3d7`.

### Verify pending and stale Rail Yard decisions

At `cf56e93`, Rail Yard’s `snapshotSha256` starts with `a8b1fcfcc544`. Save its `digest` output as `rail-yard.decision.json` in an empty temporary directory. Add `"reviewer": "fixture-only"` and `"decision": "pending"`. Check the tracked draft with `check-approval` using that file, and give the queue its directory with `--decisions`. Repeat both checks after each edit to the fixture.

| Temporary decision record | Queue state | Reason for rejection |
| --- | --- | --- |
| Current digest, pending | `awaiting decision` | Decision is pending |
| Replace only `approvalDigest` with a string of 64 zeros | `stale` | Decision is pending and `approvalDigest` mismatches |
| Set `decision` to `"approved"` on the same stale fixture | `stale` | `approvalDigest mismatch.` |

The queue exited 0 in all three cases. Each approval check exited 2 with `approved: false` and `deployPermission: false`.

## Test a Wanted reward and its counterplay

Kiro proposed comparing Mounted Billy's two legal attacks against the draft Toll Conjurer. Codex ran the following fixed position against the Showdown rules at `8f5449a`. The hunt-four fixture opened with six orbs on the Wizard boss. Both sides ended their first turn. Each branch started from the same seeded opening and used actions from the engine's legal list.

| Seed 1, turn 3 | Wizard Base | Toll Conjurer | Mounted Billy |
| --- | ---: | ---: | ---: |
| Before the attack | 4 | 6 | 5 |
| Ride past the boss | 3 | 6 | 5 |
| Fight the boss | 4 | 3 | 3 |
| Ride after the Wizard set Hex | 4 | 6 | 5 |
| Fight after the boss took cover | 4 | 3 | 5 |

Hex cancels the ride. Cover lets the boss take the hit without counterattacking. These exceptions belong in the proposed lesson before a player tries it. The fixed position demonstrates the trade-off. A first-time player still needs to test whether the lesson teaches it. [Combat rules](../../src/game/showdown/rules.js)

The draft pays a Dynamiter after hunt five. In an isolated copy of the progression module with only the draft added to its roster, a player who owned two Dynamiters collected a third and kept all six Trail wins on reload. A player who owned three collected a fourth and reloaded into a new save with zero wins. As a control, the shipped Lantern Wraith capture survived the same round trip with all six wins. Keep the Toll Conjurer draft out of the roster pending a reward decision. [Reward and reload code](../../src/game/showdown/progress.js)

The normal Kiro bounty verifier now includes `rewardCompatibility` on valid draft packages. It reports the card's rarity, copy limit, existing ways to earn it, and applicable save risks. The Toll Conjurer had at least one Cowboy win on each of five hunts with seeds 0–3. That same report flagged the three-copy limit and the rulebook's Legendary capture requirement. The checker also identifies a proposed reward already paid by a shipped bounty. [Verifier](../../scripts/verify-showdown-bounty-draft.mjs) · [Regression cases](../../tests/game/showdown-bounty-draft.test.js)
