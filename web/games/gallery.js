import {h, css, strip, changed, paint, canvas, loop} from '/lib.js';
import {mix, layer, glow, grain, vignette, pal, badge, dial, sfx, press, flash, confetti, calm} from '/fx.js';
// The look: opening night at a very serious museum. Damask, gilt, brass plaques, one warm spotlight.
const SERIF = 'Baskerville,"Baskerville Old Face","Playfair Display",Georgia,serif', GOLD = 'linear-gradient(135deg,#8a5a14,#f6d47c 22%,#b57c22 40%,#ffe9a8 55%,#a56c18 74%,#e9bf5f)';
css('gallery', `
.gal { background:#5c1626; color:#fff3dc; font-family:${SERIF} }
.gal>canvas { position:absolute; inset:0; width:100%; height:100% }
.gal .strip { font-family:ui-rounded,system-ui,sans-serif }
.gal .clock { position:absolute; right:2.6vw; top:3vh; font-size:3.4vw; --ring:#f0c45c; --back:#33101a; --hot:#ff6a58; box-shadow:0 0 0 .35vw #8a5a14,0 .6vw 1.6vw #000a }
.gal .head { position:absolute; left:3.4vw; top:3vh; right:13vw; font-size:4vw; line-height:1.08; font-weight:700; text-shadow:0 .25vw .6vw #0009 } .gal .head small { display:block; font:600 1.75vw/1.3 ui-rounded,system-ui,sans-serif; margin-top:.8vh; color:#ffdc9a }
.gal .frame { position:absolute; left:5vw; top:21.5vh; height:59vh; aspect-ratio:1; padding:3.1vh; background:${GOLD}; border-radius:.5vh; box-shadow:0 0 0 .5vh #5d3a0c,inset 0 0 0 .5vh #fff0b8aa,inset 0 0 0 1.5vh #7a4d1166,inset 0 0 0 2.3vh #ffe39a88,0 3vh 5vh #000b,0 1vh 1.4vh #0008 }
.gal .frame.in { animation:gal-hang .8s cubic-bezier(.3,1.5,.5,1) } @keyframes gal-hang { from { transform:translateY(-90vh) rotate(-7deg) } 70% { transform:rotate(2deg) } }
.gal .frame::before,.gal .frame::after { content:''; position:absolute; width:8vh; height:8vh; background:radial-gradient(circle,#fff0b8 0 14%,#a56c18 16% 26%,#f6d47c 28% 44%,#8a5a14 46% 58%,#0000 60%); top:-2.3vh; left:-2.3vh; box-shadow:55.6vh 0 0 -20vh #0000 } .gal .frame::after { left:auto; right:-2.3vh }
.gal .frame .mat { width:100%; height:100%; background:#fffdf6; box-shadow:inset 0 0 1.8vh #0007; position:relative } .gal .frame .mat canvas { width:100%; height:100%; display:block; mix-blend-mode:multiply }
.gal .opts { position:absolute; left:calc(9.5vw + 60vh); right:3vw; top:19.5vh; height:63vh; display:flex; flex-direction:column; justify-content:center; gap:1.5vh }
.gal .opt { background:linear-gradient(170deg,#fffaf0,#efdfbd); color:#33121a; border-radius:.35vw; padding:var(--pad,1.25vh) 1.4vw; font-size:var(--fs,2.35vw); line-height:1.1; font-weight:700; position:relative; box-shadow:0 .7vh 1.4vh #0008,inset 0 0 0 .16vw #b57c22; transition:filter .4s,transform .5s cubic-bezier(.3,1.6,.5,1),background .4s }
.gal .opts.deal .opt { animation:gal-opt .45s var(--d) both cubic-bezier(.3,1.4,.5,1) } @keyframes gal-opt { from { transform:translateX(40vw) rotate(4deg); opacity:0 } }
.gal .opt small { display:flex; align-items:center; gap:.4vw; font:700 1.6vw/1.15 ui-rounded,system-ui,sans-serif; margin-top:.6vh; min-height:2.1vw; opacity:0; transition:opacity .3s; color:#6d2a35 } .gal .opt small i { width:2.1vw; height:2.1vw; flex:none } .gal .opt.shown small { opacity:1 }
.gal .opt.fake.shown { filter:brightness(.74) saturate(.7) } .gal .opt.real.shown { background:${GOLD}; transform:scale(1.045); z-index:2; box-shadow:0 0 0 .3vw #fff6d8,0 0 5vw #ffd98a } .gal .opt.real small { color:#33121a }
.gal .stamp { position:absolute; right:1vw; top:50%; font:900 2.7vw/1 ui-rounded,system-ui,sans-serif; letter-spacing:.06em; padding:.35vw .8vw; border:.32vw solid; border-radius:.5vw; opacity:0; transform:translateY(-50%) rotate(-9deg) } .gal .fake .stamp { color:#c9202c; background:#fff3dcd9 } .gal .real .stamp { color:#fff; background:#1d7a4c; border-color:#fff } .gal .shown .stamp { opacity:1; animation:gal-stamp .28s ease-in } @keyframes gal-stamp { from { transform:translateY(-50%) rotate(12deg) scale(4); opacity:0 } }
.gal .ask { display:grid; grid-template-columns:repeat(auto-fit,minmax(10vw,1fr)); gap:3vh 1vw; text-align:center; font-size:1.9vw; font-weight:700 } .gal .ask i { display:block; width:8.4vw; height:8.4vw; margin:0 auto .8vh; border-radius:50%; box-shadow:0 0 0 .3vw #8a5a14,0 .8vh 1.6vh #0008 } .gal .ask .in i { box-shadow:0 0 0 .4vw #8ff0b8,0 .8vh 1.6vh #0008 } .gal .ask small { display:block; font:600 1.45vw/1.3 ui-rounded,system-ui,sans-serif; color:#ffdc9a } .gal .ask .in small { color:#8ff0b8 }
.gp { height:100%; background:#5c1626 radial-gradient(circle at 50% 50%,#7d2438 0 22%,#0000 23%) 0 0/34px 34px; color:#fff3dc; padding:12px 14px; display:flex; flex-direction:column; gap:11px; overflow:auto; font-family:${SERIF} }
.gp h2 { font-size:28px; line-height:1.12; text-wrap:balance; text-shadow:0 2px 3px #0008 } .gp p { font:600 18px/1.3 ui-rounded,system-ui,sans-serif } .gp .clk { float:right; font-size:24px; margin-left:12px; font-variant-numeric:tabular-nums; background:#33101a; border:2px solid #b57c22; border-radius:10px; padding:2px 11px } .gp .clk:empty { display:none } .gp .clk.hot { background:#c9202c }
.gp .paper { width:100%; max-width:min(100%,56dvh); aspect-ratio:1; margin:0 auto; background:#fffdf6; touch-action:none; display:block; border-radius:2px; flex:none; border:11px solid; border-image:${GOLD} 1; box-shadow:0 7px 16px #0009 }
.gp .tools { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; padding-top:4px } .gp .tools button { width:42px; height:42px; padding:0; border-radius:50%; border:3px solid #fff3dc; font-size:17px; box-shadow:0 4px 0 #33101a,inset 0 -6px 8px #0003,inset 0 5px 6px #fff5 } .gp .tools button.on { outline:4px solid #f0c45c; transform:translateY(-4px) scale(1.08) } .gp .tools .w { background:#fff3dc } .gp .tools .w::before { content:''; display:block; width:var(--dot); height:var(--dot); border-radius:50%; background:#33101a; margin:auto }
.gp button { font-family:ui-rounded,system-ui,sans-serif } .gp .row { display:flex; gap:8px } .gp .row button { flex:1; padding:12px 6px; font-size:19px; background:#f0c45c; box-shadow:0 4px 0 #8a5a14 } .gp .row .plain { background:#33101a; color:#fff3dc; box-shadow:0 4px 0 #1b070d }
.gp form button { background:#f0c45c; box-shadow:0 5px 0 #8a5a14 } .gp form p { min-height:48px }
.gp .vote { background:linear-gradient(170deg,#fffaf0,#efdfbd); color:#33121a; font:700 22px/1.15 ${SERIF}; padding:16px; text-align:left; border-radius:7px; box-shadow:inset 0 0 0 2px #b57c22,0 5px 10px #0007 } .gp .vote.on { background:${GOLD}; box-shadow:0 0 0 4px #fff6d8,0 5px 10px #0007 } .gp .vote:disabled { background:#cdb3a4; opacity:1 }
.gp .gain { font-size:80px; line-height:1; font-weight:700; color:#ffd778; text-align:center; text-shadow:0 4px 8px #0008; animation:gp-in .5s cubic-bezier(.3,1.7,.5,1) } .gp .gain + p { text-align:center } @keyframes gp-in { from { transform:scale(.2) } }
.gp .face { width:210px; height:210px; margin:18px auto 0; flex:none; border-radius:50%; box-shadow:0 0 0 8px #b57c22,0 0 0 11px #ffe9a8,0 10px 22px #000a }
@media (prefers-reduced-motion:reduce) { .gal .frame.in,.gal .opts.deal .opt,.gal .stamp,.gp .gain { animation:none !important } }
`);
const wall = layer((g, W, H) => {
  const u = H / 100, fl = H * .86, L = (y0, y1, ...c) => { const v = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => v.addColorStop(i / (c.length - 1), k)); return v; };
  g.fillStyle = L(0, fl, '#6d1b2e', '#8a2740', '#5c1626'); g.fillRect(0, 0, W, fl);
  const leaf = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); for (const m of [-1, 1]) { g.moveTo(0, -9); g.bezierCurveTo(m * 5, -5, m * 5, 0, 0, 3); g.moveTo(0, 3); g.bezierCurveTo(m * 9, 0, m * 9, -6, m * 5, -6); g.bezierCurveTo(m * 8, -3, m * 5, 1, 0, 6); g.moveTo(0, 9); g.bezierCurveTo(m * 4, 6, m * 6, 6, m * 6, 3); g.bezierCurveTo(m * 7, 8, m * 3, 10, 0, 12); } g.fill(); g.restore(); };
  g.fillStyle = 'rgba(255,170,150,.085)'; for (let r = 0; r * 9.5 * u < fl; r++) for (let c = 0; c * 15 * u < W + 15 * u; c++) leaf((c + r % 2 / 2) * 15 * u, r * 9.5 * u + 4 * u, u * .62);
  g.fillStyle = L(0, 3.4 * u, '#d9a648', '#7a4d11'); g.fillRect(0, 0, W, 1.6 * u); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 1.6 * u, W, .9 * u);
  g.fillStyle = L(fl, H, '#3d2012', '#6b3a1d', '#2a140a'); g.fillRect(0, fl, W, H - fl); g.strokeStyle = 'rgba(15,5,2,.5)'; g.lineWidth = u * .22; for (let i = -14; i <= 14; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * .045, fl); g.lineTo(W / 2 + i * W * .1, H); g.stroke(); }
  g.fillStyle = L(fl - 4 * u, fl, '#3a0d19', '#7a4d11', '#e0b254', '#5d3a0c'); g.fillRect(0, fl - 3.4 * u, W, 3.4 * u); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, fl, W, u);
  vignette(g, W, H, .6, '#14040a'); grain(g, W, H, .08);
});
const beam = (g, W, H, x, wide, a = 1) => { const v = g.createLinearGradient(0, 0, 0, H * .86); v.addColorStop(0, `rgba(255,226,160,${.36 * a})`); v.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = v; g.beginPath(); g.moveTo(x - W * .015, 0); g.lineTo(x + W * .015, 0); g.lineTo(x + wide, H * .88); g.lineTo(x - wide, H * .88); g.fill(); glow(g, x, 0, W * .07, '#fff0c0', .7 * a); };
const load = async id => (await fetch('/art/' + id)).json();
export function screen(root, api) {
  root.className = 'gal'; const {g, fit} = canvas(root, 1.5), head = h('div', 'head'), clock = dial('clock'), stage = h('div'), bar = h('div'), fx = sfx(api); root.append(head, clock.el, stage, bar);
  let S = null, art = null, shownArt = null, last = 0, frame = null, timers = [], ps = null; const finished = new Map();
  const pic = async id => { if (shownArt === id) return; shownArt = id; art = h('canvas'); art.width = art.height = 1000; frame = null; const g = art.getContext('2d'); try { paint(g, await load(id), 1000); } catch { shownArt = null; } };
  const title = (a, b) => { const was = head.textContent; head.replaceChildren(a, h('small', '', b)); if (!calm && !was.startsWith(a)) head.animate([{transform: 'translateX(-5vw)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 420, easing: 'ease-out'}); };
  const tell = (list, s) => { const n = list.length, gap = Math.min(900, 4600 / n), order = [...list.keys()].sort((a, b) => (s.options[a].real ? 1 : 0) - (s.options[b].real ? 1 : 0)); return order.map((i, k) => [i, calm ? 0 : 700 + k * gap + (k === n - 1 ? 500 : 0)]); };
  const stop = loop((T, dt) => {
    const [W, H] = fit(); wall(g, W, H); if (!S) return; const u = H / 100;
    if (S.phase !== 'draw' && S.phase !== 'collect') { const x = W * .05 + H * .326; beam(g, W, H, x, H * .5); glow(g, x, H * .52, H * .55, '#ffcf7a', .35); return; }
    const n = S.ps.length, gap = Math.min(W * .19, W * .94 / n), r = Math.min(11 * u, gap * .25); S.ps.forEach((p, i) => {                    // everyone at an easel
      const x = W / 2 + (i - (n - 1) / 2) * gap, y = H * .795, busy = S.wait.includes(p.id), was = finished.get(p.id) ?? 0, k = busy ? 0 : Math.min(1, was + dt * 2.5); finished.set(p.id, k); beam(g, W, H, x, gap * .42, busy ? .55 : 1);
      const ex = x + gap * .2, ey = y - r * 1.9, es = r * 1.75, dab = calm ? 0 : Math.sin(T * 7 + i * 2); g.strokeStyle = '#3d2012'; g.lineWidth = u * .9; g.lineCap = 'round'; g.beginPath(); g.moveTo(ex - es * .3, ey - es * .7); g.lineTo(ex - es * .62, y + r * .3); g.moveTo(ex + es * .3, ey - es * .7); g.lineTo(ex + es * .62, y + r * .3); g.moveTo(ex, ey); g.lineTo(ex, y + r * .1); g.stroke();
      g.save(); g.translate(ex, ey); g.transform(1, .05, 0, 1, 0, 0); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-es * .56, -es * .58, es * 1.2, es * 1.24); g.fillStyle = '#c08a34'; g.fillRect(-es * .62, -es * .62, es * 1.24, es * 1.24); g.fillStyle = '#fffaf0'; g.fillRect(-es * .54, -es * .54, es * 1.08, es * 1.08); g.beginPath(); g.rect(-es * .54, -es * .54, es * 1.08, es * 1.08); g.clip();
      if (busy) { g.strokeStyle = p.c; g.lineWidth = es * .07; const m = ((T * .22 + i * .3) % 1) * 26; g.beginPath(); for (let q = 0; q < m; q++) g.lineTo(Math.sin(q * 1.3 + i) * es * .36, Math.cos(q * .9 + i * 2) * es * .33); g.stroke(); } if (k > 0) { g.fillStyle = mix(p.c, '#3a0d19', .35); g.fillRect(-es * .6, -es * .6, es * 1.2, es * 1.2 * k); g.fillStyle = 'rgba(0,0,0,.16)'; for (let q = -2; q < 3; q++) g.fillRect(q * es * .24, -es * .6, es * .09, es * 1.2 * k); if (k === 1) { g.strokeStyle = '#fff'; g.lineWidth = es * .13; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-es * .22, 0); g.lineTo(-es * .04, es * .19); g.lineTo(es * .28, -es * .2); g.stroke(); } } g.restore();
      pal(g, x - gap * .19, y, r, p.c, {t: T, seed: i, hat: 'beret', yaw: busy ? .75 : 1.571, look: [.8, dab * .4], mood: !p.on ? 'sleepy' : busy ? 'ok' : 'happy', wave: 0, squash: busy ? dab * .02 : Math.sin(T * 3 + i) * .015, lean: busy ? dab * .03 : 0});
      if (busy) { g.save(); g.translate(x + gap * .02, y - r * (1.35 + dab * .12)); g.rotate(-.7 + dab * .16); g.fillStyle = '#d9a648'; g.fillRect(-r * .1, 0, r * .16, r * .95); g.fillStyle = p.c; g.beginPath(); g.ellipse(-r * .02, -r * .08, r * .13, r * .24, 0, 0, 7); g.fill(); g.restore(); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff3dc'; g.font = `700 ${Math.min(4.2 * u, gap * .17)}px ${SERIF}`; g.fillText(p.n, x, y - r * 4.35, gap * .94); g.fillStyle = busy ? '#ffdc9a' : '#8ff0b8'; g.font = `700 ${3 * u}px ui-rounded,system-ui,sans-serif`; g.fillText(busy ? 'painting…' : 'done!', x, y - r * 4.35 + 4.2 * u);
    });
  });
  return {update(s) {
    const phase = S?.phase; S = s; clock.set(s.phase === 'reveal' || s.phase === 'collect' ? null : s.timer); if (s.timer !== last && s.timer <= 5 && s.phase !== 'reveal') fx.tick(1); last = s.timer;
    const who = id => s.ps.find(p => p.id === id), names = s.wait.map(id => who(id)?.n).filter(Boolean).join(', '), a = who(s.now)?.n;
    if (s.phase === 'draw' || s.phase === 'collect') { if (changed(stage, [s.phase])) { stage.replaceChildren(); title('Draw the title on your phone', 'No letters or numbers. Being bad at this helps.'); } }
    else {
      pic(s.now);
      if (changed(head, [s.phase, s.now, names])) { if (s.phase === 'title') title('What could this be called?', names ? `Invent a believable title. Waiting on ${names}` : 'All in!'); else if (s.phase === 'vote') title('Which title is real?', names ? `Vote on your phone. Waiting on ${names}` : 'All in!'); else title(`${a} was asked to draw…`, '1000 for spotting it, 500 to the artist each time. 500 for every person your fake fools.'); }
      if (changed(stage, [s.phase, s.now, s.options, s.phase === 'title' && s.wait])) {
        if (!frame || frame._id !== s.now) { frame = h('div', 'frame in', h('div', 'mat', art)); frame._id = s.now; fx.thud(); }
        const opts = s.options || [], list = opts.map((o, i) => { const e = h('div', 'opt' + (s.phase === 'reveal' ? o.real ? ' real' : ' fake' : ''), o.text, s.phase === 'reveal' && h('small', '', o.real ? '' : o.by ? `By ${who(o.by)?.n}. ` : 'By the house. ', o.votes.length ? 'Picked by ' : 'Nobody picked it', ...o.votes.map(v => h('i', '', badge(who(v)?.c || '#888888', 48))), o.votes.length && o.votes.length < 4 ? ' ' + o.votes.map(v => who(v)?.n).join(', ') : ''), s.phase === 'reveal' && h('div', 'stamp', o.real ? 'REAL' : 'FAKE')); e.style.setProperty('--d', i * .11 + 's'); return e; });
        const box = h('div', 'opts' + (s.phase === 'vote' ? ' deal' : ''), ...list); if (s.phase === 'title') box.append(h('div', 'ask', ...s.ps.map(p => { const art = p.id === s.now, busy = s.wait.includes(p.id); return h('div', busy ? '' : 'in', h('i', '', badge(p.c, 128, {hat: 'beret', mood: art ? 'sly' : busy ? 'ok' : 'happy'})), p.n, h('small', '', art ? 'the artist' : busy ? 'thinking…' : 'title in!')); }))); if (opts.length > 5) { box.style.setProperty('--fs', '1.95vw'); box.style.setProperty('--pad', s.phase === 'reveal' ? '.7vh' : '1.5vh'); box.style.gap = '1vh'; } if (frame.parentNode !== stage) stage.replaceChildren(frame, box); else stage.lastChild === frame ? stage.append(box) : stage.lastChild.replaceWith(box);
        timers.forEach(clearTimeout); timers = []; if (s.phase === 'reveal') { ps ??= s.ps; for (const [i, at] of tell(list, s)) timers.push(setTimeout(() => { list[i].classList.add('shown'); fx.stamp(); if (opts[i].real) { fx.win(); flash(root, '#ffe3a0', .6, 700); confetti(root, {n: 80, colors: ['#ffd778', '#fff3dc', '#c9202c', '#e9bf5f']}); ps = null; if (S) score(S); } }, phase ? at : 0)); }
      }
    }
    score(s);
  }, event(e) { if (e.k === 'tick') api.tone(500, 760, .1); if (e.k === 'phase') { if (e.phase === 'reveal') fx.riser(.7); else api.tone(523, 540, .35); } }, stop() { stop(); timers.forEach(clearTimeout); S = null; }};
  function score(s) { strip(bar, ps && s.phase === 'reveal' ? ps : s.ps, () => '', p => s.wait.includes(p.id), {hat: 'beret'}); if (s.phase !== 'reveal') ps = s.ps; }     // points wait for the real title
}
const COLORS = ['#1f1a24', '#e23b3b', '#f59a23', '#f7d13d', '#2fa65a', '#2f7de1', '#8a4fd0', '#f291b6', '#8a5a36', '#ffffff'], WIDTHS = [8, 22, 55];
export function phone(root, api) {
  const box = h('div', 'gp'), clk = h('span', 'clk'), body = h('div'); body.style.display = 'contents'; root.append(box); press(box); const face = mood => h('div', 'face', badge(S.color, 210, {hat: 'beret', mood}));
  let S = null, cv, g, strokes = [], cur = null, finger = null, color = COLORS[0], width = WIDTHS[0], key = '';
  const redraw = () => { g.clearRect(0, 0, 800, 800); paint(g, cur ? [...strokes, cur] : strokes, 800); };
  const flush = () => { if (cur && cur.p.length > 1) { strokes.push(cur); api.send({t: 'stroke', ...cur}); } cur = null; };
  function drawing(s) {
    cv = h('canvas', 'paper'); cv.width = cv.height = 800; g = cv.getContext('2d'); strokes = []; load(s.id).then(a => { strokes = [...a, ...strokes]; redraw(); }).catch(() => {});
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.round(Math.min(1, Math.max(0, v)) * 1000)); };
    cv.onpointerdown = e => { if (finger !== null || S.done) return; finger = e.pointerId; try { cv.setPointerCapture(finger); } catch {} cur = {c: color, w: width, p: at(e)}; redraw(); };
    cv.onpointermove = e => { if (e.pointerId !== finger || !cur) return; const [x, y] = at(e), p = cur.p; if (Math.hypot(x - p.at(-2), y - p.at(-1)) < 5) return; p.push(x, y); if (p.length >= 1000) { flush(); cur = {c: color, w: width, p: [x, y]}; } redraw(); };
    cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === finger) { finger = null; flush(); redraw(); } };
    const tools = h('div', 'tools'), pick = () => tools.replaceChildren(
      ...COLORS.map((c, i) => { const b = h('button', c === color ? 'on' : ''); b.style.background = c; b.setAttribute('aria-label', c === '#ffffff' ? 'White, rubs out' : 'Colour ' + (i + 1)); b.onclick = () => { color = c; pick(); }; return b; }),
      ...WIDTHS.map((w, i) => { const b = h('button', 'w' + (w === width ? ' on' : '')); b.style.setProperty('--dot', [7, 15, 26][i] + 'px'); b.setAttribute('aria-label', ['Thin', 'Medium', 'Thick'][i] + ' line'); b.onclick = () => { width = w; pick(); }; return b; })); pick();
    const btn = (t, f, c = '') => { const b = h('button', c, t); b.onclick = f; return b; };
    const done = btn('Done', () => api.send({t: S.done ? 'more' : 'done'}));
    box.replaceChildren(h('h2', '', clk, 'Draw: ' + s.prompt), cv, tools, h('div', 'row', btn('Undo', () => { strokes.pop(); redraw(); api.send({t: 'undo'}); }, 'plain'), btn('Clear', () => { strokes = []; redraw(); api.send({t: 'clear'}); }, 'plain'), done));
    box._done = done;
  }
  return {update(s) {
    S = s; clk.textContent = s.phase === 'reveal' ? '' : s.timer; clk.classList.toggle('hot', s.timer <= 10);
    if (s.phase === 'draw' || s.phase === 'collect') { if (key !== 'draw') { key = 'draw'; drawing(s); } if (s.phase === 'collect') { finger = null; flush(); } box._done.textContent = s.done ? 'Keep drawing' : 'Done'; cv.style.opacity = s.done ? .6 : 1; return; }
    const k = [s.phase, s.shown].join(); 
    if (s.phase === 'title' && !s.artist) {
      if (key !== k) { const inp = h('input'), form = h('form'), note = h('p'); form.style.cssText = 'display:flex;flex-direction:column;gap:12px'; inp.maxLength = 48; inp.placeholder = 'a…'; inp.autocomplete = 'off'; inp.autocapitalize = 'none'; inp.setAttribute('aria-label', 'Your fake title');
        form.onsubmit = e => { e.preventDefault(); inp.blur(); api.send({t: 'title', w: inp.value}); }; form.append(inp, h('button', '', 'Submit fake'), note); box.replaceChildren(h('h2', '', clk, 'Invent a title for the picture on the big screen'), form); box._note = note; }
      box._note.textContent = s.note || (s.mine ? `In: “${s.mine}”. You can still change it.` : '');
    } else if (s.phase === 'vote' && !s.artist) {
      if (changed(box, [k, s.vote]) || key !== k) box.replaceChildren(h('h2', '', clk, 'Which title is real?'), ...s.options.map((o, i) => { const b = h('button', 'vote' + (s.vote === i ? ' on' : ''), o.text + (o.own ? ' (yours)' : '')); b.disabled = o.own; b.onclick = () => api.send({t: 'vote', i}); return b; }));
    } else if (key !== k) box.replaceChildren(...(s.phase === 'reveal' ? [h('h2', '', `It was “${s.real}”`), h('div', 'gain', '+' + s.gain), h('p', '', `${s.score} points in total`), face(s.gain ? 'happy' : 'sad')] : [h('h2', '', clk, 'This one is yours!'), h('p', '', 'Keep a straight face. You score when people spot the real title.'), face('sly')]));
    key = k;
  }, stop() {}};
}
