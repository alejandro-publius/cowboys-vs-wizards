# Sprint tasks

- [ ] 1. Pin and verify the release candidate (DSC-1, DSC-2, DSC-3)
  - Record the approved commit and the staged `dist/web/build.json`. Run the saved independent release review on that commit. Verify the deployed commit and HTML digest, including `/3d/`, using `scripts/verify-build-identity.mjs`.
  - Evidence requires the native workflow ID, its terminal results, and a signed-out check of the served Pages build. Use the [native release review instructions](../../../docs/evidence/showdown-native-release-workflow.md).
- [ ] 2. Verify the installed Power for the final candidate (DSC-1, DSC-2, DSC-3)
  - Bind the installed Orb Duel Review to the selected checkout. Run the matching replay and a deliberately stale control. Capture the installed version, candidate commit, engine fingerprint, tool verdicts, and the independent replay result.
  - Use the [installed Power evidence](../../../docs/evidence/showdown-installed-power.md) to distinguish earlier proofs from the candidate run.
- [ ] 3. Close native workflow and Crew retry evidence (DSC-1, DSC-2)
  - Record a native Summoning Circle run with a named accepted or refused result on the selected inputs. Follow the scoped retry recipe in [PR #256](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/256).
  - The native retry receipt identifies the stale candidate, the one replacement worker, the corrected worker digest and the unchanged baseline receipt. A scheduled repeat has its own trigger receipt and matching result.
- [ ] 4. Close native hook and task receipts (DSC-1, DSC-2)
  - For each configured lifecycle phase, attach a native dispatch receipt naming the client and the actual action. Keep IDE, CLI and manual fixtures labelled. Use the updated receipt table in [PR #263](https://github.com/alejandro-publius/cowboys-vs-wizards/pull/263).
  - Keep file deletion open until a real file-tool deletion produces a `PostFileDelete` receipt. Link the exact-revision verifier and the shell guard’s demonstrated outcomes.
- [ ] 5. Capture first-duel and device evidence (DSC-1, DSC-3, DSC-4)
  - Record the tested build, actual first-time-player observations, and physical iPhone Safari results. Use the existing [device record](../../../docs/evidence/human-device-check.md).
  - Capture the final walkthrough on the chosen build with captions and evidence of the actual Kiro workflow. Keep approval and public playback verification open until observed.
- [ ] 6. Close the submission packet (DSC-1, DSC-3, DSC-4)
  - Record Alex’s confirmed category and align the README and [Devpost packet](../../../docs/submission/devpost-packet.md). Reconcile attributions, claims and public links against their receipts.
  - Verify the approved public video and final game and repo links signed out. Record Alex’s approval before submission.
