---
name: spec-acceptance
description: Verify whether a Kiro feature or bugfix spec's named tests actually pass in this checkout. Use when reviewing a spec implementation, handing off a spec task, or checking a claim of requirement coverage.
---

From the checkout root, find the requested directory under `.kiro/specs`. Run
`node scripts/spec-acceptance.mjs <spec-directory-name>` there. The verifier
executes the complete test files referenced by that spec. Use a trusted checkout
and install the project's usual test dependencies first.

Read the exit status and JSON. Report the spec, passing clause count and each
blocked clause with its test location and observed outcome. An empty checks
list means the requirement lacks a recognized named test. An unobserved check
was indexed but never emitted a test result. File failures appear in `issues`
even when they occur outside the named checks. Exit 1 blocks acceptance and
exit 2 means the review could not run. Return either result to the task owner.

For a passing run, compare each acceptance condition with its cited assertion
before signing off. A passing assertion can still check the wrong behavior.
Attach the original JSON and checkout revision to the Kiro task handoff.

For an agent session assigned to accept one entire spec, launch the session
with `KIRO_REVIEW_SPEC` set to its directory name. For example,
`KIRO_REVIEW_SPEC=showdown-bounty-pipeline kiro-cli chat`. The existing
PreToolUse guard reruns that spec before a successful send_message handoff.
A failed or interrupted check blocks the success message. Error and progress
messages stay available. The ordinary release stamp is still required.
