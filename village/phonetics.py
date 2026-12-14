"""Sample the prerecorded speech on a 60 Hz clock shared by the two players."""

from pathlib import Path
import base64, json, subprocess
import numpy as np

W = Path(__file__).parent.resolve()
CUTS = {
    "Ash": [0, 1.98, 3.69, 6.78, 8.85, 11.50],
    "Cedar": [0, 1.78, 3.31, 6.49, 8.47, 10.82],
    "Ballad": [0, 1.68, 3.21, 6.17, 8.25, 10.98],
}
ENGLISH = {
    "Claus": [0, 1.825, 3.456, 5.928, 8.243, 10.369],
    "Ember": [0, 2.50, 4.38, 6.78, 9.34, 11.31],
    "Frost": [0, 2.31, 4.18, 7.05, 9.60, 11.70],
}


def measure(file):
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-i",
            str(file),
            "-ac",
            "1",
            "-ar",
            "24000",
            "-f",
            "f32le",
            "pipe:1",
        ]
    )
    x = np.frombuffer(raw, "<f4").astype(float)
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(x, 672), 1344)[::400]
    sw = np.abs(np.fft.rfft(frames * np.hanning(1344), n=2048, axis=-1)) ** 2
    hz = np.fft.rfftfreq(2048, 1 / 24000)

    def energy(a, b):
        return np.sqrt(sw[:, (hz >= a) & (hz < b)].sum(axis=1))

    voice = energy(126, 3500)
    loud = np.clip((voice / np.quantile(voice, 0.986)) ** 0.61 - 0.036, 0, 1)
    lo, mid, hi = energy(90, 449), energy(449, 1000), energy(1050, 3400)
    front = hi / (0.09 + mid + hi + lo)
    roundness = lo / (0.1 + lo + mid)
    jaw = loud * (0.61 + mid / (0.17 + lo + mid) * 0.86)
    width = loud * (front * 1.36 - roundness * 0.77)

    def blur(a, k):
        return np.convolve(a, np.asarray(k) / np.sum(k), "same")

    data = np.array(
        [blur(jaw, [1, 3, 4, 2, 1]), blur(width, [1, 2, 4, 4, 3, 1]), blur(loud, np.hanning(21))]
    )
    return len(x) / 24000, (np.clip(data, -1, 1) * 100).round().astype(int).T.tolist()


def make(folder=W / "Voci", cuts=CUTS):
    records = []
    for take, times in cuts.items():
        mp3 = folder / (take + ".mp3")
        duration, curve = measure(mp3)
        records.append(dict(name=take, seconds=duration, cues=times + [duration], curve=curve))
    (folder / "takes.json").write_text(json.dumps(records, separators=(",", ":")))
    return records


if __name__ == "__main__":
    make()
    make(W / "Voci" / "en", ENGLISH)
