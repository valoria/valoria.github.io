'use strict';
(() => {
  const $=id=>document.getElementById(id), video=$('film'), data=window.courtReplays;
  const speed=$('speed'), seek=$('playhead'), ctrl=$('run-replay');
  const shots=Array.from(document.querySelectorAll('.switch button'));
  const firstIn=group=>data.find(row=>row.group===group);
  const gameLabels={359:'8–7 · 40–15',360:'8–7 · 40–30',421:'Tiebreak · 5–3'};
  const num=v=>v.toFixed(2);
  const pathFor=r=>'./replays/'+r.id+'.mp4';
  let selected,sequence,raf=0,stamp=-1,activeStroke='Backhand';
  const broadcastId='TUikJi0Qhhw', offline=location.protocol==='file:';
  let hd=!offline;
  const clock=s=>[Math.floor(s/3600),Math.floor(s/60)%60,s%60]
    .map((v,i)=>i?String(v).padStart(2,'0'):v).join(':');
  // YouTube uses the original match clock for both ends of the excerpt.
  function renderSource(){
    const r=selected,{start,end}=r.hd,host=$('broadcast-screen');
    video.pause();
    $('watch-hd').setAttribute('aria-pressed',String(hd));
    $('watch-guide').setAttribute('aria-pressed',String(!hd));
    $('broadcast').hidden=!hd;
    $('guide-view').hidden=hd;
    host.replaceChildren();
    $('hd-clock').textContent=clock(start)+' – '+clock(end)+' · '+(end-start)+' s';
    $('watch-youtube').href='https://www.youtube.com/watch?v='+broadcastId+'&t='+start+'s';
    if(hd&&!offline){
      const frame=document.createElement('iframe');
      frame.title='Wimbledon 2019 final, point '+r.point+'. '+r.title;
      frame.allow='fullscreen; picture-in-picture; encrypted-media; autoplay';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src='https://www.youtube-nocookie.com/embed/'+broadcastId+
        '?start='+start+'&end='+end+'&playsinline=1&rel=0';
      host.append(frame);
    }
    if(offline){
      host.hidden=true;
      $('hd-tip').textContent='Open this point on YouTube with an internet connection. The ball guide works offline.';
    }
    $('cue-title').textContent=hd?'Shot sequence · time into replay':'Jump to a shot or bounce';
    $('chapters').classList.toggle('broadcast-cues',hd);
    $('chapters').replaceChildren(...r.events.map(e=>{
      const el=hd?document.createElement('div'):button(e.label,()=>jump(e.frame-r.first));
      const t=document.createElement('span');
      t.textContent=num(hd?(r.id+e.frame)/25-start:(e.frame-r.first)/25)+' s';
      if(hd)el.textContent=e.label;
      el.prepend(t);el.className=e.type;
      if(hd&&e.frame===r.focus)el.classList.add('contact');
      return el;
    }));
    if(!hd){
      stamp=-1;
      display();
    }
  }
  for(const name of ['watch-guide','watch-hd'])$(name).addEventListener('click',()=>{
    if(hd===(name==='watch-hd'))return;
    hd=!hd;
    renderSource();
  });
  // Each segment joins two hand-placed screen coordinates at real event frames.
  // The guide is deliberately dashed. No measured 3D flight is implied.
  function buildGuide(r){
    const a=r.events, list=[];
    for(let i=0;i<a.length-1;i++){
      const p=a[i],q=a[i+1],dt=q.frame-p.frame;
      const far=p.side==='far',toGround=q.type==='bounce',serve=p.type==='serve';
      const rise=far?dt*dt*.03:Math.max(dt*dt*.022,(p.y+q.y)/2-57);
      const lift=toGround?(serve?3:Math.min(32,rise)):Math.min(13,dt*dt*.047);
      const line=[];
      for(let j=0;j<=dt;j++){
        const t=j/dt;
        const f=far&&p.side!==q.side?t/(1+.63*(1-t)):!far&&p.side!==q.side?t/(1-.40*(1-t)):t;
        const y=p.y+(q.y-p.y)*f-4*lift*t*(1-t);
        line.push([p.x+(q.x-p.x)*f,y].map(v=>v.toFixed(2)).join(','));
      }
      list.push(line);
    }
    return list;
  }
  function showAt(n){
    if(!selected||n===stamp)return;
    stamp=n;
    const a=selected.events,frame=selected.first+n;
    let i=0;
    while(i<a.length-1&&frame>=a[i+1].frame)i++;
    const j=Math.min(i,a.length-2),line=sequence[j],dx=Math.max(0,Math.min(line.length-1,frame-a[j].frame));
    const xy=line[dx].split(',');
    const tail=line.slice(Math.max(0,dx-10),dx+1);
    if(j&&tail.length<11)tail.unshift(...sequence[j-1].slice(tail.length-12,-1));
    $('guide').setAttribute('d','M'+line.join(' L'));
    $('trail').setAttribute('d','M'+tail.join(' L'));
    $('ball').setAttribute('transform','translate('+xy.join(' ')+')');
    $('spot').setAttribute('transform','translate('+line[line.length-1].replace(',',' ')+')');
    $('route').style.opacity=frame<a[0].frame||frame>a[a.length-1].frame?'.35':'1';
    $('ball').style.display=frame<a[0].frame||frame>a[a.length-1].frame?'none':'';
    $('cue-label').textContent=frame<a[0].frame?'Preparation':a[i].label;
    $('elapsed').textContent=num(n/25)+' / '+num((selected.last-selected.first)/25)+' s';
    if(!hd)for(const [k,b] of [...$('chapters').children].entries()){
      if(i===k&&frame>=a[0].frame)b.setAttribute('aria-current','step');
      else b.removeAttribute('aria-current');
    }
    seek.value=n;
    seek.setAttribute('aria-valuetext',num(n/25)+' seconds, '+$('cue-label').textContent);
  }
  function display(){
    if(!selected)return;
    showAt(Math.min(+seek.max,Math.floor(video.currentTime*25+.001)));
  }
  function loop(){display();if(!video.paused&&!video.ended)raf=requestAnimationFrame(loop)}
  function jump(n){
    video.pause();
    const frame=Math.min(+seek.max,Math.max(0,n));
    video.currentTime=(frame+.15)/25;showAt(frame);
  }
  function button(label,action){
    const b=document.createElement('button');b.type='button';b.textContent=label;
    b.addEventListener('click',action);return b;
  }
  function choose(r,update=true){
    if(!r)return;
    video.pause();ctrl.textContent='Play';
    selected=r;sequence=buildGuide(r);stamp=-1;
    $('replay-error').hidden=true;
    $('take-title').textContent=r.title;$('take-copy').textContent=r.story;
    $('take-identity').textContent='Point '+r.point+' · '+(gameLabels[r.point]||r.player+' · '+r.group);
    $('take-file').href=pathFor(r);
    $('choices').replaceChildren(...data.filter(v=>v.group===r.group).map(v=>{
      const b=button(gameLabels[v.point]||v.player,()=>choose(v));
      b.setAttribute('aria-pressed',String(v.id===r.id));return b;
    }));
    $('tactic-switch').textContent=r.group==='Key points'?'Back to '+activeStroke.toLowerCase():'Key points';
    $('tactic-switch').setAttribute('aria-pressed',String(r.group==='Key points'));
    $('replay-group').textContent=r.group==='Key points'?'Deciding set':r.group+' replay';
    video.setAttribute('aria-label','Wimbledon final, point '+r.point+'. '+r.title);
    video.src=pathFor(r);
    video.defaultPlaybackRate=+speed.value;video.playbackRate=+speed.value;
    seek.max=r.last-r.first;
    const start=r.events[0].frame-r.first;
    renderSource();
    showAt(start);
    video.onloadedmetadata=()=>{
      video.currentTime=(start+.15)/25;
      video.playbackRate=+speed.value;
    };
    video.load();
    if(update&&location.protocol!=='file:')history.replaceState(null,'','#replay-'+r.point);
  }
  function openPoint(r){
    if(!r)return;
    if(r.group!=='Key points'&&activeStroke!==r.group){
      shots.find(btn=>btn.textContent===r.group).click();
    }
    if(selected!==r)choose(r);
    $('match-replay').scrollIntoView({block:'start'});
  }
  function play(){
    if(!video.paused){video.pause();return}
    if(video.ended||+seek.value>=+seek.max-1)video.currentTime=0;
    video.playbackRate=+speed.value;
    video.play().catch(e=>{if(e.name!=='AbortError')$('replay-error').hidden=false});
  }
  ctrl.addEventListener('click',play);
  $('screen').addEventListener('click',play);
  $('restart').addEventListener('click',()=>{video.currentTime=0;if(video.paused)play()});
  $('on-ball').addEventListener('change',()=>{$('route').style.display=$('on-ball').checked?'':'none'});
  $('step-back').addEventListener('click',()=>jump(+seek.value-1));
  $('step-ahead').addEventListener('click',()=>jump(+seek.value+1));
  speed.addEventListener('change',()=>video.playbackRate=+speed.value);
  seek.addEventListener('input',()=>jump(+seek.value));
  video.addEventListener('play',()=>{ctrl.textContent='Pause';cancelAnimationFrame(raf);loop()});
  video.addEventListener('pause',()=>{ctrl.textContent='Play';cancelAnimationFrame(raf);display()});
  video.addEventListener('seeked',display);
  video.addEventListener('timeupdate',display);
  video.addEventListener('error',()=>{$('replay-error').hidden=false});
  video.addEventListener('ended',()=>{ctrl.textContent='Replay'});
  $('tactic-switch').addEventListener('click',()=>{
    if(selected.group==='Key points')choose(firstIn(activeStroke));else choose(firstIn('Key points'));
  });
  for(const btn of shots)btn.addEventListener('click',()=>{
    activeStroke=btn.textContent;choose(firstIn(activeStroke));
  });
  document.addEventListener('click',e=>{
    const link=e.target.closest('[data-point],[data-clip]');
    if(!link||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const r=data.find(v=>v.point===+link.dataset.point||v.id===+link.dataset.clip);
    if(r){e.preventDefault();openPoint(r)}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
  const fromHash=()=>data.find(r=>location.hash==='#replay-'+r.point);
  window.addEventListener('hashchange',()=>{const r=fromHash();if(r)openPoint(r)});
  const initial=fromHash();
  if(initial)openPoint(initial);else choose(firstIn(activeStroke),false);
})();
