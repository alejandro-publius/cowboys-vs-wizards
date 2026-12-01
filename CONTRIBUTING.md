# Contributing

If you are working through an AI coding agent, point it at the [project instructions](AGENTS.md) first.

Open tasks are in the [issue list](https://github.com/alejandro-publius/cowboys-vs-wizards/issues). Issues labelled [`handoff`](https://github.com/alejandro-publius/cowboys-vs-wizards/issues?q=is%3Aissue+is%3Aopen+label%3Ahandoff) are ready to pick up.

## Clone and play

Install Git, Node.js 22.18 or later with npm, and a browser with WebGL 2. The recorded Billy duel also needs `tar` on your PATH. Use a full Git clone so the build can read the historical engine. npm needs registry access or a populated package cache.

```sh
git clone https://github.com/alejandro-publius/cowboys-vs-wizards.git
cd cowboys-vs-wizards
npm run dev
```

Open the printed URL and select **Play** on the illustrated title. The default address is [http://127.0.0.1:8080/](http://127.0.0.1:8080/). The lightweight Camp is at [/graybox/](http://127.0.0.1:8080/graybox/).

`npm run dev` installs the locked dependencies with `npm ci` on a fresh checkout, rebuilds `dist/web/` and serves it on loopback. To choose another port, run `npm run dev -- --port 8081`. Port `0` picks a free port. Press **Ctrl+C** to stop. After editing, rerun `npm run dev` to rebuild. If the lockfile changes, refresh the dependencies with `npm ci`. [Offline build instructions](README.md#local-build)

## Reproduce your first deal

Open a second terminal in the clone and run the Billy shortcut.

```sh
npm run replay
```

The shortcut calls `node scripts/showdown-replay.mjs --billy`. Open `/?saloon=review` on your preview and try both shots. On seed `726421019`, Cowboys start. On turn seven Billy's two-damage shot clears Bone Wall. The proposed one-damage shot leaves it with one orb. To verify both recorded finishes in the terminal, run `node scripts/verify-billy-replay.mjs`. [Local Saloon review](http://127.0.0.1:8080/?saloon=review) · [Recorded turn and outcomes](docs/evidence/billy-replay.md)

If a shallow clone lacks the historical engine, run `git fetch --no-tags --depth=1 origin eedab9385931e093e156fdb7885c470eb2ec64eb`, then rerun the replay and rebuild the preview.

## Make a change

1. Pick an issue and comment on it so nobody else starts the same work.
2. Create a topic branch from `main`, for example with `git switch -c rachel/playtest-results main`.
3. Keep the branch to one topic. A small pull request is reviewed faster than a large one.
4. Run the focused check below. For a gameplay change, include the seed, starting side, action, and expected and observed outcomes in the pull request.
5. Push the branch and open a pull request against this project's `main`. If you cloned upstream and need a fork, create one on GitHub, run `git remote add fork <your-fork-url>` and then `git push -u fork HEAD`. Link the issue with `Closes #12` in the description.
6. Alex reviews and merges. Please do not push to `main` or merge your own pull request.

## Which check to run

| You changed | Run |
| --- | --- |
| Only Markdown or other documents | Nothing. Check that your links open. |
| [Showdown rules](src/game/showdown/rules.js), [cards](src/game/showdown/cards.js), [screen contract](src/game/showdown/contract.js) or [presenter](src/game/showdown/presenter.js) | `npm run test:showdown` runs the [rules](prototypes/showdown/rules.test.js), [screen contract](prototypes/showdown/contract.test.js) and [presenter](tests/game/showdown-presenter.test.js) tests. See the [rulebook](prototypes/showdown/RULEBOOK.md). |
| [Match flow](src/match/showdown-session.js) | `node --test tests/match/showdown-session.test.js` |
| [Billy's Ledger replay](src/ui/billy-replay.js) | `node --test tests/match/billy-replay.test.js` |
| [Illustrated entry](src/ui/showdown-3d/), release routes or the Saloon link | Run `git rev-parse HEAD` and use the printed SHA in `node scripts/stage-pages.mjs --commit <SHA>`. Then run `node scripts/check-pages-tree.mjs --browser`. |

Say in the pull request which command you ran and whether it passed. If you could not run it, say that instead.

## Nightly simulations

The **Showdown nightly simulations** workflow runs daily at 07:23 UTC. To start it manually, select **Actions → Showdown nightly simulations → Run workflow**. Pull requests use the existing Tests workflow. [Nightly workflow](.github/workflows/showdown-nightly.yml)

Run the same checks locally with Node, Git, `tar` and the Billy engine revision above.

```sh
node scripts/verify-billy-replay.mjs --full
node scripts/billy-seat-audit.mjs --verify --workers 2
```

The first command replays 10,000 games. The second uses 25,000 separate held-out deals with both starting sides and both versions of Billy, for 100,000 games. Each checks the outcomes against its recorded CSV digest and exits nonzero on a mismatch. Download the `showdown-nightly-…` artifact from the run summary for the input revisions, Node version and verifier output, including errors. GitHub retains it for 14 days. [Holdout protocol](docs/evidence/billy-seat-audit/README.md)

## Rules that are easy to break by accident

- **No new art, animation or card mechanics without asking Alex first.** The art and the rules are approved as they are. Open an issue with the idea instead.
- **Do not edit the evidence records** under `docs/evidence/`, or the `docs/kiro-*.md` and `.kiro/` files. They record what was observed at the time. Add a new note next to them if something changed.
- **Report only what you saw.** A playtest result, a device check or a test count goes in a document only if you observed it yourself. Leave a cell blank when you have no result.
- **Never commit** `node_modules/`, `dist/`, passwords or API keys.

## Where things are

The [README](README.md#code-map) has a table of what each folder owns, and [docs/PROJECT-STATUS.md](docs/PROJECT-STATUS.md) lists what is built and what is proposed next.
