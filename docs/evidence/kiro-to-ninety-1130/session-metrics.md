# Kiro adoption dashboard (supplied V3 receipts only)

Receipts: 1 path(s), 1 distinct stream(s) read.
Scope: native stream metadata in the named files. Not account billing, balance or telemetry.

| Measure | Value |
| --- | --- |
| Distinct session IDs (any event) | 12 |
| Sessions with a terminal run | 12 |
| Terminal runs (runFinished + runError) | 13 |
| Successful runs (runFinished status success) | 13 |
| runError runs | 0 |
| Sessions with more than one terminal run (resume turns) | 1 |
| Duplicate turns skipped (identical content) | 0 |
| Turns without a terminal event | 0 |
| Turns with observed credits | 13 of 13 |
| Observed per-turn credits, summed | 90.226008 |
| promptTurnSummaries events (not added) | 0 |

## Outcomes

| Status | Stop reason | Runs |
| --- | --- | --- |
| success | end_turn | 13 |

## Models (per terminal run)

| Model | Runs |
| --- | --- |
| claude-opus-5.5 | 13 |

## Sessions

| Session | Runs | Successes | Credits observed |
| --- | --- | --- | --- |
| ed331447-adb0-4a51-bad8-aa2b4d321fa9 | 2 | 2 | 0.226044 (2 turns) |
| sess_144848d8-9f5c-4c86-99fd-0f162120b83e | 1 | 1 | 11.342424 (1 turn) |
| sess_2ecbef44-70e4-487b-a133-d4dc4aaa96b5 | 1 | 1 | 0.099724 (1 turn) |
| sess_60252cfb-7ae2-490a-ac73-9f90f3c74cdd | 1 | 1 | 0.099724 (1 turn) |
| sess_637bff77-ea6b-462c-9c9d-e82ba1ea83eb | 1 | 1 | 13.638037 (1 turn) |
| sess_6729cb62-c1f1-43de-80ae-e7fb0df13568 | 1 | 1 | 25.225154 (1 turn) |
| sess_7b38d706-fe69-4547-ad94-e6b4398af158 | 1 | 1 | 0.289186 (1 turn) |
| sess_81833492-6f6f-42a2-9c3b-7b1213441402 | 1 | 1 | 0.138109 (1 turn) |
| sess_8b9034af-ba9f-4dc1-b146-7eb50d5536e0 | 1 | 1 | 8.665244 (1 turn) |
| sess_97db42ab-de37-47cc-90dc-6dd709e72ef7 | 1 | 1 | 13.629054 (1 turn) |
| sess_982479a3-26c4-4425-9097-d45939ddc5ec | 1 | 1 | 12.152758 (1 turn) |
| sess_a4425bcc-af35-4a9b-8440-b5c59fafbf38 | 1 | 1 | 4.72055 (1 turn) |

## Receipts and data quality

| File | SHA-256 (12) | Terminal runs | Notes |
| --- | --- | --- | --- |
| session-metrics-input.jsonl | f5615ddde8f8 | 13 | ok |

Rules: identical files and identical turns count once; a resumed session's later turns count as extra terminal runs. Credits are summed per turn only where a `credit`-unit record was observed; other fields show `unavailable`.
