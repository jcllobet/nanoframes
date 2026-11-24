import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';

const folder=process.argv[2] ?? import.meta.dirname;
function track(file) {
  const rgb=execFileSync('ffmpeg',['-v','error','-i',file,'-map','0:v:0','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{maxBuffer:90_000_000});
  const stride=640*360*3;
  assert.equal(rgb.length,stride*120);
  return Array.from({length:120},(_,frame)=>{
    let x1=0,y1=0,xx=0,xy=0,yy=0,n=0;
    for(let y=117;y<280;y++)for(let x=0;x<640;x++){
      const i=frame*stride+3*(y*640+x),r=rgb[i],g=rgb[i+1],b=rgb[i+2];
      if(!(frame<60 ? r>195 && r-g>45 && g-b>40 : b-r>28 && g-r>15))continue;
      n++;x1+=x;y1+=y;xx+=x*x;xy+=x*y;yy+=y*y;
    }
    assert(n>250,`target not found at ${frame}`);
    const x=x1/n,y=y1/n;
    return {x,y,angle:Math.atan2(2*(xy/n-x*y),xx/n-x*x-yy/n+y*y)*90/Math.PI};
  });
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const before=track(join(folder,'before.mp4')),after=track(join(folder,'after.mp4'));
for(const [name,contact,rotation,scale] of [['tool',24,28,1],['card',84,-30,1.15]]){
  const a=after[contact],b=after[contact+24],dx=a.x-349,dy=a.y-197,t=rotation*Math.PI/180;
  const expected={x:450+scale*(dx*Math.cos(t)-dy*Math.sin(t)),y:172+scale*(dx*Math.sin(t)+dy*Math.cos(t))};
  const snap=dist(before[contact-1],before[contact]),step=dist(after[contact-1],a),release=dist(a,after[contact+1]),carry=dist(expected,b),turn=Math.abs(b.angle-a.angle-rotation);
  assert(snap>65 && step<2 && release<1 && carry<2 && turn<2,`${name}: ${[snap,step,release,carry,turn]}`);
  console.log(`${name}: contact step ${snap.toFixed(2)} → ${step.toFixed(2)} px; next frame ${release.toFixed(2)} px; carried center error ${carry.toFixed(2)} px, angle error ${turn.toFixed(2)}°`);
}
