---
name: workflow-pages-rollback
description: Rehearse locally, or prepare with the owner, a rollback of the Cowboys vs. Wizards GitHub Pages site to an earlier successful main release, using its retained recovery tar and manifest. Use when someone asks how to restore a previous release, which run ID and commit a rollback needs, how to rehearse the save upgrade and restore, or how to verify a restored release. Not for staging a new candidate (see workflow-pages-release-prep).
license: MIT
compatibility: Node 22.18 or later, system tar, Google Chrome for the rehearsal and npm ci done in both revisions. Dispatching the rollback workflow deploys production and needs repository write access and the owner's authorization.
metadata:
  game: cowboys-vs-wizards
  area: release
  version: "1"
---

# Pages rollback

Authority: [release recovery design](../../../docs/design/showdown-release-recovery.md). Workflow:
`.github/workflows/pages-rollback.yml` (jobs `verify`, `deploy` and `verify-live`).

## What a rollback needs

- The numeric ID of a successful `Deploy to GitHub Pages` run on `main` and its full 40-character commit.
- Both recovery artifacts from that run, `showdown-pages.tar` and `showdown-pages.json`, still retained
  (30 days requested). Without them, pick another retained release; rebuilding an old SHA makes a new
  build with a new timestamp.

Read-only lookups are fine:
`gh run list --repo alejandro-publius/cowboys-vs-wizards --workflow pages.yml --branch main --limit 5 --json databaseId,headSha,conclusion,event`.

## Rehearse locally (no deployment)

From a disposable candidate checkout, run the block in the design's "Rehearse locally" section: clone
the first parent, stage it, `node scripts/pages-release.mjs pack ...`, stage the candidate, then
`node scripts/rehearse-pages-recovery.mjs <prior-release-dir> <prior-commit> dist/web <candidate-commit>`.
Chrome loads the prior Camp, upgrades into the candidate, saves a deck change, restores the prior tar
and reloads with the candidate-written save. Focused test:
`node --test tests/assets/pages-release-recovery.test.mjs`.

`pages-release.mjs` modes: `record TREE COMMIT MANIFEST`, `pack TREE COMMIT NEW_DIRECTORY` and
`restore TAR MANIFEST COMMIT NEW_DIRECTORY`. Restore requires exact membership, regular files, safe
relative paths, matching lengths and hashes and a matching build identity, and writes to a new directory.

## Production dispatch (owner only)

`gh workflow run pages-rollback.yml --ref main -f source_run_id=<id> -f expected_commit=<sha>` deploys.
Prepare the two values and hand the command to the owner; do not run it without explicit approval. A
green `verify` job establishes only which files would deploy. The `verify-live` job establishes what
Pages serves.
