#!/usr/bin/env node
import { readFile } from 'node:fs/promises';

const help = `nanoframes                     print the video editing prompt
nanoframes init NEW_FOLDER     start an editable timeline
nanoframes render FILM         export an MP4
nanoframes still FILM --frame N
nanoframes help COMMAND|all    show command options`;

try {
  const [command, file, ...args] = process.argv.slice(2);
  if (command === undefined) process.stdout.write(await readFile(new URL('./AGENTS.md', import.meta.url)));
  else if (command === '--help' || command === '-h' || (command === 'help' && !file)) console.log(help);
  else {
    const { runCommand } = await import('./workflow/commands.mjs');
    await runCommand(command, file, args);
  }
} catch (error) {
  console.error(`nanoframes: ${error.message}`);
  process.exitCode = 1;
}
