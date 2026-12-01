# Singularity gallery recheck

The Singularity browser check timed out on Showdown revision `232b524998db7a0789383ae0b45184c55b180b9a`. It expected two replay choices. The gallery already offers three, including a one-target preview. Codex updated the check to confirm those three choices and rebuilt the illustrated contest entry.

```sh
npm run build -- --diorama --contest
node scripts/browser-showdown-singularity.mjs dist/cowboys-vs-wizards-showdown-3d.html .artifacts/singularity-recheck
node scripts/check-showdown-attack-cues.mjs
```

Chrome 158.0.8127.89 at 1440 × 900 passed all 16 gallery assertions. The test recorded 285 post-click frames for the Sheriff replay and 330 for Skeleton and Dragon. All three Sheriffs retained three orbs during the pull and reached two together at contact, with zero partial transitions. Skeleton entered the graveyard and Dragon finished on four orbs. Both examples reached the same results with reduced motion. A repeat with `--check-reel-stop` passed all 18 assertions, including stopping the reel and returning to Singularity. The CLI timing check passed five separate combat cases and caught all four deliberate mutations.

The build label matched the revision and the HTML SHA-256 was `fe1a2ace7681985b448ab1b3fb4c3e89aeebbda073896572cb420bcb6c76ae43`. Four viewport captures record the state before and after Sheriff contact and the graveyard result in both motion modes. The new one-target choice was checked for presence. Movement and outcome assertions used the two area replays. A live-duel board comparison and phone-size visual acceptance are still open.
