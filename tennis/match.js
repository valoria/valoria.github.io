'use strict';
(() => {
  const el = id => document.getElementById(id);
  const put = (id, value) => {el(id).textContent = value};
  const data = JSON.parse(el('data').textContent).map(([id,set,game,server,winner,shots,f,d]) =>
    ({id,set,game,server,winner,shots,f,d,group:shots===0?0:shots<=4?1:shots<=8?2:3,
      gap:f-d, receiver:server===1?f-d:d-f}));
  const names = ['','Djokovic','Federer'];
  const labels = ['Double fault','1–4 shots','5–8 shots','9+ shots'];
  const filters = ['set','server','shots'].map(el);
  const jumps = [...document.querySelectorAll('[data-point]')];
  const fmt = (number,n=1) => number.toLocaleString('en-US',{minimumFractionDigits:n,maximumFractionDigits:n});
  const metres = (n,digits=1) => fmt(n,digits)+' m';
  const pct = n => fmt(100*n)+'%';
  const sum = (rows, key) => rows.reduce((a,v)=>a+v[key],0);
  const leader = gap => gap>0?'Federer':'Djokovic';
  const plot = el('plot'), slider = el('slider');
  let chosen = [], totals = [], cursor = 0, px, py, pick;
  function svg(type, attributes, content) {
    const node = document.createElementNS('http://www.w3.org/2000/svg',type);
    for (const [k,v] of Object.entries(attributes)) node.setAttribute(k,v);
    if (content!=null) node.textContent=content;
    plot.append(node);
    return node;
  }
  function draw(){
    if (!chosen.length || !plot.clientWidth) return;
    const w = plot.clientWidth,h=plot.clientHeight, left=46,right=w-12,bottom=h-29,top=30;
    const n=chosen.length;
    plot.replaceChildren();
    plot.setAttribute('viewBox','0 0 '+w+' '+h);
    const min=Math.min(...totals),max=Math.max(...totals);
    const rough=Math.max((max-min)/4,.05);
    const unit=10**Math.floor(Math.log10(rough));
    const step=[1,2,2.5,5,10].find(t=>t*unit>=rough)*unit;
    let lo=Math.floor(min/step)*step,hi=Math.ceil(max/step)*step;
    if(hi===lo) hi=lo+step;
    px=i=>left+(right-left)*i/n;
    py=v=>top+(bottom-top)*(hi-v)/(hi-lo);
    pick=x=>Math.max(0,Math.min(n-1,Math.round((x-left)*n/(right-left))-1));
    const line=(x1,y1,x2,y2,stroke,more={})=>svg('line',{x1,y1,x2,y2,stroke,...more});
    const label=(x,y,s,anchor='middle')=>svg('text',{x,y,'text-anchor':anchor},s);
    for(let tick=lo;tick<=hi+step*.001;tick+=step){
      const v=Number(tick.toFixed(4)),y=py(v);
      line(left,y,right,y, v===0?'var(--muted)':'var(--grid)');
      label(left-7,y+4,(v>0?'+':'')+v,'end');
    }
    let start=0;
    while(start<n){
      const set=chosen[start].set;
      let end=start+1;
      while(end<n&&chosen[end].set===set) end++;
      if(start) line(px(start),top,px(start),bottom,'var(--border,#95a9ad)',{'stroke-dasharray':'3 4'});
      const dx=px(end)-px(start);
      if(dx>19) label((px(start)+px(end))/2,16,(dx>54?'Set ':'S')+set);
      start=end;
    }
    const points=totals.map((v,i)=>px(i)+','+py(v)).join(' ');
    const zero=py(0);
    for (const [id,y,height,color] of [['above',top,bottom>=zero?zero-top:0,'var(--green)'],['below',zero,bottom-zero,'var(--purple)']]){
      if(height<=0)continue;
      const clip=svg('clipPath',{id});
      clip.append(svg('rect',{x:left-1,y:y===top?y-2:y,width:right-left+2,height:height+2}));
      svg('polygon',{points:points+' '+right+','+zero,fill:color,opacity:.115,'clip-path':'url(#'+id+')'});
      svg('polyline',{points,stroke:color,fill:'none','stroke-width':2,'stroke-linejoin':'round','clip-path':'url(#'+id+')'});
    }
    const ticks=Math.min(n,w<500?4:7);
    for(let i=1;i<=ticks;i++){
      const k=Math.round(i*n/ticks);
      label(px(k),h-7,chosen[k-1].id,i===ticks?'end':'middle');
    }
    if(n>1) label(left,h-7,w<400?'Pt.':'Point','start');
    line(0,top,0,bottom,'var(--muted)',{id:'guide','stroke-dasharray':'3 3'});
    svg('circle',{id:'spot',r:5,stroke:'var(--paper)','stroke-width':2});
    updatePoint(cursor);
  }
  function updatePoint(i){
    if(!chosen.length) return;
    cursor=Math.min(Math.max(i,0),chosen.length-1);
    const p=chosen[cursor],value=totals[cursor+1],x=px(cursor+1);
    const guide=el('guide'),spot=el('spot');
    guide.setAttribute('x1',x);guide.setAttribute('x2',x);
    spot.setAttribute('cx',x);spot.setAttribute('cy',py(value));
    spot.setAttribute('fill',value<0?'var(--purple)':'var(--green)');
    slider.value=cursor;
    slider.setAttribute('aria-valuetext','Point '+p.id+', '+p.shots+' shots, Federer '+metres(p.f/1000,2)+', Djokovic '+metres(p.d/1000,2));
    el('prev').disabled=cursor===0;el('next').disabled=cursor===chosen.length-1;
    put('point','Point '+p.id);
    const tb=([1,3].includes(p.set)&&p.game===13)||(p.set===5&&p.game===25);
    put('meta','Set '+p.set+'  ·  '+(tb?'Tiebreak':'Game '+p.game)+'  ·  '+names[p.server]+' served');
    put('rally',p.shots===0?'Double fault':p.shots+' shot'+(p.shots===1?'':'s'));
    put('serve',names[p.winner]+' won the point.');
    for(const k of ['f','d']){
      put(k+'point',metres(p[k]/1000,2));
      el(k+'bar').style.width=100*p[k]/Math.max(p.f,p.d,1)+'%';
    }
    put('explain',p.gap===0?'Both covered the same distance.':leader(p.gap)+' covered '+metres(Math.abs(p.gap)/1000,2)+' more on this point.');
    put('running','Through point '+p.id+' in this selection, '+(value===0?'both totals were equal.':leader(value)+' covered '+metres(Math.abs(value),2)+' more.'));
    for(const b of jumps)b.setAttribute('aria-pressed',String(+b.dataset.point===p.id));
  }
  function render(target){
    const [s,v,r]=filters.map(f=>f.value);
    chosen=data.filter(p=>(!s||p.set===+s)&&(!v||p.server===+v)&&(!r||p.group===+r));
    const n=chosen.length;
    put('count',n+' of '+data.length+' points');
    el('empty').hidden=n>0;
    el('results').hidden=el('breakdown').hidden=!n;
    if(!n){for(const b of jumps)b.setAttribute('aria-pressed','false');return}
    const f=sum(chosen,'f'),d=sum(chosen,'d'),rec=chosen.filter(p=>p.receiver>0).length;
    put('F',metres(f/1000));put('D',metres(d/1000));
    put('favg',metres(f/n/1000,2)+' per point');put('davg',metres(d/n/1000,2)+' per point');
    put('diff',metres(Math.abs(f-d)/1000,2));put('farther',f===d?'Equal distance':leader(f-d)+' ran farther');
    put('share',pct(rec/n));put('nrec',rec+' of '+n+' points');
    totals=[0];let mm=0;
    chosen.forEach(p=>totals.push((mm+=p.gap)/1000));
    put('first','#'+chosen[0].id);put('last','#'+chosen[n-1].id);
    slider.max=n-1;slider.disabled=n===1;
    cursor=chosen.findIndex(p=>p.id===target);
    if(cursor<0)cursor=n-1;
    el('rows').replaceChildren();
    labels.forEach((label,g)=>{
      const group=chosen.filter(p=>p.group===g),k=group.length;
      if(!k)return;
      const a=sum(group,'f'),b=sum(group,'d');
      const row=el('rows').insertRow();
      for(const value of [label,k,fmt(a/k/1000,2),fmt(b/k/1000,2),pct(k/n),pct((a+b)/(f+d))]){
        row.insertCell().textContent=String(value);
      }
    });
    const long=chosen.filter(p=>p.shots>=9);
    const gap=sum(chosen,'receiver')/n/1000;
    put('takeaway',long.length&&long.length<n?
      'Rallies of nine shots or more accounted for '+pct(long.length/n)+' of these points and '+pct((sum(long,'f')+sum(long,'d'))/(f+d))+' of the combined distance.':
      'Across this selection, the receiver averaged '+metres(Math.abs(gap),2)+(gap>=0?' more':' less')+' per point than the server.');
    draw();
  }
  function reset(id){filters.forEach(f=>f.value='');render(id)}
  for(const filter of filters)filter.addEventListener('change',()=>render());
  el('clear').addEventListener('click',()=>reset(242));
  jumps.forEach(b=>b.addEventListener('click',()=>reset(+b.dataset.point)));
  slider.addEventListener('input',()=>updatePoint(+slider.value));
  el('prev').addEventListener('click',()=>updatePoint(cursor-1));
  el('next').addEventListener('click',()=>updatePoint(cursor+1));
  function at(e){updatePoint(pick(e.clientX-plot.getBoundingClientRect().left))}
  plot.addEventListener('pointerdown',at);
  plot.addEventListener('pointermove',e=>{if(e.buttons===1)at(e)});
  render(242);
  new ResizeObserver(draw).observe(plot);
})();
