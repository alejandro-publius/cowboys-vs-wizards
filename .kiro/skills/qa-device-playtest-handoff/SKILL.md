---
name: qa-device-playtest-handoff
description: Prepare a human Cowboys vs. Wizards playtest or physical device session and record what was observed. Covers the first-time iPhone Safari register (K-005, K-006, K-098), the three-player fifteen-minute Trail protocol, the five-player Dragon discovery study (KNA-13) and the Ride or Fight demo session. Use when someone asks for a real phone, Safari, VoiceOver or first-time player check, or wants a session packet and results table. Not a substitute for the session. Never simulate participants, invent quotes or operate VoiceOver.
license: MIT
compatibility: Preparation needs git and a browser. The Dragon study build needs npm ci. A local build is served on 127.0.0.1 only, so a phone session uses the published site whose build.json names the candidate. People run the session; agents prepare it and record results.
metadata:
  game: cowboys-vs-wizards
  version: "1"
  area: playtest-handoff
---

# Human playtest and device handoff

An agent prepares the packet and writes down what people report. The observations come only from people. Every row stays **pending** until a person observes it.

## 1. Pick the protocol

| Question | Protocol | Results go to |
| --- | --- | --- |
| Does it work on a physical iPhone (touch, portrait and landscape, VoiceOver selection, two-seat handoff)? | "First-time iPhone session" in `docs/evidence/human-device-check.md`, rows K-005/K-092, K-006 and K-098 | That table. Mark each row observed, blocked or skipped. |
| Can three first-time players finish Trail duels 1 to 3 in fifteen minutes? | `prototypes/showdown/PLAYTEST.md` (set up, what to say, what to watch, the line to pass) | "First-time session results" in that file, as P1, P2, P3 |
| Can a first-time player find the Dragon scouting choice in 60 seconds? | `experiments/dragon-discovery/PROTOCOL.md` (KNA-13, five participants) | The study's downloaded JSON per slot |
| Can a player explain their Ride or Fight? move? | "Three first-time players" in `docs/submission/judge-demo-script.md` | The count of independent explanations out of three |

## 2. Pin the build

- Public site: open `https://alejandro-publius.github.io/cowboys-vs-wizards/build.json` and record `commit`. Use it only if it names the candidate.
- Dragon study: run `node experiments/dragon-discovery/build.mjs` and record the printed game SHA-256. Rehearse with `?check` first; it writes only synthetic rows.
- Record date, device model, OS and browser versions, orientation, route, seed if set, and whether the participant has seen Showdown before.

## 3. Hand off

Give the facilitator the protocol's exact script, the URL with any `?seed=0`, and a fresh profile or private window per person. Ask for consent before recording a voice or screen. VoiceOver is run by the device owner on their own device; never toggle it or Safari's automation settings yourself.

## 4. Record

Use the participant's own words, keep timings, mark every hint given, and leave unobserved cells blank. Keep the Camp playtest report (Camp ledger, Playtest report, Copy report) next to each player's answers. Report the pass line exactly as the protocol states it, with the counts. Bug reports from a session go to `qa-player-bug-repro`.

## Limits

Before a session, run `qa-layout-viewports`, `qa-cross-engine-webkit` and `qa-accessibility-tree` so known defects are fixed first. Those automated runs do not satisfy any row here. Clarity, fun and physical input are judged only by these sessions.

Sources: [docs/evidence/human-device-check.md](../../../docs/evidence/human-device-check.md) · [prototypes/showdown/PLAYTEST.md](../../../prototypes/showdown/PLAYTEST.md) · [experiments/dragon-discovery/PROTOCOL.md](../../../experiments/dragon-discovery/PROTOCOL.md) · [docs/submission/judge-demo-script.md](../../../docs/submission/judge-demo-script.md)
