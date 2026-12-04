# Recorded balance verdicts

Each command re-derives a committed verdict from tracked evidence and writes nothing. Results below
were observed at commit `66eac18`.

| Command | Exit | What it says |
| --- | ---: | --- |
| `node scripts/billy-balance-gate.mjs --arm baseline` | 2 | NSB-1 RED: Cowboy 59.792%, Wizard 40.208%. NSB-2 PASS: opener distance 9.412 points |
| `node scripts/billy-balance-gate.mjs --arm candidate` | 0 | Re-derives 100,000 duels from `outcomes.csv.gz`. NSB-1 PASS: Cowboy 51.92%. NSB-2 PASS: 8.136 points, limit 10.412 |
| `node scripts/scout-ruling.mjs --verify` | 0 | Night Shift scout withheld: nearest of 76 measured edits is Sheriff health 3 to 2; scout-2 Cowboys 177/320 (55.3125%), over the ceiling. First changed game: seed 630100004, Cowboys first, turn 5 |
| `node scripts/field-trial-witness.mjs --verify` | 1 | `docs/evidence/night-shift-repair/fresh.json` is `null`: no candidate reached fresh confirmation, so there is no witness to verify |

Exit codes for `billy-balance-gate.mjs`: 0 PASS, 2 red, 1 unusable evidence. A PASS means "ready for
Fable/Alex review"; it applies nothing.

Sources: `docs/evidence/billy-seat-audit/README.md` (protocol and 100,000-duel audit),
`docs/evidence/night-shift-repair/README.md` (scout, ruling and witness),
`docs/evidence/night-shift/guard-sheriff-health-3-to-4/README.md` (the Sheriff's fourth orb failed its
separate review).

Do not run `node scripts/billy-seat-audit.mjs --verify` for a design question: it replays all 100,000
games. The `billy-seat-audit` workflow runs it with its own independent agent.
