---
name: design-stat-what-if
description: Try one number on one Cowboys vs. Wizards Showdown card (attack, health or stars) in a throwaway copy of the repository and compare it with the shipped card on the same seeded deals, counting which games flip winner. Uses scripts/showdown-smoke.mjs and scripts/sync-card-specs.mjs; never edits this checkout's cards. Use when a designer asks "what if Billy had 1 attack", "is the Sheriff better with 4 orbs" or wants a quick paired look before a Night Shift review. Not for a card that is outside the decks (use design-card-substitution).
license: MIT
compatibility: Run with Node and Git. Writes only inside a temporary clone. Requirement R5 in .kiro/specs/duel-card-pipeline/requirements.md describes the same sample (seeds 0-99, each from both openers).
metadata:
  game: cowboys-vs-wizards
  area: balance
  version: "1"
---

# One-number card what-if on matched deals

The smoke sample plays seeds from both openers with the level-2 bot on both sides and the
even-match decks. Its JSON holds no time or machine detail, so the same tree gives the same bytes,
and two runs pair game by game on `seed` and `first`.

## Run it in a throwaway clone

```sh
SCRATCH=$(mktemp -d)
git clone --quiet --shared --no-checkout . "$SCRATCH/what-if"
git -C "$SCRATCH/what-if" checkout --quiet --detach "$(git rev-parse HEAD)"
cd "$SCRATCH/what-if"
node scripts/showdown-smoke.mjs --from 0 --count 100 --json > ../base.json
# edit ONE field in .kiro/specs/duel-card-pipeline/cards/<card>.json, for example "attack": 1
node scripts/sync-card-specs.mjs && node scripts/sync-card-specs.mjs --check
node scripts/showdown-smoke.mjs --from 0 --count 100 --json > ../cand.json
node -e '
const [b, c] = process.argv.slice(1, 3).map((f) => JSON.parse(require("fs").readFileSync(f, "utf8")));
const flips = {};
b.records.forEach((r, i) => { const o = c.records[i];
  if (r.seed !== o.seed || r.first !== o.first) throw new Error("unpaired");
  if (r.winner !== o.winner) flips[r.winner + "->" + o.winner] = (flips[r.winner + "->" + o.winner] ?? 0) + 1; });
console.log(JSON.stringify({baseline: b.results, candidate: c.results, flips, card: c.cards[process.argv[3]].engineStats}));' ../base.json ../cand.json cowboy-billy
```

Delete `$SCRATCH` afterwards. Never commit the edited card or the regenerated
`src/game/card-specs.generated.js`.

Known result at `66eac18`, Billy attack 2 to 1, seeds 0-99: Cowboys 125 to 107 of 200, 21 Cowboy
wins became Wizard wins and 3 the reverse, `engineStats` `{"stars":5,"attack":1,"health":4}`.
The 100,000-duel audit of the same proposal moved Cowboy wins from 59.792% to 51.920%
(`docs/evidence/billy-seat-audit/README.md`).

## Valid edits (scripts/sync-card-specs.mjs)

- Health 1 to 5. Stars a positive integer: 1-4 free, 5-6 one tribute, 7+ two (`tributes()` in
  `src/game/showdown/cards.js`). Attack at least 1, or at least 0 for a `showdownOnly` troop.
- Showdown deck copies come from `DECKS` in `src/game/showdown/cards.js`, not from a spec's
  `copies`, so a copies proposal is not measured by this sample.
- The proposal counts as measured only if `engineStats` shows the new value and the card was
  played in the sample (`status: "observed"`).

## Known finding

`node scripts/card-summoning-trial.mjs check` works with `.artifacts/circle/request.json`
`{"card": "cowboy-billy", "proposal": "attack = 1"}`, but `sample` fails at `66eac18` with
`ERR_MODULE_NOT_FOUND ... src/review/billy-bot-duel.js`: its `git archive` list omits `src/review`.
The `card-summoning-circle` workflow's sample step therefore fails at this commit. Use the clone
recipe above and report the defect to the workflow owner.

## From a look to a decision

200 games give a direction, not a verdict. A decision needs a tune range and a disjoint holdout
judged by NSB-1 and NSB-2 (design-faction-band). The fenced Night Shift loop
(`.kiro/workflows/night-shift-review.workflow.json`) does exactly one-number edits with a separate
reviewer. Report per `.kiro/steering/card-balance-review.md`: change, matchup, size, one deal worth
replaying (design-replay-divergence), tune and holdout separately. Shipping needs Alex's decision.
