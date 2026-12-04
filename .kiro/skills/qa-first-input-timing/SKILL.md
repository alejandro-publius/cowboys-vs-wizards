---
name: qa-first-input-timing
description: Measure how fast the Cowboys vs. Wizards Showdown graybox accepts the first player inputs in Chrome (navigation to menu, Play to Camp, Camp to duel, and the first action on Boot Hill and the Outrider turn), cold and warm, with negative controls. Use when startup, Camp, the duel screen or page weight change and someone asks whether the game got slower, or a responsiveness claim needs fresh numbers. Not a gate, not real-device performance and not a Lighthouse score.
license: MIT
compatibility: Run from the repository root after npm ci on a quiet machine, with Google Chrome at /Applications/Google Chrome.app. Uses Node's WebSocket and a loopback server. A sample takes about 4.5 s. Write receipts to .artifacts/ and keep them out of Git.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: performance
---

# First input timing (K-089, K-090)

```sh
node scripts/build-graybox.mjs --hosted
node --test tests/match/showdown-first-input.test.js
node scripts/browser-showdown-first-input.mjs --controls
node scripts/browser-showdown-first-input.mjs --samples 20 --out .artifacts/first-input.json
```

`--controls` must print `"pass": true`. It runs three disposable faults: a 300 ms delay on hand cards must show in the timing, a swallowed click must fail the action endpoint, and a transparent cover must make the harness refuse the click. If a control is not caught, the timings are not trustworthy.

## Endpoints (frozen)

Routes: `boot-hill` (`/?seed=0`) and `outrider` (`/`), both through menu, Play and Camp. Each endpoint is a predicate the in-page probe tests on every DOM mutation and animation frame: `menu`, `camp`, `duel` and `action`. Latency is the endpoint's `performance.now()` minus the `pointerdown` event's `timeStamp`, which excludes CDP and polling delay. "Frame" is the next `requestAnimationFrame` after the endpoint. Cold is a new Chrome process and profile; warm is a second navigation with storage cleared.

## Report

Per route and cache state, the median and p95 (nearest rank) with min and max, n, the page SHA-256 and build label, the Chrome version, and the load average and Chrome process count before and after. Compare builds only when both run with the same command on the same machine in the same session. Then report each difference with both values.

## Limits

These numbers are not a gate and are not comparable across machines, Chrome versions or load. Headless Chrome has no display, so there is no paint or photon time. They do not cover the illustrated 3D build, network loading, Safari or a phone. Page-load FCP, LCP, CLS and TBT on an emulated phone are in `qa-page-audit`. Profile a real bottleneck before proposing an optimization.

Sources: [docs/evidence/showdown-first-input.md](../../../docs/evidence/showdown-first-input.md) · [scripts/browser-showdown-first-input.mjs](../../../scripts/browser-showdown-first-input.mjs) · [docs/evidence/kiro-closeout-performance.md](../../../docs/evidence/kiro-closeout-performance.md)
