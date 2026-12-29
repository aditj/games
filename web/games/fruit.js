import {motionScreen, motionPhone, text, figure, clamp} from '/motion.js';
const INFO = {icon: '🍉', title: 'Fruit Fight', brief: 'Slash the fruit with your hands. Don’t touch the bombs!'}, LEN = 45, G = 3.6;
const KINDS = [['🍉', '#ff5d6c'], ['🍊', '#ffa62b'], ['🍎', '#ff4d4d'], ['🍋', '#ffe14d'], ['🥝', '#9bd64a'], ['🍑', '#ffab7a']];
// Positions are in torso lengths from the shoulders, so everything is always within reach.
export function plan(rand) {
  const a = []; let t = 1;
  while (t < LEN - 1.6) { const n = 1 + (rand() * Math.min(3, 1 + t / 12) | 0); for (let i = 0; i < n; i++) { const x = (rand() - .5) * 2.6, peak = -.9 + rand() * 1.1; a.push({t: t + i * .16, x, vx: -x * .3 * rand(), peak, kind: rand() * KINDS.length | 0, bomb: rand() < .15, cut: 0, dead: false}); } t += Math.max(.7, 1.5 - t * .018) * (.85 + rand() * .3); }
  return a;
}
const LOW = 2.3;
export function where(f, t) { const vy = Math.sqrt(2 * G * (LOW - f.peak)), s = t - f.t; return [f.x + f.vx * s, LOW - vy * s + G * s * s / 2]; }
function near(ax, ay, bx, by, px, py) { const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, k = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0; return Math.hypot(ax + dx * k - px, ay + dy * k - py); }
export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, rand, done}) => {
    const all = plan(rand), run = slots.map(s => ({s, score: 0, fruit: all.map(f => ({...f})), trail: {lw: [], rw: []}, bits: [], pop: [], boom: 0, recent: []})); let t = 0, end = 0;
    return {frame(g, W, H, T, dt, fresh) {
      const u = H / 100, n = run.length, w = W / n, k = Math.min(H * .2, w * .2), cy = H * .43; t += dt;
      run.forEach((r, i) => {
        const cx = w * (i + .5), X = x => cx + x * k, Y = y => cy + y * k, s = r.s; r.boom -= dt;
        g.save(); g.beginPath(); g.rect(w * i, 0, w, H); g.clip(); g.fillStyle = r.boom > 0 ? '#7a1f2b' : i % 2 ? '#3a2616' : '#452d1a'; g.fillRect(w * i, 0, w, H); g.fillStyle = 'rgba(255,255,255,.035)'; for (let q = 0; q < 6; q++) g.fillRect(w * i, q * H / 6, w, u * .5);
        if (s.p) figure(g, s.p, X((s.p.hip.x - s.p.sh.x) / s.base.size), Y((s.p.hip.y - s.p.sh.y) / s.base.size), k, s.color, {alpha: .45, size: s.base.size});
        if (fresh && !s.lost(T) && t < LEN) for (const hand of ['lw', 'rw']) {
          const q = s.p[hand], tr = r.trail[hand], a = (q.x - s.p.sh.x) / s.base.size, b = (q.y - s.p.sh.y) / s.base.size, last = tr.at(-1); tr.push({x: a, y: b, t: T}); if (!last || T - last.t > .2) continue;
          const v = Math.hypot(a - last.x, b - last.y) / Math.max(.008, T - last.t); if (v < 1.6) continue;
          for (const f of r.fruit) { if (f.dead || t < f.t) continue; const [fx, fy] = where(f, t); if (fy > LOW || near(last.x, last.y, a, b, fx, fy) > .42) continue; f.dead = true;
            if (f.bomb) { r.score = Math.max(0, r.score - 5); r.boom = .4; r.pop.push({x: fx, y: fy, s: '-5', t: 1, c: '#ff9b8a'}); api.hiss(.6, .6, 500); api.tone(160, 40, .5, 'square', .2); }
            else { r.score++; r.recent = r.recent.filter(z => t - z < .5); r.recent.push(t); let s2 = '+1'; if (r.recent.length === 3) { r.score += 3; s2 = 'Combo! +3'; } r.pop.push({x: fx, y: fy, s: s2, t: 1, c: '#ffd34d'}); const ang = Math.atan2(b - last.y, a - last.x); for (const d of [-1, 1]) r.bits.push({x: fx, y: fy, vx: -Math.sin(ang) * d * 1.6, vy: Math.cos(ang) * d * 1.6 - 1, t: 1, e: KINDS[f.kind][0], d, ang}); for (let z = 0; z < 9; z++) r.bits.push({x: fx, y: fy, vx: (Math.random() - .5) * 5, vy: (Math.random() - .7) * 5, t: .7, c: KINDS[f.kind][1]}); api.hiss(.12, .3, 3800); api.tone(500 + r.recent.length * 120, 900, .08); }
          }
        }
        g.textAlign = 'center'; g.textBaseline = 'middle';
        for (const f of r.fruit) if (!f.dead && t > f.t) { const [fx, fy] = where(f, t); if (fy > LOW + .8) continue; g.save(); g.translate(X(fx), Y(fy)); g.rotate((t - f.t) * (f.x > 0 ? -1.5 : 1.5)); if (f.bomb) { g.fillStyle = '#ff4d4d'; g.beginPath(); g.arc(0, 0, k * .36, 0, 7); g.fill(); } g.fillStyle = '#000'; g.font = `${k * .56}px system-ui`; g.fillText(f.bomb ? '💣' : KINDS[f.kind][0], 0, 0); g.restore(); }
        r.bits = r.bits.filter(b => (b.t -= dt * 1.2) > 0); for (const b of r.bits) { b.vy += 6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.save(); g.globalAlpha = Math.min(1, b.t * 2); g.translate(X(b.x), Y(b.y)); if (b.e) { g.rotate(b.ang); g.beginPath(); g.rect(-k, b.d > 0 ? 0 : -k, 2 * k, k); g.clip(); g.font = `${k * .56}px system-ui`; g.fillStyle = '#000'; g.fillText(b.e, 0, 0); } else { g.fillStyle = b.c; g.beginPath(); g.arc(0, 0, k * .06, 0, 7); g.fill(); } g.restore(); }
        g.lineCap = 'round'; for (const hand of ['lw', 'rw']) { const tr = r.trail[hand] = r.trail[hand].filter(q => T - q.t < .22); for (let z = 1; z < tr.length; z++) { g.strokeStyle = `rgba(255,255,255,${z / tr.length})`; g.lineWidth = k * .14 * z / tr.length; g.beginPath(); g.moveTo(X(tr[z - 1].x), Y(tr[z - 1].y)); g.lineTo(X(tr[z].x), Y(tr[z].y)); g.stroke(); } }
        r.pop = r.pop.filter(p => (p.t -= dt * 1.3) > 0); for (const p of r.pop) text(g, p.s, X(p.x), Y(p.y) - (1 - p.t) * u * 9, u * 5.5, p.c);
        text(g, s.name, cx, H * .93, u * 5); text(g, r.score, cx + w * .36, H * .12, u * 11, '#ffd34d'); g.restore();
      });
      if (n > 1) { g.fillStyle = '#ffd34d'; g.fillRect(W / 2 - u * .3, 0, u * .6, H); }
      text(g, Math.max(0, Math.ceil(LEN - t)), W / 2, u * 9, u * 9); if (t > LEN && !end) { end = 1.5; api.tone(700, 300, .5); } if (end > 0) text(g, 'Time!', W / 2, H * .45, u * 18, '#ffd34d');
      if (end > 0 && (end -= dt) <= 0) { end = -1; done(Object.fromEntries(run.map(r => [r.s.id, r.score]))); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
