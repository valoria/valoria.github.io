'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const put=(id,s)=>{$(id).textContent=s};
  const data=JSON.parse($('data').textContent);
  const choices=[...document.querySelectorAll('.switch button')];
  const metrics={
    wrist_span:['Wrist separation','Straight-line distance between the two wrists in the image.'],
    wrist_y:['Right wrist height','Height above the shoulder midpoint. Negative values mean the wrist is below it.'],
    ankle_span:['Stance width','Horizontal distance between the ankles as seen by the camera.']
  };
  const preferred={Backhand:'wrist_span',Forehand:'wrist_y',Serve:'wrist_y',Volley:'ankle_span'};
  const players=[['Federer','f','var(--green)'],['Djokovic','d','var(--purple)']];
  const plot=$('plot'),time=$('time'),select=$('metric');
  const num=x=>x.toFixed(2).replace('-','−');
  const signed=x=>(x>0?'+':'')+num(x);
  const ms=i=>(i-4)*80;
  let stroke='Backhand', info, x,y, nearest;
  function svg(type,props,s){
    const el=document.createElementNS('http://www.w3.org/2000/svg',type);
    for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
    if(s!==undefined)el.textContent=s;
    plot.append(el);return el;
  }
  function update(i){
    i=Math.max(0,Math.min(8,i));
    time.value=i;
    const t=ms(i);
    const phase=t===0?'Stroke mark':Math.abs(t)+' ms '+(t>0?'after':'before');
    time.setAttribute('aria-valuetext',phase);put('phase',phase);
    const g=$('guide');g.setAttribute('x1',x(i));g.setAttribute('x2',x(i));
    for(const [name,key] of players){
      const [n,v,q1,q3]=info[name].points[i];
      put(key+'v',n>=5?num(v):'—');
      put(key+'n',(n>=5?num(q1)+' to '+num(q3)+' · ':'Too few · ')+n+' stroke'+(n===1?'':'s'));
      const ring=$(key+'ring');
      ring.setAttribute('visibility',n>=5?'visible':'hidden');
      if(n>=5){ring.setAttribute('cx',x(i));ring.setAttribute('cy',y(v))}
      const [size,delta]=info[name].change;
      put(key+'c',(size>=5?signed(delta):'—')+' · '+size+' paired');
    }
  }
  function draw(){
    const w=plot.clientWidth,h=plot.clientHeight;
    if(!w||!info)return;
    const top=29,bt=h-30,lt=39,rt=w-16;
    const vals=players.flatMap(([name])=>info[name].points.filter(p=>p[0]>=5).map(p=>p[1]));
    const a=Math.min(0,...vals), b=Math.max(.3,...vals), step=(b-a>1.3?.5:.25);
    const low=Math.floor(a/step)*step, high=Math.ceil(b/step)*step;
    plot.replaceChildren();plot.setAttribute('viewBox','0 0 '+w+' '+h);
    x=i=>lt+(rt-lt)*i/8; y=v=>top+(high-v)*(bt-top)/(high-low);
    nearest=pos=>Math.round((pos-lt)*8/(rt-lt));
    const line=(x1,y1,x2,y2,stroke,extra={})=>svg('line',{x1,y1,x2,y2,stroke,...extra});
    const label=(x,y,s,align='middle')=>svg('text',{x,y,'text-anchor':align},s);
    svg('rect',{x:lt,y:top,width:x(4)-lt,height:bt-top,fill:'var(--bg)'});
    for(let v=low;v<=high;v+=step){
      line(lt,y(v),rt,y(v),v===0?'var(--line)':'var(--grid)');
      label(lt-7,y(v)+4,String(v).replace('-','−'),'end');
    }
    label(x(1.65),16,w<450?'Before':'Preparation');label(x(6.4),16,w<450?'After':'Follow-through');
    line(x(4),top,x(4),bt,'var(--muted)',{'stroke-dasharray':'3 3'});
    line(0,top,0,bt,'var(--muted)',{id:'guide'});
    for(let i=0;i<=8;i+=w<490?2:1){
      label(x(i),bt+22,(i>4?'+':'')+String(ms(i)).replace('-','−'),i===8?'end':'middle');
    }
    for(const [name,key,color] of players){
      let prev;
      info[name].points.forEach(([n,v],i)=>{
        if(n<5){prev=null;return}
        if(prev)line(prev[0],prev[1],x(i),y(v),color,{'stroke-width':2.75});
        if(key==='f')svg('circle',{cx:x(i),cy:y(v),r:4,fill:color});
        else svg('rect',{x:x(i)-3.7,y:y(v)-3.7,width:7.4,height:7.4,fill:color});
        prev=[x(i),y(v)];
      });
      svg('circle',{id:key+'ring',r:7,stroke:color,'stroke-width':2,fill:'none'});
    }
    update(+time.value);
  }
  function render(){
    window.showStaticComparison(stroke);
    const metric=select.value, ground=['Forehand','Backhand'].includes(stroke);
    const narrow=ground&&$('exclude').checked;
    info=data[narrow?'rallies':'all'][stroke][metric];
    $('returnToggle').hidden=!ground;
    $('timing').hidden=stroke!=='Volley';
    const [title,meaning]=metrics[metric];
    put('measure',title+' · '+stroke.toLowerCase());
    put('meaning',meaning);
    put('window',stroke==='Serve'?'Median from 0 to +240 ms':'Median from −160 to +160 ms');
    const lead=info.Federer,other=info.Djokovic;
    const amount=m=>num(Math.abs(m.change[1]));
    const n=m=>m.change[0];
    const intro=narrow?'Excluding returns, ':'';
    let head,story;
    if(stroke==='Volley'){
      head='Volleys came 0.40 seconds sooner';
      story='The median interval between swings was shorter for volleys than for topspin groundstrokes. Only four Djokovic volleys were available, so the pose chart shows Federer’s pattern alone.';
    }else if(metric!==preferred[stroke]){
      head=title+' during the '+stroke.toLowerCase();
      story='This view compares '+lead.total+' Federer and '+other.total+' Djokovic strokes before filtering individual landmarks. Check the sample size at each time, especially when the arms or legs overlap.';
    }else if(stroke==='Backhand'){
      head='Federer’s wrists separated more after the backhand';
      story=intro+(narrow?'the':'The')+' median increase from 160 ms before to 160 ms after the stroke was '+amount(lead)+' torso lengths for Federer and '+amount(other)+' for Djokovic. The difference persisted when I raised the pose score threshold.';
    }else if(stroke==='Forehand'){
      head='Both players lifted the hitting wrist through the forehand';
      story=intro+(narrow?'the':'The')+' right wrist rose relative to the shoulders on '+lead.up+' of '+n(lead)+' Federer forehands and '+other.up+' of '+n(other)+' Djokovic forehands with both measurements available.';
    }else{
      head='Both players brought the hitting wrist down after serving';
      story='In the first 240 ms after the serve mark, the median drop relative to the shoulders was '+amount(lead)+' torso lengths for Federer and '+amount(other)+' for Djokovic.';
    }
    put('finding',head);put('story',story);
    plot.setAttribute('aria-label',title+' in torso lengths, '+stroke+'. '+story);
    draw();
  }
  choices.forEach(btn=>btn.addEventListener('click',()=>{
    stroke=btn.textContent;
    choices.forEach(opt=>opt.setAttribute('aria-pressed',String(btn===opt)));
    select.value=preferred[stroke];time.value=stroke==='Serve'?4:6;render();
  }));
  function locate(e){update(nearest(e.clientX-plot.getBoundingClientRect().left))}
  plot.addEventListener('pointerdown',locate);
  plot.addEventListener('pointermove',e=>{if(e.buttons===1)locate(e)});
  time.addEventListener('input',()=>update(+time.value));
  select.addEventListener('change',render);$('exclude').addEventListener('change',render);
  render();new ResizeObserver(draw).observe(plot);
})();
