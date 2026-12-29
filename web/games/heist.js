import {h, css, strip, canvas, loop} from '/lib.js';
css('heist', `
.heist { background:#0d0f1c; color:#f5edd6 } .heist canvas { position:absolute; inset:0; width:100%; height:100% }
.heist .top { position:absolute; left:3vw; right:3vw; top:2.6vh; display:flex; justify-content:space-between; align-items:baseline; font-size:1.7vw; gap:2vw } .heist .top b { font-size:3vw; font-weight:900 }
.heist .top span:last-child { font-size:3.4vw; font-weight:900; font-variant-numeric:tabular-nums }
.heist .big { position:absolute; left:10vw; right:10vw; top:34vh; text-align:center; font-size:5.4vw; line-height:1.05; font-weight:900; text-shadow:0 0 1.5vw #0d0f1c,0 0 1.5vw #0d0f1c } .heist .big small { display:block; font-size:1.9vw; margin-top:1.6vh; line-height:1.3 }
.hp { height:100%; background:#0d0f1c; color:#f5edd6; display:grid; grid-template:auto minmax(0,1.15fr) minmax(0,1fr) / 1fr 1fr }
.hp .say { grid-column:1/3; padding:9px 14px; font-size:17px; min-height:42px; background:#1c2140; text-align:center } .hp .say.hot { background:#ffd34d; color:#0d0f1c } .hp .say.loud { background:#b03a2e }
.hp canvas { grid-column:1/3; width:100%; height:100%; display:block } .hp .watch { grid-column:1/3; display:grid; place-content:center; text-align:center; font-size:29px; padding:20px; line-height:1.15; text-wrap:balance }
.hp .pad { position:relative; background:#171b33; touch-action:none; overflow:hidden } .hp .act { border-radius:0; background:#ffd34d; color:#0d0f1c; font-size:22px; height:100%; touch-action:none } .hp .act:disabled { background:#2a3058; color:#aab0d6 }
@media (orientation:landscape) { .hp { grid-template:auto 1fr / 1fr 1.3fr .7fr } .hp .say { grid-column:1/4 } .hp canvas,.hp .watch { grid-column:2; grid-row:2 } .hp .pad { grid-column:1; grid-row:2 } .hp .act { grid-column:3; grid-row:2 } }
`);
const wall = (map, x, y) => map[Math.floor(y)]?.[Math.floor(x)] !== '.';
function gem(g, x, y, r) { g.fillStyle = '#5ce0d8'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .8, y); g.lineTo(x, y + r); g.lineTo(x - r * .8, y); g.fill(); g.fillStyle = '#d8fffb'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * .3, y); g.lineTo(x - r * .8, y); g.fill(); }
function face(g, x, y, r, c, mask) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (mask) { g.fillStyle = '#0d0f1c'; g.fillRect(x - r * .95, y - r * .45, r * 1.9, r * .6); } g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * .38, y - r * .15, r * .2, 0, 7); g.fill(); } }
export function screen(root, api) {
  root.className = 'heist'; const {g, fit} = canvas(root), left = h('span'), clock = h('span'), big = h('div', 'big'), bar = h('div'); root.append(h('div', 'top', left, clock), big, bar);
  let S = null, pings = [], pops = [], gx = 13, gy = 6.5, gf = 0, step = 0;
  const stop = loop((T, dt) => {
    const [W, H] = fit(); g.fillStyle = '#0d0f1c'; g.fillRect(0, 0, W, H); if (!S) return;
    const u = Math.min(W * .94 / 26, H * .715 / 14), k = Math.min(1, dt * 18); gx += (S.g[0] - gx) * k; gy += (S.g[1] - gy) * k; gf += Math.atan2(Math.sin(S.g[2] - gf), Math.cos(S.g[2] - gf)) * k;
    g.translate((W - u * 26) / 2, H * .115); g.scale(u, u);
    g.fillStyle = S.lights ? '#e9d9a8' : '#1a1f3a'; g.fillRect(0, 0, 26, 14);
    g.save(); g.beginPath(); g.rect(0, 0, 26, 14); g.clip();
    if (!S.lights) {                                             // torch beam, stopped by walls
      const [len, half] = S.beam, glow = g.createRadialGradient(gx, gy, .3, gx, gy, len); glow.addColorStop(0, '#fff0b0'); glow.addColorStop(1, '#ffd34d55'); g.fillStyle = glow; g.beginPath(); g.moveTo(gx, gy);
      for (let i = 0; i <= 60; i++) { const a = gf - half + half * 2 * i / 60, c = Math.cos(a), s = Math.sin(a); let d = 0; while (d < len && !wall(S.map, gx + c * d, gy + s * d)) d += .08; g.lineTo(gx + c * d, gy + s * d); } g.fill();
    }
    for (const [x, y] of S.exits) { g.fillStyle = '#2f9e63'; g.beginPath(); g.roundRect(x - .5, y - .9, 1, 1.8, .15); g.fill(); g.fillStyle = '#fff'; g.font = '900 .36px ui-rounded,system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', x, y); }
    g.fillStyle = S.lights ? '#7b6a4c' : '#3a4172'; S.map.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') g.fillRect(x, y, 1.02, 1.02); }));
    for (const l of S.loot) { if (l.s === 'here') gem(g, l.x, l.y + Math.sin(T * 3 + l.x) * .05, .38); else { g.strokeStyle = '#5ce0d8'; g.globalAlpha = .35; g.lineWidth = .06; g.strokeRect(l.x - .3, l.y - .3, .6, .6); g.globalAlpha = 1; } }
    for (const p of S.seen) { face(g, p.x, p.y, .38, p.c, true); if (p.carry) gem(g, p.x + .4, p.y - .4, .25); }
    pings = pings.filter(p => (p.t += dt) < 1); for (const p of pings) { g.strokeStyle = '#ff7a6b'; g.globalAlpha = 1 - p.t; g.lineWidth = .09; for (const r of [.3, .75]) { g.beginPath(); g.arc(p.x, p.y, r + p.t * .8, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    const guard = S.ps.find(p => p.id === S.guard); face(g, gx, gy, .46, guard?.c || '#fff'); g.fillStyle = '#26315f'; g.beginPath(); g.ellipse(gx, gy - .38, .5, .2, 0, 0, 7); g.fill(); g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(gx, gy - .42, .1, 0, 7); g.fill();
    g.restore();
    pops = pops.filter(p => (p.t += dt) < 1.6); for (const p of pops) { g.font = '900 .9px ui-rounded,system-ui'; g.textAlign = 'center'; g.lineWidth = .2; g.strokeStyle = '#0d0f1c'; g.fillStyle = '#ffd34d'; g.strokeText(p.text, p.x, p.y - p.t); g.fillText(p.text, p.x, p.y - p.t); }
  });
  let key = '';
  return {
    update(s) {
      S = s; const gn = s.ps.find(p => p.id === s.guard)?.n, k = [s.phase, s.round].join();
      left.replaceChildren(h('b', '', `${gn} is on guard`), `  Night ${s.round} of ${s.rounds} · ${s.stolen}/${s.loot.length} jewels gone · ${s.caught} caught`); clock.textContent = s.phase === 'play' ? Math.ceil(s.timer) : '';
      if (k !== key) { key = k; if (s.phase === 'brief') { gx = s.g[0]; gy = s.g[1]; } big.replaceChildren(...(s.phase === 'brief' ? [`${gn}, guard the jewels!`, h('small', '', 'Everyone else: look at your phone. Run and the guard sees your footsteps. Sneak and nobody knows.')] : s.phase === 'tally' ? [`${s.stolen} stolen, ${s.caught} caught`] : [])); }
      strip(bar, s.ps, p => p.id === s.guard ? 'guard' : '', p => p.id === s.guard);
    },
    event(e) {
      if (e.k === 'ping') { pings.push({x: e.x, y: e.y, t: 0}); api.tone(150, 90, .06, 'sine', .15); }
      if (e.k === 'caught') { pops.push({x: e.x, y: e.y, t: 0, text: 'Nabbed!'}); api.tone(700, 200, .4, 'square', .12); }
      if (e.k === 'stolen') { const p = S?.ps.find(p => p.id === e.id); pops.push({x: 13, y: 7.5, t: 0, text: `${p?.n} got away with one!`}); [600, 800, 1100].forEach((f, i) => api.tone(f, f, .12, 'triangle', .2, i * .09)); }
      if (e.k === 'grab') api.tone(1200, 1500, .15); if (e.k === 'lights') api.tone(300, 320, .3, 'square', .1);
    }, stop};
}
export function phone(root, api) {
  const say = h('p', 'say'), map = h('div'), watch = h('div', 'watch'), pad = h('div', 'pad'), act = h('button', 'act'); act.type = 'button'; map.style.display = 'contents';
  const box = h('div', 'hp', say, map, watch, pad, act), cv = canvas(map); root.append(box); const un = api.stick(pad);
  act.onpointerdown = e => { e.preventDefault(); api.send({t: 'd'}); };
  let S = null, x = 0, y = 0;
  const stop = loop((T, dt) => {
    if (!S || S.guard) return; const [W, H] = cv.fit(), g = cv.g, u = Math.max(Math.min(W, H) / 10, W / 15), k = Math.min(1, dt * 14);
    if (Math.hypot(S.x - x, S.y - y) > 3) { x = S.x; y = S.y; } x += (S.x - x) * k; y += (S.y - y) * k;
    g.fillStyle = '#060711'; g.fillRect(0, 0, W, H); g.translate(W / 2, H / 2); g.scale(u, u); g.translate(-x, -y);
    g.fillStyle = S.lit ? '#6b5b25' : '#262c50'; g.fillRect(0, 0, 26, 14); g.fillStyle = '#7780bd'; S.map.forEach((r, yy) => [...r].forEach((c, xx) => { if (c === '#') g.fillRect(xx, yy, 1.02, 1.02); }));
    for (const [ex, ey] of S.exits) { g.fillStyle = '#2f9e63'; g.beginPath(); g.arc(ex, ey, 1, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 .55px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('EXIT', ex, ey); }
    for (const [lx, ly] of S.loot) gem(g, lx, ly, .42); for (const [mx, my, c] of S.mates) face(g, mx, my, .3, c, true);
    g.globalAlpha = S.out > 0 ? .3 : 1; face(g, x, y, .42, S.color, true); if (S.carry) gem(g, x + .45, y - .45, .3); g.globalAlpha = 1;
    // point to the nearest goal when it is off the edge
    const goals = S.carry ? S.exits : S.loot; let best = null; for (const [a, b] of goals) { const d = Math.hypot(a - x, b - y); if (!best || d < best[2]) best = [a, b, d]; }
    if (best && best[2] > 1.6 && !S.out) { const a = Math.atan2(best[1] - y, best[0] - x); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = S.carry ? '#43d18b' : '#5ce0d8'; g.beginPath(); g.moveTo(1.25, 0); g.lineTo(.85, -.25); g.lineTo(.85, .25); g.fill(); g.restore(); }
  });
  return {update(s) {
    S = s; cv.c.hidden = s.guard; watch.hidden = !s.guard; watch.textContent = s.phase === 'brief' ? "You're the guard! Look at the big screen." : `Eyes on the big screen! ${s.caught} caught, ${s.stolen} stolen.`;
    say.className = 'say' + (s.guard || s.phase !== 'play' ? '' : s.lit ? ' hot' : s.loud ? ' loud' : '');
    say.textContent = s.phase === 'brief' ? (s.guard ? 'Shine your torch on thieves to catch them' : `${s.gn} is guarding. Push the stick gently to stay silent.`) : s.phase === 'tally' ? `Night over. You have ${s.score} points.`
      : s.guard ? `Red rings are footsteps · ${s.timer}s` : s.out > 0 ? `Nabbed! Back in ${Math.ceil(s.out)}` : s.lit ? "You're in the light! Run!" : s.loud ? 'They can hear you!' : s.carry ? 'Get the jewel to an exit!' : `Sneak to a jewel · ${s.timer}s`;
    const ready = s.cd <= 0; act.disabled = !ready || s.phase !== 'play'; act.textContent = ready ? (s.guard ? 'LIGHTS ON' : 'THROW COIN') : Math.ceil(s.cd);
  }, stop() { stop(); un(); }};
}
