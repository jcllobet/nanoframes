import { realpath, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inside } from '../src/media.mjs';
import { loadFilmPlan } from '../src/film-plan.mjs';

const fields = {
  film:['size','fps','css','scenes','audio'],
  scene:['id','src','duration','at','after','overlap','footage','props','poses','motion'],
  footage:['src','trim'],
  audio:['src','scene','at','duration','trim','gain']
};

function distance(a,b) {
  let row = Array.from({length:b.length+1},(_,i) => i);
  for (const letter of a) {
    const next = [row[0]+1];
    for (let i=0; i<b.length; i++) next.push(Math.min(row[i+1]+1,next[i]+1,row[i]+Number(letter!==b[i])));
    row = next;
  }
  return row[b.length];
}

export async function checkFilm(input) {
  const diagnostics = [];
  function inspect(value,type,path) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      diagnostics.push({path,code:'invalid-object',message:`Expected a ${type} object.`}); return;
    }
    for (const key of Object.keys(value)) {
      if (fields[type].includes(key)) continue;
      const ranked = fields[type].map(name => [distance(key,name),name]).sort((a,b) => a[0]-b[0]);
      const hint = ranked[0][0]<=2 ? `Did you mean '${ranked[0][1]}'?` : `Expected one of: ${fields[type].join(', ')}.`;
      diagnostics.push({path:`${path}.${key}`,code:'unknown-field',message:`Unknown field '${key}'. ${hint}`});
    }
  }
  try {
    const file = await realpath(input), root = dirname(file);
    const film = (await import(pathToFileURL(file))).default;
    inspect(film,'film','film');
    if (Array.isArray(film?.scenes)) for (const [i,scene] of film.scenes.entries()) {
      const path = `scenes[${scene?.id ?? i}]`;
      inspect(scene,'scene',path);
      if (scene?.footage !== undefined) inspect(scene.footage,'footage',`${path}.footage`);
    }
    if (Array.isArray(film?.audio)) for (const [i,clip] of film.audio.entries()) inspect(clip,'audio',`audio[${i}]`);
    const plan = await loadFilmPlan(file);
    async function asset(path,src) {
      try { if (!(await stat(await inside(root,src))).isFile()) throw new Error('not a file'); }
      catch (error) { diagnostics.push({path,code:'asset',message:`${src}: ${error.message}`}); }
    }
    if (plan.css !== null) await asset('film.css',plan.css);
    for (const scene of plan.scenes) {
      await asset(`scenes[${scene.id}].src`,scene.src);
      if (scene.motion) await asset(`scenes[${scene.id}].motion`,scene.motion);
      if (scene.footage) await asset(`scenes[${scene.id}].footage.src`,scene.footage.src);
    }
    for (const [i,clip] of plan.audio.entries()) await asset(`audio[${i}].src`,clip.src);
  } catch (error) { diagnostics.push({path:input,code:'plan',message:error.message}); }
  return {ok:!diagnostics.length,film:input,diagnostics};
}
