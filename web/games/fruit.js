import {motionScreen, motionPhone, text, fitText, figure, clamp, scene, posed} from '/motion.js';
import {Blade, reach} from '/body.js';
const G = 3.6, LOW = 2.3, KINDS = [['🍉', '#ff5d6c'], ['🍊', '#ffa62b'], ['🍎', '#ff4d4d'], ['🍋', '#ffe14d'], ['🥝', '#9bd64a'], ['🍑', '#ffab7a']], BOMBS = {none: 0, some: .15, lots: .3}, PACE = {slow: .75, normal: 1, fast: 1.3};
const INFO = {id: 'fruit', icon: '🍉', title: 'Fruit Fight', brief: 'Slash the fruit with your hands. Don’t touch the bombs!', demo(g, x, y, k, t, color) {
  const c = t % 1.8, f = clamp((c - .6) / .3, 0, 1), a = c < .6 ? 130 : 130 - 150 * f, p = posed([250, 285, a * .6 + 10, a]); figure(g, p, x - k * .5, y, k, color); const fx = x + k * .95, fy = y - k * (1 + Math.sin(Math.min(1, c / .8) * 1.57) * .15); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.font = `${k * .75}px system-ui`;
  if (c < .72) g.fillText('🍉', fx, fy); else for (const s of [-1, 1]) { const d = (c - .72) * k * 1.6; g.save(); g.globalAlpha = clamp(1.6 - c, 0, 1); g.translate(fx + s * d, fy + d * d / k); g.rotate(s * d / k); g.beginPath(); g.rect(s < 0 ? -k : 0, -k, k, k * 2); g.clip(); g.fillText('🍉', 0, 0); g.restore(); }
  if (f > 0 && c < 1.15) { g.strokeStyle = `rgba(255,255,255,${1.15 - c + .3})`; g.lineWidth = k * .12; g.lineCap = 'round'; g.beginPath(); g.arc(x - k * .1, y - k * .9, k * 1.15, -1.1, -1.1 + 1.5 * f); g.stroke(); } }};
export function where(f, t) { const vy = Math.sqrt(2 * G * (LOW - f.peak)), s = (t - f.t) * (f.pace || 1); return [f.x + f.vx * s, LOW - vy * s + G * s * s / 2]; }
// Positions are in torso lengths from the shoulders, so everything is always within reach.
export function plan(rand, secs = 45, bombs = .15, pace = 1) {
  const a = []; let t = 1; const clash = (f, only) => a.slice(-16).some(o => { if (only && !o.bomb) return false; for (let s = Math.max(f.t, o.t); s < f.t + 2.8 / pace; s += .05) { const [x, y] = where(f, s), [p, q] = where(o, s); if (y < 1.5 && q < 1.5 && Math.hypot(x - p, y - q) < .8) return true; } return false; });
  while (t < secs - 1.6) {
    const late = t * 45 / secs, n = 1 + (rand() * Math.min(3, 1 + late / 12) | 0);
    for (let i = 0; i < n; i++) { const x = (rand() - .5) * 2.6, peak = -.9 + rand() * 1.1, f = {t: t + i * .16, x, vx: -x * .3 * rand(), peak, kind: rand() * KINDS.length | 0, bomb: rand() < bombs, dead: false, pace}; if (f.bomb && clash(f)) f.bomb = false; if (!f.bomb && clash(f, true)) continue; a.push(f); }      // a bomb never hides behind a fruit
    t += Math.max(.7, 1.5 - late * .018) * (.85 + rand() * .3) / Math.sqrt(pace); }
  return a;
}
const pic = (e, k) => scene('emoji' + e, '', 100, 100, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; if (e === '💣') { const r = g.createRadialGradient(50, 50, 10, 50, 50, 50); r.addColorStop(0, '#ff3b3b'); r.addColorStop(.7, '#ff3b3b88'); r.addColorStop(1, '#ff3b3b00'); g.fillStyle = r; g.fillRect(0, 0, 100, 100); } else { g.shadowColor = '#0007'; g.shadowBlur = 8; g.shadowOffsetY = 5; } g.fillStyle = '#000'; g.font = '66px system-ui'; g.fillText(e, 50, 53); }, 2.5);
const wall = (W, H, n) => scene('dojo', n, W, H, g => {
  const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#5a3820'); s.addColorStop(1, '#2a170c'); g.fillStyle = s; g.fillRect(0, 0, W, H); const h = H / 7; for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(255,220,170,.05)' : 'rgba(0,0,0,.09)'; g.fillRect(0, i * h, W, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, i * h, W, H * .004); g.fillStyle = 'rgba(255,230,190,.07)'; g.fillRect(0, i * h + H * .004, W, H * .003); for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = H * .002; g.beginPath(); const y = i * h + h * (.2 + k * .15); g.moveTo(0, y); for (let x = 0; x <= 24; x++) g.lineTo(x / 24 * W, y + Math.sin(x * .8 + i * 2 + k) * h * .05); g.stroke(); } }
  for (let i = 0; i < n; i++) { const x = W * (i + .5) / n, r = g.createRadialGradient(x, H * .38, 0, x, H * .38, H * .62); r.addColorStop(0, 'rgba(255,214,140,.34)'); r.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = r; g.fillRect(W * i / n, 0, W / n, H); }
});
export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, rand, opt, delay, done}) => {
    const LEN = opt.secs || 45, all = plan(rand, LEN, BOMBS[opt.bombs] ?? .15, PACE[opt.speed] || 1), run = slots.map(s => ({s, score: 0, fruit: all.map(f => ({...f})), blade: {lw: new Blade('l'), rw: new Blade('r')}, trail: {lw: [], rw: []}, bits: [], pop: [], splat: [], boom: 0, recent: []})); let t = 0, end = 0, last = 9;
    const cut = (r, f, x, y, ang) => {
      f.dead = true;
      if (f.bomb) { r.score = Math.max(0, r.score - 5); r.boom = .5; r.pop.push({x, y, s: '-5', t: 1, c: '#ff9b8a'}); for (let z = 0; z < 22; z++) r.bits.push({x, y, vx: (Math.random() - .5) * 9, vy: (Math.random() - .5) * 9, t: .8, c: ['#ffb000', '#ff5a2b', '#ddd'][z % 3]}); api.hiss(.6, .6, 500); api.tone(160, 40, .5, 'square', .2); return; }
      r.score++; r.recent = r.recent.filter(z => t - z < .6); r.recent.push(t); let s = '+1'; if (r.recent.length === 3) { r.score += 3; s = 'Combo! +3'; } r.pop.push({x, y, s, t: 1, c: '#ffd34d'}); r.splat.push({x, y, c: KINDS[f.kind][1], t: 1.6, a: Math.random() * 6}); if (r.splat.length > 7) r.splat.shift();
      for (const d of [-1, 1]) r.bits.push({x, y, vx: -Math.sin(ang) * d * 1.6, vy: Math.cos(ang) * d * 1.6 - 1, t: 1, e: KINDS[f.kind][0], d, ang, turn: 0}); for (let z = 0; z < 12; z++) r.bits.push({x, y, vx: (Math.random() - .5) * 6, vy: (Math.random() - .7) * 6, t: .7, c: KINDS[f.kind][1]}); api.hiss(.12, .3, 3800); api.tone(500 + r.recent.length * 120, 900, .08);
    };
    return {hz: () => end ? 0 : 30, frame(g, W, H, T, dt, fresh) {
      const u = H / 100, n = run.length, w = W / n, k = Math.min(H * .2, w * .2), cy = H * .43, late = delay(); t += dt; g.drawImage(wall(W, H, n), 0, 0, W, H);
      run.forEach((r, i) => {
        const cx = w * (i + .5), X = x => cx + x * k, Y = y => cy + y * k, s = r.s, z = s.base.size, live = s.p && !s.out; r.boom -= dt;
        g.save(); g.beginPath(); g.rect(w * i, 0, w, H); g.clip(); if (r.boom > 0 && !api.calm) g.translate((Math.random() - .5) * u * 3 * r.boom, (Math.random() - .5) * u * 3 * r.boom);
        r.splat = r.splat.filter(q => (q.t -= dt) > 0); for (const q of r.splat) { g.globalAlpha = Math.min(.45, q.t * .4); g.fillStyle = q.c; for (let j = 0; j < 7; j++) { const a = q.a + j * 2.4, d = j ? k * (.18 + j * .035) : 0; g.beginPath(); g.arc(X(q.x) + Math.cos(a) * d, Y(q.y) + Math.sin(a) * d + (1.6 - q.t) * k * .1, k * (j ? .13 - j * .012 : .25), 0, 7); g.fill(); } } g.globalAlpha = 1;
        const p = live ? s.at(T) : null; if (p) figure(g, p, X((p.hip.x - p.sh.x) / z), Y((p.hip.y - p.sh.y) / z), k, s.color, {alpha: s.lost(T, .3) ? .25 : .6, size: z});
        if (live) for (const hand of ['lw', 'rw']) {
          const c = fresh && t < LEN ? r.blade[hand].see(s) : null, tr = r.trail[hand]; if (!c) continue; tr.push({x: c.b.x, y: c.b.y, t: T, v: c.v}); if (c.v < 2.4) continue; const ang = Math.atan2(c.b.y - c.a.y, c.b.x - c.a.x);
          // The camera is a little behind. Count a fruit if the hand met it where it is on screen now, or where it was when the hand was really there.
          const seen = t - s.seen;
          for (const f of r.fruit) { if (f.dead || t < f.t) continue; const [fx, fy] = where(f, t); if (fy > LOW) continue; const at = q => where(f, q); if (f.bomb ? c.v > 3 && reach(c, at, t - c.t1) < .3 : Math.min(reach(c, at, t - c.t1), reach(c, at, seen - Math.max(0, late - .05))) < .46) cut(r, f, fx, fy, ang); }
        }
        for (const f of r.fruit) if (!f.dead && t > f.t) { const [fx, fy] = where(f, t); if (fy > LOW + .8) continue; g.save(); g.translate(X(fx), Y(fy)); g.rotate((t - f.t) * (f.x > 0 ? -1.5 : 1.5)); const q = k * (f.bomb ? .98 + Math.sin(T * 14) * .06 : .92); g.drawImage(pic(f.bomb ? '💣' : KINDS[f.kind][0]), -q / 2, -q / 2, q, q); g.restore(); }
        r.bits = r.bits.filter(b => (b.t -= dt * 1.2) > 0); for (const b of r.bits) { b.vy += 6 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.save(); g.globalAlpha = Math.min(1, b.t * 2); g.translate(X(b.x), Y(b.y)); if (b.e) { b.turn += b.d * dt * 2; g.rotate(b.ang + b.turn); g.beginPath(); g.rect(-k, b.d > 0 ? 0 : -k, 2 * k, k); g.clip(); g.drawImage(pic(b.e), -k * .46, -k * .46, k * .92, k * .92); } else { g.fillStyle = b.c; g.beginPath(); g.arc(0, 0, k * .07 * b.t + k * .02, 0, 7); g.fill(); } g.restore(); }
        g.lineCap = 'round'; for (const hand of ['lw', 'rw']) {
          const tr = r.trail[hand] = r.trail[hand].filter(q => T - q.t < .24); if (p && !s.lost(T, .45) && p[hand].ok) { const e = p[hand[0] + 'e'], hx = (p[hand].x + (p[hand].x - e.x) * .3 - p.sh.x) / z, hy = (p[hand].y + (p[hand].y - e.y) * .3 - p.sh.y) / z, line = [...tr, {x: hx, y: hy}]; if (tr.some(q => q.v > 2)) for (const [c, q] of [[s.color, .3], ['#fff', .13]]) for (let j = 1; j < line.length; j++) { g.strokeStyle = c; g.globalAlpha = j / line.length * (q > .2 ? .45 : 1); g.lineWidth = k * q * j / line.length; g.beginPath(); g.moveTo(X(line[j - 1].x), Y(line[j - 1].y)); g.lineTo(X(line[j].x), Y(line[j].y)); g.stroke(); }
            g.globalAlpha = .35; g.fillStyle = s.color; g.beginPath(); g.arc(X(hx), Y(hy), k * .24, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); g.arc(X(hx), Y(hy), k * .12, 0, 7); g.fill(); } }
        if (r.boom > 0) { g.fillStyle = `rgba(255,60,30,${r.boom})`; g.fillRect(w * i - u * 5, -u * 5, w + u * 10, H + u * 10); }
        r.pop = r.pop.filter(q => (q.t -= dt * 1.3) > 0); for (const q of r.pop) text(g, q.s, X(q.x), Y(q.y) - (1 - q.t) * u * 9, u * 6.5 * (1 + Math.max(0, q.t - .8)), q.c);
        fitText(g, s.name, cx, H * .93, u * 6, w * .5); text(g, r.score, n === 1 ? cx + w * .36 : W / 2 + (i ? 1 : -1) * u * 21, H * .13, u * 13, '#ffd34d'); if (s.out) text(g, 'Left the game', cx, H * .45, u * 6); g.restore();
      });
      if (n > 1) { const s = g.createLinearGradient(W / 2 - u, 0, W / 2 + u, 0); s.addColorStop(0, '#a87413'); s.addColorStop(.5, '#ffe08a'); s.addColorStop(1, '#a87413'); g.fillStyle = s; g.fillRect(W / 2 - u * .5, 0, u, H); }
      const left = Math.max(0, Math.ceil(LEN - t)); if (left !== last && left < 6 && left) api.tone(600, 590, .08); last = left; g.fillStyle = 'rgba(20,10,4,.75)'; g.beginPath(); g.arc(W / 2, u * 9, u * 8, 0, 7); g.fill(); g.strokeStyle = left < 6 ? '#ff5a4d' : '#ffd34d'; g.lineWidth = u * 1.1; g.beginPath(); g.arc(W / 2, u * 9, u * 7.2, -1.57, -1.57 + 6.283 * clamp(1 - t / LEN, 0, 1)); g.stroke(); text(g, left, W / 2, u * 9.4, u * 7.5, '#fff', 'center', null);
      if ((t > LEN || run.every(r => r.s.out)) && !end) { end = 1.5; api.tone(700, 300, .5); } if (end > 0) text(g, 'Time!', W / 2, H * .45, u * 18, '#ffd34d');
      if (end > 0 && (end -= dt) <= 0) { end = -1; done(Object.fromEntries(run.map(r => [r.s.id, r.score]))); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
