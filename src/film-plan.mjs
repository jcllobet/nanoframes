import { readFile, realpath } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inside } from './media.mjs';
import { compile } from './timeline.js';
import { fileHash } from './render-record.mjs';
import { placeWords, resolveCutaway } from './speech-cues.js';

/** Load optional speech cues after the edit is resolved. Projects without the cue file need no alignment or additional media reads. */
export async function loadFilmPlan(input, {wordsOnly = false} = {}) {
  const file = await realpath(input), root = dirname(file);
  const plan = compile((await import(pathToFileURL(file))).default);
  const cuesFile = !wordsOnly && await inside(root,'edit/speech-cues.json').catch(e => { if (e.code !== 'ENOENT') throw e; });
  if (!cuesFile && !wordsOnly) return plan;
  const cues = wordsOnly ? {} : JSON.parse(await readFile(cuesFile,'utf8'));
  const validCaptions = cues.captions === undefined || typeof cues.captions === 'boolean' || cues.captions === 'line' || cues.captions === 'word';
  if (!cues || typeof cues !== 'object' || Array.isArray(cues) || !validCaptions || !Array.isArray(cues.cutaways ?? [])) throw new Error('Invalid edit/speech-cues.json: use captions (boolean, "line", or "word") and cutaways (array)');
  const alignment = JSON.parse(await readFile(await inside(root,'edit/speech.json'),'utf8'));
  if (!Array.isArray(alignment?.tracks)) throw new Error('Invalid edit/speech.json: expected aligned tracks');
  const sources = new Set(plan.audio.filter(c => c.gain > 0).map(c => c.src));
  const tracks = new Map();
  for (const track of alignment.tracks.filter(t => sources.has(t.src))) {
    if (tracks.has(track.src)) throw new Error(`Duplicate speech alignment: ${track.src}`);
    if (await fileHash(await inside(root,track.src)) !== track.sha256) throw new Error(`Stale word timings: re-align ${track.src} before rendering`);
    tracks.set(track.src,track.words);
  }
  const words = placeWords(plan,tracks);
  const cutaways = (cues.cutaways ?? []).map(cue => resolveCutaway(cue,words,plan.length));
  for (const {src} of cutaways) await inside(root,src);
  return {...plan,speech:{words, captions:cues.captions ?? false, cutaways}};
}
