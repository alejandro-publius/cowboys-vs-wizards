# Research behind the Showdown expansion review

For the first arc, start with the odds of a Gear search, the defender’s choices, and an actual card-game release decision. The other readings address particular questions as they arise. Each row gives one application to Showdown. [Draft requirements and worked examples](requirements.md)

## Thirteen additions to the earlier reading list

| # | Decision for Showdown | Source |
| --- | --- | --- |
| 1 | **How reliable should Gear search be?** Calculate the chance of finding a target in the next one, two or three cards from the actual remaining deck. This is available while a card is still on paper. | Penn State, STAT 414, [Hypergeometric Distribution, §7.4](https://online.stat.psu.edu/stat414/Lesson07) |
| 2 | **When is Foghorn worth a deck slot?** Estimate how often its trigger occurs against each opposing strategy and what a cancellation buys in that situation. | Ian Schreiber, [Situational Balance](https://gamebalanceconcepts.wordpress.com/2010/08/11/level-6-situational-balance/) |
| 3 | **What does the opponent get to decide?** For Scorch, record when the defender could take cover or use the Apothecary, which response they used, and what it cost them. | Tom Cadwell, GDC, [Counterplay and Teamplay in Multiplayer Game Design](https://gdcvault.com/play/1018158/Counterplay-and-Teamplay-in-Multiplayer) |
| 4 | **How should Kiro explain a release decision?** Study an expansion write-up that revisits established decks, explores new ones and gives reasons for bans and unbans. For Coast, include the matchup that prompted a change and the alternative available to the designer. | Null Signal Games, [Standard Balance Update 26.03](https://nullsignal.games/blog/standard-balance-update-26-03/) |
| 5 | **What was the player actually offered?** Give cards drawn, kept, searched for and chosen distinct counts. Some 17Lands metrics count copies. Showdown’s existing drawn-card study counts each card once per duel. State the counting unit beside the result. | 17Lands, [Card Performance Metrics](https://www.17lands.com/metrics_definitions) and [Public Datasets](https://www.17lands.com/public_datasets) |
| 6 | **Which strategies should counter each other?** Write down the intended matchup strengths before looking at results. Use a matchup table to spot an intended counter that disappeared after a map change. | Daniel Hernandez and coauthors, [Metagame Autobalancing for Competitive Multiplayer Games](https://ieee-cog.org/2020/papers/paper_100.pdf) |
| 7 | **Could the opening turn be the problem?** The Sword & Shield rules changed when the opening player could use a Supporter. For a Showdown utility that dominates early, inspect each opening seat before changing every copy of the card. | The Pokémon Company International, [Pokémon TCG rulebook, p. 12](https://assets.pokemon.com/assets/cms2/pdf/trading-card-game/rulebook/swsh3_rulebook_en.pdf#page=12) |
| 8 | **Is there a smaller intervention than a ban?** Konami’s published limits show how availability itself can be tuned. In Showdown, Kiro can propose changing the number in a starter deck and name the trade-off. | Konami, [Yu-Gi-Oh! TCG Deck Construction Rules](https://www.yugioh-card.com/en/limited/) |
| 9 | **Did the land or the deck cause the difference?** Compare the two battlefield conditions within each fixed deck pairing, pilot and opening assignment. | NIST/SEMATECH, [Randomized Block Designs](https://www.itl.nist.gov/div898/handbook/pri/section3/pri332.htm) |
| 10 | **Why replay the same deals?** Pair the initial conditions to reduce irrelevant variation when the two versions track each other. A new search or shuffle can change which later random draws correspond. | Paul Glasserman and David Yao, [Some Guidelines and Guarantees for Common Random Numbers](https://business.columbia.edu/faculty/research/some-guidelines-and-guarantees-common-random-numbers) |
| 11 | **Did taking Satchel help, or did winning players already want it?** Specify the alternative and the state before the choice. Choice logs describe usage. A paired fork estimates the difference under the named pilot. | Miguel Hernán and James Robins, [Causal Inference: What If](https://miguelhernan.org/whatifbook) |
| 12 | **Is the next confirmation still independent?** Once a result influences the next edit, label those deals as seen. Reserve untouched deals to confirm the chosen change. | Cynthia Dwork and coauthors, [The Reusable Holdout](https://research.ibm.com/publications/the-reusable-holdout-preserving-validity-in-adaptive-data-analysis) |
| 13 | **Did the player experience the intended tension?** Write the experience down with the mechanic. In Frostcrown, ask a player whether they noticed the option to sacrifice an attack to put out Scorch. | Robin Hunicke, Marc LeBlanc and Robert Zubek, [MDA: A Formal Approach to Game Design and Game Research](https://aaai.org/papers/ws04-04-001-mda-a-formal-approach-to-game-design-and-game-research/) |

## Four starting points from the earlier research

| Design question | Source |
| --- | --- |
| How can a small team combine metrics and player feedback throughout development? | Anthony Giovannetti, [Slay the Spire: Metrics Driven Design and Balance](https://www.youtube.com/watch?v=7rqfbvnO_H0) |
| Which ranks, play rates and win rates went into a particular competitive balance decision? | Riot Games, [Legends of Runeterra Patch 2.5.0, Metagame Snapshot](https://playruneterra.com/en-us/news/game-updates/patch-2-5-0-notes/) |
| Where do players’ expectations differ from the rule on the card? | Mark Rosewater, [Twenty Years, Twenty Lessons, Part 1](https://magic.wizards.com/en/news/making-magic/twenty-years-twenty-lessons-part-1-2016-05-30) |
| How does the goal of a playtest change as a set goes from an idea to a release? | Mark Rosewater, [Playtesting](https://magic.wizards.com/en/news/making-magic/playtesting) |

## Citing these sources

In the written bibliography, identify the author, game or article in plain text and link the original. Explain the method in your own words and use Showdown examples. Under U.S. copyright law, a game’s title, ideas and methods of play fall outside copyright protection. Its original art and expressive rules text can qualify. Trademark law separately considers how a name is used, including whether it suggests sponsorship. [U.S. Copyright Office on games](https://www.copyright.gov/register/tx-games.html) · [U.S. Court of Appeals for the Ninth Circuit on using a mark to identify its subject](https://cdn.ca9.uscourts.gov/datastore/opinions/2019/01/15/17-16815.pdf)

For the Kiroween submission video, the official rules require permission to include third-party trademarks, copyrighted music or other covered material. Use Showdown’s own names, footage and artwork and audio cleared for that use. A written reference can remain in the bibliography. [Kiroween rules, Submission Requirements](https://kiroween.devpost.com/rules)
