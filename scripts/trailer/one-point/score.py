"""Make the One Point review mix from an aligned voice take and Showdown's Wizard cue."""

import argparse
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parents[3]
RATE = 48000
DURATION = 21.20


def audio(path, channels):
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-ar",
            str(RATE),
            "-ac",
            str(channels),
            "-f",
            "f32le",
            "pipe:1",
        ]
    )
    return np.frombuffer(raw, dtype="<f4").reshape(-1, channels)


def make_mix(voice_file):
    n = round(DURATION * RATE)
    rng = np.random.default_rng(726421019)
    music = np.zeros((n, 2))
    effects = np.zeros_like(music)

    def add(stem, when, sample, pan=0):
        idx = round(when * RATE)
        if idx >= n:
            return
        sample = sample[: n - idx]
        stem[idx : idx + len(sample)] += sample[:, None] * np.sqrt(
            [(1 - pan) * 0.5, (1 + pan) * 0.5]
        )

    def note(when, midi, length, level, pan=0, bell=False):
        f = 440 * 2 ** ((midi - 69) / 12)
        t = np.arange(round(length * RATE)) / RATE
        h = [1, 0.33, 0.20, 0.11, 0.06] if not bell else [1, 0.22, 0.14, 0.04]
        ratios = [1, 2, 3, 4, 5] if not bell else [1, 2.002, 2.76, 4.01]
        tone = sum(
            v * np.exp(-t * (2.7 + j * 2.2)) * np.sin(2 * np.pi * f * r * t + 0.09 * j)
            for j, (r, v) in enumerate(zip(ratios, h))
        )
        tone += 0.08 * np.sin(2 * np.pi * f * 1.004 * t) * np.exp(-t * 3)
        env = np.minimum(t / 0.006, 1) * np.minimum((length - t) / 0.07, 1)
        add(music, when, tone * env * level, pan)

    def tick(when, freq, level, pan=0, length=0.12):
        t = np.arange(round(length * RATE)) / RATE
        ring = (
            np.sin(2 * np.pi * freq * t) + 0.24 * np.sin(2 * np.pi * freq * 2.76 * t)
        ) * np.exp(-t * 35)
        ring += rng.normal(0, 0.14, len(t)) * np.exp(-t * 105)
        add(effects, when, level * ring * np.minimum(t / 0.002, 1), pan)

    def heel(when, level):
        t = np.arange(round(0.23 * RATE)) / RATE
        pulse = np.sin(2 * np.pi * (47 * t + 0.85 * (1 - np.exp(-t * 32)))) * np.exp(
            -t * 21
        )
        add(music, when, pulse * np.minimum(1, t / 0.003) * level)

    # A repeating steel-string figure answers a glass fifth across the split.
    for k in range(55):
        time = k * 0.3
        root = [50, 46, 48, 50][(k // 8) % 4]
        note(
            time,
            root + [0, 7, 12, 3, 7, 12, 10, 7][k % 8],
            1.00,
            0.125 if k % 2 == 0 else 0.075,
            -0.31,
        )
        if k % 4 == 0:
            note(time, root - 12, 1.23, 0.12, -0.10)
        if k % 4 == 3:
            note(time + 0.02, root + 19, 1.12, 0.043, 0.48, bell=True)
        if 7.2 <= time < 16.5 and k % 2 == 0:
            heel(time, 0.13 if k % 4 == 0 else 0.070)
        if 7.2 <= time < 16.5 and k % 2:
            t = np.arange(3100) / RATE
            add(music, time, rng.normal(0, 0.035, len(t)) * np.exp(-t * 60), 0.39)
    for when in [0.167, 16.80]:
        heel(when, 0.43)
        for step, pitch in [(0, 1080), (0.022, 1730), (0.057, 2160)]:
            tick(when + step, pitch, 0.16)
    for when, pitch, pan in [
        (2.0, 650, -0.5),
        (2.12, 740, -0.37),
        (2.24, 825, -0.15),
        (2.36, 980, 0.14),
        (2.48, 1090, 0.30),
        (2.60, 1250, 0.46),
        (5.43, 630, -0.15),
        (5.48, 420, 0.30),
        (7.82, 887, 0.3),
        (10.21, 1010, -0.25),
        (11.43, 780, 0.28),
        (14.72, 980, 0.16),
    ]:
        tick(when, pitch, 0.11, pan)
    for when in [5.40, 7.80]:
        t = np.arange(round(0.21 * RATE)) / RATE
        hit = (
            rng.normal(0, 0.46, len(t)) * np.exp(-t * 48)
            + np.sin(2 * np.pi * 87 * t) * np.exp(-t * 29)
        ) * np.minimum(t / 0.002, 1)
        add(effects, when, hit * 0.38, -0.20)
    for pitch in [38, 50, 57, 62, 69]:
        note(
            16.80,
            pitch,
            4.38,
            0.11 if pitch <= 57 else 0.07,
            (pitch - 55) / 42,
            bell=pitch > 60,
        )
    # Only the final Wizard entrance uses the game's recorded Rune Cannon sound.
    wiz = audio(ROOT / "assets/audio/rune-cannon.mp3", 2)
    start = round(16.80 * RATE)
    effects[start : start + len(wiz)] += wiz * 0.14
    voice = audio(voice_file, 1).ravel()
    if len(voice) != n:
        raise ValueError("expected an aligned 21.20-second voice take")
    size = 480
    detector = np.sqrt(np.mean(voice.reshape(-1, size) ** 2, axis=1))
    speaking = (
        np.convolve((detector > 0.009).astype(float), np.ones(15), mode="same") > 0
    )
    duck = np.interp(
        np.arange(n), np.arange(len(speaking)) * size, np.where(speaking, 0.34, 1)
    )
    music *= duck[:, None]
    effects *= np.maximum(duck, 0.52)[:, None]
    mix = voice[:, None] * 1.05 + music * 0.49 + effects * 0.65
    mix[-round(RATE * 0.24) :] *= np.linspace(1, 0, round(RATE * 0.24))[:, None]
    return (mix * min(1, 0.88 / np.max(abs(mix)))).astype(np.float32)


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--voice", type=Path, required=True)
    args.add_argument("--output", type=Path, required=True)
    a = args.parse_args()
    with TemporaryDirectory() as tmp:
        source = Path(tmp) / "mix.wav"
        wavfile.write(str(source), RATE, make_mix(a.voice))
        target = "loudnorm=I=-14:TP=-1.7:LRA=7"
        proc = subprocess.run(
            [
                "ffmpeg",
                "-i",
                str(source),
                "-af",
                target + ":print_format=json",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            text=True,
            check=True,
        )
        values, _ = json.JSONDecoder().raw_decode(proc.stderr[proc.stderr.rfind("{") :])
        measure = ":linear=true:measured_I={input_i}:measured_TP={input_tp}:measured_LRA={input_lra}:measured_thresh={input_thresh}:offset={target_offset}".format(
            **values
        )
        finish = ",aresample=48000,apad=whole_len=1017600,atrim=end_sample=1017600,asetpts=N/SR/TB"
        subprocess.run(
            [
                "ffmpeg",
                "-v",
                "error",
                "-y",
                "-i",
                str(source),
                "-af",
                target + measure + finish,
                "-c:a",
                "pcm_s24le",
                str(a.output),
            ],
            check=True,
        )


if __name__ == "__main__":
    main()
