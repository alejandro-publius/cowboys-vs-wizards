---
inclusion: fileMatch
fileMatchPattern:
  - ".github/workflows/pages.yml"
  - ".github/workflows/pages-rollback.yml"
  - "scripts/stage-pages.mjs"
  - "scripts/check-pages-tree.mjs"
  - "scripts/pages-release.mjs"
  - "scripts/pages-release-origin.mjs"
  - "scripts/read-pages-artifact.mjs"
  - "scripts/rehearse-pages-recovery.mjs"
  - "scripts/pages-recovery-browser.mjs"
  - "scripts/verify-build-identity.mjs"
  - "scripts/write-build-identity.mjs"
  - "docs/design/showdown-release-recovery.md"
---

# Pages deployment verification

Use when changing how the public site is staged, checked, released or rolled back. Agents stage and check locally. Only a `pages.yml` run on `main` deploys, and a rollback is a manual dispatch by someone with write access.

- Stage the whole tree with `node scripts/stage-pages.mjs --commit <40-hex>` and check it with `node scripts/check-pages-tree.mjs --commit <40-hex>` (`--browser` adds Chrome). The check expects an exact file list, so a new route or file changes both scripts together. Nothing from the retired lane build may appear.
- `build.json` is data to compare, never code to run. A live claim needs `scripts/verify-build-identity.mjs` to fetch and hash the served `index.html`, and each `--alias` such as `3d/`, against the expected commit and digest. A matching manifest alone does not pass.
- The release records the staged tree before and after its checks and compares the two byte for byte. It then reads back the uploaded Pages artifact and verifies every member before deploying. Keep that order when editing `pages.yml`.
- Each main release rehearses a save upgrade and restore against the first parent of `main`. The previous Camp must still read what the candidate writes (`save-compatibility.md`).
- A rollback takes the source run ID and the full 40-character commit from that run's summary. It has succeeded only when `verify`, `deploy` and `verify-live` pass. A green preparation job shows which files are ready, not what Pages serves.
- Report a deployment from its run: run ID, commit and the `index.html` SHA-256 in the summary.

Checks: `node --test tests/assets/build-identity.test.mjs tests/assets/pages-release-recovery.test.mjs`; `node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"`, then `node scripts/check-pages-tree.mjs --commit "$(git rev-parse HEAD)"`.

Sources: [deploy workflow](../../.github/workflows/pages.yml) · [rollback workflow](../../.github/workflows/pages-rollback.yml) · [release recovery](../../docs/design/showdown-release-recovery.md) · [build identity check](../../scripts/verify-build-identity.mjs)
