'use strict';
// Three fixed scientific illustrations per stroke, using COCO landmark indices.
(() => {
  const byId=id=>document.getElementById(id);
  const groups=JSON.parse(byId('example-data').textContent);
  const names=['Federer','Djokovic'];
  const pool=JSON.parse(byId('data').textContent).rallies;
  const measure={Backhand:['wrist_span','wrist separation'],Forehand:['wrist_y','right wrist height above the shoulders'],Serve:['wrist_y','right wrist height above the shoulders']};
  const colors=['#43ecd0','#c5a6ff'];

  const info={
    Backhand:['Follow-through · +160 ms','Watch the gap between the wrists',
      'Federer’s right wrist finishes high while his left stays low. Djokovic’s wrists stay closer together. The same difference in separation appears across the larger sample.'],
    Forehand:['Stroke mark · 0 ms','Two similar upward swings',
      'At the stroke mark, both right wrists sit below shoulder level. Look at the last pair of diagrams to see how the hands rise and cross the body.'],
    Serve:['Stroke mark · 0 ms','Reach up, then bring the arm down',
      'Follow each right wrist from above the head at the serve mark to below the shoulders afterward. The left arm is hard to separate from the right before the serve.'],
    Volley:['Stroke mark · 0 ms','A compact backhand volley',
      'Both players have moved inside the baseline. The pose model places Djokovic’s two wrists almost on top of each other in this frame. Only two of his backhand volleys met the three-phase criteria, so this pair illustrates the shot without establishing a typical difference.']
  };
  const limbs=[[5,6],[5,11],[6,12],[11,12],[11,13],[13,15],[12,14],[14,16],[5,7],[7,9],[6,8],[8,10]];
  const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.min(a[2],b[2])];
  const xy=p=>p.slice(0,2).map(v=>v.toFixed(2)).join(' ');
  const dot=(p,r,c,border,w)=>'<circle cx="'+p[0].toFixed(2)+'" cy="'+p[1].toFixed(2)+'" r="'+r+'" fill="'+c+'" stroke="'+border+'" stroke-width="'+w+'"/>';
  const bar=(a,b,c,w,weak=false)=>'<path d="M'+xy(a)+' L'+xy(b)+'" stroke="'+c+'" stroke-width="'+w+'"'+(weak?' stroke-dasharray="4 5"':'')+'/>';
  const ink='#0b202c';
  function layout(ex,j,x,y,s){
    const raw=ex.points[j],hip=mid(raw[11],raw[12]),ratio=s/ex.scale;
    return {pixels:raw.map(([u,v,q])=>[x+ratio*(u-hip[0]),y+ratio*(v-hip[1]),q]),
      x:x-hip[0]*ratio,y:y-hip[1]*ratio,w:256*ratio,h:144*ratio};
  }
  function body(p,i,scale=1,both=false){
    const color=colors[i],neck=mid(p[5],p[6]);
    const head=mid(p[3],p[4]);
    let out='<g fill="none" stroke-linecap="round" stroke-linejoin="round">';
    const lines=limbs.map(([a,b])=>[p[a],p[b]]);
    lines.unshift([head,neck]);
    const size=both?3.25:4.8;
    for(const shadow of [true,false]){
      for(const [a,b] of lines)out+=bar(a,b,shadow?ink:color,(size+(shadow?2.65:0))*scale,Math.min(a[2],b[2])<.25);
    }
    out+=dot(head,10*scale,both?'none':ink,ink,5.6*scale);
    out+=dot(head,10*scale,both?'none':ink,color,3.2*scale);
    for(let j=5;j<=16;j++){
      const wrist=j===9||j===10;
      const r=(wrist?5.1:3.7)*scale;
      out+=dot(p[j],r+1.6*scale,ink,ink,0);
      out+=dot(p[j],r,wrist?color:ink,color,1.9*scale);
      if(wrist)out+=dot(p[j],1.8*scale,ink,ink,0);
    }
    return out+'</g>';
  }
  function grid(x,y,s){
    let out='<g stroke="#9ec8d8" fill="none">';
    for(let k=-6;k<=6;k++){
      const a=x+k*s/2,b=y+k*s/2;
      out+='<path d="M'+a+' 0 V270 M0 '+b+' H340" opacity="'+(k===0?.24:.09)+'" stroke-dasharray="'+(k===0?'4 4':'none')+'"/>';
    }
    return out+'</g>';
  }
  function svg(content,label,view='0 0 340 270'){
    return '<svg viewBox="'+view+'" role="img" aria-label="'+label+'" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>';
  }
  function still(ex,j){
    const [c,f]=ex.event.split('-');
    return './frames/'+c+'-'+(+f+(j-1)*4)+'.png';
  }
  function surface(ex,i,j,stroke,unit,hip){
    const a=layout(ex,j,170,hip,unit);
    const url=still(ex,j);
    const photo='<g class="surface-photo"><image x="'+a.x+'" y="'+a.y+'" width="'+a.w+'" height="'+a.h+'" href="'+url+'"/><rect width="340" height="270" fill="#071923" opacity=".22"/></g>';
    const label=names[i]+' · '+stroke+' · '+info[stroke][0];
    const labelClass=i?'djo':'fed';
    const clip=ex.event.split('-')[0];
    const heading='<div class="pose-name"><strong class="'+labelClass+'">'+names[i]+'</strong><a href="#match-replay" data-clip="'+clip+'" aria-label="Watch '+names[i]+' replay">Watch clip</a></div>';
    return '<div class="pose-card">'+heading+svg(grid(170,hip,unit)+photo+body(a.pixels,i),label)+'</div>';
  }
  function overlay(pair,j,stroke,unit,hip){
    let content=grid(170,hip,unit);
    for(const i of [0,1])content+=body(layout(pair[i],j,170,hip,unit).pixels,i,.92,true);
    content+=dot([170,hip],3,'#fff',ink,1);
    return '<div class="pose-card combined"><div class="pose-name"><strong>Superimposed</strong><span>Hips aligned</span></div>'+
        svg(content,stroke+' silhouettes overlaid at hip center. Federer in teal, Djokovic in purple.')+'</div>';
  }
  function phases(pair,stroke){
    return ['Before','Stroke mark','After'].map((label,j)=>{
      const s=stroke==='Serve'?37:42, y=stroke==='Serve'?100:96;
      let content='<path d="M170 10 V184" stroke="#274550" stroke-dasharray="3 5"/>';
      for(const i of [0,1]){
        const x=i?255:85;
        content+=body(layout(pair[i],j,x,y,s).pixels,i,.75);
      }
      let values='';
      if(stroke!=='Volley'){
        const summary=pool[stroke][measure[stroke][0]];
        values='<div class="pose-values">'+names.map((name,i)=>{
          const [n,v]=summary[name].points[2+2*j];
          const text=n<5?'—':v.toFixed(2).replace('-','−');
          return '<span style="color:'+colors[i]+'"><b>'+text+'</b> <small>n = '+n+'</small></span>';
        }).join('')+'</div>';
      }
      return '<div><div class="phase-name"><b>'+label+'</b> <span>'+['−160 ms','0 ms','+160 ms'][j]+'</span></div>'+
        svg(content,label+' · '+stroke+'. Left, Federer. Right, Djokovic.','0 0 340 192')+values+'</div>';
    }).join('');
  }
  let previous;
  window.showStaticComparison=stroke=>{
    if(stroke===previous)return;
    previous=stroke;
    const pair=names.map(n=>groups[stroke][n]);
    const j=stroke==='Backhand'?2:1;
    const [title,lead,text]=info[stroke];
    const unit=stroke==='Serve'?55:64, hip=stroke==='Serve'?137:141;
    byId('focus-label').textContent=stroke+' comparison · '+title;
    byId('pose-tip').textContent=lead;
    byId('pose-idea').textContent=text;
    byId('closeup').innerHTML=pair.map((ex,i)=>surface(ex,i,j,stroke,unit,hip)).join('')+overlay(pair,j,stroke,unit,hip);
    byId('strip').innerHTML=phases(pair,stroke);
    const caption=byId('summary-legend');
    caption.hidden=stroke==='Volley';
    if(!caption.hidden)caption.textContent='Numbers show median '+measure[stroke][1]+' in torso lengths, excluding returns. Each n counts strokes with usable measurements at that phase.';
    byId('pool').textContent=pair.map((ex,i)=>ex.n+' '+names[i]).join(' and ')+' '+(stroke==='Volley'?'backhand volleys':stroke.toLowerCase()+'s')+' met the three-phase criteria.';
    byId('source-poses').innerHTML=pair.map((ex,i)=>'<li><a href="./replays/'+ex.event.split('-')[0]+'.mp4" download>'+names[i]+' · clip '+ex.event.split('-')[0]+'</a> · source frame '+ex.event.split('-')[1]+' · '+ex.clear+' of '+ex.n+' eligible for display</li>').join('');
  };
  const toggle=byId('show-images');
  function backgrounds(){byId('closeup').classList.toggle('with-images',toggle.checked)}
  toggle.addEventListener('change',backgrounds);backgrounds();
})();
