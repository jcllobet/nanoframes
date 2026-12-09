import { parseArgs } from 'node:util';
import { dirname, join } from 'node:path';
import { render } from '../src/render.mjs';
import { checkFilm } from './check.mjs';
import { initProject } from './project.mjs';
import { study } from './study.mjs';
import { referenceSteps } from './reference.mjs';
import { narrate, speech } from './speech.mjs';
import { sfxSteps } from './sfx.mjs';
import { storyboardSteps } from './storyboard.mjs';
import { recordMac } from './record.mjs';
import { review } from './review.mjs';
import { compareCuts } from './compare.mjs';

const usage = `nanoframes init NEW_FOLDER [--brief brief.md] [--script script.md] [--brand brand.md]
nanoframes study FILE_OR_DIRECT_MP4_URL [--dir PROJECT] [--id SLUG]
nanoframes teardown shots|sheet|frame|audio|words|write|check [--dir PROJECT] [--id SLUG] [step options]
nanoframes narrate LINES.txt --out MEDIA.wav [--engine elevenlabs|kokoro|say] [--voice NAME_OR_ID] [--model eleven_v3] [--stability creative|natural|robust] [--words ALIGNED.json]
nanoframes narrate --voices
nanoframes speech MEDIA --dir PROJECT (--words ALIGNED.json | --model LOCAL_WHISPER_MODEL [--language en])
nanoframes sfx list [--source all|elevenlabs|cc0|kenney|freesound|openverse|opengameart|wikimedia] [--query TEXT] [--json]
nanoframes sfx search QUERY [--source all|openverse|freesound|kenney|opengameart|wikimedia] [--limit N] [--json]
nanoframes sfx get SLUG_OR_URL_OR_QUERY --out FILE.(flac|wav) [--source SOURCE] [--json]
nanoframes storyboard push APP_DIR [--out FILE.html|FILE.figcraft] [--figcraft] [--in FILE.figcraft] [--page NAME] [--section NAME] [--json]
nanoframes storyboard pull APP_DIR|STORYBOARD.json|FILE.figcraft --out DIR [--figcraft] [--format svg|png] [--page NAME] [--scale 2] [--json]
nanoframes storyboard kit ios|macos [--file FILE.figcraft] [--query TEXT] [--page NAME] [--json]
nanoframes record --windows [--json]
nanoframes record --out CLIP.mp4 --seconds N [--window ID | --display N] [--fps 60] [--json]
nanoframes check FILM [--json]
nanoframes inspect FILM [--frame SELECTOR | --words | --against saved-plan.json]
nanoframes still FILM --frame SELECTOR [--scale N] [--out frame.png] [--timeout SECONDS]
nanoframes sample FILM --frames SELECTOR,... --out NEW_DIR [--timeout SECONDS]
nanoframes boards FILM --out NEW_DIR [--frames SELECTOR,...] [--timeout SECONDS]
nanoframes preview FILM
nanoframes rough FILM [--from SELECTOR --to SELECTOR] [--scale N] [--out rough.mp4] [--witness 6,231] [--timeout SECONDS]
nanoframes render FILM [--from SELECTOR --to SELECTOR] [--scale N] [--out film.mp4] [--witness 6,231] [--timeout SECONDS]
nanoframes review MP4 [--film FILM] [--out EVIDENCE_PARENT]
nanoframes audit MP4 [--record render.json] [--film FILM] [--out EVIDENCE_PARENT]
nanoframes compare BEFORE.mp4 AFTER.mp4 [--protect scene/pose] [--out EVIDENCE_PARENT]
SELECTOR: absolute frame, scene ID or scene/pose, optionally followed by :signedOffset; --to is exclusive.`;
const flags = {
  init:['brief','script','brand'],
  study:['dir','id'],
  narrate:['engine','voice','out','model','stability','words','voices'],
  speech:['dir','words','model','language'],
  check:['json'],
  inspect:['frame','words','against'],
  still:['frame','out','scale','timeout'],
  sample:['frames','out','timeout'],
  boards:['frames','out','timeout'],
  render:['from','to','out','witness','scale','timeout'],
  rough:['from','to','out','witness','scale','timeout'],
  preview:[],
  review:['film','out'],
  audit:['film','out','record'],
  compare:['out','protect']
};

export async function runCommand(command, file, args) {
  if (command === 'help') {
    const lines = usage.split('\n').filter(line => line.startsWith(`nanoframes ${file} `));
    if (file !== 'all' && !lines.length) throw new Error(`Unknown command: ${file}. See nanoframes help all.`);
    console.log(file === 'all' ? usage : lines.join('\n'));
  } else if (command === 'teardown' && Object.hasOwn(referenceSteps,file)) {
    const options = Object.fromEntries('dir id threshold min-shot font from to fps at region noise min-silence file reference style'.split(' ').map(k => [k,{type:'string'}]));
    const { values } = parseArgs({ args, options:{ ...options, grid:{type:'boolean'} } });
    referenceSteps[file]({ dir:'.', ...values });
  } else if (command === 'sfx' && Object.hasOwn(sfxSteps,file)) {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { source:{type:'string'}, query:{type:'string'}, limit:{type:'string'}, out:{type:'string'}, json:{type:'boolean'} }
    });
    if (file === 'list') await sfxSteps.list(values);
    else await sfxSteps[file](positionals.join(' '), values);
  } else if (command === 'storyboard' && Object.hasOwn(storyboardSteps,file)) {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: { in:{type:'string'}, file:{type:'string'}, page:{type:'string'}, section:{type:'string'}, out:{type:'string'}, format:{type:'string'}, scale:{type:'string'}, query:{type:'string'}, figcraft:{type:'boolean'}, json:{type:'boolean'} }
    });
    await storyboardSteps[file](positionals[0], values);
  } else if (command === 'record') {
    const { values } = parseArgs({
      args: [file, ...args].filter(Boolean),
      options: { out:{type:'string'}, seconds:{type:'string'}, window:{type:'string'}, display:{type:'string'}, fps:{type:'string'}, windows:{type:'boolean'}, json:{type:'boolean'} }
    });
    await recordMac(values);
  } else {
    if (command === 'narrate' && file === '--voices') return narrate(null, { voices: true });
    if (!Object.hasOwn(flags,command) || !file) throw new Error(`Usage: nanoframes help ${Object.hasOwn(flags, command) ? command : 'all'}`);
    const options = Object.fromEntries(flags[command].map(name => [name,{ type:(name === 'words' && command === 'inspect') || name === 'json' || name === 'voices' ? 'boolean' : 'string' }]));
    const other = command === 'compare' ? args.shift() : null;
    if (command === 'compare' && (!other || other.startsWith('--'))) throw new Error('compare requires BEFORE.mp4 AFTER.mp4');
    const { values } = parseArgs({ args, options });
    if (command === 'inspect' && Object.keys(values).length > 1) throw new Error('Choose only one of --frame, --words or --against');
    if (command === 'still' && values.frame === undefined) throw new Error('still requires --frame N');
    if (command === 'rough') values.out ??= join(dirname(file),'out','rough.mp4');
    if (command === 'check') {
      const result = await checkFilm(file);
      console.log(values.json ? JSON.stringify(result,null,2) : result.ok ? 'Plan and declared asset paths OK' : result.diagnostics.map(d => `${d.path}: ${d.message}`).join('\n'));
      if (!result.ok) process.exitCode = 1;
    } else if (command === 'init') await initProject(file,values);
    else if (command === 'study') await study(file,values);
    else if (command === 'speech') await speech(file,values);
    else if (command === 'narrate') await narrate(file,values);
    else if (command === 'compare') await compareCuts(file,other,values);
    else if (command === 'review' || command === 'audit') await review(command,file,values);
    else await render(command,file,values);
  }
}
