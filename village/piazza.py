"""Analyse short, isolated performances for the two outdoor residents."""

from pathlib import Path
import base64, json, subprocess
import numpy as np


def cue(path, text):
    raw = path.read_bytes()
    buf = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "24000", "-f", "f32le", "-"]
    )
    y = np.frombuffer(buf, dtype="<f4")
    fps = 60
    hop = 24000 // fps
    windows = np.lib.stride_tricks.sliding_window_view(np.pad(y, (hop, hop)), 2 * hop)[::hop]
    energy = np.sqrt(np.mean(windows**2, axis=1))
    # A voiced vowel usually opens the jaw further than a hiss or breath.
    spectrum = np.abs(np.fft.rfft(windows * np.hanning(hop * 2), axis=1)) ** 2
    voiced = spectrum[:, 3:53].sum(1) / (1.0e-6 + spectrum[:, 2:].sum(1))
    level = np.clip((np.log(np.maximum(0.001, energy)) + 4.86) / 3.41, 0, 1)
    level = level**1.25 * (0.29 + 0.71 * voiced)
    jaw = np.convolve(level, [0.114, 0.213, 0.326, 0.208, 0.105, 0.034], mode="same")
    jaw[0] = jaw[-1] = 0.0
    return dict(
        text=text,
        seconds=round(len(y) / 24000, 5),
        motion=np.rint(jaw * 255.0).clip(0, 255).astype("i").tolist(),
        clip=base64.b64encode(raw).decode("ascii"),
    )


def recordings(root):
    folder = Path(root) / "Piazza"
    texts = json.loads((folder / "lines.json").read_text())
    return {
        name: {k: cue(folder / f"{name}-{k}.mp3", t) for k, t in lines.items()}
        for name, lines in texts.items()
    }
