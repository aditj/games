// Small helpers shared by the big screen and the phones. Effects live in fx.js.
import {badge, count} from '/fx.js';
export function h(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter(k => k !== null && k !== undefined && k !== false).map(k => k instanceof Node ? k : String(k)));
  return e;
}
export function css(id, text) {
  if (document.getElementById('css-' + id)) return;
  const s = document.createElement('style'); s.id = 'css-' + id; s.textContent = text; document.head.append(s);
}
// Rebuild only when something this view shows has changed.
export function changed(el, value) {
  const v = JSON.stringify(value);
  if (el._sig === v) return false;
  el._sig = v; return true;
}
// Row of players along the bottom of the big screen. `look` picks the penguins' outfit: {hat, mood(p)}.
export function strip(el, ps, extra = () => '', on = () => false, look = {}) {
  if (!changed(el, ps.map(p => [p.id, p.n, p.c, p.s, p.on, extra(p), on(p), look.mood?.(p)]))) return;
  css('strip', `.strip div { transition:border-color .2s,transform .25s cubic-bezier(.3,1.7,.5,1),background .2s; background:#0b0f16d9 !important } .strip div.on { transform:translateY(-.5vw); background:#0b0f16f5 !important }
.strip div>i { width:3vw; height:3vw; border:0; margin:-.35vw 0 -.35vw -.35vw } .strip div { flex:0 1 15.5vw } .strip b { font-size:1.65vw } .strip span { font-size:1.75vw } .strip em { position:absolute; right:.5vw; top:-1.05vw; font-size:1.1vw; line-height:1; padding:.32vw .6vw; border-radius:.8vw; background:#ffd34d; color:#17130a; box-shadow:0 .2vw .5vw #0008 } .strip div { position:relative }
.strip { right:3vw } .strip:is(.awake *) { right:36vw } .strip.many { gap:.5vw } .strip.many div { flex:1 1 0; display:grid; grid-template-columns:auto 1fr; column-gap:.5vw; padding:.45vw .6vw } .strip.many div>i { grid-row:1/3; margin:0 } .strip.many b { font-size:1.4vw; line-height:1.15 } .strip.many span { line-height:1.05 }`);
  el.className = ps.length > 6 ? 'strip many' : 'strip';
  const row = el._row ??= new Map(), ids = ps.map(p => p.id).join();
  if (el._ids !== ids) { el._ids = ids; row.clear(); el.replaceChildren(...ps.map(p => { const r = {i: h('i'), b: h('b'), s: h('span'), e: h('em')}; r.box = h('div', '', r.i, r.b, r.s, r.e); row.set(p.id, r); return r.box; })); }
  for (const p of ps) {
    const r = row.get(p.id), mood = look.mood?.(p) || (p.on ? 'ok' : 'sleepy'), x = String(extra(p) ?? ''), pop = (n, k) => n.animate?.([{transform: `scale(${k})`}, {transform: 'none'}], {duration: 420, easing: 'cubic-bezier(.3,1.7,.5,1)'});
    r.box.className = (on(p) ? 'on ' : '') + (p.on ? '' : 'off'); r.b.textContent = p.n;
    if (r.face !== p.c + mood) { if (r.face) pop(r.i, 1.4); r.face = p.c + mood; r.i.replaceChildren(badge(p.c, 48, {hat: look.hat, mood})); }
    if (r.score !== p.s) { if (r.score !== undefined) { count(r.s, p.s); pop(r.box, 1.09); } else r.s.textContent = p.s; r.score = p.s; }
    if (r.e.textContent !== x) { r.e.textContent = x; if (x) pop(r.e, 1.8); }
  }
}
export function canvas(el, sharp = 2) {          // sharp: the most pixels per point worth drawing
  const c = h('canvas'), g = c.getContext('2d'); el.append(c);
  return {c, g, fit() {
    const d = Math.min(devicePixelRatio || 1, sharp), w = c.clientWidth, t = c.clientHeight;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(t * d)) { c.width = Math.round(w * d); c.height = Math.round(t * d); }
    g.setTransform(d, 0, 0, d, 0, 0); return [w, t];
  }};
}
export function loop(fn) {
  let on = true, prev = performance.now();
  const f = now => { if (!on) return; requestAnimationFrame(f); fn(now / 1000, Math.min(.05, (now - prev) / 1000)); prev = now; };
  requestAnimationFrame(f); return () => { on = false; };
}
// Draw Fraud Gallery strokes (coordinates run 0-1000).
export function paint(g, strokes, size) {
  g.lineCap = g.lineJoin = 'round';
  for (const s of strokes) {
    g.strokeStyle = s.c; g.lineWidth = s.w * size / 1000; g.beginPath();
    for (let i = 0; i < s.p.length; i += 2) g.lineTo(s.p[i] * size / 1000, s.p[i + 1] * size / 1000);
    if (s.p.length === 2) g.lineTo(s.p[0] * size / 1000 + .1, s.p[1] * size / 1000);
    g.stroke();
  }
}
