# Tasks: Captured Dragon (`cowboy-captured-dragon`)

The `Captured Dragon full specification` test links all 10 requirements below to passing checks on the Showdown engine. [Card spec tests](../../../tests/game/card-ears-catalog-proofs.test.js)

The capture migration test also checks each possible hunt count before the fifth reward. [Capture migration test](../../../tests/game/showdown-wanted-combat.test.js)

- [x] CARD-COWBOY-CAPTURED-DRAGON-01 Card record matches its specified stats, Beast tag, Sweep and legendary bounty status.
- [x] CARD-COWBOY-CAPTURED-DRAGON-02 Each occupied Cowboy slot supplies a separate one-tribute summon.
- [x] CARD-COWBOY-CAPTURED-DRAGON-03 A Dragon summoned after turn one can attack on arrival.
- [x] CARD-COWBOY-CAPTURED-DRAGON-04 A Sweep defeats the four-orb Wizard, leaves the adjacent Skeleton on two orbs and preserves the Base.
- [x] CARD-COWBOY-CAPTURED-DRAGON-05 Sweep resolves against the Skeleton even when the Wizard Dragon defeats the attacker.
- [x] CARD-COWBOY-CAPTURED-DRAGON-06 The fifth Graveyard Dragon hunt reports the capture and adds one card to the collection.
- [x] CARD-COWBOY-CAPTURED-DRAGON-07 One Dragon in the main deck plus one in the side deck breaks the combined copy cap.
- [x] CARD-COWBOY-CAPTURED-DRAGON-08 The shared offer and pack pool excludes the captured card.
- [x] CARD-COWBOY-CAPTURED-DRAGON-09 Save migration rejects early Dragon claims at zero through four wins and retains the earned fifth reward.
- [x] CARD-COWBOY-CAPTURED-DRAGON-10 The even-match Cowboy deck excludes the captured card.
