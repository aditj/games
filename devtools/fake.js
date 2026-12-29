// test only
import {tracker, posed, rng, mix} from '/motion.js';
import {course} from '/games/hurdle.js'; import {plan, where} from '/games/fruit.js';
const op = JSON.parse; JSON.parse = (...a) => { const d = op(...a); if (d && d.t === 's') window.S = d; return d; };
const body = (arms, x, up = 0, duck = 0, size = .17) => { const p = posed(arms), q = {}; for (const k of ['n','ls','rs','le','re','lw','rw','lh','rh','lk','rk','la','ra']) { let y = p[k].y; if (duck && y < .5) y += duck; q[k] = {x: x + p[k].x * size, y: .5 + (y - up) * size, v: 1}; } return q; };
let t0 = 0, was = '', obs = null, pl = null;
tracker.fake = now => {
  const s = window.S; if (!s || !s.up) return []; const n = s.up.length, k = s.phase + s.turn; if (k !== was) { was = k; t0 = now; obs = course(rng(s.seed), {slow: 1.3, fast: .8}[s.opt?.speed] || 1); pl = plan(rng(s.seed), s.opt?.secs, {none: 0, lots: .3}[s.opt?.bombs] ?? .15, {slow: .75, fast: 1.3}[s.opt?.speed] || 1); } const t = (s.mode === 'hurdle' && s.phase === 'play' ? window.G?.t : null) ?? now - t0; (window.F ||= []).push(now); if (F.length > 200) F.shift();
  return s.up.map((_, i) => { const x = 1.778 * (i + .5) / n, rest = [265, 268, 275, 272];
    if (s.phase !== "play") return body(rest, x);
    if (s.mode === 'bowl') { const c = t % 5.5, a = (c < 1 ? 0 : c < 1.45 ? -(c - 1) * 90 : c < 1.85 ? -40 + (c - 1.45) / .4 * 160 : c < 2.4 ? 120 : 0) * Math.PI / 180, b = body(rest, x + Math.sin(s.turn * 3) * .05); b.re = {...b.re, x: b.rs.x + .01, y: b.rs.y + Math.cos(a) * .102}; b.rw = {...b.rw, x: b.rs.x + .012, y: b.re.y + Math.cos(a) * .102}; return b; }      // straight towards the camera
    if (s.mode === 'hurdle') { let up = 0, dk = 0; for (const o of obs) { const d = t - .0 - o.t, miss = (o.t * 7 | 0) % (6 - i) === 0; if (miss) continue; if (o.low && Math.abs(d) < .28) up = .5 * (1 - (d / .28) ** 2); if (!o.low && Math.abs(d) < .35) dk = .55; } return body(rest, x, up, dk); }
    if (s.mode === 'dance') return body((window.moveNow?.(t, i)) || [180, 90 + 30 * Math.sin(t * 2 + i), 0, 90 + 30 * Math.sin(t * 2 + i)], x);
    const f = pl.find(f => { const d = t - f.t; return !f.bomb && d > .55 + i * .1 && d < .9 + i * .1; }), b = body(rest, x); if (f) { const [fx, fy] = where(f, t), sw = Math.sin(now * 25) * .35; b.rw.x = x + (fx + sw) * .17; b.rw.y = .5 - .17 + (fy + sw) * .17; } return b; });
};
window.tracker = tracker;
// Paint semi-realistic people from the fake bodies, and let the real model find them.
window.realModel = async () => {
  const fake = tracker.fake; tracker.fake = null; tracker.close(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); window.C = c;
  const SK = '#d8a27c', shirts = ['#a33b32', '#2f6fa3', '#4b8a4a'];
  const paint = now => {
    const b = g.createLinearGradient(0, 0, 0, 720); b.addColorStop(0, '#c9c2b8'); b.addColorStop(1, '#8d8172'); g.fillStyle = b; g.fillRect(0, 0, 1280, 720); g.lineCap = 'round';
    fake(now).forEach((p, n) => { const at = q => [1280 - q.x * 720, q.y * 720], S = .17 * 720, limb = (a, d, w, col) => { g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); g.moveTo(...at(a)); g.lineTo(...at(d)); g.stroke(); };
      for (const s of ['l', 'r']) { limb(p[s + 'h'], p[s + 'k'], .28, '#2b3a5a'); limb(p[s + 'k'], p[s + 'a'], .2, '#2b3a5a'); const [x, y] = at(p[s + 'a']); g.fillStyle = '#222'; g.beginPath(); g.ellipse(x, y + S * .08, S * .16, S * .08, 0, 0, 7); g.fill(); }
      g.fillStyle = g.strokeStyle = shirts[n]; g.lineWidth = S * .24; g.lineJoin = 'round'; g.beginPath(); for (const k of ['ls', 'rs', 'rh', 'lh']) g.lineTo(...at(p[k])); g.closePath(); g.stroke(); g.fill();
      for (const s of ['l', 'r']) { limb(p[s + 's'], p[s + 'e'], .2, ['#8d322a', '#285e8b', '#3f763e'][n]); limb(p[s + 'e'], p[s + 'w'], .15, SK); const [x, y] = at(p[s + 'w']); g.fillStyle = SK; g.beginPath(); g.arc(x, y, S * .1, 0, 7); g.fill(); }
      const [x, y] = at(p.n), [sx, sy] = at({x: (p.ls.x + p.rs.x) / 2, y: (p.ls.y + p.rs.y) / 2}); g.strokeStyle = '#c89470'; g.lineWidth = S * .2; g.beginPath(); g.moveTo(sx, sy); g.lineTo(x, y); g.stroke(); const q = g.createLinearGradient(x - S * .25, 0, x + S * .25, 0); q.addColorStop(0, '#c08a66'); q.addColorStop(.45, '#e6b48e'); q.addColorStop(1, '#c08a66'); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, S * .24, S * .32, 0, 0, 7); g.fill();
      g.fillStyle = '#3a2418'; g.beginPath(); g.ellipse(x, y - S * .16, S * .26, S * .2, 0, 3.14, 6.29); g.fill(); for (const e of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + e * S * .09, y - S * .04, S * .045, S * .026, 0, 0, 7); g.fill(); g.fillStyle = '#2a1a10'; g.beginPath(); g.arc(x + e * S * .09, y - S * .04, S * .022, 0, 7); g.fill(); g.fillRect(x + e * S * .09 - S * .055, y - S * .11, S * .11, S * .02); } g.fillStyle = '#b97f5c'; g.fillRect(x - S * .02, y - S * .02, S * .04, S * .08); g.fillStyle = '#9c4a44'; g.fillRect(x - S * .07, y + S * .14, S * .14, S * .03);
    });
  };
  paint(performance.now() / 1000); navigator.mediaDevices.getUserMedia = async () => c.captureStream(30); await tracker.open();
  Object.defineProperties(c, {readyState: {value: 4}, videoWidth: {value: 1280}, videoHeight: {value: 720}, currentTime: {get: () => c.ct || 1}});
  if (tracker.on) tracker.video = c; const tick = tracker.tick; let last = 0; tracker.tick = function (now) { if (now - last > 1 / 31) { last = now; paint(now); c.ct = now; } return tick.call(this, now); };
  return [tracker.on, tracker.error];
};
window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 12);
