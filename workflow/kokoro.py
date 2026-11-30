import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

root, source, target, voice = sys.argv[1:]
root = Path(root)
lines = [s.strip() for s in Path(source).read_text(encoding='utf-8').splitlines() if s.strip()]
if not lines:
    sys.exit('No spoken lines in the input file.')
model = Kokoro(str(root / 'kokoro-v1.0.onnx'), str(root / 'voices-v1.0.bin'))
if voice not in model.get_voices() or voice[0] not in 'ab':
    sys.exit('Choose an American or British English voice: ' + ', '.join(v for v in sorted(model.get_voices()) if v[0] in 'ab'))
lang = 'en-gb' if voice.startswith('b') else 'en-us'
with sf.SoundFile(target, mode='w', samplerate=24000, channels=1, subtype='PCM_16') as wav:
    for index, line in enumerate(lines):
        samples, rate = model.create(line, voice=voice, lang=lang)
        if rate != wav.samplerate or not len(samples):
            sys.exit(f'Invalid audio from Kokoro for line {index + 1}.')
        if index:
            wav.write(np.zeros(rate // 5, dtype=np.float32))
        wav.write(samples)
