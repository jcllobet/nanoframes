const ns = 'http://www.w3.org/2000/svg';
function element(parent, tag, attrs, text) {
  const el = document.createElementNS(ns,tag);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  if (text !== undefined) el.textContent = text;
  parent.append(el); return el;
}

export async function mount(host, { asset, props }) {
  const response = await fetch(asset(props.data));
  if (!response.ok) throw new Error(`Missing data: ${props.data}`);
  const rows = (await response.text()).trim().split(/\r?\n/).slice(1).map(line => {
    const [name,value] = line.split(','); return { name, value:Number(value) };
  });
  if (!rows.length || rows.length>6 || rows.some(r => !r.name || !Number.isFinite(r.value) || r.value < 0)) throw new Error('Expected 1–6 nonnegative mode,trips rows');
  const svg = element(host,'svg',{ viewBox:'0 0 720 720', width:720, height:720, 'font-family':'Arial, sans-serif', fill:'#142336' });
  element(svg,'rect',{ width:720,height:720,fill:'#fff7e9' });
  const label = (x,y,size,text) => element(svg,'text',{x,y,'font-size':size},text);
  label(42,59,16,'CIVIC ATLAS     /     MOBILITY STUDY     001');
  label(40,150,47,props.title); label(42,198,22,props.unit);
  const maximum = Math.max(1,...rows.map(r=>r.value));
  const bars = rows.map((row,i) => {
    const y = 263+i*345/rows.length;
    label(42,y+24,23,row.name);
    element(svg,'rect',{ x:165,y,width:385,height:31,fill:'#e0ded8' });
    const bar = element(svg,'rect',{ x:165,y,width:0,height:31,fill:i===0?'#d05232':'#325c71' });
    const value = label(575,y+25,27,'');
    return { bar,value,n:row.value };
  });
  label(42,659,16,'Illustrative data   /   edit transit.csv');
  return ({ local }) => bars.forEach(({bar,value,n},i) => {
    const p = 1-(1-Math.min(1,Math.max(0,(local-i*5)/35)))**3;
    bar.setAttribute('width',String(385*n*p/maximum)); value.textContent=String(Math.round(n*p));
  });
}
