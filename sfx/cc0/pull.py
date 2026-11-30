import array
import io
import json
import math
import subprocess
import sys
import tempfile
import urllib.request
import wave
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
RATE = 48000
CHANNELS = 2
NARRATION_DB = -20.0
BELOW_NARRATION_DB = 8.0
PEAK_TARGET = 10.0 ** (-1.0 / 20.0)
UA = 'Nanoframes/0.1 (CC0 SFX library)'


def fetch_bytes(url, referer=None):
    headers = {'User-Agent': UA}
    if referer:
        headers['Referer'] = referer
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=45) as resp:
        return resp.read()


def decode_any_to_pcm(raw_bytes, ext_hint='.bin', max_seconds=6.0):
    with tempfile.NamedTemporaryFile(suffix=ext_hint, delete=False) as src:
        src.write(raw_bytes)
        src_path = Path(src.name)
    out_path = src_path.with_name(src_path.stem + '-pcm.wav')
    try:
        subprocess.run(
            ['ffmpeg', '-v', 'error', '-y', '-i', str(src_path),
             '-t', str(max_seconds), '-ar', str(RATE), '-ac', str(CHANNELS),
             '-c:a', 'pcm_s16le', str(out_path)],
            check=True,
        )
        with wave.open(str(out_path), 'rb') as wf:
            frames = wf.readframes(wf.getnframes())
        samples = array.array('h')
        samples.frombytes(frames)
        if sys.byteorder != 'little':
            samples.byteswap()
        n = len(samples) // 2
        left = [samples[2 * i] / 32768.0 for i in range(n)]
        right = [samples[2 * i + 1] / 32768.0 for i in range(n)]
        return left, right
    finally:
        src_path.unlink(missing_ok=True)
        out_path.unlink(missing_ok=True)


def encode_wav(left, right):
    n = len(left)
    out = array.array('h', [0] * (n * 2))
    for i in range(n):
        out[2 * i] = int(round(max(-1.0, min(1.0, left[i])) * 32767.0))
        out[2 * i + 1] = int(round(max(-1.0, min(1.0, right[i])) * 32767.0))
    if sys.byteorder != 'little':
        out.byteswap()
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wf:
        wf.setnchannels(CHANNELS)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(out.tobytes())
    return buf.getvalue()


def master_and_measure(left, right):
    pole = math.exp(-2.0 * math.pi * 20.0 / RATE)
    filtered = []
    for ch in (left, right):
        y = [0.0] * len(ch)
        x1 = y1 = 0.0
        for i, x in enumerate(ch):
            v = x - x1 + pole * y1
            x1, y1, y[i] = x, v, v
        filtered.append(y)
    left, right = filtered

    peak = max((max(abs(l), abs(r)) for l, r in zip(left, right)), default=0.0)
    if peak < 1e-4:
        raise ValueError('Audio is silent')

    lead_thresh = peak * (10.0 ** (-46.0 / 20.0))
    tail_thresh = peak * (10.0 ** (-54.0 / 20.0))
    start = next((i for i in range(len(left)) if abs(left[i]) >= lead_thresh or abs(right[i]) >= lead_thresh), 0)
    end = len(left)
    while end > start + 1 and abs(left[end - 1]) < tail_thresh and abs(right[end - 1]) < tail_thresh:
        end -= 1
    start = max(0, start - int(0.002 * RATE))
    end = min(len(left), end + int(0.015 * RATE))
    left, right = left[start:end], right[start:end]

    fade_in = min(int(0.0015 * RATE), len(left))
    for i in range(fade_in):
        g = 0.5 - 0.5 * math.cos(math.pi * i / fade_in)
        left[i] *= g
        right[i] *= g
    fade_out = min(int(0.010 * RATE), len(left))
    for i in range(fade_out):
        g = i / fade_out
        left[len(left) - 1 - i] *= g
        right[len(right) - 1 - i] *= g

    peak = max(max(abs(l), abs(r)) for l, r in zip(left, right))
    scale = PEAK_TARGET / peak
    left = [x * scale for x in left]
    right = [x * scale for x in right]

    n = len(left)
    win = int(0.010 * RATE)
    loud = int(0.100 * RATE)
    powers = [0.5 * (left[i] * left[i] + right[i] * right[i]) for i in range(n)]
    env = [0.0] * n
    best = s = 0.0
    for i, p in enumerate(powers):
        s += p
        if i >= win:
            s -= powers[i - win]
        env[i] = s
        if s > best:
            best = s
    hit_idx = next((i for i, e in enumerate(env) if e >= best * 0.5), 0) - win // 2
    hit = max(0.0, hit_idx / RATE)

    loudest = 1e-12
    s = 0.0
    denom = min(loud, n)
    for i, p in enumerate(powers):
        s += p
        if i >= loud:
            s -= powers[i - loud]
        loudest = max(loudest, s / denom)
    loudest_db = 10.0 * math.log10(loudest)
    gain = min(0.85, max(0.05, 10.0 ** ((NARRATION_DB - BELOW_NARRATION_DB - loudest_db) / 20.0)))
    return encode_wav(left, right), round(n / RATE, 3), round(hit, 3), round(gain, 2)


def main():
    args = sys.argv[1:]
    force = '--force' in args
    only = {a for a in args if not a.startswith('--')}
    catalog = json.loads((HERE / 'catalog.json').read_text())
    effects = catalog['effects']
    zip_cache = {}

    def get_zip(url, referer=None, is_kenney=False):
        if url in zip_cache:
            return zip_cache[url]
        download_url = url
        if is_kenney:
            download_url = json.loads(fetch_bytes(url, referer=referer).decode())['url']
        data = fetch_bytes(download_url, referer=referer)
        zf = zipfile.ZipFile(io.BytesIO(data))
        zip_cache[url] = zf
        return zf

    manifest_path = HERE / 'manifest.json'
    manifest_effects = json.loads(manifest_path.read_text()).get('effects', {}) if manifest_path.exists() else {}
    failed = []

    for slug, meta in effects.items():
        if only and slug not in only:
            continue
        target = HERE / f'{slug}.wav'
        if target.exists() and not force and slug in manifest_effects:
            print(f'{slug:28s} exists   {manifest_effects[slug]["seconds"]}s')
            continue
        try:
            if meta.get('archiveEntry'):
                zf = get_zip(meta['url'], referer=meta.get('page'), is_kenney=(meta['source'] == 'kenney'))
                raw = zf.read(meta['archiveEntry'])
                ext = Path(meta['archiveEntry']).suffix or '.ogg'
            else:
                raw = fetch_bytes(meta['url'])
                ext = Path(meta['url'].split('?')[0]).suffix or '.mp3'
            left, right = decode_any_to_pcm(raw, ext_hint=ext)
            wav_bytes, seconds, hit, gain = master_and_measure(left, right)
            target.write_bytes(wav_bytes)
            manifest_effects[slug] = {
                'file': target.name,
                'source': meta['source'],
                'category': meta['category'],
                'use': meta['use'],
                'title': meta['title'],
                'creator': meta['creator'],
                'license': meta['license'],
                'url': meta['url'],
                'page': meta['page'],
                **({'archiveEntry': meta['archiveEntry']} if meta.get('archiveEntry') else {}),
                'seconds': seconds,
                'hit': hit,
                'gain': gain,
            }
            print(f'{slug:28s} ok       {seconds:5.3f}s hit={hit:5.3f}s gain={gain}', flush=True)
        except Exception as err:
            failed.append((slug, str(err)))
            print(f'{slug:28s} ERROR    {err}', file=sys.stderr, flush=True)

    ordered = {slug: manifest_effects[slug] for slug in effects if slug in manifest_effects}
    manifest = {
        'rate': RATE,
        'channels': CHANNELS,
        'license': 'CC0 1.0 Universal (Public Domain)',
        'usage': (
            'All files in sfx/cc0/ are verified CC0 1.0 public domain recordings/packs from Kenney, '
            'Freesound (via Openverse), OpenGameArt, and Wikimedia Commons. Place with {src, scene, at, gain}, '
            'where at = event frame − round(hit × fps).'
        ),
        'effects': ordered,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'\n{len(ordered)} CC0 effects ready in {HERE}')
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    main()
