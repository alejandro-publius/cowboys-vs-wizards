# Boot Hill by keyboard

Kiro CLI 3.7.1, using Claude Opus 5.5, wrote the interaction spec, updated the duel controls and authored a Chrome regression. Codex ran the new check against the original and revised illustrated builds. The native CLI session ID and browser outcomes are in the [run receipt](kiro-boot-hill-keyboard.json).

On the original build at `d06c1d1`, playing a card rewrote the turn announcement even though the same player still had the turn. The new check caught that on the first play. On the revised build a target is identified by faction and slot, and cancelling returns focus to the attacker without repeating the last combat event.

On seed 0, the browser used **Camp → Play Boot Hill**, inspected the opening hand, played 11 cards and made 15 attacks. Escape and Cancel both restored focus. The status region reported “You win: the Wizard Base fell.” Back at Camp, the saved win opened Raven Roost. All six focused checks and all eight existing first-match checks passed. The focused run also checked a pointer attack and the public Wizard hand count. These results cover Chrome keyboard input, DOM updates and the browser accessibility tree.

From the repository root:

```sh
node scripts/build-graybox.mjs --diorama --contest
node scripts/browser-showdown-play-by-ear-check.mjs dist/cowboys-vs-wizards-showdown-3d.html
```

[Interaction requirements](../../.kiro/specs/showdown-play-by-ear/requirements.md)
