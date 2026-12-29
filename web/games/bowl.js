import {motionScreen, motionPhone, text, clamp, mix} from '/motion.js';
const INFO = {icon: '🎳', title: 'Bowling', brief: 'Swing your arm back, then forward and up, to roll the ball.'};
const HALF = .53, HEAD = 18.3, PR = .06, BR = .109;

// ---- the lane, in metres: x across, z away from the bowler ----
export function rack() {
  const a = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) a.push({x: (i - r / 2) * .305, z: HEAD + r * .264, vx: 0, vz: 0, down: false, gone: 0, a: 0});
  return a;
}
export const roll = (x, v, ang, spin) => ({x, z: 0, vx: Math.sin(ang) * v, vz: Math.cos(ang) * v, spin, gutter: false, r: BR, m: 6.4});
function knock(a, b, ra, rb, ma, mb, e) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= ra + rb || d === 0) return 0;
  const nx = dx / d, nz = dz / d, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, over = ra + rb - d, w = ma + mb;
  a.x -= nx * over * mb / w; a.z -= nz * over * mb / w; b.x += nx * over * ma / w; b.z += nz * over * ma / w;
  if (v <= 0) return 0; const j = (1 + e) * v * ma * mb / w; a.vx -= j * nx / ma; a.vz -= j * nz / ma; b.vx += j * nx / mb; b.vz += j * nz / mb; return v;
}
export function step(ball, pins, dt) {            // returns how hard anything was hit
  let hit = 0; const n = Math.max(1, Math.ceil(dt / .002)), d = dt / n;
  for (let k = 0; k < n; k++) {
    if (ball && !ball.done) {
      if (!ball.gutter && ball.z > 5) ball.vx += ball.spin * d;
      ball.x += ball.vx * d; ball.z += ball.vz * d;
      if (!ball.gutter && Math.abs(ball.x) > HALF && ball.z < HEAD + 1) { ball.gutter = true; ball.x = Math.sign(ball.x) * (HALF + .12); ball.vx = 0; }
      if (ball.z > HEAD + 1.7) ball.done = true;
    }
    for (const p of pins) {
      if (p.gone >= 1) continue;
      if (ball && !ball.done && !ball.gutter) { const h = knock(ball, p, BR, PR, 6.4, 1.5, .55); if (h) { p.down = true; hit = Math.max(hit, h); } }
      if (!p.down) continue;
      for (const q of pins) if (q !== p && q.gone < 1) { const h = knock(p, q, .09, q.down ? .09 : PR, 1.5, 1.5, .6); if (h > 1) { q.down = true; hit = Math.max(hit, h); } }
      const v = Math.hypot(p.vx, p.vz), f = Math.max(0, 1 - 5 * d / (v || 1)); p.vx *= f; p.vz *= f; p.x += p.vx * d; p.z += p.vz * d; p.a = Math.min(1, p.a + d * 5); p.gone += d * .8;
    }
  }
  return hit;
}

// ---- reading the swing ----
const gentle = v => Math.sign(v) * clamp(Math.abs(v) - .12, 0, 1);      // forgive a slightly crooked arm
export function swing(slot, armed) {              // {v, ang, spin} when a throw is let go
  const hist = slot.hist, now = hist[hist.length - 1]; if (!now) return null;
  for (const side of ['lw', 'rw']) {
    const p = now.p, w = p[side], s = slot.base.size;
    if (w.y > p.hip.y - s * .05) armed[side] = now.t;
    if (!armed[side] || now.t - armed[side] > .6 || w.y > p.hip.y - s * .3) continue;
    let best = 0, dx = 0, dy = 0, early = 0;
    const up = hist.filter(q => q.t >= armed[side] - .05);
    for (let i = 1; i < up.length; i++) { const dt = up[i].t - up[i - 1].t; if (dt <= 0) continue; best = Math.max(best, (up[i - 1].p[side].y - up[i].p[side].y) / dt / s); if (i <= up.length / 2) early += up[i].p[side].x - up[i - 1].p[side].x; dx += up[i].p[side].x - up[i - 1].p[side].x; dy += up[i - 1].p[side].y - up[i].p[side].y; }
    armed[side] = 0; if (best < 1.8 || dy <= 0) continue;
    const late = dx - early;
    return {v: clamp(5 + (best - 1.8) * .75, 5, 11), ang: gentle(dx / dy) * .021, spin: gentle((late - early) / dy) * .12};
  }
  return null;
}

export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, round, rounds, done}) => {
    const me = slots[0]; let pins = rack(), ball = null, throwNo = 1, first = 0, armed = {lw: 0, rw: 0}, wait = 0, x = 0, say = '', sayT = 0, cam = 0, end = 0, idle = 0;
    const standing = () => pins.filter(p => !p.down).length;
    const call = (s, t = 2.2) => { say = s; sayT = t; };
    return {frame(g, W, H, T, dt, fresh) {
      const u = H / 100; sayT -= dt;
      if (!ball && !end) {
        if (!me.lost(T)) { x = mix(x, clamp((me.p.hip.x - me.base.hip.x) / me.base.size * .22, -.38, .38), .2); idle += dt; }
        const sw = fresh && wait <= 0 && !me.lost(T) && swing(me, armed);
        if (sw) { ball = roll(x, sw.v, sw.ang, sw.spin); idle = 0; api.hiss(1.4, .25, 260); }
        wait -= dt;
      } else if (ball) {
        const hit = step(ball, pins, dt); if (hit > 1) { api.hiss(.18, Math.min(.6, hit * .08), 2400); api.tone(620 + Math.random() * 300, 240, .1, 'square', .07); }
        if (ball.done && (ball.t = (ball.t || 0) + dt) > 1.6) {
          const left = standing(), got = 10 - left - first; ball = null; armed = {lw: 0, rw: 0}; wait = .6; cam = 0;
          if (left === 0) { const strike = throwNo === 1; call(strike ? 'STRIKE! +10 bonus' : 'SPARE! +5 bonus'); [523, 659, 784, 1047].forEach((f, i) => api.tone(f, f, .25, 'triangle', .2, i * .1)); end = 2.2; end += strike ? .4 : 0; first = strike ? 20 : 15; }
          else if (throwNo === 2) { first = 10 - left; call(`${first} pin${first === 1 ? '' : 's'}`); end = 2; }
          else { first = got; throwNo = 2; pins = pins.filter(p => !p.down); call(got ? `${got} down. One more ball!` : 'Gutter! One more ball.'); }
        }
      } else if (end > 0 && (end -= dt) <= 0) { end = -1; done({[me.id]: first}); }
      // ---- the alley ----
      cam = mix(cam, ball ? Math.min(6.2, ball.z * .45) : 0, .06); const hor = H * .2, f = W * 1.35;
      const at = (px, z, y = 0) => { const d = Math.max(.6, z * .45 + 3 - cam); return [W / 2 + px * f / d, hor + (1.45 - y) * f * .62 / d, f / d]; };
      g.fillStyle = '#2a1a3e'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c1029'; g.fillRect(0, hor + u * 8, W, H);
      const quad = (x0, x1, z0, z1, c) => { g.fillStyle = c; g.beginPath(); for (const [a, b] of [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]) g.lineTo(...at(a, b)); g.fill(); };
      const z0 = Math.max(-1.5, (cam - 2.3) / .45); quad(-HALF - .24, HALF + .24, z0, 20.2, '#130a1d'); quad(-HALF, HALF, z0, 20.2, '#e2ab6a');
      for (let i = -4; i < 5; i += 2) quad(i * .106, i * .106 + .106, z0, 20.2, '#d89d5a');
      for (let i = -2; i <= 2; i++) if (4.6 - Math.abs(i) * .5 > z0) quad(i * .19 - .022, i * .19 + .022, 4.2 - Math.abs(i) * .5, 4.9 - Math.abs(i) * .5, '#9c4a2c');
      { const [a, b] = at(-HALF - .4, 20.2), [c] = at(HALF + .4, 20.2), [, t] = at(0, 20.2, .95); g.fillStyle = '#ff5d73'; g.fillRect(a, t - u * 7, c - a, u * 7); g.fillStyle = '#0d0714'; g.fillRect(a, t, c - a, b - t); }
      const things = pins.filter(p => p.gone < 1).map(p => ({z: p.z, draw() {
        const [px, py, k] = at(p.x, p.z), hh = .38 * k * .62 * 1.35, w = PR * k * 1.02; g.save(); g.globalAlpha = 1 - Math.max(0, p.gone - .6) / .4; g.translate(px, py); g.rotate(p.a * 1.45 * Math.sign(p.vx || p.x || 1));
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -hh * .32, w, hh * .34, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -hh * .84, w * .58, hh * .17, 0, 0, 7); g.fill(); g.fillRect(-w * .38, -hh * .8, w * .76, hh * .4); g.fillStyle = '#e2334d'; g.fillRect(-w * .42, -hh * .68, w * .84, hh * .06); g.restore(); }}));
      const b = ball || (end ? null : {x, z: .4, spin: 0}); if (b && !b.done) things.push({z: b.z, draw() { const [px, py, k] = at(b.x, b.z), r = BR * k; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(px, py, r, r * .3, 0, 0, 7); g.fill(); g.fillStyle = me.color; g.beginPath(); g.arc(px, py - r * .9, r, 0, 7); g.fill(); const a = b.z * 5; g.fillStyle = 'rgba(16,34,43,.75)'; for (const i of [-1, 0, 1]) { const q = a + i * .35; if (Math.cos(q) > 0 || !ball) { g.beginPath(); g.arc(px + i * r * .22, py - r * .9 - (ball ? Math.sin(q) : .5 + Math.abs(i) * -.18) * r * .8, r * .11, 0, 7); g.fill(); } } }});
      things.sort((a, c) => c.z - a.z).forEach(t => t.draw());
      text(g, `Frame ${round} of ${rounds}  ·  Ball ${throwNo}`, W / 2, u * 6, u * 4, '#fff', 'center', null);
      if (sayT > 0) text(g, say, W / 2, H * .42, u * 10, '#ffd34d');
      else if (!ball && !end) { text(g, idle > 9 ? 'Let your arm hang down, then swing it up fast' : 'Swing!', W / 2, H * .42, u * (idle > 9 ? 5.5 : 9), '#ffd34d'); text(g, 'Step left or right to line up', W / 2, H * .42 + u * 8, u * 3.6); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
