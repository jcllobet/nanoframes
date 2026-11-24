import { createHash } from "node:crypto";
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { measuredBlock, untimedText, validateReference, validateStyle } from "./media/reference-contract.mjs";
import { importWords, platformOf } from "./media/measurements.mjs";
import { analyseAudio, contactSheets, detectShots, fullFrame, labelFont, regionColours } from "./media/evidence.mjs";
import { probeVideo } from './media/probe.mjs';

const fail = (message) => { throw new Error(message); };
const number = (options, name, fallback) => {
  if (options[name] === undefined) return fallback;
  const value = Number(options[name]);
  return Number.isFinite(value) ? value : fail(`--${name} must be a number, got ${options[name]}`);
};
const slash = (path) => path.split("\\").join("/");
const readJson = (path, what) => {
  if (!existsSync(path)) fail(`${what} not found at ${path}`);
  try { return JSON.parse(readFileSync(path, "utf8")); } catch (error) { return fail(`${what} is not valid JSON (${path}): ${error.message}`); }
};
const writeJson = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);

function safeId(id, where) {
  const value = String(id);
  if (!value || value === "." || value === ".." || /[/\\\0]/.test(value)) fail(`${where} "${value}" is not a usable reference id: it must name one folder under references/, without "/", "\\" or NUL, and not be empty, "." or "..". Pass --id with a plain name such as ref-1.`);
  return value;
}
function referenceId({ id, dir }) {
  if (id !== undefined) return safeId(id, "--id");
  const root = join(dir, "references");
  const found = existsSync(root) ? readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name) : [];
  if (found.length === 1) return found[0];
  return fail(found.length ? `Pass --id: references/ holds ${found.join(", ")}` : `No reference in ${root}. Run probe first.`);
}
function sha256(path) {
  const hash = createHash("sha256"), buffer = Buffer.alloc(1 << 20), fd = openSync(path, "r");
  for (let read; (read = readSync(fd, buffer, 0, buffer.length, null)) > 0;) hash.update(buffer.subarray(0, read));
  closeSync(fd);
  return hash.digest("hex");
}
function open(options, needVideo = true, needState = true) {
  const {dir} = options, id = referenceId(options), folder = join(dir, "references", id);
  const state = existsSync(join(folder, "teardown.json")) ? readJson(join(folder, "teardown.json"), "teardown.json") : needState ? null : {};
  if (!state) fail(`references/${id}/ has no teardown.json. Run probe first.`);
  const reference = readJson(join(folder, "reference.json"), "reference.json");
  const video = reference.source?.file ? join(dir, reference.source.file) : null;
  if (needVideo && (!video || !existsSync(video))) fail(video ? `Source video missing at ${video}. Run probe again with the file.` : "This reference has no downloaded file, so frames and audio cannot be inspected. Record them in unseen.");
  const save = () => {
    writeJson(join(folder, "teardown.json"), state);
    writeJson(join(folder, "reference.json"), withMeasured(reference, state));
  };
  return { dir, id, folder, state, reference, video, save };
}
function withMeasured(reference, state) {
  const { measured, ...rest } = reference, block = measuredBlock(state, reference.transcript?.words);
  const { speechStart, speechEnd, wordCount, wordsPerSecond, ...earlier } = measured ?? {};
  const merged = { ...earlier, ...block };
  return Object.keys(merged).length ? { ...rest, measured: merged } : rest;
}

export async function registerReference(input, options) {
  const {dir} = options, url = options.url ?? null;
  if (!input && !url) fail("Register a local reference file or a source URL.");
  if (input && !existsSync(input)) fail(`Video not found: ${input}`);
  const id = options.id !== undefined ? safeId(options.id, "--id")
    : input ? safeId(slash(input).split("/").pop().replace(/\.[^.]+$/, "").replace(/[^A-Za-z0-9._-]+/g, "-"), "The id from the file name") : fail("Pass --id with --url.");
  const folder = join(dir, "references", id);
  mkdirSync(folder, { recursive: true });
  const platform = options.platform ?? (url ? platformOf(url) : "file");
  if (!platform) fail(`Could not tell the platform from ${url}. Pass --platform tiktok, instagram, youtube or x.`);
  const previous = existsSync(join(folder, "reference.json")) ? readJson(join(folder, "reference.json"), "reference.json") : {};
  let file = null, hash = null, media = null;
  if (input) {
    media = (await probeVideo(input)).media;
    const target = options["no-copy"] ? resolve(input) : join(folder, `source${(extname(input) || ".mp4").toLowerCase()}`);
    if (!options["no-copy"] && resolve(input) !== target) copyFileSync(input, target);
    file = slash(relative(dir, target));
    hash = sha256(target);
  }
  const reference = {
    version: 1, id,
    ...previous,
    source: {
      url: null, author: null, postedAt: null, ...previous.source,
      ...(url ? { url } : {}), platform,
      ...(options.author ? { author: options.author } : {}), ...(options["posted-at"] ? { postedAt: options["posted-at"] } : {}),
      capturedAt: new Date().toISOString().replace(/\.\d+Z$/, "Z"), file, sha256: hash,
    },
    metrics: { views: null, likes: null, comments: null, shares: null, saves: null, ...previous.metrics },
    media: { hasSpeech: false, language: null, ...previous.media, seconds: media?.seconds ?? previous.media?.seconds ?? null, width: media?.width ?? previous.media?.width ?? null, height: media?.height ?? previous.media?.height ?? null, fps: media?.fps ?? previous.media?.fps ?? null },
    transcript: previous.transcript ?? { text: "", words: [] },
    hook: previous.hook ?? null,
    beats: previous.beats ?? [],
    formula: previous.formula ?? "",
    productFirstSeen: previous.productFirstSeen ?? null,
    style: `references/${id}/style.json`,
    ...(file ? { measured: undefined } : {}),
    unseen: file ? (previous.unseen ?? []).filter((item) => item !== "frames" && item !== "audio") : [...new Set([...(previous.unseen ?? []), "frames", "audio"])],
  };
  writeJson(join(folder, "reference.json"), reference);
  writeJson(join(folder, "teardown.json"), { id, probe: media ? { ...media, file, sha256: hash } : null });
  console.log(`references/${id}/ created${file ? `; source at ${file}` : "; no file, frames and audio are unseen"}`);
  if (media) {
    console.log(`${media.seconds}s, ${media.width}x${media.height}, ${media.fps} fps, ${media.audio ? `audio ${media.audio.hz} Hz ${media.audio.channels === 1 ? "mono" : media.audio.channels === 2 ? "stereo" : media.audio.channels}` : "no audio stream"}`);
    console.log(`sha256 ${hash}`);
  }
}

export function shots(options) {
  const t = open(options), seconds = t.state.probe.seconds;
  const found = detectShots(t.video, seconds, { threshold: number(options, "threshold", 0.3), minShot: number(options, "min-shot", 0.25) });
  t.state.shots = found;
  t.save();
  console.log(`${found.cuts.length} cuts at threshold ${found.threshold}; ${found.shots.length} shots, mean ${found.meanShotSeconds}s, median ${found.medianShotSeconds}s`);
  for (const [i, shot] of found.shots.entries()) console.log(`  shot ${i + 1}: ${shot.start.toFixed(2)}–${shot.end.toFixed(2)} (${shot.seconds.toFixed(2)}s)${i ? `  cut score ${found.cuts[i - 1].score}` : ""}`);
  if (found.near.length) console.log(`strongest changes not counted as cuts (time, score): ${found.near.map((n) => `${n.time.toFixed(2)}s ${n.score}`).join(", ")}`);
  console.log(found.cuts.length ? "Check each cut on a 4 fps strip: an animated move can score as a cut, and a soft dissolve can be missed."
    : "No hard cut found. Either this is one continuous take, or scenes change by animation or dissolve: check the times above on 4 fps strips and count scene changes yourself.");
}

export function sheet(options) {
  const t = open(options), font = labelFont(options.font);
  const pages = contactSheets(t.video, t.folder, t.state.probe, { from: options.from === undefined ? null : number(options, "from"), to: options.to === undefined ? null : number(options, "to"), fps: options.fps === undefined ? null : number(options, "fps"), font });
  t.state.sheets = [...(t.state.sheets ?? []).filter((old) => !pages.some((page) => page.file === old.file)), ...pages];
  t.save();
  for (const page of pages) console.log(`references/${t.id}/${page.file}: ${page.from}s to ${page.to}s, one tile every ${page.step}s, ${page.columns} across, read left to right then down`);
  if (!font) console.log("No timestamp labels: use an FFmpeg build with drawtext and a bold font. Sample times are recorded in teardown.json.");
}

function frame(options) {
  const t = open(options), at = number(options, "at"), font = labelFont(options.font);
  if (at === undefined || at < 0 || at > t.state.probe.seconds) fail(`frame: --at must be between 0 and ${t.state.probe.seconds}`);
  if (options.region) {
    const region = String(options.region).split(",").map(Number);
    if (region.length !== 4 || region.some((v) => !(v >= 0 && v <= 1)) || region[2] <= region[0] || region[3] <= region[1]) fail("frame: --region is x0,y0,x1,y1 as fractions from 0 to 1, top left then bottom right");
    console.log(`colours in ${options.region} at ${at}s, by share of the region:`);
    for (const { color, share } of regionColours(t.video, t.state.probe, at, region)) console.log(`  ${color}  ${(share * 100).toFixed(1)}%`);
    return;
  }
  const file = fullFrame(t.video, t.folder, t.state.probe, at, { grid: Boolean(options.grid), font });
  console.log(`references/${t.id}/${file}: ${t.state.probe.width}x${t.state.probe.height}${options.grid ? ", grid lines every 0.1 of width and height" : ""}`);
}

export function audio(options) {
  const t = open(options);
  if (!t.state.probe.audio) {
    t.state.audio = null;
    t.save();
    return console.log("No audio stream. Set every beat's audio to \"silence\" and leave the transcript empty.");
  }
  const found = analyseAudio(t.video, t.folder, t.state.probe.seconds, { noise: number(options, "noise", -35), minimum: number(options, "min-silence", 0.25) });
  t.state.audio = found;
  t.save();
  console.log(`references/${t.id}/${found.file}: mono 16 kHz for transcription`);
  console.log(`loudness ${found.lufs} LUFS, true peak ${found.truePeak} dBFS, mean ${found.meanDb} dB, max ${found.maxDb} dB`);
  console.log(`silences of ${found.minimumSeconds}s or more below ${found.noiseDb} dB: ${found.silences.map((gap) => `${gap.start.toFixed(2)}–${gap.end.toFixed(2)}`).join(", ") || "none"} (${(found.silentShare * 100).toFixed(1)}% of the video)`);
}

function words(options) {
  if (!options.file) fail("Usage: nanoframes teardown words --file <words.json>");
  const t = open(options,false);
  let found;
  try { found = importWords(readJson(resolve(options.file), "words file")); } catch (error) { fail(error.message); }
  const seconds = t.reference.media?.seconds;
  if (seconds && found.words.length && found.words.at(-1).end > seconds + 0.5) fail(`words: the last word ends at ${found.words.at(-1).end}s but the video is ${seconds}s. These timings are for a different file.`);
  t.reference.transcript = { ...t.reference.transcript, text: found.text, words: found.words };
  t.reference.media = { ...t.reference.media, hasSpeech: found.words.length > 0, language: found.language ?? t.reference.media?.language ?? null };
  writeJson(join(t.folder, "reference.json"), withMeasured(t.reference, t.state));
  console.log(`${found.words.length} words imported into references/${t.id}/reference.json; ${found.clamped} zero-length stretched to 0.04s, ${found.shifted} moved to clear the word before; language ${found.language ?? "unknown"}`);
  if (found.words.length) console.log(`speech runs ${found.words[0].start}s to ${found.words.at(-1).end}s, ${(found.words.length / (found.words.at(-1).end - found.words[0].start)).toFixed(1)} words a second`);
}

function folderProblems(t, reference, style) {
  const problems = [...validateReference(reference).map((e) => `reference.json ${e}`), ...validateStyle(style).map((e) => `style.json ${e}`)];
  if (reference.id !== t.id) problems.push(`reference.json id: is "${reference.id}" but the folder is references/${t.id}/`);
  if (typeof reference.style === "string" && reference.style !== `references/${t.id}/style.json`) problems.push(`reference.json style: must be references/${t.id}/style.json, got ${reference.style}`);
  const source = reference.source?.file ? join(t.dir, reference.source.file) : null;
  if (source && existsSync(source) && sha256(source) !== reference.source.sha256) problems.push(`reference.json source.sha256: does not match ${reference.source.file}; run probe again`);
  return problems;
}
function report(t, reference, style) {
  const measured = t.state.shots?.meanShotSeconds, written = style.cuts?.meanShotSeconds;
  if (measured && written && Math.abs(written - measured) / measured > 0.25) console.log(`note: style.json cuts.meanShotSeconds is ${written}; the shots step measured ${measured}. Keep yours only if you corrected false or missed cuts.`);
  const noLook = reference.beats.filter((beat) => !beat.look).map((beat) => beat.id);
  if (noLook.length) console.log(`note: no look on ${noLook.join(", ")}. A remake is generated from look (lens, subject position, foreground, light, gaze, text timing); without it only the edit style can be matched.`);
  const untimed = untimedText(reference.beats);
  if (untimed.length) console.log(`note: on-screen text without from and to on ${untimed.join(", ")}. Write each item as { text, from, to, position }, with times read from a 4 fps strip; a remake cannot place untimed text.`);
  const block = reference.measured ?? {}, missing = [block.cuts === undefined && "shots", block.hasAudio === undefined && "audio"].filter(Boolean);
  if (missing.length && reference.source?.file) console.log(`note: reference.json measured has nothing from ${missing.join(" or ")}. Run ${missing.join(" and ")}, so cut times, loudness and silences travel with the file.`);
  if (reference.source?.file && !existsSync(join(t.dir, reference.source.file))) console.log(`note: ${reference.source.file} is not on this machine, so its hash was not rechecked.`);
  console.log(`ok: references/${t.id}/ has ${reference.beats.length} beats over ${reference.media.seconds ?? "unknown"}s, ${reference.transcript.words.length} words, captions ${style.captions?.enabled === false ? "off" : style.captions ? "recorded" : "left to the house default"}`);
}

function write(options) {
  if (!options.reference || !options.style) fail("Usage: nanoframes teardown write --reference <file> --style <file>");
  const t = open(options,false), mine = readJson(resolve(options.reference), "reference file"), style = readJson(resolve(options.style), "style file");
  const draft = t.reference, measured = t.state.probe;
  const reference = {
    ...draft, ...mine, version: 1, id: t.id,
    source: { ...draft.source, ...mine.source, file: draft.source.file, sha256: draft.source.sha256, capturedAt: draft.source.capturedAt },
    metrics: { ...draft.metrics, ...mine.metrics },
    media: { ...draft.media, ...mine.media, ...(measured ? { seconds: measured.seconds, width: measured.width, height: measured.height, fps: measured.fps } : {}) },
    transcript: draft.transcript?.words?.length ? { ...mine.transcript, ...draft.transcript } : (mine.transcript ?? draft.transcript),
    style: `references/${t.id}/style.json`,
    unseen: mine.unseen ?? draft.unseen ?? [],
  };
  delete reference.measured;
  if (draft.measured) reference.measured = draft.measured;
  Object.assign(reference, withMeasured(reference, t.state));
  const full = { version: 1, name: t.id, ...style };
  if (measured && full.canvas === undefined) full.canvas = { width: measured.width, height: measured.height, fps: measured.fps };
  if (t.state.shots && full.cuts && full.cuts.meanShotSeconds === undefined) full.cuts = { ...full.cuts, meanShotSeconds: t.state.shots.meanShotSeconds };
  const problems = folderProblems(t, reference, full);
  if (problems.length) fail(`Nothing written. Fix ${problems.length} problem${problems.length > 1 ? "s" : ""}:\n${problems.map((p) => `  ${p}`).join("\n")}`);
  writeJson(join(t.folder, "reference.json"), reference);
  writeJson(join(t.folder, "style.json"), full);
  report(t, reference, full);
}

function check(options) {
  const t = open(options,false,false), style = readJson(join(t.folder, "style.json"), "style.json");
  const problems = folderProblems(t, t.reference, style);
  if (problems.length) fail(`references/${t.id}/ has ${problems.length} problem${problems.length > 1 ? "s" : ""}:\n${problems.map((p) => `  ${p}`).join("\n")}`);
  report(t, t.reference, style);
}

export const referenceSteps = { shots, sheet, frame, audio, words, write, check };
