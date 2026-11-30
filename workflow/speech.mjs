import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { link, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve } from 'node:path';
import { ffmpeg, inside, probe, run } from '../src/media.mjs';
import { importWords } from './media/measurements.mjs';

export const ELEVENLABS_VOICES = {
  sarah:   { id: 'EXAVITQu4vr4xnSDxMaL', note: 'American female — mature, reassuring, confident (default)' },
  jessica: { id: 'cgSgspJ2msm6clMCkdW9', note: 'American female — playful, bright, warm (consumer apps)' },
  bella:   { id: 'hpp4J3VqNfWAUOO0d1Us', note: 'American female — professional, bright, warm' },
  matilda: { id: 'XrExE9yKIg1WjnnlVkGX', note: 'American female — knowledgeable, professional' },
  laura:   { id: 'FGY2WhTYpPnrIDTdsKH5', note: 'American female — enthusiastic, quirky' },
  alice:   { id: 'Xb7hH8MSUJpSbSDYk0k2', note: 'British female — clear, engaging educator' },
  lily:    { id: 'pFZP5JQG7iQjIQuC4Bku', note: 'British female — velvety actress (atmospheric launches)' },
  roger:   { id: 'CwhRBWXzGAHq8TQ4Fs17', note: 'American male — laid-back, casual, resonant' },
  will:    { id: 'bIHbv24MWmeRgasZH58o', note: 'American male — relaxed optimist' },
  chris:   { id: 'iP95p4xoKVk53GoZ742B', note: 'American male — charming, down-to-earth' },
  eric:    { id: 'cjVigY5qzO86Huf0OWal', note: 'American male — smooth, trustworthy' },
  brian:   { id: 'nPczCjzI2devNBz1zQrb', note: 'American male — deep, resonant, comforting' },
  liam:    { id: 'TX3LPaxmHKxFdv7VOQHJ', note: 'American male — energetic creator' },
  george:  { id: 'JBFqnCBsd6RMkjVDRZzb', note: 'British male — warm, captivating storyteller (editorial/museum)' },
  daniel:  { id: 'onwK4e9ZLuTAKqWW03F9', note: 'British male — steady broadcaster' },
  charlie: { id: 'IKne3meq5aSn9XLyUdCD', note: 'Australian male — deep, confident, energetic' },
  river:   { id: 'SAz9YHcvj6GT2YYXdXww', note: 'American neutral — relaxed, informative' },
};

const STABILITY_PRESETS = { creative: 0.0, natural: 0.5, robust: 1.0 };

function stripAudioTags(text) {
  return text.replace(/\[[^\]\n]+\]/g, '').replace(/[ \t]{2,}/g, ' ').replace(/\n[ \t]+/g, '\n').trim();
}

function parseStability(value) {
  if (value === undefined || value === null || value === '') return 0.5;
  const key = String(value).toLowerCase();
  if (Object.hasOwn(STABILITY_PRESETS, key)) return STABILITY_PRESETS[key];
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > 1) throw new Error('stability must be creative (0), natural (0.5), robust (1), or a number from 0 to 1');
  return n;
}

function resolveVoiceId(voice) {
  const name = (voice || 'sarah').trim();
  const preset = ELEVENLABS_VOICES[name.toLowerCase()];
  return preset ? preset.id : name;
}

function alignmentToWords(alignment) {
  const chars = alignment?.characters || [];
  const starts = alignment?.character_start_times_seconds || [];
  const ends = alignment?.character_end_times_seconds || [];
  const words = [];
  let depth = 0, cur = '', start = null, end = null;
  const flush = () => {
    if (!cur) return;
    words.push({ word: cur, start: Number(start.toFixed(3)), end: Number(end.toFixed(3)) });
    cur = ''; start = null; end = null;
  };
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '[') { flush(); depth++; continue; }
    if (ch === ']' && depth > 0) { depth--; continue; }
    if (depth > 0) continue;
    if (/\s/.test(ch)) { flush(); continue; }
    if (!cur) start = starts[i] ?? end ?? 0;
    cur += ch;
    end = ends[i] ?? start;
  }
  flush();
  return { text: words.map(w => w.word).join(' '), words };
}

async function synthesizeElevenLabs(text, { voice, model = 'eleven_v3', stability }) {
  const base = (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/$/, '');
  const headers = { 'Content-Type': 'application/json' };
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (apiKey && !apiKey.startsWith('keydillo:')) headers['xi-api-key'] = apiKey;
  const voiceId = resolveVoiceId(voice);
  const body = JSON.stringify({
    model_id: model,
    text: text.trim(),
    voice_settings: { stability: parseStability(stability) },
  });

  for (const fmt of ['pcm_48000', 'mp3_44100_192', 'mp3_44100_128']) {
    const res = await fetch(`${base}/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=${fmt}`, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(120000),
    });
    if (res.status === 403 && fmt !== 'mp3_44100_128') continue;
    if (!res.ok) throw new Error(`ElevenLabs HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    const audio = Buffer.from(data.audio_base64, 'base64');
    const alignment = alignmentToWords(data.normalized_alignment || data.alignment);
    return { audio, format: fmt, alignment };
  }
  throw new Error('ElevenLabs text-to-speech failed across all output formats');
}

function hasElevenLabsConfig() {
  return Boolean(process.env.ELEVENLABS_BASE_URL || process.env.ELEVENLABS_API_KEY);
}

/** Synthesize narration. Defaults to ElevenLabs eleven_v3 (with audio tags + optional word timings) and falls back to Kokoro offline. */
export async function narrate(textFile, { out, voice, engine, model = 'eleven_v3', stability, words: wordsOut, voices = false }) {
  if (voices) {
    for (const [name, info] of Object.entries(ELEVENLABS_VOICES)) {
      console.log(`${name.padEnd(10)} ${info.id}  ${info.note}`);
    }
    return;
  }
  if (!out?.endsWith('.wav')) throw new Error('narrate requires --out <new WAV path>');
  let chosen = engine;
  if (!chosen) {
    if (hasElevenLabsConfig()) chosen = 'elevenlabs';
    else {
      chosen = 'kokoro';
      console.error('nanoframes: ElevenLabs not configured; falling back to local Kokoro. Set ELEVENLABS_API_KEY or ELEVENLABS_BASE_URL for expressive eleven_v3 voices.');
    }
  }
  if (!['elevenlabs', 'kokoro', 'say'].includes(chosen)) throw new Error('Choose --engine elevenlabs, --engine kokoro, or --engine say.');
  if (chosen === 'elevenlabs' && !hasElevenLabsConfig()) throw new Error('ElevenLabs requires ELEVENLABS_API_KEY or ELEVENLABS_BASE_URL (or pass --engine kokoro).');
  if (chosen === 'say' && process.platform !== 'darwin') throw new Error('The say engine requires macOS. Use ElevenLabs, Kokoro, or supply a WAV.');

  const scriptText = await readFile(resolve(textFile), 'utf8');
  await mkdir(dirname(resolve(out)), { recursive: true });
  const temp = await mkdtemp(join(dirname(resolve(out)), '.voice-'));
  try {
    const voiceWav = join(temp, 'voice.wav');
    if (chosen === 'elevenlabs') {
      const { audio, format, alignment } = await synthesizeElevenLabs(scriptText, { voice, model, stability });
      const raw = join(temp, format === 'pcm_48000' ? 'raw.pcm' : 'raw.mp3');
      await writeFile(raw, audio);
      const decodeArgs = format === 'pcm_48000'
        ? ['-f', 's16le', '-ar', '48000', '-ac', '1', '-i', raw]
        : ['-i', raw];
      await ffmpeg([...decodeArgs, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', voiceWav]);
      if (wordsOut) {
        const wordsPath = resolve(wordsOut);
        await mkdir(dirname(wordsPath), { recursive: true });
        await writeFile(wordsPath, JSON.stringify(alignment, null, 2) + '\n');
      }
    } else {
      const plainFile = join(temp, 'plain.txt');
      await writeFile(plainFile, stripAudioTags(scriptText) + '\n');
      const raw = join(temp, chosen === 'say' ? 'raw.aiff' : 'raw.wav');
      if (chosen === 'say') {
        await run('say', [...(voice ? ['-v', voice] : []), '-f', plainFile, '-o', raw]);
      } else {
        const candidates = [
          process.env.NANOFRAMES_KOKORO_HOME,
          join(homedir(), '.cache/nanoframes/kokoro'),
          join(homedir(), '.cache/kokoro'),
        ].filter(Boolean);
        let home = null;
        for (const c of candidates) {
          if (await realpath(join(resolve(c), 'venv/bin/python')).catch(() => null)) { home = resolve(c); break; }
        }
        if (!home) throw new Error('Kokoro is not installed. Run bash scripts/setup-kokoro.sh in the Nanoframes checkout.');
        await run(join(home, 'venv/bin/python'), [fileURLToPath(new URL('./kokoro.py', import.meta.url)), home, plainFile, raw, voice || 'af_heart']);
      }
      await ffmpeg(['-i', raw, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', voiceWav]);
    }
    await link(voiceWav, resolve(out));
    console.log(resolve(out));
  } finally { await rm(temp, { recursive: true, force: true }); }
}

async function transcribe(file, model, language) {
  const temp = await mkdtemp(join(tmpdir(), 'nf-speech-'));
  try {
    const wav = join(temp, 'mono.wav'), result = join(temp, 'words');
    await ffmpeg(['-i', file, '-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav]);
    await run('whisper-cli', ['-ng', '-m', resolve(model), '-f', wav, '-l', language, '-ml', '1', '-sow', '-oj', '-of', result]);
    const data = JSON.parse(await readFile(result + '.json', 'utf8'));
    return { language: data.result?.language, words: data.transcription.map(row => ({ text: row.text, start: row.offsets.from / 1000, end: row.offsets.to / 1000 })) };
  } finally { await rm(temp, { recursive: true, force: true }); }
}

export async function speech(input, { dir = '.', words, model, language = 'auto' }) {
  if (!!words === !!model) throw new Error('Use one of --words <aligned JSON> or --model <local whisper.cpp model>');
  const root = await realpath(dir), src = relative(root, await realpath(input)), file = await inside(root, src);
  const streams = await probe(file), audio = streams.find(s => s.codec_type === 'audio');
  if (!audio) throw new Error(`No audio stream: ${src}`);
  const transcript = importWords(words ? JSON.parse(await readFile(words, 'utf8')) : await transcribe(file, model, language));
  if (!transcript.words.length || transcript.words.at(-1).end > Number(audio.duration) + 0.05) throw new Error('No words or timings exceed the source audio. Check the recording and alignment.');
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const path = join(root, 'edit', 'speech.json');
  await mkdir(dirname(path), { recursive: true });
  const data = JSON.parse(await readFile(path, 'utf8').catch(e => { if (e.code === 'ENOENT') return '{"tracks":[]}'; throw e; }));
  const track = { src, sha256: hash.digest('hex'), timing: words ? 'imported' : 'whisper.cpp', ...transcript };
  data.tracks = [...data.tracks.filter(t => t.src !== src), track];
  const temp = await mkdtemp(join(dirname(path), '.speech-'));
  try { await writeFile(join(temp, 'speech.json'), JSON.stringify(data, null, 2) + '\n'); await rename(join(temp, 'speech.json'), path); }
  finally { await rm(temp, { recursive: true, force: true }); }
  console.log(`${path}: ${src}, ${track.words.length} words. Check the alignment against the recording.`);
}
