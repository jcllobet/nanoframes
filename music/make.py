import base64, json, os, subprocess, sys, threading, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

here = Path(__file__).resolve().parent
models = {30: ('google/lyria-3-clip-preview', 0.04), 60: ('google/lyria-3-pro-preview', 0.08)}
cap = float(os.environ.get('MUSIC_BUDGET_USD', '5'))

styles = [
    ('ambient-drone', 'Ambient drone', 60, 'D major', 'calm, spacious, weightless', 'warm analog pads, soft granular textures, distant felt piano notes, no drums'),
    ('minimal-piano', 'Minimal piano', 68, 'A major', 'reflective, honest, gentle', 'solo felt piano with soft sustain pedal, light room ambience, occasional high harmonic'),
    ('lofi-hiphop', 'Lo-fi hip hop', 78, 'F minor', 'relaxed, focused, warm', 'dusty boom-bap drums, mellow Rhodes chords, round bass, vinyl crackle'),
    ('neo-soul', 'Neo-soul', 84, 'E-flat major', 'smooth, confident, friendly', 'laid-back swung drums, Wurlitzer, warm fingered bass, muted guitar licks'),
    ('ambient-tech', 'Ambient tech pulse', 90, 'C minor', 'precise, modern, calm', 'soft sequenced synth arpeggio, sub pulse, crisp minimal percussion, airy pads'),
    ('jazz-lounge', 'Jazz lounge', 92, 'B-flat major', 'sophisticated, relaxed, warm', 'brushed drums, upright bass, jazz piano trio voicings, soft vibraphone'),
    ('post-rock', 'Post-rock swell', 96, 'G major', 'hopeful, expansive, emotional', 'reverb-washed clean electric guitars, building drums, warm bass, swelling pads'),
    ('cinematic-build', 'Cinematic hybrid build', 100, 'D minor', 'determined, rising, epic but controlled', 'string ostinato, low brass, taiko and hybrid percussion, pulsing synth bass, final hit'),
    ('synthwave', 'Synthwave', 105, 'A minor', 'nostalgic, driving, neon', 'gated drums, analog bass arpeggio, lush polysynth chords, bright lead synth'),
    ('afrobeat', 'Afrobeat percussion', 108, 'G minor', 'joyful, rhythmic, lively', 'interlocking hand percussion, shekere, tight drum kit, highlife guitar, horn stabs'),
    ('corporate-pop', 'Optimistic pop', 112, 'C major', 'upbeat, optimistic, clean', 'bright plucked synths, claps, punchy kick, muted electric guitar, light piano'),
    ('pizzicato-whimsy', 'Playful pizzicato', 116, 'F major', 'playful, curious, light', 'pizzicato strings, glockenspiel, woodblock, light bassoon, soft clarinet'),
    ('funk-disco', 'Funk and disco groove', 118, 'E minor', 'groovy, fun, energetic', 'four-on-the-floor drums, slap bass, wah guitar, string stabs, clavinet'),
    ('indie-folk', 'Indie folk', 120, 'G major', 'warm, human, optimistic', 'strummed acoustic guitars, stomps and claps, upright piano, tambourine, banjo'),
    ('deep-house', 'Deep house', 122, 'A-flat major', 'cool, polished, steady', 'deep kick, shuffled hats, warm organ chords, rubbery bass, soft vocal-free pads'),
    ('bossa-nova', 'Bossa nova', 126, 'D major', 'breezy, elegant, sunny', 'nylon-string guitar, light brushed drums, shaker, upright bass, flute melody'),
    ('future-bass', 'Future bass launch', 128, 'F major', 'euphoric, bright, triumphant', 'supersaw chords with sidechain, punchy drums, vocal-free chopped synth leads, risers'),
    ('trap-beat', 'Modern trap beat', 140, 'C-sharp minor', 'bold, confident, sleek', 'half-time trap drums with rolling hi-hats, 808 bass, dark bell melody, sparse pads'),
    ('chiptune', 'Chiptune', 150, 'C major', 'playful, nerdy, bouncy', '8-bit square and triangle waves, noise-channel drums, fast arpeggios'),
    ('drum-and-bass', 'Drum and bass', 172, 'F minor', 'fast, urgent, high energy', 'breakbeat drums, reese bass, atmospheric pads, short synth stabs'),
]
lengths = [(30, '30 seconds'), (60, '1 minute')]


def key():
    if os.environ.get('OPENROUTER_API_KEY'):
        return os.environ['OPENROUTER_API_KEY']
    source = os.environ.get('OPENROUTER_ENV_FILE')
    if not source:
        raise SystemExit('Set OPENROUTER_API_KEY, or OPENROUTER_ENV_FILE to a .env file that contains it')
    for line in Path(source).expanduser().read_text().splitlines():
        if line.startswith('OPENROUTER_API_KEY='):
            return line.split('=', 1)[1].strip().strip('"').strip("'")
    raise SystemExit(f'OPENROUTER_API_KEY is missing from {source}')


def prompt(style, seconds, words):
    _, name, bpm, scale, mood, instruments = style
    shape = 'a short intro, one clear section and a clean resolved ending' if seconds == 30 else 'an intro, a main section, a lift in the middle and a clean resolved ending'
    return (f'Create an instrumental {name.lower()} track that is exactly {words} long. '
            f'Tempo {bpm} BPM, key of {scale}. Mood: {mood}. Instruments: {instruments}. '
            f'Structure: {shape}; no fade-out, end on the final beat. '
            'Instrumental only: no vocals, no singing, no lyrics, no spoken words, no vocal chops. '
            'Mix it as background music for a narrated business or product video: steady, uncluttered mid-range, no sudden loud peaks.')


spent = 0.0
lock = threading.Lock()


def generate(job):
    global spent
    style, (seconds, words) = job
    name = f'{style[0]}-{seconds}s'
    target = here / f'{name}.mp3'
    if target.exists():
        return name, 'exists', None
    model, price = models[seconds]
    with lock:
        if spent + price > cap:
            return name, 'skipped: budget cap reached', None
        spent += price
    body = json.dumps({'model': model, 'messages': [{'role': 'user', 'content': prompt(style, seconds, words)}],
                       'modalities': ['text', 'audio'], 'audio': {'format': 'mp3'}, 'stream': True, 'usage': {'include': True}}).encode()
    request = urllib.request.Request('https://openrouter.ai/api/v1/chat/completions', data=body, headers={
        'Authorization': f'Bearer {token}', 'Content-Type': 'application/json', 'X-Title': 'Nanoframes music library'})
    chunks, text, usage, finish, started = [], [], None, None, time.time()
    try:
        with urllib.request.urlopen(request, timeout=600) as response:
            for raw in response:
                line = raw.decode().strip()
                if not line.startswith('data: ') or line == 'data: [DONE]':
                    continue
                event = json.loads(line[6:])
                if 'error' in event:
                    return name, f"error: {event['error'].get('message', event['error'])}", None
                usage = event.get('usage') or usage
                for choice in event.get('choices', []):
                    finish = choice.get('finish_reason') or finish
                    delta = choice.get('delta', {})
                    if delta.get('content'):
                        text.append(delta['content'])
                    audio = delta.get('audio') or {}
                    if audio.get('data'):
                        chunks.append(audio['data'])
                    if audio.get('transcript'):
                        text.append(audio['transcript'])
    except urllib.error.HTTPError as failure:
        with lock:
            spent -= price
        return name, f'HTTP {failure.code}, not charged: {failure.read().decode()[:300]}', None
    if not chunks:
        with lock:
            spent -= price
        return name, f"error: no audio in response; model said: {''.join(text).strip()[:300]!r}; finish: {finish}", None
    target.write_bytes(base64.b64decode(''.join(chunks)))
    probe = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_name,sample_rate,channels', '-of', 'json', str(target)]))
    return name, 'ok', {
        'file': target.name, 'style': style[1], 'bpm': style[2], 'key': style[3], 'mood': style[4], 'instruments': style[5],
        'requestedSeconds': seconds, 'seconds': round(float(probe['format']['duration']), 2),
        'codec': probe['streams'][0]['codec_name'], 'sampleRate': int(probe['streams'][0]['sample_rate']), 'channels': probe['streams'][0]['channels'],
        'prompt': prompt(style, seconds, words), 'modelText': ''.join(text).strip(), 'model': model,
        'costUsd': (usage or {}).get('cost'), 'generationSeconds': round(time.time() - started, 1),
    }


token = key()
only = sys.argv[1:]
jobs = [(s, l) for s in styles for l in lengths if not only or f'{s[0]}-{l[0]}s' in only]
manifest_path = here / 'manifest.json'
manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {'tracks': {}}
manifest.pop('model', None)
with ThreadPoolExecutor(4) as pool:
    for name, status, record in pool.map(generate, jobs):
        print(name, status, f"{record['seconds']}s" if record else '', flush=True)
        if record:
            manifest['tracks'][name] = record
            manifest_path.write_text(json.dumps(manifest, indent=2) + '\n')
print(f'reserved for accepted requests this run: ${spent:.2f} of ${cap:.2f} cap')
