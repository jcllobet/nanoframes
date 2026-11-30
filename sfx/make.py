import array
import json
import math
import os
import sys
import threading
import time
import urllib.error
import urllib.request
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
MODEL = 'eleven_text_to_sound_v3'
RATE = 48000
CHANNELS = 2
NARRATION_DB = -20.0
BELOW_NARRATION_DB = 8.0
PEAK_TARGET = 10.0 ** (-1.0 / 20.0)

DRY = 'Isolated clean studio UI sound effect, dry, crisp, zero background noise, no music, no speech.'
FOLEY = 'Isolated close-mic studio foley sound effect, crisp and realistic, zero room noise, no music, no speech.'
CINEMA = 'Clean modern studio sound design effect, polished and punchy, zero background noise, no music, no speech.'

# (slug, category, use, seconds, influence, one_shot, prompt)
EFFECTS = [
    # iPhone / iOS & Messaging
    ('imessage-sent', 'iPhone', 'Upward airy pop-swoosh for sending a text or chat message.',
     0.7, 0.65, False,
     f'Modern smartphone sent message sound, quick upward airy swoosh ending in a soft bright bubble pop, sleek iOS style. {DRY}'),
    ('imessage-received', 'iPhone', 'Warm rounded incoming bubble pop for a received message.',
     0.7, 0.65, False,
     f'Modern smartphone incoming text message sound, single warm rounded glassy bubble bloop pop, friendly and subtle iOS style. {DRY}'),
    ('iphone-notification', 'iPhone', 'Iconic three-note ascending glass-marimba smartphone alert.',
     1.3, 0.6, False,
     f'Crisp modern smartphone notification alert, three short ascending bright glass marimba notes, clean and iconic iOS style. {DRY}'),
    ('iphone-tap', 'iPhone', 'Soft tactile finger tap on smooth smartphone glass.',
     0.5, 0.7, True,
     f'Single gentle fingertip tap on smooth smartphone glass screen, soft tactile muted touch sound. {FOLEY}'),
    ('iphone-key-tap', 'iPhone', 'Single crisp iOS touchscreen keyboard tap.',
     0.5, 0.7, True,
     f'Single crisp soft smartphone touchscreen keyboard tap click, tiny muted wooden-plastic micro-click like typing on an iPhone. {DRY}'),
    ('iphone-typing', 'iPhone', 'Short burst of quick smartphone touchscreen typing.',
     1.5, 0.6, False,
     f'Short rapid burst of smartphone touchscreen keyboard taps, crisp soft iOS typing clicks at natural texting rhythm for about one and a half seconds. {DRY}'),
    ('iphone-lock', 'iPhone', 'Crisp smartphone screen lock click-latch.',
     0.5, 0.7, True,
     f'Single crisp smartphone screen lock sound, tight precise miniature mechanical latch click snap like locking an iPhone. {DRY}'),
    ('iphone-unlock', 'iPhone', 'Subtle upward click-release for unlocking a phone or app.',
     0.6, 0.65, True,
     f'Subtle smartphone unlock sound, soft crisp micro-click with a tiny bright upward glass release. {DRY}'),
    ('faceid-success', 'iPhone', 'Silky rising two-note biometric authentication chime.',
     0.8, 0.65, False,
     f'Modern biometric face unlock confirmation chime, silky fast rising two-note crystalline glass tone, subtle and reassuring. {DRY}'),
    ('pay-success', 'iPhone', 'Bright double-ding contactless payment confirmation.',
     1.1, 0.65, False,
     f'Iconic contactless mobile payment success chime, two pure bright ascending crystalline glass bell dings, crisp Apple Pay style confirmation. {DRY}'),
    ('pull-refresh', 'iPhone', 'Elastic bubble pop-release for pull-to-refresh snapping back.',
     0.6, 0.65, True,
     f'Mobile app pull-to-refresh snap sound, subtle elastic stretch releasing into a light crisp water-drop pop. {DRY}'),
    ('picker-tick', 'iPhone', 'Ultra-short haptic scroll wheel tick for dials and pickers.',
     0.5, 0.75, True,
     f'One single crisp tiny watch-crown notch snap, ultra-short 15 millisecond dry precision micro-click, solitary transient. {DRY}'),
    ('switch-on', 'iPhone', 'Tactile UI toggle switch flicking ON.',
     0.5, 0.65, True,
     f'Clean modern UI toggle switch turning ON, crisp soft mechanical click with a tiny upward pitch pop. {DRY}'),
    ('switch-off', 'iPhone', 'Tactile UI toggle switch flicking OFF.',
     0.5, 0.65, True,
     f'Clean modern UI toggle switch turning OFF, crisp soft mechanical click with a tiny downward muted drop. {DRY}'),

    # Mac & Desktop Apps
    ('mac-click', 'Mac', 'Crisp MacBook trackpad or mouse single click.',
     0.5, 0.75, True,
     f'ONLY ONE single crisp Apple MacBook trackpad click right at the start followed immediately by silence, tight dry tactile click. {FOLEY}'),
    ('mac-double-click', 'Mac', 'Fast crisp desktop mouse double-click.',
     0.5, 0.75, False,
     f'EXACTLY two crisp desktop mouse button clicks in quick succession (click-click) then total silence, clean close-mic studio recording. {FOLEY}'),
    ('mac-hover', 'Mac', 'Ultra-subtle UI hover or menu-item focus micro-tick.',
     0.5, 0.75, True,
     f'One single ultra-short soft muted fingertip tap on matte plastic, tiny 25 millisecond minimal tactile pip, solitary transient. {DRY}'),
    ('window-open', 'Mac', 'Smooth airy upward zoom-pop as an app or window opens.',
     0.7, 0.6, False,
     f'Modern desktop app window opening sound, smooth quick airy upward whoosh-pop with a subtle warm glassy bloom. {DRY}'),
    ('window-hide', 'Mac', 'Soft downward swoop for minimizing or hiding an app window.',
     0.7, 0.6, False,
     f'Modern desktop window minimizing and hiding into the dock, soft quick downward airy swoop-suck, sleek and understated macOS style. {DRY}'),
    ('window-close', 'Mac', 'Muted snap-dismiss for closing a window, tab, or modal.',
     0.5, 0.65, True,
     f'Clean desktop window or modal dismissing sound, single short muted soft downward snap-thump, subtle UI close. {DRY}'),
    ('app-switch', 'Mac', 'Fast lateral air flick for Cmd+Tab or switching tabs and spaces.',
     0.55, 0.65, False,
     f'Fast crisp lateral air flick for switching desktop apps or workspace tabs, sleek short soft swoosh. {DRY}'),
    ('drag-pickup', 'Mac', 'Soft airy upward micro-pop for picking up a draggable item.',
     0.5, 0.75, True,
     f'ONLY ONE short crisp soft upward UI bubble lift pop right at the start lasting 80 milliseconds then silence, picking up a draggable card. {DRY}'),
    ('drag-drop', 'Mac', 'Clean magnetic snap-thud for dropping an item into place.',
     0.5, 0.65, True,
     f'Single clean tactile UI drop sound, soft damped magnetic snap thud as a file or card lands cleanly in a folder. {DRY}'),
    ('trash-empty', 'Mac', 'Crisp paper-crumple sweep for emptying trash or deleting files.',
     1.1, 0.65, False,
     f'Classic desktop empty trash sound, brief crisp dry paper crumpling and quick rustle sweep. {FOLEY}'),
    ('mac-alert', 'Mac', 'Calm single desktop glass alert ping.',
     1.0, 0.6, False,
     f'Clean macOS-style desktop glass alert sound, single warm pure resonant crystal harmonic chime, calm and unmistakable. {DRY}'),
    ('airdrop-chime', 'Mac', 'Sleek shimmering rising triad for AirDrop or wireless file arrival.',
     1.2, 0.6, False,
     f'Sleek modern wireless file transfer arrival chime, airy shimmering fast ascending glass chord triad, polished Apple style. {DRY}'),
    ('slack-knock', 'Mac', 'Playful crisp three-tap wooden marimba chat notification.',
     0.7, 0.65, False,
     f'Modern workspace chat notification sound, crisp light three-tap wooden marimba brush-knock, friendly and punchy. {DRY}'),
    ('volume-pop', 'Mac', 'Classic rounded woody bubble-bloop for volume or slider steps.',
     0.5, 0.7, True,
     f'Classic macOS volume step feedback pop, single short warm rounded hollow woody bubble bloop. {DRY}'),
    ('key-press', 'Mac', 'Single tactile laptop or mechanical keystroke, down and up.',
     0.5, 0.7, True,
     f'Single crisp laptop scissor-switch keyboard key press and release, tight clean close-mic keystroke. {FOLEY}'),
    ('typing', 'Mac', 'About 1.5 seconds of crisp laptop keyboard typing.',
     1.6, 0.6, False,
     f'Natural short burst of crisp modern laptop keyboard typing at steady speed for about one and a half seconds. {FOLEY}'),

    # Core Interface, Data & Feedback (preserves all existing names)
    ('click', 'Interface', 'Crisp universal UI button click.',
     0.5, 0.75, True,
     f'ONLY ONE single crisp sharp modern software UI button click right at the start lasting 35 milliseconds then complete silence. {DRY}'),
    ('click-soft', 'Interface', 'Muted soft tap for selections and quiet confirmations.',
     0.5, 0.7, True,
     f'Single soft muted gentle UI selection click, low-key warm tactile tap. {DRY}'),
    ('tap', 'Interface', 'Clean finger tap on glass for touch interfaces.',
     0.5, 0.7, True,
     f'Single clean light finger tap on glass touchscreen, crisp subtle resonance. {FOLEY}'),
    ('toggle', 'Interface', 'Switch flipping on: crisp click with a short rising tone.',
     0.5, 0.65, True,
     f'Single tactile UI toggle switch flipping on, clean click paired with a subtle short rising harmonic pip. {DRY}'),
    ('pop', 'Interface', 'Glossy bubble pop for an item, badge, or tooltip appearing.',
     0.5, 0.7, True,
     f'Single crisp modern glossy bubble pop for a UI badge or callout appearing on screen, clean and punchy. {DRY}'),
    ('pop-soft', 'Interface', 'Gentle muted pop for secondary chips or dots landing.',
     0.5, 0.75, True,
     f'ONLY ONE gentle soft rounded hollow UI bubble pop lasting 90 milliseconds then complete silence, subtle muted pop for a small badge appearing. {DRY}'),
    ('tick', 'Data', 'Tiny crisp pitched tick for animated counters and step markers.',
     0.5, 0.75, True,
     f'One single crisp bright miniature wooden pen-click snap, solitary ultra-short 15 millisecond high percussive tick, no echo. {DRY}'),
    ('shutter', 'Interface', 'Crisp camera shutter snap for screenshots and captured moments.',
     0.6, 0.7, False,
     f'Crisp realistic modern camera shutter click and snap for taking a screenshot or photo. {FOLEY}'),
    ('chime', 'Feedback', 'Warm two-note melodic bell chime for success or a completed step.',
     1.6, 0.55, False,
     f'Warm modern two-note ascending melodic glass bell chime for task completion and success, clean bright sustain. {DRY}'),
    ('ping', 'Feedback', 'Single clear bell ping for attention or a highlighted metric.',
     1.3, 0.6, False,
     f'Single clear pure crystalline harmonic bell ping to highlight an important metric or data point. {DRY}'),
    ('notification', 'Feedback', 'Three ascending marimba notes for a message or alert arriving.',
     1.3, 0.6, False,
     f'Clean modern app notification chime, three crisp ascending warm marimba and glass notes, polished and friendly. {DRY}'),
    ('error', 'Feedback', 'Two soft low descending tones for a wrong step or failed action.',
     0.7, 0.65, False,
     f'Modern subtle software UI error sound, two short low descending muted wooden-synth rejection bonks, unmistakable but not harsh. {DRY}'),

    # Transitions & Motion
    ('whoosh', 'Transition', 'Medium silky air pass for a scene change or sliding panel. Align hit to cut.',
     1.0, 0.55, False,
     f'Smooth modern motion graphics medium air whoosh transition, silky breathy stereo sweep building cleanly to a centered peak and fading smoothly. {CINEMA}'),
    ('whoosh-short', 'Transition', 'Quick snappy air pass for a card, chip, or label entering.',
     0.6, 0.6, False,
     f'Quick tight snappy short air whoosh for a UI card or graphic darting into frame, clean and modern. {CINEMA}'),
    ('whoosh-deep', 'Transition', 'Heavy cinematic air pass with deep low body for a title or big reveal.',
     2.0, 0.5, False,
     f'Heavy cinematic deep whoosh transition with rich low sub air body sweeping smoothly across stereo field into a dramatic peak. {CINEMA}'),
    ('whip', 'Transition', 'Fast punchy whip-pan swoosh for energetic quick cuts.',
     0.55, 0.6, False,
     f'Fast punchy whip pan camera transition swoosh, tight crisp high-energy air snap for quick video edits. {CINEMA}'),
    ('swipe', 'Transition', 'Fast bright flick for a phone swipe or page change.',
     0.55, 0.6, False,
     f'Fast bright airy swipe flick sound for swiping a smartphone screen or flipping a UI card, sleek and light. {DRY}'),
    ('slide', 'Motion', 'Soft paper-like friction for a card or sheet sliding on a surface.',
     0.7, 0.6, False,
     f'Soft smooth matte paper card sliding gently across a clean wooden desk surface, subtle crisp friction. {FOLEY}'),
    ('page-flip', 'Motion', 'Crisp single paper page turn or card flip.',
     0.7, 0.65, False,
     f'Single crisp realistic paper page flip turn, clean close-mic studio paper foley. {FOLEY}'),
    ('thud', 'Motion', 'Soft damped low landing for a card or panel settling into place.',
     0.6, 0.65, True,
     f'Single soft damped low tactile thud as a sleek UI card or heavy paper panel settles firmly into place. {CINEMA}'),
    ('reverse-cymbal', 'Transition', 'Reversed airy shimmer swell rising cleanly into a cut.',
     1.8, 0.55, False,
     f'Clean reversed metallic cymbal shimmer swell rising smoothly in volume and brightness to a crisp abrupt cut point at the end. {CINEMA}'),

    # Accents, Impacts & Builds
    ('sparkle', 'Accent', 'Shimmering high glass bell cascade for an AI highlight or reveal.',
     1.5, 0.55, False,
     f'Delicate crystalline sparkle shimmer cascade of tiny high glass bells and soft airy chimes for a magical product reveal. {CINEMA}'),
    ('reveal', 'Accent', 'Ethereal shimmer swelling into a warm harmonic reveal hit.',
     2.2, 0.55, False,
     f'Modern tech product reveal sound, ethereal shimmering airy swell rising smoothly into a clean warm harmonic glass and soft bass hit. {CINEMA}'),
    ('impact', 'Accent', 'Deep cinematic bass impact hit for a title, logo, or decisive metric.',
     2.0, 0.55, False,
     f'Deep punchy modern cinematic bass impact hit, tight clean transient slam followed by a smooth resonant sub-bass decay. {CINEMA}'),
    ('sub-drop', 'Accent', 'Deep pitch-diving cinematic sub-bass drop for hero landings.',
     1.8, 0.55, False,
     f'Clean deep cinematic sub-bass drop, smooth powerful low-frequency pitch dive descending cleanly for a dramatic headline landing. {CINEMA}'),
    ('riser', 'Build', '2.5-second modern tension riser building cleanly to a climax hit.',
     2.5, 0.55, False,
     f'Modern clean motion graphics tension riser lasting two and a half seconds, filtered air and subtle synth shimmer rising steadily in pitch and intensity to a tight climax at the end. {CINEMA}'),
    ('riser-long', 'Build', '6-second cinematic tension build rising smoothly to a reveal peak.',
     6.0, 0.5, False,
     f'Six-second cinematic tension riser build, smooth airy sweep and subtle harmonic shimmer escalating steadily to a crisp dramatic peak right at the end. {CINEMA}'),
    ('glitch', 'Accent', 'Short crisp modern digital glitch stutter for a hard cut or error demo.',
     0.7, 0.6, False,
     f'Short crisp modern digital data glitch stutter, tight electronic micro-static and buffer-skip accent lasting under a second. {CINEMA}'),
]


def base_url():
    return (os.environ.get('ELEVENLABS_BASE_URL') or 'https://api.elevenlabs.io').rstrip('/')


def auth_headers():
    headers = {'Content-Type': 'application/json'}
    api_key = os.environ.get('ELEVENLABS_API_KEY')
    if api_key and not api_key.startswith('keydillo:'):
        headers['xi-api-key'] = api_key
    return headers


def decode_wav(raw_bytes):
    import io
    with wave.open(io.BytesIO(raw_bytes), 'rb') as wf:
        ch = wf.getnchannels()
        sr = wf.getframerate()
        sw = wf.getsampwidth()
        frames = wf.readframes(wf.getnframes())
    if sw != 2 or sr != RATE:
        raise ValueError(f'Unexpected WAV format: {sr}Hz {ch}ch {sw * 8}bit')
    samples = array.array('h')
    samples.frombytes(frames)
    if sys.byteorder != 'little':
        samples.byteswap()
    n = len(samples) // ch
    if ch == 2:
        left = [samples[2 * i] / 32768.0 for i in range(n)]
        right = [samples[2 * i + 1] / 32768.0 for i in range(n)]
    else:
        left = [samples[i] / 32768.0 for i in range(n)]
        right = left[:]
    return left, right


def encode_wav(left, right):
    import io
    n = len(left)
    out = array.array('h', [0] * (n * 2))
    for i in range(n):
        l = max(-1.0, min(1.0, left[i]))
        r = max(-1.0, min(1.0, right[i]))
        out[2 * i] = int(round(l * 32767.0))
        out[2 * i + 1] = int(round(r * 32767.0))
    if sys.byteorder != 'little':
        out.byteswap()
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as wf:
        wf.setnchannels(CHANNELS)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(out.tobytes())
    return buf.getvalue()


def remove_dc(left, right):
    pole = math.exp(-2.0 * math.pi * 20.0 / RATE)
    res = []
    for ch in (left, right):
        y = [0.0] * len(ch)
        x1 = 0.0
        y1 = 0.0
        for i, x in enumerate(ch):
            v = x - x1 + pole * y1
            x1 = x
            y1 = v
            y[i] = v
        res.append(y)
    return res[0], res[1]


def isolate_one_shot(left, right):
    n = len(left)
    win = int(0.005 * RATE)
    hop = int(0.002 * RATE)
    rms = []
    for start in range(0, max(1, n - win), hop):
        s = 0.0
        for i in range(start, min(n, start + win)):
            s += 0.5 * (left[i] * left[i] + right[i] * right[i])
        rms.append((start, math.sqrt(s / win)))
    peak_rms = max((v for _, v in rms), default=0.0)
    if peak_rms < 1e-5:
        return left, right
    active_thresh = peak_rms * (10.0 ** (-22.0 / 20.0))
    quiet_thresh = peak_rms * (10.0 ** (-32.0 / 20.0))

    first_active = next((idx for idx, (_, v) in enumerate(rms) if v >= active_thresh), None)
    if first_active is None:
        return left, right

    quiet_run = 0
    quiet_start = None
    cut_sample = None
    for idx in range(first_active + 1, len(rms)):
        pos, v = rms[idx]
        if v < quiet_thresh:
            if quiet_run == 0:
                quiet_start = pos
            quiet_run += 1
        else:
            if quiet_run * hop >= int(0.025 * RATE) and v >= active_thresh * 0.65:
                cut_sample = quiet_start + int(0.012 * RATE)
                break
            quiet_run = 0
            quiet_start = None

    if cut_sample and cut_sample < n:
        left = left[:cut_sample]
        right = right[:cut_sample]
    return left, right


def master(left, right, one_shot=False):
    left, right = remove_dc(left, right)
    if one_shot:
        left, right = isolate_one_shot(left, right)

    peak = max((max(abs(l), abs(r)) for l, r in zip(left, right)), default=0.0)
    if peak < 1e-4:
        raise ValueError('Generated audio is silent')

    lead_thresh = peak * (10.0 ** ((-38.0 if one_shot else -50.0) / 20.0))
    tail_thresh = peak * (10.0 ** ((-44.0 if one_shot else -58.0) / 20.0))
    start = next((i for i in range(len(left)) if abs(left[i]) >= lead_thresh or abs(right[i]) >= lead_thresh), 0)
    end = len(left)
    while end > start + 1 and abs(left[end - 1]) < tail_thresh and abs(right[end - 1]) < tail_thresh:
        end -= 1

    start = max(0, start - int(0.002 * RATE))
    end = min(len(left), end + int(0.020 * RATE))
    left = left[start:end]
    right = right[start:end]

    fade_in = min(int(0.0015 * RATE), len(left))
    for i in range(fade_in):
        g = 0.5 - 0.5 * math.cos(math.pi * i / fade_in)
        left[i] *= g
        right[i] *= g

    fade_out = min(int(0.012 * RATE), len(left))
    for i in range(fade_out):
        g = i / fade_out
        left[len(left) - 1 - i] *= g
        right[len(right) - 1 - i] *= g

    peak = max(max(abs(l), abs(r)) for l, r in zip(left, right))
    scale = PEAK_TARGET / peak
    left = [x * scale for x in left]
    right = [x * scale for x in right]
    return left, right


def measure(left, right):
    n = len(left)
    win = int(0.010 * RATE)
    loud = int(0.100 * RATE)
    powers = [0.5 * (left[i] * left[i] + right[i] * right[i]) for i in range(n)]

    env = [0.0] * n
    best = 0.0
    s = 0.0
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
        cur = s / denom
        if cur > loudest:
            loudest = cur
    loudest_db = 10.0 * math.log10(loudest)
    gain = min(0.85, max(0.05, 10.0 ** ((NARRATION_DB - BELOW_NARRATION_DB - loudest_db) / 20.0)))
    return {
        'seconds': round(n / RATE, 3),
        'hit': round(hit, 3),
        'gain': round(gain, 2),
        'loudestDb': round(loudest_db, 1),
    }


def fetch_sfx(prompt, seconds, influence):
    url = f'{base_url()}/v1/sound-generation?output_format=wav_48000'
    body = json.dumps({
        'text': prompt,
        'duration_seconds': seconds,
        'prompt_influence': influence,
        'model_id': MODEL,
    }).encode()
    req = urllib.request.Request(url, data=body, headers=auth_headers())
    with urllib.request.urlopen(req, timeout=90) as resp:
        return resp.read()


lock = threading.Lock()


def build_one(spec, force=False):
    slug, category, use, seconds, influence, one_shot, prompt = spec
    target = HERE / f'{slug}.wav'
    if target.exists() and not force:
        left, right = decode_wav(target.read_bytes())
        stats = measure(left, right)
        return slug, 'exists', {
            'file': target.name, 'category': category, 'use': use,
            'seconds': stats['seconds'], 'hit': stats['hit'], 'gain': stats['gain'],
            'prompt': prompt, 'model': MODEL,
        }

    last_err = None
    for attempt in range(2):
        try:
            raw = fetch_sfx(prompt, seconds, influence)
            left, right = decode_wav(raw)
            left, right = master(left, right, one_shot=one_shot)
            stats = measure(left, right)
            if stats['seconds'] < 0.015:
                raise ValueError(f"Trimmed audio too short ({stats['seconds']}s)")
            target.write_bytes(encode_wav(left, right))
            return slug, 'ok', {
                'file': target.name, 'category': category, 'use': use,
                'seconds': stats['seconds'], 'hit': stats['hit'], 'gain': stats['gain'],
                'prompt': prompt, 'model': MODEL,
            }
        except Exception as err:
            last_err = err
            time.sleep(1.0)
    return slug, f'error: {last_err}', None


def main():
    args = sys.argv[1:]
    force = '--force' in args
    only = {a for a in args if not a.startswith('--')}
    jobs = [spec for spec in EFFECTS if not only or spec[0] in only]
    if not jobs:
        raise SystemExit(f'No matching effects for: {", ".join(sorted(only))}')

    manifest_path = HERE / 'manifest.json'
    existing = json.loads(manifest_path.read_text()).get('effects', {}) if manifest_path.exists() else {}
    results = dict(existing)

    failed = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for slug, status, record in pool.map(lambda s: build_one(s, force=force), jobs):
            info = f"{record['seconds']}s hit={record['hit']}s gain={record['gain']}" if record else ''
            print(f'{slug:22s} {status:8s} {info}', flush=True)
            if record:
                results[slug] = record
            else:
                failed.append((slug, status))

    ordered = {spec[0]: results[spec[0]] for spec in EFFECTS if spec[0] in results}
    manifest = {
        'rate': RATE,
        'channels': CHANNELS,
        'model': MODEL,
        'usage': (
            'Copy the files you use into the film project. Place an effect with {src, scene, at, gain}, '
            'where at = event frame − round(hit × fps). Suggested gains put each effect about 8 dB '
            'under narration at -20 dBFS.'
        ),
        'effects': ordered,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'\n{len(ordered)} effects indexed in {manifest_path}')
    if failed:
        for slug, err in failed:
            print(f'FAILED {slug}: {err}', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
