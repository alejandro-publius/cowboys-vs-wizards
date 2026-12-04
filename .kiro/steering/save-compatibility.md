---
inclusion: fileMatch
fileMatchPattern:
  - "src/game/showdown/campaign-store.js"
  - "src/game/showdown/progress.js"
  - "src/game/showdown/savecode.js"
  - "src/game/showdown/inherited.js"
  - "tests/game/showdown-campaign-store.test.js"
  - "tests/game/showdown-keepsake-compat.test.js"
  - "tests/game/showdown-inherited.test.js"
---

# Save compatibility

Use when changing what a Showdown save holds, how it is stored or how a pasted save code is read. Progress lives only in the player's browser.

- The campaign store writes only `cvw-showdown-save-v2`. It reads `cvw-showdown-trail-v1` only when v2 is missing or unreadable, reads only cleared hunt IDs from the retired `cvw-player-v1`, and never touches the playtest log key.
- Lane keepsakes live in their own record, `cvw-showdown-inherited-v1`. It is display only, never enters the Showdown collection or a save code, only grows, and survives Start over (Fable's rulings F1 and F2 in `inherited.js`).
- `migrate()` in `src/game/showdown/progress.js` decides what a save may hold. `savecode.js` only decides whether pasted text is a save code, so keep save rules out of `savecode.js`.
- `migrate()` returns a new save when a v2 value fails its checks. A card type, bounty or rival ID the running release does not know, or progress a player could not have earned, resets the career. It drops unknown top-level fields silently.
- Before the first write that would replace a refused value, the store copies it once to `cvw-showdown-save-v2-refused`. Keep that copy so a reset never destroys the only one.
- A rollback serves the previous release to players who already hold the candidate's save. The Pages release rehearses that case with `scripts/rehearse-pages-recovery.mjs` in Chrome. Treat a new card, bounty or rival that a save can hold as a compatibility change and say so in the change.
- Practice deals save nothing. The release review checks save isolation and that the saved bytes do not change. These files sit under `src/game/`, so the approved-spec rule in `goal.md` applies.

Checks: `node --test tests/game/showdown-campaign-store.test.js tests/game/showdown-keepsake-compat.test.js tests/game/showdown-inherited.test.js tests/match/showdown-modes.test.js`. The previous-release direction runs at release time in `pages.yml`.

Sources: [campaign store](../../src/game/showdown/campaign-store.js) · [save codes](../../src/game/showdown/savecode.js) · [release recovery](../../docs/design/showdown-release-recovery.md) · [deploy workflow save rehearsal](../../.github/workflows/pages.yml)
