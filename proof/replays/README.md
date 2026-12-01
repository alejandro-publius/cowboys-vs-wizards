# Portable Showdown replays

On seed **726421019**, Cowboy opens. The first 22 actions produce identical full states and 29 matching events. At zero-based action **22**, on turn **7**, Billy attacks the two-orb Bone Wall. The first recorded *choice* difference comes later, at action 24. [Portable input pair](billy-attack.json) · [Original duel evidence](../../docs/evidence/billy-replay.md)

| Pinned engine | Billy attack | Bone Wall after the hit | Accepted actions | Ending |
| --- | ---: | ---: | ---: | --- |
| Original | 2 | 0 orbs | 44 | Cowboy wins on turn 13 |
| Test-only proposal | 1 | 1 orb | 66 | Wizard wins on turn 20 |

Both branches start at Git commit `eedab9385931e093e156fdb7885c470eb2ec64eb`. The proposal changes the attack field on `cowboy-billy` in the isolated candidate. Its identity carries the changed card's SHA-256 and the recorded Kiro proposal seal. [Pinned Billy card](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/eedab9385931e093e156fdb7885c470eb2ec64eb/.kiro/specs/duel-card-pipeline/cards/cowboy-billy.json) · [Attack rules](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/eedab9385931e093e156fdb7885c470eb2ec64eb/prototypes/showdown/RULEBOOK.md#5-attacking) · [Proposal receipt](../../docs/evidence/kiro-contest-run.md)

## Run a comparison

Run from the repository root with Node, Git, tar and the pinned Git objects available locally. The named `billy` mapping rebuilds the two verified engines in temporary storage. It resolves each input independently by its complete ruleset identity, including when both sides use the same engine. Artifact data cannot select a module, URL, patch or Git revision to execute.

```sh
node scripts/showdown-replay.mjs --billy
node scripts/showdown-replay.mjs --pair proof/replays/billy-attack.json --rulesets billy --seat wizard
node scripts/showdown-replay.mjs --baseline original-replay.json --candidate proposed-replay.json --rulesets billy
node scripts/showdown-replay.mjs --pair - --rulesets billy --fail-on-divergence < pair.json
```

Stdout contains one JSON comparison. `--billy` also checks the recorded turn, attack outcome and both endings. `--seat` defaults to `cowboy`. A comparison can consume a valid prefix of a duel.

| Exit | Meaning |
| ---: | --- |
| 0 | Both supplied streams played successfully. An expected difference is a successful comparison. |
| 1 | Engine preparation or fixture verification failed, `--fail-on-divergence` found a difference, or `--minimize` found none. Both checks retain the comparison on stdout. |
| 2 | Invalid command, artifact, ruleset or action. Input errors produce a JSON diagnostic on stderr. A rejected action also yields the partial comparison and its index on stdout. |

## Keep a divergence as a regression

`--minimize` prints a schema-v1 pair with the original rulesets, setups and accepted actions through the first divergence. These are the shortest prefixes that reproduce the same divergence index and kind. An opening difference has two empty action lists. For a missing action, the shorter stream keeps its full list and the other keeps one extra action. Save the output to a file and replay it with the corresponding ruleset revisions.

```sh
node scripts/showdown-replay.mjs --billy --minimize > billy-regression.json
node scripts/showdown-replay.mjs --pair billy-regression.json --rulesets billy | grep -qF '"firstDivergence":{"index":22,"kind":"events"}'
node scripts/showdown-replay.mjs --pair billy-regression.json --rulesets billy --minimize | cmp billy-regression.json -
```

The Billy case keeps the same 23 actions for each ruleset, down from 44 in the original recording and 66 in the proposal. The `grep` command checks the exact divergence index and kind. The `cmp` command checks that minimizing the saved pair produces the same bytes. Matching streams produce the comparison, a `no-divergence` diagnostic and exit code 1. Rejected actions and invalid input exit with code 2. Choose one of `--minimize` and `--fail-on-divergence` per invocation.

## Schema v1

A pair has exactly two keys, `baseline` and `candidate`. Each holds a replay like this one-action example.

```json
{
  "schemaVersion": 1,
  "ruleset": {"commit": "eedab9385931e093e156fdb7885c470eb2ec64eb", "variant": "original"},
  "setup": {
    "seed": 726421019,
    "deckIds": {"cowboy": "starter-cowboy", "wizard": "starter-wizard"},
    "options": {"first": "cowboy", "baseOrbs": 5, "secondPlayerCards": 1}
  },
  "actions": [{"type": "end"}]
}
```

- `ruleset.commit` is a full lowercase 40-hex Git commit. The original uses `variant: "original"`. The other entry in the mapping uses `variant: "billy-attack-1-test-only"` with `cardSha256` and `proposalSeal`, both lowercase 64-hex values. All fields must match the trusted entry. [Exact identities](billy-attack.json)
- `setup.seed` is an unsigned 32-bit integer. The two deck IDs name the respective default card counts and ordering in the pinned engine. The setup schema accepts only these starter IDs. The engine applies the shuffle from the seed.
- `setup.options` accepts an optional `first` seat, `baseOrbs` as a positive safe integer or a `{cowboy, wizard}` pair of positive safe integers, and `secondPlayerCards` from 0 through 2. Omitting them uses the pinned engine's seeded starting seat, five-orb Bases and one bonus card. The reader rejects unknown setup fields.
- `actions` is an ordered array of exact `legalActions(state)` entries. Card instances, slots, targets and ordered tribute lists all participate in matching. Object key order is immaterial. Playback passes the matched engine object to `applyAction`, which preserves the historical engine's key-order-sensitive call convention.

## Node and browser API

The following Node example reads the fixture from the repository root and prints its first difference. The same synchronous `compareReplayPair(pair, engines, {seat})` runs in a browser bundle.

```js
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {compareReplayPair, resolveReplayEngines} from "./src/game/showdown/portable-replay.js";
import {loadReplayEngines} from "./scripts/showdown-replay-engines.mjs";

const pair = JSON.parse(readFileSync("proof/replays/billy-attack.json", "utf8"));
const scratch = mkdtempSync(join(tmpdir(), "showdown-"));
try {
  const trusted = await loadReplayEngines(scratch);
  const comparison = compareReplayPair(pair, resolveReplayEngines(pair, trusted), {seat: "cowboy"});
  console.log(comparison.firstDivergence);
} finally {
  rmSync(scratch, {recursive: true, force: true});
}
```

For esbuild, call `prepareReplayEngines(scratch)` from the same loader. It calls the existing `prepareEngines(scratch)` and returns `{baseline, candidate}` file URLs for two bundle entry modules. Convert each URL with Node's `fileURLToPath` for esbuild imports. Keep the temporary directory until the bundle finishes. Each entry re-exports the pinned rules, the matching `contract.js` seat projection and events, and its `ruleset` identity. The parity test builds both entries for the browser and executes that bundle under Node. [Loader](../../scripts/showdown-replay-engines.mjs) · [Parity test](../../tests/game/showdown-portable-replay.test.mjs)

Direct API callers supply trusted implementations of `createShowdown`, `legalActions`, `applyAction` and `viewFor` for the two named sides. With bare four-function modules the caller vouches for their identity. The supplied loader binds each module to its verified identity, and comparison checks that binding before playing its recording.

Each output side has `initialView`, `steps` and `result`. A successful step contains the **pre-action** `turn`, `actionType`, contract-filtered `events`, and the **post-action** `view`. Ongoing games have `result: null`. Finished games have `{winner, reason, endTurn}` with a null winner for a draw. An illegal action adds `illegalAction: {index, turn}` to that side and playback of the other side continues.

The input file contains private reproduction material, including the seed and face-down choices. Share the comparison with its selected seat. That seat's `viewFor` includes its own hand and traps, opponent hand and trap counts, both deck counts, and the public board and discards. The comparison omits the input setup, raw actions, deck order and raw engine state. Public events use the contract's field list. For example, `set` and `draw` expose only type and side.

`firstDivergence` is null for matching traces. Otherwise it holds a zero-based `index` and a `kind`. A differing deal uses `{index: -1, kind: "initial-state"}` even for empty streams. At an action index the first applicable kind in this table wins.

| Kind | Observation |
| --- | --- |
| `illegal-action` | At least one engine rejects its recorded input, including a move after game over. |
| `length` | Only one stream has another accepted action. |
| `action` | Both moves are legal and the recordings chose different inputs. The cause of the choice is unknown, even when both transitions match. |
| `events` | The same action produced different ordered engine events. |
| `state` | The action and events matched and the resulting full states differed. |

Comparison canonicalizes full states and events internally, sorting object keys and preserving array order. A hidden-only change can therefore leave identical public snapshots. `explanation` supplies text for a changed choice or the observed Billy–Bone Wall hit, with pinned source links for the hit. Callers can SHA-256 the UTF-8 output of the exported `canonicalReplayJson(comparison)` to check parity of a seat's shareable report.

## Reproduce the recording

Codex captured both level-2 bots' choices from the pinned experiment. At that revision `playTurn` calls `onAction(before, applied)` and `applied` contains only state and events. At action 10 a trap stops the attack, so two legal targets produce identical full transitions. The recorder exposes the exact chosen action to the observer in a temporary copy and checks each transition against the unmodified rules for that arm. Ordinary playback reads only the stored actions. [Recorder](../../scripts/record-billy-replay.mjs) · [Original snapshot checks](../../scripts/billy-replay-engine.mjs)

```sh
node scripts/record-billy-replay.mjs | cmp proof/replays/billy-attack.json -
node --test tests/game/showdown-portable-replay.test.mjs tests/game/showdown-engine-purity.test.js
```
