import {h, css, strip, canvas, loop, changed} from '/lib.js';
import {clamp, lerp, follow, ease, mix, alpha, layer, glow, grain, vignette, halftone, particles, shaker, star, pal, badge, sfx, press, calm} from '/fx.js';
// The look: a loud printed comic. Ink outlines, halftone dots, one hot colour that gets hotter.
const FONT = 'Impact,"Avenir Next Condensed","Arial Narrow",ui-rounded,sans-serif', INK = '#1d0b0a', SUN = '#ffd22e';
css('fuse', `
.fuse { background:#e2491c; color:#fff }
.fuse>canvas { position:absolute; inset:0; width:100%; height:100% }
.fp { background:#e2491c repeating-conic-gradient(from 0deg at 50% 34%,#ffffff12 0 9deg,#0000 9deg 18deg); color:#fff; height:100%; padding:16px 18px; display:flex; flex-direction:column; align-items:center; gap:12px; text-align:center }
.fp>* { max-width:100% }
.fp.mine { background:#5a0f0a repeating-conic-gradient(from 0deg at 50% 34%,#ff3b1f40 0 9deg,#0000 9deg 18deg); box-shadow:inset 0 0 0 10px ${SUN} }
.fp .who { font:400 28px/1.12 ${FONT}; letter-spacing:.02em; text-shadow:0 2px 0 ${INK}; text-wrap:balance; min-height:32px }
.fp .bomb { position:relative; width:min(54vw,30dvh); aspect-ratio:1; flex:none; margin-top:44px; border-radius:50%; background:radial-gradient(circle at 34% 28%,#8a7f86 0,#453a40 16%,#211a1f 52%,#0d090b); box-shadow:0 0 0 5px ${INK},0 12px 0 #00000040; display:grid; place-items:center; transition:transform .3s cubic-bezier(.3,1.7,.5,1); transform:scale(.8) }
.fp .bomb::before { content:''; position:absolute; top:-13%; left:58%; width:27%; height:20%; background:#382f35; border:4px solid ${INK}; border-radius:6px; transform:rotate(26deg) } .fp .bomb::after { content:''; position:absolute; top:-30%; left:80%; width:34%; aspect-ratio:1; background:radial-gradient(#fff,#ffe37a 38%,#ff9d1e); clip-path:polygon(50% 0,60% 33%,93% 15%,71% 45%,100% 62%,66% 63%,72% 100%,50% 71%,26% 98%,33% 63%,0 61%,30% 44%,8% 14%,41% 33%) }
.fp.mine .bomb { transform:none; margin-top:58px } .fp.mine .bomb::after { animation:fp-spark .35s steps(2) infinite } @keyframes fp-spark { 50% { transform:rotate(38deg) scale(1.25) } }
.fp .syl { font:400 78px/1 ${FONT}; letter-spacing:.03em; color:${SUN}; position:relative; z-index:1 } .fp .bomb.wait .syl { opacity:.55 }
.fp .lives { background:#2a0b08cc; padding:9px 16px; border-radius:24px; display:flex; gap:7px; justify-content:center; min-height:30px } .fp .lives i { width:32px; height:29px; background:#ff3d57; clip-path:path('M16 28C6 20 0 14 0 8a8 8 0 0 1 16-3a8 8 0 0 1 16 3c0 6-6 12-16 20z') } .fp .lives i.gone { background:#0005 }
.fp .note { font-size:21px; min-height:28px; color:${SUN}; text-shadow:0 2px 0 ${INK} }
.fp input { text-align:center; font:400 34px/1 ${FONT}; letter-spacing:.03em; text-transform:uppercase; border:5px solid ${INK}; border-radius:12px; padding:14px; flex:none }
.fp.mine input { outline:5px solid ${SUN} } .fp.shake input { animation:fp-no .35s } @keyframes fp-no { 25% { transform:translateX(-10px) } 50% { transform:translateX(9px) } 75% { transform:translateX(-6px) } }
.fp .me { width:190px; height:190px; margin:20px auto; flex:none }
@media (max-height:560px) { .fp { gap:7px; padding-top:9px } .fp .bomb { width:21dvh; margin-top:22px } .fp .syl { font-size:46px } .fp .who { font-size:23px } }
@media (prefers-reduced-motion:reduce) { .fp .bomb::after,.fp.shake input { animation:none !important } }
`);

const rays = layer((g, D) => { g.translate(D / 2, D / 2); const v = g.createRadialGradient(0, 0, 0, 0, 0, D / 2); v.addColorStop(0, '#ff8f35'); v.addColorStop(.42, '#ea4f1d'); v.addColorStop(1, '#b52a14'); g.fillStyle = v; g.fillRect(-D / 2, -D / 2, D, D); g.fillStyle = 'rgba(255,196,60,.20)'; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, D, a, a + Math.PI / 16); g.fill(); } });
const print = layer((g, W, H) => {                        // halftone border and the round stage
  g.save(); g.beginPath(); g.rect(0, 0, W, H); halftone(g, W, H, {color: '#7c130b', gap: H / 46, from: -.5, to: 1, a: .32}); g.translate(0, H); g.scale(1, -1); halftone(g, W, H, {color: '#7c130b', gap: H / 46, from: -.9, to: .9, a: .26}); g.restore();
  const u = Math.min(W * .62, H) / 100, cx = W / 2, cy = H * .5; for (const [dy, c] of [[5.5, '#1d0b0a'], [4, '#7a1d12'], [0, '#ffb52b']]) { g.fillStyle = c; g.beginPath(); g.ellipse(cx, cy + dy * u, 66 * u, 37 * u, 0, 0, 7); g.fill(); }
  g.save(); g.beginPath(); g.ellipse(cx, cy, 66 * u, 37 * u, 0, 0, 7); g.clip(); const v = g.createRadialGradient(cx, cy, 5 * u, cx, cy, 66 * u); v.addColorStop(0, '#ffdf72'); v.addColorStop(.6, '#ffb52b'); v.addColorStop(1, '#f08a18'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.translate(0, cy - 37 * u); halftone(g, W, 74 * u, {color: '#d65a10', gap: 2.1 * u, from: -.5, to: .85, a: .4}); g.restore();
  g.strokeStyle = INK; g.lineWidth = .9 * u; g.beginPath(); g.ellipse(cx, cy, 66 * u, 37 * u, 0, 0, 7); g.stroke(); g.lineWidth = .5 * u; g.strokeStyle = 'rgba(29,11,10,.35)'; g.beginPath(); g.ellipse(cx, cy, 33 * u, 18 * u, 0, 0, 7); g.stroke(); vignette(g, W, H, .42, '#4a0705'); grain(g, W, H, .08);
});
function heart(g, x, y, s, c) { g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.7, y - s * .1, x - s * .9, y - s * 1.3, x, y - s * .4); g.bezierCurveTo(x + s * .9, y - s * 1.3, x + s * 1.7, y - s * .1, x, y + s); g.lineWidth = s * .55; g.strokeStyle = INK; g.stroke(); g.fillStyle = c; g.fill(); }

export function screen(root, api) {
  root.className = 'fuse'; const {g, fit} = canvas(root, 1.5), bar = h('div'), fx = sfx(api), bits = particles(320), shake = shaker(calm); root.append(bar);
  let S = null, boom = 9, tick = 0, bx = 0, by = 0, heat = 0, pass = 9, from = 0, no = 9, pop = 9, syl = '', born = 0, toss = null;
  const text = (t, x, y, px, c = '#fff', line = INK) => { g.font = `400 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (line) { g.strokeStyle = line; g.lineWidth = px * .2; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); };
  const place = (W, H) => { const u = Math.min(W * .62, H) / 100, n = S.ps.length, off = n % 2 ? -1.571 : -1.571 + Math.PI / n; return {u, cx: W / 2, cy: H * .47, pos: i => { const a = off + i / n * 6.283; return [W / 2 + Math.cos(a) * u * (n > 6 ? 58 : 54), H * .5 + Math.sin(a) * u * 30, a]; }}; };
  const stop = loop((T, dt) => {
    const [W, H] = fit(); if (!S) return; const {u, cx, cy, pos} = place(W, H), ci = S.ps.findIndex(p => p.id === S.cur), turn = S.phase === 'turn', [tx, ty] = pos(Math.max(0, ci)), D = Math.hypot(W, H) * 1.05;
    heat = follow(heat, turn ? S.heat : 0, 4, dt); boom += dt; pass += dt; no += dt; pop += dt; born += dt; g.save(); shake.apply(g, dt);
    g.save(); g.translate(cx, cy); g.rotate(calm ? 0 : T * (.03 + heat * .05)); g.translate(-D / 2, -D / 2); rays(g, D, D); g.restore(); print(g, W, H);
    if (heat > .05) { const k = heat * (.35 + .25 * Math.sin(T * (5 + heat * 14))); glow(g, cx, cy, u * 95, '#ff2200', k * .7); }
    if (turn) { const v = g.createRadialGradient(tx, ty, 0, tx, ty, u * 17); v.addColorStop(0, 'rgba(255,255,235,.95)'); v.addColorStop(.75, 'rgba(255,248,200,.55)'); v.addColorStop(1, 'rgba(255,248,200,0)'); g.fillStyle = v; g.beginPath(); g.ellipse(tx, ty + u * 5, u * 17, u * 8, 0, 0, 7); g.fill(); }
    const order = S.ps.map((p, i) => i).sort((a, b) => pos(a)[1] - pos(b)[1]), one = i => {
      const p = S.ps[i], [x, y] = pos(i), me = i === ci && S.phase !== 'intro', lives = Math.max(0, S.lives[p.id] || 0), dead = !lives, hit = me && S.phase === 'boom', r = u * (me ? 7.4 : 5.9), away = Math.atan2(cy - y, cx - x);
      g.globalAlpha = dead && !hit ? .55 : p.on ? 1 : .5; const jump = !me && toss && pass < .5 && p.id === from ? Math.sin(pass / .5 * Math.PI) * u * 6 : 0, jit = me && turn && heat > .4 && !calm ? Math.sin(T * 60) * u * .3 * heat : 0;
      pal(g, x + jit, y + u * 6 - jump, r, hit && boom < 2.4 ? '#4a4248' : p.c, {t: T, seed: i, yaw: hit || !turn ? 1.571 : lerp(1.571, Math.atan2(Math.max(.35, Math.sin(away)), Math.cos(away)), .8), look: [Math.sign(cx - x) * .6, y < cy ? .7 : -.7], mood: hit ? 'dizzy' : dead ? 'out' : S.phase === 'boom' ? 'wow' : S.phase === 'intro' ? 'happy' : me ? (heat > .45 ? 'scared' : no < .8 ? 'sad' : 'angry') : jump ? 'happy' : heat > .6 ? 'scared' : 'ok', wave: jump || S.phase === 'intro' && (T + i) % 2 < .6 ? 1 : 0, squash: Math.sin(T * (me ? 9 : 3) + i) * (me ? .03 : .014)});
      if (hit && boom < 2.2 && !calm && Math.random() < .3) bits.emit({x, y: y - u * 5, n: 1, color: '#3a3036', shape: 'smoke', angle: -1.57, spread: .6, speed: u * 14, life: 1.2, size: u * 2.4, grow: 1.5});
      const top = y + u * 6 - r * 2.42; text(p.n, x, top - u * .4, u * (me ? 5 : 4.1), me && turn ? SUN : '#fff'); const max = Math.max(S.max || 1, lives), s = u * Math.min(1.25, 5.5 / max);
      if (dead) text('OUT', x, y + u * 9.4, u * 3.6, '#ffb8a8'); else for (let k = 0; k < max; k++) heart(g, x + (k - (max - 1) / 2) * s * 3, y + u * 9.3, s, k < lives ? '#ff3d57' : '#6b2018');
      g.globalAlpha = 1;
    };
    order.filter(i => pos(i)[1] < cy + u * 6).forEach(one);
    const lean = turn ? 1 : 0; bx = follow(bx, lean * Math.sign(tx - cx) * Math.min(1, Math.abs(tx - cx) / (u * 30)) * u * 9, 7, dt); by = follow(by, lean * Math.sign(ty - cy) * u * 2.5, 7, dt);
    if (S.phase !== 'boom') {
      const px = cx + bx, py = cy + by + u * 1.6, hop = pass < .35 ? Math.sin(pass / .35 * Math.PI) * u * 5 : 0, s = (1 + Math.sin(T * (4 + heat * 24)) * (.012 + heat * .045)) * (1 + .18 * (1 - ease.elastic(pop * 1.3))), j = calm ? 0 : heat * heat * u * .9, R = u * 13.6;
      g.fillStyle = 'rgba(29,11,10,.34)'; g.beginPath(); g.ellipse(px + u, py + R + u * 1.2, R * (.95 - hop / u * .02), u * 3, 0, 0, 7); g.fill();
      g.save(); g.translate(px + Math.sin(T * 91) * j, py - hop + Math.cos(T * 77) * j); g.rotate(bx / u * .012); g.scale(s, s);
      g.save(); g.rotate(.42); g.fillStyle = '#4a3d45'; g.strokeStyle = INK; g.lineWidth = u * .9; g.beginPath(); g.roundRect(-u * 4.2, -R - u * 3.4, u * 8.4, u * 6, u); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-u * 3.2, -R - u * 2.6, u * 1.6, u * 4); g.restore();
      const burn = clamp(1 - heat * .8, .2, 1), P = t => { const a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t; return [u * (6.4 * a + 11 * b + 18 * c), u * (-17 * a - 25 * b - 19.5 * c)]; };       // the rope burns down as it heats up
      for (const [w, c, dash] of [[2.5, INK, []], [1.4, '#f6e2b4', []], [1.4, '#b98a4a', [u * .5, u * .9]]]) { g.strokeStyle = c; g.lineWidth = w * u; g.lineCap = dash.length ? 'butt' : 'round'; g.setLineDash(dash); g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(...P(i / 14 * burn)); g.stroke(); } g.setLineDash([]);
      const v = g.createRadialGradient(-R * .4, -R * .45, R * .05, -R * .1, -R * .1, R * 1.15); v.addColorStop(0, mix('#a5969f', '#ff8f6b', heat)); v.addColorStop(.25, mix('#4b4047', '#c2341a', heat)); v.addColorStop(.75, mix('#1e171c', '#6d1109', heat)); v.addColorStop(1, '#0c080a'); g.fillStyle = v; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = u * 1.1; g.stroke();
      g.strokeStyle = alpha('#ffb35c', .55); g.lineWidth = u * .7; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R * .88, .35, 1.5); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-R * .5, -R * .56, u * 2.7, u * 1.4, -.75, 0, 7); g.fill(); g.beginPath(); g.arc(-R * .74, -R * .24, u * .7, 0, 7); g.fill();
      const word = S.phase === 'intro' ? 'READY?' : S.syl.toUpperCase(), q = ease.back(born * 4); g.save(); g.scale(q, q); text(word, 0, u * .8, u * (S.phase === 'intro' ? 8.4 : word.length > 2 ? 14.5 : 17), SUN, '#000'); g.restore();
      const [sx, sy] = P(burn), sr = u * (3.4 + heat * 2.2) * (1 + .22 * Math.sin(T * 40)); glow(g, sx, sy, sr * 3.4, '#ffb02e', 1); g.fillStyle = '#ff9d1e'; star(g, sx, sy, sr, 8, .5, T * 9); g.fill(); g.fillStyle = '#fff7c9'; star(g, sx, sy, sr * .58, 8, .5, -T * 7); g.fill(); g.restore();
      if (!calm && Math.random() < .35 + heat * .6) bits.emit({x: px + sx * s, y: py - hop + sy * s, n: 1 + (heat > .6), color: ['#ffd22e', '#ffffff', '#ff8a1e'], shape: 'spark', speed: u * (22 + heat * 26), life: .5, size: u * .8, gravity: u * 60});
    }
    if (toss && pass < .32) { const q = ease.out(pass / .32), [ax, ay] = pos(Math.max(0, S.ps.findIndex(p => p.id === from))); for (let i = 0; i < 7; i++) { const k = clamp(q - i * .05); g.globalAlpha = 1 - i / 7; g.fillStyle = i ? '#ffd22e' : '#fff'; star(g, lerp(ax, tx, k), lerp(ay, ty, k) - Math.sin(k * 3.14) * u * 20, u * (3.6 - i * .4), 5, .45, T * 12 + i); g.fill(); } g.globalAlpha = 1; }
    order.filter(i => pos(i)[1] >= cy + u * 6).forEach(one);
    const li = turn ? S.ps.findIndex(p => p.id === S.last?.id) : -1; if (li >= 0 && li !== ci) { const [x, y] = pos(li), mid = Math.abs(x - cx) < u * 10 && y < cy, q = ease.back(pass * 4); g.save(); g.translate(mid ? x - u * 19 : x, mid ? y : y + u * 13.8); g.scale(q, q); text('+1  ' + S.last.w.toUpperCase(), 0, 0, u * 4, '#fff'); g.restore(); }
    if (turn && (S.typed || S.note)) {                       // what they are typing, big and in the middle for everyone
      const note = !S.typed, w = note ? S.note : S.typed.toUpperCase(), at = note ? -1 : S.typed.indexOf(S.syl); let px = u * (note ? 5 : 8.4); g.font = `400 ${px}px ${FONT}`; const wide = g.measureText(w).width; if (wide > u * 52) { px *= u * 52 / wide; g.font = `400 ${px}px ${FONT}`; } const tw = g.measureText(w).width, y = cy + u * 20.5, jx = no < .35 && !calm ? Math.sin(no * 60) * u * 1.6 : 0;
      g.save(); g.translate(cx + jx, y); g.fillStyle = INK; g.beginPath(); g.roundRect(-tw / 2 - u * 3, -u * 5.3, tw + u * 6, u * 10.6, u * 1.6); g.fill(); g.strokeStyle = note ? '#ff6a4d' : at >= 0 ? SUN : '#fff'; g.lineWidth = u * .6; g.stroke(); g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `400 ${px}px ${FONT}`; let x = -tw / 2; [...w].forEach((ch, k) => { g.fillStyle = note ? '#ffb8a8' : at >= 0 && k >= at && k < at + S.syl.length ? SUN : '#fff'; g.fillText(ch, x, u * .5); x += g.measureText(ch).width; }); g.restore();
    }
    bits.draw(g, dt);
    if (S.phase === 'boom') {
      const q = ease.back(boom * 5) * lerp(.86, .62, ease.inOut((boom - .75) * 2.5)), fade = clamp(boom * 3); g.save(); g.translate(cx, cy); g.rotate(-.06); g.scale(q, q); for (const [r, c, n] of [[47, INK, 0], [44.5, '#ff5a1e', 0], [36, '#ffb52b', .1], [27, '#fff3b8', .2]]) { g.save(); g.scale(1.15, .74); g.fillStyle = c; star(g, 0, 0, r * u, 14, .72, n + (calm ? 0 : Math.floor(T * 7) % 2 * .08)); g.fill(); g.restore(); } text('BOOM!', 0, -u * 4, u * 22, '#e2261a'); g.globalAlpha = fade; text(`${S.syl.toUpperCase()} got ${S.ps[ci]?.n}`, 0, u * 13, u * 8.6, '#fff'); g.restore();
    }
    if (boom < .16) { g.fillStyle = alpha('#fffbe0', calm ? .3 : 1 - boom / .16); g.fillRect(-W, -H, W * 3, H * 3); } g.restore();
    if (turn && (tick -= dt) <= 0) { tick = .72 - S.heat * .55; fx.tick(S.heat); }
  });
  return {
    update(s) { if (s.syl !== syl) { syl = s.syl; born = 0; pop = 0; } S = s; strip(bar, s.ps, p => s.lives[p.id] > 0 ? '' : 'out', p => p.id === s.cur && s.phase === 'turn', {mood: p => s.lives[p.id] > 0 ? p.on ? 'ok' : 'sleepy' : 'out'}); },
    event(e) {
      if (e.k === 'boom') { boom = 0; fx.boom(); shake.hit(34); const W = root.clientWidth, H = root.clientHeight, u = H / 100; bits.emit({x: W / 2, y: H * .47, n: 90, color: ['#ffd22e', '#ff5a1e', '#ffffff', INK], shape: 'spark', speed: u * 150, life: 1, size: u * 1.4, drag: 2.2}); bits.emit({x: W / 2, y: H * .47, n: 46, color: ['#3a2a2c', '#6b4a3c', '#ff8a2e'], shape: 'smoke', speed: u * 70, life: 1.6, size: u * 5, grow: 1.4, drag: 2.4}); }
      if (e.k === 'pass') { from = e.id; pass = 0; toss = true; pop = 0; api.tone(520, 1040, .12); fx.ding(); fx.whoosh(); } if (e.k === 'nope') { no = 0; shake.hit(5); api.tone(200, 140, .2, 'square', .1); }
    }, stop() { stop(); S = null; }};
}

export function phone(root, api) {
  const who = h('p', 'who'), syl = h('p', 'syl'), bomb = h('div', 'bomb', syl), inp = h('input'), note = h('p', 'note'), lives = h('p', 'lives'), me = h('div', 'me');
  Object.assign(inp, {autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'go', maxLength: 24}); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('aria-label', 'Your word');
  const form = h('form', 'fp', who, bomb, inp, note, lives, me); root.append(form); press(form);
  let S = null, turn = 0, shut = false, most = 0, said = '';
  form.onsubmit = e => { e.preventDefault(); if (S?.mine && inp.value.trim()) { api.send({t: 'word', w: inp.value}); inp.value = ''; } };
  inp.oninput = () => S?.mine && api.send({t: 'type', w: inp.value.trim()});
  return {update(s) {
    if (s.turn !== turn) { turn = s.turn; inp.value = ''; if (s.mine) { inp.focus(); navigator.vibrate?.(60); } }
    S = s; const mine = s.mine && s.phase === 'turn'; most = Math.max(most, s.lives); form.classList.toggle('mine', mine); bomb.classList.toggle('wait', !mine);
    who.textContent = s.phase === 'intro' ? 'Tap the box so your keyboard is ready' : s.phase === 'boom' ? (s.mine ? 'BOOM! It got you!' : 'BOOM!') : !s.lives ? `You're out. ${s.cur} has the bomb.` : mine ? 'You have the bomb! Use:' : `${s.cur} has the bomb`;
    syl.textContent = s.phase === 'turn' ? s.syl.toUpperCase() : ''; const n = s.phase === 'turn' ? s.note : ''; if (n !== said) { said = n; note.textContent = said; form.classList.remove('shake'); if (said) { form.offsetWidth; form.classList.add('shake'); navigator.vibrate?.([30, 40, 30]); } }
    inp.placeholder = mine ? 'type a word' : 'wait for it…'; if (changed(lives, [s.lives, most])) { lives.replaceChildren(...Array.from({length: most}, (_, i) => h('i', i < s.lives ? '' : 'gone'))); lives.setAttribute('aria-label', `${s.lives} lives left`); }
    shut = !s.lives && s.phase !== 'intro'; inp.hidden = shut; me.hidden = !shut; if (shut && changed(me, s.color)) me.replaceChildren(badge(s.color, 190, {mood: 'out'}));
  }, stop() {}};
}
