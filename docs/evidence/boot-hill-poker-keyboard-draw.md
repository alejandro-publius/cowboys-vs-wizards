# Drawing while a Poker card button has focus

On December 2, 2026, Kiro CLI’s Opus 5.5 worker inspected Boot Hill Poker’s first keyboard interaction at maximum effort. Session `sess_2123bd1d-966b-4545-97ec-5f7171be0f5a` identified a mismatch between the instructions and the native button controls. Codex reproduced the sequence on the published table and the patched local page in Chrome 158.0.8127.91 at 390 × 844 and 1280 × 800.

1. Open `/poker/?seed=17`, Tab to card 1, and press **3**. Card 3 is marked to toss.
2. Press **Enter**. The focused card 1 is marked as well and the hand stays open. **Space** on that button returns card 1 to Hold.
3. Press **D**. The hand finishes and the result says that exactly one card was discarded and drawn.
4. Press **Q**, then **Enter**. The same hand returns. Escape alone left the carrier disconnected in the published version.

The visible table, draw button and first-turn prompt now advertise **D**. The browser hint explains Enter and Space on a focused control. The redial prompt names an observed working key. Codex changed the copy and extended the existing Poker regression. `node --test experiments/boot-hill-poker/engine.test.mjs` passed all 11 tests, including the terminal’s piped-hand check.
