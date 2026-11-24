import film from './after.mjs';
export default {...film,scenes:film.scenes.map(scene=>({...scene,props:{snap:true}}))};
