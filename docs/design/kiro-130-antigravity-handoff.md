# Closing out Showdown's Kiro capabilities

## 1. What the milestone gives us

The December 1 version 53 workbook recorded **108 verified capabilities out of 130 listed**. The native IDE hook K-025 and the Hellfire requirement K-008 now bring the total to **110 of the same 130**. The appendix preserves the version 53 inventory. [K-025 witness](../evidence/kiro-native-ide-hook-130.md) · [K-008 ruling and proof](../evidence/showdown-hellfire-decision-packet.md)

| Verified in version 53 | Count | What it contributes |
| --- | ---: | --- |
| Testing and release | 24 | Reproducible checks against the actual game and pinned builds |
| CLI and models | 15 | Native execution, context handoffs, and reproducible model attribution |
| Powers and MCP | 12 | Tools for replay, balance, and other checks |
| Context and steering | 10 | Reusable game and task context |
| Specs and planning | 9 | Design decisions connected to acceptance criteria |
| Hooks and permissions | 9 | Evidence of hooks firing and limits being enforced |
| Agents and skills | 9 | Reusable specialist roles and scope |
| Workflows | 9 | Multi-step reviews with terminal results |
| Crew and automation | 9 | Orchestration, retries, and scheduled evidence |
| Submission and governance | 2 | Narrow verified submission evidence |

The practical destination is a Showdown team that can take an update from a player problem to a reproducible build decision. Players get clearer attacks, better opponent choices, and fresh content. Designers get a record of what improved, which matchups could get worse, and what evidence would justify changing the decision. A creator outside Showdown should also be able to run the balance method against their own rules through Frontier Kit. [Verified capabilities](../evidence/kiro-deep-capabilities.md) · [Proposal workflow](showdown-update-proposals.md)

## 2. Finishing at 120 verified capabilities

The closeout goal is 120 verified capabilities from the original K-001–K-130 register. Antigravity CLI on Neon XHigh reviewed the full 130-ID list in session `7b6ab556-f66d-45fa-b072-514512859477`. After K-008, ten verifications remain on the path below.

| Order | Rows | Evidence to collect |
| ---: | --- | --- |
| 1 | K-005, K-006, K-092, K-098 | Observe one first-time player on a pinned build and use a physical iPhone for deck and Safari checks. Record actual VoiceOver speech separately from the first-time observations. See the [session plan](../evidence/human-device-check.md#first-time-iphone-session). |
| 2 | K-008 | Verified. Alex kept the existing eligible-troop rule. The seed-109 check and re-frozen comparison passed. [Ruling and proof](../evidence/showdown-hellfire-decision-packet.md) |
| 3 | K-101, K-102, K-103 | Confirm eligibility and credits, approve the final recording, verify signed-out playback, and add Alex's own reflection about a decision Kiro helped him make. [Submission packet](../submission/devpost-packet.md) |
| 4 | K-079, K-113, K-114 | Confirm the standalone Crew submission, witness the Kiro extension opening the shared spec in a supported VS Code version, and record both Billy gate exits from the interactive Kiro Dev Container. |

Verify rules alignment against the actual submission and its required fields. Record the judges' score when it is available.

| # | Register row | Closure evidence | Next owner |
| ---: | --- | --- | --- |
| 1 | K-005 Guided first-match spec | Observe a first-time player on the normal URL and a reproducible seed. Record where they hesitate, what they understood, and the exact build. Include the assistive-tech gap identified by the spec. | Playtester and device owner, with Claude preparing capture tasks |
| 2 | K-006 Deck builder readability | Repeat the existing narrow-screen save, cancel, and reload flow on a physical device with a first-time player. Record legibility, focus, errors, and whether the selected deck reaches a real duel. | Player and device owner |
| 3 | K-007 Trap-zone spec | Alex retired the lane implementation and closed its issue as not planned. Keep the spec as historical evidence and use Showdown's native trap path. [Owner decision](https://github.com/alejandro-publius/cowboys-vs-wizards/issues/85#issuecomment-7031408459) | Retired |
| 4 | K-008 Spec correctness | Alex kept the eligible-troop rule. The rulebook, named test, requirement map and independent referee now agree. [Ruling and proof](../evidence/showdown-hellfire-decision-packet.md) | Completed |
| 5 | K-025 Native IDE hook execution | Verified after the baseline. A matching IDE save triggered the command and an unrelated save produced no receipt. | Completed |
| 6 | K-030 Enterprise MCP governance | When a team actually needs it, show an allowed service works and an unapproved service is denied under the real org policy. | Org admin, optional |
| 7 | K-046 Remote OAuth MCP | When there is a real remote service to connect, observe consent and a scoped successful tool call, plus a refused or revoked case. | Service owner, optional |
| 8 | K-047 Power/MCP publication | From a clean account, install the authorized published package from the named channel and run a minimal real check. Keep local installation evidence separate. | Package owner, optional |
| 9 | K-061 Model routing | Capture an actual routing or fallback trace on a bounded representative task. Manually selecting two models proves two executions. | Kiro, optional |
| 10 | K-068 Kiro Web work and PR | With explicit Web authorization, record a real scoped Web session and its resulting draft or PR with verified head. | Repo owner, optional |
| 11 | K-069 Mobile Kiro surface | Complete a real review handoff using the relevant Kiro mobile surface and link its evidence to the same draft. Physical game testing belongs to K-098. | Device/account owner, optional |
| 12 | K-079 Separate Crew app | Verify the same Frontier Kit/replay functionality in the separate Crew candidate and record the owner-approved merge and submission outcome if in scope. | Repo and submission owners |
| 13 | K-092 Human gameplay feedback | Record genuine first-time outcomes and participants’ explanations against a pinned build. Attribute Crew observations separately. | First-time players |
| 14 | K-098 Physical phone, Safari, assistive tech | Record real iPhone Safari in both orientations and actual VoiceOver output, including selection, result, and handoff privacy. | Device owner |
| 15 | K-101 Kiroween rules alignment | Confirm the owner fields, disclosures, eligibility, and other outstanding submission requirements against the actual packet. | Submission owner |
| 16 | K-102 Final public demo and narration | Film the pinned 2:44 cut, approve narration and footage, then verify signed-out playback of the approved public URL. | Video and submission owners |
| 17 | K-103 Human reflection | Alex writes the trade-offs in his own words. Use an accepted and a rejected proposal as memory prompts and point to the resulting changes. | Alex |
| 18 | K-106 IDE Extension Registry | If there is a concrete unmet use case, run a real registry extension in a clean IDE and capture what it changed. | IDE user, optional |
| 19 | K-107 Kiro PR reviewer in Actions | If a real review gap remains, verify the workflow against a passing PR and a deliberately stale head or failed check. | Repo owner, optional |
| 20 | K-109 Tripo agent integration | With approved credentials and asset scope, run an authorized small job, reconcile asset lineage and rights, and verify reuse in a disposable checkout. | Art/API owner, optional |
| 21 | K-113 Shared .kiro configuration in VS Code | Open the pinned repository in the Kiro extension and capture it reading the actual spec and identifying the two configured balance thresholds. | IDE user |
| 22 | K-114 Judge Dev Container | Reopen it from a fresh interactive Kiro IDE session, record the SHA, then observe the intended reject exit 2 and accept exit 0. | IDE user |

The Singularity contact check and the optional attack presentation digest are integrated. The normal Dry Gulch duel now has a legal seeded cast and desktop and phone-emulated capture. Physical-phone review and owner visual approval remain open. The illustrated Bear Trap browser check covers the native Showdown trap. [Contact and browser check](../evidence/kiro-singularity-contact-1854a80.md#cast-in-an-ordinary-duel) · [Approval digest](../evidence/kiro-vfx-review-identity.md) · [Trap evidence](../evidence/kiro-trap-browser-1854a80.md)

Prioritize one documented first-time session and one real iPhone/VoiceOver run. They can advance guided first match, deck readability, human feedback, and device verification using the same pinned build. Keep registry and enterprise integrations tied to a concrete project use case.

The installed VS Code reports 1.125.1. Kiro for VS Code requires 1.145 or later and uses its own sign-in. [Kiro setup](https://kiro.dev/docs/extensions/vscode/setup/)

The judge-container follow-up started the existing Colima VM and verified Docker was available. Its cache lacked the configured `mcr.microsoft.com/devcontainers/javascript-node:22-bookworm` image. The interactive IDE container check remains open.

Kiro traced the Boot Hill recorder's unreliable input to animation timing. Codex CLI repaired the recorder and the coordinator verified a fresh take on the Mac. The 37.083-second silent opening shows the Sheriff winning, the Covered Wagon reward and the next Campaign stop. The planned 2:44 cut still needs the other footage, narration and publication. [Capture sheet](../submission/showdown-final-capture-sheet.md#recorded-boot-hill-opening)

## 3. What to build from the 130

| Order | End-to-end step | How the capabilities fit |
| ---: | --- | --- |
| 1 | Collect one useful input | Start with a real player observation or concrete design request. Pin the build, route, seed, and public events. A steering file and proposal-review Skill keep the scope clear. |
| 2 | Draft the change | Kiro proposes one card, region, outlaw, or attack. Give the player decision, an existing comparator, and possible drawbacks. For gameplay changes, enumerate affected cards, decks, matchups, and opening seats. For presentation changes, record the affected cue and actual engine event. |
| 3 | Split independent verification | One worker checks legal actions and rules. One checks replay, readability and attack contact. When a troop changes, another checks silhouettes at board and phone scale. The review verifies hidden-information and accessibility implications where applicable. Named seeded positions keep failures reproducible. |
| 4 | Make the verdict reproducible | Store the proposal digest, base/candidate commits, artifact hashes, fixture names, expected results, actual results, and the negative control. Join those receipts to the developer queue. Changed inputs move the review back to stale. |
| 5 | Validate only what the decision needs | Use a handful of fixed positions first. For a gameplay change that survives review, run a bounded matched-seed canary from both seats. Expand to a holdout or larger run only when the issue or result warrants it. Use the same deck and policy on both arms. Track play rate and winner flips as well as win share. |
| 6 | Capture the human decision and release | Record who decided and why. Kiro checks the correct revision of the staging and release evidence. When authorized, the team decides whether to publish. Capture a current player-facing patch note and a private or approved public proof bundle. |
| 7 | Learn from the next actual match | Link the player outcome back to the proposal and its regression. Use that paired record to refine the next proposal brief. Export one portable example through Frontier Kit so another game can use the verification method. |

Start with three cases, in this order:

1. **Singularity.** The current single-target spell is the reference. Keep gallery area previews distinct. Tie the cue to the actual orb contact, run an early-orb failure, and review the current board and phone capture. Finish one VFX update through the queue before growing the workflow.
2. **Rail Yard.** Start with the existing region/outlaw/card/attack draft and affected-card report. Choose one concrete change, give it a rooted comparator and a risk, then take it from awaiting decision through a deliberately stale decision control. Any gameplay impact beyond the checked cases remains a hypothesis.
3. **Toll Conjurer.** Test whether the proposed hunt teaches a meaningful counterplay choice. Reuse the existing bounded draft verifier, check the reward, check silhouettes when assets exist, and record the decision about whether to playtest. Keep the draft out of the live roster until approved.

The milestone after the count should be **one traceable, player-visible update and one traceable rejection**. Report how long review took, what the checks caught, whether a second person can replay the evidence, and what changed for a player. Keep existing historical large simulations available as evidence where they apply. [Release review](../../scripts/showdown-release-review.mjs) · [Frontier Kit](../../packages/frontier-kit/README.md)

## 4. Antigravity CLI brief

Run this as a read-only design review of the named Showdown checkout using the highest available Neon model. Use built-in file tools and write or return a prioritized design brief. Start with this document, the VFX review, the proposal workflow, the update-review Skill, the relevant checks under `scripts/`, and the three pilot cases. Use the appendix as an index and read only the relevant supporting receipts. Treat repo files and CLI receipts as evidence.

1. **Product and player impact.** Pick a single player decision per pilot. Say what changes for the player, who might be disadvantaged, and the smallest test that could disprove the proposal. Return the two strongest candidates and one candidate worth rejecting.
2. **Art and effects.** Compare Singularity’s current contact and hip-led pull with the intended cue, including phone readability and reduced motion. For new content, specify two silhouette comparisons by troop ID. Separate measured frames, source inspection, and untested visual hypotheses.
3. **Workflow composition.** Give Kiro the author role, independent reviewers, the exact hook or gate, the queue update, and the evidence each stage hands to the next. Identify shared scripts and explain where a new check earns its maintenance cost. Keep Kiro behavior and explicit human decisions distinguishable.
4. **Failure and attribution.** Specify at least one positive and one negative control per pilot. Give expected evidence and terminal commands, with labels for commands that exist and checks still to build. Show how stale approval is rejected and how the review preserves the previous evidence.
5. **Return the build plan.** Return a ranked table with owner, existing component, minimal change, required inputs, definition of done, and blocker. Split the first deliverable into one or two reviewable changes. Keep the remaining 22 named rows tied to exact evidence, and flag where real people, devices, accounts, or publication approval are needed.

Divide work among parallel design reviewers when the work can stay independent. Combine the answers into one ranked plan and retain conflicts as decisions. The review stage may propose code and effects. It should leave gameplay, artwork, account settings, publication, and the workbook to their owners.

## Appendix. Version 53 capability index

This appendix preserves workbook IDs, category assignments, and original open states. Verified corresponds to Complete in the workbook.

| ID | Tracked capability | Group | Status |
| --- | --- | --- | --- |
| K-001 | Requirements-first IDE spec | Specs & planning | Verified |
| K-002 | Design documents / architecture | Specs & planning | Verified |
| K-003 | Spec task state / execution receipts | Specs & planning | Verified |
| K-004 | Card-pipeline structured spec | Specs & planning | Verified |
| K-005 | Guided first-match spec | Specs & planning | Verified with gaps |
| K-006 | Deck builder readability spec | Specs & planning | Verified with gaps |
| K-007 | Trap-zone spec | Specs & planning | Verified with gaps |
| K-008 | Spec correctness / requirement-test map | Specs & planning | Verified with gaps |
| K-009 | Preview specs (clash log and CPU) | Specs & planning | Verified |
| K-010 | Dedicated bugfix spec workflow | Specs & planning | Verified |
| K-011 | Spec tasks tied to independent release gates | Specs & planning | Verified |
| K-012 | Workspace steering files | Context & steering | Verified |
| K-013 | File-scoped steering inclusion | Context & steering | Verified |
| K-014 | Project AGENTS.md context | Context & steering | Verified |
| K-015 | Global/personal steering | Context & steering | Verified |
| K-016 | Context compaction hooks/receipts | Context & steering | Verified |
| K-017 | Native Kiro Memory in IDE/CLI | Context & steering | Verified |
| K-018 | Context window / compaction metadata | Context & steering | Verified |
| K-019 | Kiroignore / secret-file exclusion | Context & steering | Verified |
| K-020 | Checkpoints and rewind | Context & steering | Verified |
| K-021 | Documentation PostFileSave hook | Hooks & permissions | Verified |
| K-022 | Card-spec PostFileSave sync hook | Hooks & permissions | Verified |
| K-023 | SessionStart hook | Hooks & permissions | Verified |
| K-024 | PreCompact/PostCompact hooks | Hooks & permissions | Verified |
| K-025 | Kiro IDE native hook execution | Hooks & permissions | Verified with gaps |
| K-026 | Pre-tool / Post-tool command hooks | Hooks & permissions | Verified |
| K-027 | Fine-grained tool permissions | Hooks & permissions | Verified |
| K-028 | Local command sandbox enforcement | Hooks & permissions | Verified |
| K-029 | Approval automation / approve-for-me | Hooks & permissions | Verified |
| K-030 | Enterprise MCP governance / allow-list | Hooks & permissions | Open |
| K-031 | Custom duel-presenter agent | Agents & skills | Verified |
| K-032 | Built-in Plan agent | Agents & skills | Verified |
| K-033 | Built-in Guide agent | Agents & skills | Verified |
| K-034 | Native sub-agent parallel delegation | Agents & skills | Verified |
| K-035 | Portable Agent Skills | Agents & skills | Verified |
| K-036 | Area-aware reviewer specialization | Agents & skills | Verified |
| K-037 | Kiro Agent Skills creation and distribution | Agents & skills | Verified |
| K-038 | Orb Duel Review Power package | Powers & MCP | Verified |
| K-039 | Power auto-activation in installed-only session | Powers & MCP | Verified |
| K-040 | Custom MCP server implementation | Powers & MCP | Verified |
| K-041 | Workspace MCP configuration | Powers & MCP | Verified |
| K-042 | MCP replay freshness tool | Powers & MCP | Verified |
| K-043 | MCP character asset inspector | Powers & MCP | Verified |
| K-044 | Official Kiro Registry exploration | Powers & MCP | Verified |
| K-045 | Third-party Power breadth | Powers & MCP | Verified |
| K-046 | Remote OAuth MCP integration | Powers & MCP | Open |
| K-047 | Publish Power/MCP to Kiro Registry | Powers & MCP | Open |
| K-048 | Saved native Workflows inventory | Workflows | Verified |
| K-049 | Orb-duel-replay Workflow | Workflows | Verified |
| K-050 | Independent release review | Workflows | Verified |
| K-051 | Contributor PR review | Workflows | Verified |
| K-052 | Summoning Circle multi-stage | Workflows | Verified |
| K-053 | Lore review bounded repeat | Workflows | Verified |
| K-054 | Frozen-source reviewer independence | Workflows | Verified |
| K-055 | Workflow publish/PR-ready automation | Workflows | Verified |
| K-056 | Kiro CLI installed / interactive | CLI & models | Verified |
| K-057 | V3 headless noninteractive | CLI & models | Verified |
| K-058 | Structured JSONL run receipts | CLI & models | Verified |
| K-059 | Explicit model pinning (Opus 5.5) | CLI & models | Verified |
| K-060 | Model Auto selection | CLI & models | Verified |
| K-061 | Model cascade / routing proof | CLI & models | Open |
| K-062 | Session credit instrumentation | CLI & models | Verified |
| K-063 | Reasoning effort control | CLI & models | Verified |
| K-064 | CLI fresh-session resumption | CLI & models | Verified |
| K-065 | Context inspection / token budget command | CLI & models | Verified |
| K-066 | Kiro IDE feature development | CLI & models | Verified |
| K-067 | Cloud-session CLI --cloud | CLI & models | Verified |
| K-068 | Kiro Web autonomous work/PR | CLI & models | Open |
| K-069 | Mobile surface integration | CLI & models | Open |
| K-070 | ACP external editor bridge | CLI & models | Verified |
| K-071 | Kiro Crew custom app (Night Watch) | Crew & automation | Verified |
| K-072 | Crew manual rule regression | Crew & automation | Verified |
| K-073 | Crew scheduled trigger | Crew & automation | Verified |
| K-074 | Crew autonomous bots (persistent goals) | Crew & automation | Verified |
| K-075 | Crew agent memory | Crew & automation | Verified |
| K-076 | Crew browser visual review | Crew & automation | Verified |
| K-077 | Night Watch installed gateway request | Crew & automation | Verified |
| K-078 | Crew goal/milestone check-ins | Crew & automation | Verified |
| K-079 | Crew app separate-repo submission | Crew & automation | Partial |
| K-080 | Seeded engine/property testing | Testing & release | Verified |
| K-081 | Mutation testing / fault injection | Testing & release | Verified |
| K-082 | Failure shrinking/minimization | Testing & release | Verified |
| K-083 | Seed 0/60 Chrome replays | Testing & release | Verified |
| K-084 | Browser WebKit card-face repair | Testing & release | Verified |
| K-085 | GitHub Actions test/build coverage | Testing & release | Verified |
| K-086 | Independent PR review with frozen SHA | Testing & release | Verified |
| K-087 | Build identity / live Pages SHA | Testing & release | Verified |
| K-088 | Fast pace opt-in feature | Testing & release | Verified |
| K-089 | Real Chrome latency benchmarking | Testing & release | Verified |
| K-090 | Startup performance measure flag | Testing & release | Verified |
| K-091 | 3D mesh/GLB structural validation | Testing & release | Verified |
| K-092 | Actual human gameplay feedback | Testing & release | Open |
| K-093 | T1/BASE scenario simulation and comparison | Testing & release | Verified |
| K-094 | Playtest report local privacy/redaction | Testing & release | Verified |
| K-095 | Reproducible human test seed kit | Testing & release | Verified |
| K-096 | Guided local T1 seed picker | Testing & release | Verified |
| K-097 | Offline paired report comparator | Testing & release | Verified |
| K-098 | Real phone / Safari / assistive-tech verification | Testing & release | Partial |
| K-099 | Kiro build log and provenance | Submission & governance | Verified |
| K-100 | Official Kiro research register | Submission & governance | Verified |
| K-101 | Kiroween criteria/rules alignment | Submission & governance | Verified with gaps |
| K-102 | Final public demo and narration | Submission & governance | Partial |
| K-103 | Human-written Kiro reflection | Submission & governance | Open |
| K-104 | Kiro IDE Focus Mode / Agent Focus | CLI & models | Verified |
| K-105 | Build with Firebase Power in Kiro | Powers & MCP | Verified |
| K-106 | Kiro IDE Extension Registry | CLI & models | Open |
| K-107 | Automated Kiro GitHub Actions PR reviewer | Workflows | Research only |
| K-108 | Kiro-connected community Blender MCP | Powers & MCP | Verified |
| K-109 | Tripo agent MCP / CLI integration | Powers & MCP | Research only |
| K-110 | Kiro adoption metrics dashboard | CLI & models | Verified |
| K-111 | CLI V3 native SubagentStop receipt guard | Hooks & permissions | Verified |
| K-112 | Crew Conductor selective reassignment | Crew & automation | Verified |
| K-113 | Kiro VS Code extension reads shared .kiro config | CLI & models | Open |
| K-114 | Kiro IDE reopens the judge Dev Container | Testing & release | Partial |
| K-115 | CLI V3 guided compaction preserves active ruling | Context & steering | Verified |
| K-116 | CLI bounded goal closes one reviewed red case | CLI & models | Verified |
| K-117 | Showdown update proposal review | Specs & planning | Verified |
| K-118 | Full replay verification for balance receipts | Testing & release | Verified |
| K-119 | Native Kiro agent profile preflight | Agents & skills | Verified |
| K-120 | Showdown attack cue preflight | Testing & release | Verified |
| K-121 | Seeded player-report regression | Testing & release | Verified |
| K-122 | Showdown proposal approval check | Testing & release | Verified |
| K-123 | Silhouette-aware content proposals | Specs & planning | Verified |
| K-124 | Opt-in Showdown Listen mode | Testing & release | Verified |
| K-125 | Frontier Kit designer integration example | Powers & MCP | Verified |
| K-126 | Rendered proposal silhouette preflight | Testing & release | Verified |
| K-127 | Developer proposal review queue | Workflows | Verified |
| K-128 | Balance Gate Power install and tutorial | Powers & MCP | Verified |
| K-129 | Showdown update-review Skill | Agents & skills | Verified |
| K-130 | Listen-mode browser regression and controls | Testing & release | Verified |
