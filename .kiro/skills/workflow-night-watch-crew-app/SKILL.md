---
name: workflow-night-watch-crew-app
description: Test, install, run and schedule the Night Watch app inside Kiro Crew, and draft or publish its GitHub issues only on request. Use when someone asks to verify the Night Watch extension, install it in Kiro Crew, run a one-off evaluate receipt between two Showdown commits, set up or remove the 2 a.m. nightly check, or turn a Night Watch receipt into an issue draft. Not for the Boot Hill Cancel selective-retry job (see workflow-kiro-crew-selective-retry) or for choosing a card change.
license: MIT
compatibility: Python 3.9 or later, Node 22.18 or later and Git. Installing and scheduling need Kiro Crew 0.12.2 or later, and Crew must keep running for scheduled checks. Publishing issues needs gh signed in and an existing night-watch label.
metadata:
  game: cowboys-vs-wizards
  area: kiro-crew
  version: "1"
---

# Night Watch in Kiro Crew

Source: [apps/night-watch/README.md](../../../apps/night-watch/README.md). Run app commands from
`apps/night-watch/` unless a line says repository root.

## Verify the extension (repository root)

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s apps/night-watch/backend -p 'test_*.py' -v
node --check apps/night-watch/ui/index.mjs
```

These cover configuration bounds, thresholds and report storage. They are not a Crew installation or a
scheduled run.

## Install and run

1. `kirocrew app install "$PWD"` from `apps/night-watch/`, then enable Night Watch in Crew's Library.
   The "Trust this app alone" approval is the user's click.
2. In the app settings, give an absolute checkout path and baseline and candidate refs, then
   **Run balance check**.
3. One-off receipt that leaves saved settings alone:

   ```sh
   python3 backend/server.py evaluate --repo /path/to/checkout --candidate origin/main \
     --first-seed 0 --count 1000 --band-low 45 --band-high 55 --out receipt.json
   ```

   The receipt (`night-watch-receipt/1`) carries full SHAs, the rules blob, seed range, raw two-seat
   counts, Wilson intervals and the commands that reproduce them. The band is empty by default
   ("unconfigured"), because no design target has been approved.

## Schedule

`python3 backend/server.py schedule --time 02:00 --timezone America/Los_Angeles` registers a Crew
command job that runs Showdown mode. Verify one manual run first. Remove it with
`python3 backend/server.py schedule --remove`. The job does not fetch remote refs.

## Issues (opt-in)

- `python3 backend/server.py issues --receipt receipt.json` prints drafts only.
- `--publish` creates issues with `gh`. That posts to GitHub, so do it only when the user asks. Night
  Watch never uses the `kiro` label or a `/kiro` line, which would assign Kiro Web.

## Claims

Results describe those CPU policies and seeds. A report is a finding for Fable and Alex, not a card
change. Record the Crew job ID, trigger time and report ID as the receipt; the Crew app's existence is
not one ([maintenance checks](../../../docs/evidence/kiro-cli-maintenance-checks.md)).
