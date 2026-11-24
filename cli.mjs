#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { dirname, join } from 'node:path';
import { render } from './src/render.mjs';
import { initProject } from './workflow/project.mjs';
import { study } from './workflow/study.mjs';
import { referenceSteps } from './workflow/reference.mjs';
import { narrate, speech } from './workflow/speech.mjs';
import { review } from './workflow/review.mjs';
import { compareCuts } from './workflow/compare.mjs';

const usage = `nanoframes init NEW_FOLDER [--brief brief.md] [--script script.md] [--brand brand.md]
nanoframes study FILE_OR_DIRECT_MP4_URL [--dir PROJECT] [--id SLUG]
nanoframes teardown shots|sheet|frame|audio|words|write|check [--dir PROJECT] [--id SLUG] [step options]
nanoframes narrate LINES.txt --out MEDIA.wav [--voice NAME]
nanoframes speech MEDIA --dir PROJECT (--words ALIGNED.json | --model LOCAL_WHISPER_MODEL [--language en])
nanoframes inspect FILM [--frame N | --words]
nanoframes still FILM --frame N [--out frame.png]
nanoframes preview FILM
nanoframes rough FILM [--out rough.mp4] [--witness 6,231]
nanoframes render FILM [--from N --to N] [--out film.mp4] [--witness 6,231]
nanoframes review MP4 [--film FILM] [--out EVIDENCE_PARENT]
nanoframes audit MP4 [--record render.json] [--film FILM] [--out EVIDENCE_PARENT]
nanoframes compare BEFORE.mp4 AFTER.mp4 [--out EVIDENCE_PARENT]`;
const flags = { init:['brief','script','brand'], study:['dir','id'], narrate:['voice','out'], speech:['dir','words','model','language'], inspect:['frame','words'], still:['frame','out'], render:['from','to','out','witness'], rough:['out','witness'], preview:[], review:['film','out'], audit:['film','out','record'], compare:['out'] };
try {
  const [command, file, ...args] = process.argv.slice(2);
  if (command === '--help' || command === '-h') console.log(usage);
  else if (command === 'teardown' && Object.hasOwn(referenceSteps,file)) {
    const options = Object.fromEntries('dir id threshold min-shot font from to fps at region noise min-silence file reference style'.split(' ').map(k => [k,{type:'string'}]));
    const { values } = parseArgs({ args, options:{ ...options, grid:{type:'boolean'} } });
    referenceSteps[file]({ dir:'.', ...values });
  }
  else {
    if (!Object.hasOwn(flags,command) || !file) throw new Error(usage);
    const options = Object.fromEntries(flags[command].map(name => [name,{ type:name === 'words' && command === 'inspect' ? 'boolean' : 'string' }]));
    const other = command === 'compare' ? args.shift() : null;
    if (command === 'compare' && (!other || other.startsWith('--'))) throw new Error('compare requires BEFORE.mp4 AFTER.mp4');
    const { values } = parseArgs({ args, options });
    if (command === 'inspect' && values.words && values.frame !== undefined) throw new Error('Choose --frame or --words');
    if (command === 'still' && values.frame === undefined) throw new Error('still requires --frame N');
    if (command === 'rough') values.out ??= join(dirname(file),'out','rough.mp4');
    if (command === 'init') await initProject(file,values);
    else if (command === 'study') await study(file,values);
    else if (command === 'speech') await speech(file,values);
    else if (command === 'narrate') await narrate(file,values);
    else if (command === 'compare') await compareCuts(file,other,values);
    else if (command === 'review' || command === 'audit') await review(command,file,values);
    else await render(command,file,values);
  }
} catch (error) { console.error(`nanoframes: ${error.message}`); process.exitCode = 1; }
