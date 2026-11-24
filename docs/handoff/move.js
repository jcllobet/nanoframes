const ramp = (frame,start,end) => {
  const t = Math.max(0,Math.min(1,(frame-start)/(end-start)));
  return t*t*(3-2*t);
};

export function mount(body,{poses,props,handoff2D}) {
  const card=body.classList.contains('card');
  const from=f=>{
    const t=ramp(f,2,poses.contact),release=ramp(f,poses.contact,poses.held);
    return new DOMMatrix().translate(102+160*t-60*release,204-13*t+22*release).rotate((card?-11:12)*(1-t));
  };
  const to=f=>{
    const t=ramp(f,3,poses.contact),carry=ramp(f,poses.contact+2,poses.held);
    return new DOMMatrix().translate(419-70*t+101*carry,184+13*t-25*carry).rotate((card?14:-9)*t+(card?-30:28)*carry).scale(1+(card ? .15 : 0)*carry);
  };
  const offset=new DOMMatrix().translate(card?0:12,card?-12:-3);
  const carried=handoff2D({at:poses.contact,from,to,offset});
  const giver=body.querySelector('#giver'),receiver=body.querySelector('#receiver'),object=body.querySelector('#object');
  return ({local})=>{
    giver.style.transform=from(local);receiver.style.transform=to(local);
    object.style.transform=props?.snap?(local<poses.contact?from:to)(local).multiply(offset):carried(local);
    if(card){
      object.style.opacity=.45+.35*ramp(local,5,18)+.20*ramp(local,30,46);
      receiver.style.setProperty('--wipe',local<15 ? `inset(0 ${100*(1-ramp(local,0,15))}% 0 0)` : 'none');
    }
  };
}
