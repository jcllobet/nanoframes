#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { render } from './src/render.mjs';

const usage = `nanoframes inspect FILM [--frame N]
nanoframes still FILM --frame N [--out frame.png]
nanoframes render FILM [--from N --to N] [--out film.mp4]
nanoframes preview FILM`;
try {
  const [command, file, ...args] = process.argv.slice(2);
  if (command === '--help' || command === '-h') console.log(usage);
  else {
    const commands = { inspect:['frame'], still:['frame','out'], render:['from','to','out'], preview:[] };
    if (!Object.hasOwn(commands,command) || !file) throw new Error(usage);
    const options = Object.fromEntries(commands[command].map(name => [name,{ type:'string' }]));
    const { values } = parseArgs({ args, options });
    if (command === 'still' && values.frame === undefined) throw new Error('still requires --frame N');
    await render(command,file,values);
  }
} catch (error) { console.error(`nanoframes: ${error.message}`); process.exitCode = 1; }
