import {motionScreen, motionPhone, text, fitText, figure, posed, clamp, mix, scene, shade} from '/motion.js';
// [left upper arm, left forearm, right upper arm, right forearm]; 0 = screen right, 90 = up
const MOVES = [['T-pose', 180, 180, 0, 0], ['Hands up!', 105, 90, 75, 90], ['Cactus', 180, 90, 0, 90], ['Muscles', 165, 60, 15, 120], ['Star', 135, 135, 45, 45], ['Disco right', 215, 305, 50, 50], ['Disco left', 130, 130, 325, 235],
  ['Teapot', 215, 320, 10, 60], ['Scarecrow', 180, 270, 0, 270], ['Egyptian', 180, 90, 0, 270], ['Egyptian flip', 180, 270, 0, 90], ['Superhero', 215, 325, 325, 215], ['Rooftop', 120, 60, 60, 120], ['Wave right', 180, 180, 60, 90], ['Wave left', 120, 90, 0, 0]];
const INFO = {id: 'dance', icon: '🕺', title: 'Dance-off', brief: 'Match your arms to the glowing shape, on the beat.', demo(g, x, y, k, t, color) {
  const i = Math.floor(t / 1.6) % 5, f = clamp((t / 1.6 % 1) * 2.4, 0, 1), a = MOVES[i].slice(1), b = MOVES[(i + 4) % 5].slice(1), now = a.map((v, j) => { let d = (v - b[j]) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return b[j] + d * f; }); figure(g, posed(a), x, y, k, f === 1 ? '#7dffb0' : '#ff4fa3', {alpha: .6, outline: '#fff', plain: true}); figure(g, posed(now), x, y, k, color, {alpha: .92}); }};
const LIMBS = [['ls', 'le'], ['le', 'lw'], ['rs', 're'], ['re', 'rw']], JUDGE = {kind: [18, 62], normal: [12, 48], strict: [8, 36]}, TEMPO = {slow: 92, normal: 112, fast: 132};
export function match(p, m, [free, wide] = JUDGE.normal) {       // 0 to 1: how closely the arms copy the move; null if too little of them shows
  let sum = 0, n = 0; LIMBS.forEach(([a, b], i) => { if (p[b].ok === false || p[a].ok === false) return; const ang = Math.atan2(p[a].y - p[b].y, p[b].x - p[a].x) * 180 / Math.PI; let d = Math.abs(ang - m[i + 1]) % 360; if (d > 180) d = 360 - d; sum += clamp(1 - (d - free) / wide, 0, 1); n++; });
  return n < 3 ? null : sum / n;
}
const GLOW = ['#ff4fa3', '#4fd8ff', '#ffd34d'];
const shape = (m, unit, col) => scene(`pose${m[0]}${col}`, '', unit * 5.4, unit * 5.4, g => { g.shadowColor = col; g.shadowBlur = unit * .5; figure(g, posed(m.slice(1)), unit * 2.7, unit * 2.9, unit, col, {plain: true, outline: '#fff'}); g.shadowBlur = 0; const s = g.createLinearGradient(0, 0, 0, unit * 5); s.addColorStop(0, '#fff6'); s.addColorStop(.6, '#fff0'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = s; g.fillRect(0, 0, unit * 5.4, unit * 5.4); }, 1.25);
export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, rand, opt, delay, done}) => {
    const total = opt.poses || 20, judge = JUDGE[opt.judge] || JUDGE.normal, bpm = TEMPO[opt.tempo] || 112;
    const plan = []; let bag = [], at = 4; while (plan.length < total) { if (!bag.length) bag = MOVES.map((m, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).map(q => MOVES[q[1]]).filter(m => m !== plan.at(-1)?.m); const b = Math.max(2, 4 - (plan.length / 7 | 0)); at += b; plan.push({m: bag.pop(), at, len: b}); }
    const run = slots.map(s => ({s, score: 0, best: 0, hold: 0, looks: 0, free: 0, say: '', t: 0, now: 0, streak: 0, sparks: []})); let beat = 0, i = 0, tick = -1, end = 0, burst = 0;
    const NOTES = [110, 110, 131, 98];
    return {hz: () => end ? 0 : 15, frame(g, W, H, T, dt, fresh) {
      const u = H / 100, bps = (bpm + i * 1.6) / 60; beat += dt * bps; const b = Math.floor(beat), f = beat - b;
      if (b !== tick && !end) { tick = b; api.tone(150, 45, .16, 'sine', .5); if (b % 2) api.hiss(.1, .25, 5200); const n = NOTES[(b >> 2) % 4]; api.tone(n, n, .2, 'sawtooth', .07); api.tone(n * 2, n * 2, .12, 'square', .04, .27); if (b % 4 === 2) api.tone(n * 3, n * 3, .18, 'triangle', .08, .13); }
      const cur = plan[i], n = run.length, late = delay();
      for (const r of run) {
        r.t -= dt; if (!fresh || !cur || r.s.seen === r.at) continue; const q = match(r.s.p, cur.m, judge), gap = clamp(r.s.seen - (r.at || 0), 0, .2); r.at = r.s.seen; if (q === null) continue;
        r.now = q; r.hold = mix(r.hold, q, 1 - Math.exp(-gap / .07));             // a pose has to be held for a moment, not swept through
        const then = beat - (T - r.s.seen + Math.max(0, late - .05)) * bps; if (then > cur.at - .8 && then < cur.at + .5) { r.looks++; r.best = Math.max(r.best, r.hold); }
      }
      if (cur && beat > cur.at + .45 + late * bps) {
        for (const r of run) { if (r.s.out) continue; r.t = .9; if (r.looks < 2) { r.say = 'Show me your arms'; if (r.free++ < 2) r.score += 40; r.best = 0; continue; }       // the camera's fault, so not a miss
          const q = r.best, pts = q > .86 ? 100 : q > .7 ? 70 : q > .5 ? 40 : 0; r.streak = pts === 100 ? r.streak + 1 : 0; const bonus = r.streak > 1 ? Math.min(50, r.streak * 10) : 0; r.score += pts + bonus; r.say = pts === 100 ? (bonus ? `Perfect! +${bonus}` : 'Perfect!') : pts === 70 ? 'Great' : pts ? 'OK' : 'Miss'; r.best = 0; r.looks = 0;
          if (pts === 100) { api.tone(880, 1320, .12, 'triangle', .12); if (!api.calm) for (let k = 0; k < 16; k++) { const a = Math.random() * 6.283, v = .5 + Math.random(); r.sparks.push({x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .4, t: .8, c: GLOW[k % 3]}); } } }
        burst = 1; for (const r of run) { r.hold = 0; r.looks = 0; } i++; if (i >= plan.length) end = 1.8;
      }
      burst = Math.max(0, burst - dt * 3); const hop = 1 - f;
      g.drawImage(scene('club', '', W, H, q => { const s = q.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#12061f'); s.addColorStop(.55, '#3b1560'); s.addColorStop(.56, '#160a28'); s.addColorStop(1, '#07030f'); q.fillStyle = s; q.fillRect(0, 0, W, H); for (let k = 0; k < 90; k++) { const x = (k * 137.5) % W, y = (k * 61.7) % (H * .5); q.fillStyle = `rgba(255,255,255,${.05 + (k % 7) * .03})`; q.beginPath(); q.arc(x, y, u * (.15 + k % 3 * .12), 0, 7); q.fill(); } }), 0, 0, W, H);
      for (let y = 0; y < 5; y++) for (let x = -7; x < 7; x++) { const z = 1 / (1.25 - y * .2), z2 = 1 / (1.25 - (y + 1) * .2), Y = q => H * .55 + (q - .8) * H * .125; g.globalAlpha = (x + y + b) % 3 ? .13 : .2 + hop * .4; g.fillStyle = GLOW[((x * 2 + y + (b >> 1)) % 3 + 3) % 3]; const e = .006; g.beginPath(); g.moveTo(W / 2 + (x + e * 5) * W * .11 * z, Y(z)); g.lineTo(W / 2 + (x + 1 - e * 5) * W * .11 * z, Y(z)); g.lineTo(W / 2 + (x + 1 - e * 5) * W * .11 * z2, Y(z2 - .02)); g.lineTo(W / 2 + (x + e * 5) * W * .11 * z2, Y(z2 - .02)); g.fill(); } g.globalAlpha = 1;
      g.save(); g.globalCompositeOperation = 'lighter'; run.forEach((r, k) => { const cx = W * (k + .5) / n, sway = Math.sin(beat * .8 + k * 2) * W * .05, s = g.createLinearGradient(0, 0, 0, H * .85), hot = r.hold > .86; s.addColorStop(0, (hot ? '#7dffb0' : GLOW[k % 3]) + '66'); s.addColorStop(1, '#0000'); g.fillStyle = s; g.beginPath(); g.moveTo(cx - sway - u * 2, 0); g.lineTo(cx - sway + u * 2, 0); g.lineTo(cx + W / n * .4, H * .9); g.lineTo(cx - W / n * .4, H * .9); g.fill(); }); g.restore();
      const unit = Math.min(H * .155, W / n * .16), cy = H * .64;
      run.forEach((r, k) => {
        const cx = W * (k + .5) / n, hot = r.hold > .86; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, cy + unit * 1.85, unit * 1.1, unit * .2, 0, 0, 7); g.fill();
        if (cur) { const near = clamp(1 - (cur.at - beat) / cur.len, 0, 1), z = 1 + hop * .025, w = unit * 5.4 * z; g.globalAlpha = .4 + near * .5; g.drawImage(shape(cur.m, unit, hot ? '#7dffb0' : GLOW[k % 3]), cx - w / 2, cy - unit * 2.9 * z, w, w); g.globalAlpha = 1; const R = u * 3.2; g.lineCap = 'round'; g.strokeStyle = '#fff3'; g.lineWidth = u; g.beginPath(); g.arc(cx, cy + unit * 2.05, R, 0, 7); g.stroke(); g.strokeStyle = near > .8 ? '#ffd34d' : '#fff'; g.beginPath(); g.arc(cx, cy + unit * 2.05, R, -1.57, -1.57 + near * 6.283); g.stroke(); }
        if (r.s.p && !r.s.out) figure(g, r.s.at(T), cx, cy, unit, r.s.color, {alpha: r.s.lost(T, .3) ? .35 : .88, outline: hot ? '#7dffb0' : null});
        // a meter: how close you are right now
        if (cur) { const mw = unit * 2.4, my = cy - unit * 2.75, v = r.s.lost(T, .3) ? 0 : clamp(r.hold, 0, 1); g.fillStyle = '#0008'; g.beginPath(); g.roundRect(cx - mw / 2, my, mw, u * 1.8, u); g.fill(); if (v > .03) { g.fillStyle = v > .86 ? '#7dffb0' : v > .5 ? '#ffd34d' : '#ff9b8a'; g.beginPath(); g.roundRect(cx - mw / 2, my, mw * v, u * 1.8, u); g.fill(); } }
        r.sparks = r.sparks.filter(q => (q.t -= dt) > 0); for (const q of r.sparks) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 1.4 * dt; g.globalAlpha = Math.min(1, q.t * 2); g.fillStyle = q.c; g.beginPath(); g.arc(cx + q.x * unit * 3, cy - unit * .6 + q.y * unit * 3, u * .9 * q.t, 0, 7); g.fill(); } g.globalAlpha = 1;
        const y = H * .92; g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(cx - W / n * .36, y - u * 5, W / n * .72, u * 10, u * 3); g.fill(); g.fillStyle = r.s.color; g.beginPath(); g.arc(cx - W / n * .36 + u * 5, y, u * 2.4, 0, 7); g.fill(); fitText(g, r.s.name, cx - W / n * .36 + u * 9, y, u * 5, W / n * .3, '#fff', 'left', null); text(g, r.score, cx + W / n * .36 - u * 3, y, u * 6.5, '#ffd34d', 'right', null);
        if (r.t > 0) text(g, r.say, cx, cy - unit * .5 - (.9 - r.t) * u * 8, u * 8.5 * (1 + Math.max(0, r.t - .75) * 1.5), r.say === 'Miss' ? '#ff9b8a' : '#7dffb0');
      });
      if (burst > 0) { g.fillStyle = `rgba(255,255,255,${burst * .1})`; g.fillRect(0, 0, W, H); }
      if (cur) text(g, cur.m[0], W / 2, H * .1, u * 10 * (1 + hop * .03)); const nx = plan[i + 1]; if (nx) { text(g, 'Next', W * .92, H * .05, u * 3.4); const z = H * .05 * 5.4; g.globalAlpha = .9; g.drawImage(shape(nx.m, H * .05, '#ffffff'), W * .92 - z / 2, H * .2 - z * .53, z, z); g.globalAlpha = 1; }
      if (end > 0 && (end -= dt) <= 0) { end = -1; done(Object.fromEntries(run.map(r => [r.s.id, r.score]))); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
