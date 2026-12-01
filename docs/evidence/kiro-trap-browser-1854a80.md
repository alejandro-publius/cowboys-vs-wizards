# Kiro CLI: illustrated Showdown trap privacy in a real browser (1854a80)

Date: 2026-12-01 (America/Los_Angeles). Worker: Kiro CLI (claude-opus-5.5) in a detached checkout at
`1854a80b6583794e26097fbfbc5cd28af811a758`. No commit, push or publication. Scripted headless Chrome only: no human
played, and nothing here supports claims about clarity, fun or physical devices.

## Scope and prior work

Task: observe setting, revealing and opposing-seat privacy of a face-down trap in the illustrated build (`/`, `/3d/`)
through ordinary controls, using the existing `scripts/browser-showdown-board-zones.mjs`. The earlier engine/HTML trap
result was not present in this checkout's `.artifacts/` (only `kiro-contest-usage/` and `night-shift-saloon/`), so this
note does not build on its numbers. Pre-existing working-tree changes in `.kiro/agents/wizard-lesson-*.json` (and
`.bak` files) are not mine and were left alone.

## Gap found

At 1854a80 the script only knew the graybox zone rail. On the illustrated page (`--require-zones` passes, because the
page bundles both renderers) the trap route:

1. could not reach Two players: the illustrated Camp hides `[data-two="1"]` until its "open" room
   (`[data-camp-destination="camp-open-title"]`) is pressed. Exit 1 with a Playwright timeout.
2. after that, failed on markup it does not have: no `.sd-zone-top` and no `[data-trap-sprung]` flip. The illustrated
   table draws one pile button per non-empty graveyard (`src/ui/showdown-board-zones.js`).
3. checked hidden names only inside `#showdown` and not in the accessibility tree or body-level content.

## Change (only `scripts/browser-showdown-board-zones.mjs`)

- `PLAYWRIGHT_MODULE` loads the installed Playwright entry (no installer).
- Trap entry presses the Camp "open" room when the two-seat button is not visible. Graybox path unchanged.
- Illustrated pile read: count from `.sd-pile-count`, newest card from the pile's aria-label; it must match the Base
  line count. The "Sprung:" flip check stays graybox-only.
- New privacy checks on every Wizard-seat screen and curtain while the trap is face down:
  body `ariaSnapshot()` holds neither the name nor any card instance id; the whole document (scripts, styles and
  templates removed) holds no hidden instance id; mentions of "Bear Trap" outside `#showdown` are no more than on
  the opening screen and the curtain after Restart. A presence check was wrong: Camp's static catalogue (Imp Hollow
  reward "Dynamiter, Bear Trap", the card ledger row, the art gallery button) names the card 3 times on every
  screen, independent of the deal. Curtains also must hold no `[data-graveyard]` or `[data-board-zone-details]`.
- `.sd-diorama` and a visible canvas are recorded at set and on the hidden screen, so the receipt shows the WebGL
  table was live rather than the DOM fallback.
- Witness faults extended to the illustrated markup: `leak-name` also writes the name into the board's
  "N card(s) face down" text; `break-pile` strips "newest …" from pile aria-labels.

No `src/`, rules, UI, art or package change.

## Commands and results

Chrome 158.0.8127.89 at `/Applications/Google Chrome.app`, `PLAYWRIGHT_MODULE` set by the environment, loopback
server, all non-origin requests aborted (none recorded). esbuild resolved from the parent checkout's existing
`node_modules`; nothing installed.

| Command | Exit | Result |
| --- | --- | --- |
| `node scripts/build-graybox.mjs --diorama --contest` | 0 | `dist/cowboys-vs-wizards-showdown-3d.html`, build 1854a80b6583, sha256 `e73e352460b98349…1a51` |
| board-zones `--page dist/cowboys-vs-wizards-showdown-3d.html --require-zones --only trap` (before change) | 1 | timeout on `[data-two="1"]` not visible |
| same, after entry fix only | 1 | pile newest/flip read `undefined` (markup gap 2) |
| same, final | 0 | PASS trap, Math.random start 8, 4 curtains |
| same with `--witness leak-name` / `break-pile` / `break-move` | 1 / 1 / 1 | each fault caught (name in trap line, HTML and accessibility tree; pile newest null; empty move line) |
| `node scripts/build-graybox.mjs --hosted`, then board-zones `--page dist/web/index.html --require-zones` | 0 / 0 | graybox regression: PASS raise, raise-narrow, trap (start 6) |
| graybox `--only trap --witness leak-name` | 1 | caught |
| illustrated, all routes (out of scope, observation only) | 1 | trap PASS; raise and raise-narrow FAIL, see Open |

Receipts (ignored, not committed): `.artifacts/kiro-trap-browser/trap-illustrated.json`, `witness-*.json`,
`graybox-all.json`, `graybox-witness-leak-name.json`, `illustrated-all.json`.

## Observed on the illustrated trap route (Math.random start 8, WebGL table live)

- Setting (Cowboy seat): trap line "Set: Bear Trap", card left the hand, log "The Cowboys set a card face down.",
  name present in the Cowboy seat's accessibility tree. `.sd-diorama` true, canvas visible.
- Opposing seat (Wizard, turn 2 and turn 4): Cowboy traps "1 card face down", 3 hand cards shown as 3 backs, no
  "Bear Trap" in `#showdown` HTML or in the accessibility tree (4,370 chars), no Cowboy instance id in the document,
  outside-`#showdown` mentions 3 = opening 3 = Restart curtain 3. Same on all 3 curtains while it was set.
- Revealing (Wizard Skeleton attack, turn 4): "Trap! The Cowboys' Bear Trap caught Skeleton: it dropped to 1 and
  attacked anyway." Cowboy traps "Nothing face down", pile button count 1, newest Bear Trap, move line
  "Bear Trap → Cowboy Boot Hill (trap spent)". Pile sheet opened by Enter as a modal titled
  "Cowboy Boot Hill graveyard · 1 card, newest first", row expanded by Enter, no Raise marker, Escape returned
  focus to the pile.
- Restart opened behind a clean curtain; both planted synthetic saves byte-identical; no page errors.

## Open

- Illustrated `raise` routes are out of this task's scope and fail on graybox-only markup
  (`data-graveyard-empty`), and `raise-narrow` measured the slot button `#sd-board [data-slot="wizard-0"]` at
  22x20 px at 360x740. Not investigated; no claim about touch usability.
- The outside-`#showdown` count check has no witness fault of its own (the `leak-name` witness exercises the
  `#showdown`, trap line and accessibility checks).
- One deal (start 8) and one trap (Bear Trap) only. Rendered appearance of the 3D table was not reviewed;
  the receipt shows only that the WebGL path was active.
- `docs/kiro-build-log.md` entry not written (coordinator-owned file).
