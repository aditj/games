import {h, css, canvas, loop, changed, strip} from '/lib.js';
import {narrator, portrait} from '/noir.js';
css('foulplay', `
.foulplay { background:#0c1022; color:#f7ecd2; text-align:left }
.foulplay > canvas { position:absolute; inset:0; width:100%; height:100% }
.foulplay header { position:absolute; left:3vw; right:16vw; top:2.6vh; text-shadow:0 .3vh 1vh #000a } .foulplay header h2 { font-size:3.1vw; line-height:1.05; font-weight:900 } .foulplay header p { font-size:1.65vw; line-height:1.25; font-weight:600; color:#ffd98a; margin-top:.5vh }
.foulplay .clock { position:absolute; right:3vw; top:2vh; font-size:5.6vw; line-height:1; font-weight:900; font-variant-numeric:tabular-nums; text-shadow:0 .4vh 1vh #000a } .foulplay .clock.hot { color:#ff6a4d; animation:fpbeat 1s infinite }
@keyframes fpbeat { 0%,60% { transform:scale(1) } 15% { transform:scale(1.13) } }
.foulplay .house { position:absolute; left:5vw; width:36vw; top:27vh; height:31vh; display:flex; flex-direction:column; gap:.6vh; padding:.6vh .4vw 0 } .foulplay .floor { flex:1; display:flex; gap:.5vw; min-height:0 }
.foulplay .room { flex:1; min-width:0; position:relative; border-radius:.3vw; overflow:hidden; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; background:radial-gradient(circle at 50% 12%,#fff3b8 0,#ffc861 22%,#c9762a 62%,#6d3a1c 100%); box-shadow:inset 0 0 1.6vw #4a1f0a, 0 0 2vw #ffb84a66; transition:filter .8s, opacity .8s }
.foulplay .room::before { content:''; position:absolute; top:0; left:50%; width:.18vw; height:1.8vh; background:#3a1c0d } .foulplay .room::after { content:''; position:absolute; top:1.6vh; left:50%; width:1vw; height:1vw; margin-left:-.5vw; border-radius:50%; background:#fffbe0; box-shadow:0 0 1.6vw .5vw #fff1a8 }
.foulplay .room span { font-size:3.4vw; line-height:1; filter:drop-shadow(0 .4vh .3vh #0007); z-index:1 } .foulplay .room b { z-index:1; width:100%; text-align:center; background:#1b0f0ae0; color:#ffe9b8; font-size:1.55vw; line-height:1.15; padding:.45vh .2vw; margin-top:.5vh }
.foulplay .room.no { background:#15121a; box-shadow:none } .foulplay .room.no > :not(i) { filter:grayscale(1) brightness(.5) } .foulplay .room.no::after { background:#2a2630; box-shadow:none } .foulplay .room.yes { animation:fpred 1s infinite alternate } @keyframes fpred { to { box-shadow:inset 0 0 3vw #e01212, 0 0 4vw #ff2a1a; filter:hue-rotate(-28deg) saturate(2) } }
.foulplay .sus { position:absolute; left:45vw; right:3vw; top:16vh; height:27vh; display:flex; gap:1vw; justify-content:center }
.foulplay .pic { flex:0 1 11.4vw; min-width:0; background:#fbf5e6; color:#1d1a22; padding:.5vw .5vw .3vw; box-shadow:0 1vh 2vh #000a; position:relative; display:flex; flex-direction:column; align-items:center; transition:filter .7s, transform .7s; border-radius:.2vw } .foulplay .pic:nth-child(odd) { transform:rotate(-1.6deg) } .foulplay .pic:nth-child(even) { transform:rotate(1.4deg) }
.foulplay .pic::before { content:''; position:absolute; top:-.7vw; width:1.3vw; height:1.3vw; border-radius:50%; background:radial-gradient(circle at 35% 30%,#ff9c8c,#d7352b 45%,#7d1410); box-shadow:.2vw .5vh .4vh #0007; z-index:2 }
.foulplay .pic canvas { width:100%; flex:1; min-height:0; object-fit:cover; object-position:50% 20% } .foulplay .pic b { font-size:1.45vw; line-height:1.05; text-align:center; margin-top:.5vh } .foulplay .pic small { font-size:1.4vw; line-height:1.1; color:#7a2a22; font-weight:700; text-align:center }
.foulplay .things { position:absolute; left:45vw; right:3vw; top:46vh; height:12.5vh; display:flex; gap:1vw; justify-content:center }
.foulplay .thing { flex:0 1 11.4vw; min-width:0; background:linear-gradient(#d9ba80,#b98f51); color:#24160a; border-radius:.5vw .5vw .2vw .2vw; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; position:relative; box-shadow:0 .8vh 1.6vh #0009; transition:filter .7s }   .foulplay .thing span { font-size:2.2vw; line-height:1.05 } .foulplay .thing b { font-size:1.45vw; line-height:1.05 } .foulplay .thing small { font-size:1.4vw; line-height:1.15; font-weight:700; color:#6a2314 }
.foulplay .pic.no { background:#5b5650 } .foulplay .thing.no { background:#4c443a } .foulplay .pic.no > :not(i),.foulplay .thing.no > :not(i) { filter:grayscale(1) brightness(.5) } .foulplay .pic i,.foulplay .thing i,.foulplay .room i { position:absolute; inset:0; display:none; z-index:3 } .foulplay .no i { display:block; background:linear-gradient(to top right,#0000 48%,#ff3b2b 48.4%,#ff3b2b 51.6%,#0000 52%),linear-gradient(to bottom right,#0000 48%,#ff3b2b 48.4%,#ff3b2b 51.6%,#0000 52%); animation:fpx .3s } @keyframes fpx { from { transform:scale(2.4); opacity:0 } }
.foulplay .yes.pic,.foulplay .yes.thing { outline:.45vw solid #ff3b2b; z-index:2 }
.foulplay .board { position:absolute; left:3vw; right:3vw; top:61.5vh; height:21.5vh; background:#7e5530; background-image:radial-gradient(#0002 12%,#0000 13%),radial-gradient(#fff1 10%,#0000 11%); background-size:.9vw .9vw,1.3vw 1.3vw; border:.5vw solid #3d2413; border-radius:.5vw; box-shadow:inset 0 0 2vw #000a,0 1vh 2vh #0008; display:grid; grid-template-columns:repeat(5,1fr); grid-auto-rows:1fr; gap:.7vh .7vw; padding:1vh .8vw }
.foulplay .board.few .slip { font-size:1.95vw; padding:1vh 1vw } .foulplay .board.many { grid-template-columns:repeat(6,1fr) } .foulplay .board > p { grid-column:1/-1; grid-row:1/3; align-self:center; text-align:center; font-size:2.1vw; line-height:1.3; color:#ffe9c4; text-shadow:0 .2vh .4vh #000a }
.foulplay .slip { background:#fff7cf; color:#201a12; font-size:1.4vw; line-height:1.08; font-weight:600; padding:0 .6vw; border-left:.6vw solid; overflow:hidden; box-shadow:0 .5vh .8vh #0006; animation:fpin .45s cubic-bezier(.2,1.6,.4,1); align-content:center } .foulplay .slip b { font-weight:900 } @keyframes fpin { from { transform:translateY(-6vh) scale(1.5) rotate(6deg); opacity:0 } }
.foulplay .deduce { position:absolute; left:3vw; right:3vw; top:61.5vh; height:21.5vh; display:flex; gap:2vw; align-items:stretch } .foulplay .deduce .slip { flex:1; font-size:2.9vw; padding:1vh 2vw; border-left-width:1.2vw } .foulplay .deduce .slip small { display:block; font-size:1.6vw; color:#7a2a22; font-weight:800; margin-bottom:.6vh } .foulplay .deduce .ways { flex:0 0 19vw; background:#0b0e1ce8; border-radius:.5vw; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; font-size:1.5vw; line-height:1.15 } .foulplay .deduce .ways b { font-size:5vw; line-height:1; color:#ffcf4a; font-variant-numeric:tabular-nums }
.foulplay svg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:4 } .foulplay svg path { fill:none; stroke:#ff3b2b; stroke-width:.28vw; stroke-linecap:round; stroke-dasharray:1; stroke-dashoffset:1; animation:fpstr .55s ease-out forwards; filter:drop-shadow(0 .4vh .2vh #0008) } @keyframes fpstr { to { stroke-dashoffset:0 } }
.foulplay .truth { position:absolute; inset:0; z-index:5; background:radial-gradient(ellipse at 27% 42%,#6d1613f2 0,#120608fa 40%,#050308 62%); display:flex; align-items:center; gap:4vw; padding:0 6vw 12vh 9vw; opacity:0; animation:fpfade .7s 1.5s forwards } .foulplay .truth.now { animation:none; opacity:1 } @keyframes fpfade { to { opacity:1 } }
.foulplay .truth .mug { flex:0 0 30vw; background:#fbf5e6; padding:1vw 1vw .8vw; box-shadow:0 3vh 8vh #000; transform:rotate(-3deg); text-align:center; color:#1d1a22; font-size:2.6vw; font-weight:900; position:relative } .foulplay .truth .mug canvas { width:100%; display:block; margin-bottom:.8vh } .foulplay .truth .mug em { position:absolute; right:-3.5vw; bottom:12vh; transform:rotate(-14deg); border:.5vw solid #e02a1f; color:#e02a1f; font-style:normal; font-size:4.4vw; line-height:1; padding:.6vh 1vw; border-radius:.6vw; background:#fbf5e6e0; animation:fpstamp .35s 3.6s both } @keyframes fpstamp { from { transform:rotate(-14deg) scale(4); opacity:0 } }
.foulplay .truth .said { flex:1; display:flex; flex-direction:column; gap:1.6vh } .foulplay .truth .said p { font-size:4.2vw; line-height:1.05; font-weight:900; animation:fpslide .5s both; text-wrap:balance } .foulplay .truth .said p:nth-child(1) { animation-delay:1.9s; color:#ffcf4a } .foulplay .truth .said p:nth-child(2) { animation-delay:2.5s } .foulplay .truth .said p:nth-child(3) { animation-delay:3.1s } .foulplay .truth .said p:nth-child(4) { animation-delay:4.4s; font-size:2.2vw; line-height:1.3; font-weight:600; font-style:italic; color:#e8cfa4 } .foulplay .truth.now p { animation:none !important } @keyframes fpslide { from { transform:translateX(5vw); opacity:0 } }
.foulplay .marks { flex:1; display:flex; flex-direction:column; gap:.9vh } .foulplay .marks h3 { font-size:2.5vw; line-height:1.15; color:#ffcf4a; margin-bottom:1vh } .foulplay .marks div { display:flex; align-items:center; gap:1vw; font-size:2vw; background:#ffffff14; border-radius:.6vw; padding:.9vh 1vw } .foulplay .marks i { width:1.6vw; height:1.6vw; border-radius:50%; border:.18vw solid #fff; flex:none } .foulplay .marks b { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap } .foulplay .marks span { font-size:1.6vw; white-space:nowrap } .foulplay .marks .bad { opacity:.4 } .foulplay .marks em { font-style:normal; color:#ffcf4a; min-width:4.4vw; text-align:right }
.foulplay .rules { position:absolute; left:45vw; right:3vw; top:16vh; height:66vh; z-index:3; display:flex; flex-direction:column; justify-content:center; gap:2.6vh } .foulplay .rules li { list-style:none; display:flex; gap:1.4vw; align-items:center; font-size:2.35vw; line-height:1.2; background:#fff7cf; color:#201a12; padding:1.8vh 1.4vw; box-shadow:0 1vh 2vh #0008; animation:fpslide .5s both } .foulplay .rules li:nth-child(2) { animation-delay:.7s } .foulplay .rules li:nth-child(3) { animation-delay:1.4s } .foulplay .rules li span { font-size:3.8vw; line-height:1 } .foulplay .rules p { font-size:1.9vw; line-height:1.3; font-style:italic; font-weight:600; color:#ffe9b8; text-shadow:0 .2vh .6vh #000 }
.foulplay.intro .sus,.foulplay.intro .things,.foulplay.intro .board { visibility:hidden }
.foulphone { text-align:left; height:100%; background:#141830; color:#f7ecd2; overflow:auto; display:flex; flex-direction:column; gap:10px; padding:12px 14px 0 }
.foulphone h2 { font-size:25px; line-height:1.12; text-wrap:balance } .foulphone h3 { font-size:17px; color:#ffcf4a; margin-top:4px } .foulphone p { font-size:18px; line-height:1.35 } .foulphone .top { display:flex; justify-content:space-between; align-items:baseline; gap:10px } .foulphone .top b { font-size:30px; line-height:1; font-variant-numeric:tabular-nums } .foulphone .top b.hot { color:#ff6a4d }
.foulphone .clue { background:#fff7cf; color:#201a12; border-left:8px solid var(--me); padding:11px 12px; font-size:20px; line-height:1.25; display:flex; gap:10px; align-items:center } .foulphone .clue span { flex:1 } .foulphone .clue small { display:block; font-size:14px; color:#7a2a22 } .foulphone .clue button { flex:none; font-size:16px; padding:12px 12px; min-height:48px; background:#d7352b; color:#fff } .foulphone .clue em { font-style:normal; font-size:14px; color:#5c4a2a; flex:none; max-width:74px; text-align:center }
.foulphone .opts { display:grid; grid-template-columns:1fr 1fr; gap:7px } .foulphone .opt { display:flex; background:#262c4d; border-radius:12px; overflow:hidden; border:3px solid transparent; min-height:56px; min-width:0 } .foulphone .opt > button { border-radius:0; background:none; color:inherit; padding:5px 6px; font-size:16px; line-height:1.1 } .foulphone .opt .main { flex:1; min-width:0; text-align:left; display:flex; align-items:center; gap:5px } .foulphone .opt .main canvas { width:34px; height:36px; border-radius:6px; flex:none } .foulphone .opt .main span { font-size:25px; flex:none } .foulphone .opt .main div { min-width:0; overflow-wrap:anywhere } .foulphone .opt small { display:block; font-size:13px; font-weight:600; opacity:.85; margin-top:2px } .foulphone .opt .x { width:38px; flex:none; font-size:19px; background:#0003; color:#aab }
.foulphone .opt.on { background:#ffcf4a; color:#201a12; border-color:#fff } .foulphone .opt.on .x { color:#5a4a1a } .foulphone .opt.cut .main { opacity:.32; text-decoration:line-through } .foulphone .opt.cut .x { background:#d7352b; color:#fff }
.foulphone .foot { position:sticky; bottom:0; margin:auto -14px 0; padding:10px 14px 14px; background:linear-gradient(#14183000,#141830 22%) } .foulphone .foot button { width:100%; font-size:21px } .foulphone .foot button:disabled { background:#3a4169; color:#c4c9e6 } .foulphone .foot .alt { background:#262c4d; color:#f7ecd2 }
.foulphone .big { font-size:64px; line-height:1; color:#ffcf4a; font-weight:900 } .foulphone .row { background:#262c4d; border-radius:12px; padding:12px 14px; font-size:19px; display:flex; gap:10px } .foulphone .row span { flex:none }
`);
const cap = t => t[0].toUpperCase() + t.slice(1), join = a => a.join(', ');
const bits = s => s.has.length ? join(s.has) : 'no extras';

export function screen(root, api) {
  root.className = 'foulplay'; const {c: cv, g, fit} = canvas(root), voice = narrator(api);
  const title = h('h2'), sub = h('p'), clock = h('div', 'clock'), house = h('div', 'house'), sus = h('div', 'sus'), things = h('div', 'things'), board = h('div', 'board'), deduce = h('div', 'deduce'), bar = h('div'), rules = h('div', 'rules'), over = h('div');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  root.append(h('header', '', title, sub), clock, house, sus, things, board, deduce, svg, rules, over, bar);
  let S = null, flash = 0, next = 3, bolt = null, last = 0, art = null, artKey = '', els = {who: [], how: [], where: []}, joined = true;
  const drops = Array.from({length: 150}, () => ({x: Math.random(), y: Math.random(), v: .7 + Math.random() * .6}));
  const thunder = (v = .3) => { flash = 1; api.hiss(1.6, v, 260); api.tone(70, 32, 1.2, 'sine', v * .7); };
  function backdrop(W, H) {                        // everything that doesn't move, drawn once
    const k = Math.min(devicePixelRatio || 1, 2), c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d'); g.scale(k, k); const vw = W / 100, vh = H / 100;
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#0a0d20'); sky.addColorStop(.45, '#26305c'); sky.addColorStop(.62, '#4a4a78'); sky.addColorStop(.63, '#0d1220'); sky.addColorStop(1, '#070912'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const mx = 45 * vw, my = 13 * vh, m = g.createRadialGradient(mx, my, 1, mx, my, 20 * vw); m.addColorStop(0, '#fff6d8cc'); m.addColorStop(.12, '#e9dcb055'); m.addColorStop(1, '#e9dcb000'); g.fillStyle = m; g.fillRect(0, 0, W, H); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(mx, my, 2.3 * vw, 0, 7); g.fill();
    for (const [y, a, col, s] of [[53, 5, '#1c2347', 1], [57, 4, '#141a36', 2.3]]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= 100; x++) g.lineTo(x * vw, (y + Math.sin(x * .09 * s + s) * a + Math.sin(x * .23) * 1.2) * vh); g.lineTo(W, H); g.fill(); }
    g.strokeStyle = '#080a16'; const tree = (x, y, l, a, w) => { if (l < 1.2) return; const X = x + Math.cos(a) * l * vh, Y = y + Math.sin(a) * l * vh; g.lineWidth = w * vh; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); tree(X, Y, l * .7, a - .45, w * .66); tree(X, Y, l * .66, a + .38, w * .66); }; g.lineCap = 'round'; tree(2 * vw, 60 * vh, 13, -1.45, 1.6); tree(43.4 * vw, 60 * vh, 8.5, -1.75, 1);
    const L = 5 * vw, R = 41 * vw, top = 27 * vh; g.fillStyle = '#1a1220';                                        // the house: chimneys, roof, tower
    g.fillRect(10 * vw, 13.5 * vh, 2.6 * vw, 12 * vh); g.fillRect(34 * vw, 14.5 * vh, 2.6 * vw, 11 * vh); g.fillStyle = '#3a2735'; g.fillRect(9.7 * vw, 12.6 * vh, 3.2 * vw, 1.4 * vh); g.fillRect(33.7 * vw, 13.6 * vh, 3.2 * vw, 1.4 * vh);
    const roof = g.createLinearGradient(0, 15 * vh, 0, top); roof.addColorStop(0, '#5a3b52'); roof.addColorStop(1, '#2b1a2c'); g.fillStyle = roof; g.beginPath(); g.moveTo(L - 1.6 * vw, top); g.lineTo(L + 6 * vw, 17 * vh); g.lineTo(R - 6 * vw, 17 * vh); g.lineTo(R + 1.6 * vw, top); g.fill();
    g.save(); g.clip(); g.strokeStyle = '#0003'; g.lineWidth = .25 * vh; for (let y = 0; y < 8; y++) for (let x = 0; x < 42; x++) { g.beginPath(); g.arc((3.4 + x + (y % 2) * .5) * vw, (17 + y * 1.35) * vh, .5 * vw, 0, Math.PI); g.stroke(); } g.restore();
    g.fillStyle = '#4a3046'; g.beginPath(); g.moveTo(20 * vw, 19 * vh); g.lineTo(23 * vw, 13.6 * vh); g.lineTo(26 * vw, 19 * vh); g.fill(); g.fillStyle = '#2b1a2c'; g.fillRect(20.6 * vw, 19 * vh, 4.8 * vw, 8 * vh); g.fillStyle = '#ffc861'; g.shadowColor = '#ffb84a'; g.shadowBlur = 2 * vw; g.beginPath(); g.arc(23 * vw, 22.6 * vh, 1.2 * vw, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#2b1a2c'; g.lineWidth = .25 * vw; g.beginPath(); g.moveTo(23 * vw, 20 * vh); g.lineTo(23 * vw, 25 * vh); g.moveTo(21.8 * vw, 22.6 * vh); g.lineTo(24.2 * vw, 22.6 * vh); g.stroke();
    g.fillStyle = '#2a1a26'; g.fillRect(L - .5 * vw, top, R - L + vw, 32 * vh); g.fillStyle = '#160e18'; g.fillRect(L - 1.2 * vw, 58.6 * vh, R - L + 2.4 * vw, 1.4 * vh);
    return c;
  }
  const stop = loop((T, dt) => {
    const [W, H] = fit(); if (!W) return; const key = W + 'x' + H + devicePixelRatio; if (key !== artKey) { artKey = key; art = backdrop(W, H); }
    g.drawImage(art, 0, 0, W, H);
    for (let i = 0; i < 5; i++) { const x = ((T * (6 + i) + i * 260) % (W * 1.4)) - W * .2, y = H * (.05 + i * .035); g.fillStyle = `rgba(16,20,44,${.4 - i * .04})`; for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(x + j * W * .05, y + Math.sin(j * 2) * 9, W * .06, H * .035, 0, 0, 7); g.fill(); } }   // clouds
    if (!api.calm && (next -= dt) < 0) { next = 7 + Math.random() * 12; thunder(.12); const p = [[Math.random() * W, 0]]; while (p.at(-1)[1] < H * .5) p.push([p.at(-1)[0] + (Math.random() - .5) * W * .05, p.at(-1)[1] + H * .06]); bolt = p; }
    if (flash > .02) { flash *= Math.exp(-3.4 * dt); g.fillStyle = `rgba(200,215,255,${flash * .42})`; g.fillRect(0, 0, W, H * .62); if (bolt && flash > .3) { g.strokeStyle = '#fff'; g.lineWidth = W * .0028; g.beginPath(); bolt.forEach(q => g.lineTo(...q)); g.stroke(); } }
    g.strokeStyle = 'rgba(190,210,255,.3)'; g.lineWidth = Math.max(1, W * .0009); g.beginPath(); for (const d of drops) { d.y += d.v * dt * 1.5; if (d.y > 1) { d.y = -.05; d.x = Math.random(); } g.moveTo(d.x * W, d.y * H); g.lineTo(d.x * W - W * .004, d.y * H + H * .03 * d.v); } g.stroke();
  });
  const slip = (n, who, small) => { const p = who(n.by), e = h('div', 'slip', small && h('small', '', small), h('b', '', n.found ? 'Found: ' : small ? '' : `${p?.n}: `), n.text); e.style.borderColor = p?.c; return e; };
  function strings(newly) {                        // red string from the clue to whatever it has just ruled out
    const box = root.getBoundingClientRect(), from = deduce.getBoundingClientRect(); svg.replaceChildren();
    newly.forEach((e, i) => { const r = e.getBoundingClientRect(), x = from.left + from.width * (.2 + .5 * (i + .5) / newly.length) - box.left, y = from.top - box.top, X = r.left + r.width / 2 - box.left, Y = r.top + r.height * .8 - box.top, p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('pathLength', 1); p.setAttribute('d', `M${x},${y} Q${(x + X) / 2 + 20},${(y + Y) / 2 + 30} ${X},${Y}`); svg.append(p); });
  }
  return {
    update(s) {
      const fresh = !S; S = s; const who = id => s.ps.find(p => p.id === id), ph = s.phase; root.classList.toggle('intro', ph === 'intro'); voice.say(s.line);
      const many = s.cases > 1 ? `Murder ${s.no} of ${s.cases}. ` : '';
      title.textContent = `Murder at ${s.place}`;
      sub.textContent = ph === 'intro' ? `${many}The victim: ${s.victim}.` : ph === 'hunt' ? (s.cleared !== null ? `Police hint: it wasn't ${s.suspects[s.cleared].n}.` : 'Read your clues out loud. Who did it, with what, and where?') : 'Here is how the clues fit together.';
      clock.textContent = s.clock == null ? '' : s.clock >= 60 ? `${Math.floor(s.clock / 60)}:${String(s.clock % 60).padStart(2, '0')}` : s.clock; clock.classList.toggle('hot', s.clock != null && s.clock <= 20); if (s.clock && s.clock !== last && s.clock <= 10) api.tone(900, 880, .05, 'square', .07); last = s.clock;
      if (changed(house, [s.no])) {
        const x = () => h('i'); const rooms = s.rooms.map(r => h('div', 'room', h('span', '', r.i), h('b', '', cap(r.n)), x()));
        const floor = up => h('div', 'floor', ...rooms.filter((_, i) => s.rooms[i].up === up)); house.replaceChildren(floor(true), floor(false));
        const pics = s.suspects.map(p => h('div', 'pic', portrait(p, 300), h('b', '', p.n), h('small', '', bits(p)), x())); sus.replaceChildren(...pics);
        const its = s.items.map(i => h('div', 'thing', h('span', '', i.i), h('b', '', cap(i.n)), h('small', '', i.heavy ? 'heavy' : 'light'), x())); things.replaceChildren(...its);
        els = {who: pics, how: its, where: rooms}; svg.replaceChildren();
      }
      const P = s.proof, A = s.answer;
      if (changed(sus, [s.no, ph, P?.no, s.cleared])) {
        const newly = [];
        ['who', 'how', 'where'].forEach((k, x) => els[k].forEach((e, i) => { const no = P ? !P[k].includes(i) : k === 'who' && s.cleared === i, yes = A?.[x] === i; if (no && !e.classList.contains('no') && P) newly.push(e); e.classList.toggle('no', no); e.classList.toggle('yes', yes); }));
        if (ph === 'proof') requestAnimationFrame(() => strings(newly)); else svg.replaceChildren();
        if (newly.length) api.tone(300, 90, .18, 'square', .1);
      }
      board.hidden = !!P; deduce.hidden = ph !== 'proof'; bar.hidden = !['intro', 'hunt'].includes(ph); rules.hidden = ph !== 'intro';
      if (changed(board, [s.board])) { board.classList.toggle('many', s.board.length > 10); board.classList.toggle('few', s.board.length <= 5); if (!s.board.length) board.replaceChildren(h('p', '', 'Clues you pin from your phone go up here. The rest, you have to say out loud.')); else { const old = +board.dataset.n || 0; board.dataset.n = s.board.length; if (s.board.length > old && old && board.children.length === old) board.append(...s.board.slice(old).map(n => slip(n, who))); else board.replaceChildren(...s.board.map(n => slip(n, who))); } }
      if (!s.board.length) board.dataset.n = 0;
      if (P && changed(deduce, [s.no, P.no])) deduce.replaceChildren(slip(P.clue, who, `Clue ${P.no} of ${P.of}, from ${who(P.clue.by)?.n}`), h('div', 'ways', h('b', '', P.left), P.left === 1 ? 'answer left!' : `answers left out of ${P.ways}`));
      if (changed(rules, [s.no, ph === 'intro', s.line?.text])) rules.replaceChildren(h('ul', '', ...[['📱', 'Your phone has clues nobody else has.'], ['🗣️', 'Say them out loud. Every single one is needed.'], ['🔒', 'Lock in who did it, with what, and where.']].map(([i, t]) => h('li', '', h('span', '', i), t))), h('p', '', `“${s.line?.text || ''}”`));
      if (changed(over, [s.no, ph === 'truth' || ph === 'scores' ? ph : ''])) {
        if (!A) { over.className = ''; over.replaceChildren(); }
        else {
          const [a, i, r] = A, k = s.suspects[a], mug = h('div', 'mug', portrait(k, 700), k.n, h('em', '', 'GUILTY'));
          over.className = 'truth' + (ph === 'scores' || fresh || api.calm ? ' now' : '');
          if (ph === 'truth') { over.replaceChildren(mug, h('div', 'said', h('p', '', k.n), h('p', '', `in the ${s.rooms[r].n} ${s.rooms[r].i}`), h('p', '', `with the ${s.items[i].n} ${s.items[i].i}`), h('p', '', s.motive))); thunder(.5); if (!fresh) [1.9, 2.5, 3.1].forEach(d => api.tone(120, 60, .3, 'square', .16, d)); api.tone(80, 40, .7, 'sawtooth', .2, 3.6); }
          else { mug.querySelector('em').style.animation = 'none'; const box = h('div', 'marks', h('h3', '', s.perfect ? 'Perfect case! Everyone solved it: +100 each.' : `${k.n}, ${s.items[i].n}, ${s.rooms[r].n}`)); for (const p of [...s.ps].sort((x, y) => (s.gain[y.id] || 0) - (s.gain[x.id] || 0))) { const d = h('i'); d.style.background = p.c; box.append(h('div', '', d, h('b', '', p.n + (p.id === s.first ? ' ⚡ first' : '')), ...['Who', 'How', 'Where'].map((t, j) => h('span', s.marks[p.id][j] ? '' : 'bad', `${s.marks[p.id][j] ? '✓' : '✗'} ${t}`)), h('em', '', '+' + (s.gain[p.id] || 0)))); } over.replaceChildren(mug, box); }
        }
      }
      strip(bar, s.ps, p => ph === 'hunt' ? s.locked.includes(p.id) && s.ps.length < 7 ? '🔒' : '' : '', p => s.locked.includes(p.id));
    },
    event(e) { if (e.k === 'pin') api.tone(700, 240, .09, 'square', .12); else if (e.k === 'lock') { api.tone(300, 200, .06, 'square', .15); api.tone(500, 480, .1, 'triangle', .2, .09); } else if (e.k === 'phase' && e.phase === 'hunt') thunder(.3); else if (e.k === 'clue') api.tone(440, 660, .12, 'triangle', .12); },
    stop() { stop(); voice.stop(); }};
}

export function phone(root, api) {
  const box = h('div', 'foulphone'); root.append(box); let cut = new Set(), no = 0, faces = [], clk = h('b');
  const btn = (t, c, f) => { const b = h('button', c); b.type = 'button'; b.append(...[].concat(t)); b.onclick = f; return b; };
  function options(s, k, label, list) {
    return [h('h3', '', label), h('div', 'opts', ...list.map(([icon, name, note], i) => {
      const id = k + i, on = s.guess[k] === i, e = h('div', 'opt' + (on ? ' on' : '') + (cut.has(id) ? ' cut' : ''));
      const main = btn([icon, h('div', '', cap(name), note && h('small', '', note))], 'main', () => { cut.delete(id); api.send({t: 'mark', k, v: i}); navigator.vibrate?.(15); draw(last, true); }), x = btn('✕', 'x', () => { cut.has(id) ? cut.delete(id) : cut.add(id); draw(last, true); });
      x.setAttribute('aria-label', `Cross off ${name}`); main.disabled = x.disabled = s.lock; e.append(main, x); return e;
    }))];
  }
  let last = null;
  function draw(s, force) {
    last = s; const ph = s.phase; if (s.no !== no) { no = s.no; cut = new Set(); faces = s.suspects.map(p => portrait(p, 90)); box.scrollTop = 0; }
    clk.textContent = s.clock == null ? '' : s.clock >= 60 ? `${Math.floor(s.clock / 60)}:${String(s.clock % 60).padStart(2, '0')}` : s.clock; clk.classList.toggle('hot', s.clock != null && s.clock <= 20);
    if (!changed(box, [ph, s.no, s.clues, s.guess, s.lock, s.pins, s.ready, s.cleared, s.locked, s.gain]) && !force) return;
    const y = box.scrollTop;
    if (ph === 'intro') box.replaceChildren(h('h2', '', `Murder at ${s.place}`), h('p', '', `${cap(s.victim)} is dead. One of ${s.suspects.length} suspects did it.`), h('div', 'row', h('span', '', '📱'), 'You are about to get clues nobody else has.'), h('div', 'row', h('span', '', '🗣️'), "Say them out loud. Don't show your phone."), h('div', 'row', h('span', '', '🔒'), 'Lock in who, how and where before time runs out.'), h('div', 'foot', Object.assign(btn(s.ready ? 'Waiting for the others…' : "I'm ready", '', () => api.send({t: 'ready'})), {disabled: s.ready})));
    else if (ph === 'hunt') {
      const full = ['who', 'how', 'where'].every(k => s.guess[k] != null), foot = s.lock ? btn('🔒 Locked in. Tap to change', 'alt', () => api.send({t: 'unlock'})) : btn(full ? 'Lock it in' : 'Pick who, how and where', '', () => api.send({t: 'lock'})); foot.disabled = !s.lock && !full;
      box.replaceChildren(h('div', 'top', h('h2', '', s.clues.length ? 'Your clues. Say them!' : 'No clues for you this time'), clk), ...(s.clues.length ? [] : [h('p', '', "You came in late. Help the others work it out, and you'll get clues next time.")]),
        ...s.clues.map(c => h('div', 'clue', h('span', '', h('small', '', c.from), c.text), c.up ? h('em', '', '📌 On the big screen') : s.pins > 0 && btn('Pin up', '', () => api.send({t: 'pin', v: c.i})))),
        ...(s.cleared !== null ? [h('p', '', `Police hint: it wasn't ${s.suspects[s.cleared].n}.`)] : []),
        ...options(s, 'who', 'Who did it?', s.suspects.map((p, i) => [faces[i], p.n, bits(p)])), ...options(s, 'how', 'With what?', s.items.map(i => [h('span', '', i.i), i.n, i.heavy ? 'heavy' : 'light'])), ...options(s, 'where', 'Where?', s.rooms.map(r => [h('span', '', r.i), r.n, r.up ? 'upstairs' : 'downstairs'])), h('div', 'foot', foot));
      box.scrollTop = y;
    } else if (ph === 'proof') box.replaceChildren(h('h2', '', "Time's up. Watch the big screen!"), h('p', '', 'The clues are about to fall into place.'));
    else {
      const [a, i, r] = s.answer, line = (ok, t) => h('div', 'row', h('span', '', ok ? '✅' : '❌'), t);
      box.replaceChildren(h('h2', '', s.right.every(Boolean) ? 'You cracked it!' : s.right.some(Boolean) ? 'So close!' : 'Fooled!'), h('div', 'big', '+' + s.gain), line(s.right[0], s.suspects[a].n), line(s.right[1], `With the ${s.items[i].n}`), line(s.right[2], `In the ${s.rooms[r].n}`), h('p', '', `${s.score} points in total`));
    }
  }
  return {update: s => draw(s), event() {}, stop() {}};
}
