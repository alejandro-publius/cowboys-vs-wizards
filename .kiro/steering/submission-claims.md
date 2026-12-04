---
inclusion: fileMatch
fileMatchPattern:
  - "docs/submission/**"
  - "docs/JUDGE-GUIDE.md"
  - "docs/kiro-brag-sheet.md"
  - "docs/KIRO_USAGE.md"
  - "scripts/contest-submission-check.mjs"
---

# Submission claims

Use when editing the Kiroween submission packet, the judge guide or the Kiro evidence pages. Deadlines and targets are in `goal.md`; the rules as quoted are in `docs/submission/rules-check.md`.

- Link every claim to something a judge or a tool can open: a receipt, test output, workflow run or commit. A Kiro adoption claim names its native receipt's date, build, outcome and reviewer (KNA-14).
- Keep observed results, proposed form selections and pending human checks visibly apart (JSP-2). The playtest, video, category choice and submission stay pending until a person records them.
- Leave answers that need the builder's judgment to the builder: how the apps differed, spec versus vibe coding, which steering strategy mattered most, how hooks helped. A person writes the Social Blitz post; do not draft it.
- Disclose pre-existing code and assets with their sources. Keep third-party trademarks and copyrighted music out of the video script.
- Describe each property-test finding as its evidence records it. A planted fault is a control. A real defect cites its own receipt, as the beginner bot's hidden-deck leak does under BSP-4.
- Local links must resolve in the staged checkout (JSP-4). From the README or pitch, a first-time visitor reaches a playable Saloon choice, the fifth bounty win's reward and a recorded Kiro run (JSP-1).

Checks: `node scripts/contest-submission-check.mjs` (automated items set the exit code; human items are listed for people); `node scripts/check-links.mjs`. The `dec4-scorecard.json` Stop hook reuses the same submission checks in `scripts/scorecard.mjs`.

Sources: [rules check](../../docs/submission/rules-check.md) · [judge submission requirements](../specs/judge-submission-packaging/requirements.md) · [submission packet](../../docs/submission/devpost-packet.md) · [scorecard Stop hook](../hooks/dec4-scorecard.json) · [KNA-14](../specs/native-kiro-adoption/requirements.md) · [hidden-deck leak evidence](../../docs/evidence/antigravity-issue-223-hidden-info.md)
