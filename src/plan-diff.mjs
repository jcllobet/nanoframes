import { isDeepStrictEqual } from 'node:util';

function changedFields(before,after,keys) {
  return Object.fromEntries(keys.filter(key => !isDeepStrictEqual(before[key],after[key])).map(key => [key,{from:before[key],to:after[key]}]));
}

export function sceneChanges(before,after) {
  return changedFields(before,after,['start','duration','src','props','footage','motion','poses']);
}

export function timelineChanges(before,after) {
  const changes = changedFields(before,after,['size','rate','length','css','audio','speech']);
  const left = before.scenes.map(s => s.id), right = after.scenes.map(s => s.id);
  if (!isDeepStrictEqual(left,right)) changes.sceneOrder = {from:left,to:right};
  return changes;
}

/** Compare resolved placements and properties, not module or media contents. Accept snapshots produced by inspect. */
export function diffPlans(before,after) {
  if (!Array.isArray(before?.rate) || !Array.isArray(before.scenes) || !Number.isSafeInteger(before.length) || !before.scenes.every(s => typeof s?.id === 'string' && Number.isSafeInteger(s.start))) throw new Error('--against requires a resolved plan saved by inspect FILM (without --frame or --words).');
  const a = new Map(before.scenes.map(s => [s.id,s])), b = new Map(after.scenes.map(s => [s.id,s]));
  const scenes = [];
  for (const id of new Set([...a.keys(),...b.keys()])) {
    if (!a.has(id) || !b.has(id)) scenes.push({id,status:a.has(id)?'removed':'added'});
    else {
      const changes = sceneChanges(a.get(id),b.get(id));
      if (Object.keys(changes).length) scenes.push({id,status:'changed',changes});
    }
  }
  return {changes:timelineChanges(before,after),scenes};
}
