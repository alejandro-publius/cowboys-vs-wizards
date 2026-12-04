---
name: qa-page-audit
description: Run the Lighthouse-style page audit of the Cowboys vs. Wizards graybox and /showdown/ reference page in Chrome, covering colour contrast, text under 12 px, touch targets, focus indicators, link-preview metadata, horizontal overflow, console errors and phone load timing (FCP, LCP, CLS, TBT). Use when styles, layout, metadata or page weight change, or someone asks about contrast, small text, small buttons or a Lighthouse-like score. Not a real Lighthouse score, not illustrated-route accessibility and not real-device performance.
license: MIT
compatibility: Run from the repository root after npm ci, with Node and installed Google Chrome (CHROME_PATH overrides it). Runs playwright-core through npx and writes .artifacts/page-audit/report.json.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: accessibility
---

# Page audit: contrast, targets, metadata and load

```sh
node scripts/build-graybox.mjs && node prototypes/showdown/build.mjs
npx -y -p playwright-core@1.64.1 node scripts/browser-page-audit.mjs dist/cowboys-vs-wizards-board-duel.html dist/showdown.html --out .artifacts/page-audit/report.json --perf-runs 3
```

Each page is served gzip-compressed on loopback under `/cowboys-vs-wizards/`, as Pages serves it. The graybox is walked through title, Camp, Camp with every disclosure open, Boot Hill, a picked card and the deck builder at 1440 × 900 and 390 × 844. The reference page is audited as it opens.

## What it measures

- Rules named after axe-core and Lighthouse, including `color-contrast`, `target-size` (WCAG 2.5.8, 24 px with its spacing exception), `button-name`, `link-name`, `aria-*` validity, `duplicate-id`, `heading-order`, `landmark-one-main`, `document-title`, `html-has-lang` and `meta-viewport`.
- Counted, not failed: controls under 44 px, the share of text under 12 px, minimum contrast ratio and focus stops without a visible indicator.
- Title, description, canonical, Open Graph and Twitter card tags.
- Console errors and warnings, failed requests and page errors.
- Load timing on a 412 × 823 phone with the CPU slowed four times: median FCP, LCP, CLS, TBT and load over `--perf-runs`.

## Report

The violation count and exit status (exit 1 on any violation), each violation by page, profile and screen, the per-screen counts, the timing medians and the report path. Quote the printed lines rather than a score.

## Limits

This is an independent approximation; neither axe-core nor Lighthouse runs, and the report never claims a Lighthouse score. Loopback is not network-throttled, so load numbers support comparisons on the same machine and run only. The illustrated `/` route is covered by `qa-accessibility-tree` and `qa-layout-viewports`.

Sources: [scripts/browser-page-audit.mjs](../../../scripts/browser-page-audit.mjs)
