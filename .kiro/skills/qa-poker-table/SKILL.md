---
name: qa-poker-table
description: QA the Boot Hill Poker table, the separate Frontier Kit five-card-draw game, in the terminal and the browser. Covers its engine tests, a deterministic seeded hand, and the keyboard draw sequence at phone and desktop sizes. Use when experiments/boot-hill-poker/ changes or someone asks whether Poker still deals, draws, replays and accepts keyboard input. Not for the paired balance audit, the shared kit check or Pages staging.
license: MIT
compatibility: Node for the engine and terminal. The browser pass needs npm ci (npm run dev stages the site) and a browser at 127.0.0.1. No Playwright script covers the Poker keyboard pass.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: game-qa
---

# Boot Hill Poker table

1. Engine and terminal suite (includes the piped-hand check): `node --test experiments/boot-hill-poker/engine.test.mjs`. Name the file: on Node 26, the README's directory form `node --test experiments/boot-hill-poker/` fails with "Cannot find module".
2. Terminal hand: `node experiments/boot-hill-poker/cli.mjs --seed 17`. Keys `1` to `5` mark cards, `D` draws, `R` replays the seed, `N` deals again with the other seat first, `Q` hangs up.
3. Determinism: pipe the same keys twice and compare the two outputs. They must be identical, including the result line and the turn log.

   ```sh
   printf '3\nD\nQ\n' | node experiments/boot-hill-poker/cli.mjs --seed 17
   ```

4. Browser: `npm run dev`, then open `http://127.0.0.1:8080/poker/?seed=17` at 390 × 844 and 1280 × 800. Play this keyboard sequence from `docs/evidence/boot-hill-poker-keyboard-draw.md`:
   - Tab to card 1 and press `3`: card 3 is marked to toss.
   - Press Enter: the focused card 1 is marked and the hand stays open. Space returns card 1 to Hold.
   - Press `D`: the result says exactly one card was discarded and drawn.
   - Press `Q`, then Enter: the same hand returns.
5. Accessibility tree: the `boot-hill-poker` route of `scripts/browser-accessibility-audit.mjs` (see `qa-accessibility-tree`).

## Report

The test count and exit status, whether the two piped runs matched, and for the browser pass each step as observed, failed or not run, with the viewport and the page's visible prompt. The opponent's cards must stay hidden until the showdown, and the result must name the winner and why.

## Limits

Step 4 is a manual pass in a real browser; say who or what drove it. `scripts/verify-poker-kit.mjs` and `experiments/boot-hill-poker/balance-evidence.mjs` belong to the balance and scorecard work. The staged `/poker/` file list belongs to release checks.

Sources: [experiments/boot-hill-poker/README.md](../../../experiments/boot-hill-poker/README.md) · [docs/evidence/boot-hill-poker-keyboard-draw.md](../../../docs/evidence/boot-hill-poker-keyboard-draw.md)
