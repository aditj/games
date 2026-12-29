// Small helpers shared by the big screen and the phones.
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
// Row of players along the bottom of the big screen.
export function strip(el, ps, extra = () => '', on = () => false) {
  if (!changed(el, ps.map(p => [p.id, p.n, p.s, p.on, extra(p), on(p)]))) return;
  el.className = 'strip';
  el.replaceChildren(...ps.map(p => {
    const dot = h('i'); dot.style.background = p.c;
    return h('div', (on(p) ? 'on ' : '') + (p.on ? '' : 'off'), dot, h('b', '', p.n), h('span', '', p.s), h('em', '', extra(p)));
  }));
}
export function canvas(el) {
  const c = h('canvas'), g = c.getContext('2d'); el.append(c);
  return {c, g, fit() {
    const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, t = c.clientHeight;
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
