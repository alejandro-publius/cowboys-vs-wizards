---
name: workflow-pages-release-prep
description: Prepare and check a Cowboys vs. Wizards GitHub Pages release candidate locally, by staging the site for an exact commit, checking the staged tree, and recording its HTML digest and build identity. Use when someone asks to stage Pages, check a release candidate before merge, verify build.json, compare the live site with a commit, check that /3d/ matches /, or prepare the facts the deploy workflow will verify. Not for running the release review workflow (see workflow-showdown-release-review) or for rolling back a deployed release (see workflow-pages-rollback).
license: MIT
compatibility: Node 22.18 or later, npm ci done, a full Git clone. The browser pass needs Google Chrome (CHROME overrides the path). The live check makes HTTPS requests to GitHub Pages. Nothing here deploys.
metadata:
  game: cowboys-vs-wizards
  area: release
  version: "1"
---

# Pages release candidate

Production staging runs in `.github/workflows/pages.yml` on pushes to `main`. Locally you stage and
check the same tree. Deploying is outside this skill.

## Stage and check

```sh
sha=$(git rev-parse HEAD)
git status --porcelain            # must be empty for a release candidate
node scripts/stage-pages.mjs --commit "$sha"
node scripts/check-pages-tree.mjs --commit "$sha"
node scripts/check-pages-tree.mjs --commit "$sha" --browser
shasum -a 256 dist/web/index.html dist/web/3d/index.html
```

On macOS the browser pass uses the installed Google Chrome. On Linux set `CHROME` to the Chrome
executable, as CI does with `CHROME="$(command -v google-chrome)"`.

- `stage-pages.mjs` deletes and rebuilds `dist/web/`, then writes `build.json` (commit, build time and
  `index.html` digest) through `scripts/write-build-identity.mjs`.
- `check-pages-tree.mjs` serves the tree under `/cowboys-vs-wizards/` and checks the exact file set,
  build identity, the `/3d/` copy, the lightweight `/graybox/`, `/showdown/`, the `/poker/` import graph
  and that no retired lane game is present. `--browser` plays the routes in a fresh Chrome profile.
- `/3d/index.html` must hash the same as `/index.html`.
- The graybox build label is the first 12 hex characters of the commit, plus `+local` when the page's
  sources were uncommitted ([K-087](../../../docs/evidence/showdown-build-identity-k087.md)). A `+local`
  page is never a release candidate.

## The live site

`node scripts/verify-build-identity.mjs --url https://alejandro-publius.github.io/cowboys-vs-wizards/ --commit <sha> --html-sha256 <digest> --alias 3d/`
fetches the live `build.json` and HTML and passes only if the manifest commit, the manifest digest and
the served bytes all equal the expected values. The caller supplies both expected values; the manifest
is data, never the source of truth (`REVIEW.md`). The deploy workflow runs this in its `verify-live` job.

## Focused tests

`node --test tests/assets/build-identity.test.mjs tests/assets/pages-release-recovery.test.mjs`

## Report

Commit, clean tree, staged `index.html` SHA-256, the check summary lines and whether `--browser` ran. A
local pass is not a deployment, and a matching HTML digest covers only `index.html` and its aliases.
