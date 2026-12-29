import {h, css, strip, changed, paint, canvas, loop} from '/lib.js';
import {mix, layer, grain, vignette, pal, badge, dial, sfx, confetti, press, flash, calm} from '/fx.js';
const HAND = '"Chalkboard SE","Marker Felt","Comic Neue",ui-rounded,system-ui,sans-serif';
css('scribble', `
.scr { background:#2866cf; color:#fff; font-family:${HAND} }
.scr>canvas { position:absolute; inset:0; width:100%; height:100% }
.scr .book { position:absolute; left:3.4vw; top:15.5vh; height:69vh; aspect-ratio:1; filter:drop-shadow(0 1.6vh 1.4vh #0b1c4a88) }
.scr .book::before { content:''; position:absolute; inset:0; background:#e8e2d2; transform:rotate(1.6deg) translate(.5vw,.4vh); border-radius:.5vw } .scr .book::after { content:''; position:absolute; left:3%; right:3%; top:-2.2vh; height:4vh; background:radial-gradient(ellipse at 50% 78%,#1a2a55 0 26%,#0000 28%) 0 0/2.4vw 100%,linear-gradient(90deg,#0000 44%,#f1f4f8 46%,#8d99ad 54%,#0000 56%) 0 0/2.4vw 88% repeat-x }
.scr .paper { position:absolute; inset:0; background:#fffdf7; border-radius:.5vw; overflow:hidden } .scr .paper canvas { width:100%; height:100%; display:block }
.scr .cover { position:absolute; inset:0; background:#fffdf7 radial-gradient(#dbe3f3 .12vw,#0000 .14vw) 0 0/1.8vw 1.8vw; color:#1b2a4a; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; font-size:3.5vw; line-height:1.1; font-weight:900; padding:2vw; text-wrap:balance } .scr .cover small { font-size:1.75vw; line-height:1.25; font-weight:700; margin-top:1.6vh; color:#3e5688 }
.scr .nib { position:absolute; left:0; top:0; width:8vh; height:8vh; pointer-events:none; opacity:0; transition:transform .06s linear,opacity .3s; background:linear-gradient(#0000,#0000); z-index:2 } .scr .nib.on { opacity:1 } .scr .nib canvas { width:100%; height:100% }
.scr .mask { position:absolute; left:3vw; right:13vw; top:3vh; height:10.4vh; display:flex; align-items:center; gap:.42vw; font-size:4vw; font-weight:900; white-space:nowrap; text-shadow:0 .25vw 0 #1a3f8c }
.scr .mask i { font-style:normal; flex:0 1 4.1vw; min-width:0; height:8.4vh; display:grid; place-items:center; background:linear-gradient(#ffe9bd,#f1cd8c); color:#3b2411; border-radius:.5vw; box-shadow:0 .7vh 0 #b98743,0 1vh 1.2vh #0b1c4a77; line-height:1; text-shadow:none } .scr .mask i:nth-child(3n) { transform:rotate(-1.6deg) } .scr .mask i:nth-child(4n+1) { transform:rotate(1.3deg) }
.scr .mask i.blank { background:#17418f; box-shadow:inset 0 .5vh .7vh #0a245c } .scr .mask i.gap { flex:0 1 1.5vw; background:none; box-shadow:none } .scr .mask i.new { animation:scr-tile .5s var(--d,0s) both cubic-bezier(.3,1.6,.5,1) } .scr .mask.done i:not(.gap) { background:linear-gradient(#fff3a8,#ffd034); box-shadow:0 .7vh 0 #c98a08,0 1vh 1.2vh #0b1c4a77 }
@keyframes scr-tile { from { transform:translateY(-8vh) rotateX(90deg) scale(1.5); opacity:0 } }
.scr .clock { position:absolute; right:2.6vw; top:2.6vh; font-size:3.5vw; --ring:#ffd34d; --back:#17418f; --hot:#ff6b5e; box-shadow:0 .7vh 1.6vh #0b1c4a99 }
.scr .side { position:absolute; left:calc(7vw + 69vh); width:27vw; top:16vh; height:66vh; display:flex; flex-direction:column; justify-content:flex-end; gap:1.3vh; }
.scr .say { font-size:2vw; line-height:1.12; background:#fff6a8; color:#2a2a18; padding:.8vw 1.1vw .8vw .8vw; overflow-wrap:anywhere; align-self:flex-start; max-width:100%; display:flex; align-items:center; gap:.7vw; box-shadow:0 .6vh 1.2vh #0b1c4a66; transform:rotate(var(--r)); border-radius:.15vw .15vw 1.2vw .15vw } .scr .say:nth-child(3n) { background:#ffd0dd } .scr .say:nth-child(3n+1) { background:#c9f2d0 } .scr .say i { flex:none; width:2.9vw; height:2.9vw } .scr .say span { min-width:0 }
.scr .say.new { animation:scr-note .38s var(--d,0s) both cubic-bezier(.3,1.6,.5,1) } @keyframes scr-note { from { transform:translateX(8vw) rotate(9deg) scale(1.3); opacity:0 } }
.scr .say.ok { background:linear-gradient(#ffe45c,#ffc21a) !important; color:#3b2411; font-weight:900; font-size:2.5vw; border-radius:.8vw; box-shadow:0 0 0 .3vw #fff,0 .9vh 1.6vh #0b1c4a88 }
.scr .strip { right:27vw; font-family:ui-rounded,system-ui,sans-serif }
.sb { height:100%; background:#2866cf linear-gradient(#ffffff14 1px,#0000 1px) 0 0/26px 26px; color:#fff; padding:12px 14px; display:flex; flex-direction:column; gap:11px; overflow:auto; font-family:${HAND} }
.sb h2 { font-size:27px; line-height:1.15; text-wrap:balance; text-shadow:0 2px 0 #1a3f8c } .sb p { font-size:19px; line-height:1.3; min-height:1.3em } .sb .clk { float:right; margin-left:12px; font-variant-numeric:tabular-nums; background:#17418f; border-radius:12px; padding:3px 12px } .sb .clk:empty { display:none } .sb .clk.hot { background:#e23b3b }
.sb .paper { width:100%; max-width:min(100%,58dvh); aspect-ratio:1; margin:0 auto; background:#fffdf7; touch-action:none; display:block; border-radius:8px; flex:none; box-shadow:0 8px 0 #17418f,0 12px 20px #0b1c4a88 }
.sb .tools { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; padding-top:8px } .sb .tools button { width:42px; height:42px; padding:0; border-radius:50%; border:3px solid #fff; font-size:17px; box-shadow:0 4px 0 #17418f,inset 0 -6px 8px #0003,inset 0 5px 6px #fff5; transition:transform .15s } .sb .tools button.on { outline:4px solid #ffd34d; transform:translateY(-4px) scale(1.08) } .sb .tools .w { background:#fff; color:#1b2a4a } .sb .tools .w::before { content:''; display:block; width:var(--dot); height:var(--dot); border-radius:50%; background:#1b2a4a; margin:auto }
.sb .row { display:flex; gap:8px } .sb .row button { flex:1; padding:12px 6px; font-size:19px; background:#17418f; color:#fff; box-shadow:0 4px 0 #0f2d66 }
.sb .mask { display:flex; flex-wrap:wrap; justify-content:center; gap:5px; padding:10px 0 } .sb .mask .wd { display:flex; gap:4px } .sb .mask { gap:10px 18px !important }
.sb .mask i { font:900 25px/1 ${HAND}; width:29px; height:39px; display:grid; place-items:center; background:linear-gradient(#ffe9bd,#f1cd8c); color:#3b2411; border-radius:6px; box-shadow:0 4px 0 #b98743 } .sb .mask i.blank { background:#17418f; box-shadow:inset 0 3px 5px #0a245c } .sb .mask i.gap { width:12px; background:none; box-shadow:none }
.sb form { display:flex; flex-direction:column; gap:12px } .sb form button,.sb .opt { box-shadow:0 6px 0 #b98006 } .sb input { box-shadow:inset 0 3px 6px #1b2a4a44 } .sb .opt { font-size:26px; padding:20px 12px; background:#fff6a8; color:#2a2a18; box-shadow:0 7px 14px #0b1c4a77; border-radius:3px 3px 22px 3px } .sb .opt:nth-of-type(2) { background:#ffd0dd; transform:rotate(.8deg) } .sb .opt:nth-of-type(3) { background:#c9f2d0; transform:rotate(-.8deg) } .sb .opt small { display:block; font-size:15px; font-weight:700 }
.sb .face { width:210px; height:210px; margin:18px auto 0; flex:none }
.sb.got { background-color:#1f8f58 } .sb.got .clk { background:#0f5c36 } .sb.got h2 { text-shadow:none } .sb .gain { font-size:76px; line-height:1; font-weight:900; color:#ffd34d; text-shadow:0 4px 0 #0005; text-align:center; animation:sb-in .5s cubic-bezier(.3,1.7,.5,1) } .sb .gain + p { text-align:center } @keyframes sb-in { from { transform:scale(.2) rotate(-14deg) } }
@media (prefers-reduced-motion:reduce) { .scr .new,.sb .gain { animation:none !important } }
`);
const desk = layer((g, W, H) => {                         // a painty craft table
  const u = H / 100, v = g.createRadialGradient(W * .42, H * .4, 0, W * .42, H * .4, W * .75); v.addColorStop(0, '#3f86ee'); v.addColorStop(1, '#1c4bab'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i * 5 * u < W; i++) { g.lineWidth = i % 4 ? 1 : 2.5; g.beginPath(); g.moveTo(i * 5 * u, 0); g.lineTo(i * 5 * u, H); if (i * 5 * u < H) { g.moveTo(0, i * 5 * u); g.lineTo(W, i * 5 * u); } g.stroke(); }
  const r = i => ((Math.sin(i * 91.7) * 9371.3) % 1 + 1) % 1, blot = (x, y, s, c, n) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, d = s * (.72 + .5 * r(i * 3 + n)); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); for (let i = 0; i < 9; i++) { const a = r(i + n * 7) * 6.283, d = s * (1.3 + r(i + n) * 1.1); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s * .16 * r(i * 5 + n), 0, 7); g.fill(); } };
  g.globalAlpha = .55; blot(W * .985, H * .47, 9 * u, '#ff7ab0', 1); blot(W * .52, H * .07, 5 * u, '#ffd034', 4); blot(W * .7, H * .99, 8 * u, '#35c48a', 7); blot(W * .01, H * .93, 9 * u, '#ff8a3c', 9); g.globalAlpha = 1;
  const pencil = (x, y, a, c, len) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(10,28,74,.28)'; g.fillRect(-len / 2 + u, u * 1.1, len + 4 * u, 2.8 * u); for (const [o, k] of [[0, mix(c, '#ffffff', .3)], [.95, c], [1.9, mix(c, '#000000', .25)]]) { g.fillStyle = k; g.fillRect(-len / 2, o * u, len, .97 * u); } g.fillStyle = '#f3cf9b'; g.beginPath(); g.moveTo(len / 2, 0); g.lineTo(len / 2 + 5 * u, 1.4 * u); g.lineTo(len / 2, 2.85 * u); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(len / 2 + 3.4 * u, .95 * u); g.lineTo(len / 2 + 5 * u, 1.4 * u); g.lineTo(len / 2 + 3.4 * u, 1.9 * u); g.fill(); g.fillStyle = '#d7dde6'; g.fillRect(-len / 2 - 2 * u, 0, 2 * u, 2.85 * u); g.fillStyle = '#ff8fa8'; g.beginPath(); g.roundRect(-len / 2 - 4.4 * u, 0, 2.6 * u, 2.85 * u, u); g.fill(); g.restore(); };
  pencil(W * .9, H * .235, -.16, '#ff5a4d', 24 * u); pencil(W * .925, H * .285, -.05, '#ffc21a', 20 * u); pencil(W * .885, H * .335, -.24, '#35c48a', 22 * u); vignette(g, W, H, .42, '#06173f'); grain(g, W, H, .07);
});
const load = async id => (await fetch('/art/' + id)).json();
const letters = (el, text, was = '', all = false) => el.replaceChildren(...[...text].map((c, i) => { const e = h('i', c === ' ' ? 'gap' : c === '_' ? 'blank' : 'tile' + (all || was[i] !== c ? ' new' : ''), c === '_' || c === ' ' ? '' : c.toUpperCase()); if (all) e.style.setProperty('--d', i * .05 + 's'); return e; }));
export function screen(root, api) {
  root.className = 'scr'; const {g: bg, fit} = canvas(root, 1.5), mask = h('div', 'mask'), clock = dial('clock'), cv = h('canvas'), cover = h('div', 'cover'), side = h('div', 'side'), bar = h('div'), nib = h('div', 'nib'), fx = sfx(api);
  root.append(mask, clock.el, h('div', 'book', h('div', 'paper', cv, cover), nib), side, bar); cv.width = cv.height = 1000; const g = cv.getContext('2d');
  let S = null, art = [], last = 0, turn = 0, wasMask = '', shown = 0, joy = 0, laugh = 0, rest = 0, tip = [500, 500];
  const redraw = () => { g.clearRect(0, 0, 1000, 1000); paint(g, art, 1000); };
  const pen = c => { if (nib._c === c) return; nib._c = c; const k = h('canvas'), q = k.getContext('2d'); k.width = k.height = 160; q.translate(4, 156); q.rotate(-.8); q.fillStyle = '#f3cf9b'; q.beginPath(); q.moveTo(0, 0); q.lineTo(40, -14); q.lineTo(40, 14); q.fill(); q.fillStyle = c; q.beginPath(); q.moveTo(0, 0); q.lineTo(15, -5); q.lineTo(15, 5); q.fill(); q.fillRect(40, -14, 120, 28); q.fillStyle = 'rgba(255,255,255,.35)'; q.fillRect(40, -14, 120, 9); q.strokeStyle = 'rgba(20,30,60,.7)'; q.lineWidth = 3; q.strokeRect(40, -14, 140, 28); nib.replaceChildren(k); };
  const stop = loop((T, dt) => {                           // the table, and the artist hard at work beside the drawing
    const [W, H] = fit(); desk(bg, W, H); if (!S) return; const u = H / 100, cur = S.ps.find(p => p.id === S.cur), busy = rest > 0; rest -= dt; joy = Math.max(0, joy - dt); laugh = Math.max(0, laugh - dt); if (!busy) nib.classList.remove('on'); if (!cur) return;
    const x = W * .84, y = H * .80, hop = joy > 0 && !calm ? Math.abs(Math.sin(T * 9)) * 5 * u : 0, end = S.phase === 'reveal', good = end && S.got.length; bg.fillStyle = 'rgba(8,24,70,.35)'; bg.beginPath(); bg.ellipse(x + u, y + u, 21 * u, 5 * u, 0, 0, 7); bg.fill();
    pal(bg, x, y - hop, 17.5 * u, cur.c, {t: T, hat: 'beret', yaw: S.phase === 'choose' ? 1.571 + Math.sin(T) * .5 : end ? 1.571 : 2.25, look: S.phase === 'choose' ? [Math.sin(T * 1.3), -1] : end ? [0, 0] : [-1, (tip[1] - 500) / 600], mood: joy > 0 || good ? 'happy' : end ? 'sad' : laugh > 0 ? 'wow' : S.timer <= 10 && S.phase === 'draw' ? 'scared' : 'ok', wave: joy > 0 || good ? 1 : 0, squash: busy ? Math.sin(T * 16) * .018 : Math.sin(T * 2.4) * .012, ground: false});
    if (S.phase === 'choose') for (let i = 0; i < 3; i++) { const q = (T * .8 + i / 3) % 1; bg.globalAlpha = Math.sin(q * 3.14); bg.fillStyle = '#fff'; bg.font = `900 ${7 * u}px ${HAND}`; bg.textAlign = 'center'; bg.fillText('?', x + (i - 1) * 11 * u, y - (43 + q * 7) * u); bg.globalAlpha = 1; }
  });
  return {
    update(s) {
      const who = id => s.ps.find(p => p.id === id), cur = who(s.cur), phase = S?.phase; S = s;
      if (s.turn !== turn) { const joined = !turn && s.phase !== 'choose'; turn = s.turn; art = []; shown = 0; redraw(); if (joined) load(s.cur).then(a => { art = a; redraw(); }).catch(() => {}); }
      clock.set(s.phase === 'reveal' ? null : s.timer); if (s.phase === 'draw' && s.timer !== last && s.timer <= 10) fx.tick(s.timer <= 5 ? 1 : 0); last = s.timer;
      if (cover.hidden !== (s.phase !== 'choose')) { cover.hidden = s.phase !== 'choose'; if (!cover.hidden && !calm) cover.animate([{transform: 'translateY(-100%)'}, {transform: 'none'}], {duration: 380, easing: 'ease-out'}); }
      if (changed(cover, [s.turn])) cover.replaceChildren(`${cur?.n} is choosing a word…`, h('small', '', `Drawing ${s.turn} of ${s.turns}. Get your phones ready to guess!`));
      if (changed(mask, [s.phase, s.mask, s.word, cur?.n])) { mask.classList.toggle('done', !!s.word); if (s.phase === 'reveal') s.word ? letters(mask, s.word, '', true) : mask.replaceChildren(`${cur?.n} left the drawing board`); else if (s.phase === 'choose') mask.replaceChildren(`${cur?.n} is up!`); else { if (phase === 'draw') fx.pop(); letters(mask, s.mask, wasMask, phase !== 'draw'); } wasMask = s.mask; }
      if (changed(side, [s.phase, s.feed, s.gain])) {
        const list = s.phase === 'reveal' ? Object.entries(s.gain).sort((a, b) => b[1] - a[1]).map(([id, v]) => [who(+id), `${who(+id)?.n}  +${v}`, v > 0]) : s.feed.slice(-6).map(f => [who(f.id), f.ok ? `${who(f.id)?.n} got it!` : `${who(f.id)?.n}: ${f.w}`, f.ok]);
        const size = s.phase === 'reveal' ? 0 : s.feed.length, sig = JSON.stringify(s.feed.at(-1) || 0), add = s.phase === 'reveal' ? 99 : size > shown || sig !== side._last ? 1 : 0; shown = size; side._last = sig;
        side.replaceChildren(...list.map(([p, t, ok], i) => { const e = h('div', 'say' + (ok ? ' ok' : '') + (i >= list.length - add ? ' new' : ''), p && h('i', '', badge(p.c, 48, {mood: ok ? 'happy' : 'ok'})), h('span', '', t)); e.style.setProperty('--r', ((t.length * 7) % 5 - 2) * .7 + 'deg'); if (add > 1) e.style.setProperty('--d', .5 + i * .16 + 's'); return e; }));
      }
      strip(bar, s.ps, p => p.id === s.cur ? 'draws' : s.got.includes(p.id) ? '✓' : '', p => p.id === s.cur, {mood: p => s.got.includes(p.id) ? 'happy' : p.on ? 'ok' : 'sleepy'});
    },
    event(e) {
      if (e.k === 'ink') { if (e.new || !art.length) art.push({c: e.c, w: e.w, p: [...e.p]}); else art.at(-1).p.push(...e.p); const p = art.at(-1).p; paint(g, [{...art.at(-1), p: p.slice(Math.max(0, p.length - e.p.length - 2))}], 1000);
        tip = p.slice(-2); rest = .5; pen(e.c === '#ffffff' ? '#f7a8b8' : e.c); nib.classList.add('on'); nib.style.transform = `translate(${tip[0] * .069}vh,${tip[1] * .069 - 8}vh)`; }
      else if (e.k === 'undo') { art.pop(); redraw(); fx.page(); } else if (e.k === 'clear') { art = []; redraw(); fx.page(); if (!calm) cv.animate([{transform: 'none', opacity: 1}, {transform: 'translate(30%,-60%) rotate(20deg)', opacity: 0}], {duration: 260}); }
      else if (e.k === 'got') { fx.ding(); fx.pop(); joy = 1.4; flash(root, '#ffd34d', .3); } else if (e.k === 'nope') { api.tone(260, 220, .07, 'triangle', .08); laugh = .5; }
      else if (e.k === 'go') { api.tone(523, 1046, .25); fx.page(); } else if (e.k === 'reveal') { if (e.ok) { fx.win(); confetti(root, {n: 90}); } else fx.lose(); }
    }, stop() { stop(); S = null; }};
}
const COLORS = ['#1b1b22', '#e23b3b', '#f59a23', '#f7d13d', '#2fa65a', '#2f7de1', '#8a4fd0', '#f291b6', '#8a5a36', '#ffffff'], WIDTHS = [8, 22, 55];
export function phone(root, api) {
  const box = h('div', 'sb'), clk = h('span', 'clk'); root.append(box); press(box);
  let cv, g, strokes = [], cur = null, finger = null, sent = 0, fresh = true, color = COLORS[0], width = WIDTHS[0], key = '', live = false, note, mask, found;
  const redraw = () => { g.clearRect(0, 0, 800, 800); paint(g, strokes, 800); };
  const flush = () => { if (!cur || cur.p.length <= sent) return; for (; sent < cur.p.length; sent += 300) { api.send({t: 'ink', new: fresh, c: cur.c, w: cur.w, p: cur.p.slice(sent, sent + 300)}); fresh = false; } sent = cur.p.length; };
  const timer = setInterval(() => { if (live) flush(); }, 50);
  const lift = () => { flush(); cur = null; finger = null; };
  const btn = (t, f, c = '') => { const b = h('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  function drawing(s) {
    cv = h('canvas', 'paper'); cv.width = cv.height = 800; g = cv.getContext('2d'); strokes = []; cur = null; finger = null; live = true;
    load(s.id).then(a => { strokes = [...a, ...strokes]; redraw(); }).catch(() => {});
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.round(Math.min(1, Math.max(0, v)) * 1000)); };
    cv.onpointerdown = e => { if (finger !== null) return; finger = e.pointerId; try { cv.setPointerCapture(finger); } catch {} cur = {c: color, w: width, p: at(e)}; strokes.push(cur); sent = 0; fresh = true; redraw(); };
    cv.onpointermove = e => { if (e.pointerId !== finger || !cur) return; const [x, y] = at(e), p = cur.p; if (Math.hypot(x - p.at(-2), y - p.at(-1)) < 5) return; p.push(x, y); paint(g, [{...cur, p: p.slice(-4)}], 800); };
    cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === finger) lift(); };
    const tools = h('div', 'tools'), pick = () => tools.replaceChildren(
      ...COLORS.map((c, i) => { const b = btn('', () => { color = c; pick(); }, c === color ? 'on' : ''); b.style.background = c; b.setAttribute('aria-label', c === '#ffffff' ? 'White, rubs out' : 'Colour ' + (i + 1)); return b; }),
      ...WIDTHS.map((w, i) => { const b = btn('', () => { width = w; pick(); }, 'w' + (w === width ? ' on' : '')); b.style.setProperty('--dot', [7, 15, 26][i] + 'px'); b.setAttribute('aria-label', ['Thin', 'Medium', 'Thick'][i] + ' line'); return b; })); pick();
    found = h('p');
    box.replaceChildren(h('h2', '', clk, 'Draw: ' + s.word), cv, tools, h('div', 'row', btn('Undo', () => { lift(); strokes.pop(); redraw(); api.send({t: 'undo'}); }), btn('Clear', () => { lift(); strokes = []; redraw(); api.send({t: 'clear'}); })), found);
  }
  function guessing(s) {
    const inp = h('input'), form = h('form', '', inp, h('button', '', 'Guess')); Object.assign(inp, {maxLength: 32, autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'send', placeholder: 'type your guess'}); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('aria-label', 'Your guess');
    form.onsubmit = e => { e.preventDefault(); if (inp.value.trim()) api.send({t: 'guess', w: inp.value}); inp.value = ''; inp.focus(); };
    mask = h('div', 'mask'); note = h('p'); note.setAttribute('role', 'status'); box.replaceChildren(h('h2', '', clk, `What is ${s.who} drawing?`), mask, form, note);
  }
  let hue = '#888888'; const face = mood => h('div', 'face', badge(hue, 210, {hat: 'beret', mood}));
  return {update(s) {
    hue = s.color; clk.textContent = s.phase === 'reveal' ? '' : s.timer; clk.classList.toggle('hot', s.timer <= 10); const k = [s.turn, s.phase, s.mine, s.got && s.phase === 'draw'].join();
    if (k !== key) {
      key = k; if (live) { lift(); live = false; } box.classList.toggle('got', s.got && s.phase === 'draw');
      if (s.phase === 'choose') box.replaceChildren(...(s.mine ? [h('h2', '', clk, 'Your turn! Pick a word to draw'), ...s.options.map((o, i) => { const b = btn(o, () => api.send({t: 'choose', i}), 'opt'); b.append(h('small', '', s.levels[i])); return b; })] : [h('h2', '', clk, `${s.who} is choosing a word…`), h('p', '', 'Watch the big screen and get ready to type.'), face('ok')]));
      else if (s.phase === 'reveal') box.replaceChildren(h('h2', '', s.word ? `It was “${s.word}”` : 'Drawing skipped'), h('div', 'gain', '+' + s.gain), h('p', '', `${s.score} points in total`), face(s.gain ? 'happy' : 'sad'));
      else if (s.mine) drawing(s);
      else if (s.got) box.replaceChildren(h('h2', '', clk, 'You got it!'), h('div', 'gain', '+' + s.gain), h('p', '', 'Shh. Don’t say it out loud.'), face('happy'));
      else guessing(s);
    }
    if (s.phase !== 'draw') return;
    if (s.mine) found.textContent = s.found ? `${s.found} guessed it!` : 'No letters or numbers, please.';
    else if (!s.got) { if (changed(mask, s.mask)) mask.replaceChildren(...s.mask.split(' ').map(w => { const e = h('div', 'wd'); letters(e, w); return e; })); note.textContent = s.note; }
  }, event() {}, stop() { clearInterval(timer); }};
}
