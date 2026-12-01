# Sprint design

Use one candidate commit across release checks. Keep native controls and historical evidence attributable to the runs that generated them. The existing [Native Kiro adoption requirements](https://github.com/alejandro-publius/cowboys-vs-wizards/blob/5a46cee1b2c0f3be31021c752bea8994a00e658b/.kiro/specs/native-kiro-adoption/requirements.md) govern native agent and Crew acceptance.

| Lane | Scope | Receipt owner |
| --- | --- | --- |
| 1 | Candidate revision, native release workflow and deployed build identity | Release coordinator and Kiro reviewer |
| 2 | Installed Orb Duel Review on matching and stale replay evidence | Kiro Power reviewer |
| 3 | Summoning Circle and Night Watch selective retry | Kiro workflow and Crew operators |
| 4 | Native trigger evidence, spec-task execution and scoped handoffs | Kiro hook reviewer |
| 5 | First-duel observations, physical device and video capture | Playtest moderator and capture operator |
| 6 | Category, source claims, approvals and submission | Alex and submission coordinator |

Record executable checks with their exits and exact input revisions. For the public build, compare GitHub Pages with the staged manifest and digest. The judge guide and submission packet should cite the same candidate and clearly date historical controls.

The sprint changes in [PR #263](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/263), Pages checkout fix in [PR #262](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/262), and Crew worker fix in [PR #256](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/256) have separate review and receipt scopes.
