# Frontier Kit public download verification

On December 2, 2026, the staged GitHub Pages site served the Frontier Kit npm package and a runnable Switchyard Draft starter over HTTP. The starter contains the same package bytes in its `vendor/` directory. The tests used a fresh temporary directory and an empty npm cache for each install. The guide describes the [download and install steps](../JUDGE-GUIDE.md#try-the-two-skeleton-crew-applications).

## What ran

Codex ran the existing package test and the new HTTP verifier on macOS against the working change based on [7d3df2b](https://github.com/alejandro-publius/cowboys-vs-wizards/commit/7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b).

| Delivered archive | macOS bytes | SHA-256 of the local download |
| --- | ---: | --- |
| `frontier-kit.tgz` | 16,645 | `4c0cfef8c09050d9ba07954867fae3592cd1f69a6d31cd6f669148d0dc0466e9` |
| `switchyard-draft.tgz` | 20,432 | `0fdc44c0cec325e1dd955bb2ddd7b5dd60de7de673becf490c203b5340a1399a` |

The first archive matched the independently built output of `tests/game/frontier-kit-package.test.js` byte for byte. A standalone project installed that download offline and imported the kit. A second project extracted the starter and installed its embedded package offline. Its own tests produced all three outcomes.

| Switchyard input | Tune | Holdout | CLI exit |
| --- | --- | --- | ---: |
| Both crews take the more valuable cart | Copper won 100/200 | Copper won 100/200 | 0, PASS |
| Only Copper takes the more valuable cart | Copper won 200/200 | Copper won 200/200 | 2, REJECT |
| One holdout pair removed | | Incomplete | 1, INVALID |

The verifier rejected altered bytes under the original checksums. It also rejected a starter with a freshly computed checksum after its embedded dependency was removed.

A second run on Linux used the same package, consumer and script source bytes, GNU tar 1.35, Node 24.22.3 and npm 11.19.1. macOS used bsdtar 3.5.3, Node 26.0.0 and npm 11.12.1. Both produced the same three verdicts. Repeated builds matched within each toolchain. For any published build, use its accompanying `SHA256SUMS`.

## Reproduce

From a project checkout with the standard build dependencies installed, run the following commands.

```sh
node scripts/stage-pages.mjs --commit "$(git rev-parse HEAD)"
node scripts/verify-frontier-kit-download.mjs dist/web/kit
```

For a deployed version that includes the downloads, `node scripts/verify-frontier-kit-download.mjs --live` exercises the public project URL.

## Attribution

Kiro CLI ran four independent Claude Opus 5.5 sessions at maximum effort against bounded source packets. They produced the package, starter, verifier and guide drafts. Codex integrated the drafts, included the tracked consumer modules and repository license, normalized archive metadata, and ran the checks above. A fifth Kiro session reviewed the implementation and returned ACCEPT.

| Kiro contribution | Native session |
| --- | --- |
| Package staging | `sess_96b484d0-a295-419c-a448-6fadd6d05a5d` |
| Switchyard starter | `sess_db8e7419-564d-4766-ba78-42773f887090` |
| HTTP verification | `sess_3bc61e5d-19b1-46fe-a384-d11b442872d8` |
| Judge guide | `sess_ac1f37c3-5f8c-4492-8859-4434dddcd348` |
| Implementation review | `sess_cd7c3b2a-d4a7-4539-8783-748e50e41f33` |
