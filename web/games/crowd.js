import {h, css, strip, changed, canvas, loop} from '/lib.js';
import {mix, dial, sfx, confetti, banner, badge, clamp, ease, press, flash, calm, star} from '/fx.js';
const W = 1600, H = 1000, TAU = 6.2832, INK = '#1d2433';
css('crowd', `
.crw { background:#f2a03d radial-gradient(#ffffff2e 12%,#0000 13%) 0 0/3.2vw 3.2vw; color:#2b1a0c }
.crw .pic { position:absolute; left:2.2vw; top:2.6vh; height:82vh; aspect-ratio:1.6; border-radius:1.2vw; overflow:hidden; background:#fff3d9; border:.5vw solid #fff; box-shadow:0 1.2vh 2.6vh #5a2a0077 } .crw .pic canvas { position:absolute; inset:0; width:100%; height:100% }
.crw .side { position:absolute; left:calc(131.2vh + 4vw); right:2vw; top:2.6vh; height:82vh; display:flex; flex-direction:column; align-items:center; gap:1.6vh; text-align:center }
.crw .side .rd { font-size:1.6vw } .crw .card { width:100%; background:#fffaf0; border-radius:1vw; box-shadow:0 1vh 2.2vh #5a2a0066; padding:1.2vh 1vw 1.8vh } .crw .card h2 { font-size:2vw; font-weight:900; line-height:1.1; color:#c4262e } .crw .card canvas.him { height:29vh; display:block; margin:0 auto }
.crw .card li { font-size:1.45vw; line-height:1.2; padding:.45vh 0 } .crw ul { list-style:none; padding:0 }
.crw .clock { font-size:3.6vw; --ring:#c4262e; --back:#fffaf0; --hot:#ffd34d; color:#2b1a0c; margin-top:auto } .crw .tip { font-size:1.5vw; line-height:1.2; text-wrap:balance; min-height:3.6vw }
.crw .poster { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; gap:3vw; background:#fff3d9 repeating-conic-gradient(#ffc86b66 0 8deg,#0000 8deg 20deg); padding:2vw } .crw .poster canvas { position:static; width:auto; height:66vh; flex:none }
.crw .poster div { width:34vw } .crw .poster small { font-size:1.9vw; display:block } .crw .poster h1 { font-size:5.4vw; line-height:.95; color:#c4262e; margin:1vh 0 2.4vh } .crw .poster li { font-size:2.2vw; line-height:1.2; padding:.7vh 0 } .crw .poster p { font-size:1.7vw; margin-top:2.4vh; line-height:1.25 }
.crw .gains li { display:flex; align-items:center; gap:.6vw; font-size:1.6vw; padding:.4vh 0; text-align:left } .crw .gains i { width:2.6vw; height:2.6vw; flex:none } .crw .gains b { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
.crw .fx-banner { font-size:4.4vw; -webkit-text-stroke-width:.6vw; top:4.5vh; left:4vw; right:calc(98vw - 133vh) } .crw .fx-banner small { font-size:1.9vw; margin-top:.6vh }
.cwp { height:100%; display:flex; flex-direction:column; background:#f2a03d; color:#2b1a0c; overflow:hidden }
.cwp .top { flex:none; display:flex; align-items:center; gap:10px; background:#fffaf0; padding:6px 12px 6px 6px; z-index:1; box-shadow:0 3px 10px #5a2a0066 } .cwp .top canvas { height:104px; flex:none } .cwp .top ul { list-style:none; padding:0; flex:1; min-width:0; font-size:15.5px; line-height:1.32 } .cwp .clk { flex:none; font-size:24px; font-weight:900; min-width:52px; text-align:center; font-variant-numeric:tabular-nums; background:#c4262e; color:#fff; border-radius:12px; padding:8px 6px } .cwp .clk.hot { background:#ffd34d; color:#2b1a0c }
.cwp .map { position:relative; flex:1; min-height:0; overflow:hidden; touch-action:none; background:#d98a2c } .cwp .map canvas { position:absolute; inset:0; width:100%; height:100%; touch-action:none }
.cwp .zoom { position:absolute; right:10px; bottom:14px; display:flex; flex-direction:column; gap:10px } .cwp .zoom button { width:54px; height:54px; padding:0; border-radius:50%; font-size:30px; line-height:1; background:#fffaf0; color:#2b1a0c; box-shadow:0 4px 0 #0004 }
.cwp .msg { position:absolute; left:14px; right:14px; top:12px; text-align:center; pointer-events:none } .cwp .msg span { display:inline-block; background:#2b1a0cee; color:#fff; border-radius:14px; padding:10px 16px; font-size:18px; line-height:1.25; text-wrap:balance }
.cwp .lock { position:absolute; inset:0; display:grid; place-content:center; justify-items:center; gap:8px; background:#8d1420a8; color:#fff; text-align:center; font-size:24px; line-height:1.2; padding:20px } .cwp .lock b { font-size:92px; line-height:1; font-weight:900 }
.cwp .full { flex:1; min-height:0; overflow:auto; display:flex; flex-direction:column; align-items:center; justify-content:safe center; gap:12px; text-align:center; padding:18px } .cwp .full h2 { font-size:34px; line-height:1.05; font-weight:900; color:#a3141d; text-wrap:balance } .cwp .full ul { list-style:none; padding:0; font-size:20px; line-height:1.45 } .cwp .full p { font-size:19px; line-height:1.3; text-wrap:balance } .cwp .full canvas.him { height:min(330px,40dvh) }
.cwp .gain { font-size:76px; line-height:1; font-weight:900; color:#a3141d } .cwp .face { width:150px; height:150px; flex:none } .cwp .end { flex:none; background:#fffaf0; padding:12px 16px calc(14px + env(safe-area-inset-bottom)); text-align:center } .cwp .end b { font-size:30px; line-height:1.1; font-weight:900; color:#a3141d; display:block } .cwp .end p { font-size:18px }
`);

// ---- drawing. A person is [x, y, hat, hat colour, top, pattern, item, eyes, skin, hair, hair colour, tash, trousers, arm]; feet at 0,0, 84 tall ----
const COL = ['#e5333b', '#ffd02e', '#2c6be0', '#1f9a50', '#ff93c4', '#ffffff', '#2a2c3d'], SKIN = ['#ffd9b8', '#f1b98a', '#c98a5a', '#8f5a38', '#5e3a26'], HAIR = ['#e8701a', '#3a2417', '#17151c', '#e9c65a', '#a9a9b5'], LEG = ['#41507a', '#6b4a35', '#4b5a4a', '#7a6f8f'];
const oval = (g, x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const box = (g, x, y, w, t, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, t, r); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const inked = g => { g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); };
const BODY = new Path2D('M-11-44Q0-48 11-44Q16-26 13-13Q0-9-13-13Q-16-26-11-44Z');
function hat(g, k, c) {
  g.fillStyle = c; g.beginPath();
  if (k === 1) { g.moveTo(-9, -66); g.lineTo(0, -83); g.lineTo(9, -66); g.closePath(); g.fill(); inked(g); oval(g, 0, -82, 3, 2.6, c === '#ffffff' ? '#e5333b' : '#ffffff'); }
  else if (k === 2) { g.roundRect(-9, -83, 18, 16, 2); g.fill(); inked(g); g.beginPath(); g.roundRect(-15, -69, 30, 4, 2); g.fill(); inked(g); }
  else if (k === 3) { g.arc(0, -66, 12.5, Math.PI, 0); g.closePath(); g.fill(); inked(g); g.beginPath(); g.roundRect(5, -69, 15, 4, 2); g.fill(); inked(g); }
  else if (k === 4) { [-12, -65, -13, -81, -6, -73, 0, -83, 6, -73, 13, -81, 12, -65].forEach((v, i, a) => i % 2 || g.lineTo(v, a[i + 1])); g.closePath(); g.fill(); inked(g); }
  else if (k === 5) { g.moveTo(-10, -68); g.quadraticCurveTo(-9, -83, -4, -81); g.quadraticCurveTo(0, -78, 4, -81); g.quadraticCurveTo(9, -83, 10, -68); g.closePath(); g.fill(); inked(g); g.beginPath(); g.moveTo(-20, -73); g.quadraticCurveTo(0, -61, 20, -73); g.quadraticCurveTo(14, -63, 0, -63); g.quadraticCurveTo(-14, -63, -20, -73); g.fill(); inked(g); }
  else if (k === 6) { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 6, -75, 3.7, 8.6, s * .16, 0, TAU); g.fillStyle = c; g.fill(); inked(g); oval(g, s * 6, -74, 1.5, 5.6, c === '#ff93c4' ? '#ffffff' : '#ff93c4', s * .16); } line(g, c, 3, -11, -66, 0, -69, 11, -66); }
}
function item(g, k) {                                        // in the right hand, at 17,-32
  if (k === 1) { line(g, INK, .9, 17, -32, 17, -56); g.beginPath(); g.ellipse(16.5, -64, 6.5, 8, 0, 0, TAU); g.fillStyle = '#ff7a1a'; g.fill(); inked(g); oval(g, 14.4, -67, 1.6, 2.4, '#ffd9b0'); }
  else if (k === 2) { g.beginPath(); g.moveTo(13, -40); g.lineTo(17, -28); g.lineTo(21, -40); g.closePath(); g.fillStyle = '#d9964a'; g.fill(); inked(g); g.beginPath(); g.arc(17, -43, 5, 0, TAU); g.fillStyle = '#ffc4dd'; g.fill(); inked(g); oval(g, 17, -48.5, 1.6, 1.6, '#e5333b'); }
  else if (k === 3) { g.fillStyle = '#ffd02e'; g.beginPath(); g.ellipse(16, -34, 6.5, 4.5, 0, 0, TAU); g.fill(); inked(g); g.beginPath(); g.arc(18, -41, 3.8, 0, TAU); g.fill(); inked(g); poly(g, '#ff7a1a', 20, -42, 24, -40.5, 20, -39); oval(g, 18.6, -42, .9, .9, INK); }
  else if (k === 4) { g.save(); g.translate(17, -38); g.rotate(.22); g.beginPath(); g.roundRect(-3.2, -17, 6.4, 32, 3.2); g.fillStyle = '#dc9a45'; g.fill(); inked(g); for (const y of [-10, -4, 2, 8]) line(g, '#ffe2ab', 1.5, -2, y + 1.5, 2, y - 1.5); g.restore(); }
  else if (k === 5) { g.beginPath(); g.moveTo(17, -26); g.lineTo(13, -20); g.lineTo(21, -20); g.closePath(); g.fillStyle = '#58b8c9'; g.fill(); inked(g); g.beginPath(); g.ellipse(17, -36, 4.6, 10.5, 0, 0, TAU); g.fillStyle = '#7fd6e4'; g.fill(); inked(g); oval(g, 18, -42, 1.2, 1.2, INK); }
}
function person(g, p, s = 1) {
  const [x, y, ht, hc, top, pat, it, eye, skin, hair, hairC, tash, leg, arm] = p, sk = SKIN[skin], hr = HAIR[hairC], c = COL[top], mark = [1, 4, 5].includes(top) ? '#2a2c3d' : '#ffffff';
  g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  oval(g, 0, 0, 16, 4, 'rgba(20,20,40,.22)');
  for (const q of [-1, 1]) { line(g, INK, 8.4, q * 6, -14, q * 6, -4); line(g, LEG[leg], 6, q * 6, -15, q * 6, -4); oval(g, q * 7.5, -1.8, 5, 2.6, INK); }
  if (hair === 1) box(g, -14, -62, 28, 25, hr, 8);
  const hand = (pts, hx, hy) => { line(g, INK, 7.4, ...pts); line(g, c, 5, ...pts); g.beginPath(); g.arc(hx, hy, 3.2, 0, TAU); g.fillStyle = sk; g.fill(); inked(g); };
  if (arm === 1) hand([-12, -39, -17, -50], -17, -53); else if (arm === 2) hand([-12, -39, -18, -32], -14, -27); else hand([-12, -39, -16, -26], -16, -22);
  g.fillStyle = c; g.fill(BODY);
  g.save(); g.clip(BODY);
  if (pat === 1) { g.fillStyle = mark; for (const v of [-38, -29, -20]) g.fillRect(-18, v, 36, 4); }
  else if (pat === 2) for (const [a, b] of [[-8, -37], [2, -38], [10, -33], [-4, -29], [-11, -25], [5, -24], [-2, -18], [11, -18], [-9, -15]]) oval(g, a, b, 2.5, 2.5, mark);
  else if (pat === 3) { g.fillStyle = mark; star(g, 0, -27, 10); g.fill(); }
  g.restore(); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(BODY);
  if (it) { line(g, INK, 7.4, 12, -39, 16, -33); line(g, c, 5, 12, -39, 16, -33); item(g, it); g.beginPath(); g.arc(17, -31, 3.2, 0, TAU); g.fillStyle = sk; g.fill(); inked(g); } else hand([12, -39, 16, -26], 16, -22);
  g.beginPath(); g.ellipse(0, -56, 13, 12.5, 0, 0, TAU); g.fillStyle = sk; g.fill(); inked(g);
  if (hair !== 3) { g.fillStyle = hr; g.beginPath(); g.arc(0, -57, 13.4, Math.PI * 1.02, -.06); g.quadraticCurveTo(6, -66, 0, -63); g.quadraticCurveTo(-7, -66, -13.2, -57); g.fill(); if (hair === 2) for (const q of [-1, 1]) oval(g, q * 13, -54, 4, 5, hr); }
  if (tash === 2) { g.fillStyle = hr; g.beginPath(); g.arc(0, -54, 12.6, .1, Math.PI - .1); g.quadraticCurveTo(0, -56, 12.4, -53); g.fill(); }
  if (eye === 1) { line(g, '#0b0c12', 2, -12, -59, 12, -59); box(g, -10.5, -61, 9, 6.6, '#0b0c12', 2.4); box(g, 1.5, -61, 9, 6.6, '#0b0c12', 2.4); }
  else if (eye === 2) { line(g, INK, 3, -12.5, -58, 12.5, -58); for (const q of [-5, 5]) { g.beginPath(); g.arc(q, -58, 5, 0, TAU); g.fillStyle = '#ffd02e'; g.fill(); inked(g); oval(g, q, -58, 1.7, 1.7, INK); } }
  else for (const q of [-5, 5]) { oval(g, q, -58, 2.6, 3, '#ffffff'); oval(g, q + .4, -57.6, 1.5, 1.8, INK); }
  if (tash === 1) { g.fillStyle = hr; g.beginPath(); g.moveTo(0, -52.5); g.bezierCurveTo(5, -55, 9, -48, 15, -53); g.bezierCurveTo(13, -44, 3, -45, 0, -49); g.bezierCurveTo(-3, -45, -13, -44, -15, -53); g.bezierCurveTo(-9, -48, -5, -55, 0, -52.5); g.fill(); g.lineWidth = .8; g.strokeStyle = INK; g.stroke(); }
  else if (tash === 0) { g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.arc(0, -51.5, 3.6, .3, 2.84); g.stroke(); }
  oval(g, 0, -54, 2.6, 2.2, mix(sk, '#e5333b', .32));
  if (ht) hat(g, ht, COL[hc]);
  g.restore();
}
function prop(g, kind, x, y, n) {                             // the sizes here match PROPS in crowd.py
  const c = ['#e5333b', '#2c6be0', '#1f9a50', '#8a4fd0'][n % 4], O = (...a) => { oval(g, ...a); inked(g); }, B = (...a) => { box(g, ...a); inked(g); }, P = (...a) => { poly(g, ...a); inked(g); };
  g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round'; g.textAlign = 'center'; oval(g, 0, -2, 44, 7, 'rgba(20,20,40,.18)');
  if (kind === 'umbrella') { line(g, '#7a5a3a', 5, 0, 0, 0, -100); for (let i = 0; i < 6; i++) { const a = Math.PI * (1 + i / 6), b = Math.PI * (1 + (i + 1) / 6); g.beginPath(); g.moveTo(0, -110); g.lineTo(54 * Math.cos(a), -58 + 50 * Math.sin(a)); g.arc(0, -58, 52, a, b); g.closePath(); g.fillStyle = i % 2 ? '#fff' : c; g.fill(); } g.beginPath(); g.arc(0, -58, 52, Math.PI, 0); g.closePath(); inked(g); }
  else if (kind === 'towel') { B(-46, -32, 92, 30, c, 4); for (let i = 0; i < 4; i++) g.fillRect(0, 0, 0, 0), box(g, -36 + i * 22, -31, 8, 28, '#ffffffaa'); O(-28, -18, 9, 9, '#f1b98a'); O(4, -15, 23, 9, '#f1b98a'); O(8, -15, 9, 9, '#ffd02e'); line(g, INK, 3, -34, -20, -23, -20); }
  else if (kind === 'castle') { B(-38, -30, 76, 28, '#e3b45f', 3); for (const q of [-30, 0, 30]) { B(q - 9, -46, 18, 40, '#edc274', 2); P(COL[(n + q / 30 + 7) % 4], q, -60, q + 11, -55, q, -50); } B(-6, -16, 12, 14, '#8a5f2b', 6); }
  else if (kind === 'duck') { O(-4, -22, 38, 21, '#ffd02e'); O(16, -54, 20, 19, '#ffd02e'); P('#ff7a1a', 32, -56, 45, -50, 32, -46); O(20, -58, 3, 4, INK); O(-12, -24, 17, 10, '#f0b400'); }
  else if (kind === 'cow') { for (const q of [-26, -14, 14, 26]) B(q - 4, -18, 8, 17, '#fff', 2); O(0, -32, 36, 18, '#fff'); oval(g, -12, -36, 11, 8, INK); oval(g, 14, -28, 9, 7, INK); O(34, -46, 12, 14, '#fff'); O(36, -38, 10, 6, '#ff93c4'); oval(g, 31, -50, 2, 2.5, INK); oval(g, 39, -50, 2, 2.5, INK); line(g, INK, 2, -35, -36, -44, -20); }
  else if (kind === 'stall') { B(-66, -48, 132, 46, '#b9773c', 3); line(g, '#7a4a20', 5, -64, -48, -64, -100, 64, -100, 64, -48); for (let i = 0; i < 9; i++) O(-54 + i * 13.5, -53, 8, 8, ['#ff7a1a', '#e5333b', '#7ec850', '#ffd02e'][(i + n) % 4]); for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(-62 + i * 15.5, -118); g.lineTo(-46.5 + i * 15.5, -118); g.lineTo(-54 + i * 18, -88); g.lineTo(-72 + i * 18, -88); g.closePath(); g.fillStyle = i % 2 ? '#fff' : c; g.fill(); inked(g); } }
  else if (kind === 'crates') { B(-36, -30, 36, 28, '#c98a4a', 2); B(1, -30, 34, 28, '#b9773c', 2); B(-18, -58, 36, 28, '#d79a58', 2); for (const [a, b] of [[-34, -16], [3, -16], [-16, -44]]) line(g, '#7a4a20', 2, a, b, a + 30, b); }
  else if (kind === 'speaker') { B(-36, -118, 72, 116, '#262a38', 5); for (const v of [-32, -80]) { O(0, v, 24, 23, '#4a5068'); O(0, v, 10, 10, '#12141c'); } O(0, -110, 5, 4, c); }
  else if (kind === 'loo') { B(-26, -102, 52, 100, '#2f9fd0', 5); B(-19, -86, 38, 82, '#7fd0ee', 3); B(-10, -78, 20, 9, '#1d5f80', 2); O(12, -42, 3, 3, '#fff'); g.fillStyle = '#fff'; g.font = '900 13px ui-rounded,system-ui'; g.fillText('LOO', 0, -90); }
  else if (kind === 'banana') { g.beginPath(); g.moveTo(-6, -118); g.quadraticCurveTo(44, -64, 4, -2); g.quadraticCurveTo(-16, 0, -22, -8); g.quadraticCurveTo(2, -62, -14, -114); g.closePath(); g.fillStyle = '#ffd92e'; g.fill(); inked(g); oval(g, 0, -76, 3, 4, INK); oval(g, 13, -76, 3, 4, INK); g.beginPath(); g.arc(7, -64, 7, .2, 2.9); g.stroke(); }
  else if (kind === 'burger') { B(-58, -62, 116, 52, c, 6); B(-44, -54, 60, 26, '#fff3d9', 3); O(-38, -8, 10, 8, INK); O(38, -8, 10, 8, INK); g.beginPath(); g.arc(0, -78, 26, Math.PI, 0); g.closePath(); g.fillStyle = '#e0a04c'; g.fill(); inked(g); B(-28, -79, 56, 6, '#7ec850', 3); B(-26, -74, 52, 8, '#6b3a1e', 3); B(-26, -67, 52, 7, '#e0a04c', 3); }
  else if (kind === 'pine') { B(-7, -16, 14, 15, '#7a4a20', 2); for (const [v, w] of [[-14, 44], [-46, 35], [-78, 25]]) { P('#1d7a52', -w, v, 0, v - 44, w, v); poly(g, '#fff', -w * .36, v - 28, 0, v - 44, w * .36, v - 28, 0, v - 23); } }
  else if (kind === 'igloo') { g.beginPath(); g.arc(0, -3, 60, Math.PI, 0); g.closePath(); g.save(); g.scale(1, 1.18); g.restore(); g.fillStyle = '#eaf6ff'; g.fill(); inked(g); line(g, '#9cc4dd', 2, -56, -22, 56, -22); line(g, '#9cc4dd', 2, -44, -42, 44, -42); for (const q of [-30, 30, 0]) line(g, '#9cc4dd', 2, q, -42, q, -60 + Math.abs(q) / 4); g.beginPath(); g.arc(0, -3, 22, Math.PI, 0); g.closePath(); g.fillStyle = '#27506e'; g.fill(); inked(g); }
  else if (kind === 'snowman') { O(0, -20, 26, 20, '#fff'); O(0, -50, 19, 16, '#fff'); O(0, -72, 14, 12, '#fff'); poly(g, '#ff7a1a', 0, -73, 17, -70, 0, -68); oval(g, -5, -76, 2, 2, INK); oval(g, 5, -76, 2, 2, INK); line(g, c, 5, -13, -61, 13, -61); for (const v of [-52, -44, -26]) oval(g, 0, v, 2, 2, INK); }
  else if (kind === 'tub') { B(-56, -36, 112, 34, '#a8683a', 8); O(0, -36, 56, 11, '#6fd0ee'); for (const q of [-26, 24]) { O(q, -46, 12, 12, SKIN[(n + q + 26) % 3]); box(g, q - 8, -50, 16, 5, INK, 2); } }
  else if (kind === 'tent') { P('#fff', -70, -4, -70, -62, 70, -62, 70, -4); for (let i = 0; i < 4; i++) box(g, -70 + i * 40, -62, 20, 58, c); P(c, -74, -60, 0, -118, 74, -60); poly(g, '#fff', -34, -60, 0, -118, -12, -60); poly(g, '#fff', 34, -60, 0, -118, 12, -60); P(INK, -14, -4, 0, -44, 14, -4); P('#ffd02e', 0, -129, 17, -123, 0, -117); }
  g.restore();
}
const GROUND = {beach: ['#f7dc9a', '#e8c274'], market: ['#e3cdb0', '#cfb28d'], concert: ['#8fc46a', '#76ad55'], snow: ['#f3f8fd', '#d3e3f0'], fair: ['#a5d477', '#8bc05e']};
function backdrop(g, place) {
  const r = i => ((Math.sin(i * 91.7) * 9371.3) % 1 + 1) % 1, [a, b] = GROUND[place], T = 172;
  const sky = g.createLinearGradient(0, 0, 0, T); for (const [i, c] of (place === 'concert' ? ['#2a1a5e', '#c2417a'] : ['#6cc7f2', '#d9f2fb']).entries()) sky.addColorStop(i, c); g.fillStyle = sky; g.fillRect(0, 0, W, T + 4); g.fillStyle = a; g.fillRect(0, T, W, H - T);
  for (let i = 0; i < 420; i++) oval(g, r(i) * W, T + 14 + r(i + 500) * (H - T), 3 + r(i + 900) * 9, 2 + r(i + 900) * 2, b);
  const cloud = (x, y) => { for (const [q, w] of [[-26, 18], [0, 27], [28, 20]]) oval(g, x + q, y, w, w * .7, '#ffffffdd'); };
  if (place !== 'concert') { oval(g, 1420, 48, 30, 30, '#ffe06a'); cloud(220, 44); cloud(760, 34); cloud(1180, 60); }
  if (place === 'beach') { g.fillStyle = '#2f9fd8'; g.fillRect(0, 88, W, 86); for (let i = 0; i < 60; i++) line(g, '#8fd8f2', 2.5, r(i) * W, 98 + r(i + 70) * 66, r(i) * W + 22, 98 + r(i + 70) * 66); for (const [x, c] of [[330, '#e5333b'], [980, '#fff']]) { poly(g, '#7a4a20', x - 34, 104, x + 34, 104, x + 22, 120, x - 22, 120); poly(g, c, x, 40, x, 98, x + 32, 98); } poly(g, '#5b6670', 640, 136, 662, 104, 672, 136); oval(g, 1300, 124, 26, 9, '#ff93c4'); oval(g, 1300, 118, 8, 8, '#f1b98a'); line(g, '#fff', 7, 0, T, W, T); }
  else if (place === 'market') for (let i = 0; i < 11; i++) { const x = i * 148 - 14, t = 34 + r(i) * 44, c = ['#f2b28a', '#f7d774', '#9cc9b0', '#e88f86', '#a9b8e0'][i % 5]; box(g, x, t, 144, T - t + 2, c); poly(g, '#a3492f', x - 5, t, x + 72, t - 32, x + 149, t); for (const q of [22, 62, 102]) { box(g, x + q, t + 22, 22, 28, '#4b6a86', 3); box(g, x + q - 3, t + 50, 28, 6, '#1f9a50', 2); } box(g, x + 56, T - 42, 30, 44, '#6b4a35', 4); }
  else if (place === 'concert') { box(g, 380, 34, 840, 142, '#1b1530', 6); for (let i = 0; i < 9; i++) { const x = 420 + i * 95; g.globalAlpha = .28; poly(g, COL[i % 5], x, 36, x - 60, 172, x + 60, 172); g.globalAlpha = 1; oval(g, x, 38, 11, 9, COL[i % 5]); } g.fillStyle = '#ffd02e'; g.font = '900 34px ui-rounded,system-ui'; g.textAlign = 'center'; g.fillText('THE SOGGY BISCUITS', 800, 84); for (const [i, x] of [620, 800, 980].entries()) { person(g, [x, 168, [5, 6, 2][i], 1, i + 1, 3, 0, 1, i, 1, 1, 0, 0, 1], .9); line(g, '#e5333b', 7, x - 12, 136, x + 34, 118); oval(g, x - 6, 136, 13, 10, '#e5333b'); } box(g, 380, 164, 840, 12, '#4a3a70'); }
  else if (place === 'snow') { for (let i = 0; i < 8; i++) { const x = i * 220 + 30, t = 30 + r(i) * 50; poly(g, '#8ba6c6', x - 170, T + 2, x, t, x + 170, T + 2); poly(g, '#fff', x - 50, t + 40, x, t, x + 50, t + 40, x + 18, t + 32, x, t + 50, x - 20, t + 32); } line(g, INK, 2, 0, 60, W, 96); for (const x of [260, 640, 1040, 1400]) { line(g, INK, 2, x, 60 + x * .0225, x, 88 + x * .0225); box(g, x - 16, 88 + x * .0225, 32, 14, '#e5333b', 4); } }
  else { for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; line(g, '#8a4fd0', 3, 300, 92, 300 + 76 * Math.cos(q), 92 + 76 * Math.sin(q)); } g.beginPath(); g.arc(300, 92, 76, 0, TAU); g.lineWidth = 6; g.strokeStyle = '#8a4fd0'; g.stroke(); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; box(g, 290 + 76 * Math.cos(q), 84 + 76 * Math.sin(q), 20, 17, COL[i % 5], 5); } const rail = q => 100 + 52 * Math.sin(q / 88); for (let x = 640; x < 1580; x += 26) line(g, '#fff', 3, x, rail(x), x, T); g.lineWidth = 7; g.strokeStyle = '#e5333b'; g.beginPath(); for (let x = 630; x < 1590; x += 10) g.lineTo(x, rail(x)); g.stroke(); for (let i = 0; i < 4; i++) box(g, 980 + i * 34, rail(996 + i * 34) - 24, 30, 20, COL[i + 1], 6); }
}
function paintScene(sc, sharp) {                              // the whole crowd, once, on a sheet we can then zoom about
  const c = h('canvas'), g = c.getContext('2d'); c.width = W * sharp; c.height = H * sharp; g.scale(sharp, sharp); backdrop(g, sc.place);
  const all = [...sc.props.map((p, i) => [p[2], () => prop(g, ...p, i)]), ...sc.folk.map(p => [p[1], () => person(g, p, sc.size)])].sort((a, b) => a[0] - b[0]); for (const a of all) a[1](); return c;
}
function portrait(look, cls = 'him') { const c = h('canvas', cls), g = c.getContext('2d'); c.width = 400; c.height = 720; oval(g, 200, 672, 150, 26, '#0000001a'); person(g, [200, 676, ...look], 7.6); return c; }
/** Fetch a crowd, trying until it arrives: a phone on a slow link must not be left with nothing. */
function fetcher(sharp, ready) {
  let id = null, timer = 0;
  const go = async () => { const want = id; try { const r = await fetch('/art/' + want), sc = await r.json(); if (id !== want) return; if (sc.folk) { ready(sc, paintScene(sc, sharp)); return; } } catch {} if (id === want) timer = setTimeout(go, 900); };
  return {want(n) { if (n === id) return; id = n; clearTimeout(timer); go(); }, stop() { id = null; clearTimeout(timer); }};
}
const list = ws => h('ul', '', ...ws.map(w => h('li', '', w)));

export function screen(root, api) {
  root.className = 'crw'; const pic = h('div', 'pic'), {g, fit} = canvas(pic, 1.5), poster = h('div', 'poster'), side = h('div', 'side'), clock = dial('clock'), rd = h('div', 'rd'), card = h('div', 'card'), tip = h('div', 'tip'), bar = h('div'), fx = sfx(api);
  side.append(rd, card, clock.el, tip); pic.append(poster); root.append(pic, side, bar);
  let S = null, sheet = null, sc = null, misses = [], zoom = 0, last = 0, paper = () => {};
  const get = fetcher(1.6, (scene, picture) => { sc = scene; sheet = picture; });
  const stop = loop((T, dt) => {
    const [w, t] = fit(); if (!S) return; const k = w / W; g.clearRect(0, 0, w, t);
    if (!sheet) return;
    const spot = S.phase === 'reveal' && S.spot; zoom = spot ? Math.min(1, zoom + dt / 1.6) : 0; const e = calm && spot ? 1 : ease.inOut(zoom), z = 1 + 1.5 * e, mid = 40 * (sc?.size || 1);
    const cx = spot ? clamp(spot[0], W / 2 / z, W - W / 2 / z) : 0, cy = spot ? clamp(spot[1] - mid, H / 2 / z, H - H / 2 / z) : 0;
    g.save(); g.scale(k, k); if (spot) { g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-(W / 2 + (cx - W / 2) * e), -(H / 2 + (cy - H / 2) * e)); }
    g.drawImage(sheet, 0, 0, W, H);
    if (spot) {
      const x = spot[0], y = spot[1] - mid, r = (1 - e) * 900 + 74; g.beginPath(); g.rect(-9, -9, W + 18, H + 18); g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2, true); g.closePath(); g.fillStyle = `rgba(20,10,40,${.62 * e})`; g.fill(); g.lineWidth = 6; g.strokeStyle = '#ffd34d'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    } else for (const m of misses) { m.t += dt; const a = clamp(4 - m.t), s = 15 * (calm ? 1 : ease.back(m.t * 4)); g.globalAlpha = a; oval(g, m.x, m.y, s + 6, s + 6, '#fff'); oval(g, m.x, m.y, s + 2, s + 2, m.c); g.lineCap = 'round'; line(g, '#fff', 5, m.x - s * .5, m.y - s * .5, m.x + s * .5, m.y + s * .5); line(g, '#fff', 5, m.x + s * .5, m.y - s * .5, m.x - s * .5, m.y + s * .5); g.globalAlpha = 1; }
    misses = misses.filter(m => m.t < 4); g.restore();
  });
  return {
    update(s) {
      if (S?.scene !== s.scene) { sheet = sc = null; misses = []; get.want(s.scene); } S = s;
      poster.hidden = s.phase !== 'look'; side.style.visibility = s.phase === 'look' ? 'hidden' : '';
      pic.style.right = s.phase === 'look' ? '2.2vw' : ''; pic.style.aspectRatio = s.phase === 'look' ? 'auto' : '';
      if (changed(poster, [s.scene])) poster.replaceChildren(portrait(s.look), h('div', '', h('small', '', `Round ${s.round} of ${s.rounds}: ${s.place}`), h('h1', '', 'Find Fenwick'), list(s.words), h('p', '', 'His cousins have the same moustache. Check everything!')));
      const end = s.phase === 'reveal'; rd.textContent = `Round ${s.round} of ${s.rounds}`;
      if (changed(card, [s.scene, end, s.gain])) {
        const rows = s.ps.filter(p => s.gain[p.id]).sort((a, b) => s.gain[b.id] - s.gain[a.id]);
        card.replaceChildren(...(end ? [h('h2', '', rows.length ? 'There he is!' : 'Nobody found him!'), portrait(s.look), h('ul', 'gains', ...rows.slice(0, 8).map(p => h('li', '', h('i', '', badge(p.c, 48, {mood: 'happy'})), h('b', '', p.n), `+${s.gain[p.id]}`)))] : [h('h2', '', 'Find Fenwick'), portrait(s.look), list(s.words)]));
        card.querySelector('canvas.him').style.height = end && rows.length > 4 ? '18vh' : '';
      }
      clock.set(s.phase === 'hunt' ? s.timer : null); if (s.phase === 'hunt' && s.timer !== last && s.timer <= 10) fx.tick(s.timer <= 5 ? 1 : 0); last = s.timer;
      const n = Object.keys(s.found).length; tip.textContent = end ? '' : n ? `${n} of ${s.ps.length} found him` : 'Search on your phone. Tap him first!';
      strip(bar, s.ps, p => p.id in s.found ? `${s.found[p.id]}s` : s.locked.includes(p.id) ? 'oops' : '', p => p.id in s.found, {mood: p => p.id in s.found ? 'happy' : s.locked.includes(p.id) ? 'dizzy' : p.on ? 'ok' : 'sleepy'});
    },
    event(e) {
      const p = S?.ps.find(q => q.id === e.id);
      if (e.k === 'miss') { misses.push({x: e.x, y: e.y, c: p?.c || '#c4262e', t: 0}); api.tone(240, 150, .16, 'square', .06); }
      else if (e.k === 'found') { fx.ding(); flash(root, '#ffd34d', .3); if (p) banner(root, `${p.n} found him!`, {sub: e.first ? 'First! +100 bonus' : '', color: '#ffd34d', ms: 1500}); }
      else if (e.k === 'hurry') { fx.riser(); banner(root, '15 seconds!', {sub: p ? `${p.n} is the last one looking` : '', ms: 1800}); }
      else if (e.k === 'go') { fx.whoosh(); banner(root, 'Go!', {ms: 900}); } else if (e.k === 'look') fx.page();
      else if (e.k === 'reveal') { if (e.ok) { fx.win(); paper = confetti(root, {n: 90}); } else fx.lose(); }
    }, stop() { stop(); get.stop(); paper(); S = sheet = null; }};
}

export function phone(root, api) {
  const el = h('div', 'cwp'), top = h('div', 'top'), clk = h('div', 'clk'), who = h('div'), map = h('div', 'map'), msg = h('div', 'msg'), lock = h('div', 'lock'), full = h('div', 'full'), end = h('div', 'end'); who.style.cssText = 'display:flex;align-items:center;gap:6px;flex:1;min-width:0';
  const btn = (t, label, f) => { const b = h('button', '', t); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = f; return b; };
  const {c: cv, g, fit} = canvas(map, 2.5); msg.setAttribute('role', 'status'); top.append(who, clk); map.append(msg, h('div', 'zoom', btn('+', 'Zoom in', () => zoomBy(1.7)), btn('−', 'Zoom out', () => zoomBy(1 / 1.7))), lock); el.append(top, map, full, end); root.append(el); press(el);
  let S = null, sheet = null, sc = null, z = 1, x = 0, y = 0, w = 0, t = 0, dirty = true, placed = false, glide = null, marks = [], hint = '', lockEnd = 0, taps = 0, pending = 0;
  // z: phone points per scene unit. x, y: the scene point in the middle of the view.
  const least = () => Math.min(w / W, t / H), most = () => 150 / (84 * sc.size);
  const tidy = () => { z = clamp(z, least(), most()); const a = w / 2 / z, b = t / 2 / z; x = a * 2 >= W ? W / 2 : clamp(x, a, W - a); y = b * 2 >= H ? H / 2 : clamp(y, b, H - b); dirty = true; };
  const toScene = (px, py) => [x + (px - w / 2) / z, y + (py - t / 2) / z];
  const zoomAt = (k, px, py) => { const [a, b] = toScene(px, py); z = clamp(z * k, least(), most()); x = a - (px - w / 2) / z; y = b - (py - t / 2) / z; tidy(); };
  const fly = (tx, ty, tz) => { glide = {x, y, z, tx, ty, tz: clamp(tz, least(), most()), t: calm ? 1 : 0}; dirty = true; };
  function zoomBy(k) { if (sc) fly(x, y, (glide?.tz ?? z) * k); }
  const get = fetcher(2, (scene, picture) => { sc = scene; sheet = picture; placed = false; dirty = true; msg._sig = ''; });
  const fingers = new Map(); let tap = null;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, at(e)); glide = null; tap = fingers.size === 1 ? {p: at(e), t: performance.now()} : null; };
  cv.onpointermove = e => {
    const was = fingers.get(e.pointerId); if (!was || !sc) return; const now = at(e);
    if (tap && Math.hypot(now[0] - tap.p[0], now[1] - tap.p[1]) < 9) return; tap = null;
    if (fingers.size === 1) { x -= (now[0] - was[0]) / z; y -= (now[1] - was[1]) / z; tidy(); }
    else { const o = [...fingers].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(was[0] - o[0], was[1] - o[1]), d1 = Math.hypot(now[0] - o[0], now[1] - o[1]), m0 = [(was[0] + o[0]) / 2, (was[1] + o[1]) / 2], m1 = [(now[0] + o[0]) / 2, (now[1] + o[1]) / 2]; x -= (m1[0] - m0[0]) / z; y -= (m1[1] - m0[1]) / z; zoomAt(d1 / Math.max(20, d0), ...m1); }
    fingers.set(e.pointerId, now);
  };
  cv.onpointerup = e => { fingers.delete(e.pointerId); if (tap && performance.now() - tap.t < 600) poke(...tap.p); tap = null; };
  cv.onpointercancel = cv.onlostpointercapture = e => { fingers.delete(e.pointerId); tap = null; };
  cv.onwheel = e => { e.preventDefault(); if (sc) zoomAt(Math.exp(-e.deltaY / 300), ...at(e)); };
  function poke(px, py) {
    if (!sc || S?.phase !== 'hunt' || S.got != null || performance.now() < lockEnd) return;
    const [a, b] = toScene(px, py).map(Math.round); if (a < 0 || a > W || b < 0 || b > H) return;
    if (84 * sc.size * z < 40) { fly(a, b, 62 / (84 * sc.size)); hint = 'Now tap him'; say(); return; }     // too small to aim at: go closer first
    if (performance.now() - pending < 700) return; pending = performance.now();
    marks.push({x: a, y: b, t: 0}); dirty = true; api.send({t: 'tap', x: a, y: b, n: S.round});
  }
  const say = () => { const v = sc ? hint : 'Loading the crowd…'; if (!changed(msg, [v, taps])) return; msg.replaceChildren(...(v ? [h('span', '', v)] : [])); if (v && sc) msg.firstChild.animate([{opacity: 1}, {opacity: 1, offset: .85}, {opacity: 0}], {duration: 4500, fill: 'forwards'}); };
  const stop = loop((T, dt) => {
    if (map.hidden) return; const was = [w, t]; [w, t] = fit(); if (was[0] !== w || was[1] !== t) dirty = true;
    const left = Math.ceil((lockEnd - performance.now()) / 1000); lock.hidden = !(left > 0) || S?.phase !== 'hunt'; if (!lock.hidden && changed(lock, [left, S.note])) lock.replaceChildren(S.note, h('b', '', left), 'Wait a moment');
    if (!sheet || !w) return;
    if (!placed) { placed = true; z = Math.max(t / H, 54 / (84 * sc.size)); x = W / 2; y = H / 2; tidy(); if (S?.spot) fly(S.spot[0], S.spot[1] - 42 * sc.size, 110 / (84 * sc.size)); }
    if (glide) { const q = glide; q.t = Math.min(1, q.t + dt / .35); const e = ease.inOut(q.t); z = q.z * (q.tz / q.z) ** e; const f = Math.abs(q.tz - q.z) < 1e-6 ? e : (1 / q.z - 1 / z) / (1 / q.z - 1 / q.tz); x = q.x + (q.tx - q.x) * f; y = q.y + (q.ty - q.y) * f; if (q.t >= 1) glide = null; tidy(); }
    if (!dirty && !marks.length) return; dirty = false; g.fillStyle = '#d98a2c'; g.fillRect(0, 0, w, t);
    g.save(); g.translate(w / 2, t / 2); g.scale(z, z); g.translate(-x, -y); g.drawImage(sheet, 0, 0, W, H);
    for (const m of marks) { m.t += dt; g.globalAlpha = clamp(1.2 - m.t); g.strokeStyle = '#fff'; g.lineWidth = 5 / z; g.beginPath(); g.arc(m.x, m.y, (14 + 16 * m.t) / z, 0, TAU); g.stroke(); g.globalAlpha = 1; } if (marks.length) dirty = true; marks = marks.filter(m => m.t < 1.2);
    if (S?.spot) { g.strokeStyle = '#c4262e'; g.lineWidth = 6 / z; g.beginPath(); g.arc(S.spot[0], S.spot[1] - 42 * sc.size, 56 * sc.size, 0, TAU); g.stroke(); }
    g.restore();
  });
  return {
    update(s) {
      const was = S; S = s; if (was?.scene !== s.scene) { sheet = sc = null; marks = []; hint = 'Drag to look around, pinch to zoom'; lockEnd = 0; taps = s.taps; fingers.clear(); tap = glide = null; get.want(s.scene); }
      const hunt = s.phase === 'hunt', got = s.got != null, over = s.phase === 'reveal';
      if (s.taps !== taps) { taps = s.taps; pending = 0; if (s.note) hint = s.note; } if (s.lock > 0) { const e = performance.now() + s.lock * 1000; if (!lockEnd || Math.abs(e - lockEnd) > 600) lockEnd = e; } else lockEnd = 0;
      top.hidden = !hunt || got; map.hidden = !(hunt && !got || over); full.hidden = !map.hidden; end.hidden = !over;
      if (over) hint = ''; if (hunt && was?.phase !== 'hunt') msg._sig = ''; say(); clk.textContent = s.timer; clk.classList.toggle('hot', s.timer <= 10); map.querySelector('.zoom').hidden = over;
      if (changed(who, s.scene)) who.replaceChildren(portrait(s.look), list(s.words));
      if (over && was?.phase !== 'reveal' && sc && placed) fly(s.spot[0], s.spot[1] - 42 * sc.size, 110 / (84 * sc.size)); if (was?.phase !== s.phase) dirty = true;
      if (!full.hidden && changed(full, [s.scene, s.phase, got, s.left])) full.replaceChildren(...(got ? [h('h2', '', s.rank === 1 ? 'You found him first!' : 'You found him!'), h('div', 'gain', '+' + s.gain), h('p', '', `It took you ${s.got} seconds.`), h('div', 'face', badge(s.color, 150, {mood: 'happy'})), h('p', '', s.left ? `Shh. ${s.left === 1 ? 'One person is' : s.left + ' people are'} still looking.` : 'Everyone has him!')]
        : [h('h2', '', 'This is Fenwick'), portrait(s.look), list(s.words), h('p', '', 'He’s about to vanish into the crowd. Get ready!')]));
      if (over && changed(end, [s.scene, s.gain, s.score])) end.replaceChildren(h('b', '', got ? `+${s.gain}` : 'There he was!'), h('p', '', `${s.score} points in total`));
    }, event() {}, stop() { stop(); get.stop(); S = sheet = sc = null; fingers.clear(); }};
}
