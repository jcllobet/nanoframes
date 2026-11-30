/** Keep words whose midpoint survives the edit. Convert source seconds to half-open output frame ranges; repeated placements produce separate words. */
export function placeWords(plan, tracks) {
  const fps = plan.rate[0]/plan.rate[1], placed = [];
  const frameAt = seconds => Math.ceil(seconds*fps-1e-9);
  for (const clip of plan.audio) {
    if (!clip.gain || !tracks.has(clip.src)) continue;
    const words = tracks.get(clip.src);
    if (!Array.isArray(words)) throw new Error(`Invalid word list for ${clip.src}`);
    for (const [sourceWord,w] of words.entries()) {
      if (!w || typeof w.word !== 'string' || !w.word.trim() || !Number.isFinite(w.start) || !Number.isFinite(w.end) || w.start < 0 || w.end <= w.start) throw new Error(`Invalid word ${sourceWord} in ${clip.src}`);
      const middle = (w.start+w.end)*fps/2;
      if (middle < clip.trim || middle >= clip.trim+clip.duration) continue;
      const start = clip.start+Math.max(0,frameAt(w.start)-clip.trim);
      const end = clip.start+Math.min(clip.duration,frameAt(w.end)-clip.trim);
      placed.push({src:clip.src,sourceWord,text:w.word,start,end});
    }
  }
  return placed.sort((a,b) => a.start-b.start).map((w,word) => ({word,...w}));
}

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/^[\p{P}\s]+|[\p{P}\s]+$/gu,'');

function anchorFrame(anchor,words) {
  if (!Number.isSafeInteger(anchor?.word) || anchor.word < 0) throw new Error('A speech anchor needs a zero-based word index');
  const hits = anchor.src === undefined ? words.slice(anchor.word,anchor.word+1) : words.filter(w => w.src === anchor.src && w.sourceWord === anchor.word);
  if (hits.length !== 1) throw new Error(`Speech anchor ${JSON.stringify(anchor)} ${hits.length ? 'matches multiple placements; use an output word index' : 'is not in the retained speech'}`);
  const hit = hits[0];
  if (anchor.text !== undefined && (typeof anchor.text !== 'string' || normalize(hit.text) !== normalize(anchor.text))) throw new Error(`Speech anchor word ${anchor.word}: expected ${JSON.stringify(anchor.text)}, found ${JSON.stringify(hit.text)}. Review the cue.`);
  return hit.start;
}

export function resolveCutaway(cue,words,length) {
  if (!cue || typeof cue.src !== 'string' || !cue.src) throw new Error('A cutaway needs a project-relative image src');
  const from = anchorFrame(cue.from,words), to = cue.to === 'end' ? length : anchorFrame(cue.to,words);
  if (from >= to) throw new Error(`Empty or reversed speech range for ${cue.src}`);
  return {src:cue.src,from,to};
}

/** Group timed words into readable sentence/phrase caption lines, breaking on punctuation, pauses (>=0.45s), source switches, or line length. */
export function groupCaptionLines(words, fps) {
  const pauseFrames = Math.round(0.45 * fps);
  const lines = [];
  let cur = null;
  const push = () => { if (cur) { lines.push(cur); cur = null; } };
  for (const w of words) {
    if (!cur) { cur = { src: w.src, start: w.start, end: w.end, words: [w.text], chars: w.text.length }; continue; }
    const prev = cur.words.at(-1);
    const sentenceEnd = /[.!?]["'”’)\]]*$/.test(prev);
    const clauseBreak = /[,;:—–]$/.test(prev) || /—/.test(prev);
    const nextChars = cur.chars + 1 + w.text.length;
    if (w.src !== cur.src || w.start - cur.end >= pauseFrames || sentenceEnd || (clauseBreak && cur.chars >= 28) || (nextChars > 56 && cur.words.length >= 3)) {
      push();
      cur = { src: w.src, start: w.start, end: w.end, words: [w.text], chars: w.text.length };
    } else {
      cur.words.push(w.text);
      cur.end = Math.max(cur.end, w.end);
      cur.chars = nextChars;
    }
  }
  push();
  return lines.map(l => ({ start: l.start, end: l.end, text: l.words.join(' ') }));
}
