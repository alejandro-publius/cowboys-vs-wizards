# One Point

A 21.20-second promotional spot for **Cowboys vs. Wizards: Showdown** and **Frontier Kit**. One camera follows the brass selection spur from Billy’s turn-seven shot to the designer’s decision. The game supplied the paintings, actor poses, typefaces, wordmark and spur texture. The numbers come from the recorded paired-seat audit. [Billy and Bone Wall](../../evidence/billy-replay.md) · [Held-out results](../../evidence/billy-seat-audit/README.md)

[Review player](https://alejandro-publius.github.io/cowboys-vs-wizards/docs/submission/one-point/) · [Landscape MP4](One_Point_Landscape.mp4) · [Portrait MP4](One_Point_Portrait.mp4) · [Production prompt (PDF)](One_Point_Prompt.pdf) · [Copyable prompt](One_Point_Prompt.md) · [English captions](One_Point.en.srt)

Both edits contain 1,272 frames at 60 fps. The landscape export is 1920 × 1080. Portrait is recomposed at 1080 × 1920. Press the player’s CC control for the transcript. The [longer judge walkthrough](../showdown-trailer.md) shows the actual game controls.

## Play the review locally

Serve this checkout and open `/docs/submission/one-point/` to play either format in the browser. The buttons switch layouts at the same point in the film.

## Re-render

Run these commands from the repo root. The renderer needs Node with the repo’s installed dependencies, Python with Pillow, NumPy, SciPy and fontTools with Brotli support, and FFmpeg with H.264 and AAC. The logical pixel art is enlarged exactly 2× at export. Each frame uses the original actors, one shared world-space curve and a moving perspective camera.

```sh
npm ci
mkdir -p .artifacts/one-point
python3 scripts/trailer/one-point/score.py \
  --voice docs/submission/one-point/One_Point_Voice.wav \
  --output .artifacts/one-point/mix.wav
python3 scripts/trailer/one-point/render.py --layout landscape \
  --audio .artifacts/one-point/mix.wav --output .artifacts/one-point/landscape.mp4
python3 scripts/trailer/one-point/render.py --layout portrait \
  --audio .artifacts/one-point/mix.wav --output .artifacts/one-point/portrait.mp4
```

Use `--frame 775 --output frame.png` with either layout to check the audit at the logical resolution. The guide narration uses Kokoro’s stock `af_heart` voice. A single continuous read was spaced at its punctuation for both edits. The score and spur sounds were synthesized for this spot. The Wizard entrance uses Showdown’s recorded Rune Cannon cue. [Voice model](https://huggingface.co/hexgrad/Kokoro-82M) · [Game sound credits](../../../assets/audio/README.md) · [Timed transcript](One_Point.en.vtt)
