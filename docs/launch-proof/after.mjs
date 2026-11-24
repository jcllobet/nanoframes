import before from './before.mjs';

export default {...before,scenes:before.scenes.map(scene => ({...scene,motion:'push.js'}))};
