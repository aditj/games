import {motionScreen, motionPhone, text, figure, clamp} from '/motion.js';
const INFO = {icon: '🏃', title: 'Hop & Duck', brief: 'Jump the hurdles, duck the signs!', feet: true};
export function course(rand) {                    // [{t, low}] that starts gently and speeds up
  const a = []; let t = 3.5, same = 0;
  for (let i = 0; i < 45; i++) { let low = i < 2 ? true : i < 4 ? false : rand() < .55; if (a.length && a[a.length - 1].low === low) { if (++same > 2) { low = !low; same = 0; } } else same = 0; a.push({t, low}); t += Math.max(1.15, 2.4 - i * .04) * (.92 + rand() * .2); }
  return a;
}
export function screen(root, api) {
  return motionScreen(root, api, INFO, ({slots, rand, done}) => {
    const obs = course(rand), run = slots.map(s => ({s, lives: 3, score: 0, i: 0, ok: false, flash: 0, good: 0, why: ''})); let t = 0, end = 0;
    return {frame(g, W, H, T, dt) {
      const u = H / 100, n = run.length, top = u * 22, h = (H - top - u * 2) / n, px = W * .24; t += dt; g.fillStyle = '#8fd6e8'; g.fillRect(0, 0, W, H);
      const lag = .1, speed = W * (.3 + Math.min(.12, t * .002));
      run.forEach((r, k) => {
        const y0 = top + k * h, ground = y0 + h * .86, unit = h * .205, s = r.s, seen = !s.lost(T), rise = seen ? s.rise() : 0, drop = seen ? s.drop() : 0; r.flash -= dt; r.good -= dt;
        g.save(); g.beginPath(); g.rect(0, y0, W, h - u); g.clip(); g.fillStyle = r.lives <= 0 ? '#7f9aa3' : r.flash > 0 ? '#ff9b8a' : ['#b8ecf5', '#cdf2dc', '#fbe7b9'][k % 3]; g.fillRect(0, y0, W, h);
        g.fillStyle = '#58b368'; g.fillRect(0, ground, W, h); g.fillStyle = '#4a9e59'; for (let i = 0; i < 14; i++) g.fillRect(((i * W / 12 - t * speed) % (W * 1.17) + W * 1.17) % (W * 1.17) - W * .08, ground, W * .04, u * 1.4);
        const o = obs[r.i];
        if (o && r.lives > 0) {                    // the camera runs a little behind real life, so be generous
          const d = t - lag - o.t; if (Math.abs(d) < (o.low ? .27 : .24) && (o.low ? rise > .15 : seen ? drop > .28 && rise < .05 : true)) r.ok = true;
          if (d > .27) { if (r.ok) { r.score++; r.good = .5; api.tone(660, 990, .1, 'triangle', .12); } else { r.lives--; r.flash = .5; r.why = o.low ? 'Jump!' : 'Duck!'; api.tone(200, 70, .3, 'square', .16); if (r.lives <= 0) s.out = true; } r.ok = false; r.i++; }
        }
        obs.forEach((q, i) => { const x = px + (q.t + lag - t) * speed; if (x < -u * 20 || x > W + u * 20) return; const w = u * 2; if (q.low) { g.fillStyle = '#fff'; g.fillRect(x - w * 1.6, ground - unit * .8, w * .6, unit * .8); g.fillRect(x + w, ground - unit * .8, w * .6, unit * .75); g.fillStyle = '#e2334d'; g.fillRect(x - w * 1.9, ground - unit * .85, w * 3.8, unit * .3); } else { g.fillStyle = '#6b4a2f'; g.fillRect(x - w * .3, y0, w * .6, h * .2); g.fillStyle = '#ffb000'; g.fillRect(x - w * 2.6, y0 + h * .02, w * 5.2, ground - unit * 2.75 - y0); text(g, 'DUCK', x, ground - unit * 3.05, Math.min(u * 2.6, unit * .5), '#10222b', 'center', null); } });
        if (s.p) { const lift = Math.max(0, rise) * unit * 1.5; g.fillStyle = 'rgba(16,34,43,.18)'; g.beginPath(); g.ellipse(px, ground, unit * .7, unit * .12, 0, 0, 7); g.fill(); const legs = {...s.p}; if (legs.la.v < .3 || legs.ra.v < .3) { legs.la = {...legs.la, v: 1, x: legs.lh.x, y: legs.lh.y + s.base.size * 1.6}; legs.ra = {...legs.ra, v: 1, x: legs.rh.x, y: legs.rh.y + s.base.size * 1.6}; } const feet = (Math.max(legs.la.y, legs.ra.y) - legs.hip.y) / s.base.size * unit; figure(g, legs, px, ground - clamp(feet, unit * .3, unit * 1.9) - lift, unit, s.color, {size: s.base.size, outline: '#fff', alpha: r.lives > 0 ? 1 : .35}); }
        text(g, s.name, W * .025, y0 + h * .2, Math.min(u * 5, h * .2), '#fff', 'left'); text(g, '❤️'.repeat(r.lives) || 'OUT', W * .025, y0 + h * .48, Math.min(u * 4, h * .15), '#fff', 'left'); text(g, r.score, W * .97, y0 + h * .3, Math.min(u * 9, h * .34), '#ffd34d', 'right');
        if (r.flash > 0) text(g, r.why, px + unit * 2.6, y0 + h * .4, h * .22, '#fff', 'left'); g.restore();
      });
      if (t < 3) text(g, 'Hurdles: jump.  Signs: duck.', W / 2, u * 12, u * 5);
      if (!end && (run.every(r => r.lives <= 0) || run.every(r => r.lives <= 0 || r.i >= obs.length))) end = 1.4;
      if (end > 0 && (end -= dt) <= 0) { end = -1; done(Object.fromEntries(run.map(r => [r.s.id, r.score]))); }
    }};
  });
}
export const phone = (root, api) => motionPhone(root, api, INFO);
