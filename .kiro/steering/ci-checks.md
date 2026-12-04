---
inclusion: fileMatch
fileMatchPattern:
  - ".github/workflows/ci.yml"
  - ".github/workflows/judge-devcontainer.yml"
  - ".github/workflows/showdown-arc.yml"
  - ".github/workflows/update-arcs-screenshots.yml"
  - ".devcontainer/**"
  - "scripts/verify-duel.mjs"
  - "scripts/fetch-property-receipt-commit.sh"
---

# CI checks

Use when changing a GitHub Actions job, the `npm test` entry point or where a test runs. Deployment is `pages-deployment.md`; nightly simulations are `simulation-receipts.md`; the kit package job is `frontier-kit-boundary.md`.

- `npm test` runs `scripts/verify-duel.mjs`: every `*.test.js` or `*.test.mjs` directly inside `tests/game`, `tests/match`, `tests/assets`, `prototypes/showdown`, `experiments/boot-hill-poker` and `experiments/dragon-discovery`, then the GLB structure preflight. A test anywhere else, including subfolders, runs only if a job names it, as `ci.yml` does for the review Power, Replay Room and Night Watch.
- The test job fetches full history plus the pinned engine commits behind the recorded replays and the commit the property receipt cites. A check that needs another pinned revision adds its fetch there. Without full history the scorecard cannot prove a receipt's engine is an ancestor of the build.
- Jobs check out with `persist-credentials: false` and default to `contents: read`. Only the deploy jobs of `pages.yml` and `pages-rollback.yml` get `pages: write`. A new job gets no more than it needs.
- Pass dispatch inputs, branch names and other event text to a `run:` script through `env:`, as `showdown-arc.yml` and `pages-rollback.yml` do. Never expand a `${{ }}` event value inside the script itself.
- CI uses Node 22 with `npm ci`; the README requires Node 22.18 or later. The judge devcontainer job boots `.devcontainer/` and runs its Billy check on the workflow's commit.
- A green run shows the named checks passed on that commit. It is not a browser playtest, art review or human check, and a skipped or path-filtered job proves nothing.

Checks: `node --test <changed test file>`; `npm test`; `node scripts/verify-duel.mjs --browser` when Chrome is available.

Sources: [CI workflow](../../.github/workflows/ci.yml) · [test entry point](../../scripts/verify-duel.mjs) · [devcontainer workflow](../../.github/workflows/judge-devcontainer.yml) · [router check table](../../docs/AGENT-ROUTER.md)
