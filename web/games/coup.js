import {h, css, canvas, loop, changed} from '/lib.js';
import {layer, glow, grain, vignette, shaker, badge, banner, flash, confetti, press, sfx, dial, calm} from '/fx.js';
import {narrator} from '/noir.js';
const FONT = 'Futura,"Avenir Next","Century Gothic",ui-rounded,system-ui,sans-serif';
css('coup', `
.cou { background:#1f5a57; color:#fff6e0; font-family:${FONT} }
.cou>canvas { position:absolute; inset:0; width:100%; height:100% }
.cou .top { position:absolute; left:3vw; width:56vw; top:3.6vh; height:29vh; display:flex; flex-direction:column; justify-content:center; gap:1.5vh }
.cou h2 { font-size:4.5vw; line-height:1; font-weight:800; letter-spacing:-.01em; text-wrap:balance; overflow-wrap:anywhere; text-shadow:0 .3vw 0 #0e3634 }
.cou .do { font-size:2.05vw; line-height:1.28; font-weight:600; text-wrap:pretty; color:#ffe3a1 } .cou .do.alarm { color:#ffb1a3 }
.cou .clock { position:absolute; right:36.5vw; top:3.6vh; font-size:2.7vw; --ring:#ffc83d; --back:#0e3634; --hot:#ff6b5e; z-index:2 }
.cou .board { position:absolute; left:3vw; right:3vw; top:35.5vh; height:33.5vh; display:flex; gap:1.6vw } .cou .tracks { flex:1; min-width:0; display:flex; flex-direction:column; gap:1.6vh }
.cou .track { flex:1; display:flex; gap:.55vw; padding:.8vh .6vw; border-radius:.7vw; align-items:stretch; background:#e4f0df; box-shadow:0 .5vw 0 #0e3634 } .cou .track.p { background:#e6dcf3 }
.cou .track>b { flex:0 0 7.2vw; display:flex; flex-direction:column; justify-content:center; font-size:1.55vw; line-height:1.12; color:#1f6b45; padding-left:.3vw } .cou .track>b strong { font-size:2.7vw; line-height:1 } .cou .track.p>b { color:#5b3a94 }
.cou .slot { flex:1 1 0; min-width:0; border-radius:.5vw; border:.16vw dashed #1f6b4588; display:flex; align-items:center; justify-content:center; text-align:center; font-size:1.4vw; line-height:1.12; font-weight:600; color:#1f6b45; padding:.2vw; position:relative } .cou .p .slot { border-color:#5b3a9488; color:#5b3a94 }
.cou .slot.full { border:0; color:#fff; background:#23894f; box-shadow:inset 0 0 0 .14vw #fff6,0 .25vw .5vw #0005; padding-bottom:1.6vh } .cou .p .slot.full { background:#6f45b5 } .cou .slot.full.new { animation:cou-drop .7s both cubic-bezier(.3,1.5,.5,1); z-index:2 }
@keyframes cou-drop { from { transform:translateY(-20vh) rotate(-14deg) scale(1.9); opacity:0 } }
.cou .slot .by { position:absolute; right:-.3vw; bottom:-1.3vh; display:flex } .cou .slot .by i { width:2vw; height:2vw; margin-left:-.35vw; border-radius:50%; box-shadow:0 0 0 .14vw #fff }
.cou .side { flex:0 0 31vw; border-radius:.7vw; background:#fff3d6; color:#2b2a26; box-shadow:0 .5vw 0 #0e3634; padding:1.3vh 1vw; display:flex; flex-direction:column; justify-content:space-between }
.cou .pair { flex:1; display:flex; gap:1vw; align-items:center } .cou .pair>div { flex:1; min-width:0; text-align:center; font-size:1.45vw; line-height:1.15; font-weight:600 } .cou .pair>div>i { display:block; width:5.2vw; height:5.2vw; margin:0 auto .6vh } .cou .pair>div>i.none { border-radius:50%; border:.25vw dashed #b9a672; font:800 3vw/4.7vw ${FONT}; color:#b9a672; text-align:center } .cou .pair b { display:block; font-size:1.8vw; line-height:1.1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
.cou .says { margin-top:.4vh; height:3.1vw; line-height:3.1vw; white-space:nowrap }
.cou .meter { display:flex; align-items:center; gap:.5vw; font-size:1.4vw; font-weight:600; border-top:.14vw solid #d9c590; padding-top:1vh; white-space:nowrap } .cou .meter i { width:1.5vw; height:1.5vw; border-radius:50%; border:.18vw solid #b3402f } .cou .meter i.on { background:#d8432f } .cou .meter span:last-child { margin-left:auto }
.coc { display:inline-grid; place-items:center; width:1.5em; height:1.85em; margin:0 .1em; border-radius:.25em; font-style:normal; font-size:1.5vw; line-height:1; background:#23894f; vertical-align:middle; box-shadow:0 .1em .2em #0005 } .coc.p { background:#6f45b5 } .coc.back { background:repeating-linear-gradient(45deg,#c23b2c 0 .25em,#a82f22 .25em .5em); box-shadow:inset 0 0 0 .1em #fff6e0,0 .1em .2em #0005 }
.cou .coc.bin { opacity:.45 } .cou .deal { font-size:3.2vw }
.cou .seats { position:absolute; left:3vw; right:3vw; bottom:2.4vh; height:24vh; display:flex; gap:.8vw } .cou:is(.awake *) .seats { right:36vw }
.cou .seat { flex:1 1 0; min-width:0; position:relative; border-radius:.8vw; background:#0e3634e6; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; padding:0 .3vw 1vh; border:.25vw solid #0000; transition:border-color .3s,transform .3s } .cou .seats.many b { font-size:1.45vw }
.cou .seat .pic { width:min(7.6vw,13.5vh); height:min(7.6vw,13.5vh); margin-bottom:.4vh } .cou .seat b { font-size:1.75vw; line-height:1.15; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap } .cou .seat small { font-size:1.4vw; line-height:1.2; min-height:1.7vw; font-weight:600; color:#bfe0d8; white-space:nowrap }
.cou .seat.lead { border-color:#ffc83d; transform:translateY(-1vh) } .cou .seat .tag { position:absolute; top:-1.6vh; font-size:1.4vw; line-height:1; font-weight:800; font-style:normal; padding:.5vh .8vw; border-radius:.5vw; background:#ffc83d; color:#2b2210 } .cou .seat .tag.d { background:#fff6e0 }
.cou .seat.dead { background:#0e363499 } .cou .seat.dead .pic { filter:grayscale(1) brightness(.75) } .cou .seat.bad { background:#573691 } .cou .seat.bad small,.cou .seat.good small { color:#fff; font-weight:800 } .cou .seat.king { background:#7d2f9e; border-color:#ffc83d; transform:translateY(-1.4vh) } .cou .seat.good { background:#1d7343 }
.cou .seat .v { position:absolute; top:5vh; font-size:2.6vw; line-height:1; font-weight:900; font-style:normal; padding:.5vh .8vw; border-radius:.5vw; background:#23894f; box-shadow:0 0 0 .2vw #fff,0 .4vw .8vw #0009; rotate:-7deg; animation:cou-v .4s var(--d) both cubic-bezier(.3,1.7,.5,1) } .cou .seat .v.no { background:#d8432f; rotate:6deg } @keyframes cou-v { from { transform:scale(3); opacity:0 } }
.cou .seat .ok { position:absolute; top:.6vh; right:.4vw; width:2.2vw; height:2.2vw; border-radius:50%; background:#ffc83d; color:#2b2210; font:900 1.5vw/2.2vw ${FONT}; text-align:center }
.cou .seat .yell { position:absolute; top:-5vh; font-size:4vw; font-style:normal; pointer-events:none; animation:cou-y 2.4s both ease-out; z-index:4 } @keyframes cou-y { 0% { transform:translateY(5vh) scale(.3); opacity:0 } 15% { transform:none; opacity:1 } 75% { opacity:1 } to { transform:translateY(-7vh); opacity:0 } }
.cou .hist { position:absolute; left:3vw; right:3vw; top:16.5vh; height:54vh; background:#fff3d6; color:#2b2a26; border-radius:.8vw; box-shadow:0 .5vw 0 #0e3634; padding:1.1vh 1.2vw; display:flex; flex-direction:column; animation:cou-hist .7s 3.6s both ease-out } @keyframes cou-hist { from { transform:translateY(70vh) } }
.cou .hist>div { flex:0 1 4.7vh; min-height:0; display:grid; grid-template-columns:1.6vw 21.5vw 15.5vw 21.5vw 13.5vw 1fr; align-items:center; gap:.7vw; font-size:1.42vw; line-height:1; border-bottom:.1vw solid #dccb9b; white-space:nowrap } .cou .hist>div:last-child { border:0 } .cou .hist span { min-width:0; overflow:hidden; text-overflow:ellipsis; padding:.2vh 0 } .cou .hist .coc { font-size:1.25vw } .cou .hist .lie { color:#c2301f; font-weight:800 } .cou .hist .foot { display:block; border:0; padding-top:.9vh; margin-top:auto; font-weight:700 } .cou .hist .head { font-weight:800; color:#7a6a3c }
.cou.end .top { height:12vh; width:80vw; justify-content:flex-start; gap:.6vh } .cou.end h2 { font-size:3.7vw } .cou.end .do { font-size:1.6vw } .cou.end .board,.cou.end .clock { display:none }
.cop { height:100%; background:#1f5a57 repeating-linear-gradient(90deg,#ffffff0a 0 18px,#0000 18px 36px); color:#fff6e0; font-family:${FONT}; display:flex; flex-direction:column; gap:12px; padding:16px 16px 14px; overflow:auto }
.cop h2 { font-size:31px; line-height:1.08; font-weight:800; text-wrap:balance; overflow-wrap:anywhere } .cop p { font-size:18px; line-height:1.35; font-weight:600; text-wrap:pretty } .cop p.warn { background:#a5301f; padding:11px 14px; border-radius:10px }
.cop .list { display:flex; flex-direction:column; gap:8px } .cop .who { background:#fff3d6; color:#2b2a26; display:flex; align-items:center; gap:12px; text-align:left; padding:7px 12px 7px 8px; font-size:21px; font-weight:700; border-radius:10px; box-shadow:0 3px 0 #0e3634; min-height:56px } .cop .who i { width:42px; height:42px; flex:none } .cop .who span { flex:1; min-width:0; overflow-wrap:anywhere } .cop .on { background:#ffc83d !important; color:#2b2210 !important; outline:4px solid #fff }
.cop .main { background:#ffc83d; color:#2b2210; box-shadow:0 5px 0 #9a6b0c; flex:none } .cop .main:disabled { background:#174643; color:#a9cdc6; box-shadow:none } .cop .low { margin-top:auto }
.cop .two { display:flex; gap:12px } .cop .two button { flex:1; min-width:0; min-height:118px; font-size:27px; line-height:1.15; background:#fff3d6; color:#2b2a26; box-shadow:0 5px 0 #0e3634; padding:12px 6px } .cop .two small { display:block; font-size:36px; line-height:1.3 }
.cop .hold { flex:none; background:#0e3634; color:#fff6e0; font-size:18px; line-height:1.3; padding:15px; min-height:62px; touch-action:none; border:2px solid #4a8a84 } .cop .hold.open { background:#fff3d6; color:#2b2a26 } .cop .hold * { pointer-events:none } .cop .hold b { font-size:24px } .cop .hold p { font-size:17px; margin-top:4px }
.cop .hold.big { flex:1; min-height:330px; border-radius:18px; border:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:10px; background:repeating-linear-gradient(45deg,#c23b2c 0 16px,#a82f22 16px 32px); box-shadow:inset 0 0 0 9px #fff3d6,0 8px 18px #0007 } .cop .hold.big.open { background:#fff3d6; box-shadow:inset 0 0 0 9px #ffc83d,0 8px 18px #0007 } .cop .big b { font-size:42px; line-height:1 } .cop .big p { font-size:19px; max-width:290px; text-wrap:balance } .cop .big canvas { width:150px; height:150px } .cop .seal { background:#fff3d6; color:#2b2a26; padding:16px 18px; border-radius:12px; font-size:22px; max-width:250px }
.cop .cards { display:flex; gap:10px } .cop .cards button { flex:1; min-width:0; height:158px; padding:4px; font-size:17px; line-height:1.15; color:#fff; background:repeating-linear-gradient(45deg,#c23b2c 0 9px,#a82f22 9px 18px); box-shadow:inset 0 0 0 5px #fff3d6,0 5px 0 #0e3634; border-radius:12px } .cop .cards small { display:block; font-size:52px; line-height:1.15 } .cop .cards.open .h { background:#23894f } .cop .cards.open .p { background:#6f45b5 } .cop .cards .on { background-color:#c23b2c !important; color:#fff !important; transform:translateY(-6px) }
.cop .claims { display:flex; gap:8px } .cop .claims button { flex:1; min-width:0; padding:10px 2px; background:#fff3d6; box-shadow:0 3px 0 #0e3634 } .cop .coc { font-size:17px; width:1.35em; margin:1px }
.cop .me { width:150px; height:150px; margin:auto; flex:none } .cop .row { display:flex; align-items:center; gap:12px; font-size:19px; font-weight:700 } .cop .row i { width:38px; height:38px; flex:none } .cop .row span { flex:1; min-width:0; overflow-wrap:anywhere } .cop .yells button { flex:1; font-size:32px; padding:10px 0; background:#174643 }
@media (prefers-reduced-motion:reduce) { .cou .slot.full.new,.cou .seat .v,.cou .hist { animation:none } }
`);
const ICON = {h: '🏠', p: '🐦'}, chip = (c, x = '') => h('i', `coc ${c} ${x}`, ICON[c] || ''), chips = (cs, bin) => { let gone = false; return cs.map(c => { const b = !gone && c === bin; if (b) gone = true; return chip(c, b ? 'bin' : ''); }); };
const said = (n, of) => Array.from({length: of}, (_, i) => i < n ? 'p' : 'h');
const ROLE = {king: 'King Coo', pigeon: 'Pigeon', resident: 'Resident'};

/** A pigeon, about 10 units tall, standing at (0, 0). */
function pigeon(g, x, y, u, {t = 0, crown = false, coat = false, flip = 1, body = '#8d95ab'} = {}) {
  const E = (a, b, c, d, col, r = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(a, b, c, d, r, 0, 7); g.fill(); }, P = (col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(q => q.length === 2 ? g.lineTo(...q) : g.quadraticCurveTo(...q)); g.closePath(); g.fill(); };
  const nod = calm ? 0 : Math.max(0, Math.sin(t * 2.6)) ** 6 * .7;
  g.save(); g.translate(x, y); g.scale(u * flip, u); g.strokeStyle = '#e0705c'; g.lineWidth = .35; for (const a of [-.7, .7]) { g.beginPath(); g.moveTo(a, -1.4); g.lineTo(a, -.1); g.lineTo(a + .8, 0); g.stroke(); }
  P('#6b7389', [-2, -3.4], [-5, -1.4], [-4.6, -.6], [-1, -2]); E(0, -3.6, 2.9, 2.6, body, -.25); E(-.9, -3.5, 2.1, 1.5, '#767e96', -.35); g.strokeStyle = '#4d5468'; g.lineWidth = .3; for (const a of [0, .8]) { g.beginPath(); g.moveTo(-2.7 + a, -3); g.lineTo(-1.2 + a, -2.7); g.stroke(); }
  g.translate(nod * .8, nod * .2); E(1.5, -5.6, 1.25, 2, '#4f9a86', .25); E(1.75, -4.9, 1.2, .9, '#8a62b8', .2); E(2, -7.4, 1.5, 1.4, '#6e778f'); P('#3a3f4e', [3.2, -7.7], [4.6, -7], [3.2, -6.8]); E(3.2, -7.75, .4, .3, '#f4f1ea'); E(2.3, -7.7, .55, .55, '#ff9a3c'); E(2.36, -7.7, .27, .27, '#1b1420');
  if (crown) P('#ffc83d', [.7, -8.5], [.3, -10.6], [1.3, -9.6], [2, -11], [2.7, -9.6], [3.7, -10.6], [3.3, -8.5]);
  if (coat) { g.translate(-nod * .8, -nod * .2); P('#c79a55', [-2.6, -4.6], [.2, -5.6], [2.8, -4.6], [3.4, -.7], [-3.2, -.7]); P('#a87d3c', [.1, -5.3], [1.8, -4.4], [.5, -2.8]); g.strokeStyle = '#8a642c'; g.lineWidth = .4; g.beginPath(); g.moveTo(-2.9, -2.5); g.lineTo(3.1, -2.5); g.stroke(); for (const b of [-1.9, -1.2]) E(1.5, b, .2, .2, '#5f431a'); }
  g.restore();
}
function portrait(role, color) {
  if (role === 'resident') return badge(color, 150, {mood: 'happy', clear: true}); const c = h('canvas'), g = c.getContext('2d'); c.width = c.height = 300; pigeon(g, 132, 288, 25, {coat: true, crown: role === 'king'}); return c;
}
const hall = layer((g, W, H) => {                         // the landing where the committee meets
  const u = H / 100, v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#2f7a74'); v.addColorStop(1, '#1b4f4c'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  for (let x = 0, i = 0; x < W; x += 5 * u, i++) { g.fillStyle = i % 2 ? '#ffffff0b' : '#0000000d'; g.fillRect(x, 0, 5 * u, H); g.fillStyle = '#ffe3a114'; for (let y = 4 + i % 2 * 6; y < 74; y += 12) { g.beginPath(); g.ellipse(x + 2.5 * u, y * u, .7 * u, 1.5 * u, 0, 0, 7); g.fill(); } }
  g.fillStyle = '#5d3a22'; g.fillRect(0, 74 * u, W, 26 * u); g.fillStyle = '#7d5232'; g.fillRect(0, 74 * u, W, 1.6 * u); g.fillStyle = '#0003'; for (let x = 0; x < W; x += 17 * u) g.fillRect(x, 77 * u, .5 * u, 23 * u); vignette(g, W, H, .5, '#04201e'); grain(g, W, H, .06);
});
const pane = (W, H) => ({x: W * .655, y: H * .035, w: W * .315, h: H * .285});
const view = layer((g, W, H) => {                         // the window, with the city behind it
  const {x, y, w, h: t} = pane(W, H), u = H / 100; g.fillStyle = '#fff0d0'; g.fillRect(x - 1.2 * u, y - 1.2 * u, w + 2.4 * u, t + 2.4 * u); g.save(); g.beginPath(); g.rect(x, y, w, t); g.clip();
  const v = g.createLinearGradient(0, y, 0, y + t); v.addColorStop(0, '#f08a5a'); v.addColorStop(1, '#ffd98f'); g.fillStyle = v; g.fillRect(x, y, w, t); glow(g, x + w * .75, y + t * .55, 16 * u, '#fff3c0', .9);
  for (let i = 0; i < 12; i++) { const b = (7 + i * 7 % 11) * u; g.fillStyle = i % 2 ? '#b5605a' : '#944a55'; g.fillRect(x + i * w / 12, y + t - b, w / 11, b); g.fillStyle = '#ffd98f'; for (let k = 0; k < 3; k++) if ((i + k) % 3) g.fillRect(x + i * w / 12 + (1 + k % 2 * 2) * u, y + t - b + (1.5 + k * 2) * u, u, u); } g.restore();
});
const GIFT = {peek: 'Chair peeks at 3 cards', inspect: 'Chair checks 1 person', special: 'Chair picks next chair', evict: 'Chair throws someone out'};

export function screen(root, api) {
  root.className = 'cou'; const {g, fit} = canvas(root, 1.5), fx = sfx(api), voice = narrator(api, 0), shake = shaker(calm), clock = dial('clock');
  const head = h('h2'), todo = h('p', 'do'), tracks = h('div', 'tracks'), side = h('div', 'side'), seats = h('div', 'seats'), hist = h('div', 'hist'), timers = []; let S = null, last = 0, shown = null;
  root.append(h('div', 'top', head, todo), clock.el, h('div', 'board', tracks, side), hist, seats); hist.hidden = true;
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const stop = loop((T, dt) => {
    const [W, H] = fit(), u = H / 100; g.save(); shake.apply(g, dt); hall(g, W, H); if (S?.phase !== 'end') {
      view(g, W, H); const p = pane(W, H), n = 1 + (S?.passed.p || 0); g.save(); g.beginPath(); g.rect(p.x, p.y, p.w, p.h); g.clip();       // one more pigeon for every pigeon rule
      for (let i = 0; i < n; i++) pigeon(g, p.x + p.w * (i + .42) / Math.max(4, n), p.y + p.h - u, (1.7 + i % 3 * .22) * Math.min(1, 4.6 / n) * u, {t: T + i * 1.3, flip: i % 2 ? -1 : 1, body: ['#8d95ab', '#a59a94', '#7f8ea3'][i % 3], crown: S?.danger && i === n - 1}); g.restore();
      g.fillStyle = '#fff0d0'; g.fillRect(p.x + p.w / 2 - .4 * u, p.y, .8 * u, p.h); g.fillRect(p.x - 2.4 * u, p.y + p.h, p.w + 4.8 * u, 1.8 * u);
    } g.restore();
  });
  const say = s => {
    const name = id => s.ps.find(p => p.id === id)?.n || '', A = name(s.chair), B = name(s.deputy), C = name(s.target), t = s.track.at(-1), left = s.living.filter(i => s.ps.find(p => p.id === i)?.on && !s.voted.includes(i)).length;
    switch (s.phase) {
      case 'deal': return ['Who are you?', `${s.mix}. Hold the card on your phone, then tap Got it. ` + (s.wait ? `Waiting for ${s.wait}.` : '')];
      case 'nominate': return [`${A} is the chair`, `${A}, pick a deputy on your phone. Everyone else, tell ${A} who to trust.`];
      case 'vote': return [`${A} and ${B}?`, (s.danger ? `Careful! If ${B} is King Coo, the pigeons win right now. ` : 'Talk about it, then vote yes or no on your phone. ') + (left ? `Waiting for ${left}.` : 'All votes are in.'), s.danger];
      case 'tally': return s.elected ? ['Elected!', `${A} and ${B} will pass a rule together.`] : ['Voted down', s.failed >= s.patience ? 'The neighbours have had enough. The top card becomes a rule.' : `${s.failed} of ${s.patience} failed votes. At ${s.patience}, a rule passes by itself.`];
      case 'check': return [`Is ${B} King Coo?`, `With ${s.passed.p} pigeon rules, electing King Coo ends the game…`, true];
      case 'chair': return [`${A} bins one card`, `${A} has three secret cards and throws one away. No talking, ${A} and ${B}! Everyone else, guess the rule.`];
      case 'deputy': return [`${B} makes the rule`, `${B} has the two cards left and passes one. No talking, ${A} and ${B}!`];
      case 'enact': return [t.rule, t.riot ? 'Nobody chose this one. It was the top card.' : `A ${t.card === 'p' ? 'pigeon' : 'people'} rule from ${A} and ${B}.`];
      case 'talk': return [t.riot ? 'Talk it over' : 'What did you get?', (t.riot ? '' : `${A} and ${B}, say which cards you had. You may lie. `) + (s.power ? `Next: ${GIFT[s.power].replace('Chair', A)}. ` : '') + `Finished? Tap Move on (${s.ready} of ${s.quorum}).`];
      case 'power': return {peek: [`${A} takes a peek`, `${A} is looking at the next three cards.`], inspect: [`${A} checks for feathers`, `${A}, pick one person. Only you will learn their side.`], special: [`${A} picks the next chair`, `${A}, choose who leads the next round.`], evict: [`${A} throws someone out`, `${A}, pick who leaves the building. If it's King Coo, the residents win.`, true]}[s.power];
      case 'after': return s.power === 'peek' ? [`${A} has seen the cards`, `Ask ${A} what is coming. It may not be the truth.`] : !s.target ? ['Nothing happened', `${A} ran out of time.`] : {inspect: [`${A} checked ${C}`, `${A}, is ${C} a pigeon? You may lie.`], special: [`${C} is next`, `${C} takes the chair. After that, it goes round as normal.`], evict: [`${C} is out`, `${C} was not King Coo.` + (s.roles[s.target] ? ` ${C} was with the ${s.roles[s.target] === 'people' ? 'residents' : 'pigeons'}.` : '')]}[s.power];
      default: return [s.won === 'people' ? 'The residents win!' : 'The pigeons win!', s.why];
    }
  };
  const face = (p, px, o) => { const i = h('i'); if (p) i.append(badge(p.c, px, o)); return i; };
  return {
    update(s) {
      S = s; seats.classList.toggle('many', s.ps.length > 6); const who = id => s.ps.find(p => p.id === id), end = s.phase === 'end', [a, b, hot] = say(s); root.classList.toggle('end', end);
      if (head.textContent !== a) { head.textContent = a; if (!calm) head.animate([{transform: 'translateX(-2vw)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 380, easing: 'ease-out'}); } if (todo.textContent !== b) todo.textContent = b; todo.classList.toggle('alarm', !!hot);
      clock.set(s.clock); if (s.clock !== last && s.clock && s.clock <= 5) fx.tick(1); last = s.clock; voice.say(s.line);
      if (changed(tracks, [s.track, s.ps.map(p => p.n)])) tracks.replaceChildren(...['h', 'p'].map(k => { const mine = s.track.filter(t => t.card === k);
        return h('div', 'track ' + k, h('b', '', h('strong', '', `${mine.length}/${s.goal[k]}`), k === 'h' ? 'People rules' : 'Pigeon rules'), ...Array.from({length: s.goal[k]}, (_, i) => { const t = mine[i]; if (!t) return h('div', 'slot', i + 1 === s.goal[k] ? (k === 'h' ? 'Residents win' : 'Pigeons win') : k === 'p' && s.powers[i + 1] ? GIFT[s.powers[i + 1]] : '');
          return h('div', 'slot full' + (t === s.track.at(-1) && s.phase === 'enact' ? ' new' : ''), t.rule, !t.riot && h('span', 'by', face(who(t.a), 32), face(who(t.b), 32))); })); }));
      const t = s.track.at(-1), cards = {chair: [3, 0], deputy: [0, 2]}[s.phase];
      if (changed(side, [s.phase, s.chair, s.deputy, s.failed, s.deck, t?.ca, t?.cb, s.ps.map(p => p.n)])) {
        const box = (id, title, claim, of, n) => { const p = who(id); return h('div', '', p ? face(p, 84, {hat: title === 'Chair' ? 'sleuth' : ''}) : h('i', 'none', '?'), h('b', '', p?.n || ' '), title, h('div', 'says', ...(n ? Array.from({length: n}, () => chip('back')) : s.phase === 'talk' && !t.riot ? (claim == null ? ['says…'] : ['says ', ...said(claim, of).map(c => chip(c))]) : []))); };
        side.replaceChildren(s.phase === 'deal' ? h('div', 'pair', h('div', '', 'Residents want ', h('b', '', 'people rules 🏠'), h('p', '', ' '), 'Pigeons want ', h('b', '', 'pigeon rules 🐦'), h('p', '', ' '), 'Nobody knows who is who')) : h('div', 'pair', box(s.chair, 'Chair', t?.ca, 3, cards?.[0]), box(s.deputy, 'Deputy', t?.cb, 2, cards?.[1])),
          h('div', 'meter', h('span', '', 'Failed votes'), ...Array.from({length: s.patience}, (_, i) => h('i', i < s.failed ? 'on' : '')), h('span', '', `${s.deck} cards left`)));
      }
      if (changed(seats, [s.phase, s.chair, s.deputy, s.living, s.cleared, s.limits, s.voted, s.votes, s.roles, s.target, s.ps.map(p => [p.n, p.c, p.on])])) seats.replaceChildren(...s.ps.map((p, i) => {
        const out = !s.living.includes(p.id), role = s.roles[p.id], v = s.votes?.[p.id], bad = ['king', 'pigeon', 'pigeons'].includes(role);
        const note = end ? ROLE[role] : role ? (bad ? 'Pigeon side' : 'Resident side') : out ? 'Thrown out' : !p.on ? 'Phone away' : s.cleared.includes(p.id) ? 'Not King Coo' : s.phase === 'nominate' && s.limits.includes(p.id) && p.id !== s.chair ? 'Not this time' : '';
        const e = h('div', `seat${out && !end ? ' dead' : ''}${!end && (p.id === s.chair || p.id === s.deputy) ? ' lead' : ''}${role ? bad ? ' bad' : ' good' : ''}${role === 'king' ? ' king' : ''}`, h('div', 'pic', badge(p.c, 110, {mood: out && !end ? 'out' : end ? (bad === (s.won === 'pigeons') ? 'happy' : 'sad') : p.on ? 'ok' : 'sleepy', clear: true})), h('b', '', p.n), h('small', '', note),
          !end && p.id === s.chair && h('em', 'tag', 'Chair'), !end && p.id === s.deputy && h('em', 'tag d', 'Deputy'), v !== undefined && h('em', 'v' + (v ? '' : ' no'), v ? 'YES' : 'NO'), s.voted.includes(p.id) && h('span', 'ok', '✓')); e.dataset.id = p.id; e.style.setProperty('--d', s.phase === 'tally' ? .3 + i * .16 + 's' : '-1s'); return e; }));
      if (end && hist.hidden) {
        hist.hidden = false; const n = id => who(id)?.n || '', sort = cs => [...cs].sort().reverse(), told = (claim, real) => { if (claim == null) return h('span', '', 'nothing'); const lie = claim !== real.filter(c => c === 'p').length; return h('span', lie ? 'lie' : '', ...said(claim, real.length).map(c => chip(c)), lie ? ' Lie!' : ' True'); };
        hist.replaceChildren(h('div', 'head', h('span'), h('span', '', 'Chair really drew'), h('span', '', 'Chair told you'), h('span', '', 'Deputy really got'), h('span', '', 'Deputy told you'), h('span', '', 'Rule')), ...s.history.map((x, i) => x.riot ? h('div', '', h('span', '', i + 1), h('span', '', 'Three failed votes'), h('span'), h('span', '', 'Nobody chose this one'), h('span'), h('span', '', chip(x.card))) :
          h('div', '', h('span', '', i + 1), h('span', '', ...chips(sort(x.drew), x.bin), ' ' + n(x.a)), told(x.ca, x.drew), h('span', '', ...sort(x.got).map(c => chip(c)), ' ' + n(x.b)), told(x.cb, x.got), h('span', '', chip(x.card)))), h('div', 'foot', ['Faded cards went in the bin.', ...s.awards].join(' ')));
      }
      if (end && shown !== 'end') { const k = who(+Object.keys(s.roles).find(i => s.roles[i] === 'king')), good = s.won === 'people'; fx.gong(); banner(root, `${k?.n} is King Coo!`, {sub: good ? 'The residents win' : 'The pigeons win', color: '#ffc83d', ink: '#3b1a5e', ms: 3800, tilt: -2}); flash(root, good ? '#23894f' : '#6f45b5', .8, 1200); later(() => { fx.win(); confetti(root, {colors: good ? ['#23894f', '#ffc83d', '#fff6e0'] : ['#6f45b5', '#8d95ab', '#ffc83d']}); }, 900); }
      shown = s.phase;
    },
    event(e) {
      if (e.k === 'voted' || e.k === 'claim') fx.pop();
      if (e.k === 'evict') { fx.boom(); shake.hit(14); flash(root, '#d8432f', .5, 700); } if (e.k === 'clear') fx.ding();
      if (e.k === 'heckle') { const at = [...seats.children].find(x => +x.dataset.id === e.who); at?.append(h('em', 'yell', e.face)); api.tone(420, 330, .16, 'sine', .12); api.tone(350, 430, .22, 'sine', .12, .18); }
      if (e.k !== 'phase' || !S) return;
      if (e.phase === 'nominate') fx.page(); if (e.phase === 'vote') fx.whoosh(); if (e.phase === 'check') { fx.heart(); later(() => fx.heart(), 1200); later(() => fx.heart(), 2400); } if (e.phase === 'tally') { fx.stamp(); later(() => S && (S.elected ? fx.ding() : fx.lose()), 1500); }
      if (e.phase === 'enact') { const t = S.track.at(-1), bad = t?.card === 'p'; banner(root, bad ? 'Pigeon rule!' : 'People rule!', {color: bad ? '#d9c2ff' : '#b9f5cf', ink: bad ? '#3b1a5e' : '#0d4426', ms: 2000}); flash(root, bad ? '#6f45b5' : '#23894f', .5); if (bad) { fx.thud(); fx.lose(); shake.hit(8); } else fx.win(); }
    },
    stop() { stop(); voice.stop(); timers.forEach(clearTimeout); S = null; }};
}

const JOB = {resident: 'Pass people rules, or get King Coo thrown out. You know nobody. Trust carefully.', pigeon: 'Pass pigeon rules in secret, or get King Coo elected deputy after three of them.', king: 'Look harmless. After three pigeon rules, get elected deputy and you win.'};
export function phone(root, api) {
  const box = h('div', 'cop'); root.append(box); press(box); let S = null, seen = false, looked = false, pick = null, key = '', mine = {};
  const btn = (t, c, f) => { const b = h('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  // What I just tapped shows at once; the server's word takes over a few seconds later.
  const tap = (k, v, msg) => { mine[k] = {v, at: Date.now()}; api.send(msg); navigator.vibrate?.(15); draw(); }, now = k => mine[k] && Date.now() - mine[k].at < 3000 ? mine[k].v : S[k];
  function hold(cls, label, open, on = () => {}) {     // shows only while a finger is on it
    const b = h('button', 'hold ' + cls); b.type = 'button'; const shut = () => { b.classList.remove('open'); b.replaceChildren(...label()); on(false); };
    b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('open'); b.replaceChildren(...open()); on(true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = shut; b.oncontextmenu = e => e.preventDefault(); shut(); return b;
  }
  const secrets = () => {
    const m = S.mates, note = n => n.k === 'peek' ? h('p', '', `Round ${n.round}, next cards: `, ...n.cards.map(c => chip(c))) : h('p', '', `Round ${n.round}: ${n.n} is with the ${n.side === 'people' ? 'residents' : 'pigeons'}.`);
    return [h('b', '', S.role === 'king' ? 'You are King Coo' : `You are a ${S.role}`), h('p', '', JOB[S.role]), m ? h('p', '', 'With you: ' + m.map(x => x.n + (x.king ? ' (King Coo)' : '')).join(', ') + '.') : S.role === 'king' && h('p', '', "The pigeons know you. You don't know them."), ...S.notes.map(note)].filter(Boolean);
  };
  const peek = () => hold('low', () => ['Hold to see your secrets'], secrets), me = () => h('i', 'me', badge(S.color, 150)), P = (t, c = '') => h('p', c, t);
  const people = (chosen, f) => h('div', 'list', ...S.people.map(p => { const b = btn('', 'who' + (chosen === p.id ? ' on' : ''), () => f(p.id)); b.append(h('i', '', badge(p.c, 42)), h('span', '', p.n)); b.setAttribute('aria-pressed', chosen === p.id); return b; }));
  const two = (k, a, b, chosen, f) => h('div', 'two', ...[a, b].map(([v, icon, t]) => { const e = btn('', chosen === v ? 'on' : '', () => f(v)); e.append(h('small', '', icon), t); e.setAttribute('aria-pressed', chosen === v); return e; }));
  const suspect = () => [P('Meanwhile: who do you think is King Coo? Only you see this.'), people(now('nose'), id => tap('nose', id, {t: 'nose', v: id}))];
  const choose = (verb, no = '') => { const who = S.people.find(p => p.id === pick), go = btn(who ? `${verb} ${who.n}` : 'Tap a name first', 'main', () => { go.disabled = true; api.send({t: 'choose', v: pick}); }); go.disabled = !who; return [people(pick, id => { pick = id; draw(); }), ...(no ? [P(no)] : []), go]; };
  function cards() {
    const bin = S.phase === 'chair', row = h('div', 'cards'), fill = up => { row.classList.toggle('open', up); row.replaceChildren(...S.cards.map((c, i) => { const b = btn('', (up ? c : '') + (pick === i ? ' on' : ''), () => { if (!looked) return; pick = i; draw(); }); b.append(h('small', '', up ? ICON[c] : i + 1), up ? (c === 'p' ? 'Pigeon' : 'People') : pick === i ? (bin ? 'to the bin' : 'to pass') : ''); return b; })); }; fill(false);
    const go = btn(!looked ? 'Look at your cards first' : pick === null ? `Tap the card to ${bin ? 'bin' : 'pass'}` : bin ? `Bin card ${pick + 1}` : `Pass card ${pick + 1}`, 'main', () => { go.disabled = true; api.send({t: 'card', v: pick}); }); go.disabled = !looked || pick === null;
    return [h('h2', '', bin ? 'Bin one card' : 'Pass one card'), P(bin ? `${S.deputy} gets the other two. No talking until the rule is out.` : `The other one is thrown away. Nobody else sees it.`), row, hold('', () => ['Hold here to see your cards'], () => ['Tilt your phone away from the others!'], up => { fill(up); if (up) looked = true; else if (looked && go.textContent.startsWith('Look')) draw(); }), go, peek()];
  }
  function draw() {
    const s = S, {phase} = s, A = s.isChair ? 'You' : s.chair, B = s.isDeputy ? 'you' : s.deputy, ready = now('ready'), next = t => { const b = btn(ready ? `Waiting for the others… (${Math.max(s.nready, 1)} of ${s.quorum})` : t, 'main', () => tap('ready', true, {t: 'ready'})); b.disabled = !!ready; return b; };
    let out;
    if (phase === 'deal') { const ok = btn(ready ? 'Waiting for the others…' : 'Got it', 'main', () => tap('ready', true, {t: 'ready'})); ok.disabled = ready || !seen; out = [h('h2', '', 'Your secret role'), P('Tilt your phone away from the others first.'), hold('big', () => [h('span', 'seal', 'Press and hold to see who you are')], () => [portrait(s.role, s.color), ...secrets()], up => { if (up) seen = true; else if (seen && !ready) ok.disabled = false; }), ok]; }
    else if (phase === 'end') out = [h('h2', '', s.won ? 'Your side wins!' : 'Your side lost'), P(s.why), h('div', 'list', ...s.all.map(p => h('div', 'row', h('i', '', badge(p.c, 38)), h('span', '', p.n), ROLE[p.role]))), P('The big screen shows what everyone was really dealt.'), next('Finish')];
    else if (!s.alive) { const guess = phase === 'chair' || phase === 'deputy'; out = [h('h2', '', "You've been thrown out"), P("Don't tell anyone your role! You can still guess rules and heckle through the window."), ...(guess ? [P('Which rule will pass?'), two('bet', ['h', '🏠', 'People'], ['p', '🐦', 'Pigeon'], now('bet'), v => tap('bet', v, {t: 'bet', v}))] : [me()]), P('Heckle on the big screen:'), h('div', 'two yells', ...['🍞', '👀', '😂', '😱'].map((f, i) => btn(f, '', () => api.send({t: 'heckle', v: i})))), peek()]; }
    else if (phase === 'nominate') out = s.isChair ? [h('h2', '', 'Pick your deputy'), P('You will pass a rule together, if the others vote yes.'), ...choose('Nominate'), peek()] : [h('h2', '', `${A} is picking a deputy`), ...suspect(), peek()];
    else if (phase === 'vote') { const v = now('vote'); out = [h('h2', '', `${A} and ${B}?`), s.danger ? P(`If ${B === 'you' ? 'you are' : B + ' is'} King Coo and this passes, the pigeons win!`, 'warn') : P('Talk first. Everyone sees how you voted.'), two('vote', [true, '👍', 'Yes'], [false, '👎', 'No'], v ?? null, x => tap('vote', x, {t: 'vote', v: x})), P(v == null ? 'More yes than no and they are in.' : 'Voted. You can change it until everyone is done.'), peek()]; }
    else if (phase === 'chair' || phase === 'deputy') out = s.cards ? cards() : s.isChair || s.isDeputy ? [h('h2', '', s.isChair ? 'Your part is done' : 'You are next'), P(s.isChair ? `${s.deputy} is choosing now. No talking!` : `${s.chair} is binning a card. You get the other two. No talking!`), me(), peek()] : [h('h2', '', 'Which rule will pass?'), P('Take a guess. The best guesser gets a mention at the end.'), two('bet', ['h', '🏠', 'People'], ['p', '🐦', 'Pigeon'], now('bet'), v => tap('bet', v, {t: 'bet', v})), me(), peek()];
    else if (phase === 'talk') out = [h('h2', '', s.claim ? 'What did you get?' : 'Talk! Who is lying?'), ...(s.claim ? [P(`Tell everyone which ${s.claim.of} cards you had. True or not, tap it to show it on the big screen.`), h('div', 'claims', ...Array.from({length: s.claim.of + 1}, (_, n) => { const b = btn('', now('said') === n ? 'on' : '', () => tap('said', n, {t: 'claim', v: n})); b.append(...said(n, s.claim.of).map(c => chip(c))); return b; }))] : [P('Ask the chair and the deputy what cards they had. One of them may be a pigeon.')]), me(), next('Move on'), peek()];
    else if (phase === 'power' && s.isChair) out = s.power === 'peek' ? [h('h2', '', 'The next three cards'), P('Only you see these. Tell the others what you like.'), hold('big', () => [h('span', 'seal', 'Press and hold to see the next cards')], () => [h('p', '', ...s.notes.at(-1).cards.map(c => { const e = chip(c); e.style.fontSize = '46px'; return e; })), P('Next up, in this order')], up => { if (up) looked = true; else if (looked) box.querySelector('.main')?.removeAttribute('disabled'); }), (() => { const b = btn('Done', 'main', () => api.send({t: 'ready'})); b.disabled = !looked; return b; })()]
      : [h('h2', '', {inspect: 'Check one person', special: 'Pick the next chair', evict: 'Throw someone out'}[s.power]), P({inspect: 'You learn if they are with the residents or the pigeons.', special: 'They lead the next round. Then it goes round as normal.', evict: 'If it is King Coo, the residents win at once.'}[s.power]), ...choose({inspect: 'Check', special: 'Choose', evict: 'Throw out'}[s.power]), peek()];
    else if (phase === 'power') out = [h('h2', '', `${A} is ${{peek: 'peeking at the cards', inspect: 'checking someone', special: 'picking the next chair', evict: 'throwing someone out'}[s.power]}`), ...suspect(), peek()];
    else out = [h('h2', '', phase === 'after' && s.isChair && s.power === 'inspect' ? 'Hold below to see what you found' : 'Look at the big screen'), P(phase === 'after' && s.isChair && ['inspect', 'peek'].includes(s.power) ? 'Then tell the others. You may lie.' : 'Keep your phone tilted away from the others.'), me(), peek()];
    const at = box.scrollTop; box.replaceChildren(...out); box.scrollTop = at;
  }
  return {update(s) {
    s.said = s.claim?.v; const k = [s.phase, s.round].join(); S = s; if (k !== key) { key = k; pick = null; looked = false; mine = {}; box.scrollTop = 0; box._sig = ''; }
    if (box.querySelector('.hold.open') && box._sig && s.phase === box._phase) return;       // don't snatch it away mid-look; the next update catches up
    box._phase = s.phase; if (changed(box, s)) draw();
  }, event() {}, stop() { S = null; mine = {}; }};
}
