const properties = new Set(['transform','opacity','clipPath','filter','backgroundColor','color']);

/** Capture CSS endpoints on persistent elements. Returns a seekable draw function; local frame zero is not a playback event. */
export function connectPoses(body, poses, tracks, easing = 'ease-in-out') {
  const entries = Object.entries(poses).sort((a,b) => a[1]-b[1]);
  if (entries.length < 2) throw new Error('connectPoses needs at least two named poses');
  const duration = entries.at(-1)[1];
  const layers = Object.entries(tracks).flatMap(([selector,keys]) => {
    const nodes = [...body.querySelectorAll(selector)];
    if (!nodes.length) throw new Error(`No element matches motion target ${selector}`);
    if (!Array.isArray(keys) || !keys.length || keys.some(k => !properties.has(k))) throw new Error(`Invalid motion properties for ${selector}; use ${[...properties].join(', ')}`);
    return nodes.map(node => ({node,keys,frames:[]}));
  });
  for (const [pose,frame] of entries) {
    body.dataset.pose = pose;
    for (const {node,keys,frames} of layers) {
      const style = body.ownerDocument.defaultView.getComputedStyle(node);
      frames.push({offset:frame/duration,easing,...Object.fromEntries(keys.map(key => [key,style[key]]))});
    }
  }
  body.dataset.pose = entries[0][0];
  const animations = layers.map(({node,frames}) => {
    const a = node.animate(frames,{duration,fill:'both'});
    a.pause(); a.currentTime = 0;
    return a;
  });
  const endpoints = new Set(entries.map(([,frame]) => frame));
  return ({local}) => {
    for (const a of animations) {
      if (local >= duration || endpoints.has(local)) a.cancel();
      else { if (a.playState === 'idle') a.pause(); a.currentTime = local; }
    }
  };
}
