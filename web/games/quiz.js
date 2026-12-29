// Hot Seat: a 1970s TV studio, drawn in code. The canvas holds the set and the cast; the words are ordinary DOM on top.
import {h, css, changed, loop} from '/lib.js';

const FONT = 'Superclarendon,Rockwell,"Cooper Black","Roboto Slab",Georgia,serif';
const INK = '#2b1210', CREAM = '#fbf0d8', GOLD = '#f2b134', RED = '#d9432f', TEAL = '#147d78', BLUE = '#2c5aa0', ORANGE = '#ef7b3a';
const SLABS = [RED, TEAL, GOLD, BLUE];
const LETTERS = 'ABCD';

css('quiz', `
.hot { background:${INK}; color:${CREAM}; font-family:${FONT}; font-weight:900 }
.hot canvas { position:absolute; inset:0; width:100%; height:100% }
.hot .logo { position:absolute; left:3vw; top:2.6vh; font-size:4vw; line-height:.86; letter-spacing:-.03em; color:${GOLD}; text-shadow:.25vw .25vw 0 ${RED}, .5vw .5vw 0 ${INK}; transform:rotate(-3deg) }
.hot .count { position:absolute; left:27vw; top:5.2vh; font-size:1.7vw; color:${CREAM}; background:${INK}; padding:.5vw 1.1vw; border-radius:99px }
.hot .panel { position:absolute; left:28vw; right:4.6vw; top:16.5vh; height:19vh; background:${CREAM}; color:${INK}; border-radius:1.2vw; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0 2vw; gap:.7vh; overflow:hidden }
.hot .wide .panel { left:4.6vw }
.hot .panel .do { font-size:1.6vw; line-height:1.2; color:${RED}; text-wrap:balance }
.hot .panel .q { font-size:2.9vw; line-height:1.1; text-wrap:balance; overflow-wrap:anywhere } .hot .panel .q.long { font-size:2.35vw } .hot .panel .q.small { font-size:1.9vw }
.hot .panel .quote { font-size:3.3vw; line-height:1.05; text-wrap:balance; overflow-wrap:anywhere; color:${TEAL} } .hot .panel .quote.long { font-size:2.5vw }
.hot .area { position:absolute; left:27vw; right:3.6vw; top:42.3vh; height:23vh } .hot .wide .area { left:3.6vw }
.hot .opts { height:100%; display:grid; grid-template-columns:1fr 1fr; grid-auto-rows:1fr; gap:1.2vh 1vw }
.hot .slab { position:relative; border-radius:1vw; display:flex; align-items:center; gap:1.1vw; padding:0 1.4vw; font-size:1.9vw; line-height:1.1; color:#fff; box-shadow:0 .7vh 0 #0006; overflow-wrap:anywhere; min-width:0 }
.hot .slab > b { flex:none; width:3.4vw; height:3.4vw; border-radius:50%; background:#0004; display:grid; place-items:center; font-size:1.9vw } .hot .slab.d { color:${INK} } .hot .slab.d > b { background:#0002 }
.hot .slab span { min-width:0 } .hot .opts .slab:nth-child(3):last-child { grid-column:span 2; width:calc(50% - .5vw); justify-self:center }
.hot .in > * { animation:hs-in .45s cubic-bezier(.2,1.5,.4,1) backwards } .hot .in > :nth-child(2) { animation-delay:.08s } .hot .in > :nth-child(3) { animation-delay:.16s } .hot .in > :nth-child(4) { animation-delay:.24s } .hot .in > :nth-child(n+5) { animation-delay:.32s }
@keyframes hs-in { from { transform:translateY(5vh) scale(.8); opacity:0 } }
.hot .slab.out { animation:hs-out .4s ease-in forwards } @keyframes hs-out { to { transform:translateY(1.2vh) rotate(-1.2deg) scale(.93); opacity:.2 } }
.hot .slab.win { animation:hs-win .7s cubic-bezier(.2,1.8,.4,1) both; outline:.5vw solid ${CREAM}; z-index:2 } @keyframes hs-win { 0% { transform:none } 40% { transform:scale(1.1) } 100% { transform:scale(1.04) } }
.hot .hushed .area { animation:hs-hush .4s ease-in-out infinite alternate } @keyframes hs-hush { from { opacity:.8 } to { opacity:.6 } }
.hot .big { height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:1vh; font-size:5.4vw; line-height:1; color:${CREAM}; text-shadow:.3vw .3vw 0 ${INK} } .hot .big small { font-size:2vw; line-height:1.25; text-shadow:none; background:${INK}; border-radius:.8vw; padding:.8vh 1.2vw; text-wrap:balance; max-width:58vw } .hot .big em { font-style:normal; color:${GOLD} }
.hot .rail { position:absolute; left:4vw; right:4vw; top:54%; height:1.1vh; border-radius:9px; background:${CREAM} }
.hot .ends { position:absolute; top:68%; font-size:1.6vw; background:${INK}; padding:.2vh .8vw; border-radius:9px; transform:translateX(-50%) }
.hot .pin { position:absolute; bottom:52%; transform:translateX(-50%); display:flex; flex-direction:column; align-items:center; font-size:1.6vw; line-height:1; transition:left 1s cubic-bezier(.3,1.2,.4,1) } .hot .pin b { background:var(--c); color:#fff; padding:.55vh .7vw; border-radius:.6vw; border:.2vw solid ${CREAM}; text-shadow:0 1px 2px #000a } .hot .pin i { width:.35vw; background:${CREAM}; height:var(--h) }
.hot .truth { position:absolute; top:58%; transform:translateX(-50%); background:${GOLD}; color:${INK}; font-size:3vw; line-height:1; padding:.8vh 1.2vw; border-radius:.8vw; animation:hs-in .5s cubic-bezier(.2,1.8,.4,1) 1s backwards; white-space:nowrap; z-index:2 }
.hot .cards { height:100%; display:grid; grid-template-columns:repeat(6,1fr); grid-auto-rows:1fr; gap:1.2vh 1vw } .hot .cards .slab { grid-column:span 2; background:${CREAM}; color:${INK}; transition:background .3s, color .3s; gap:.9vw; font-size:1.8vw; padding:0 1vw } .hot .cards .slab > b { background:${INK}; color:${CREAM}; width:2.8vw; height:2.8vw; font-size:1.5vw } .hot .cards .slab small { display:block; font-size:1.7vw; margin-top:.5vh }
.hot .cards .slab.open { background:${GOLD}; animation:hs-win .6s cubic-bezier(.2,1.8,.4,1) } .hot .cards.n5 .slab:nth-child(4), .hot .cards.n4 .slab, .hot .cards.n2 .slab { grid-column:span 3 } .hot .cards.n5 .slab:nth-child(5) { grid-column:span 3 }
@media (prefers-reduced-motion: reduce) { .hot *, .hot .hushed .area { animation-duration:.01s !important; animation-iteration-count:1 !important } }

.hotp { position:fixed; left:0; right:0; top:0; height:100%; overflow:auto; background:#4a1a14; color:${CREAM}; padding:max(12px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom)); display:flex; flex-direction:column; gap:12px; font-family:${FONT}; font-weight:900; overscroll-behavior:contain }
.hotp * { flex-shrink:0 } .hotp .top { display:flex; align-items:center; gap:10px; font-size:16px; min-height:34px } .hotp .top .l { flex:1; min-width:0 } .hotp .clk { font-size:24px; font-variant-numeric:tabular-nums; background:${INK}; border-radius:99px; padding:3px 14px; min-width:62px; text-align:center } .hotp .clk.hot { background:${RED} } .hotp .clk:empty { visibility:hidden }
.hotp .dots { display:flex; gap:5px } .hotp .dots i { flex:1; height:7px; border-radius:9px; background:#0005 } .hotp .dots i.on { background:${GOLD} } .hotp .dots i.now { background:${CREAM} }
.hotp h2 { font-size:25px; line-height:1.15; text-wrap:balance; overflow-wrap:anywhere } .hotp h2.m { font-size:21px } .hotp p { font-size:17px; line-height:1.35; font-family:ui-rounded,"SF Pro Rounded",system-ui,sans-serif; font-weight:700 } .hotp .note { color:${GOLD}; min-height:1.3em } .hotp .note:empty { display:none }
.hotp button { font:inherit; font-size:20px; line-height:1.15; padding:14px; border:0; border-radius:14px; color:${INK}; background:${GOLD}; min-height:52px; overflow-wrap:anywhere; touch-action:manipulation } .hotp button:active { transform:scale(.97) } .hotp button:disabled { opacity:.45 } .hotp button:focus-visible { outline:4px solid ${CREAM} }
.hotp .plain { background:#0004; color:${CREAM}; font-size:16px; padding:10px 12px; min-height:46px } .hotp .row { display:flex; gap:10px } .hotp .row > * { flex:1 }
.hotp .opt { color:#fff; text-align:left; display:flex; align-items:center; gap:12px; min-height:70px; padding:12px 14px } .hotp .opt.d { color:${INK} } .hotp .opt b { flex:none; width:36px; height:36px; border-radius:50%; background:#0003; display:grid; place-items:center } .hotp .opt span { min-width:0; flex-shrink:1 } .hotp .opt.off { opacity:.3 } .hotp .opt.on { outline:5px solid ${CREAM} } .hotp .opt:disabled:not(.off) { opacity:1 }
.hotp input:not([type=range]), .hotp textarea { font:700 20px/1.3 ui-rounded,"SF Pro Rounded",system-ui,sans-serif; width:100%; padding:12px 14px; border:0; border-radius:12px; background:${CREAM}; color:${INK}; -webkit-user-select:text; user-select:text; resize:none; display:block } .hotp input:focus, .hotp textarea:focus { outline:4px solid ${GOLD} } .hotp ::placeholder { color:#7d5f52 }
.hotp .names { display:grid; grid-template-columns:1fr 1fr; gap:10px } .hotp .names button { background:${CREAM}; display:flex; align-items:center; gap:9px; min-height:62px; text-align:left; min-width:0 } .hotp .names i, .hotp .chips i { width:20px; height:20px; border-radius:50%; flex:none; border:2px solid ${INK} } .hotp .names button.on { background:${GOLD}; outline:5px solid ${CREAM} } .hotp .names span { flex-shrink:1; min-width:0 }
.hotp .num { text-align:center; font-size:68px; line-height:1; font-variant-numeric:tabular-nums } .hotp .num small { font-size:20px; margin-left:8px } .hotp .slide { display:flex; align-items:center; gap:12px } .hotp .slide button { width:56px; height:56px; padding:0; font-size:30px } .hotp input[type=range] { flex:1; min-width:0; height:56px; -webkit-appearance:none; appearance:none; background:linear-gradient(${INK},${INK}) center/100% 12px no-repeat; border-radius:9px; padding:0; width:auto } .hotp input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:42px; height:42px; border-radius:50%; background:${GOLD}; border:4px solid ${CREAM} } .hotp input[type=range]::-moz-range-thumb { width:36px; height:36px; border-radius:50%; background:${GOLD}; border:4px solid ${CREAM} }
.hotp .ideas { display:flex; flex-direction:column; gap:8px } .hotp .ideas button { background:#0004; color:${CREAM}; font-size:17px; text-align:left; min-height:48px; padding:10px 14px }
.hotp .mid { flex:1 0 auto; display:flex; flex-direction:column; justify-content:center; text-align:center; gap:12px; align-items:center } .hotp .mid h2 { font-size:32px } .hotp .pts { font-size:74px; line-height:1; color:${GOLD} } .hotp .quote { font-size:23px; line-height:1.2; background:${CREAM}; color:${TEAL}; padding:14px 16px; border-radius:14px; overflow-wrap:anywhere; text-align:center }
.hotp.good { background:#0f5e5a } .hotp.bad { background:${INK} }
.hotp .ans { background:#0003; border-radius:14px; padding:12px; display:flex; flex-direction:column; gap:9px; font-size:19px; line-height:1.2; overflow-wrap:anywhere } .hotp .chips { display:flex; flex-wrap:wrap; gap:7px } .hotp .chips button { display:flex; align-items:center; gap:6px; font-size:16px; min-height:44px; padding:6px 11px; background:${CREAM} } .hotp .chips button.on { background:${GOLD}; outline:3px solid ${CREAM} } .hotp .chips button.used { opacity:.45 } .hotp .chips i { width:15px; height:15px }
.hotp .stick { position:sticky; bottom:0; box-shadow:0 0 0 6px #4a1a14 }
`);

const DO = {
  choice: s => `Guess what ${s.asker} said`, own: s => `${s.asker} wrote this one`, live: s => `${s.asker} is answering live, right now`,
  number: () => 'Closest guess wins', who: () => 'Who said this?', pair: () => 'Exactly two of us said this. Which two?', count: s => `Out of ${s.hi} answers, how many of us said this?`,
};
const place = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');

// ============================================================ the cast
const shade = (hex, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');
function hair(g, seat, r, back) {
  g.fillStyle = '#3b1c10'; const disc = (x, y, a) => { g.beginPath(); g.arc(x * r, y * r, a * r, 0, 7); g.fill(); };
  if (back) {
    if (seat === 0) for (let i = 0; i < 11; i++) { const a = Math.PI * (.95 + i * .11); disc(Math.cos(a) * .95, Math.sin(a) * .95 - .12, .5); }       // afro
    if (seat === 2) { g.beginPath(); g.ellipse(0, -r * 1.05, r * .72, r * 1.05, 0, 0, 7); g.fill(); }                                                // beehive
    if (seat === 3) { g.beginPath(); g.roundRect(-r * 1.18, -r * .95, r * 2.36, r * 2.35, r * .8); g.fill(); }                                      // long hair
    if (seat === 5) { disc(-1.08, -.55, .48); disc(1.08, -.55, .48); }                                                                              // buns
    return;
  }
  const fringe = (dip) => { g.beginPath(); g.arc(0, 0, r * 1.03, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(0, r * dip, -r * 1.02, -r * .06); g.fill(); };
  if (seat === 0) fringe(-.95); if (seat === 2) fringe(-1.1); if (seat === 5) fringe(-.75);
  if (seat === 1) { g.beginPath(); g.arc(0, 0, r * 1.09, Math.PI * .93, Math.PI * 2.07); g.lineTo(r * .8, -r * .3); g.lineTo(-r * .8, -r * .3); g.fill(); }          // mop top
  if (seat === 3) { fringe(-.9); g.fillStyle = GOLD; g.beginPath(); g.roundRect(-r * .99, -r * .58, r * 1.98, r * .22, 4); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(0, -r * .47, r * .15, 0, 7); g.fill(); }
  if (seat === 4) { g.beginPath(); g.moveTo(-r, -r * .3); g.bezierCurveTo(-r * 1.1, -r * 1.5, r * .5, -r * 1.9, r * 1.25, -r * 1.2); g.bezierCurveTo(r * .9, -r * .9, r * .9, -r * .6, r, -r * .3); g.quadraticCurveTo(0, -r * .95, -r, -r * .3); g.fill(); } // quiff
  if (seat === 6) { for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * r * .92 - r * .13, -r * .35, r * .26, r * .85, r * .12); g.fill(); } g.beginPath(); g.ellipse(-r * .27, r * .33, r * .34, r * .13, .25, 0, 7); g.ellipse(r * .27, r * .33, r * .34, r * .13, -.25, 0, 7); g.fill(); } // moustache
  if (seat === 7) { fringe(-.8); g.fillStyle = TEAL; g.beginPath(); g.ellipse(0, -r * .82, r * 1.12, r * .52, 0, Math.PI, 0); g.fill(); g.beginPath(); g.ellipse(r * .35, -r * .8, r * 1.05, r * .17, 0, 0, 7); g.fill(); }                 // cap
}
// mood: idle, think, lock, happy, sad
function person(g, x, y, r, color, seat, mood, t) {
  g.save(); const beat = t * 2 + seat * 1.7;
  if (mood === 'happy') y -= Math.abs(Math.sin(t * 7 + seat)) * r * .45; else if (mood === 'sad') y += r * .2; else y += Math.sin(beat) * r * .04;
  g.translate(x, y); g.rotate(mood === 'happy' ? Math.sin(t * 7 + seat) * .1 : mood === 'sad' ? .13 : Math.sin(beat * .7) * .03);
  if (mood === 'happy') { g.strokeStyle = shade(color, .75); g.lineWidth = r * .38; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * .85, r * 1.5); g.quadraticCurveTo(s * r * 1.9, r * .9, s * r * (1.55 + Math.sin(t * 9 + s) * .12), -r * .55); g.stroke(); } }
  hair(g, seat, r, true);
  g.fillStyle = shade(color, .75); g.beginPath(); g.ellipse(0, r * 2.05, r * 1.25, r * 1.15, 0, Math.PI, 0); g.lineTo(r * 1.25, r * 3); g.lineTo(-r * 1.25, r * 3); g.fill();
  g.fillStyle = CREAM; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, r * 1.05); g.lineTo(s * r * .85, r * 1.1); g.lineTo(s * r * .5, r * 1.75); g.closePath(); g.fill(); }
  g.fillStyle = color; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.fillStyle = '#ffffff2e'; g.beginPath(); g.ellipse(-r * .4, -r * .35, r * .3, r * .42, .6, 0, 7); g.fill();
  const shut = (t * .9 + seat * 1.3) % 4 < .12;
  if (mood === 'lock') { g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * r * .4 - r * .36, -r * .3, r * .72, r * .5, r * .2); g.fill(); } g.fillRect(-r * .95, -r * .27, r * 1.9, r * .1); g.fillStyle = '#ffffff55'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * .4 - r * .12, -r * .15, r * .13, r * .06, -.5, 0, 7); g.fill(); } }
  else for (const s of [-1, 1]) {
    if (shut || mood === 'happy') { g.strokeStyle = INK; g.lineWidth = r * .1; g.lineCap = 'round'; g.beginPath(); mood === 'happy' ? g.arc(s * r * .38, 0, r * .17, Math.PI * 1.1, Math.PI * 1.9) : (g.moveTo(s * r * .38 - r * .15, -r * .05), g.lineTo(s * r * .38 + r * .15, -r * .05)); g.stroke(); continue; }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * r * .38, -r * .08, r * .23, r * .27, 0, 0, 7); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(s * r * .38 + (mood === 'think' ? Math.sin(beat * .6) * r * .1 : 0), -r * .08 + (mood === 'think' ? -r * .1 : mood === 'sad' ? r * .1 : 0), r * .12, 0, 7); g.fill();
  }
  hair(g, seat, r, false);
  g.strokeStyle = g.fillStyle = INK; g.lineWidth = r * .1; g.lineCap = 'round'; g.beginPath();
  if (mood === 'happy') { g.arc(0, r * .32, r * .36, 0, Math.PI); g.fill(); g.fillStyle = RED; g.beginPath(); g.ellipse(0, r * .55, r * .2, r * .1, 0, 0, 7); g.fill(); }
  else if (mood === 'sad') { g.arc(0, r * .72, r * .24, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  else if (mood === 'lock') { g.moveTo(-r * .2, r * .52); g.quadraticCurveTo(r * .1, r * .62, r * .32, r * .4); g.stroke(); }
  else if (mood === 'think') { g.ellipse(r * .05, r * .52, r * .1, r * .08, 0, 0, 7); g.fill(); }
  else { g.arc(0, r * .3, r * .28, .35, Math.PI - .35); g.stroke(); }
  g.restore();
}

// ============================================================ the big screen
export function screen(root, api) {
  root.className = 'hot';
  const bg = h('canvas'), fx = h('canvas'), G = bg.getContext('2d'), g = fx.getContext('2d');
  const count = h('div', 'count'), panel = h('div', 'panel'), area = h('div', 'area'), wrap = h('div', '', panel, area);
  root.append(bg, fx, h('div', 'logo', 'Hot', h('br'), 'Seat'), count, wrap);
  let S = null, W = 0, H = 0, phase = '', key = '', since = 0, got = 0, tick = 0, box = null, locked = new Set(), confetti = [], shown = {}, late = [];
  const now = () => performance.now() / 1000, who = id => S.ps.find(p => p.id === id), seat = id => S.ps.findIndex(p => p.id === id);
  const later = (s, f) => late.push(setTimeout(f, s * 1000));
  const px = (size, w = 900) => `${w} ${size}px ${FONT}`;

  function set() {                                   // the studio: painted once, redrawn only when the window changes size
    const d = Math.min(devicePixelRatio || 1, 2); W = root.clientWidth; H = root.clientHeight;
    for (const c of [bg, fx]) { c.width = W * d; c.height = H * d; }
    G.setTransform(d, 0, 0, d, 0, 0); g.setTransform(d, 0, 0, d, 0, 0);
    G.fillStyle = '#43150f'; G.fillRect(0, 0, W, H);
    const cx = W * .615, cy = H * .8, R = H * .98, bands = [RED, ORANGE, GOLD, CREAM, TEAL];
    bands.forEach((c, i) => { G.fillStyle = c; G.beginPath(); G.arc(cx, cy, R - i * H * .062, Math.PI, 0); G.fill(); });
    G.fillStyle = '#5a1d14'; G.beginPath(); G.arc(cx, cy, R - bands.length * H * .062, Math.PI, 0); G.fill();
    for (let x = 0; x < W; x += W / 46) { G.fillStyle = 'rgba(0,0,0,.07)'; G.fillRect(x, 0, W / 92, cy); }      // curtain folds
    let v = G.createRadialGradient(W * .55, H * .4, H * .2, W * .55, H * .45, W * .68); v.addColorStop(0, 'rgba(30,8,5,.1)'); v.addColorStop(1, 'rgba(30,8,5,.78)'); G.fillStyle = v; G.fillRect(0, 0, W, H);
    v = G.createLinearGradient(0, cy, 0, H); v.addColorStop(0, '#7a2a1a'); v.addColorStop(1, '#2b0e09'); G.fillStyle = v; G.fillRect(0, cy, W, H - cy);
    G.strokeStyle = 'rgba(251,240,216,.09)'; G.lineWidth = 2; for (let i = -14; i <= 14; i++) { G.beginPath(); G.moveTo(cx + i * W * .06, cy); G.lineTo(cx + i * W * .16, H); G.stroke(); }
    G.fillStyle = GOLD; G.fillRect(0, cy - H * .008, W, H * .008);
    box = null;
  }
  const onsize = () => set(); addEventListener('resize', onsize);

  function text(s, x, y, size, fill, max, align = 'center') {
    s = String(s); g.font = px(size); let w = g.measureText(s).width;
    if (max && w > max) { size *= Math.max(.66, max / w); g.font = px(size); while (s.length > 3 && g.measureText(s).width > max) s = s.slice(0, s.endsWith('…') ? -2 : -1).trimEnd() + '…'; }
    g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill; g.fillText(s, x, y);
  }
  function bulbs(t) {                                // marquee lights chasing round the question
    if (!box) { const r = panel.getBoundingClientRect(), o = root.getBoundingClientRect(); box = [r.left - o.left, r.top - o.top, r.width, r.height]; }
    const [x, y, w, a] = box, m = H * .024, L = x - m, T = y - m, wide = w + 2 * m, tall = a + 2 * m;
    g.fillStyle = shade(RED, .8); g.beginPath(); g.roundRect(L - m * .7, T - m * .7, wide + m * 1.4, tall + m * 1.4, H * .035); g.fill();
    const round = 2 * (wide + tall), n = Math.round(round / (H * .043)), run = phase === 'hush' ? 14 : phase === 'reveal' || phase === 'awards' ? 9 : 2.5;
    for (let pass = 0; pass < 2; pass++) {
      g.beginPath();
      for (let i = 0; i < n; i++) {
        if (((i + Math.floor(t * run)) % 3 === 0) !== !!pass) continue;
        let d = i / n * round, px_, py;
        if (d < wide) { px_ = L + d; py = T; } else if ((d -= wide) < tall) { px_ = L + wide; py = T + d; } else if ((d -= tall) < wide) { px_ = L + wide - d; py = T + tall; } else { px_ = L; py = T + tall - (d - wide); }
        g.moveTo(px_ + H * .009, py); g.arc(px_, py, H * .009, 0, 7);
      }
      g.fillStyle = pass ? '#fff6c9' : '#b7742a'; g.fill();
      if (pass) { g.globalAlpha = .22; g.lineWidth = H * .012; g.strokeStyle = GOLD; g.stroke(); g.globalAlpha = 1; }
    }
  }
  function clock(t) {                                // a ring of bulbs that go out one by one
    if (!['write', 'open', 'bet', 'match'].includes(phase)) return;
    const left = Math.max(0, S.timer - (t - got)), f = left / S.span, x = W * .925, y = H * .083, R = H * .062, hot = left <= 5.05;
    g.fillStyle = hot ? RED : INK; g.beginPath(); g.arc(x, y, R * (hot ? 1.22 + .06 * Math.sin(t * 12) : 1.22), 0, 7); g.fill();
    for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + i / 20 * 6.283; g.fillStyle = i / 20 < f ? '#ffe28a' : '#6b2a1c'; g.beginPath(); g.arc(x + Math.cos(a) * R, y + Math.sin(a) * R, H * .0075, 0, 7); g.fill(); }
    text(Math.ceil(left), x, y + H * .003, H * .058, CREAM, R * 1.5);
    if (hot && Math.ceil(left) !== tick && left > 0 && phase !== 'write') { tick = Math.ceil(left); api.tone(700, 690, .06); }
  }
  function chair(t, dt) {                            // the hot seat
    const x = W * .13, y = H * .4, R = H * .19, age = t - since;
    g.save(); g.globalCompositeOperation = 'lighter'; const beam = g.createLinearGradient(0, 0, 0, H * .72); beam.addColorStop(0, 'rgba(255,226,150,.3)'); beam.addColorStop(1, 'rgba(255,226,150,.03)'); g.fillStyle = beam;
    const sway = Math.sin(t * .8) * W * .008; g.beginPath(); g.moveTo(x + W * .05, 0); g.lineTo(x + W * .07, 0); g.lineTo(x + R * 1.35 + sway, H * .7); g.lineTo(x - R * 1.35 + sway, H * .7); g.fill(); g.restore();
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x, H * .7, R * .95, H * .02, 0, 0, 7); g.fill();
    g.fillStyle = '#c9b48f'; g.fillRect(x - R * .09, y + R * .9, R * .18, H * .7 - y - R * .9); g.beginPath(); g.ellipse(x, H * .695, R * .5, H * .014, 0, 0, 7); g.fill();
    g.fillStyle = '#d8c39c'; g.beginPath(); g.arc(x + R * .03, y + R * .04, R * 1.04, 0, 7); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.arc(x, y, R * 1.02, 0, 7); g.fill();
    const inside = g.createRadialGradient(x, y - R * .3, R * .1, x, y, R * .9); inside.addColorStop(0, '#f2803c'); inside.addColorStop(1, '#8f2415'); g.fillStyle = inside; g.beginPath(); g.arc(x, y, R * .87, 0, 7); g.fill();
    const ids = sitting(); g.save(); g.beginPath(); g.arc(x, y, R * .87, 0, 7); g.clip();
    if (ids.length) {
      const rise = Math.max(0, 1 - age * 2.6), pop = phase === 'reveal' && S.sub == null || phase === 'awards' || phase === 'ask';
      ids.forEach((id, i) => { const p = who(id); if (p) person(g, x + (ids.length > 1 ? (i ? 1 : -1) * R * .42 : 0), y - R * .02 + (pop ? rise * rise * R * 2 : 0), R * (ids.length > 1 ? .33 : .43), p.c, seat(id), mood(p, true), t); });
      g.fillStyle = '#a92f1c'; g.beginPath(); g.ellipse(x, y + R * 1.02, R * .95, R * .34, 0, 0, 7); g.fill();      // cushion
    } else text(phase === 'reveal' && S.kind === 'count' && S.res && !S.res.void ? S.res.right : '?', x, y + Math.sin(t * 3) * R * .05, R * 1.2, GOLD);
    g.restore();
    const names = ids.map(id => who(id)?.n).filter(Boolean).join(' + ');
    if (names) { g.fillStyle = GOLD; g.beginPath(); g.roundRect(x - R * 1.02, y + R * .88, R * 2.04, H * .062, H * .014); g.fill(); text(names, x, y + R * .88 + H * .032, H * .036, INK, R * 1.9); }
  }
  function sitting() {
    if (phase === 'awards') return S.award.ids; if (phase === 'reveal' && S.res) { if (S.kind === 'who') return [S.res.right].filter(Boolean); if (S.kind === 'pair') return S.res.right || []; }
    return S.sub ? [S.sub] : [];
  }
  function mood(p, inChair) {
    const r = S.res;
    if (phase === 'awards') return S.award.ids.includes(p.id) ? 'happy' : 'idle';
    if (phase === 'reveal' && r) return r.void ? 'idle' : (p.id === r.sub ? r.gain[p.id] > 0 : r.good.includes(p.id)) ? 'happy' : inChair && p.id !== r.sub ? 'happy' : 'sad';
    if (phase === 'unmask') return r ? (r.won[p.id] ? 'happy' : 'sad') : 'think';
    if (inChair) return S.kind === 'live' && locked.has(p.id) ? 'lock' : 'idle';
    return locked.has(p.id) ? 'lock' : ['open', 'hush', 'write', 'bet', 'match'].includes(phase) ? 'think' : 'idle';
  }
  function said(p, age) {                            // the speech bubble over each contestant: [words, colour]
    const r = S.res;
    if (phase === 'write') { const [a, n] = S.done[p.id]; return a === n ? ['Done!', GOLD] : [`${a} of ${n}`, CREAM]; }
    if (phase === 'bet' && locked.has(p.id)) return ['Bet placed', GOLD];
    if (phase === 'unmask' && r) { const [a, n] = r.hits[p.id], v = r.gain[p.id]; return age < 2.2 ? [`${a} of ${n}`, CREAM] : [v < 0 ? `−${-v}` : `+${v}`, v < 0 ? '#ff9d8a' : GOLD]; }
    if (phase !== 'reveal' || !r || r.void) return null;
    const v = r.picks[p.id], n = r.gain[p.id];
    if (age < 2.6 && p.id !== r.sub) return v == null ? ['Too slow', '#cbb9a4'] : [S.opts.length ? LETTERS[v] : S.kind === 'who' ? who(v)?.n : S.kind === 'pair' ? v.map(i => who(i)?.n).join(' + ') : String(v), r.good.includes(p.id) ? '#8fe0b4' : '#ff9d8a'];
    return age >= 2.6 && n ? [`+${n}`, GOLD] : null;
  }
  function contestants(t, dt) {
    const n = S.ps.length, L = W * .03, w = Math.min(W * .71 / n, W * .15), age = t - since;
    const start = L + (W * .71 - w * n) / 2, chairIds = sitting(), away = phase !== 'write' && phase !== 'bet' && phase !== 'match' && phase !== 'unmask';
    S.ps.forEach((p, i) => {
      const x = start + (i + .5) * w, y = H * .84, r = Math.min(H * .036, w * .24), inSeat = away && chairIds.includes(p.id);
      g.globalAlpha = p.on ? 1 : .4;
      if (!inSeat) person(g, x, H * .772, r, p.c, i, mood(p, false), t);
      const lit = locked.has(p.id) && ['open', 'bet', 'match', 'write', 'hush'].includes(phase);
      g.fillStyle = shade(p.c, .6); g.beginPath(); g.moveTo(x - w * .4, y); g.lineTo(x + w * .4, y); g.lineTo(x + w * .45, H); g.lineTo(x - w * .45, H); g.fill();
      g.fillStyle = p.c; g.fillRect(x - w * .45, y - H * .013, w * .9, H * .022);
      if (lit) { g.fillStyle = '#fff3b8'; g.fillRect(x - w * .45, y - H * .013, w * .9, H * .022); g.globalAlpha *= .35; g.fillStyle = GOLD; g.fillRect(x - w * .5, y - H * .022, w, H * .04); g.globalAlpha = p.on ? 1 : .4; }
      text(p.n, x, y + H * .036, H * .032, '#fff', w * .78);
      g.fillStyle = INK; g.beginPath(); g.roundRect(x - w * .35, y + H * .062, w * .7, H * .062, H * .01); g.fill();
      const to = p.s, was = shown[p.id] ?? to, wait = phase === 'reveal' && age < 2.6 || phase === 'unmask' && age < 2.2;
      shown[p.id] = wait || was === to ? was : Math.abs(to - was) < 6 ? to : was + (to - was) * Math.min(1, dt * 5);
      text(Math.round(shown[p.id]), x, y + H * .095, H * .046, was !== to && !wait ? '#fff' : GOLD, w * .64);
      const b = p.on || phase === 'reveal' ? said(p, age) : ['Away', '#cbb9a4'];
      if (b && b[0] !== undefined) {
        const big = Math.min(1, (age % 2.6) * 5), by = H * .692; g.font = px(H * .032); const bw = Math.min(w * .96, g.measureText(b[0]).width + H * .035);
        g.save(); g.translate(x, by); if (phase === 'reveal') g.scale(big, big); g.fillStyle = b[1]; g.beginPath(); g.roundRect(-bw / 2, -H * .024, bw, H * .048, H * .014); g.moveTo(-H * .01, H * .022); g.lineTo(H * .01, H * .022); g.lineTo(0, H * .035); g.fill(); text(b[0], 0, H * .002, H * .032, INK, bw - H * .02); g.restore();
      }
      g.globalAlpha = 1;
    });
  }
  function party(n) { if (api.calm) return; for (let i = 0; i < n; i++) confetti.push({x: W * (.27 + Math.random() * .7), y: -20 - Math.random() * H * .3, vx: (Math.random() - .5) * 120, vy: 160 + Math.random() * 260, a: Math.random() * 6, s: H * (.008 + Math.random() * .01), c: [RED, GOLD, TEAL, CREAM, ORANGE][i % 5]}); }

  const end = loop((t, dt) => {
    if (!S) return; if (!W) set();
    g.clearRect(0, 0, W, H);
    bulbs(t); clock(t); if (!wide()) chair(t, dt); contestants(t, dt);
    if (phase === 'hush' || phase === 'unmask' && !S.res) { g.fillStyle = `rgba(15,3,2,${.16 + .1 * Math.sin(t * 8)})`; g.fillRect(0, 0, W, H); }
    confetti = confetti.filter(c => c.y < H + 30);
    for (const c of confetti) { c.x += (c.vx + Math.sin(t * 3 + c.a) * 60) * dt; c.y += c.vy * dt; g.save(); g.translate(c.x, c.y); g.rotate(c.a + t * 3); g.scale(1, Math.cos(t * 5 + c.a)); g.fillStyle = c.c; g.fillRect(-c.s, -c.s * .6, c.s * 2, c.s * 1.2); g.restore(); }
  });
  const wide = () => ['write', 'bet', 'match', 'unmask'].includes(phase);

  const slab = (label, i, cls = '') => { const e = h('div', 'slab ' + cls + (i % 4 === 2 ? ' d' : ''), h('b', '', LETTERS[i] ?? i + 1), h('span', '', label)); e.style.background = SLABS[i % 4]; return e; };
  const fill = (...kids) => { const o = h('div', 'opts in', ...kids); area.replaceChildren(o); return o; };
  const big = (top, small) => area.replaceChildren(h('div', 'big in', top, small && h('small', '', small)));
  const ask = (q, act, quote) => panel.replaceChildren(h('div', 'do', act), h('div', 'q' + (quote ? ' small' : q.length > 62 ? ' long' : ''), q), quote ? h('div', 'quote' + (quote.length > 28 ? ' long' : ''), `“${quote}”`) : '');

  function rail(s) {
    const at = v => 4 + 92 * (v - s.lo) / (s.hi - s.lo), pins = Object.entries(s.res.picks).sort((a, b) => a[1] - b[1]), kids = [h('div', 'rail')];
    [[4, s.lo], [96, s.hi]].forEach(([x, v]) => { const e = h('div', 'ends', v); e.style.left = x + '%'; if (Math.abs(at(s.res.right) - x) > 14) kids.push(e); });
    const rows = [];
    for (const [id, v] of pins) { const x = at(v), row = [0, 1, 2, 3].find(r => x - (rows[r] ?? -99) > 13) ?? 3; rows[row] = x; const e = h('div', 'pin', h('b', '', `${who(+id)?.n} ${v}`), h('i')); e.style.setProperty('--c', shade(who(+id)?.c || RED, .8)); e.style.setProperty('--h', 1 + row * 4.4 + 'vh'); e.style.left = '50%'; kids.push(e); requestAnimationFrame(() => requestAnimationFrame(() => { e.style.left = x + '%'; })); }
    const truth = h('div', 'truth', `${s.res.right} ${s.unit}`); truth.style.left = Math.min(90, Math.max(10, at(s.res.right))) + '%'; kids.push(truth);
    area.replaceChildren(...kids);
  }
  function reveal(s) {
    const r = s.res; panel.querySelector('.do').textContent = r.say;
    if (r.void) return big('No points', 'On to the next one.');
    const cheer = () => { if (r.good.length) { party(30 + 30 * r.good.length); [523, 659, 784, 1046].forEach((f, i) => api.tone(f, f, .22, 'triangle', .2, i * .08)); } else api.tone(300, 110, .5, 'sawtooth', .1); };
    if (s.opts.length) {
      const slabs = [...area.querySelectorAll('.slab')]; let k = 0;
      slabs.forEach((e, i) => { if (i !== r.right) later(.15 + .22 * k++, () => { e.classList.add('out'); api.tone(180, 90, .12, 'square', .07); }); });
      later(.35 + .22 * k, () => { slabs[r.right]?.classList.add('win'); cheer(); });
    } else {
      if (s.kind === 'number') rail(s);
      else if (s.kind === 'count') big(h('em', '', `${r.right} of ${s.hi}`), 'said exactly that');
      else big(h('em', '', (s.kind === 'pair' ? r.right : [r.right]).map(i => who(i)?.n).join(' + ')), s.kind === 'pair' ? 'said the same thing' : 'said that');
      later(s.kind === 'number' ? 1 : .2, cheer);
    }
  }
  function line(s) {
    const n = s.line.length; if (!changed(area, ['line', s.line])) return;
    if (!area.querySelector('.cards')) { area.replaceChildren(h('div', `cards in n${n}`, ...s.line.map((c, i) => h('div', 'slab', h('b', '', i + 1), h('span', '', c.w, h('small')))))); }
    s.line.forEach((c, i) => { const e = area.querySelectorAll('.slab')[i]; if (!c.by || e.classList.contains('open')) return; e.classList.add('open'); const m = c.hits.filter(x => !c.by.includes(x)).length; e.querySelector('small').textContent = `${c.by.map(x => who(x)?.n).join(' + ')} · ${m ? m + ' got it' : 'nobody got it'}`; });
  }
  function build(s) {                                // called once per phase
    late.forEach(clearTimeout); late = []; tick = 0; wrap.className = wide() ? 'wide' : phase === 'hush' ? 'hushed' : ''; box = null; area._sig = null;
    count.hidden = phase === 'write'; count.textContent = wide() ? 'The final line-up' : phase === 'awards' ? `Award ${s.aw + 1} of ${s.aws}` : `Question ${s.n} of ${s.total}`;
    if (phase === 'write') { ask('Answer a few questions about yourself', 'Everyone, look at your phone'); fill(slab('Fast right answers score more. Streaks score extra', 0), slab('In the chair, you score when friends know you', 1), slab('With your own question, you score for each friend you fool', 2), slab('But fool everybody and you get nothing', 3)); area.querySelectorAll('.slab > b').forEach((b, i) => { b.textContent = '★'; }); }
    else if (['ask', 'open', 'hush', 'reveal'].includes(phase)) {
      const fresh = panel._n !== s.n; panel._n = s.n;
      if (fresh || !panel.querySelector('.q')) ask(s.q, DO[s.kind](s), s.quote);
      if (phase === 'ask') area.replaceChildren(h('div', 'big in', h('small', '', s.kind === 'live' ? 'They pick. You guess what they pick' : 'Get ready…')));
      else if (s.opts.length) { if (!area.querySelector('.slab')) fill(...s.opts.map((o, i) => slab(o, i))); }
      else if (phase !== 'reveal') big(s.kind === 'number' ? `${s.lo} to ${s.hi}` : s.kind === 'count' ? 'How many?' : 'Who?', s.kind === 'pair' ? 'Pick two people on your phone' : s.kind === 'who' ? 'One of you is trying to look innocent' : 'Guess on your phone');
      if (phase === 'reveal') reveal(s);
    } else if (phase === 'bet') { ask(s.q, 'You all answered this one'); big(h('em', '', 'Place your bets'), 'Next, match each answer to the person who wrote it. Get at least half right to win your bet, or lose it.'); }
    else if (phase === 'match') { panel._n = 0; ask(s.q, 'Who wrote what? Match them on your phone'); area.replaceChildren(); }
    else if (phase === 'unmask') { ask(s.q, s.res ? 'And the scores are in' : 'And the answers belong to…'); if (s.res) { party(140); [392, 523, 659, 784, 1046].forEach((f, i) => api.tone(f, f, .25, 'triangle', .2, i * .1)); } }
    else if (phase === 'awards') { ask(s.award.title, 'Tonight’s award'); big(h('em', '', s.award.ids.map(i => who(i)?.n).join(' + ')), s.award.why); party(80); [523, 784, 1046].forEach((f, i) => api.tone(f, f, .3, 'triangle', .2, i * .12)); }
  }
  return {
    update(s) {
      S = s; got = now(); phase = s.phase; locked = new Set(s.locked);
      const k = [phase, s.n, s.aw, !!(s.res && phase === 'unmask')].join(); if (k !== key) { key = k; since = got; build(s); }
      if (phase === 'match' || phase === 'unmask') line(s);
    },
    event(e) {
      if (e.k === 'lock' || e.k === 'done') { api.tone(330, 660, .1, 'square', .07); api.tone(990, 990, .08, 'triangle', .12, .08); }
      else if (e.k === 'ask' || e.k === 'final') { api.hiss(.35, .2, 1800); api.tone(262, 392, .3); }
      else if (e.k === 'open') api.tone(660, 990, .18);
      else if (e.k === 'hush') for (let i = 0; i < 12; i++) api.tone(95, 70, .09, 'triangle', .1 + i * .02, i * .12);
      else if (e.k === 'unmask') { api.tone(440, 880, .25); api.hiss(.2, .15, 3000); }
    },
    stop() { end(); late.forEach(clearTimeout); removeEventListener('resize', onsize); },
  };
}

// ============================================================ the phone
export function phone(root, api) {
  const box = h('div', 'hotp'), top = h('div', 'l'), clk = h('div', 'clk'), body = h('div'); body.style.display = 'contents';
  const head = h('div', 'top', top, clk); box.append(head, body); root.append(box);
  box.addEventListener('keydown', e => e.stopPropagation());        // the page uses letter keys as a joystick on laptops
  const btn = (label, f, cls = '') => { const b = h('button', cls, label); b.type = 'button'; b.onclick = f; return b; };
  let S = null, key = '', tapped = 0, note = null, onfill = null, flush = null, timer = 0;

  // Keep everything above the keyboard: the page is as tall as what's actually visible.
  const vv = window.visualViewport;
  const fit = () => { if (!vv) return; box.style.height = vv.height + 'px'; box.style.transform = `translateY(${vv.offsetTop}px)`; const f = document.activeElement; if (f && box.contains(f) && /INPUT|TEXTAREA/.test(f.tagName) && f.type !== 'range') setTimeout(() => (f.closest('form') || f).scrollIntoView({block: f.closest('form')?.offsetHeight > vv.height - 60 ? 'center' : 'nearest'}), 60); };
  vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit); box.addEventListener('focusin', fit); fit();

  // Half-typed words are kept on the server, so a reload or a dropped connection loses nothing.
  const draft = (k, v) => { flush = () => { clearTimeout(timer); flush = null; api.send({t: 'draft', k, v: v()}); }; clearTimeout(timer); timer = setTimeout(() => flush?.(), 300); };
  const hide = () => { if (document.hidden) flush?.(); }; document.addEventListener('visibilitychange', hide);
  const field = (tag, value, max, hint, label) => { const e = h(tag); Object.assign(e, {value: value || '', maxLength: max, placeholder: hint, autocomplete: 'off', spellcheck: true, enterKeyHint: 'next'}); e.setAttribute('aria-label', label || hint); if (tag === 'textarea') e.rows = 2; return e; };
  const form = (go, ...kids) => { const f = h('form', '', ...kids); f.style.cssText = 'display:flex;flex-direction:column;gap:10px'; f.onsubmit = e => { e.preventDefault(); go(); }; return f; };
  const submit = label => h('button', '', label);
  const options = (opts, chosen, tap) => opts.map((o, i) => { const b = btn(h('b', '', LETTERS[i]), () => tap(i), 'opt' + (i === 2 ? ' d' : '') + (chosen == null ? '' : chosen === i ? ' on' : ' off')); b.append(h('span', '', o)); b.style.background = SLABS[i]; b.disabled = chosen != null; return b; });
  const people = (ids, tap) => h('div', 'names', ...S.others.map(([id, n, c]) => { const dot = h('i'); dot.style.background = c; const b = btn(dot, () => tap(id, b), ids.includes(id) ? 'on' : ''); b.append(h('span', '', n)); return b; }));
  function dial(lo, hi, unit, value, change) {
    const step = hi - lo > 200 ? 5 : 1, r = h('input'), v = h('span'), out = h('div', 'num', v, h('small', '', unit)); Object.assign(r, {type: 'range', min: lo, max: hi, step}); r.setAttribute('aria-label', 'Your number');
    const put = n => { r.value = n; v.textContent = r.value; }; put(value ?? Math.round((lo + hi) / 2)); r.oninput = () => { put(r.value); change?.(+r.value); };
    const nudge = d => btn(d > 0 ? '+' : '−', () => { put(+r.value + d * step); change?.(+r.value); });
    return {el: [out, h('div', 'slide', nudge(-1), r, nudge(1))], get: () => +r.value};
  }
  const mid = (...kids) => h('div', 'mid', ...kids);

  // ---- writing
  function write(s) {
    const it = s.item, foot = [], k = it?.k; onfill = null;
    const dots = h('div', 'dots', ...Array.from({length: s.steps}, (_, i) => h('i', i < s.step ? 'on' : i === s.step ? 'now' : '')));
    const back = () => { flush?.(); api.send({t: 'back'}); };
    top.textContent = it ? 'About you' : '';
    note = h('p', 'note'); note.setAttribute('role', 'status');
    if (!it) { const wait = h('p'); body.replaceChildren(dots, mid(h('h2', '', 'All done!'), wait, btn('Change an answer', back, 'plain'))); note = null; onfill = d => { wait.textContent = d.slow.length ? `Waiting for ${d.slow.join(', ')}.` : 'Here we go…'; }; onfill(s); return; }
    const send = v => { clearTimeout(timer); flush = null; api.send({t: 'ans', k, v}); };
    if (s.step) foot.push(btn('Back', back, 'plain'));
    if (['choice', 'number', 'text'].includes(it.kind)) foot.push(btn('Ask me another', () => { clearTimeout(timer); flush = null; api.send({t: 'swap', k}); }, 'plain'));
    foot.push(btn('Skip', () => { clearTimeout(timer); flush = null; api.send({t: 'skip', k}); }, 'plain'));
    const row = h('div', 'row', ...foot);
    if (it.kind === 'own') return own(s, it, dots, row, send);
    if (it.opts) body.replaceChildren(dots, h('h2', '', it.q), it.kind === 'all' && h('p', '', 'Everyone gets this one.') || '', ...options(it.opts, null, send), note, row);
    else if (it.kind === 'number') { const d = dial(it.lo, it.hi, it.unit, it.draft, v => draft(k, () => v)); body.replaceChildren(dots, h('h2', '', it.q), ...d.el, note, btn('That’s my number', () => send(d.get())), row); }
    else {
      const inp = field('input', it.draft, 40, 'Keep it short', it.q); inp.oninput = () => draft(k, () => inp.value);
      body.replaceChildren(dots, h('h2', '', it.q), h('p', '', it.kind === 'final' ? 'Everyone answers this. Later, they’ll guess who wrote what.' : 'They’ll have to guess who said it.'), form(() => send(inp.value), inp, note, submit('Next')), row);
    }
  }
  function own(s, it, dots, row, send) {
    const d = it.draft || {}, v = {q: d.q || '', a: d.a || '', w: [0, 1, 2].map(i => d.w?.[i] || ''), s: d.s || 0}, keep = () => draft(it.k, () => v);
    let ideas = [...it.ideas].sort(() => Math.random() - .5);
    const go = n => { v.s = n; keep(); show(); };
    const show = () => {
      note.textContent = ''; note.remove(); onfill = null; top.textContent = `Your own question, ${v.s + 1} of 3`;
      const prev = btn('Back', () => go(v.s - 1), 'plain');
      if (v.s === 0) {
        const q = field('textarea', v.q, 90, 'What did I once…', 'Your question'); q.oninput = () => { v.q = q.value; keep(); }; q.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); next(); } };
        const next = () => { if (v.q.trim()) go(1); else note.textContent = 'Write a question first, or tap an idea.'; };
        const list = h('div', 'ideas'), more = () => { list.replaceChildren(...ideas.slice(0, 4).map(t => btn(t, () => { v.q = t; go(1); }))); ideas = [...ideas.slice(4), ...ideas.slice(0, 4)]; }; more();
        body.replaceChildren(dots, h('h2', 'm', 'Write a question about yourself'), form(next, q, note, submit('Next')), h('p', '', 'Or tap an idea:'), list, btn('More ideas', more, 'plain'), row);
      } else if (v.s === 1) {
        const a = field('input', v.a, 40, 'Keep it short', 'The true answer'); a.oninput = () => { v.a = a.value; keep(); };
        body.replaceChildren(dots, h('h2', 'm', v.q), form(() => { if (v.a.trim()) go(2); else note.textContent = 'Add the true answer.'; }, h('p', '', 'The true answer:'), a, note, submit('Next')), prev); a.focus();
      } else {
        const w = [0, 1, 2].map(i => { const e = field('input', v.w[i], 40, `Wrong answer ${i + 1}`); e.oninput = () => { v.w[i] = e.value; keep(); }; e.onkeydown = x => { if (x.key === 'Enter' && i < 2) { x.preventDefault(); w[i + 1].focus(); } }; return e; });
        let seen = S.fill.n; onfill = d => { if (d.fill.n === seen) return; seen = d.fill.n; const f = [...d.fill.w]; w.forEach((e, i) => { if (!e.value.trim() && f.length) v.w[i] = e.value = f.shift(); }); keep(); };
        const help = btn('Fill these in for me', () => { flush?.(); api.send({t: 'fill', k: it.k, q: v.q, a: v.a, w: v.w}); }, 'plain');
        body.replaceChildren(dots, h('h2', 'm', v.q), form(() => { flush?.(); send({q: v.q, a: v.a, w: v.w}); }, h('p', '', `True: ${v.a}. Now some believable wrong ones:`), ...w, note, h('div', 'row', help, submit('Done'))), prev);
      }
      box.scrollTop = 0; fit();
    };
    show();
  }

  // ---- guessing
  function guess(s) {
    const locked = s.lock != null || tapped, asked = [h('h2', 'm', s.q), s.quote && h('div', 'quote', `“${s.quote}”`) || ''];
    const lock = v => { tapped = Date.now(); api.send({t: 'lock', r: s.n, v}); };
    const pass = btn('Don’t ask me this one', () => api.send({t: 'pass', r: s.n}), 'plain');
    top.textContent = `Question ${s.n} of ${s.total}`;
    if (s.phase === 'ask') return body.replaceChildren(mid(h('h2', '', s.mine && s.kind !== 'who' ? 'You’re in the hot seat!' : 'Eyes on the big screen'), h('p', '', s.mine && s.kind === 'live' ? 'Answer honestly. They’re guessing what you’ll pick.' : s.mine && s.kind !== 'who' ? 'Keep a straight face.' : 'Get your thumbs ready.'), s.mine && s.kind !== 'who' ? pass : ''));
    if (s.mine && !['live', 'who'].includes(s.kind)) return body.replaceChildren(mid(h('p', '', 'They’re guessing your answer:'), h('div', 'quote', String(s.truth)), h('h2', '', s.kind === 'own' ? 'Fool some, but not all' : 'You score for each one who knows you')));
    if (s.phase === 'hush' || locked && !s.opts.length) return body.replaceChildren(mid(h('h2', '', locked || s.phase !== 'hush' ? 'Locked in!' : 'Time’s up'), h('p', '', 'Look up…')));
    if (s.opts.length) return body.replaceChildren(...asked, h('p', '', s.mine ? 'Your honest answer?' : s.lock != null ? 'Locked in!' : `What did ${s.asker} say? Faster is better.`), ...options(s.opts, s.lock, i => { lock(i); [...body.querySelectorAll('.opt')].forEach((b, j) => { b.disabled = true; b.classList.add(i === j ? 'on' : 'off'); }); }), s.mine && s.lock == null ? pass : '');
    if (s.kind === 'number') { const d = dial(s.lo, s.hi, s.unit); return body.replaceChildren(...asked, ...d.el, btn('Lock it in', () => { lock(d.get()); key = ''; })); }
    if (s.kind === 'count') return body.replaceChildren(...asked, h('p', '', 'How many of us said this?'), h('div', 'names', ...Array.from({length: s.hi}, (_, i) => btn(String(i + 1), () => { lock(i + 1); key = ''; }))));
    if (s.kind === 'who') return body.replaceChildren(...asked, h('p', '', s.mine ? 'This one’s yours! Tap anyone to look innocent.' : 'Who said it? Faster is better.'), people([], id => { lock(id); key = ''; }));
    const need = s.twin ? 1 : 2; let on = [];
    const go = btn('Lock it in', () => { lock(on); key = ''; }), grid = people([], id => { on = on.includes(id) ? on.filter(x => x !== id) : [...on, id].slice(-need); [...grid.children].forEach((b, i) => b.classList.toggle('on', on.includes(s.others[i][0]))); go.disabled = on.length !== need; }); go.disabled = true;
    body.replaceChildren(...asked, h('p', '', s.twin ? 'You said this. Who else did?' : 'Two people said this. Pick both.'), grid, go);
  }
  function outcome(s) {
    const r = s.res, id = s.id, name = i => i === id ? 'you' : s.others.find(o => o[0] === i)?.[1], good = s.mine ? r.gain[id] > 0 : r.good.includes(id), pts = r.gain[id] || 0;
    const truth = r.void ? '' : s.opts.length ? s.opts[r.right] : s.kind === 'number' ? `${r.right} ${s.unit}` : s.kind === 'count' ? `${r.right} of ${s.hi}` : s.kind === 'pair' ? r.right.map(name).join(' and ') : name(r.right);
    if (!r.void) box.classList.add(good || pts ? 'good' : 'bad'); top.textContent = `${place(s.place)} with ${s.score}`;
    body.replaceChildren(mid(h('h2', '', r.void ? 'Skipped' : s.mine ? (pts ? 'You get paid!' : 'Nothing for you') : good ? (s.kind === 'number' ? 'Closest!' : 'Right!') : r.picks[id] == null ? 'Too slow' : pts ? 'Close!' : 'Nope'), h('div', 'pts', r.void ? '' : `+${pts}`), truth && h('div', 'quote', truth) || '', !s.mine && good && s.streak > 1 ? h('p', '', `${s.streak} in a row!`) : ''));
  }

  // ---- the final
  function bet(s) {
    top.textContent = 'The final';
    if (s.bet != null) return body.replaceChildren(mid(h('h2', '', s.bet ? `You bet ${s.bet}` : 'Playing it safe'), h('p', '', 'Waiting for the others…')));
    body.replaceChildren(h('h2', '', 'How well do you know everyone?'), h('p', '', 'Next you’ll match answers to people. Get at least half right and you win your bet. If not, you lose it.'), ...s.stakes.map((v, i) => { const n = h('strong', '', i ? `Bet ${v}` : 'No bet'), b = btn(n, () => api.send({t: 'bet', v: i}), 'opt'); n.style.cssText = 'flex:none;width:100px'; b.style.background = [TEAL, BLUE, RED][i]; b.append(h('span', '', ['Play it safe', 'Feeling good', 'I know these people'][i])); return b; }), h('p', '', `You have ${s.score}. You can’t go below zero.`));
  }
  function match(s) {
    top.textContent = 'Who wrote what?';
    if (s.lock) return body.replaceChildren(mid(h('h2', '', 'Locked in!'), h('p', '', 'Look up…')));
    const mine = {...s.part}, go = btn('Lock it in', () => { api.send({t: 'match', v: mine}); }, 'stick'), all = [];
    const paint = () => { for (const [i, id, b] of all) { b.classList.toggle('on', mine[i] === id); b.classList.toggle('used', mine[i] !== id && Object.values(mine).includes(id)); } const n = s.cards.length - Object.keys(mine).length; go.disabled = n > 0; go.textContent = n ? `${n} more to match` : 'Lock it in'; };
    const cards = s.cards.map(([i, w]) => h('div', 'ans', `“${w}”`, h('div', 'chips', ...s.others.map(([id, n, c]) => { const dot = h('i'); dot.style.background = c; const b = btn(dot, () => { const had = mine[i] === id; for (const k in mine) if (mine[k] === id) delete mine[k]; if (had) delete mine[i]; else mine[i] = id; paint(); api.send({t: 'part', v: mine}); }); b.append(n); all.push([i, id, b]); return b; }))));
    body.replaceChildren(h('h2', 'm', s.q), ...cards, go); paint(); box.scrollTop = 0;
  }
  function tally(s) {
    top.textContent = 'The final';
    if (!s.hits) return body.replaceChildren(mid(h('h2', '', 'Look up!'), h('p', '', 'The answers are coming in.')));
    const v = s.gained; box.classList.add(v > 0 ? 'good' : 'bad');
    body.replaceChildren(mid(h('h2', '', `${s.hits[0]} of ${s.hits[1]} right`), h('div', 'pts', v < 0 ? `−${-v}` : `+${v}`), h('p', '', s.bet ? (s.hits[0] * 2 >= s.hits[1] && s.hits[1] ? `You won your ${s.bet} bet!` : 'Your bet is gone.') : ''), h('p', '', `${place(s.place)} with ${s.score}`)));
  }

  return {
    update(s) {
      S = s; const ph = s.phase, secs = Math.ceil(s.timer); const timed = ['write', 'open', 'bet', 'match'].includes(ph) && !(ph === 'write' && !s.item);
      const label = timed ? String(secs) : ''; if (clk.textContent !== label) clk.textContent = label; clk.classList.toggle('hot', timed && secs <= (ph === 'write' ? 15 : 5));
      if (tapped && (ph !== 'open' || s.lock == null && Date.now() - tapped > 1500 || s.lock != null)) { if (ph === 'open' && s.lock == null) key = ''; tapped = 0; }
      const k = JSON.stringify([ph, s.n, ph === 'write' ? [s.step, s.item?.q] : 0, s.lock ?? null, s.bet ?? null, !!s.hits, s.award?.title]);
      if (k !== key) {
        const moved = key !== ''; key = k; box.classList.remove('good', 'bad'); if (ph !== 'write') { clearTimeout(timer); flush = null; onfill = null; note = null; if (moved && document.activeElement !== document.body) document.activeElement?.blur(); }
        if (ph === 'write') write(s); else if (['ask', 'open', 'hush'].includes(ph)) guess(s); else if (ph === 'reveal') outcome(s); else if (ph === 'bet') bet(s); else if (ph === 'match') match(s); else if (ph === 'unmask') tally(s);
        else if (ph === 'awards') { top.textContent = 'Awards'; const won = s.award.ids.includes(s.id); if (won) box.classList.add('good'); body.replaceChildren(mid(h('h2', '', won ? 'You won an award!' : 'Look up!'), won ? h('div', 'quote', s.award.title) : '', h('p', '', `${place(s.place)} with ${s.score}`))); }
        if (moved) box.scrollTop = 0;
      }
      if (note && s.note && note.textContent !== s.note) note.textContent = s.note;
      onfill?.(s);
    },
    event() {},
    stop() { flush?.(); clearTimeout(timer); document.removeEventListener('visibilitychange', hide); vv?.removeEventListener('resize', fit); vv?.removeEventListener('scroll', fit); },
  };
}
