import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { link, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { ffmpeg, inside, probe, run } from '../src/media.mjs';
import { importWords } from './media/measurements.mjs';

export async function narrate(textFile, { out, voice }) {
  if (!out?.endsWith('.wav')) throw new Error('narrate requires --out <new WAV path>');
  if (process.platform !== 'darwin') throw new Error('Local synthesis uses macOS say. Import your own recorded or generated WAV on this platform.');
  await mkdir(dirname(resolve(out)), { recursive: true });
  const temp = await mkdtemp(join(dirname(resolve(out)), '.voice-'));
  try {
    await run('say', [...(voice ? ['-v',voice] : []),'-f',resolve(textFile),'-o',join(temp,'voice.aiff')]);
    await ffmpeg(['-i',join(temp,'voice.aiff'),'-ar','48000','-ac','1',join(temp,'voice.wav')]);
    await link(join(temp,'voice.wav'), resolve(out));
    console.log(resolve(out));
  } finally { await rm(temp, { recursive: true, force:true }); }
}

async function transcribe(file, model, language) {
  const temp = await mkdtemp(join(tmpdir(),'nf-speech-'));
  try {
    const wav = join(temp,'mono.wav'), result = join(temp,'words');
    await ffmpeg(['-i',file,'-vn','-ar','16000','-ac','1','-c:a','pcm_s16le',wav]);
    await run('whisper-cli',['-ng','-m',resolve(model),'-f',wav,'-l',language,'-ml','1','-sow','-oj','-of',result]);
    const data = JSON.parse(await readFile(result+'.json','utf8'));
    return { language:data.result?.language, words:data.transcription.map(row => ({ text: row.text, start:row.offsets.from/1000, end:row.offsets.to/1000 })) };
  } finally { await rm(temp, { recursive:true, force:true }); }
}

export async function speech(input, { dir = '.', words, model, language = 'auto' }) {
  if (!!words === !!model) throw new Error('Use one of --words <aligned JSON> or --model <local whisper.cpp model>');
  const root = await realpath(dir), src = relative(root,await realpath(input)), file = await inside(root,src);
  const streams = await probe(file), audio = streams.find(s => s.codec_type === 'audio');
  if (!audio) throw new Error(`No audio stream: ${src}`);
  const transcript = importWords(words ? JSON.parse(await readFile(words,'utf8')) : await transcribe(file,model,language));
  if (!transcript.words.length || transcript.words.at(-1).end > Number(audio.duration) + 0.05) throw new Error('No words or timings exceed the source audio. Check the recording and alignment.');
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  const path = join(root,'edit','speech.json');
  await mkdir(dirname(path),{ recursive:true });
  const data = JSON.parse(await readFile(path,'utf8').catch(e => { if(e.code === 'ENOENT') return '{"tracks":[]}'; throw e; }));
  const track = { src, sha256:hash.digest('hex'), timing:words ? 'imported' : 'whisper.cpp', ...transcript };
  data.tracks = [...data.tracks.filter(t => t.src !== src), track];
  const temp = await mkdtemp(join(dirname(path),'.speech-'));
  try { await writeFile(join(temp,'speech.json'),JSON.stringify(data,null,2)+'\n'); await rename(join(temp,'speech.json'),path); }
  finally { await rm(temp,{ recursive:true,force:true }); }
  console.log(`${path}: ${src}, ${track.words.length} words. Check the alignment against the recording.`);
}
