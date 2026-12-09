import { realpath, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { inside } from '../src/media.mjs';
import { loadFilmPlan } from '../src/film-plan.mjs';
import { PlanFieldError } from '../src/timeline.js';

export async function checkFilm(input) {
  const diagnostics = [];
  try {
    const file = await realpath(input), root = dirname(file);
    const plan = await loadFilmPlan(file);
    async function asset(path,src) {
      try { if (!(await stat(await inside(root,src))).isFile()) throw new Error('not a file'); }
      catch (error) { diagnostics.push({path,code:'asset',message:`${src}: ${error.message}`}); }
    }
    if (plan.css !== null) await asset('film.css',plan.css);
    for (const scene of plan.scenes) {
      if (scene.src) await asset(`scenes[${scene.id}].src`,scene.src);
      if (scene.motion) await asset(`scenes[${scene.id}].motion`,scene.motion);
      if (scene.footage) await asset(`scenes[${scene.id}].footage.src`,scene.footage.src);
    }
    for (const [i,clip] of plan.audio.entries()) await asset(`audio[${i}].src`,clip.src);
  } catch (error) {
    if (error instanceof PlanFieldError) diagnostics.push(...error.diagnostics);
    else diagnostics.push({path:input,code:'plan',message:error.message});
  }
  return {ok:!diagnostics.length,film:input,diagnostics};
}
