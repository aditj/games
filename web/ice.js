// Thin Ice on the big screen, and the lobby scene behind the menus.
//   const ice = iceScene(canvasElement, {tone, hiss, calm});
//   ice.update(state)   every state from the server, whatever game is on
//   ice.event(e)        Thin Ice's own events: hit dash splash item count go join roundend
// The camera tilts: nearly side-on in the lobby, high above the ice once a round starts. It rests while another game is on.
import {h, css} from '/lib.js';
import {clamp, lerp, ease, follow, mix, layer, glow, particles, shaker, pal, sfx, shader, confetti, star, badge} from '/fx.js';
const FONT = 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif', TAU = Math.PI * 2;
css('ice', `#sea { position:fixed; inset:0; width:100%; height:100%; background:linear-gradient(#0a1c33,#0d4a5e 40%,#0c3d52) }
#result li > i:has(canvas) { width:3.1vw; height:3.1vw; border:0; background:none !important }`);

// Sky with northern lights above the horizon, moving water below it.
const SEA = `uniform float hor, tilt; uniform vec2 ice; uniform float rad;
void main(){
  vec2 p=vec2(uv.x*R.x/R.y,uv.y); vec3 col;
  float glowx=exp(-pow((uv.x-.52)*1.9,2.));
  if(uv.y>hor){
    float y=(uv.y-hor)/max(.001,1.-hor*.55);
    col=mix(vec3(.10,.36,.43),vec3(.022,.065,.15),smoothstep(0.,.75,y));
    col+=vec3(.20,.24,.16)*exp(-y*13.)*glowx;
    vec2 s=p*170.; float h=hash(floor(s)); vec2 q=fract(s)-.5; col+=step(.988,h)*smoothstep(.32,.0,length(q))*(.45+.4*sin(T*1.3+h*900.))*smoothstep(.05,.4,y);
    for(int i=0;i<2;i++){ float f=float(i);
      float w=fbm(vec2(p.x*1.25+f*5.+T*.018,T*.03+f*3.)); float b=.26+f*.2+w*.42-.15; float d=y-b;
      float ray=.55+.45*noise(vec2(p.x*22.+w*16.,T*.35+f*7.));
      float a=smoothstep(-.02,.03,d)*exp(-max(d,0.)*(5.2-f))*ray*(.5+.5*noise(vec2(p.x*1.7-T*.05,f*9.)));
      col+=mix(vec3(.08,.80,.52),vec3(.10,.42,.72),clamp(d*3.2+f*.35,0.,1.))*a*(.62-f*.16); }
  } else {
    float d=(hor-uv.y); float z=mix(1./(d+.055),2.1,tilt); vec2 w=mix(vec2((uv.x-.5)*R.x/R.y*z*2.2,z*2.3),vec2(p.x*5.2,uv.y*6.6),tilt);
    float n=fbm(w*.8+vec2(T*.08,T*.05));
    vec2 g1=w*1.7+vec2(T*.12,-T*.07)+n*1.3; vec2 ip=floor(g1), fp=fract(g1); float d1=9., d2=9.;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(float(x),float(y)); float h=hash(ip+o); vec2 r=o+.5+.42*sin(T*.7+6.28*vec2(h,fract(h*7.3)))-fp; float e=dot(r,r); if(e<d1){d2=d1;d1=e;} else if(e<d2) d2=e; }
    float c=pow(1.-smoothstep(0.,.34,sqrt(d2)-sqrt(d1)),2.); float m=n;
    vec3 low=vec3(.018,.17,.27), high=vec3(.035,.37,.46);
    col=mix(low,high,smoothstep(.2,.8,n));
    col+=vec3(.26,.62,.64)*c*mix(.10,.20,tilt)*(.35+n);
    float near=smoothstep(.55,0.,d)*(1.-tilt);
    col=mix(col,vec3(.12,.45,.47)*(.55+.7*n),near*.5*(.45+glowx));
    col+=vec3(.25,.85,.62)*pow(m,5.)*near*glowx*2.6;
    vec2 e=(vec2(uv.x,uv.y)-ice)*vec2(R.x/R.y,1.); float sq=mix(.36,.8,tilt); e.y/=sq; float r=length(e)-rad;
    col+=vec3(.10,.42,.46)*exp(-max(r,0.)*13.);
    float ring=sin(r*110.-T*2.2)*exp(-max(r,0.)*17.)*step(0.,r); col+=vec3(.35,.62,.62)*max(ring,0.)*.22;
  }
  col*=1.-.32*pow(length(uv-.5)*1.25,3.);
  gl_FragColor=vec4(col,1.);
}`;

export function iceScene(cv, {tone, hiss, calm}) {
  const g = cv.getContext('2d'), sea = h('canvas'); sea.id = 'sea'; cv.before(sea);
  const water = shader(sea, SEA, .5), s = sfx({tone, hiss}), bits = particles(260), snow = particles(70), shake = shaker(calm);
  let S = null, at = 0, W, H, scale, cx, dpr, rings = [], falls = [], feed = [], tilt = 0, big = {t: 9, text: '', sub: ''}, party = null, wasOver = null, joined = new Map(), walk = new Map(), numb = 0;
  function size() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; scale = Math.min(H * .94, W * .52) / 1000; cx = W * .5; }
  addEventListener('resize', size); size();
  const who = id => S?.ps.find(p => p.id === id);
  const shout = (text, sub = '', color = '#ffd34d') => { big = {t: 0, text, sub, color}; };

  function event(e) {
    if (e.k === 'hit') {
      const f = Math.min(1, e.p / 1100); bits.emit({x: e.x, y: e.y, n: 6 + f * 14, color: ['#ffffff', '#bfe9f5'], speed: 200 + f * 420, life: .5, size: 9, drag: 4}); if (f > .3) bits.emit({x: e.x, y: e.y, n: 5, color: '#ffd34d', shape: 'star', speed: 380, life: .55, size: 17, drag: 4});
      rings.push({x: e.x, y: e.y, r: 14, max: 60 + f * 110, life: 1, color: '#ffffff'}); shake.hit(3 + f * 15); tone(260 - f * 120, 60, .15, 'square', .08 + f * .14); if (f > .45) hiss(.12, .3, 900);
    } else if (e.k === 'dash') { hiss(.16, .14, 2600); const p = who(e.id); if (p) bits.emit({x: p.x, y: p.y, n: 9, color: '#ffffff', shape: 'smoke', angle: p.f + Math.PI, spread: 1, speed: 260, life: .5, size: 20, grow: 1}); }
    else if (e.k === 'splash') {
      const p = who(e.id), b = who(e.by); if (!p) return; falls.push({p: {...p, x: e.x, y: e.y}, t: 0}); s.splash(); shake.hit(7);
      bits.emit({x: e.x, y: e.y, n: 34, color: ['#e9fbff', '#9fdcea', '#ffffff'], speed: 620, angle: -1.571, spread: 1.5, gravity: 1500, life: 1, size: 13, drag: .6});
      for (const d of [0, .25, .5]) rings.push({x: e.x, y: e.y, r: 10, max: 210, life: 1 + d, color: '#dff8ff'}); feed.push({text: b ? `${b.n} dunked ${p.n}!` : `${p.n} slipped off`, c: b?.c || p.c, life: 3.2, t: 0}); if (feed.length > 3) feed.shift();
    } else if (e.k === 'item') {
      if (e.kind === 'blast') { for (const d of [0, .2]) rings.push({x: e.x, y: e.y, r: 30, max: 340, life: 1 + d, color: '#ffd34d'}); bits.emit({x: e.x, y: e.y, n: 40, color: ['#ffd34d', '#ff8a3c', '#ffffff'], shape: 'spark', speed: 1100, life: .6, size: 12, drag: 2.5}); shake.hit(20); hiss(.6, .7, 700); tone(140, 40, .5, 'sine', .4); }
      else bits.emit({x: e.x, y: e.y - 30, n: 16, color: e.kind === 'big' ? ['#8fe3ff', '#ffffff'] : ['#ff6b3d', '#ffd34d'], shape: 'star', speed: 380, life: .7, size: 16});
      s.pop(); tone(500, 1100, .2);
    } else if (e.k === 'count') { falls = []; feed = []; bits.clear(); numb = 0; }
    else if (e.k === 'go') { shout('GO!', '', '#ffffff'); tone(880, 870, .4); s.whoosh(); }
    else if (e.k === 'join') { tone(400, 700, .15); joined.set(e.id, performance.now()); }
    else if (e.k === 'roundend') { const w = who(e.id); shout(w ? `${w.n} survives!` : 'Nobody survives!', w ? '' : 'Everyone took a swim'); w ? s.win() : s.lose(); if (w) bits.emit({x: w.x, y: w.y - 60, n: 46, color: ['#ffd34d', '#ff4d4d', '#ffffff', w.c], shape: 'paper', speed: 720, angle: -1.571, spread: 2, gravity: 700, life: 1.8, size: 13}); }
  }

  // ---- drawing ----
  const wob = a => 1 + Math.sin(a * 5 + .6) * .013 + Math.sin(a * 11 + 1) * .008 + Math.sin(a * 23) * .004;
  function rim(R, k, dy = 0) { g.beginPath(); for (let i = 0; i <= 84; i++) { const a = i / 84 * TAU, r = Math.max(0, R * wob(a)); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * k + dy); } g.closePath(); }
  // The snowy top, painted once and clipped to the shrinking edge.
  const top = document.createElement('canvas'); { top.width = top.height = 1400; const q = top.getContext('2d'), r = (i, n = 1) => ((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1 + 1) % 1; q.translate(700, 700); q.scale(1.3, 1.3);
    const v = q.createRadialGradient(-110, -150, 40, 0, 0, 540); v.addColorStop(0, '#ffffff'); v.addColorStop(.55, '#ecf8fc'); v.addColorStop(1, '#bfe4f0'); q.fillStyle = v; q.fillRect(-540, -540, 1080, 1080);
    for (let i = 0; i < 46; i++) { const a = r(i) * TAU, d = Math.sqrt(r(i, 2)) * 480; q.fillStyle = i % 3 ? 'rgba(150,208,226,.16)' : 'rgba(255,255,255,.7)'; q.beginPath(); q.ellipse(Math.cos(a) * d, Math.sin(a) * d, 26 + r(i, 3) * 70, 7 + r(i, 4) * 18, r(i, 5) * .5 - .25, 0, TAU); q.fill(); }
    q.lineCap = 'round'; q.lineJoin = 'round'; for (let i = 0; i < 13; i++) { let a = i / 13 * TAU + r(i, 6) * .3, d = 520; const pts = []; for (let k = 0; k < 5; k++) { pts.push([Math.cos(a) * d, Math.sin(a) * d]); d -= 26 + r(i, 7 + k) * 40; a += (r(i, 20 + k) - .5) * .2; }
      for (const [w, c, o] of [[9, 'rgba(255,255,255,.95)', 3], [5, 'rgba(98,176,204,.75)', 0]]) { q.lineWidth = w; q.strokeStyle = c; q.beginPath(); pts.forEach(([x, y]) => q.lineTo(x + o, y + o)); q.stroke(); q.lineWidth = w * .6; q.beginPath(); q.moveTo(pts[2][0] + o, pts[2][1] + o); q.lineTo(pts[2][0] * .93 + 28 * (r(i, 30) - .5) + o, pts[2][1] * .93 + 36 * (r(i, 31) - .5) + o); q.stroke(); } }
    for (let i = 0; i < 240; i++) { const a = r(i, 40) * TAU, d = Math.sqrt(r(i, 41)) * 500; q.fillStyle = `rgba(255,255,255,${.5 + r(i, 42) * .5})`; q.beginPath(); q.arc(Math.cos(a) * d, Math.sin(a) * d, 1 + r(i, 43) * 2, 0, TAU); q.fill(); } }
  function floe(R, k, T, heat) {
    const deep = lerp(52, 30, k) * Math.min(1, R / 200);
    g.save(); g.globalAlpha = .35; rim(R * 1.035 + Math.sin(T * 1.7) * 4, k, deep + 16); g.fillStyle = '#63c6d6'; g.fill(); g.restore();
    rim(R * .985, k, deep); g.fillStyle = '#1f7f9e'; g.fill();
    const v = g.createLinearGradient(0, 0, 0, R * k + deep); v.addColorStop(0, '#58b3cd'); v.addColorStop(1, '#8fdbe9'); g.fillStyle = v;
    g.beginPath(); for (let i = 0; i <= 42; i++) { const a = i / 42 * Math.PI, r = R * wob(a); g.lineTo(Math.cos(a) * r, Math.sin(a) * r * k); } for (let i = 42; i >= 0; i--) { const a = i / 42 * Math.PI, r = R * wob(a) * .985; g.lineTo(Math.cos(a) * r, Math.sin(a) * r * k + deep * (.86 + .14 * Math.sin(a * 17))); } g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); for (let i = 1; i < 16; i++) { const a = i / 16 * Math.PI, r = R * wob(a); g.moveTo(Math.cos(a) * r, Math.sin(a) * r * k + 6); g.lineTo(Math.cos(a) * r * .99, Math.sin(a) * r * k + deep * (.4 + .3 * Math.sin(i * 5))); } g.stroke();
    g.save(); rim(R, k); g.clip(); g.scale(1, k); const z = lerp(R * 1.07, 540, .55); g.drawImage(top, -z, -z, z * 2, z * 2); g.restore();
    rim(R - 3, k); g.lineWidth = 7; g.strokeStyle = '#ffffff'; g.stroke();
    if (heat) { rim(R - 9, k); g.lineWidth = 12; g.strokeStyle = `rgba(255,96,64,${.3 + .28 * Math.sin(T * 5)})`; g.stroke(); }
  }
  const bergs = layer((q, w, t) => {                   // far icebergs along the horizon, with their reflections
    const one = (x, s, seed) => { const pts = [[-1, 0], [-.72, -.36], [-.5, -.32], [-.2, -.92 + seed * .3], [.06, -.72], [.28, -1 + seed * .5], [.62, -.4], [.8, -.26], [1, 0]].map(([a, b]) => [x + a * s, t / 2 + b * s * .62]);
      for (const flip of [1, 0]) { q.save(); if (flip) { q.globalAlpha = .28; q.translate(0, t); q.scale(1, -1); } const v = q.createLinearGradient(x - s, 0, x + s, 0); v.addColorStop(0, '#9fd3e0'); v.addColorStop(.52, '#5fa3ba'); v.addColorStop(1, '#2b6580'); q.fillStyle = v; q.beginPath(); pts.forEach(p => q.lineTo(...p)); q.fill(); q.fillStyle = 'rgba(16,62,88,.45)'; q.beginPath(); [pts[3], pts[4], [x + s * .1, t / 2], [x - s * .2, t / 2]].forEach(p => q.lineTo(...p)); q.fill(); q.beginPath(); [pts[5], pts[6], pts[7], pts[8], [x + s * .45, t / 2]].forEach(p => q.lineTo(...p)); q.fill(); q.fillStyle = 'rgba(240,252,255,.75)'; q.beginPath(); [pts[1], pts[2], pts[3], [x - s * .24, t / 2 - s * .3], [x - s * .5, t / 2 - s * .12]].forEach(p => q.lineTo(...p)); q.fill(); q.restore(); } };
    one(w * .27, w * .05, .2); one(w * .36, w * .028, .9); one(w * .645, w * .036, .6); one(w * .735, w * .062, .1); one(w * .9, w * .034, .5); one(w * .1, w * .03, .4);
  });
  function label(text, x, y, px, fill = '#ffffff', line = '#0a2c42') { g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = px * .26; g.strokeStyle = line; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); }
  function treat(kind, x, y, T) {                      // power-ups: a fish, a chilli, a bomb, floating in a bubble
    const b = Math.sin(T * 3 + x) * 6; g.fillStyle = 'rgba(8,50,70,.22)'; g.beginPath(); g.ellipse(x, y + 6, 28, 10, 0, 0, TAU); g.fill(); glow(g, x, y - 34 + b, 78, kind === 'big' ? '#4dc9ff' : '#ffb03a', .55); g.save(); g.translate(x, y - 34 + b);
    g.fillStyle = '#fffbe9'; g.strokeStyle = kind === 'big' ? '#1f8fd0' : kind === 'turbo' ? '#f0502a' : '#2a2f45'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill(); g.stroke(); g.rotate(Math.sin(T * 2 + x) * .14);
    if (kind === 'big') { g.fillStyle = '#2f9fe0'; g.beginPath(); g.ellipse(-3, 0, 19, 11, 0, 0, TAU); g.moveTo(12, 0); g.lineTo(26, -11); g.lineTo(26, 11); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-13, -3, 3.6, 0, TAU); g.fill(); }
    else if (kind === 'turbo') { g.strokeStyle = '#ef3b24'; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.moveTo(-10, -9); g.quadraticCurveTo(-7, 12, 13, 13); g.stroke(); g.strokeStyle = '#2f9e4f'; g.lineWidth = 6; g.beginPath(); g.moveTo(-10, -14); g.lineTo(-5, -23); g.stroke(); }
    else { g.fillStyle = '#262b40'; g.beginPath(); g.arc(-2, 4, 16, 0, TAU); g.fill(); g.strokeStyle = '#262b40'; g.lineWidth = 5; g.beginPath(); g.moveTo(6, -10); g.quadraticCurveTo(10, -20, 17, -17); g.stroke(); g.fillStyle = '#ff9a2e'; star(g, 18, -17, 9, 6, .45, T * 5); g.fill(); }
    g.restore();
  }
  let prev = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - prev) / 1000), T = now / 1000; prev = now;
    if (S?.mode && !S.over) { if (cv._on !== 0) { cv._on = 0; sea.style.visibility = cv.style.visibility = 'hidden'; } return; }       // another game is on: rest
    if (cv._on !== 1) { cv._on = 1; sea.style.visibility = cv.style.visibility = ''; }
    const lob = !S || S.mode || S.phase === 'lobby'; tilt = follow(tilt, lob ? 0 : 1, 2.6, dt); if (Math.abs(tilt - (lob ? 0 : 1)) < .002) tilt = lob ? 0 : 1;
    const k = lerp(.36, .8, tilt), z = scale * lerp(.76, 1, tilt), my = H * lerp(.43, .535, tilt), hor = lerp(.735, 1.12, tilt), R = S?.mode ? 0 : lob ? 470 : S.R;
    water?.(calm ? 20 : T, {hor, tilt: ease.inOut(tilt), ice: [.5, 1 - my / H - .02], rad: R * z / H});
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); if (!S || S.mode) return;
    if (tilt < .95) { const bh = W * .14; g.save(); g.globalAlpha = 1 - tilt; g.translate(Math.sin(T * .05) * W * .006, H * (1 - hor) - bh / 2); bergs(g, W, bh); g.restore(); }
    if (!calm && Math.random() < dt * 14) snow.emit({x: Math.random() * W * 1.2, y: -10, n: 1, color: '#ffffff', shape: 'snow', speed: H * .11, angle: 1.9, spread: .5, life: 11, size: H * .0028, drag: 0});
    g.save(); g.translate(cx, my); g.scale(z, z); shake.apply(g, dt);
    const melting = S.phase === 'playing' && R < 499; if (R > 1) { g.save(); if (lob) g.translate(0, Math.sin(T * .9) * 4); floe(R, k, T, melting); g.restore(); }
    for (const r of rings) { r.life -= dt * 1.8; if (r.life <= 0 || r.life > 1) continue; g.globalAlpha = r.life; g.lineWidth = 11 * r.life; g.strokeStyle = r.color; const q = r.r + (r.max - r.r) * ease.out(1 - r.life); g.beginPath(); g.ellipse(r.x, r.y * k, q, q * k, 0, 0, TAU); g.stroke(); } rings = rings.filter(r => r.life > 0); g.globalAlpha = 1;
    falls = falls.filter(f => (f.t += dt) < 1.1);
    for (const f of falls) { const p = f.p, q = f.t / 1.1, x = p.x + p.vx * f.t * .22, y = (p.y + p.vy * f.t * .22) * k, dip = q < .35 ? -Math.sin(q / .35 * Math.PI) * 60 : (q - .35) * 150; g.save(); g.beginPath(); g.rect(x - 200, y - 400, 400, 420); g.clip(); pal(g, x, y + dip, p.r * .95, p.c, {yaw: 1.571 + f.t * 3, mood: 'scared', t: T, ground: false, a: 1 - Math.max(0, q - .7) / .3}); g.restore(); }

    if (lob) lobby(T, k);
    else {
      const ahead = S.phase === 'playing' ? Math.min(.05, (now - at) / 1000) : 0, live = S.ps.filter(p => p.a && !(S.phase === 'gameover' && p.id === S.champion)).map(p => ({p, x: p.x + p.vx * ahead, y: p.y + p.vy * ahead})).sort((a, b) => a.y - b.y), edge = Math.max(1, S.R);
      if (S.phase !== 'gameover') for (const i of S.items) treat(i.kind, i.x, i.y * k, T);
      for (const {p, x, y} of live) {
        const sp = Math.hypot(p.vx, p.vy), risk = Math.hypot(p.x, p.y) / edge > .84 && S.phase === 'playing'; walk.set(p.id, (walk.get(p.id) || 0) + dt * Math.min(22, 5 + sp * .04));
        if (p.d) for (let i = 4; i; i--) pal(g, x - p.vx * .035 * i, (y - p.vy * .035 * i) * k, p.r, p.c, {yaw: p.f, ground: false, a: .13, mood: 'angry', t: T}); if (p.tb) glow(g, x, y * k - p.r, p.r * 2.7, '#ff8a2e', .55 + .2 * Math.sin(T * 14));
        if (sp > 190 && !calm && Math.random() < .3) bits.emit({x: x - p.vx * .05, y: y * k, n: 1, color: '#ffffff', shape: 'smoke', speed: 40, life: .45, size: 13});
        pal(g, x, y * k + p.r * .3, p.r * 1.12, p.c, {yaw: p.f, t: T, seed: p.id, walk: sp > 40 ? walk.get(p.id) : 0, lean: clamp(p.vx / 2600, -.24, .24), mood: S.phase === 'roundend' ? 'happy' : p.d ? 'angry' : risk ? 'scared' : 'ok', wave: S.phase === 'roundend' ? 1 : 0, hat: 'scarf'});
      }
      for (const {p, x, y} of live) label(p.n, x, y * k - p.r * 2.5, 31);
    }
    g.save(); bits.draw(g, dt); g.restore();
    if (S.phase === 'countdown') { const n = Math.max(1, Math.ceil(S.timer)); if (n !== numb) { numb = n; if (S.timer > .1) tone(440, 430, .15, 'triangle', .2); } const q = 1 - (S.timer % 1 || 1); g.save(); g.translate(0, -30); const e = 1 + .7 * (1 - ease.back(q * 3)); g.scale(e, e); label(n, 0, 0, 260, '#ffd34d'); g.restore(); }
    if (S.phase === 'gameover') {
      const w = who(S.champion), hop = calm ? 0 : Math.abs(Math.sin(T * 4)) * 30; g.save(); g.globalAlpha = .9; g.translate(0, -70); g.rotate(T * .12); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); const v = g.createLinearGradient(0, 0, 0, -430); v.addColorStop(0, 'rgba(255,211,77,.5)'); v.addColorStop(1, 'rgba(255,211,77,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-62, -430); g.lineTo(62, -430); g.lineTo(14, 0); g.fill(); } g.restore();
      if (w) pal(g, 0, 130 - hop, 122, w.c, {t: T, mood: 'happy', wave: 1, hat: 'crown', squash: hop < 4 ? .05 : 0}); label(w ? `${w.n} wins the match!` : 'Match over', 0, -400, 88, '#ffd34d');
    } else if ((big.t += dt) < 2.6 && !lob) { const q = big.t / .28, e = big.t > 2.3 ? (2.6 - big.t) / .3 : 1, go = big.text === 'GO!'; if (!go || big.t < .8) { g.save(); g.globalAlpha = clamp(go ? (.8 - big.t) * 4 : e); g.translate(0, go ? -20 : -330); const v = 1 + .9 * (1 - ease.back(q)); g.scale(v, v); label(big.text, 0, 0, go ? 240 : 92, big.color); if (big.sub) label(big.sub, 0, 74, 38); g.restore(); } }
    if (S.phase === 'playing') { feed = feed.filter(f => (f.life -= dt) > 0); feed.forEach((f, i) => { f.t += dt; const q = ease.back(f.t * 5); g.save(); g.globalAlpha = Math.min(1, f.life * 2); g.translate(0, -432 + i * 50); g.scale(q, q); label(f.text, 0, 0, 37, mix(f.c, '#ffffff', .72)); g.restore(); }); }
    g.restore(); snow.draw(g, dt);
  }
  function lobby(T, k) {                               // everyone waits on the ice, upright and waving
    const n = S.ps.length; if (!n) { const b = Math.sin(T * 2) * 8; pal(g, 0, 40, 84, '#8aa6b5', {t: T, yaw: 1.571 + Math.sin(T * .7) * .7, mood: 'sleepy', hat: 'scarf'}); label('Scan to join', 0, -210 + b, 76, '#ffffff'); return; }
    const r = n > 5 ? 60 : 72, front = Math.ceil(n / 2), spots = S.ps.map((p, i) => { const f = i < front, m = f ? front : n - front, j = f ? i : i - front, w = f ? (m > 3 ? 205 : 245) : m > 3 ? 190 : 235; return {p, i, x: (j - (m - 1) / 2) * w + (!f && m === front ? w / 2 - 20 : 0) * (m > 1 ? 1 : 0), y: n < 3 ? 40 * k : (f ? 165 - Math.abs(j - (m - 1) / 2) * 50 : -215) * k}; }).sort((a, b) => a.y - b.y);
    for (const {p, i, x, y} of spots) {
      const age = (now() - (joined.get(p.id) ?? -9999)) / 1000, drop = age < .5 ? (1 - ease.out(age / .5)) * -520 : 0, land = age > .45 && age < .75 ? .22 * (1 - (age - .45) / .3) : 0, c = (T * .55 + i * .37) % 4, hop = !calm && p.on && c < .35 ? Math.sin(c / .35 * Math.PI) * 30 : 0;
      pal(g, x, y + drop - hop, r, p.c, {t: T, seed: p.id, yaw: 1.571 + Math.sin(T * .6 + i * 2) * .5, mood: !p.on ? 'sleepy' : hop > 2 || age < 2 ? 'happy' : 'ok', wave: p.on && ((T * .4 + i * .61) % 3 < .8 || age < 2) ? 1 : 0, squash: land || Math.sin(T * 2.4 + i) * .015, hat: 'scarf', a: p.on ? 1 : .55, look: [Math.sin(T * .8 + i), 0]});
    }
    for (const {p, x, y} of spots) label(p.n, x, y - r * 2.42, 36, p.on ? '#ffffff' : '#a9c4d0');
  }
  const now = () => performance.now();
  requestAnimationFrame(frame);
  return {
    update(st) {
      S = st; at = now(); const over = !!(st.over || st.phase === 'gameover');
      if (over && wasOver === false) { if (/^(lost|boom|an empty)/i.test(st.result?.title || '')) s.lose(); else { s.win(); party = confetti(document.body); } } if (!over && party) { party(); party = null; } wasOver = over;
      if (st.over) requestAnimationFrame(() => document.querySelectorAll('#result li > i').forEach((e, n) => { if (!e.firstChild && st.result?.rows[n]) e.append(badge(st.result.rows[n].c, 64, {hat: n ? '' : 'crown', mood: n ? 'ok' : 'happy'})); }));
    }, event};
}
