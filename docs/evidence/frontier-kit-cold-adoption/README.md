# Using Frontier Kit from a separate consumer

Eight independent Kiro CLI sessions used Frontier Kit 0.1.0’s packaged API guide to write consumer functions. All eight submissions passed their 50 hidden fixtures. The last consumer recovered the first changed winner from cached results even when the display order differed from the package order. [Recorded responses](responses.json) · [Results by fixture](score.json)

The contracts draw on existing Switchyard Draft, Boot Hill Poker and Lantern Race code, including independent consumers that read already-finished games and balance reports. Each worker received only the installed API guide, its own contract and the standard run brief. Every worker ran Claude Opus 5.5 at maximum effort through the Kiro CLI. The completed sessions metered **59.22 credits**. [Consumer contracts](contracts.json) · [Pinned package API](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/7d3df2bab010b19debe3f9fa1952de5ba5b3ed8b/packages/frontier-kit/API.md)

| Consumer task | Hidden fixtures passed | Task result |
| --- | ---: | --- |
| Switchyard callbacks | 3/3 | Passed |
| Importing completed Poker hands | 8/8 | Passed |
| Deal generation without shared state | 5/5 | Passed |
| Choosing held-out seeds at the public limits | 8/8 | Passed |
| Classifying the process result | 10/10 | Passed |
| A preview that agrees with the balance CLI | 9/9 | Passed |
| A portable input receipt | 3/3 | Passed |
| Finding a player's first genuinely different winner | 4/4 | Passed |

## What the fixtures establish

Codex prepared the independent reference outcomes and froze the prompts and oracle hashes before any Kiro worker received a task. The npm archive installed offline in a separate consumer directory. The installed cohort API and CLI produced the reference rows and reports. A fixed, equal-ranked pair of real Poker hands supplied the tie control. Crafted boundary cases test the contract’s handling of invalid files, draws and seat skew. Their outcomes measure the validator’s decisions on constructed inputs. [Frozen inputs](freeze.json) · [Fixture builder](prepare.mjs)

A fresh QuickJS WebAssembly context evaluates each submitted function with a 32 MiB limit and a two-second execution deadline. It receives the installed JavaScript APIs and plain consumer data. The verifier keeps filesystem and network capabilities outside the VM. Eight independently written reference solutions passed all 50 planned fixtures. A deliberately incorrect implementation for each contract failed at least one. A separate wrong seat tie-breaker happened to produce identical results on the four changed-winner fixtures, which limits what that contract verifies. [Grader](grade.mjs)

Each completed contract had one independently scored response. The host supplies the public package imports as a JavaScript object and prerecords the consumer callback responses from the actual game. The score measures whether an adapter agrees with the installed library and CLI. All submitted functions in this study were written by Kiro.

## Reproduce the results

From a Git clone that includes the pinned source, run the verifier with Node, npm and Git available.

~~~sh
node docs/evidence/frontier-kit-cold-adoption/reproduce.mjs
~~~

The verifier creates a clean temporary checkout, rebuilds and installs the tarball offline, regenerates the hidden cases and checks their hashes. It installs the pinned QuickJS and esbuild scoring tools in a separate temporary directory, then compares the re-executed answers with the recorded results. The scoring step uses only the recorded answers. The recorded run used Node 26.0.0 and npm 11.12.1. [Reproduction script](reproduce.mjs)
