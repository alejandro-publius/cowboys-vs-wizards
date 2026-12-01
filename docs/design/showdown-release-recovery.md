# Showdown Pages release recovery

Use the release run ID and its full commit SHA to restore the website a successful main release actually served. Player progress lives in the browser. The save rehearsal checks whether the previous Camp can read progress written by the candidate.

## What a release keeps

The release workflow stages the candidate once and validates the staged tree with Node. It uses Chrome to rehearse the save upgrade and restore with that same candidate and the separately staged first parent of main. It writes a manifest after the checks and compares it byte for byte with the snapshot taken before them. The manifest lists all directories and each file's relative path, byte length and SHA-256. New routes are included automatically. The root HTML digest must also agree with `build.json` and the `/3d/` alias.

The build reads back the actual Pages upload and verifies every member against that manifest before deployment. The release summary gives the commit, run ID, producing attempt, root HTML digest and both immutable recovery artifact IDs. The filenames are scoped to the run, so a retry of the deploy or live verification job can use the original build. [Release workflow](../../.github/workflows/pages.yml)

| Artifact in the release run | Contents | Retention |
| --- | --- | --- |
| `github-pages` | Standard Pages delivery | Existing action default of 1 day |
| `showdown-pages.tar` | The exact `artifact.tar` read back from that delivery | 30 days requested |
| `showdown-pages.json` | Complete SHA-256 manifest of the checked tree | 30 days requested |

The two recovery downloads are raw files. Use the expiration shown by GitHub if repository retention limits shorten the window. Deleting the run or either recovery artifact also ends its availability. [Pages artifact action](https://github.com/actions/upload-pages-artifact/blob/v5/action.yml) · [Artifact upload and retention](https://github.com/actions/upload-artifact/blob/v7/README.md)

## Restore a previous release

1. In **Actions → Deploy to GitHub Pages**, open the successful main run that served the desired release. Copy the numeric ID from its run URL and the complete, lowercase 40-character commit from its summary. Confirm both recovery artifacts are available. Releases produced before this workflow need a later eligible recovery point.
2. Open **Actions → Roll back GitHub Pages → Run workflow**. Select **main**, enter the run ID in `source_run_id` and the prior commit in `expected_commit`, then run it. The operator needs repository write access. The existing `github-pages` environment applies its configured deployment rules. [Manual workflow permissions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow)
3. Wait for **verify**, **deploy** and **verify-live** to succeed. Live verification fetches `build.json`, `/index.html` and `/3d/index.html` using the prior commit and its verified HTML digest. A green preparation job alone establishes the files available for deployment. The live check establishes what Pages serves.

The equivalent production dispatch from the repository, with the two values from step 1, is:

```sh
gh workflow run pages-rollback.yml --ref main \
  -f source_run_id="$release_run_id" -f expected_commit="$prior_commit"
```

The verification job reads GitHub's release workflow ID and path, source and head repository, completed run result, main branch, event and head SHA. It checks the SHA is an ancestor of the dispatch's main commit. Only a successful push or manual release qualifies. It obtains each artifact ID through the authenticated run-scoped API and checks its raw download against GitHub's SHA-256 before reading the tar or JSON. [Run metadata](https://docs.github.com/en/rest/actions/workflow-runs#get-a-workflow-run) · [Artifact metadata](https://docs.github.com/en/rest/actions/artifacts#list-workflow-run-artifacts)

Restore requires exact archive membership, regular files, safe relative paths, matching lengths and hashes, and a matching embedded build identity. It writes verified bytes to a fresh directory. The rollback workflow reads back the new Pages upload and checks its tar against the retained manifest before deployment. A mismatch fails the job and suppresses deployment. Main releases and rollbacks share the `pages` concurrency group and let an in-progress run finish, while a release workflow dispatch on another branch tests the same upload and restore path in its own group keyed by `github.ref`. Only the deploy job gets `pages: write` and `id-token: write`. The Pages actions package and publish the verified site files. The next successful main release publishes its own site again. [Rollback workflow](../../.github/workflows/pages-rollback.yml)

If either recovery artifact is missing or expired, select another retained successful release. Rebuilding an old SHA creates a new build with a new timestamp and requires the normal release checks.

## Rehearse locally

Run from a disposable candidate checkout with its dependencies installed, Node 22.18 or newer, system tar and Chrome. The following prepares two real revisions. Each stage writes to its own checkout's `dist/`. The temporary directory holds the baseline artifact and manifest.

```sh
candidate_commit=$(git rev-parse HEAD)
prior_commit=$(git rev-parse HEAD^1)
scratch=$(mktemp -d)
git clone --quiet --shared --no-checkout . "$scratch/prior-source"
git -C "$scratch/prior-source" checkout --quiet --detach "$prior_commit"
(cd "$scratch/prior-source" && npm ci && node scripts/stage-pages.mjs --commit "$prior_commit")
node scripts/pages-release.mjs pack "$scratch/prior-source/dist/web" "$prior_commit" "$scratch/prior-release"
node scripts/stage-pages.mjs --commit "$candidate_commit"
node scripts/rehearse-pages-recovery.mjs "$scratch/prior-release" "$prior_commit" dist/web "$candidate_commit"
```

For a specific retained release, put its raw `showdown-pages.tar` and `showdown-pages.json` downloads in the prior receipt directory as `artifact.tar` and `manifest.json`, and supply its actual commit. The Mac default is the installed Google Chrome application. On Linux set `CHROME` to the native Chrome executable.

The rehearsal restores the prior tar, copies the candidate and requires two distinct commits and two different staged Camp HTML digests. Chrome visits `/cowboys-vs-wizards/graybox/` on one loopback origin in a disposable profile. Each fixture starts on a blank page. It loads the prior Camp, reloads into the candidate, changes the deck through **Build deck → Save deck**, and reloads the candidate. It then restores the prior tar again into a new directory and reloads the same URL with the candidate-written save still in browser storage. Each load checks the actual Camp build label, won Trail tiles and the full save exported by Camp.

| Starting save | Expected after candidate save and restore |
| --- | --- |
| Recorded modern v2 save, one Trail win | All three owned Covered Wagons, two in the deck. Sheriff ×5 and Billy ×6 in the deck, Sheriff ×1 in the side deck. |
| v1 Trail save, two wins and two losses, with the lane Dragon profile | Both earned Wagons and both Outriders, two Trail losses, Sheriff ×3 and Billy ×6 in the deck, Sheriff ×1 in the side deck. The v2 save survives, the original legacy keys remain byte-identical, and the inherited record keeps Captured Dragon. |

The modern fixture comes from the recorded save transfer. The legacy fixture uses the campaign-store test's v1 record and the Trail browser harness's read-only lane profile setup. [Modern save receipt](../evidence/claude-campaign-save-restore.md) · [Campaign-store cases](../../tests/game/showdown-campaign-store.test.js) · [Trail browser harness](../../scripts/browser-showdown-trail-check.mjs)

For a sandbox that blocks loopback, run the same archive transitions with the two revisions' real campaign loaders and writers, then run the negative artifact tests:

```sh
node scripts/rehearse-pages-recovery.mjs "$scratch/prior-release" "$prior_commit" dist/web "$candidate_commit" \
  --campaign-only "$scratch/prior-source"
node --test tests/assets/pages-release-recovery.test.mjs
```

## Local verification on December 1, 2026

Codex staged `a7c8abfad0f7a81e5aeee0252476f9cb296acb7b` and `25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2` in separate checkouts. Both contained 12 files. The candidate restored from its local tar with a byte-identical tree and root HTML SHA-256 `4a3771c884734e9dd526bf8fc84f55672178734c78301199bdc02e1991fb581e`. The two campaign-module runs passed all eight save checkpoints. The focused tests rejected a wrong commit, changed bytes, bad membership, links and invalid origin metadata.

The initial sandbox blocked loopback before Chrome started. A subsequent Mac run on Node 22.18.0 passed all eight Chrome checkpoints with baseline `25dfcf2afef3c03a2046ad8e79cd6f1e6aa9abf2` and candidate `6821b147c01192fa3cfce6a2a95c0c9b157fd2f3`. Both saves retained the deck edited in the candidate and kept their earned progress when Chrome reloaded the restored baseline. All eight focused archive and provenance tests also passed. The Mac run used local staged builds. The production workflows check GitHub artifact provenance and live Pages identity when they run.
