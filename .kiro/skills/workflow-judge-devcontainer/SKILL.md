---
name: workflow-judge-devcontainer
description: Boot the Cowboys vs. Wizards judge devcontainer and reproduce both historical Billy balance verdicts inside it, or record the Kiro IDE Reopen in Container trial for KNA-07. Use when someone asks to check the judge container, run the judge Billy check, confirm the baseline arm exits 2 and the candidate arm exits 0, or record container evidence for a judge. Not for changing the Billy proposal or the balance contract.
license: MIT
compatibility: Docker with the Dev Containers CLI (npx @devcontainers/cli) or Kiro IDE Reopen in Container. The container uses Node 22 and Python 3.12 and runs npm ci on creation. The host check needs Node 22.18 or later and a full Git clone.
metadata:
  game: cowboys-vs-wizards
  area: release
  version: "1"
---

# Judge devcontainer

Config: `.devcontainer/devcontainer.json` (Node 22 bookworm image, Python 3.12, `npm ci`, forwarded
ports 4179 and 8080). Check script: `.devcontainer/judge-billy.mjs`. CI job:
`.github/workflows/judge-devcontainer.yml`. Requirements JCS-1 and KNA-07.

## Inside the container

```sh
npx @devcontainers/cli@0.90.0 up --workspace-folder .
npx @devcontainers/cli@0.90.0 exec --workspace-folder . node .devcontainer/judge-billy.mjs "$(git rev-parse HEAD)"
```

CI pins the same CLI version, 0.90.0.

CI also checks Linux, Node 22.18 or later, Python 3.12, `npm ls --depth=0` and
`python3 proof/referee/referee.py --check-catalog prototypes/showdown/cards.csv`.

`judge-billy.mjs` verifies the recorded audit (engine `eedab93…`, protocol and CSV digests), then runs
`node scripts/billy-balance-gate.mjs --arm baseline` and `--arm candidate`:

| Arm | Billy attack | Expected exit | Verdict |
| --- | --- | --- | --- |
| baseline | 2 | 2 | RED: Cowboy 59.792%, Wizard 40.208% |
| candidate | 1 | 0 | PASS: Cowboy 51.92%, Wizard 48.08% |

It ends with "Verified both historical Billy verdicts." and exits 0. The PASS is "ready for Fable/Alex
review only"; nothing is applied to a card.

## On the host

`node .devcontainer/judge-billy.mjs "$(git rev-parse HEAD)"` runs the same comparison without a
container. It is not container evidence.

## KNA-07 trial in Kiro IDE

Open a fresh checkout, choose Reopen in Container, and run the command above in the IDE terminal. Save
the transcript, `git rev-parse HEAD` inside the container and both exits. Hosted CI and the host run are
separate receipts; neither closes the IDE trial.
