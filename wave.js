'use strict';

// A decorative, procedurally drawn surface. No study data is loaded or plotted.
(() => {
  const canvas = document.getElementById('wave');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const container = canvas.parentElement;
  const control = document.querySelector('.motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 760px)');
  let running = !reduced.matches, visible = false;
  let w = 0, h = 0, frame = 0, phase = .64, previous = 0;
  let lift = 0, target = 0, dark = false;
  const {sin, cos, PI, exp, abs, pow} = Math;
  const bump = x => exp(-x*x);
  let seed = 8152;
  const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const dust = Array.from({length:950}, () => [random(),random(),random(),random()]);
  const motif = [[.18,.39],[.36,.14],[.53,.85],[.84,.22],[.91,.72],[.29,.81],[.69,.12]];
  function resize() {
    const box = container.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1,2);
    w = box.width; h = box.height;
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    draw();
  }
  // Project a folded sheet onto horizontal curves, progressing from back to front.
  function renderSheet(t, muted) {
    const small = mobile.matches;
    const cols = Math.round(w/(small ? 3.45 : 4.65));
    const rows = muted ? (small ? 26 : 43) : (small ? 56 : 88);
    const colors = muted ?
      (dark ? ['#57c2ea','#708ff6','#837be0'] : ['#17a99a','#4d9ccd','#6e8ada']) :
      (dark ? ['#4687c9','#4cc8bf','#56efcf','#5eaccd'] : ['#3f74b5','#028c9d','#009e89','#247db6']);
    const ink = ctx.createLinearGradient(0,0,w,0);
    colors.forEach((color,i) => ink.addColorStop(i/(colors.length-1), color));
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    for (let j=0; j<rows; j++) {
      const v = j/(rows-1);
      const a = muted ? .65 : 1;
      const center = .478 + .28*v + .052*sin(v*5.5+t*.54) + .026*sin(t*.68) + (muted ? -.18 : 0);
      const amp = (.25+.215*sin(v*PI+.44)) * a +.028*sin(t+v*3) + .045*lift;
      const base = .47+.265*v +.062*cos(v*6.1+t*.42);
      const width = .148+.06*sin(4*v+t*.4);
      const edge = .22+.75*pow(sin(PI*v),.56);
      const alpha = muted ? .30*edge : edge*(.54+.32*v);
      const r = (small ? .62 : .83) * (.77+.58*v) * (muted ? .75 : 1);
      const freq = 9+4*v;
      const yAt = u => {
        const big = amp*bump((u-center)/width);
        const left = (.105+.09*cos(PI*v))*sin(9.2*u+1.1+v*5.3+.42*sin(t));
        const right = .16*sin(freq*(u-.72) + v*2.8 + .4*cos(t*.7));
        const curl = .056*cos(u*15 + v*9.3 + t*.62);
        const y = .095 + .865*(base-big+left*(1-u)+right*u+curl-(muted ? .05 : 0));
        return h * (y < .16 ? .04 + .12*exp((y-.16)/.12) : y);
      };
      ctx.beginPath();
      for (let i=0;i<=cols;i++) {
        const u = (i+.32*sin(v*9+t*.4))/cols;
        const x = u*w, y=yAt(u);
        const radius = r*(1+.32*sin(u*7.2-v*4+t*.47));
        ctx.moveTo(x+radius,y);
        ctx.arc(x,y,radius,0,2*PI);
      }
      ctx.globalAlpha=alpha;
      ctx.fill();
      if (j%3 === 0 || j===rows-1) {
        ctx.beginPath();
        for (let i=0;i<=cols;i+=2) {
          ctx.lineTo(w*i/cols,yAt(i/cols));
        }
        ctx.globalAlpha = alpha*(muted ? .48 : .34);
        ctx.lineWidth = .6;
        ctx.stroke();
      }
    }
  }
  function draw() {
    if (!w || !h) return;
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle = ctx.fillStyle = dark ? '#7de3e1' : '#138e95';
    ctx.globalAlpha=dark ? .045 : .062;
    ctx.lineWidth=.65;
    ctx.beginPath();
    const step = mobile.matches ? 34 : 49;
    for (let x=w*.53%step; x<w; x+=step) { ctx.moveTo(x,0); ctx.lineTo(x,h); }
    for (let y=h*.85%step; y<h; y+=step) { ctx.moveTo(0,y); ctx.lineTo(w,y); }
    ctx.stroke();
    ctx.globalAlpha=.43;
    ctx.lineWidth=1.1;
    ctx.beginPath();
    for (const [x,y] of motif) {
      ctx.moveTo(x*w-4.5,y*h); ctx.lineTo(x*w+4.5,y*h);
      ctx.moveTo(x*w,y*h-4.5); ctx.lineTo(x*w,y*h+4.5);
    }
    ctx.stroke();
    const count = mobile.matches ? 270 : dust.length;
    for(let i=0;i<count;i++) {
      const [x,y,s,p]=dust[i];
      const k = pow(s,5);
      const px = x*w + 6*sin(phase*.32+9*p);
      const py = (.5+(y-.5)*(.55+.42*sin(PI*x)))*h + p*12*cos(phase*.43+8*x);
      const radius = (.44+1.48*k)*(mobile.matches ? .68 : 1);
      ctx.globalAlpha = (.13+.5*p)*sin(y*PI);
      ctx.beginPath(); ctx.arc(px,py,radius,0,2*PI); ctx.fill();
    }
    renderSheet(phase, true);
    renderSheet(phase, false);
    ctx.globalAlpha=1;
  }
  function tick(time) {
    if (!running || !visible || document.hidden) {frame=0;return;}
    if (!previous || time-previous>=42) {
      phase+=Math.min((time-(previous || time))*.00032,.04);
      previous=time;
      lift += (target-lift)*.075;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    if (running && visible && !document.hidden && !frame) {
      previous=0;
      frame=requestAnimationFrame(tick);
    } else if ((!running || !visible || document.hidden) && frame) {
      cancelAnimationFrame(frame);
      frame=0;
    }
    control.title = running ? 'Pause animation' : 'Play animation';
    control.setAttribute('aria-label', control.title);
    control.querySelector('use').setAttribute('href', running ? '#pause' : '#play');
  }
  function colors() {
    dark = document.documentElement.dataset.theme === 'dark';
    draw();
  }
  control.addEventListener('click', () => {running = !running;sync();});
  container.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && running) target = 1-2*e.offsetY/h;
  });
  container.addEventListener('pointerleave', () => {target=0;});
  reduced.addEventListener('change', () => {running=!reduced.matches;sync();});
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry]) => {visible=entry.isIntersecting;sync();}).observe(container);
  new MutationObserver(colors).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  new ResizeObserver(resize).observe(container);
  colors();
  resize();
  control.hidden=false;
  sync();
})();
