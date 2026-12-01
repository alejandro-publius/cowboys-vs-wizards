# Showdown device check

On November 26, 2026 Pacific (November 27 UTC), Codex played the published illustrated Showdown in a fresh private window of native Safari 18.1.1 on an Apple silicon Mac running macOS 15.1.1. The deployment manifest identified the build as [`f4ad5a7`](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/f4ad5a7169936d20c53ad7d07ec1494785a89b45). Codex operated Safari through macOS accessibility controls. This records desktop browser behavior for [issue #21](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/21).

| Step | Observed result |
| --- | --- |
| Open the [published game](https://alejandro-publius.github.io/cowboys-vs-wizards/) and choose **Ride or Fight?** | The illustrated battlefield rendered with the Western town, Wizard side, card hand and board pieces. Safari exposed the turn number, each Base's orb count and the available card actions. |
| Inspect the opening position | On turn 3 the Wizard Base had four orbs. The Skeleton had three orbs and 1 attack. The ready Outrider had two orbs and 1 attack. The prompt offered a choice between attacking a troop and riding to the Base. |
| Play through the turn | A second Outrider appeared on the Cowboy board. The log recorded its arrival and a Deadeye hit that left the Skeleton on two orbs. |
| Activate **End turn** | The log showed the Wizards drawing, summoning Bone Wall and attacking the Outrider with the Skeleton. The Cowboy drew and regained control on turn 5. |

The private window was closed after the test. Desktop Safari exposed the action labels and updated the board and log after play. A physical phone with finger input and a first-time human player's judgement of readability and controls remain open.

On December 1, the illustrated `cf56e93` build passed all ten first-match browser checks. At 375 × 667 and 667 × 375 in Chrome touch emulation, all four board targets used by the scripted sequence measured 44 × 44 CSS pixels and accepted centered taps. The sequence covered a spell target, a tribute, an attacker, and its target. The physical phone session below remains open. [Browser check](../../scripts/browser-showdown-first-match-check.mjs)

Codex CLI found two overlapping Deadeye targets on the same seed in landscape. At 667 × 375, a tap in the overlap nearer Skeleton 0 originally damaged Skeleton 1. Commit `8f5449a` makes a touch in the overlap choose the nearest eligible board button. The Chrome regression starts both Skeletons at three orbs and gets `[2, 3]` and `[3, 2]` on two fresh deals. The resulting build passed all 12 first-match checks, including keyboard and pointer play. [Targeting fix](../../src/ui/showdown-screen.js) · [Browser check](../../scripts/browser-showdown-first-match-check.mjs)

The Dry Gulch cast also exposed a toolbar overlap. At 375 × 667, the Listen button covered the turn badge and clipped its own label. At 320 × 568, Back to Camp intercepted the Listen tap. Kiro proposed measuring both button states and checking their clearance from the badge. Commit `51ead14` wraps the compact toolbar and positions the turn and board information below its measured bottom edge. Both labels fit, accepted clicks and cleared nearby controls in Chrome across eight viewport sizes from 320 × 568 to 800 × 420. All 14 first-match checks passed. [Layout](../../src/ui/showdown-3d/battle-style.css) · [Browser regression](../../scripts/browser-showdown-first-match-check.mjs)

## First-time iPhone session

Use the [published Showdown](https://alejandro-publius.github.io/cowboys-vs-wizards/) if its [build manifest](https://alejandro-publius.github.io/cowboys-vs-wizards/build.json) identifies the candidate. Record the commit, URL, seed if set, iPhone model, iOS version, orientation, and whether the participant has played Showdown before. Start with a fresh save and get permission before recording a participant or their voice.

| Register row | Task | Observation to record |
| --- | --- | --- |
| K-005 / K-092 | Ask a first-time player to start and finish a duel from the title. Give them no directions before their first attempt. Use `?seed=0` for a reproducible follow-up. | Time to start, first meaningful choice, every stumble or hint, result, and the player's own explanation of how to win and what they would do next. Note which entry route they saw first. |
| K-006 | In the deck editor, ask the player to inspect a card, make and cancel one edit, then make and save a change. Reload and use the saved deck to start a duel. | Whether art, card name, stats and rules are readable in portrait and landscape. Record any accidental taps, lost focus, and whether the change survives reload and reaches the duel. |
| K-098 | On a physical iPhone in Safari, repeat a hand selection, attack, and result in portrait and landscape. With the device owner's VoiceOver controls, repeat the selection and result and exercise a two-seat handoff. | Visible result and exact VoiceOver announcements for the selection, target, result, and handoff. Record whether the opponent's hidden cards stay private. |

For each row, write down **observed**, **blocked**, or **skipped** with the relevant action, outcome, and a short quote when available. Record where you offered help. For a guided-versus-standard comparison, follow the [first-time player protocol](../submission/judge-demo-script.md#three-first-time-players).
