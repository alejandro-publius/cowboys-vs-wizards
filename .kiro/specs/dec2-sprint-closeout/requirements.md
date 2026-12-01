# Dec 2 sprint closeout

This spec reconstructs the sprint from the Kiro sprint watchlist, the Zero-Credit Sprint Plan in Kiro Resource Progress Sprint Review, and current repository evidence. It preserves the watchlist’s lane 4 hook coverage and lane 6 submission copy. The original `dec2/lane-specs` checkout was unavailable.

## Product direction

Showdown is a card game about beating opponents. The player sees duels, decks, rivals, bounties, and approved game updates. Developers use Kiro to turn reproducible reports into failing tests, propose changes, and review releases. The README and submission give judges a direct path to the development evidence.

## Requirements

- DSC-1: WHEN a sprint lane is closed, the closeout record SHALL identify its owner, the candidate Git commit when applicable, and the receipt that satisfies the lane’s acceptance condition.
- DSC-2: IF a receipt covers an earlier commit, an isolated control, or an earlier client version, THEN the closeout record SHALL describe that scope and keep any final-candidate check open.
- DSC-3: WHEN a final candidate is selected, the release record SHALL connect the tested commit, staged HTML digest, served Pages manifest, and exact revision used for the final native checks.
- DSC-4: WHEN a lane requires an entrant’s publication approval, design decision, or human or physical-device observation, the closeout record SHALL keep the lane open until that evidence is recorded.

- DSC-5: WHEN an update changes cards, opponents, or rules, the developer record SHALL identify the player-facing reason, the relevant replay or regression checks, and the design decision for release.
- DSC-6: WHEN a player can start a duel or learn about a release, the main path SHALL lead with what they can play. The submission SHALL make the build and balance evidence discoverable in its development section.

The lane-specific checks in [tasks.md](tasks.md) use the existing release, native Kiro adoption, playtest, and submission contracts.
