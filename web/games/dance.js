import {motionScreen, motionPhone, text, figure, posed, clamp} from '/motion.js';
const INFO = {icon: '🕺', title: 'Dance-off', brief: 'Fill the glowing shape before the beat lands.'};
// [left upper arm, left forearm, right upper arm, right forearm]; 0 = screen right, 90 = up
const MOVES = [['T-pose', 180, 180, 0, 0], ['Hands up!', 105, 90, 75, 90], ['Cactus', 180, 90, 0, 90], ['Muscles', 165, 60, 15, 120], ['Star', 135, 135, 45, 45], ['Disco right', 215, 305, 50, 50], ['Disco left', 130, 130, 325, 235],
  ['Teapot', 215, 320, 10, 60], ['Scarecrow', 180, 270, 0, 270], ['Egyptian', 180, 90, 0, 270], ['Egyptian flip', 180, 270, 0, 90], ['Superhero', 215, 325, 325, 215], ['Rooftop', 120, 60, 60, 120], ['Wave right', 180, 180, 60, 90], ['Wave left', 120, 90, 0, 0]];
const LIMBS = [['ls', 'le'], ['le', 'lw'], ['rs', 're'], ['re', 'rw']];
export function match(p, m) {                     // 0 to 1: how closely the arms copy the move
  let sum = 0; LIMBS.forEach(([a, b], i) => { const ang = Math.atan2(p[a].y - p[b].y, p[b].x - p[a].x) * 180 / Math.PI; let d = Math.abs(ang - m[i + 1]) % 360; if (d > 180) d = 360 - d; sum += clamp(1 - (d - 12) / 48, 0, 1); });
  return sum / 4;
}
export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, rand, done}) => {
    const list = []; let bag = [], at = 4; while (list.length < 20) { if (!bag.length) bag = MOVES.map((m, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).map(q => MOVES[q[1]]).filter(m => m !== list.at(-1)?.m); const b = Math.max(2, 4 - (list.length / 7 | 0)); at += b; list.push({m: bag.pop(), at, len: b}); }
    const run = slots.map(s => ({s, score: 0, best: 0, say: '', t: 0, now: 0, streak: 0})); let beat = 0, i = 0, tick = -1, end = 0;
    const NOTES = [110, 110, 131, 98], glow = ['#ff4fa3', '#4fd8ff', '#ffd34d'];
    return {frame(g, W, H, T, dt) {
      const u = H / 100; beat += dt * (112 + i * 1.6) / 60; const b = Math.floor(beat), f = beat - b;
      if (b !== tick && !end) { tick = b; api.tone(150, 45, .16, 'sine', .5); if (b % 2) api.hiss(.1, .25, 5200); const n = NOTES[(b >> 2) % 4]; api.tone(n, n, .2, 'sawtooth', .07); api.tone(n * 2, n * 2, .12, 'square', .04, .27); if (b % 4 === 2) api.tone(n * 3, n * 3, .18, 'triangle', .08, .13); }
      const cur = list[i], n = run.length;
      for (const r of run) { r.t -= dt; r.now = cur && !r.s.lost(T) ? match(r.s.p, cur.m) : 0; if (cur && beat > cur.at - .7) r.best = Math.max(r.best, r.now); }
      if (cur && beat > cur.at + .45) {
        for (const r of run) { const q = r.best, pts = q > .88 ? 100 : q > .7 ? 70 : q > .5 ? 40 : 0; r.streak = pts === 100 ? r.streak + 1 : 0; const bonus = r.streak > 1 ? Math.min(50, r.streak * 10) : 0; r.score += pts + bonus; r.say = pts === 100 ? (bonus ? `Perfect! +${bonus}` : 'Perfect!') : pts === 70 ? 'Great' : pts ? 'OK' : 'Miss'; r.t = .9; r.best = 0; if (pts === 100) api.tone(880, 1320, .12, 'triangle', .12); }
        i++; if (i >= list.length) end = 1.8;
      }
      g.fillStyle = '#1a0f2e'; g.fillRect(0, 0, W, H); const hop = 1 - f;
      for (let y = 0; y < 5; y++) for (let x = -7; x < 7; x++) { const z = 1 / (1.25 - y * .2), z2 = 1 / (1.25 - (y + 1) * .2), Y = q => H * .55 + (q - .8) * H * .125; g.globalAlpha = ((x + y + b) % 3 ? .1 : .16 + hop * .3); g.fillStyle = glow[((x * 2 + y + (b >> 1)) % 3 + 3) % 3]; g.beginPath(); g.moveTo(W / 2 + x * W * .11 * z, Y(z)); g.lineTo(W / 2 + (x + 1) * W * .11 * z, Y(z)); g.lineTo(W / 2 + (x + 1) * W * .11 * z2, Y(z2)); g.lineTo(W / 2 + x * W * .11 * z2, Y(z2)); g.fill(); } g.globalAlpha = 1;
      const unit = Math.min(H * .155, W / n * .16), cy = H * .64;
      run.forEach((r, k) => {
        const cx = W * (k + .5) / n; if (cur) { const near = clamp(1 - (cur.at - beat) / cur.len, 0, 1), hot = r.now > .88; figure(g, posed(cur.m.slice(1)), cx, cy, unit, hot ? '#7dffb0' : glow[k % 3], {alpha: .28 + near * .4, outline: '#fff', plain: true}); g.strokeStyle = '#fff'; g.lineWidth = u * .9; g.beginPath(); g.arc(cx, cy + unit * 2.25, u * 3, -1.57, -1.57 + near * 6.283); g.stroke(); }
        if (r.s.p) figure(g, r.s.p, cx, cy, unit, r.s.color, {alpha: .85, outline: r.now > .88 ? '#7dffb0' : null}); text(g, r.s.name, cx, H * .245, u * 4); text(g, r.score, cx, H * .305, u * 6, '#ffd34d'); if (r.t > 0) text(g, r.say, cx, cy - unit * .5 - (0.9 - r.t) * u * 8, u * 7, r.say === 'Miss' ? '#ff9b8a' : '#7dffb0');
      });
      if (cur) text(g, cur.m[0], W / 2, H * .1, u * 9); const nx = list[i + 1]; if (nx) { text(g, 'Next', W * .9, H * .05, u * 3); figure(g, posed(nx.m.slice(1)), W * .9, H * .2, H * .05, '#fff', {alpha: .8, plain: true}); }
      if (end > 0 && (end -= dt) <= 0) { end = -1; done(Object.fromEntries(run.map(r => [r.s.id, r.score]))); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
