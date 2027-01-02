/* Decorative glass helix. Each strand, bridge and bead is projected and depth sorted.
   The original animation owns the clock, motion controls, visibility and resizing. */
function makeGlassSurface(ctx, dust) {
  const {cos, sin, PI, hypot, min, max, exp} = Math;
  const tau=2*PI;
  function glow(x,y,sx,sy,core,edge='#027afb00') {
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);
    const grad=ctx.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,core);grad.addColorStop(1,edge);
    ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  const night=[
    ['#071b55','#0879c0','#11e5f5','#bdffff','#cafaff'],
    ['#061359','#1952c1','#51b9ff','#dcfaff','#b7f3ff'],
    ['#082142','#127eab','#5be7f4','#eeffff','#a0faff']
  ];
  function bead(material) {
    const tex=document.createElement('canvas');tex.width=tex.height=144;
    const c=tex.getContext('2d'),[shadow,mid,lit,hi,edge]=material;
    c.translate(72,72);c.beginPath();c.arc(0,0,59,0,tau);c.clip();
    function map(g,stops){
      stops.forEach(([v,col])=>g.addColorStop(v,col));
      c.fillStyle=g;c.fillRect(-62,-62,124,124);
    }
    map(c.createRadialGradient(8,-23,0,0,0,62),[
      [0,hi],[.24,lit],[.46,mid],[.75,shadow],[.89,mid],[.94,lit],[.97,edge],[1,'#10243f']
    ]);
    c.globalCompositeOperation='screen';
    map(c.createRadialGradient(-15,38,1,-15,35,48),[[0,hi],[.18,lit],[.8,mid+'20'],[1,shadow+'00']]);
    map(c.createRadialGradient(32,-29,0,32,-29,23),[[0,'#ffffff'],[.17,hi],[.37,lit+'aa'],[1,mid+'00']]);
    c.strokeStyle='#ffffffed';c.lineWidth=3;c.beginPath();c.arc(1,0,54,3.88,5.69);c.stroke();
    c.beginPath();c.ellipse(22,-34,14,5,.43,0,tau);c.fillStyle='white';c.fill();
    c.beginPath();c.ellipse(-33,-19,4,12,.64,0,tau);c.fillStyle='#ffffff99';c.fill();
    c.beginPath();c.arc(-1,-2,49,1.5,2.51);c.strokeStyle='#dbffffbc';c.stroke();
    return tex;
  }
  const day=[
    ['#104880','#2874ca','#53c1ff','#f0ffff','#215d9e'],
    ['#092d6a','#235bb0','#7aaefa','#effbff','#2b5bab'],
    ['#174b84','#3885d5','#8ad8ff','#ffffff','#4c79aa']
  ];
  const nightBeads=night.map(bead),dayBeads=day.map(bead);
  let materials=night,beads=nightBeads;
  const bokeh=document.createElement('canvas');bokeh.width=bokeh.height=96;
  const b=bokeh.getContext('2d'),lens=b.createRadialGradient(48,48,0,48,48,48);
  ['#c0ffff','#43f5ff55','#00c2ff1f','#00b1ed0a','#00b1ed00'].forEach((c,i)=>lens.addColorStop(i/4,c));
  b.fillStyle=lens;b.fillRect(0,0,96,96);
  function spark(x,y,r){ctx.drawImage(bokeh,x-r,y-r,r*2,r*2)}
  function ball(p,r,m){
    ctx.drawImage(beads[m],p.x-1.2*r,p.y-1.2*r,2.4*r,2.4*r);
  }
  function tube(a,b,r,m) {
    const dx=b.x-a.x,dy=b.y-a.y,len=hypot(dx,dy);
    if(len<.1)return;
    let ux=-dy*r/len,uy=dx*r/len;
    if(uy<0) { ux=-ux;uy=-uy }
    const [shadow,mid,lit,hi]=materials[m];
    const g=ctx.createLinearGradient(a.x-ux,a.y-uy,a.x+ux,a.y+uy);
    for(const [i,col] of [[0,lit],[.09,hi],[.2,lit],[.48,mid],[.71,shadow],[.91,mid],[1,lit]])g.addColorStop(i,col);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    ctx.strokeStyle=g;ctx.lineWidth=2*r;ctx.stroke();
  }
  function frame(w,h,t,lift,small,wave,dark) {
    materials=dark ? night : day;
    beads=dark ? nightBeads : dayBeads;
    ctx.save();
    ctx.lineCap='round';ctx.globalAlpha=1;
    const s=min(w/787,h/515),x0=small ? .51 : .575;
    glow(w*x0,h*.48,w*.4,h*.49,dark ? '#0d92d042' : '#69b9ff2b');
    glow(w*.72,h*.12,w*.29,h*.33,dark ? '#20f8ff33' : '#ffffffbf');
    // A narrow band of the point cloud forms a horizon below the glass.
    ctx.save();ctx.translate(0,h*.58);ctx.scale(1,.385);
    wave(t,true);wave(t,false);ctx.restore();
    ctx.globalCompositeOperation=dark ? 'lighter' : 'source-over';
    glow(w*.59,h*.81,w*.39,h*.07,dark ? '#04c9f147' : '#acdafa6b');
    glow(w*.59,h*.81,w*.41,1.2*s,dark ? '#a0ffff95' : '#ffffffee');
    for(let i=0;i<(small?182:396);i++){
      const [u,v,z,k]=dust[i],d=z**6;
      const x=w*u+9*s*sin(t*.6+k*46),y=h*v+10*s*cos(t*.38+z*28);
      const r=(i%15===0?18+35*k:1.1+d*7)*s;
      ctx.globalAlpha=(.26+.65*k)*min(1,u*5)*(i%15===0 ? .22 : .86);
      if(dark) spark(x,y,r*1.7);
      else if(i%15===0) glow(x,y,r,r,'#ffffffec','#ffffff00');
      if(i%15!==0){
        ctx.beginPath();ctx.fillStyle=dark ? '#a3f5ff' : (k>.46 ? '#ffffff' : '#2874ca');ctx.arc(x,y,(.48+1.55*d)*s,0,tau);ctx.fill()
      }
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    const layers=[];
    const rotation=.6*t+lift*.2;
    function strand(u,side){
      const x=u*w;
      const y=h*(.45-(u-x0)*.75+.070*sin((u-x0)*7+PI)+.012*sin(.55*t));
      const slope=h/w*(-.75-.49*cos((u-x0)*7)),norm=hypot(1,slope);
      const deep=exp(-(((u-x0)/.346)**2));
      const rad=(small? .178:.174)*h*(.72+.3*deep);
      const theta=(u-x0)*tau*(small?2.07:2.31)+rotation+side*PI;
      const z=sin(theta),v=rad*cos(theta);
      const off=-rad*z*.13;
      return {x:x+(-slope*v+off)/norm,y:y+(v+off*slope)/norm,
              z,zorder:z+.4*deep,scale:s*(.71+.31*deep)*(1+.1*z),
              alpha:min(1,max(0,(u-(small?-.09:.064))/.28))*min(1,max(0,(1.15-u)*3.8))};
    }
    const mix=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,
      zorder:a.zorder+(b.zorder-a.zorder)*k,alpha:a.alpha+(b.alpha-a.alpha)*k,scale:a.scale+(b.scale-a.scale)*k});
    function emit(a,b,r,m,order=0){
      const p=b?mix(a,b,.5):a;
      layers.push({a,b,r:r*p.scale,m,depth:p.zorder+order,alpha:p.alpha*(.74+.26*p.z)});
    }
    // Rungs are divided at the middle so that the nearer half occludes the farther strand.
    const n=small?22:25;
    for(let i=-3;i<=n+4;i++) {
      const u=x0+(i-n*.5)/n;
      const a=strand(u,0),b=strand(u,1);
      const l=mix(a,b,.472),r=mix(a,b,.528);
      emit(a,l,3.5,i%3===0?1:2,-.1);emit(r,b,3.5,i%3===0?2:0,-.1);
      emit(l,r,1.15,0,-.1);
      emit(l,null,3.9,2);emit(r,null,3.9,0);
      for(let side=0;side<=1;side++){
        let p=side?b:a;
        for(let j=1;j<=4;j++){
          const q=strand(u+j/(n*4),side);
          emit(p,q,6.6,side,-.008);
          if(j<4)emit(q,null,j===2?7.1:5.6,side,.025);
          p=q
        }
        const origin=side?b:a;
        emit(origin,null,13.6,side,.155);
        if(i%2===0)emit(strand(u+.52/n,side),null,8.9,2,.136);
      }
    }
    layers.sort((a,b)=>a.depth-b.depth);
    for(const el of layers){
      const {a,b,r,m,alpha}=el;
      if(alpha<.017||a.x<-w*.12||a.x>w*1.12)continue;
      ctx.globalAlpha=alpha;
      if(b)tube(a,b,r,m);
      else ball(a,r,m);
    }
    ctx.globalCompositeOperation=dark ? 'lighter' : 'source-over';
    for(let i=3;i<=n+2;i+=3) {
      const p=strand(x0+(i-n*.5)/n,(i/3)%2);
      const light=p.alpha*(.25+.72*((sin(i*1.22+rotation)+1)/2)**4);
      ctx.globalAlpha=light;const x=p.x+3*p.scale,y=p.y-8*p.scale;
      if(dark) spark(x,y,44*p.scale);
      else glow(x,y,21*p.scale,21*p.scale,'#ffffffdc','#ffffff00');
      glow(x,y,49*p.scale,1.7*p.scale,dark ? '#8bffffbb' : '#ffffffde');
    }
    ctx.restore();
  }
  return frame;
}
