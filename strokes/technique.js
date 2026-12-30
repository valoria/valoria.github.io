'use strict';
// Independent teaching geometries. Coordinates are right, up and toward the net.
(() => {
const $=id=>document.getElementById(id);
const guide={
  Backhand:['Two hands','One hand','Watch the free arm','In the two-handed swing, both hands guide the grip around the body. In the one-handed swing, the free arm opens backward as the hitting arm reaches forward. Pause at contact and switch to the side view.'],
  Forehand:['Compact swing','Longer swing','Compare the size of the backswing','The compact swing keeps the wrist closer to the body during preparation. The longer swing takes the racket farther back before the two paths meet at contact.'],
  Serve:['Platform stance','Pinpoint stance','Track the rear foot','In the platform example the feet stay apart through the knee bend. In the pinpoint example the rear foot moves toward the front foot before the push upward.'],
  Volley:['Low volley','High volley','Look at the knees and racket head','Both models use a short forehand volley. The low volley adds a deeper knee bend to reach the ball. The high volley keeps the contact point near shoulder level.']
};
const colors=['#ffbf64','#81d7ff'];
const add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,n)=>a.map(v=>v*n),sub=(a,b)=>add(a,mul(b,-1));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(t,a,b)=>Math.max(a,Math.min(b,t));
const lerp=(a,b,v)=>add(a,mul(sub(b,a),v));
function curve(keys,f){
  const i=Math.min(4,Math.floor(f)),t=f-i;
  const a=keys[Math.max(0,i-1)],b=keys[i],c=keys[i+1],d=keys[Math.min(5,i+2)];
  return b.map((v,j)=>v+.5*t*((c[j]-a[j])+t*(2*a[j]-5*v+4*c[j]-d[j]+t*(3*(v-c[j])+d[j]-a[j]))));
}
function limb(start,end,pole,a,b){
  const axis=unit(sub(end,start)),d=clamp(norm(sub(end,start)),Math.abs(a-b)+.001,a+b-.001);
  const m=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-m*m));
  const side=unit(sub(pole,mul(axis,dot(axis,pole))));
  return [start,add(start,add(mul(axis,m),mul(side,h))),add(start,mul(axis,d))];
}
let kind='Backhand',progress=.6,playing=false,frame=0,prev=0;
const ready=[.12,1.12,.43],stand=[-.06,1.18,.4],up=[.12,.82,.55];
function posture(k,alt,t){
  const bh=k==='Backhand',sv=k==='Serve',fh=k==='Forehand',vo=k==='Volley',two=bh&&!alt;
  const f=t*5,at=(a,b,c,d,e,g)=>curve([a,b,c,d,e,g],f);
  let right,left,rac,body,feet;
  // Body keys specify height, shoulder yaw, lateral tilt, weight transfer and advance.
  if(bh){
    body=at([.84,0,0,0,0],[.79,1.3,-.04,-.1,.01],[.74,1.42,-.08,-.11,.07],
            [.83,two?.68:1.13,-.04,-.04,.14],[.88,two?-.64:.12,.04,.04,.17],[.84,0,0,0,.1]);
    right=at(ready,[-.39,1.19,-.17],[-.48,.8,.02],two?[-.34,1.05,.52]:[-.46,1.03,.64],
             two?[.31,1.58,.34]:[.58,1.68,.38],ready);
    left=at(stand,[-.5,1.33,-.26],[-.56,1,-.06],[-.32,1.07,-.24],[-.7,1.5,-.2],stand);
    rac=at(up,[-.42,.76,-.54],[-.85,-.24,-.45],[-.95,.23,.19],two?[.55,.7,-.4]:[.35,.9,.28],up);
    feet=at([-.29,.02,.28,.01],[-.3,0,.24,.09],[-.3,0,.12,.4],[-.3,0,.12,.41],[-.3,0,.12,.41],[-.26,.13,.28,.1]);
  }else if(fh){
    body=at([.84,0,0,0,0],[.8,alt?-1.29:-.84,.02,.08,0],[.755,-1,.03,.1,0],[.83,-.23,0,.03,.1],[.885,.98,-.03,-.05,.13],[.84,0,0,0,.1]);
    right=at(ready,alt?[.48,1.43,-.57]:[.48,1.24,-.06],alt?[.55,.85,-.33]:[.43,.93,.02],[.59,1.03,.39],[-.26,1.65,.34],ready);
    left=at(stand,[-.05,1.4,.57],[.03,1.23,.53],[-.32,1.17,.3],[-.45,1.15,.15],stand);
    rac=at(up,[.37,.78,-.48],[.62,-.35,-.68],[.98,.14,.13],[-.48,.73,-.55],up);
    feet=at([-.28,0,.3,0],[-.32,.1,.35,-.08],[-.32,.1,.35,-.08],[-.32,.1,.35,-.08],[-.32,.1,.27,.06],[-.27,.1,.28,.1]);
  }else if(sv){
    body=at([.88,-.77,0,0,0],[.8,-1.12,.04,.04,0],[.76,-1.23,.09,.01,.01],[.99,-.34,-.14,-.04,.12],[.84,.91,-.17,-.08,.34],[.84,0,0,0,.52]);
    right=at([.09,.94,.26],[.48,1.17,-.36],[.29,1.47,-.54],[.22,2.15,.23],[-.42,1,.47],ready);
    left=at([-.06,1.06,.35],[-.2,1.55,.46],[-.17,1.92,.32],[-.33,1.11,.25],[-.45,1.17,.11],stand);
    rac=at([-.4,-.47,.72],[.55,.5,-.69],[.09,-.97,-.25],[.16,.96,.17],[-.64,-.67,-.33],up);
    const initial=[-.15,.19,.23,-.22],load=alt?[-.15,.19,.04,.08]:initial;
    feet=at(initial,initial,load,load,[-.16,.53,.3,-.01],[-.28,.58,.27,.48]);
  }else{
    const h=alt?.82:.59;
    body=at([.83,0,0,0,0],[.78,-.45,.03,.08,0],[h,-.72,alt?.03:.15,.09,.08],[h,-.55,alt?.03:.18,.09,.18],[h+.04,-.23,.08,.05,.21],[.83,0,0,0,.24]);
    right=at(ready,[.4,1.24,.2],[.51,alt?1.39:.83,.17],[.54,alt?1.47:.67,.49],[.39,alt?1.34:.73,.59],ready);
    left=at(stand,[-.18,1.31,.34],[-.31,h+.5,.25],[-.42,h+.38,.15],[-.37,1.24,.09],stand);
    rac=at(up,[.58,.79,0],[.85,alt?.54:-.2,.01],[.9,alt?.46:-.17,.24],[.7,.27,.69],up);
    feet=at([-.27,.01,.28,0],[-.27,0,.34,0],[-.14,.21,.34,0],[-.12,.52,.34,0],[-.12,.52,.34,0],[-.25,.38,.28,.18]);
  }
  // Re-center the schematic court for a continuous return to ready position.
  const endZ=sv?.52:vo?.24:.1;
  const ease=clamp(f-4,0,1);
  const retreat=endZ*ease*ease*(3-2*ease);
  body[4]-=retreat;
  feet[1]-=retreat;feet[3]-=retreat;
  if(f>=4){
    const target=sv?[-.15,.19,.23,-.22]:bh?[-.29,.02,.28,.01]:fh?[-.28,0,.3,0]:[-.27,.01,.28,0];
    const base=sv?[-.28,.06,.27,-.04]:bh?[-.26,.03,.28,0]:fh?[-.27,0,.28,0]:[-.25,.14,.28,-.06];
    feet=add(feet,mul(sub(target,base),ease*ease*(3-2*ease)));
    if(sv){
      body[0]+=.04*ease; body[1]-=.77*ease;
      right=lerp(right,[.09,.94,.26],ease);left=lerp(left,[-.06,1.06,.35],ease);rac=lerp(rac,[-.4,-.47,.72],ease);
    }
    if(vo)body[0]-=.01*ease;
  }
  const [height,yaw,lean,x,z]=body;
  const axis=(a,d)=>[Math.cos(a)*d,0,Math.sin(a)*d];
  const hip=[x,height,z],chest=add(hip,[lean,Math.sqrt(.51**2-lean**2-.11**2),.11]);
  const sh=add(axis(yaw,.196),[0,sv?-lean*.6:0,0]),pel=axis(yaw*.56,.119);
  const legs=[],arms=[];
  for(const s of [-1,1]){
    const ankle=[feet[s+1],.07,feet[s+2]];
    const takeoff=sv?Math.max(0,1-Math.abs(f-3)*1.8):0;
    if(sv)ankle[1]+=.14*takeoff+(s===1?.25*Math.max(0,1-Math.abs(f-4)):0);
    if(!sv&&((bh&&s===1)||(vo&&s===-1)))ankle[1]+=.057*Math.max(0,1-Math.abs(f-1.6)*1.9);
    legs.push(limb(add(hip,mul(pel,s)),ankle,[.75*s-Math.sin(yaw)*.6,0,1],.45,.445));
  }
  rac=unit(rac);
  const hand=limb(add(chest,sh),right,[1,-1,-.85],.327,.312);
  if(two){
    // Constrain the shared grip using alternating projections onto both arm reaches.
    let p=hand[2];
    for(let n=0;n<6;n++){
      const q=limb(sub(chest,sh),add(p,mul(rac,.1)),[-1,-1,-.85],.327,.312)[2];
      p=limb(add(chest,sh),sub(q,mul(rac,.1)),[1,-1,-.85],.327,.312)[2];
    }
    right=p; left=add(p,mul(rac,.1));
  }
  arms.push(limb(sub(chest,sh),left,[-1,-1,-.85],.327,.312),two?limb(add(chest,sh),right,[1,-1,-.85],.327,.312):hand);
  return {chest,hip,head:add(chest,[lean*.3,.222,.035]),arms,legs,rac,handle:arms[1][2]};
}

// Orthographic view with a small downward tilt. Angle changes re-project the same 3D joints.
function draw(canvas,models){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const ctx=canvas.getContext('2d'),dpi=Math.min(2,window.devicePixelRatio||1);
 if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi)){
   canvas.width=Math.round(w*dpi);canvas.height=Math.round(h*dpi);
 }
 ctx.setTransform(dpi,0,0,dpi,0,0);
 const a=+$('angle').value,cs=Math.cos(a),sn=Math.sin(a);
 const scale=Math.min(w/(kind==='Serve'?2.42:3.05),h/(kind==='Serve'?3.34:2.84));
 const base=h*.895,sz=clamp(scale/120,.65,1.12);
 const project=([x,y,z])=>[w/2+scale*(x*cs-z*sn),base-scale*(y*.984+.18*(x*sn+z*cs))];
 function path(arr,c,width,dashed=false){
   ctx.beginPath();
   arr.forEach((p,i)=>i?ctx.lineTo(...project(p)):ctx.moveTo(...project(p)));
   ctx.lineWidth=width;ctx.strokeStyle=c;ctx.setLineDash(dashed?[4,5]:[]);ctx.stroke();
 }
 function circle(p,r,c,b,sw){
   ctx.beginPath();ctx.arc(...project(p),r,0,Math.PI*2);
   ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=b;ctx.lineWidth=sw;ctx.setLineDash([]);ctx.stroke();
 }
 const night='#0b2130';
 const sky=ctx.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,night);sky.addColorStop(1,'#113344');
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 ctx.lineCap='round';ctx.lineJoin='round';
 const ground=(x,z)=>[(x*cs+z*sn),0,(-x*sn+z*cs)];
 for(let j=-6;j<=6;j++){
   path([ground(-5,j*.55),ground(5,j*.55)],'#1f4252',1);
   path([ground(.55*j,-3.3),ground(.55*j,3.3)],'#1f4252',1);
 }
 path([[-4,0,-.37],[4,0,-.37]],'#467283',1.7);
 path([[0,0,-.37],[0,0,-.23]],'#467283',2);
 for(const index of models){
   const c=colors[index],p=posture(kind,index===1,progress);
   const {hip,chest,head,arms,legs,handle,rac}=p;
   ctx.globalAlpha=models.length===2?.82:1;
   const width=sz*(models.length===2?4.3:5.5);
   const rod=(a,b,color=c,m=1)=>{
     path([a,b],night,width*m+2.8*sz);
     path([a,b],color,width*m);
   };
   for(const [u,v,z] of legs){
     const tip=add(z,[(z[0]-hip[0])*.17,-.052,.143]);
     rod(z,tip,c,.85);
     rod(u,v);rod(v,z);
   }
   const [L,R]=arms;
   rod(legs[0][0],legs[1][0]);rod(L[0],R[0]);
   rod(legs[0][0],L[0],c,.67);rod(legs[1][0],R[0],c,.67);
   rod(chest,head,c,.72);
   circle(head,.101*scale,night,c,3.25*sz);
   for(const [u,v,z] of arms){rod(u,v);rod(v,z)}
   for(const pnt of [...arms,...legs].flat())circle(pnt,4.8*sz,night,c,2.3*sz);
   const center=add(handle,mul(rac,.5));
   const tangent=unit(cross([.14,.14,1],rac));
   const rim=angle=>add(center,add(mul(rac,.175*Math.cos(angle)),mul(tangent,.125*Math.sin(angle))));
   const rimPoints=Array.from({length:49},(_,i)=>rim(i*Math.PI/24));
   const throat=add(handle,mul(rac,.227));
   path([sub(handle,mul(rac,.045)),throat],c,4*sz);
   path([rim(2.42),throat,rim(3.86)],c,2.3*sz);
   for(const t of [.55,1.02,1.57,2.12,2.59]){
     path([rim(t),rim(-t)],c+'70',1);
     path([rim(t-Math.PI/2),rim(Math.PI*1.5-t)],c+'70',1);
   }
   path(rimPoints,c,2.6*sz);
   circle(handle,4.6*sz,c,night,1.5*sz);
   if(Math.abs(progress-.6)<.035)circle(center,.04*scale,'#e4fc63',night,1.3);
   ctx.globalAlpha=1;
 }
}
function paint(){
 const both=$('overlay').checked;
 $('stage').classList.toggle('join',both);
 draw($('c0'),both?[0,1]:[0]);if(!both)draw($('c1'),[1]);
 const phase=progress<.08?'Ready':progress<.33?'Preparation':progress<.565?'Acceleration':progress<.635?'Contact':progress<.87?'Follow-through':'Recovery';
 if($('phase').textContent!==phase)$('phase').textContent=phase;
 $('progress').value=Math.round(progress*1000);
 $('progress').setAttribute('aria-valuetext',phase+' · '+Math.round(progress*100)+'%');
}
function stop(){
 cancelAnimationFrame(frame);playing=false;prev=0;$('play').textContent='Play';
}
function tick(ts){
 if(!playing)return;
 if(prev)progress+=(ts-prev)*+$('speed').value/3250;
 prev=ts;
 if(progress>=1){
   if($('loop').checked)progress=progress%1;
   else{progress=1;stop()}
 }
 paint();
 if(playing)frame=requestAnimationFrame(tick);
}
function start(){
 if(progress>=.999)progress=0;
 playing=true;$('play').textContent='Pause';frame=requestAnimationFrame(tick);
}
function choose(next){
 const redo=playing;
 stop();kind=next;progress=redo?0:.6;
 const [a,b,title,detail]=guide[kind];
 $('name0').textContent=a;$('name1').textContent=b;
 $('cue').textContent=title;$('explain').textContent=detail;
 $('c0').setAttribute('aria-label',kind+' · '+a);
 $('c1').setAttribute('aria-label',kind+' · '+b);
 document.querySelectorAll('.tabs button').forEach(el=>el.setAttribute('aria-pressed',String(el.textContent===kind)));
 paint();if(redo)start();
}
document.querySelectorAll('.tabs button').forEach(el=>el.addEventListener('click',()=>choose(el.textContent)));
$('play').addEventListener('click',()=>{if(playing)stop();else{start()}});
$('progress').addEventListener('input',()=>{stop();progress=+$('progress').value/1000;paint()});
$('hit').addEventListener('click',()=>{stop();progress=.6;paint()});
$('overlay').addEventListener('change',paint);$('angle').addEventListener('change',paint);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
new ResizeObserver(paint).observe($('arena'));
choose(kind);
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){progress=0;start()}
})();
