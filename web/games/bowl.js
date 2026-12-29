import {motionScreen, motionPhone, text, fitText, clamp, mix, scene, shade, figure} from '/motion.js';
import {Swing, finish} from '/body.js';
const HALF = .53, HEAD = 18.3, PR = .06, BR = .109, NEED = {gentle: 1.6, normal: 2.4, hard: 3.8};

// ---- the how-to: an arm that hangs, goes back, then sweeps up ----
function bowler(t) {
  const c = t % 2.6, e = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); }, a = c < .7 ? -45 * e(c / .7) : c < 1.15 ? -45 + 160 * e((c - .7) / .45) : c < 1.7 ? 115 : 115 * (1 - e((c - 1.7) / .7)), r = a * Math.PI / 180, P = (x, y) => ({x, y, v: 1});
  const p = {n: P(.12, -1.5), ls: P(-.1, -1), rs: P(.1, -1), lh: P(-.08, 0), rh: P(.08, 0), lk: P(-.3, .8), rk: P(.35, .8), la: P(-.6, 1.6), ra: P(.4, 1.65), le: P(-.35, -.55), lw: P(-.5, -.15)};
  p.re = P(.1 + Math.sin(r) * .58, -1 + Math.cos(r) * .58); p.rw = P(.1 + Math.sin(r) * 1.14, -1 + Math.cos(r) * 1.14); return [finish(p), c];
}
const INFO = {id: 'bowl', icon: '🎳', title: 'Bowling', brief: 'Let your arm hang. Then swing it forward and up, fast.', demo(g, x, y, k, t, color) {
  const [p, c] = bowler(t); figure(g, p, x - k * .7, y, k, color, {ox: 0, oy: 0, size: 1}); let bx = x - k * .7 + p.rw.x * k, by = y + p.rw.y * k; if (c > 1.02) { const f = c - 1.02; bx = x + k * (.4 + f * 3.2); by = y + k * Math.min(1.55, -.55 + f * f * 9); } if (c < 2.3) { g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(bx, by, k * .24, 0, 7); g.fill(); g.fillStyle = '#fff8'; g.beginPath(); g.arc(bx - k * .07, by - k * .08, k * .07, 0, 7); g.fill(); }
}};

// ---- the lane, in metres: x across, z away from the bowler ----
export function rack() {
  const a = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) a.push({x: (i - r / 2) * .305, z: HEAD + r * .264, vx: 0, vz: 0, down: false, gone: 0, a: 0});
  return a;
}
export const roll = (x, v, ang, spin, bumpers = false) => ({x, z: 0, vx: Math.sin(ang) * v, vz: Math.cos(ang) * v, spin, bumpers, gutter: false, r: BR, m: 6.4});
function knock(a, b, ra, rb, ma, mb, e) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= ra + rb || d === 0) return 0;
  const nx = dx / d, nz = dz / d, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, over = ra + rb - d, w = ma + mb;
  a.x -= nx * over * mb / w; a.z -= nz * over * mb / w; b.x += nx * over * ma / w; b.z += nz * over * ma / w;
  if (v <= 0) return 0; const j = (1 + e) * v * ma * mb / w; a.vx -= j * nx / ma; a.vz -= j * nz / ma; b.vx += j * nx / mb; b.vz += j * nz / mb; return v;
}
export function step(ball, pins, dt) {            // returns how hard anything was hit
  let hit = 0; const n = Math.max(1, Math.round(dt / .002)), d = dt / n; if (!dt) return 0;
  for (let k = 0; k < n; k++) {
    if (ball && !ball.done) {
      if (!ball.gutter && ball.z > 5) ball.vx += ball.spin * d;
      ball.x += ball.vx * d; ball.z += ball.vz * d;
      if (!ball.gutter && Math.abs(ball.x) > HALF - (ball.bumpers ? BR : 0) && ball.z < HEAD + 1) { if (ball.bumpers) { ball.x = Math.sign(ball.x) * (HALF - BR); ball.vx *= -.7; ball.spin = 0; ball.bumped = .3; } else { ball.gutter = true; ball.x = Math.sign(ball.x) * (HALF + .12); ball.vx = 0; } }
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

// ---- pictures drawn once ----
const pinPic = () => scene('pin', '', 80, 200, g => {     // foot at (40, 192)
  const body = () => { g.beginPath(); g.moveTo(27, 192); g.bezierCurveTo(18, 165, 8, 140, 14, 112); g.bezierCurveTo(20, 85, 31, 78, 29, 58); g.bezierCurveTo(20, 40, 22, 8, 40, 8); g.bezierCurveTo(58, 8, 60, 40, 51, 58); g.bezierCurveTo(49, 78, 60, 85, 66, 112); g.bezierCurveTo(72, 140, 62, 165, 53, 192); g.closePath(); };
  const s = g.createLinearGradient(10, 0, 70, 0); s.addColorStop(0, '#c9c4d6'); s.addColorStop(.3, '#fff'); s.addColorStop(.65, '#f3f0f7'); s.addColorStop(1, '#8f87a6'); body(); g.fillStyle = s; g.fill(); g.save(); body(); g.clip(); const r = g.createLinearGradient(20, 0, 60, 0); r.addColorStop(0, '#b01f38'); r.addColorStop(.4, '#ff5470'); r.addColorStop(1, '#8c1429'); g.fillStyle = r; g.fillRect(0, 60, 80, 8); g.fillRect(0, 74, 80, 7); g.restore();
}, 2);
const hall = (W, H, hor) => scene('hall', hor, W, H, g => {
  const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#120a24'); b.addColorStop(hor / H, '#3a1d5c'); b.addColorStop(hor / H + .001, '#1b1030'); b.addColorStop(1, '#0b0616'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { const x = W * (i + .5) / 9, r = g.createRadialGradient(x, 0, 0, x, 0, H * .24); r.addColorStop(0, ['#ff4fa355', '#4fd8ff55', '#ffd34d44'][i % 3]); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, W, H * .3); }
  for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { const f = W * 1.35, a = (x, z) => [W / 2 + x * f / (z * .45 + 3), hor + 1.45 * f * .62 / (z * .45 + 3)], x0 = s * (i * 2.1 - .53), x1 = s * (i * 2.1 + .53); g.fillStyle = ['#6b4a46', '#523a3f', '#3f2e3a'][i - 1]; g.beginPath(); for (const [x, z] of [[x0, -1.5], [x0, 20], [x1, 20], [x1, -1.5]]) g.lineTo(...a(x, z)); g.fill(); g.strokeStyle = ['#ff4fa3', '#4fd8ff', '#8a5cff'][i - 1] + '99'; g.lineWidth = H * .004; g.beginPath(); g.moveTo(...a(s * (i * 2.1 - 1.05), -1.5)); g.lineTo(...a(s * (i * 2.1 - 1.05), 20)); g.stroke(); }
});

export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, round, rounds, opt, done}) => {
    const me = slots[0], sw = new Swing(NEED[opt.power] || 2.4), steer = opt.aim === 'none' ? .034 : opt.aim === 'bumpers' ? .026 : .017;
    let pins = rack(), ball = null, throwNo = 1, first = 0, wait = 0, x = 0, say = '', sayT = 0, small = '', cam = 0, end = 0, idle = 0, speed = 0, bits = [], shake = 0, glow = 0, tapped = false, left = 0;
    const standing = () => pins.filter(p => !p.down).length, call = (s, t = 2.2, sub = '') => { say = s; sayT = t; small = sub; };
    const party = (n, W, H) => { for (let i = 0; i < n && !api.calm; i++) bits.push({x: W * Math.random(), y: -H * .1 * Math.random(), vx: 0, vy: H * (.25 + Math.random() * .4), a: Math.random() * 6, c: ['#ff4fa3', '#4fd8ff', '#ffd34d', '#7dffb0'][i % 4], t: 2.5}); };
    const key = e => { if (e.code === 'Space' && !e.repeat) { tapped = idle > 14; e.preventDefault(); } }; addEventListener('keydown', key);
    return {stop() { removeEventListener('keydown', key); }, hz: () => ball ? 0 : end ? 0 : 30, frame(g, W, H, T, dt, fresh) {
      const u = H / 100, ease = 1 - Math.exp(-dt * 7); sayT -= dt; glow = Math.max(0, glow - dt); shake *= Math.exp(-7 * dt);
      if (!ball && !end) {
        if (!me.lost(T)) { x = mix(x, clamp((me.p.hip.x - me.base.hip.x) / me.base.size * .22, -.38, .38), ease * .8); idle += dt; }
        const s = tapped && wait <= 0 ? {v: 8, ang: (Math.random() - .5) * .6, spin: 0, hand: 'r'} : fresh && wait <= 0 ? sw.see(me) : null; tapped = false; wait -= dt; sw.easy = idle > 14;
        if (s?.v) { ball = roll(x, s.v, s.ang * steer + (Math.random() + Math.random() - 1) * .007, s.spin * (opt.aim === 'none' ? .12 : .06), opt.aim === 'bumpers'); speed = Math.round(s.v * 3.6); idle = 0; call(s.v > 9 ? 'Rocket!' : s.v > 7 ? 'Great swing!' : 'Nice and easy', 1.1, `${speed} km/h, ${s.hand === 'l' ? 'left' : 'right'} hand`); api.hiss(1.4, .25, 260); }
        else if (s?.hint) call(s.hint, 1.4, 'I saw your arm, but it was a bit slow');
      } else if (ball) {
        left += dt; const steps = Math.floor(left / .002); left -= steps * .002; const hit = step(ball, pins, steps * .002);       // same roll, same pins, whatever the frame rate
        if (hit > 1) { shake = Math.min(1, shake + hit * .1); api.hiss(.18, Math.min(.6, hit * .08), 2400); api.tone(620 + Math.random() * 300, 240, .1, 'square', .07); }
        if (ball.bumped > 0 && (ball.bumped -= dt) <= 0) api.tone(200, 150, .1);
        if (ball.done && (ball.t = (ball.t || 0) + dt) > 1.4) {
          const up = standing(), got = 10 - up - first; ball = null; sw.reset(); wait = .4;
          if (up === 0) { const strike = throwNo === 1; call(strike ? 'STRIKE!' : 'SPARE!', 2.4, strike ? '+10 bonus' : '+5 bonus'); glow = 1; party(strike ? 90 : 50, W, H); [523, 659, 784, 1047].forEach((f, i) => api.tone(f, f, .25, 'triangle', .2, i * .1)); end = strike ? 2.6 : 2.2; first = strike ? 20 : 15; }
          else if (throwNo === 2) { first = 10 - up; call(`${first} pin${first === 1 ? '' : 's'}`); end = 2; }
          else { first = got; throwNo = 2; pins = pins.filter(p => !p.down); call(got ? `${got} down` : 'Gutter!', 1.5, 'One more ball'); }
        }
      } else if (end > 0 && (end -= dt) <= 0) { end = -1; done({[me.id]: first}); }
      // ---- the alley ----
      cam = mix(cam, ball ? Math.min(6.2, ball.z * .45) : 0, 1 - Math.exp(-dt * 3.8)); const hor = H * .24, f = W * 1.35, jig = api.calm ? 0 : shake * u;
      g.save(); g.drawImage(hall(W, H, hor), 0, 0, W, H); g.translate((Math.random() - .5) * jig, (Math.random() - .5) * jig);
      const at = (px, z, y = 0) => { const d = Math.max(.6, z * .45 + 3 - cam); return [W / 2 + px * f / d, hor + (1.45 - y) * f * .62 / d, f / d]; };
      const z0 = Math.max(-1.5, (cam - 2.3) / .45), quad = (x0, x1, a, b, c) => { g.fillStyle = c; g.beginPath(); for (const [p, q] of [[x0, a], [x0, b], [x1, b], [x1, a]]) g.lineTo(...at(p, q)); g.fill(); };
      const [, yFar] = at(0, 20.2), [, yNear] = at(0, z0), wood = g.createLinearGradient(0, yFar, 0, yNear); wood.addColorStop(0, '#fff0c9'); wood.addColorStop(.25, '#e8b26c'); wood.addColorStop(1, '#a8672f'); const boards = g.createLinearGradient(0, yFar, 0, yNear); boards.addColorStop(0, '#f6dca6'); boards.addColorStop(.25, '#dba05a'); boards.addColorStop(1, '#965826');
      quad(-HALF - .3, HALF + .3, z0, 20.2, '#07040d'); for (const s of [-1, 1]) { quad(s * (HALF + .02), s * (HALF + .22), z0, 20.2, '#1f1630'); quad(s * (HALF + .24), s * (HALF + .3), z0, 20.2, opt.aim === 'bumpers' ? '#4fd8ff' : '#ff4fa3'); if (opt.aim === 'bumpers') { g.fillStyle = 'rgba(79,216,255,.35)'; g.beginPath(); for (const [z, y] of [[z0, 0], [20.2, 0], [20.2, .18], [z0, .18]]) g.lineTo(...at(s * (HALF + .02), z, y)); g.fill(); } }
      quad(-HALF, HALF, z0, 20.2, wood); for (let i = -4; i < 5; i += 2) quad(i * .106, i * .106 + .106, z0, 20.2, boards);
      for (let i = -2; i <= 2; i++) if (4.6 - Math.abs(i) * .5 > z0) { const z = 4.2 - Math.abs(i) * .5; g.fillStyle = '#7d3420'; g.beginPath(); g.lineTo(...at(i * .19 - .03, z)); g.lineTo(...at(i * .19, z + .9)); g.lineTo(...at(i * .19 + .03, z)); g.fill(); }
      { const [a, b] = at(-HALF - .42, 20.2), [c] = at(HALF + .42, 20.2), [, t] = at(0, 20.2, .95), bh = u * 9; g.fillStyle = '#0a0512'; g.fillRect(a, t, c - a, b - t); const s = g.createLinearGradient(0, t - bh, 0, t); s.addColorStop(0, glow ? '#ffe58a' : '#ff6f91'); s.addColorStop(1, glow ? '#ff9f1c' : '#b3205a'); g.fillStyle = s; g.beginPath(); g.roundRect(a, t - bh, c - a, bh, u); g.fill(); text(g, '🎳', (a + c) / 2, t - bh / 2, bh * .6, '#fff', 'center', null); }
      const pic = pinPic(), drawPin = (p, mirror) => { const [px, py, k] = at(p.x, p.z), hh = .38 * k * .84, w = hh * .4; g.save(); g.globalAlpha *= 1 - Math.max(0, p.gone - .6) / .4; g.translate(px, py); if (mirror) g.scale(1, -1); g.rotate((mirror ? -1 : 1) * p.a * 1.45 * Math.sign(p.vx || p.x || 1)); g.drawImage(pic, -w / 2, -hh * .96, w, hh); g.restore(); };
      const b = ball || (end ? null : {x, z: .4, spin: 0}), up = pins.filter(p => p.gone < 1); g.globalAlpha = .16; for (const p of up) drawPin(p, true); g.globalAlpha = 1;
      if (!ball && !end && b) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = u * .5; g.setLineDash([u * 1.6, u * 1.6]); g.lineDashOffset = -T * u * 6; g.beginPath(); g.moveTo(...at(b.x, .8)); g.lineTo(...at(b.x, 6)); g.stroke(); g.setLineDash([]); }
      const things = up.map(p => ({z: p.z, draw() { const [px, py, k] = at(p.x, p.z); g.fillStyle = 'rgba(40,16,8,.35)'; g.beginPath(); g.ellipse(px + k * .03, py, k * .075, k * .022, 0, 0, 7); g.fill(); drawPin(p); }}));
      if (b && !b.done) things.push({z: b.z, draw() {
        const [px, py, k] = at(b.x, b.z), r = BR * k, cy = py - r * .92; g.fillStyle = 'rgba(30,10,5,.4)'; g.beginPath(); g.ellipse(px + r * .12, py, r * 1.05, r * .28, 0, 0, 7); g.fill();
        const s = g.createRadialGradient(px - r * .4, cy - r * .45, r * .05, px, cy, r); s.addColorStop(0, '#fff'); s.addColorStop(.18, shade(me.color, .35)); s.addColorStop(.6, me.color); s.addColorStop(1, shade(me.color, -.65)); g.fillStyle = s; g.beginPath(); g.arc(px, cy, r, 0, 7); g.fill();
        const a = b.z * 5; g.fillStyle = 'rgba(8,12,20,.8)'; for (const i of [-1, 0, 1]) { const q = a + i * .35; if (Math.cos(q) > 0 || !ball) { g.beginPath(); g.arc(px + i * r * .22, cy - (ball ? Math.sin(q) : .42 + Math.abs(i) * -.18) * r * .8, r * .1, 0, 7); g.fill(); } } }});
      things.sort((a, c) => c.z - a.z).forEach(t => t.draw()); g.restore();
      if (glow > 0) { g.fillStyle = `rgba(255,226,138,${glow * .35})`; g.fillRect(0, 0, W, H); }
      bits = bits.filter(q => (q.t -= dt) > 0); for (const q of bits) { q.y += q.vy * dt; q.a += dt * 6; g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.fillStyle = q.c; g.globalAlpha = Math.min(1, q.t); g.fillRect(-u, -u * .5 * Math.cos(q.a * 1.3), u * 2, u * Math.cos(q.a * 1.3)); g.restore(); }
      text(g, `Frame ${round} of ${rounds}  ·  Ball ${throwNo}`, W / 2, u * 6, u * 4.4, '#fff'); fitText(g, me.name, W * .97, u * 6, u * 5, W * .2, '#ffd34d', 'right');
      if (sayT > 0) { const z = 1 + Math.max(0, .15 - (2.4 - sayT)) * 2; text(g, say, W / 2, H * .42, u * 11 * z, '#ffd34d'); if (small) text(g, small, W / 2, H * .42 + u * 9.5, u * 4.6); }
      else if (!ball && !end && idle > 14) { text(g, 'Just swing any way you like', W / 2, H * .42, u * 7, '#ffd34d'); text(g, 'Still nothing? Press the space bar to roll', W / 2, H * .42 + u * 8.5, u * 4.2); }
      else if (!ball && !end) { const late = idle > 7; text(g, late ? 'Hang your arm down, then swing it up fast' : 'Swing!', W / 2, H * .42, u * (late ? 6 : 10), '#ffd34d'); text(g, 'Step left or right to line up', W / 2, H * .42 + u * 8.5, u * 4.2); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
