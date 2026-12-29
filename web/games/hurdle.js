import {motionScreen, motionPhone, text, fitText, figure, clamp, scene, posed, shade} from '/motion.js';
const PACE = {slow: 1.3, normal: 1, fast: .8}, NEED = {small: .7, normal: 1, big: 1.6}, WIN = .32;
const INFO = {id: 'hurdle', icon: '🏃', title: 'Hop & Duck', brief: 'Jump the hurdles, duck the signs!', feet: true, demo(g, x, y, k, t, color) {
  const c = t % 3.2, jump = c < 1.6, d = (jump ? c : c - 1.6) - .8, ground = y + k * 1.75, up = jump && Math.abs(d) < .3 ? 1 - (d / .3) ** 2 : 0, low = !jump && Math.abs(d) < .5 ? Math.min(1, (.5 - Math.abs(d)) * 5) : 0, ox = x - d * k * 3.4;
  g.fillStyle = '#58b368'; g.fillRect(x - k * 4, ground, k * 8, k); const p = posed(up ? [200, 170, -20, 10] : [255, 280, 285, 260]); if (low) for (const j of ['n', 'ls', 'rs', 'le', 're', 'lw', 'rw']) p[j].y += low * .55, p.sh.y = p.ls.y; if (low) for (const j of ['lk', 'rk']) p[j].x *= 1 + low * .6;
  if (jump) { hurdle(g, ox, ground, k * .8, k * .16); text(g, 'Jump', x, y + k * 2.1, k * .55, '#10222b', 'center', null); } else { sign(g, ox, ground - k * 6, ground - k * 2.75, k * .8, k * .3); text(g, 'Duck', x, y + k * 2.1, k * .55, '#10222b', 'center', null); }
  figure(g, p, x, y - up * k * .95 + low * k * .35, k * .95, color, {ox: 0, oy: 0, size: 1}); }};
function hurdle(g, x, ground, unit, w) {
  g.fillStyle = 'rgba(16,34,43,.22)'; g.beginPath(); g.ellipse(x + w, ground + w * .3, w * 2.6, w * .5, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { const q = g.createLinearGradient(x + s * w * 1.4, 0, x + s * w * 1.4 + w * .7, 0); q.addColorStop(0, '#fff'); q.addColorStop(1, '#9fb2bb'); g.fillStyle = q; g.fillRect(x + s * w * 1.4 - w * .3, ground - unit * .8, w * .6, unit * .8); }
  const top = ground - unit * .9, b = g.createLinearGradient(0, top, 0, top + unit * .32); b.addColorStop(0, '#ff6b7f'); b.addColorStop(1, '#c01f3c'); g.fillStyle = b; g.beginPath(); g.roundRect(x - w * 2.1, top, w * 4.2, unit * .32, w * .3); g.fill(); g.fillStyle = '#fff'; for (const s of [-1.2, .2]) { g.beginPath(); g.moveTo(x + s * w, top); g.lineTo(x + s * w + w * .8, top); g.lineTo(x + s * w + w * .4, top + unit * .32); g.lineTo(x + s * w - w * .4, top + unit * .32); g.fill(); }
}
function sign(g, x, top, bottom, unit, w) {
  g.fillStyle = '#5b4334'; for (const s of [-1.6, 1.4]) g.fillRect(x + s * w, top, w * .24, bottom - top); const hh = Math.min((bottom - top) * .6, unit * 1.5), b = g.createLinearGradient(0, bottom - hh, 0, bottom); b.addColorStop(0, '#ffd34d'); b.addColorStop(1, '#ff9d1e'); g.fillStyle = '#7a4b00'; g.beginPath(); g.roundRect(x - w * 2.6, bottom - hh + w * .2, w * 5.2, hh, w * .5); g.fill(); g.fillStyle = b; g.beginPath(); g.roundRect(x - w * 2.6, bottom - hh, w * 5.2, hh, w * .5); g.fill();
  text(g, 'DUCK', x, bottom - hh / 2, Math.min(hh * .5, w * 1.6), '#10222b', 'center', null);
}
export function course(rand, pace = 1) {          // [{t, low}] that starts gently and speeds up
  const a = []; let t = 3.5, same = 0;
  for (let i = 0; i < 45; i++) { let low = i < 2 ? true : i < 4 ? false : rand() < .55; if (a.length && a[a.length - 1].low === low) { if (++same > 2) { low = !low; same = 0; } } else same = 0; a.push({t, low}); t += Math.max(1.15, 2.4 - i * .04) * (.92 + rand() * .2) * pace; }
  return a;
}
const LANES = [['#7fd0ee', '#d8f3fb', '#8fcf9a', '#57b06a'], ['#8f9df0', '#e6dcff', '#b59be0', '#7f68bd'], ['#ffb27a', '#ffe9c7', '#f0a27e', '#c9734f']];
const land = (k, W, h, ground) => scene('land' + k, `${ground}`, W * 1.5, h, g => {      // hills, twice as wide as they repeat
  const [, , far, near] = LANES[k % 3], w = W * .75; for (let r = 0; r < 2; r++) { for (const [c, y, a, n] of [[far, .5, .13, 2], [near, .68, .1, 3]]) { g.globalAlpha = c === far ? .55 : .75; g.fillStyle = c; g.beginPath(); g.moveTo(r * w, h); for (let x = 0; x <= 40; x++) g.lineTo(r * w + x / 40 * w, ground * (y + a * Math.sin(x / 40 * 6.283 * n + k))); g.lineTo(r * w + w, h); g.fill(); } g.globalAlpha = .8; g.fillStyle = '#fff'; for (const [cx, cy, s] of [[.2, .2, 1], [.62, .12, .7], [.85, .3, .5]]) for (const [dx, dy, q] of [[0, 0, 1], [-.9, .25, .7], [.9, .2, .75]]) { g.beginPath(); g.arc(r * w + (cx * w + dx * s * h * .09), ground * cy + dy * s * h * .09, s * q * h * .07, 0, 7); g.fill(); } g.globalAlpha = 1; }
});
export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, rand, opt, delay, done}) => {
    const pace = PACE[opt.speed] || 1, full = opt.lives || 3, obs = course(rand, pace), run = slots.map(s => { s.need = NEED[opt.moves] || 1; return {s, lives: full, score: 0, i: 0, ok: false, down: 0, near: false, seen: false, flash: 0, good: 0, why: '', dust: [], air: false, best: 0, streak: 0}; }); let t = 0, end = 0, far = 0;
    return {hz: () => end ? 0 : t < 1.5 ? 15 : 30, frame(g, W, H, T, dt, fresh) {
      const u = H / 100, n = run.length, top = u * 22, h = (H - top - u * 2) / n, px = W * .24, late = delay(); t += dt; g.fillStyle = '#0d2a38'; g.fillRect(0, 0, W, H);
      const speed = W * (.3 + Math.min(.12, t * .002)) / Math.sqrt(pace); far += speed * dt;
      run.forEach((r, k) => {
        const y0 = top + k * h, hh = h - u, ground = hh * .86, unit = h * .205, s = r.s, seen = !s.lost(T); r.flash -= dt; r.good -= dt;
        // When the body did this, on the game's clock: the camera's pictures arrive late.
        const then = t - (T - s.seen) - Math.max(0, late - .05), o = obs[r.i], doing = s.air ? 'air' : s.ducking ? 'duck' : '';
        if (o && r.lives > 0) {
          if (fresh && s.seen > (r.at || 0)) { r.at = s.seen; if (Math.abs(then - o.t) < WIN) { r.seen = true; if (doing === 'air') { if (o.low) r.ok = true; else { r.ok = false; r.near = true; } } else if (doing) { if (o.low) r.near = true; else if (s.seen - r.down > .14) r.ok = true; } } if (!s.ducking) r.down = s.seen; }        // the crouch before a jump is not a duck
          if (then - o.t > WIN || t - late - o.t > WIN + .35) {
            if (r.ok) { r.score++; r.streak++; r.good = .7; api.tone(660, 990, .1, 'triangle', .12); }
            else if (!r.seen) { r.good = .7; r.why = 'Free pass'; }              // the camera missed them: not their fault
            else { r.lives--; r.streak = 0; r.flash = .6; r.why = r.near ? (o.low ? 'Jump, don’t duck!' : 'Duck, don’t jump!') : o.low ? 'Jump!' : 'Duck!'; api.tone(200, 70, .3, 'square', .16); if (r.lives <= 0) s.out = true; }
            r.hit = r.ok; r.ok = r.near = r.seen = false; r.i++; }
        }
        g.save(); g.beginPath(); g.roundRect(u, y0, W - u * 2, hh, u * 2); g.clip(); g.translate(0, y0);
        g.drawImage(scene('sky' + k, '', 8, h, q => { const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, LANES[k % 3][0]); s.addColorStop(.85, LANES[k % 3][1]); q.fillStyle = s; q.fillRect(0, 0, 8, h); }), 0, 0, W, h); g.drawImage(land(k, W, h, ground), -(far * .18 % (W * .75)), 0, W * 1.5, h); g.drawImage(land(k, W, h, ground), W * 1.5 - (far * .18 % (W * .75)), 0, W * 1.5, h);
        g.fillStyle = '#c8553d'; g.fillRect(0, ground - unit * .16, W, h); g.fillStyle = '#a84330'; g.fillRect(0, ground + hh * .06, W, h); g.fillStyle = '#ffffffb0'; const gap = W * .11; for (let x = -(far % gap); x < W; x += gap) { g.beginPath(); g.moveTo(x, ground + hh * .035); g.lineTo(x + gap * .5, ground + hh * .035); g.lineTo(x + gap * .47, ground + hh * .055); g.lineTo(x - gap * .03, ground + hh * .055); g.fill(); }
        obs.forEach((q, i) => { const x = px + (q.t + late * .5 - t) * speed; if (x < -u * 20 || x > W + u * 20) return; if (q.low) hurdle(g, x, ground, unit, u * 2); else sign(g, x, 0, ground - unit * 2.75, unit, u * 2.2); });
        if (s.p) {
          const p = s.at(T), rise = seen ? Math.max(0, s.rise()) : 0, lift = (s.air || rise > .1 ? rise : 0) * unit * 1.5, legs = {...p}, z = s.base.size; if (legs.la.v < .3 || legs.ra.v < .3) { legs.la = {v: 1, x: legs.lh.x, y: legs.lh.y + z * 1.6}; legs.ra = {v: 1, x: legs.rh.x, y: legs.rh.y + z * 1.6}; } if (legs.lk.v < .3 || legs.rk.v < .3) for (const c of 'lr') legs[c + 'k'] = {v: 1, x: (legs[c + 'h'].x + legs[c + 'a'].x) / 2, y: (legs[c + 'h'].y + legs[c + 'a'].y) / 2};
          if (r.air && !s.air) for (let i = 0; i < 7; i++) r.dust.push({x: px + (Math.random() - .5) * unit, y: ground, v: (Math.random() - .5) * unit * 3, t: .5}); r.air = s.air;
          r.dust = r.dust.filter(d => (d.t -= dt) > 0); g.fillStyle = '#ffe9d6'; for (const d of r.dust) { d.x += (d.v - speed * .4) * dt; g.globalAlpha = d.t; g.beginPath(); g.arc(d.x, d.y - (.5 - d.t) * unit * .5, unit * .14 * (1.4 - d.t), 0, 7); g.fill(); } g.globalAlpha = 1;
          g.fillStyle = `rgba(16,34,43,${.3 - Math.min(.18, lift / unit * .15)})`; g.beginPath(); g.ellipse(px, ground, unit * (.7 - Math.min(.3, lift / unit * .2)), unit * .12, 0, 0, 7); g.fill();
          const feet = (Math.max(legs.la.y, legs.ra.y) - legs.hip.y) / z * unit; figure(g, legs, px, ground - clamp(feet, unit * .3, unit * 1.9) - lift, unit, s.color, {size: z, outline: s.air || s.ducking ? '#7dffb0' : '#fff', alpha: r.lives > 0 ? (seen ? 1 : .5) : .35}); }
        if (r.lives <= 0) { g.fillStyle = 'rgba(60,72,80,.6)'; g.fillRect(0, 0, W, h); } else if (r.flash > 0) { g.fillStyle = `rgba(255,60,60,${r.flash * .7})`; g.fillRect(0, 0, W, h); }
        const m = Math.min(u * 6, h * .2); fitText(g, s.name, W * .03, h * (k || top > u * 20 ? .18 : .2), m, W * .15, '#fff', 'left'); text(g, r.lives > 0 ? '❤️'.repeat(r.lives) : s.left ? 'Left' : 'Out', W * .03, h * .44, Math.min(u * 4.4, h * .15), '#fff', 'left', r.lives > 0 ? null : '#10222b'); text(g, r.score, W * .965, h * .28, Math.min(u * 12, h * .38), '#ffd34d', 'right');
        if (r.flash > 0) text(g, r.why, px + unit * 2.6, h * .4, h * .2, '#fff', 'left'); else if (r.good > 0) text(g, r.hit ? (r.streak > 4 ? `${r.streak} in a row!` : r.score % 2 ? 'Yes!' : 'Clean!') : r.why, px + unit * 1.6, h * (.42 - (.7 - r.good) * .2), h * .16, '#7dffb0', 'left');
        else if (doing && t < 12) text(g, doing === 'air' ? 'Jump!' : 'Duck!', px + unit * 1.6, h * .42, h * .12, '#fff', 'left'); g.restore();
      });
      if (t < 3) { text(g, Math.ceil(3 - t), W / 2, u * 8, u * 9, '#ffd34d'); text(g, 'Hurdles: jump.  Signs: duck.', W / 2, u * 17, u * 5); }
      if (!end && run.every(r => r.lives <= 0 || r.s.out || r.i >= obs.length)) end = 1.4;
      if (end > 0 && (end -= dt) <= 0) { end = -1; done(Object.fromEntries(run.map(r => [r.s.id, r.score]))); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
