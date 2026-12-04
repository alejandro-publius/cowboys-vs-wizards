---
name: workflow-kiroween-submission
description: Check the Kiroween submission for Cowboys vs. Wizards before the December 4 deadline, by running the offline submission check and listing the human gates that only the team can close. Use when someone asks whether the entry is ready to submit, whether .kiro and the license are tracked, whether the demo, site or repository links are in place, or what still blocks the Devpost form. Not for submitting the form, publishing a video or changing the category, which only the user does.
license: MIT
compatibility: Node 22.18 or later and Git. The check makes no network request; a supplied URL is checked for form and for presence in README.md only.
metadata:
  game: cowboys-vs-wizards
  area: release
  version: "1"
---

# Submission readiness

## Automated check

`node scripts/contest-submission-check.mjs [--json] [--demo <youtube url>] [--site <https url>] [--repo <github url>]`

It checks that `.kiro/` is tracked and not ignored, untracked `.kiro` files (a warning), that every
tracked `.kiro` JSON file parses, the root MIT license, the GitHub origin, unrendered usage receipts,
and the form of any supplied link with its presence in README.md. Only automated failures set exit 1.
Human items never change the exit code. Rules: [rules check](../../../docs/submission/rules-check.md),
[official rules](https://kiroween.devpost.com/rules).

A `kiro-untracked` warning names files such as `.kiro/agents/*.json.bak`. Do not commit those; decide
with the profile owner (see workflow-kiro-agent-profiles).

## Human gates (report as pending)

From the check's `human-*` items and `.kiro/steering/goal.md`:

- The Representative submits the form by December 4, 2:00 pm Pacific. No extensions are granted.
- Each team member's 4,000 Kiro credits were requested by the December 1 deadline and redeemed by
  December 4.
- Category and bonus categories in the form. The packet names Skeleton Crew
  ([packet](../../../docs/submission/devpost-packet.md)).
- The public repository opened signed out, with `.kiro/` and LICENSE visible.
- A fresh browser finishes one duel on the site.
- The YouTube demo, watched signed out: public or unlisted as the rules allow, under three minutes,
  showing the running game and Kiro use.
- Every claim in the Kiro write-up links to a receipt.

## Related reads

- Live status: [project status](../../../docs/PROJECT-STATUS.md#current-build) and the
  [judge guide](../../../docs/JUDGE-GUIDE.md).
- `node scripts/scorecard.mjs --offline` prints the `submission-*` rows (see workflow-dec4-scorecard).

Never fill a human row from automation, and never submit, publish or choose for the user.
