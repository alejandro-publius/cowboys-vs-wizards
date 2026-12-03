---
inclusion: fileMatch
fileMatchPattern:
  - ".kiro/specs/duel-card-pipeline/cards/*.json"
  - ".artifacts/contest-balance/**"
  - ".artifacts/showdown-arcs/**"
  - "tasks/showdown-updates/arcs/**"
  - "scripts/contest-balance.mjs"
  - "packages/frontier-kit/review.mjs"
---

# Reviewing a Showdown card or expansion

Lead with the designer's decision. Name the change, the matchup that moved most, the size of the change and one deal worth replaying. Identify the deck lists, map, pilots, build, sample and opening seats behind the result. Report tune and holdout separately. State which player decision the proposed change improves.

## Read the right denominator

Count a card type once per eligible offer or deck list, even when it has multiple copies. Use a single eligible faction, format and observation window for each comparison.

| Question | Count |
| --- | --- |
| Do players choose the card? | Times chosen / offers that actually included it and allowed another choice. A deliberate skip counts as an offer. A forced reward, a card drawn or a card played supplies no choice. |
| Do winners use it more often? | Winning deck lists containing the card / all winning lists. Compare with lists containing the card / all lists in the same pool. Declare when the deck list was recorded. |
| Does its owner win after drawing it? | Owner wins / games in which a copy reached the owner's hand. Include drawn games in the denominator. Above 55% is a Showdown catalog signal to inspect. Show counts and the faction baseline. Longer games can expose more cards. |
| Is one strategy crowding the field? | For a named archetype, show wins / games and freely chosen deck seats / observed deck seats in the same population and window. Use human choices for a player-metagame claim. |

Keep missing observations visible. A fixed stock deck can appear in every winning list by construction. Use unmeasured for missing offers or missing field choices. Report a recorded zero with its denominator. Keep a summon-only receipt labeled wins when summoned. Mega Crit describes looking at choices and winning decks together. [Developer interview](https://www.gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder) · [GDC talk](https://www.gdcvault.com/play/1025731)

In a comparable observed field, call out a deck reaching both 55% wins and 15% field share for investigation. Showdown adopts this joint watch as a prompt to inspect the deck's matchups. Riot published the figures as rules of thumb for its ranked deck snapshots and also investigated decks outside them. [Riot's metagame snapshot](https://playruneterra.com/en-us/news/game-updates/patch-2-5-0-notes/)

## Check whether the new card displaces an old one

Name the closest legal card with the same role and cost. If the closest option has a different role or cost, identify that difference. Exchange one copy in the same slot. Hold the other cards, opposing list, map, pilots, seeds and opening order fixed. Compare a matchup expected to favor the new card and one where the incumbent's strength should matter. For a map proposal, vary the map with both lists fixed. Report the paired change, the number of games and any tested situation where the older option or an opposing response still pays off. Missing counter-matchups make displacement an open question. [Wizards on counterplay](https://magic.wizards.com/en/news/announcements/banned-and-restricted-november-10-2025)

If the older card's pick rate falls, inspect choices where both cards were legal and offered together. Show how often the older card was available before interpreting the change in demand.

Use the faction band and opening-seat tolerance recorded in the Night Shift receipt. The current contract checks 45–55% per faction and at most one percentage point of growth in the opener's distance from 50%, separately on tuning and holdout. A card-level alert can coexist with a passing faction result. Close with the strongest advisory finding and the next test or human play decision. [Night Shift contract](../specs/night-shift-balance-contract/requirements.md) · [Showdown catalog measure](../specs/showdown-card-balance-study/requirements.md)

Use playtest feedback to judge whether the choice feels worthwhile. Rosewater's design lessons and Schreiber and Romero's treatment of cost curves give context for that discussion. [Rosewater's design lessons](https://magic.wizards.com/en/news/making-magic/twenty-years-twenty-lessons-part-1-2016-05-30) · [Game Balance](https://www.routledge.com/link/link/p/book/9781032034003)
