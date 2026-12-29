import {h, css, strip, canvas, loop, changed} from '/lib.js';
import {clamp, lerp, follow, alpha, layer, glow, particles, shaker, pal, sfx, press, shader, flash, calm} from '/fx.js';
// The look: a battered 1970s paperback spaceship. Cream and coral paint, ink-blue space, amber clouds.
const FONT = 'Futura,"Avenir Next","Century Gothic",ui-rounded,system-ui,sans-serif', INK = '#0b1730', CREAM = '#f7ead0', CORAL = '#ff6a4a', MINT = '#4fe0a8', AMBER = '#ffc24a';
css('ship', `
.ship { background:radial-gradient(circle at 60% 40%,#17405c,#081225); color:${CREAM}; font-family:${FONT} }
.ship>canvas { position:absolute; inset:0; width:100%; height:100% }
.ship .top { position:absolute; left:2.6vw; right:2.6vw; top:3vh; display:grid; grid-template-columns:1fr auto 1fr; gap:2.4vw; align-items:center; font-size:1.6vw; font-weight:700 }
.ship .top h2 { font-size:2.6vw; font-weight:700; text-align:center; line-height:1.05 } .ship .pips { display:flex; gap:.45vw; justify-content:center; margin-top:.8vh } .ship .pips i { width:1.1vw; height:1.1vw; border-radius:50%; border:.2vw solid ${CREAM}; } .ship .pips i.ok { background:${MINT}; border-color:${MINT} } .ship .pips i.now { background:${AMBER}; border-color:${AMBER}; box-shadow:0 0 1vw ${AMBER} }
.ship .box { background:#0b1730e8; border:.22vw solid #38547c; border-radius:.9vw; padding:.7vw 1vw .9vw; } .ship .box p { display:flex; justify-content:space-between } .ship .box b { font-variant-numeric:tabular-nums }
.ship .gauge { height:2.1vw; border-radius:.4vw; background:#050b1a; overflow:hidden; margin-top:.5vw; position:relative } .ship .gauge i { position:absolute; inset:0; transform-origin:left; transition:transform .3s ease-out,background .3s } .ship .gauge::after { content:''; position:absolute; inset:0; background:repeating-linear-gradient(90deg,#0000 0 1.25vw,#050b1a 1.25vw 1.5vw),linear-gradient(#fff5,#0000 45%,#0004) }
.ship .box.bad { border-color:${CORAL}; animation:ship-bad .7s infinite alternate } @keyframes ship-bad { to { box-shadow:0 0 2vw ${CORAL} } }
.ship .big { position:absolute; left:0; right:0; top:19vh; text-align:center; font-size:5.6vw; font-weight:700; line-height:1; pointer-events:none; color:${CREAM}; -webkit-text-stroke:.8vw ${INK}; paint-order:stroke fill } .ship .big>span { display:block; animation:ship-in .45s cubic-bezier(.3,1.6,.5,1) } @keyframes ship-in { from { transform:scale(1.7); opacity:0 } }
.ship .big.warn { color:#ffd23f } .ship .big small { display:block; width:fit-content; margin:1.6vh auto 0; font-size:2.1vw; line-height:1.25; -webkit-text-stroke:0; background:${INK}; color:${CREAM}; padding:.4vw 1.2vw; border-radius:.6vw }
.ship .miss { position:absolute; left:50%; transform:translateX(-50%); bottom:15.5vh; white-space:nowrap; font-size:2.1vw; font-weight:700; color:#fff; background:#c9302c; padding:.5vw 1.4vw; border-radius:.6vw; opacity:0; transition:opacity .3s; box-shadow:0 .5vh 0 #7d1512 }
.sp { font-variant-ligatures:none; height:100%; background:#0d1c38 radial-gradient(#ffffff0d 1px,#0000 1.4px) 0 0/9px 9px; color:${CREAM}; display:flex; flex-direction:column; position:relative; font-family:${FONT} }
.sp.flash { background:#a8262c } .sp.flash .panel { transform:translate(7px,-4px) }
.sp .order { min-height:27%; padding:16px 18px 26px; display:flex; flex-direction:column; justify-content:center; text-align:center; background:linear-gradient(#ffd36b,${AMBER}); color:${INK}; position:relative; font-size:clamp(25px,7.8vw,38px); line-height:1.1; font-weight:700; text-wrap:balance; border-bottom:6px solid #050b1a; overflow:hidden }
.sp .order span.new { animation:sp-order .3s cubic-bezier(.3,1.6,.5,1) } @keyframes sp-order { from { transform:translateY(-34px) scale(.8); opacity:0 } }
.sp .order small { font-size:16px; margin-bottom:6px; color:#7a3d00 } .sp .order.none small { display:none }
.sp .order.none { background:#16294c; color:#c9d6ef; font-size:23px } .sp .order i { position:absolute; left:0; bottom:0; height:13px; background:#0a7d58; width:100%; transform-origin:left; transition:transform .13s linear } .sp .order.late i { background:#c9302c } .sp .order.late { background:linear-gradient(#ffb08a,#ff7d55) }
.sp .panel { flex:1; display:grid; grid-auto-rows:1fr; grid-template-columns:1fr 1fr; gap:10px; padding:12px; min-height:0 }
.sp .ctl { background:linear-gradient(160deg,#31507c,#1d3357 60%,#18294a); border-radius:14px; padding:12px 10px; display:flex; flex-direction:column; align-items:center; justify-content:space-evenly; gap:12px; text-align:center; min-width:0; box-shadow:inset 0 2px 0 #ffffff2e,inset 0 -4px 0 #0005,0 4px 0 #050b1a; position:relative }
.sp .ctl::before,.sp .ctl::after { content:''; position:absolute; top:8px; width:9px; height:9px; border-radius:50%; background:linear-gradient(45deg,#8fa4c4 44%,#33476b 44% 56%,#8fa4c4 56%); left:8px } .sp .ctl::after { left:auto; right:8px }
.sp .ctl p { font-size:18px; line-height:1.12; font-weight:700; background:${CREAM}; color:${INK}; border-radius:4px; padding:5px 9px; margin:4px 8px 0 }
.sp .ctl button { touch-action:manipulation; padding:0 }
.sp .push { width:min(27vw,104px); aspect-ratio:1; border-radius:50%; background:radial-gradient(circle at 38% 30%,#ff9d84,${CORAL} 40%,#c9302c); box-shadow:0 0 0 6px #0b1730,0 0 0 9px #8fa4c4,0 12px 0 5px #6d1512 } .sp .push:active { transform:translateY(8px); box-shadow:0 0 0 6px #0b1730,0 0 0 9px #8fa4c4,0 2px 0 5px #6d1512 }
.sp .sw { width:126px; height:62px; border-radius:31px; background:#050b1a; box-shadow:inset 0 4px 8px #000,0 0 0 3px #8fa4c4; position:relative; font-size:18px; font-weight:700; color:#c9d6ef } .sp .sw::after { content:''; position:absolute; width:50px; height:50px; border-radius:50%; background:radial-gradient(circle at 38% 30%,#fff,#d6cdb8 60%,#998f78); left:6px; top:6px; transition:left .12s; box-shadow:0 3px 5px #000a }
.sp .sw span { position:absolute; right:15px; top:21px; line-height:1.1 } .sp .sw.on { background:${MINT}; color:${INK} } .sp .sw.on::after { left:70px } .sp .sw.on span { right:auto; left:20px }
.sp .dial { display:flex; width:100%; gap:3px; background:#050b1a; border-radius:10px; padding:4px } .sp .dial button { flex:1; height:58px; font-size:22px; font-weight:700; border-radius:7px; background:linear-gradient(#2f486f,#1b2f52); color:${CREAM}; min-width:0; box-shadow:0 3px 0 #000 } .sp .dial button.on { background:linear-gradient(#ffe08f,${AMBER}); color:${INK}; transform:translateY(2px); box-shadow:none }
.sp .brace { position:absolute; inset:0; border-radius:0; font-size:66px; font-weight:700; color:#fff; background:repeating-linear-gradient(-45deg,#c9302c 0 34px,#e24a3b 34px 68px); text-shadow:0 5px 0 #6d1512; z-index:2 } .sp .brace:disabled { background:repeating-linear-gradient(-45deg,#1c9a6d 0 34px,#25ad7c 34px 68px); font-size:44px; text-shadow:0 4px 0 #0b5e42 }
.sp .dial { display:grid; grid-template-columns:repeat(6,1fr) } .sp .dial button { grid-column:span 2; height:46px } .sp .dial button:nth-child(4) { grid-column:2/4 }
@media (orientation:landscape) { .sp .dial { display:flex } .sp .panel { grid-template-columns:repeat(4,1fr) } .sp .order { min-height:34% } .sp .push { width:64px } .sp .sw { width:110px } .sp .sw.on::after { left:54px } }
@media (prefers-reduced-motion:reduce) { .ship .big>span,.ship .box.bad,.sp .order span.new { animation:none } }
`);
const SPACE = `uniform float go, warp, bad, sec;
vec3 hue(float s){ return .5+.5*cos(6.283*(vec3(.02,.30,.52)+s*vec3(.21,.13,.29))); }
void main(){
  vec2 p=vec2(uv.x*R.x/R.y,uv.y); vec3 a=vec3(.018,.045,.11), b=mix(vec3(.05,.30,.38),hue(sec*.37)*.42,.25), c=mix(vec3(.95,.45,.16),hue(sec*.61+.3),.2);
  vec2 q=p*1.5+vec2(go*.05,sec*3.7); float n=fbm(q+fbm(q*1.7)*.9), m=fbm(q*2.3+n*1.4+4.);
  vec3 col=mix(a,b,smoothstep(.32,.78,n)); col+=c*pow(smoothstep(.45,.95,m*n*1.75+.12*uv.y),2.)*.75; col*=.75+.35*uv.y;
  for(int i=0;i<3;i++){ float f=float(i), z=26.-f*7.; vec2 s=vec2(p.x+go*(.022+f*.05),p.y+f*.37)*z; float st=mix(1.,.07,warp); s.x*=st; vec2 id=floor(s); float r=hash(id+f*17.); vec2 o=fract(s)-.5-vec2(0.,(hash(id+3.)-.5)*.7); o.x*=mix(1.,.55,warp);
    float d=length(o*vec2(1.,mix(1.,7.,warp))); col+=step(.80,r)*smoothstep(.075+.05*f*.6,0.,d)*mix(vec3(.75,.88,1.),vec3(1.,.82,.6),hash(id+9.))*(.55+.3*f)*(1.+warp); }
  float side=mod(sec,2.); vec2 pc=vec2((side>.5?1.46:.30)-go*.0035+sec*.0,side>.5?.70:.76); float pr=side>.5?.21:.15; vec2 e=p-pc; float d=length(e);
  if(d<pr){ vec3 nrm=vec3(e/pr,sqrt(max(0.,1.-dot(e,e)/(pr*pr)))); float l=clamp(dot(nrm,normalize(vec3(-.6,.5,.55))),0.,1.); float band=noise(vec2(nrm.x*1.5+T*.01,nrm.y*9.+fbm(nrm.xy*4.+T*.01)*2.2)); vec3 k=mix(hue(sec*.29+.42),hue(sec*.29+.62),band)*.95+.05; col=k*(.05+1.05*l)+vec3(.4,.6,.7)*pow(1.-nrm.z,3.)*.5*l; }
  col+=hue(sec*.29+.42)*exp(-max(d-pr,0.)*24.)*.20*step(pr,d);
  vec2 rg=mat2(.95,-.31,.31,.95)*e; rg.y*=4.6; float rd=length(rg); if(side>.5&&(d>pr||rg.y<0.)) col=mix(col,hue(sec*.29+.5)*(.6+.4*noise(vec2(rd*90.,1.))),smoothstep(pr*1.32,pr*1.37,rd)*smoothstep(pr*2.05,pr*1.95,rd)*.62);
  col=mix(col,col*vec3(1.35,.42,.36)+vec3(.10,.0,.0),bad); col*=1.-.42*pow(length(uv-.5)*1.3,2.6); gl_FragColor=vec4(col,1.);
}`;
// The hull, painted once. The layer is 120 x 76 units with the middle of the ship in the middle.
const spots = n => { const gap = Math.min(14, 66 / n); return {gap, r: gap * .43, at: i => (i - (n - 1) / 2) * gap - 3}; };
const body = g => { g.beginPath(); g.moveTo(-40, -11); g.bezierCurveTo(-26, -19, 16, -20, 34, -11); g.bezierCurveTo(44, -6, 49, -2, 50, 1); g.bezierCurveTo(48, 6, 42, 10, 33, 13); g.bezierCurveTo(12, 19, -26, 18, -40, 12); g.quadraticCurveTo(-44, 0, -40, -11); g.closePath(); };
const hull = n => (g, W) => {
  const u = W / 120; g.scale(u, u); g.translate(60, 38); g.lineJoin = 'round'; const L = (x0, y0, x1, y1, ...c) => { const v = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => v.addColorStop(i / (c.length - 1), k)); return v; }, poly = (c, p) => { g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 1; g.strokeStyle = INK; g.stroke(); };
  poly(L(0, -34, 0, -10, '#ff8a66', '#c23c28'), [[-20, -14], [-37, -34], [-48, -34], [-40, -9]]); poly(L(0, 10, 0, 34, '#a02c22', '#e0533a'), [[-20, 14], [-37, 34], [-48, 34], [-40, 10]]);
  for (const y of [-8, 1, 10]) { g.fillStyle = L(0, y - 4, 0, y + 4, '#8fa4c4', '#44597f', '#1b2a49'); g.beginPath(); g.moveTo(-39, y - 3); g.lineTo(-47, y - 4.6); g.lineTo(-47, y + 4.6); g.lineTo(-39, y + 3); g.closePath(); g.fill(); g.lineWidth = .9; g.strokeStyle = INK; g.stroke(); }
  g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(8, -17); g.lineTo(11, -29); g.stroke(); g.fillStyle = CORAL; g.beginPath(); g.arc(11, -30, 1.9, 0, 7); g.fill(); g.lineWidth = .7; g.stroke();
  body(g); g.fillStyle = L(0, -20, 0, 19, '#fffaf0', CREAM, '#d9c39a', '#7d6a5a'); g.fill(); g.save(); g.clip();
  g.fillStyle = L(0, -20, 0, 19, '#ff9473', CORAL, '#a83626'); g.fillRect(31, -25, 30, 50); g.fillRect(-36, -25, 5, 50); g.fillStyle = '#2f8f8a'; g.globalAlpha = .9; g.fillRect(-50, 9.4, 100, 2.2); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(70,45,35,.33)'; g.lineWidth = .35; g.beginPath(); for (const x of [-22, -8, 6, 20]) { g.moveTo(x, -22); g.quadraticCurveTo(x + 2.4, 0, x, 22); } g.moveTo(-44, -9.5); g.quadraticCurveTo(0, -13, 40, -9); g.stroke(); g.fillStyle = 'rgba(70,45,35,.4)'; for (let x = -34; x < 32; x += 3.4) for (const y of [-11.3, 13.2]) { g.beginPath(); g.arc(x, y + Math.abs(x) * .035, .32, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-4, -14, 30, 1.8, -.01, 0, 7); g.fill(); g.fillStyle = 'rgba(70,40,30,.75)'; g.font = `700 3.1px ${FONT}`; g.textAlign = 'center'; g.fillText('S.S.  HAPPENS', 1, 15.8); g.restore(); body(g); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();
  poly(L(0, -3, 0, 4, '#ff8a66', '#a02c22'), [[-30, .4], [-50, 4.2], [-46, .4], [-50, -3.4]].map(([x, y]) => [x + 6, y + 14]));
  const s = spots(n); for (let i = 0; i < n; i++) { const x = s.at(i); g.fillStyle = L(0, -s.r, 0, s.r, '#c79a55', '#f8d890', '#8a5f2c'); g.beginPath(); g.arc(x, -1, s.r * 1.2, 0, 7); g.fill(); g.lineWidth = .8; g.strokeStyle = INK; g.stroke(); g.fillStyle = L(0, -s.r, 0, s.r, '#123052', '#2c6a86'); g.beginPath(); g.arc(x, -1, s.r, 0, 7); g.fill(); g.stroke(); }
};
const rock = layer((g, W) => { const u = W / 40, r = i => ((Math.sin(i * 53.3) * 8713.1) % 1 + 1) % 1; g.scale(u, u); g.translate(20, 20); const pts = Array.from({length: 17}, (_, i) => { const a = i / 17 * 6.283, d = 14.5 + r(i) * 4.4; return [Math.cos(a) * d, Math.sin(a) * d]; }); g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.closePath(); const v = g.createRadialGradient(-7, -8, 1, 0, 0, 20); v.addColorStop(0, '#e0b18c'); v.addColorStop(.5, '#94664f'); v.addColorStop(1, '#3a2433'); g.fillStyle = v; g.fill(); g.lineWidth = 1.1; g.strokeStyle = INK; g.stroke(); g.clip(); for (let i = 0; i < 11; i++) { const a = r(i + 40) * 6.283, d = r(i + 50) * 13, s = 1.2 + r(i + 60) * 3; g.fillStyle = 'rgba(50,28,40,.55)'; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, s, s * .8, a, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,214,176,.45)'; g.lineWidth = .5; g.beginPath(); g.ellipse(Math.cos(a) * d + .3, Math.sin(a) * d + .4, s, s * .8, a, .2, 2.4); g.stroke(); } });

export function screen(root, api) {
  root.className = 'ship'; const deep = h('canvas'); root.append(deep); const space = shader(deep, SPACE, .5), {g, fit} = canvas(root, 1.5), fx = sfx(api);
  const hullBar = h('i'), prog = h('i'), hp = h('b'), dist = h('b'), mid = h('span'), pips = h('div', 'pips'), big = h('div', 'big'), miss = h('div', 'miss'), bar = h('div'), hullBox = h('div', 'box', h('p', '', 'Hull', hp), h('div', 'gauge', hullBar)); prog.style.background = AMBER;
  root.append(h('div', 'top', hullBox, h('h2', '', mid, pips), h('div', 'box', h('p', '', 'Next sector', dist), h('div', 'gauge', prog))), big, miss, bar);
  const bits = particles(320), shake = shaker(calm), paint = layer((q, W) => hull(S.ps.length)(q, W)), cheer = new Map(); let S = null, go = 0, warp = 1, bad = 0, missT = 0, burst = 0, hurtT = 0, shield = 0, last = null, saved = 0;
  const middle = (W, H) => [W * .5, H * .585, H / 100];
  const stop = loop((T, dt) => {
    const [W, H] = fit(); if (!S) return; const [mx, my, u] = middle(W, H), hurt = 1 - S.hull / 100, fast = S.phase === 'warp';
    warp = follow(warp, fast ? 1 : 0, fast ? 2.4 : 3.5, dt); go += dt * (1.6 + warp * 13 + burst * 4); burst = Math.max(0, burst - dt * 1.6); hurtT = Math.max(0, hurtT - dt); bad = follow(bad, hurtT > 0 ? .9 : S.brace ? .28 + .14 * Math.sin(T * 7) : S.hull < 35 ? .2 + .1 * Math.sin(T * 4) : 0, 7, dt); if (missT > 0 && (missT -= dt) <= 0) miss.style.opacity = 0;
    space?.(T, {go: calm ? go * .15 : go, warp: calm ? 0 : warp, bad, sec: S.sector}); g.clearRect(0, 0, W, H); g.save(); shake.apply(g, dt);
    const y = Math.sin(T * 1.3) * u * 1.6, tilt = Math.sin(T * .9) * .025 + (calm ? 0 : Math.sin(T * 23) * hurt * .006) - warp * .03, at = (x, yy) => [mx + (x * Math.cos(tilt) - yy * Math.sin(tilt)) * u, my + y + (x * Math.sin(tilt) + yy * Math.cos(tilt)) * u];
    if (!calm) { if (Math.random() < .5 + warp) { const [x, yy] = at(-50, 1); bits.emit({x, y: yy, n: 1, color: [AMBER, CORAL, '#fff0c0'], shape: 'smoke', angle: Math.PI, spread: .3, speed: u * (60 + warp * 90), life: .8, size: u * 2.6, grow: 1.6, tall: u * 16}); }
      if (hurt > .25 && Math.random() < hurt * .5) { const [x, yy] = at(-14, -14); bits.emit({x, y: yy, n: 1, color: ['#4a4a5e', '#2b2c3e'], shape: 'smoke', angle: 3.6, spread: .5, speed: u * 34, life: 1.7, size: u * 2.4, grow: 2.4}); } if (hurt > .55 && Math.random() < .35) { const [x, yy] = at(16, -13); bits.emit({x, y: yy, n: 2, color: [AMBER, CORAL], shape: 'smoke', angle: 3.8, spread: .6, speed: u * 26, life: .6, size: u * 2.2}); bits.emit({x, y: yy, n: 1, color: '#fff3b0', shape: 'spark', speed: u * 45, life: .5, size: u * .8, gravity: u * 80}); } }
    bits.draw(g, dt); g.save(); g.translate(mx, my + y); g.rotate(tilt); g.scale(u, u);
    g.globalCompositeOperation = 'lighter'; for (const [i, yy] of [-8, 1, 10].entries()) { const l = (15 + warp * 26 + burst * 12) * (.82 + .18 * Math.sin(T * 37 + i * 2) + .1 * Math.sin(T * 61 + i)); for (const [k, c, a] of [[1, CORAL, .7], [.7, AMBER, .9], [.4, '#ffffff', 1]]) { const v = g.createLinearGradient(-46, 0, -46 - l * k, 0); v.addColorStop(0, alpha(c, a)); v.addColorStop(1, alpha(c, 0)); g.fillStyle = v; g.beginPath(); g.moveTo(-46, yy - 3.8 * (k * .5 + .5)); g.quadraticCurveTo(-46 - l * k * .5, yy - 3 * k, -46 - l * k, yy); g.quadraticCurveTo(-46 - l * k * .5, yy + 3 * k, -46, yy + 3.8 * (k * .5 + .5)); g.fill(); } } glow(g, -50, 1, 26 + warp * 14, '#ff9a4a', .55); g.globalCompositeOperation = 'source-over';
    paint2(g, u); const n = S.ps.length, s = spots(n);
    S.ps.forEach((p, i) => { const x = s.at(i), c = cheer.get(p.id) || 0, wait = S.brace?.left.includes(p.id); if (c > 0) cheer.set(p.id, c - dt); g.save(); g.beginPath(); g.arc(x, -1, s.r * .97, 0, 7); g.clip(); if (c > 0 || S.brace) { g.fillStyle = c > 0 ? MINT : wait ? '#c9302c' : '#1c9a6d'; g.fillRect(x - s.r, -1 - s.r, s.r * 2, s.r * 2); }
      if (p.on) pal(g, x, s.r * 1.12, s.r * .76, p.c, {t: T, seed: i, yaw: 1.571 + Math.sin(T * .7 + i * 2) * .5, mood: c > 0 ? 'happy' : wait || hurtT > 0 ? 'scared' : S.hull < 35 ? 'wow' : fast ? 'happy' : 'ok', wave: c > 0 ? 1 : 0, bust: true, ground: false, talk: !fast && !c && Math.sin(T * 9 + i * 4) > .5 ? .7 : 0}); g.restore(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = .5; g.lineCap = 'round'; g.beginPath(); g.arc(x, -1, s.r * .78, 3.6, 4.5); g.stroke(); if (c > 0) { g.globalAlpha = clamp(c * 2); g.strokeStyle = MINT; g.lineWidth = 1; g.beginPath(); g.arc(x, -1, s.r * (1.3 + (1 - c) * 1.1), 0, 7); g.stroke(); g.globalAlpha = 1; } });
    if (hurt > .05) { g.save(); body(g); g.clip(); for (let i = 0; i < Math.floor(hurt * 9); i++) { const x = (i * 17.3 % 62) - 34, yy = i % 2 ? 11.5 : -12; g.fillStyle = 'rgba(25,16,26,.5)'; g.beginPath(); g.ellipse(x, yy, 4.6, 2.5, i, 0, 7); g.fill(); g.strokeStyle = '#1a1020'; g.lineWidth = .7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - 4, yy - 2); g.lineTo(x - 1, yy); g.lineTo(x - 2, yy + 1.6); g.lineTo(x + 2, yy + .6); g.lineTo(x + 4, yy + 3); g.stroke(); if (i % 3 === 0) { g.save(); g.translate(x + 7, yy); g.rotate(.5); g.fillStyle = '#b9c2cf'; g.fillRect(-3.4, -1, 6.8, 2); g.fillRect(-1, -3.2, 2, 6.4); g.restore(); } } g.restore(); }
    shield = follow(shield, S.brace ? 1 : 0, 8, dt); if (shield > .02 || saved > 0) { saved = Math.max(0, saved - dt); const a = Math.max(shield, saved); S.ps.forEach((p, i) => { const on = saved > 0 || S.brace && !S.brace.left.includes(p.id), A = -Math.PI / 2 + i / n * 6.283 + .04, B = -Math.PI / 2 + (i + 1) / n * 6.283 - .04; g.globalAlpha = a * (on ? 1 : .3); g.strokeStyle = on ? p.c : '#ffffff'; g.lineWidth = on ? 1.9 : .5; g.setLineDash(on ? [] : [1.4, 2]); g.beginPath(); g.ellipse(0, 0, 59, 30, 0, A, B); g.stroke(); g.setLineDash([]); if (on) { g.globalAlpha = a * .13; g.fillStyle = p.c; g.beginPath(); g.moveTo(0, 0); g.ellipse(0, 0, 59, 30, 0, A, B); g.fill(); } }); g.globalAlpha = 1; }
    g.restore();
    if (S.brace) { const q = 1 - S.brace.t / 5, x = lerp(W * .97, mx + u * 62, q * q * .6 + q * .4), yy = lerp(H * .12, my - u * 16, q), z = u * lerp(20, 36, q); if (!calm) bits.emit({x: x + z * .3, y: yy - z * .3, n: 1, color: ['#ff9a4a', '#6b4a4c'], shape: 'smoke', angle: -.7, spread: .5, speed: u * 30, life: .8, size: u * 5}); glow(g, x, yy, z * 1.15, '#ff5a2a', .55); g.save(); g.translate(x, yy); g.rotate(T * 1.1); rockAt(g, z); g.restore(); }
    g.restore();
  });
  const paint2 = (g, u) => { g.save(); g.translate(-60, -38); paint(g, 120, 76, [S.ps.length, Math.round(u * 10)].join()); g.restore(); }, rockAt = (g, z) => { g.translate(-z / 2, -z / 2); rock(g, z, z, 'r'); };
  return {
    update(s) {
      S = s; hullBar.style.transform = `scaleX(${s.hull / 100})`; hullBar.style.background = s.hull < 35 ? CORAL : s.hull < 65 ? AMBER : MINT; prog.style.transform = `scaleX(${Math.min(1, s.p)})`; if (last !== s.hull) { if (last !== null && s.hull > last + 5) flash(hullBox, MINT, .5); last = s.hull; hp.textContent = s.hull + '%'; hullBox.classList.toggle('bad', s.hull < 35); } dist.textContent = Math.round(Math.min(1, s.p) * 100) + '%';
      if (changed(pips, [s.sector, s.sectors])) { mid.textContent = `Sector ${s.sector} of ${s.sectors}`; pips.replaceChildren(...Array.from({length: s.sectors}, (_, i) => h('i', i + 1 < s.sector ? 'ok' : i + 1 === s.sector ? 'now' : ''))); }
      if (changed(big, [s.phase, s.sector, s.brace && s.brace.left])) {
        const need = s.brace && s.ps.filter(p => s.brace.left.includes(p.id)).map(p => p.n).join(', '), title = s.phase === 'warp' ? `Sector ${s.sector}` : s.brace ? 'ASTEROID! BRACE!' : ''; big.classList.toggle('warn', !!s.brace);
        if (big._t !== title) { big._t = title; big.replaceChildren(...(title ? [h('span', '', title), h('small')] : [])); } if (title) big.lastChild.textContent = s.brace ? `Still waiting on ${need}` : s.sector === 1 ? 'Read your order out loud. Someone has that control!' : 'Hull patched. New controls, less time.';
      }
      strip(bar, s.ps, () => '', p => s.brace?.left.includes(p.id), {mood: p => !p.on ? 'sleepy' : s.brace?.left.includes(p.id) ? 'scared' : 'ok'});
    },
    event(e) {
      const [mx, my, u] = middle(root.clientWidth, root.clientHeight);
      if (e.k === 'miss') { shake.hit(12); hurtT = .45; miss.textContent = `Nobody did it: “${e.text}”`; miss.style.opacity = 1; missT = 3.2; api.tone(200, 60, .35, 'sawtooth', .15); fx.thud(); bits.emit({x: mx - u * 10, y: my - u * 10, n: 26, color: [AMBER, '#ffffff', CORAL], shape: 'spark', speed: u * 75, life: .7, size: u, gravity: u * 60}); }
      if (e.k === 'crash') { shake.hit(38); hurtT = 1; flash(root, '#fff0d0', .8, 500); fx.boom(); bits.emit({x: mx + u * 38, y: my - u * 8, n: 44, color: ['#94664f', '#ffb35c', '#3a2433', '#ffffff'], shape: 'paper', speed: u * 100, life: 1.4, size: u * 2.6}); bits.emit({x: mx + u * 30, y: my, n: 30, color: [CORAL, AMBER, '#3a3446'], shape: 'smoke', speed: u * 60, life: 1.3, size: u * 5, grow: 1}); }
      if (e.k === 'done') { cheer.set(e.id, 1); burst = 1; api.tone(600, 900, .09); fx.ding(); } if (e.k === 'asteroid') { [0, .25, .5].forEach(d => api.tone(700, 400, .2, 'square', .12, d)); shake.hit(8); }
      if (e.k === 'dodged') { saved = 1; shake.hit(14); api.tone(300, 1200, .5); fx.thud(); bits.emit({x: mx + u * 56, y: my - u * 16, n: 50, color: ['#94664f', '#e0b18c', '#5a3a42'], shape: 'paper', angle: -.5, spread: 2.4, speed: u * 110, life: 1.5, size: u * 2.4}); } if (e.k === 'warp' || e.k === 'fly') { fx.whoosh(); if (e.k === 'warp') { fx.win(); flash(root, '#ffffff', .6, 600); } }
    }, stop() { stop(); S = null; space?.end(); }};
}
export function phone(root, api) {
  const text = h('span'), fill = h('i'), order = h('div', 'order', h('small', '', 'Shout this out!'), text, fill), panel = h('div', 'panel'), brace = h('button', 'brace', 'BRACE!');
  brace.type = 'button'; brace.onpointerdown = () => { api.send({t: 'brace'}); navigator.vibrate?.(60); }; const box = h('div', 'sp', order, panel, brace); root.append(box); press(box);
  let S = null, hull = 100, held = {}, said = null;
  const set = (i, v) => { held[i] = {v, until: performance.now() + 350}; api.send({t: 'ctl', i, v}); navigator.vibrate?.(15); draw(); };
  function draw() {
    const now = performance.now(), ctl = S.ctl.map((c, i) => held[i]?.until > now ? {...c, v: held[i].v} : c);
    if (!changed(panel, [S.sector, ctl])) return;
    panel.replaceChildren(...ctl.map((c, i) => {
      let w;
      if (c.kind === 'button') { w = h('button', 'push'); w.setAttribute('aria-label', c.name); w.onpointerdown = () => { api.send({t: 'ctl', i, v: 0}); navigator.vibrate?.(20); }; }
      else if (c.kind === 'switch') { w = h('button', 'sw' + (c.v ? ' on' : ''), h('span', '', c.v ? 'ON' : 'OFF')); w.setAttribute('aria-label', `${c.name}, ${c.v ? 'on' : 'off'}`); w.onpointerdown = () => set(i, 1 - c.v); }
      else w = h('div', 'dial', ...[0, 1, 2, 3, 4].map(v => { const b = h('button', v === c.v ? 'on' : '', v); b.onpointerdown = () => set(i, v); return b; }));
      return h('div', 'ctl', h('p', '', c.name), w);
    }));
  }
  return {update(s) {
    if (s.sector !== S?.sector) held = {}; S = s; const f = s.f ?? 0, line = s.phase === 'warp' ? 'Learn your controls. Next sector coming up…' : s.order || 'Listen out for your controls…';
    order.classList.toggle('none', !s.order); order.classList.toggle('late', !!s.order && f < .34); fill.hidden = !s.order; if (line !== said) { said = line; text.textContent = line; text.className = ''; text.offsetWidth; text.className = 'new'; fill.style.transition = 'none'; fill.style.transform = `scaleX(${f})`; fill.offsetWidth; fill.style.transition = ''; if (s.order) navigator.vibrate?.(25); } else fill.style.transform = `scaleX(${f})`;
    draw(); brace.hidden = !s.brace; brace.disabled = s.braced; brace.textContent = s.braced ? 'Hold on tight…' : 'BRACE!';
    if (s.hull < hull - 5) { box.classList.add('flash'); setTimeout(() => box.classList.remove('flash'), 200); } hull = s.hull;
  }, stop() {}};
}
