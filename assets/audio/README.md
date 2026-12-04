# Showdown combat audio

The Last Call and Rune Cannon cues come from the project's stereo audio review
exports. Each cue begins at the first animation beat, 550 ms after the start of
the review video. The cut ends with that beat, before the opponent's reply.

`twin-draw.mp3` is original synthesized stereo audio. It uses two panned
arcade transients at Billy's release times and a separate impact accent at each
visual contact. Its timing matches `TWIN_DRAW_TIMING` in the presentation code.

`deadeye.mp3` is original synthesized stereo audio. The quiet sight cue, the
single shot, and the orb impact follow `DEADEYE_TIMING` in the presentation code.

`gatling-sweep.mp3` is original synthesized stereo audio. Its wind-up, burst,
and two contact accents sync to `GATLING_SWEEP_TIMING`. One cue plays across
both damage beats.

`powder-blast.mp3` is original synthesized stereo audio. Its fuse, airborne
whistle, blast, and debris accents follow `POWDER_BLAST_TIMING`.

`lasso.mp3` is original synthesized stereo audio. The rope swirl, travelling
swish, snap, and pull follow `LASSO_TIMING`.

`bear-trap.mp3` is original synthesized stereo audio. The pressure plate click,
jaws closing, and spring rattle follow `BEAR_TRAP_TIMING`.

`shadow-skull.mp3` is original synthesized stereo audio. The summoning tones,
airborne rush, and bite follow `SHADOW_SKULL_TIMING`.

`green-pixel-cage.mp3` is original synthesized stereo audio. The staff seal,
sequential pillar locks, and cage collapse follow the Green Pixel Cage beat.

| Cue | Source export | Time range |
| --- | --- | --- |
| `last-call.mp3` | `Last_Call_Audio_Review.mp4` | 0.550–2.740 s |
| `rune-cannon.mp3` | `Rune_Cannon_Audio_Review.mp4` | 0.550–3.040 s |

Source export SHA-256 values:

- Last Call `161677737db4ef2137fd2bbf39747ec2374d742074ceb32e7d22a4c582009d40`
- Rune Cannon `fbbefd400342aeed85a1df48a45095b148b24a2ec856891fcca1016091b8c5cc`

To reproduce the cues, run this from the checkout with the review exports one
directory above it. The two fades smooth the cuts.

```sh
ffmpeg -i ../Last_Call_Audio_Review.mp4 -map 0:a:0 -vn -map_metadata -1 \
  -af 'atrim=start=0.55:end=2.74,asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st=2.15:d=0.04' \
  -c:a libmp3lame -q:a 3 assets/audio/last-call.mp3
ffmpeg -i ../Rune_Cannon_Audio_Review.mp4 -map 0:a:0 -vn -map_metadata -1 \
  -af 'atrim=start=0.55:end=3.04,asetpts=PTS-STARTPTS,afade=t=in:d=0.015,afade=t=out:st=2.45:d=0.04' \
  -c:a libmp3lame -q:a 3 assets/audio/rune-cannon.mp3
```

Boot Trick uses original synthesized boot, rattle, hiss and impact sounds.
The cue starts with Billy's first animation beat and follows the timing in
`src/ui/showdown-3d/event-positions.js`.

Scorpion Sting uses original synthesized sounds for the stomp, cracking ground,
scuttling feet, pincer snap and tail impact. Its cue follows the Ranger's
cinematic beat in the same timing file.

Canteen Shootout uses original synthesized smoke, porch creak, boot steps,
breaking wood, shot and impact sounds timed to the posse's entrance.

Buffalo Stampede uses an original synthesized rope whir, hoofbeats, herd
rumble and impact timed to the rider's turn and Sweep contact.

Dry Bones uses original synthesized wind, drying grit, a hollow impact and
the clatter of the bones falling onto the board.
