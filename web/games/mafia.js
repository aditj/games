import {h, css, canvas, loop, changed} from '/lib.js';
import {clamp, lerp, follow, mix, alpha, layer, glow, grain, vignette, particles, shaker, badge, banner, flash, press, sfx, dial, calm, star} from '/fx.js';
const SERIF = '"Bodoni 72","Didot","Playfair Display",Georgia,serif', TYPE = '"American Typewriter","Courier Prime",ui-serif,Georgia,serif';
css('mafia', `
.maf { background:#120d0b; color:#f6e9cd }
.maf canvas:not(.pal) { position:absolute; inset:0; width:100%; height:100% }
.maf .right { position:absolute; left:49vw; right:3vw; top:4vh; height:69vh; display:flex; flex-direction:column; justify-content:center; gap:2.4vh }
.maf h2 { font:700 6vw/1 ${SERIF}; letter-spacing:-.01em; text-wrap:balance; color:#fff4dc; text-shadow:0 .3vw 1.4vw #000a }
.maf h2::after { content:''; display:block; width:7vw; height:.35vw; background:#c8342b; margin-top:1.8vh }
.maf .do { font-size:2.3vw; line-height:1.3; color:#f2bd55; text-wrap:pretty }
.maf .do.role { font-size:3.6vw; font-weight:900; line-height:1.1; color:#ffd36b }
.maf .do:empty { display:none }
.maf .line { font:italic 600 2.35vw/1.38 Baskerville,Georgia,serif; text-wrap:pretty; min-height:16vh; text-shadow:0 .1vw .6vw #000 }
.maf .line span { opacity:0; transition:opacity .25s } .maf .line span.in { opacity:1 }
.maf .clock { position:absolute; right:2.6vw; top:3.4vh; font:900 3.1vw/1 ${TYPE}; --ring:#e0b04c; --back:#1c1411; --hot:#ff5a48; box-shadow:0 .5vw 1.6vw #000a,0 0 0 .3vw #6b4a1e,0 0 0 .42vw #2a1a0c }
.maf .cards { position:absolute; left:2.4vw; right:2.4vw; bottom:2.6vh; display:flex; gap:.9vw; align-items:flex-end } .maf:is(.awake *) .cards { right:36vw }
.maf .card { flex:0 1 11vw; min-width:0; height:22.5vh; background:linear-gradient(160deg,#fbf3df,#e6d6b2); color:#1c1712; border-radius:.25vw; padding:.55vw .55vw .4vh; display:flex; flex-direction:column; text-align:center; position:relative; box-shadow:0 .7vw 1.5vw #0009; transition:transform .6s cubic-bezier(.3,1.5,.5,1),filter .6s; transform:rotate(var(--tilt)) }
.maf .card .pic { flex:1; min-height:0; background:radial-gradient(circle at 50% 40%,#8c7a5c,#2e261d); display:grid; place-items:end center; overflow:hidden; position:relative; box-shadow:inset 0 0 1vw #000a } .maf .card .pic canvas { position:static; height:14.5vh; width:14.5vh; border-radius:0 }
.maf .card b { font:700 1.5vw/1.25 ${TYPE}; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-top:.5vh } .maf .card small { font:700 1.05vw/1.15 ${TYPE}; min-height:1.25vw; color:#5d4630 }
.maf .card::before { content:''; position:absolute; top:-.55vw; left:50%; width:1vw; height:1vw; margin-left:-.5vw; border-radius:50%; background:radial-gradient(circle at 35% 30%,#ff8d7d,#c8342b 45%,#6d120d); box-shadow:.15vw .35vw .4vw #0008; z-index:2 }
.maf .card.dead { filter:brightness(.62) saturate(.5) } .maf .card.dead small { color:#1c1712 }
.maf .card.dead .pic::after { content:''; position:absolute; inset:0; background:linear-gradient(to top right,#0000 47.6%,#e0342a 47.6% 52.4%,#0000 52.4%),linear-gradient(to bottom right,#0000 47.6%,#e0342a 47.6% 52.4%,#0000 52.4%) }
.maf .card.hit { transform:translateY(-4.5vh) scale(1.16); filter:none; z-index:3; box-shadow:0 0 0 .35vw #e0342a,0 1.2vw 3vw #000 } .maf .card.hit .pic::after { animation:maf-x .35s .05s both cubic-bezier(.3,1.8,.5,1) }
@keyframes maf-x { from { transform:scale(2.6); opacity:0 } }
.maf .votes { position:absolute; top:-3.6vh; left:0; right:0; display:flex; justify-content:center; z-index:4 } .maf .votes i { width:2.6vw; height:2.6vw; margin:0 -.25vw; border-radius:50%; box-shadow:0 0 0 .18vw #fff6e0,0 .3vw .7vw #000a; animation:maf-v .4s both cubic-bezier(.3,1.8,.5,1) }
@keyframes maf-v { from { transform:translateY(-14vh) scale(1.8); opacity:0 } }
.maf .voices { display:flex; gap:.7vw; flex-wrap:wrap } .maf .voices button { flex:0 1 auto; background:#e0b04c; color:#1c1209; font-size:1.4vw; border-radius:.4vw } .maf .voices .alt { background:#3a2b22; color:#f6e9cd }
.maf .fx-banner { font-family:${SERIF}; font-size:10.5vw }
.mp { height:100%; background:repeating-linear-gradient(172deg,#ffd98a0d 0 26px,#0000 26px 58px),radial-gradient(120% 70% at 80% 0,#5a3520,#1b120e 60%,#0e0908); color:#f6e9cd; display:flex; flex-direction:column; gap:12px; padding:18px 16px 14px; overflow:auto }
.mp h2 { font:700 36px/1.05 ${SERIF}; text-wrap:balance } .mp p { font-size:18px; line-height:1.35 }
.mp .list { display:flex; flex-direction:column; gap:9px }
.mp .who { background:linear-gradient(#fbf3df,#e6d6b2); color:#1c1712; display:flex; align-items:center; gap:12px; text-align:left; padding:8px 14px 8px 9px; font:700 22px/1.15 ${TYPE}; border:0; border-radius:8px; box-shadow:0 4px 0 #8f7748,0 7px 12px #0007 } .mp .who>i { width:46px; height:46px; border-radius:50%; flex:none; overflow:hidden; box-shadow:0 0 0 2px #1c1712 } .mp .who span { flex:1; min-width:0; overflow-wrap:anywhere } .mp .who em { font:700 16px ${TYPE}; color:#7a1a14 }
.mp .who.on { background:#e0b04c; box-shadow:0 0 0 4px #fff4dc,0 7px 14px #0009 } .mp .who.on em { color:#1c1209 } .mp .who:disabled:not(.on) { opacity:.45 }
.mp .main { background:#e0b04c; color:#1c1209; box-shadow:0 5px 0 #8a6418 } .mp .main:disabled { background:#3a2b22; color:#cbb994; box-shadow:none }
.mp .peek { margin-top:auto; flex:none; background:#33241b; color:#f6e9cd; font-size:18px; padding:16px; touch-action:none; min-height:62px; line-height:1.25; border:1px solid #6b4a1e } .mp .peek.open { background:linear-gradient(#fbf3df,#e6d6b2); color:#1c1712 }
.mp .big { flex:1; min-height:260px; margin:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; font-size:24px; border-radius:16px; border:0; background:repeating-conic-gradient(from 45deg,#8f1f1a 0 25%,#a52a22 0 50%) 0 0/34px 34px; box-shadow:inset 0 0 0 10px #f6e9cd,inset 0 0 0 13px #8f1f1a,0 10px 24px #000a } .mp .big.open { box-shadow:inset 0 0 0 3px #1c1712,inset 0 0 0 8px #fbf3df,inset 0 0 0 10px #c8342b,0 10px 24px #000a; animation:mp-flip .28s ease-out }
@keyframes mp-flip { from { transform:scaleX(.05) } }
.mp .big .seal { background:#f6e9cd; color:#1c1712; padding:18px 20px; border-radius:12px; max-width:270px; font:700 23px/1.2 ${TYPE}; pointer-events:none } .mp .big canvas { width:170px; height:170px; pointer-events:none } .mp .big b { font:700 50px/1 ${SERIF} } .mp .big small { font-size:19px; font-weight:700; max-width:280px; text-wrap:balance }
.mp .fact { background:#33241b; padding:12px 14px; border-radius:8px; font-size:19px } .mp .fact.bad { background:#c8342b; color:#fff } .mp .fact.good { background:#2f8a55; color:#fff } .mp .fact canvas { display:inline-block; width:34px; height:34px; vertical-align:middle; margin-right:10px }
.mp .me { width:190px !important; height:190px !important; margin:auto !important; filter:none !important; flex:none; box-shadow:0 0 0 6px #6b4a1e,0 10px 26px #000a }
.mp .grave { display:block; width:150px; height:150px; margin:0 auto; border-radius:50%; overflow:hidden; filter:grayscale(.6) }
@media (prefers-reduced-motion:reduce) { .maf .card.hit .pic::after,.maf .votes i,.mp .big.open { animation:none } }
`);
const TITLES = {deal: 'Who are you?', night: 'Night', dawn: 'Morning', talk: 'Find the liar', vote: 'Vote', verdict: 'The verdict', end: 'It is over'};
const HATS = {mafia: 'fedora', detective: 'sleuth', doctor: 'medic', jester: 'jester', villager: ''}, MOODS = {mafia: 'sly', detective: 'ok', doctor: 'ok', jester: 'happy', villager: 'ok'};

// The Godfather's study, in units of 1% of the height; x = 0 is where he sits.
const room = night => (g, W, H) => {
  const u = H / 100, cx = W * .235, by = H * .745, X = x => cx + x * u, V = (x0, y0, x1, y1, ...c) => { const v = g.createLinearGradient(x0, y0, x1, y1); c.forEach((k, i) => v.addColorStop(i / (c.length - 1), k)); return v; };
  g.fillStyle = V(0, 0, W, 0, ...(night ? ['#1b1716', '#2a1c17', '#170f0d'] : ['#4a2f1c', '#6a4021', '#2d1a10'])); g.fillRect(0, 0, W, H);
  for (let x = -8, i = 0; x < W / u; x += 13, i++) {                                                          // wood panels
    g.fillStyle = V(x * u, 0, (x + 12) * u, 0, 'rgba(0,0,0,.34)', 'rgba(255,190,110,.05)', 'rgba(0,0,0,.18)'); g.fillRect(x * u, 0, 12.4 * u, by); g.strokeStyle = 'rgba(0,0,0,.42)'; g.lineWidth = u * .5; g.strokeRect((x + 1.8) * u, 5 * u, 8.8 * u, 43 * u); g.strokeRect((x + 1.8) * u, 53 * u, 8.8 * u, 16 * u); g.strokeStyle = 'rgba(255,205,140,.09)'; g.lineWidth = u * .22; g.strokeRect((x + 2.2) * u, 5.4 * u, 8 * u, 42.2 * u);
  }
  const wx = X(-35), wy = 7 * u, ww = 70 * u, wh = 47 * u;                                                       // window
  g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); g.fillStyle = V(0, wy, 0, wy + wh, ...(night ? ['#0a1330', '#1b2d55', '#36507c'] : ['#e88b3c', '#ffc36a', '#ffe7ad'])); g.fillRect(wx, wy, ww, wh);
  if (night) { glow(g, X(24), 18 * u, 26 * u, '#9fc4ff', .55); g.fillStyle = '#fdf3d6'; g.beginPath(); g.arc(X(24), 18 * u, 5.2 * u, 0, 7); g.fill(); g.fillStyle = 'rgba(200,185,150,.5)'; for (const [a, b, r] of [[-1.5, -1, 1.2], [1.6, 1.4, .9], [.4, -2.4, .6]]) { g.beginPath(); g.arc(X(24 + a), (18 + b) * u, r * u, 0, 7); g.fill(); } } else glow(g, X(-24), 44 * u, 34 * u, '#fff1c0', 1);
  for (const [c, off, s] of [[night ? '#22365f' : '#d98d4c', 5, 1], [night ? '#121e3d' : '#8f5230', 0, 0]]) for (let i = 0; i < 13; i++) { const x = -37 + i * 5.9 + s * 2, t = 13 + ((i * 7 + s * 5) % 9) * 2.5 + off, w = 6.4; g.fillStyle = c; g.fillRect(X(x), (54 - t) * u, w * u, t * u); if (i % 4 === 1) { g.beginPath(); g.moveTo(X(x), (54 - t) * u); g.lineTo(X(x + w / 2), (50 - t) * u); g.lineTo(X(x + w), (54 - t) * u); g.fill(); g.fillRect(X(x + w / 2 - .15), (46 - t) * u, .3 * u, 5 * u); }
    if (!s) for (let a = 0; a < 3; a++) for (let b = 0; b < t / 3 - 1; b++) if ((i * 5 + a * 3 + b * 7) % 4 === 0) { g.fillStyle = night ? '#ffcf6b' : 'rgba(255,225,160,.35)'; g.fillRect(X(x + 1 + a * 1.7), (54 - t + 2 + b * 3) * u, .8 * u, 1.3 * u); } }
  g.restore();
  g.fillStyle = V(0, wy, 0, wy + wh, 'rgba(24,14,10,.94)', 'rgba(24,14,10,.86)'); for (let y = 7; y < 17; y += 2.1) g.fillRect(wx, y * u, ww, 1.5 * u);                    // blinds, pulled half up
  const bar = (x, y, w, t) => { g.fillStyle = V(X(x), y * u, X(x), (y + t) * u, '#5a3a22', '#2a1810', '#150b07'); g.fillRect(X(x), y * u, w * u, t * u); }; for (const x of [-37, -1.1, 35]) { g.fillStyle = V(X(x), 0, X(x + 2.2), 0, '#5a3a22', '#2a1810'); g.fillRect(X(x), 5 * u, 2.2 * u, 51 * u); } bar(-38, 4.6, 76, 2.6); bar(-39, 53, 78, 3.2);
  g.save(); g.globalCompositeOperation = 'lighter'; const beam = night ? '#6f93d8' : '#ffb45c'; for (let i = 0; i < 6; i++) { g.fillStyle = V(X(30), 0, X(140), 0, alpha(beam, night ? .1 : .2), alpha(beam, 0)); g.beginPath(); g.moveTo(X(36), (10 + i * 6.4) * u); g.lineTo(W, (32 + i * 7.6) * u); g.lineTo(W, (36 + i * 7.6) * u); g.lineTo(X(36), (13 + i * 6.4) * u); g.fill(); } g.restore();
  if (!night) glow(g, X(0), 30 * u, 70 * u, '#ff9d3c', .16); vignette(g, W, H, .72, '#080403'); g.fillStyle = V(W * .42, 0, W, 0, 'rgba(8,4,3,0)', 'rgba(8,4,3,.62)'); g.fillRect(W * .42, 0, W * .58, H); grain(g, W, H, .1);
};
const desk = (g, W, H) => {
  const u = H / 100, by = H * .745, cx = W * .235, v = g.createLinearGradient(0, by, 0, H); v.addColorStop(0, '#8a4f28'); v.addColorStop(.12, '#5f331a'); v.addColorStop(1, '#25110a'); g.fillStyle = v; g.fillRect(0, by, W, H - by);
  g.strokeStyle = 'rgba(20,8,3,.35)'; for (let i = 0; i < 26; i++) { g.lineWidth = u * (.08 + i % 3 * .09); g.beginPath(); const y = by + u * (2 + i); g.moveTo(0, y); for (let x = 0; x <= W; x += W / 16) g.lineTo(x, y + Math.sin(x * .004 + i * 1.7) * u * .8); g.stroke(); }
  g.fillStyle = 'rgba(255,214,150,.4)'; g.fillRect(0, by, W, u * .35); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, by + u * 1.6, W, u * .5); glow(g, cx + u * 6, by + u * 6, u * 62, '#ff9d3c', .32);
  const gx = cx - u * 31, gy = by - u * 1; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(gx + u, gy + u * 1.4, u * 4.6, u * 1.1, 0, 0, 7); g.fill(); g.fillStyle = '#d98324'; g.fillRect(gx - u * 3.2, gy - u * 4, u * 6.4, u * 5); g.fillStyle = '#ffbf5e'; g.beginPath(); g.ellipse(gx, gy - u * 4, u * 3.2, u * .8, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.24)'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = u * .25; g.beginPath(); g.rect(gx - u * 3.7, gy - u * 8.4, u * 7.4, u * 9.6); g.fill(); g.stroke();
};
function don(g, u, T, level, S, phase) {                 // the man himself; origin is the middle of his face
  const E = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * u, y * u, a * u, b * u, r, 0, 7); g.fill(); }, P = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(q => q.length === 2 ? g.lineTo(q[0] * u, q[1] * u) : g.quadraticCurveTo(q[0] * u, q[1] * u, q[2] * u, q[3] * u)); g.closePath(); g.fill(); };
  const V = (x0, y0, x1, y1, ...c) => { const v = g.createLinearGradient(x0 * u, y0 * u, x1 * u, y1 * u); c.forEach((k, i) => v.addColorStop(i / (c.length - 1), k)); return v; };
  P(V(-30, 0, 30, 0, '#1b2233', '#33272a', '#5a3a28'), [-31, 42], [-31, 21, -19, 15], [-8, 9, 0, 9], [8, 9, 19, 15], [31, 21, 31, 42]);
  g.save(); g.clip(); g.strokeStyle = 'rgba(255,230,190,.13)'; g.lineWidth = u * .16; g.beginPath(); for (let x = -40; x < 40; x += 2.5) { g.moveTo(x * u, 8 * u); g.lineTo(x * 1.12 * u, 44 * u); } g.stroke(); g.restore();
  P('#fff3dc', [-8, 10], [8, 10], [2, 36], [-2, 36]); P('#d9c8a8', [-8, 10], [-3, 12], [-1, 36], [-2, 36]); P(V(-2, 0, 3, 0, '#e2473b', '#8f1a14'), [-2.2, 13], [2.2, 13], [3.2, 29], [0, 34], [-3.2, 29]); P('#8f1a14', [-2.4, 12.4], [2.4, 12.4], [1.6, 16], [-1.6, 16]);
  P(V(-14, 0, 0, 0, '#262b3c', '#1a1517'), [-10, 9.5], [-1.2, 36], [-15, 27], [-12.5, 23.5], [-16, 22]); P(V(0, 0, 16, 0, '#231b1b', '#5e4030'), [10, 9.5], [1.2, 36], [15, 27], [12.5, 23.5], [16, 22]);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; E(-16.5 + Math.cos(a) * 1.25, 24 + Math.sin(a) * 1.25, 1.2, 1.2, i % 2 ? '#d63429' : '#b3211a'); } E(-16.5, 24, 1, 1, '#ff6a58');
  // head: an old emperor penguin
  g.save(); g.rotate(Math.sin(T * .6) * .015 + level * .02); P(V(-13, 0, 13, 0, '#2a3a5a', '#22252f', '#5d4534'), [0, -17], [12.6, -17, 13, -2], [13.6, 12, 0, 13.4], [-13.6, 12, -13, -2], [-12.6, -17, 0, -17]);
  E(-5.2, 1, 6.4, 8.4, '#e9ddc6', .14); E(5.2, 1, 6.4, 8.4, '#fff0d4', -.14); E(0, 7, 8.4, 5.6, '#f8ead0'); E(-10.4, 5, 2.4, 3.8, '#d98a1f', .2); E(10.4, 5, 2.4, 3.8, '#f4a93a', -.2);
  const open = level * 3.4; P('#5c140f', [-3, 4.4], [0, 6 + open * 1.5, 3, 4.4]); P('#b85a12', [-2.6, 4.9 + open * .5], [0, 7.4 + open * 1.4, 2.6, 4.9 + open * .5], [0, 5.6 + open, -2.6, 4.9 + open * .5]); P(V(-3, 0, 3, 0, '#d97a18', '#ffb347'), [-3.4, 4.2], [0, -1.8, 3.4, 4.2], [1.2, 5.8, 0, 6.6], [-1.2, 5.8, -3.4, 4.2]);
  for (const s of [-1, 1]) P(s < 0 ? '#1d1a1c' : '#2c2524', [s * .4, 4.6], [s * 4, 3.4 + level * .3, s * 7.4, 6.4], [s * 9.4, 7.4, s * 10.4, 4.2], [s * 10.6, 9.4, s * 7, 9], [s * 3, 8.4, s * .4, 5.8]);       // moustache
  const blink = (T % 4.3) < .13 ? 1 : 0, narrow = phase === 'verdict' || phase === 'vote' ? .42 : phase === 'dawn' || phase === 'end' ? .18 : .3, lx = Math.sin(T * .47) * .55 + Math.sin(T * 1.3) * .2;
  for (const s of [-1, 1]) { E(s * 5, -2, 2.5, 2.3, '#fffaf0'); E(s * 5 + lx, -1.7, 1.25, 1.35, '#3b2413'); E(s * 5 + lx, -1.7, .7, .8, '#0d0907'); E(s * 5 + lx - .4, -2.2, .34, .34, '#fff'); g.save(); g.beginPath(); g.rect((s * 5 - 3) * u, -5.4 * u, 6 * u, (3.4 + 2.3 * 2 * Math.max(blink, narrow) - 1.4) * u); g.clip(); E(s * 5, -2, 2.8, 2.6, s < 0 ? '#c9b896' : '#e2cfaa'); g.restore();
    P('#cfc7bd', [s * 1.9, -4 + narrow * 1.6 - level * .8], [s * 5, -6.8 - level * 1.2, s * 8.6, -4.6 - level], [s * 5.4, -5.1 - level * .7, s * 1.9, -3.1 + narrow * 1.6 - level * .8]); }
  P('#d8c8a6', [-3.2, 1.6], [-7, 3.4, -8.8, .6], [-6.4, 2.4, -3.2, 1.6]); P('#ead9b5', [3.2, 1.6], [7, 3.4, 8.8, .6], [6.4, 2.4, 3.2, 1.6]);
  g.fillStyle = 'rgba(12,7,6,.5)'; g.beginPath(); g.ellipse(0, -6.6 * u, 13 * u, 3.6 * u, 0, 0, 7); g.fill();                    // hat
  P(V(-20, 0, 20, 0, '#1a2136', '#191314', '#4a3022'), [-21, -9], [-12, -13, 0, -12], [12, -13, 21, -9], [12, -4.6, 0, -4.8], [-12, -4.6, -21, -9]); P(V(-12, 0, 12, 0, '#243049', '#211a1b', '#573a29'), [-12, -10], [-12.4, -24, -6.6, -25.4], [-2, -26, 0, -22.6], [2, -26, 6.6, -25.4], [12.4, -24, 12, -10], [0, -6.8, -12, -10]); P(V(-12, 0, 12, 0, '#7e1712', '#c8342b', '#ef5a45'), [-12.1, -10], [-12.2, -14.4], [0, -11.2, 12.2, -14.4], [12.1, -10], [0, -6.8, -12.1, -10]); g.restore();
  g.save(); g.globalAlpha = .75; g.strokeStyle = '#ffbd72'; g.lineWidth = u * .5; g.lineCap = 'round'; g.beginPath(); g.moveTo(20.5 * u, 15.6 * u); g.quadraticCurveTo(30 * u, 20.6 * u, 30.6 * u, 36 * u); g.stroke(); g.globalAlpha = .5; g.strokeStyle = '#7fa8ff'; g.beginPath(); g.moveTo(-20.5 * u, 15.6 * u); g.quadraticCurveTo(-30 * u, 20.6 * u, -30.6 * u, 36 * u); g.stroke(); g.restore();
}

export function screen(root, api) {
  root.className = 'maf'; const {g, fit} = canvas(root, 1.5), day = layer(room(false)), dark = layer(room(true)), table = layer(desk), smoke = particles(70), shake = shaker(calm), fx = sfx(api);
  const head = h('h2'), todo = h('p', 'do'), line = h('p', 'line'), voices = h('div', 'voices'), dialer = dial('clock'), clock = dialer.el, cards = h('div', 'cards');
  root.append(h('div', 'right', head, todo, line, voices), clock, cards);
  let S = null, night = 1, level = 0, meter = null, src = null, pending = 0, last = null, voice = 0, spokenBy = false, bolt = 6, fresh = true, held = 0, said = [];
  try { voice = +(localStorage.getItem('don-voice') || 0) % 3; } catch {}
  const quiet = () => { pending++; try { src?.stop(); } catch {} src = null; speechSynthesis?.cancel(); spokenBy = false; };
  async function talk(l) {
    if (!l) return; quiet(); const mine = pending, a = api.audio(); if (!a) return;
    try {
      const r = await fetch(`/voice/${l.id}?v=${voice}`); if (!r.ok) throw 0;
      const buf = await a.decodeAudioData(await r.arrayBuffer()); if (mine !== pending || !api.audio()) return;
      const s = a.createBufferSource(), low = a.createBiquadFilter(), vol = a.createGain(), echo = a.createDelay(), wet = a.createGain(); meter = a.createAnalyser(); meter.fftSize = 256;
      s.buffer = buf; s.playbackRate.value = .87;                        // slower and deeper
      low.type = 'lowshelf'; low.frequency.value = 220; low.gain.value = 7; vol.gain.value = 1.1; echo.delayTime.value = .085; wet.gain.value = .16;
      s.connect(low).connect(vol).connect(a.destination); low.connect(echo).connect(wet).connect(a.destination); low.connect(meter); s.start(); src = s;
    } catch {                                                            // no Mac voice: use the browser's own
      if (mine !== pending || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(l.text); u.rate = .85; u.pitch = .4; u.onend = () => { spokenBy = false; }; spokenBy = true; speechSynthesis.speak(u);
    }
  }
  function speech(text, all, name) {                    // words appear at the pace he says them, so nobody reads the ending first
    said.forEach(clearTimeout); said = []; let n = 1; const slow = 1000 / 14.5; held = 0;
    line.replaceChildren(...`“${text}”`.split(/(?<= )/).map(w => { const e = h('span', '', w), at = n * slow; n += w.length; if (all || calm) e.className = 'in'; else said.push(setTimeout(() => e.classList.add('in'), at)); return e; }));
    if (name && !all) held = performance.now() + (calm ? 0 : Math.max(900, (text.indexOf(name) + name.length) * slow));
  }
  function buttons() {
    const on = !!api.audio(), b = (t, c, f) => { const e = h('button', c, t); e.onclick = f; return e; };
    voices.replaceChildren(...(on ? (S?.phase === 'deal' ? [b('Try another voice', 'alt', () => { voice = (voice + 1) % 3; try { localStorage.setItem('don-voice', voice); } catch {} talk(S.line); })] : []) : [b("Turn on the Godfather's voice", '', () => { api.unmute(); buttons(); talk(S.line); })]));
  }
  const data = new Uint8Array(128);
  const stop = loop((T, dt) => {
    const [W, H] = fit(); if (!S) return; const u = H / 100, isNight = S.phase === 'night' || S.phase === 'deal'; night += ((isNight ? 1 : 0) - night) * Math.min(1, dt * 1.5);
    let want = 0; if (src && meter) { meter.getByteTimeDomainData(data); for (const v of data) want = Math.max(want, Math.abs(v - 128) / 70); } else if (spokenBy) want = .4 + .4 * Math.sin(T * 17);
    level += (Math.min(1, want) - level) * Math.min(1, dt * 22);
    if (!!api.audio() !== buttons.on) { buttons.on = !!api.audio(); buttons(); if (!buttons.on) quiet(); }
    const cx = W * .235, by = H * .745; g.save(); shake.apply(g, dt); if (night < .99) day(g, W, H); if (night > .01) { g.globalAlpha = night; dark(g, W, H); g.globalAlpha = 1; }
    if (night > .3) {                                    // rain on the window, and now and then lightning
      g.save(); g.beginPath(); g.rect(cx - u * 35, u * 17, u * 70, u * 36); g.clip(); g.globalAlpha = (night - .3) * .5; g.strokeStyle = '#bcd3ff'; g.lineWidth = u * .16; g.beginPath(); for (let i = 0; i < 46; i++) { const x = cx + ((i * 37.7) % 70 - 35) * u, y = (((calm ? 0 : T * (62 + i % 5 * 9)) + i * 23) % 46 + 8) * u; g.moveTo(x, y); g.lineTo(x - u * .5, y + u * 2.6); } g.stroke(); g.globalAlpha = 1; if ((bolt -= dt) < 0) bolt = calm ? 1e9 : 9 + Math.random() * 14; if (bolt < .3 && bolt > .22 || bolt < .14) { g.fillStyle = 'rgba(200,220,255,.28)'; g.fillRect(0, 0, W, H); } g.restore();
    }
    const bob = Math.sin(T * 1.1) * .35 + level * .5; g.save(); g.translate(cx, by - u * (35 + bob - (S.phase === 'vote' || S.phase === 'verdict' ? 1.5 : 0))); glow(g, u * 16, -u * 4, u * 44, '#ff9a3c', .3); don(g, u, T, level, S, S.phase); g.restore();
    table(g, W, H);
    const hx = cx + u * 25, hy = by - u * (6 + (level > .1 ? level * 3.5 : 0)), ember = .5 + .5 * Math.sin(T * 2.1);                    // flipper and cigar
    g.save(); g.translate(hx, hy); g.rotate(-.1 - level * .1); g.fillStyle = '#5e4030'; g.beginPath(); g.moveTo(u * 7, -u * 8); g.quadraticCurveTo(-u * 1, -u * 6, -u * 3, -u * 2); g.lineTo(-u * 2, u * 8); g.lineTo(u * 9, u * 9); g.fill(); g.fillStyle = '#fff3dc'; g.fillRect(-u * 4.2, -u * 3, u * 2, u * 6); g.fillStyle = '#2b2627'; g.beginPath(); g.ellipse(-u * 7, u * .2, u * 5, u * 2.7, -.15, 0, 7); g.fill(); g.rotate(-.42); g.fillStyle = '#7a4520'; g.fillRect(-u * 15.5, -u * 5, u * 10, u * 2); g.fillStyle = '#e0b04c'; g.fillRect(-u * 9, -u * 5, u * 1.2, u * 2); g.fillStyle = '#b9b0a6'; g.fillRect(-u * 17, -u * 5, u * 1.6, u * 2); g.fillStyle = mix('#c43a12', '#ffb347', ember); g.fillRect(-u * 17.4, -u * 4.9, u * .8, u * 1.8); glow(g, -u * 17, -u * 4, u * (4 + ember * 3), '#ff7a2e', .8); g.restore();
    if (!calm && Math.random() < dt * 7) smoke.emit({x: hx - u * 17.6, y: hy + u * 1.4, n: 1, color: '#cfc4b4', shape: 'smoke', angle: -1.5, spread: .5, speed: u * 7, gravity: -u * 1.2, drag: .25, life: 5.5, size: u * 1.5, grow: 4}); g.save(); g.globalAlpha = .5; smoke.draw(g, dt); g.restore(); g.restore();
  });
  return {
    update(s) {
      S = s; const name = id => s.ps.find(p => p.id === id)?.n;
      head.textContent = s.phase === 'night' ? `Night ${s.day}` : TITLES[s.phase]; dialer.set(s.clock);
      todo.textContent = s.phase === 'deal' ? `In this game: ${s.mix}. ` + (s.wait ? `Hold the card on your phone. Waiting for ${s.wait}.` : 'Everybody knows who they are.')
        : s.phase === 'night' ? (s.wait ? `Everyone picks a name on their phone. ${s.wait} still choosing.` : 'Everybody has chosen.')
        : s.phase === 'talk' ? `Talk out loud! Tap “Ready to vote” when you've heard enough (${s.ready} of ${s.quorum}).` : s.phase === 'vote' ? (s.wait ? `Vote on your phone. Waiting for ${s.wait}.` : 'All votes are in.') : '';
      if (s.line && s.line.id !== last) speech(s.line.text, fresh, s.out && name(s.out));
      const wait = performance.now() < held; if (wait && !cards._again) { cards._again = 1; setTimeout(() => { cards._again = 0; if (S) this.update(S); if (S?.out) { fx.stamp(); fx.gong(); shake.hit(12); flash(root, '#c8342b', .45, 700); } }, held - performance.now() + 20); }
      const shown = !wait && s.out && s.roles[s.out]; todo.classList.toggle('role', !!shown && s.phase !== 'end'); if (shown && s.phase !== 'end') todo.textContent = `${name(s.out)} was ${{Mafia: 'Mafia', Detective: 'the Detective', Doctor: 'the Doctor'}[shown] || 'a ' + shown}`;
      const out = wait ? null : s.out, living = wait && s.out ? [...s.living, s.out] : s.living;
      if (changed(cards, [living, out, wait || s.votes, s.roles, s.ps.map(p => [p.n, p.on])])) cards.replaceChildren(...s.ps.map((p, i) => {
        const dead = !living.includes(p.id), got = s.votes ? Object.entries(s.votes).filter(([, t]) => t === p.id).map(([v]) => s.ps.find(q => q.id === +v)).filter(Boolean) : [], role = !(wait && p.id === s.out) && s.roles[p.id];
        const e = h('div', 'card' + (dead ? ' dead' : '') + (out === p.id ? ' hit' : ''), h('div', 'pic', badge(p.c, 130, {hat: role ? HATS[role.toLowerCase()] ?? 'fedora' : 'fedora', mood: dead ? 'out' : out ? 'scared' : ['ok', 'sly', 'ok', 'angry', 'sly'][i % 5], clear: true, yaw: 1.571 + [.3, -.3, .15, -.2, .25][i % 5]})), h('b', '', p.n), h('small', '', role || (p.on ? '' : 'phone away')), got.length > 0 && h('div', 'votes', ...got.map((v, k) => { const m = h('i', '', badge(v.c, 48)); m.style.animationDelay = k * .28 + 's'; return m; })));
        e.style.setProperty('--tilt', [-1.6, 1.1, -.7, 1.7, -1.2, .8, -1.5, 1.3][i % 8] + 'deg'); return e;
      }));
      if (s.line && s.line.id !== last) { last = s.line.id; buttons(); talk(s.line); } fresh = false;
    },
    event(e) {
      if (e.k === 'phase' && !calm) head.animate([{transform: 'translateX(4vw) scale(1.25)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 520, easing: 'cubic-bezier(.2,1.4,.4,1)'});
      if (e.k === 'picked') api.tone(240, 200, .08, 'sine', .1); if (e.k !== 'phase') return;
      if (e.phase === 'night') { banner(root, `Night ${S.day}`, {color: '#cfe0ff', ink: '#0a1024', ms: 2300, tilt: 0}); flash(root, '#050914', .95, 1500); fx.gong(); }
      if (e.phase === 'dawn') { flash(root, '#ffcf8a', .8, 1600); api.tone(196, 262, .6, 'triangle', .08); api.tone(262, 392, .8, 'triangle', .06, .5); }
      if (e.phase === 'vote') { shake.hit(9); fx.thud(); api.tone(110, 82, .7, 'triangle', .15); } if (e.phase === 'verdict') fx.heart();
    },
    stop() { stop(); quiet(); said.forEach(clearTimeout); S = null; }};
}

const ASK = {mafia: ['Who do you want gone?', 'If the doctor guesses right, they live.'], detective: ['Who do you want to investigate?', "You'll find out right away. Only one a night."], doctor: ['Who do you want to protect?', "It can be you, but not the same person twice in a row."], jester: ['Who should people gossip about?', 'The Godfather might mention them. Tomorrow, act guilty and get voted out!'], villager: ['Who do you suspect?', "Just a hunch. The Godfather might gossip about it."]};
export function phone(root, api) {
  const box = h('div', 'mp'); root.append(box); press(box); let S = null, peeked = false;
  const btn = (t, c, f) => { const b = h('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  function secret(cls, closed) {                      // your role shows only while you hold it down
    const b = h('button', cls); b.type = 'button';
    const shut = () => { b.classList.remove('open'); b.replaceChildren(...closed()); };
    b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('open'); b.replaceChildren(...(cls.includes('big') ? [badge(S.color, 170, {hat: HATS[S.role], mood: MOODS[S.role], clear: true})] : []), h('b', '', S.roleName), h('small', '', (cls.includes('big') ? '' : ' · ') + S.job + (S.mates?.length ? ` Your partner is ${S.mates.map(m => m.n).join(' and ')}.` : ''))); if (!peeked) { peeked = true; setTimeout(() => { const m = box.querySelector('.main'); if (m) m.disabled = false; }, 600); } };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = shut; shut(); return b;
  }
  const me = () => h('i', 'grave me', badge(S.color, 190, {hat: 'fedora'}));       // the same for every role
  const peek = () => secret('peek', () => ['Hold here to see your role']);
  const list = (items, pick, locked) => h('div', 'list', ...items.map(t => { const i = h('i'); if (t.c) i.append(badge(t.c, 46, {hat: 'fedora'})); else i.style.visibility = 'hidden'; const b = btn('', 'who' + (pick === t.id ? ' on' : ''), () => { api.send({t: 'choose', id: t.id}); navigator.vibrate?.(20); }); b.append(i, h('span', '', t.n + (t.me ? ' (you)' : '')), h('em', '', pick === t.id ? 'chosen' : t.note || '')); b.disabled = !!locked; return b; }));
  return {update(s) {
    S = s; const {phase, dead} = s; if (!changed(box, [phase, s.day, dead, s.ready, s.pick, s.nready, s.quorum, s.targets, s.known, s.mates, s.all])) return;
    if (dead) { box.replaceChildren(h('i', 'grave', badge(s.color, 150, {mood: 'out', hat: HATS[s.role]})), h('h2', '', "You're dead"), h('p', '', 'Not a word! Enjoy knowing everything.'), h('div', 'list', ...s.all.map(p => h('p', 'fact', badge(p.c, 34, {mood: p.alive ? 'ok' : 'out', hat: HATS[p.role.toLowerCase()]}), `${p.n}: ${p.role}${p.alive ? '' : ' (dead)'}`)))); return; }
    if (phase === 'deal') {
      const ok = btn(s.ready ? 'Waiting for the others…' : 'Got it', 'main', () => api.send({t: 'ready'})); ok.disabled = s.ready || !peeked;
      box.replaceChildren(h('h2', '', 'Your secret role'), h('p', '', "Tilt your phone away from the others first."), secret('peek big', () => [h('span', 'seal', 'Press and hold to see who you are')]), ok); return;
    }
    if (phase === 'night') {
      let [q, sub] = ASK[s.role]; if (s.gentle && s.role === 'mafia') { q = 'Who gets a warning?'; sub = 'Nobody dies tonight. Your pick wakes up to a dead fish.'; }
      const found = s.role === 'detective' && s.known.find(k => k.id === s.pick), mate = (s.mates || []).filter(m => m.pick != null).map(m => h('p', 'fact', `${m.n} chose ${s.targets.find(t => t.id === m.pick)?.n}`));
      box.replaceChildren(h('h2', '', q), h('p', '', s.pick != null && !found ? 'Chosen. Tap someone else to change it.' : sub), ...(found ? [h('p', 'fact ' + (found.bad ? 'bad' : 'good'), `${found.n} is ${found.bad ? 'MAFIA!' : 'not Mafia.'}`)] : mate), ...(found ? [] : [list(s.targets, s.pick)]), peek()); return;
    }
    if (phase === 'vote') { box.replaceChildren(h('h2', '', 'Who leaves the family?'), h('p', '', s.pick != null ? 'Voted. Tap someone else to change it.' : 'Most votes goes. A tie saves everyone.'), list([...s.targets, {id: 0, n: 'Nobody'}], s.pick), peek()); return; }
    const facts = (s.known || []).map(k => h('p', 'fact ' + (k.bad ? 'bad' : 'good'), `You know: ${k.n} is ${k.bad ? 'Mafia' : 'not Mafia'}`));
    if (phase === 'talk') { const v = btn(s.ready ? `Waiting for others (${s.nready} of ${s.quorum})` : 'Ready to vote', 'main', () => api.send({t: 'ready'})); v.disabled = s.ready; box.replaceChildren(h('h2', '', "Talk! Who's lying?"), h('p', '', 'Put the phone down and look at each other. The vote opens when enough people are ready.'), me(), v, peek()); return; }
    box.replaceChildren(h('h2', '', 'Listen to the Godfather'), h('p', '', 'Look at the big screen.'), me(), ...(phase === 'end' ? [] : [peek()]));
  }, stop() {}};
}
