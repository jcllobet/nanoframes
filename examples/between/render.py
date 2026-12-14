import math
import shutil
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

source = Path(__file__).resolve().parent
root = source.parents[1]
rate = 48000
samples = [0.0] * (14 * rate)


def note(start, pitch, length, volume):
    frequency = 440 * 2 ** ((pitch - 69) / 12)
    for i in range(int(length * rate)):
        t = i / rate
        phase = math.tau * frequency * t
        tone = math.sin(phase + 1.7 * math.sin(phase * 2) * math.exp(-45 * t))
        envelope = min(1, t * 280) * (1 - t / length) ** 3
        samples[round(start * rate) + i] += volume * tone * envelope


def score(path):
    note(0, 50, 2.5, .25)
    note(.12, 69, 1.9, .09)
    for i, key in enumerate([50, 57, 62, 64, 66, 69, 73, 74, 78, 81, 85, 86]):
        note(1.48 + i * .082, key, .55, .096)
        note(3.55 + i * .105, key - 12, .39, .16)
    note(5.2, 38, 2.2, .31)
    note(6.12, 69, 1.3, .15)
    note(7.12, 73, 1.3, .15)
    for i, key in enumerate([38, 45, 54, 61, 64, 69, 74]):
        note(8.35 + i * .14, key, 3.75, .185 - .014 * i)
    note(11.57, 62, 2.26, .21)
    with wave.open(str(path), 'wb') as audio:
        audio.setparams((1, 2, rate, 0, 'NONE', ''))
        audio.writeframes(struct.pack(f'<{len(samples)}h', *(round(s * 32767) for s in samples)))


with tempfile.TemporaryDirectory() as work:
    scene = Path(work) / 'index.html'
    sound = Path(work) / 'score.wav'
    film = source.parent / 'eclipse.mp4'
    shutil.copyfile(source / 'index.html', scene)
    subprocess.run([root / 'sheet', film, scene.with_name('sheet.png')], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-i', film, '-vf', r'select=eq(n\,60)',
                    '-frames:v', '1', scene.with_name('60.png')], check=True)
    score(sound)
    subprocess.run([root / 'render', '-a', sound, '30', sys.argv[1], 'node',
                    root / 'browser/frames.mjs', scene, '1920x1080', '0:420'], check=True)
