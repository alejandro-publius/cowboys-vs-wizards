# Recovering from an invalid Replay Inspector link

On December 2, 2026, Codex opened the published Replay Inspector at `?deal=bad#move=3` in Chrome 158.0.8127.91. It reported an invalid seed. Importing the repository’s Billy replay then opened move 3. Pressing **Load Billy sample** cleared the board and left the address at `#move=3&source=local`. Starting on the regular sample page, importing the same file, and pressing the same control opened Billy and Bone Wall at move 23.

The focused browser regression failed on `7d3df2ba`. After the change, the failed link offered the bundled sample immediately and after a local import. Pressing the control opened Billy and Bone Wall at move 23, with the invalid deal and local-file marker removed from the URL. A valid generated deal for seed 726421019 still restored the generated recording. The focused harness also compared both complete browser traces against the historical CLI engines.

From the repository root, run `node apps/replay-inspector/build.mjs`, then `node scripts/check-pages-tree.mjs --dir dist --replay-only`.

Codex reproduced the defect, implemented the change, and operated the browser. Kiro CLI reviewed the implementation and regression in Opus 5.5 session `sess_d87a78de-43b2-4acd-9d80-3cd9ddfb99aa` at medium effort. Its review asked for confirmation of the fallback link and invalid-seed behavior. The compiled browser test exercised both.
