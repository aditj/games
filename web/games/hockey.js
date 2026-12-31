import {h, css, canvas, loop, changed} from '/lib.js';
import {clamp, follow, mix, alpha, layer, glow, grain, vignette, particles, shaker, pal, dial, sfx, banner, flash, press, calm} from '/fx.js';
// The look: a night at the roller rink. Loud arcade carpet, a cream table full of air holes, everybody leaning over their goal.
const FONT = '"Avenir Next Condensed","Arial Narrow",ui-rounded,system-ui,sans-serif', CREAM = '#fff6e3', PLUM = '#241038', SUN = '#ffd34d';
css('hockey', `
.hky { background:${PLUM}; color:${CREAM}; font-family:${FONT}; font-weight:800 } .hky>canvas { position:absolute; inset:0; width:100%; height:100% }
.hky .top { position:absolute; left:2.4vw; top:3vh; display:flex; align-items:center; gap:1.1vw; font-size:3.4vw } .hky .top .clk { --back:#12061f; --ring:${SUN} } .hky .top b { display:none; font-size:1.9vw; line-height:1.05; max-width:11vw; color:${SUN} } .hky.rush .top b { display:block }
.hky .feed { position:absolute; left:2.4vw; bottom:3vh; display:flex; flex-direction:column; gap:.7vh; font-size:1.6vw; line-height:1.2 } .hky .feed p { background:#12061fd9; border-left:.4vw solid var(--c); border-radius:.3vw; padding:.3vw .8vw; max-width:23vw; overflow-wrap:anywhere; align-self:flex-start }
.hky .fx-banner { font-size:6.4vw; top:36vh }
.hky .hold { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%); background:#12061ff0; padding:3vh 3vw; border-radius:1.2vw; font-size:3vw; line-height:1.15; text-align:center; max-width:52vw; text-wrap:balance } .hky .hold.go { background:none; padding:0; font-size:15vw; line-height:.8; -webkit-text-stroke:1.2vw #12061f; paint-order:stroke fill; color:${SUN} } .hky .hold small { display:block; font-size:2.6vw; line-height:1.1; margin-top:2.5vh; -webkit-text-stroke:.6vw #12061f; paint-order:stroke fill; color:${CREAM} }
.hkp { height:100%; display:flex; flex-direction:column; background:${PLUM}; color:${CREAM}; font-family:${FONT}; font-weight:800 }
.hkp header { background:#12061f; padding:12px 18px; font-size:20px } .hkp header b { font-size:40px; line-height:1; color:${SUN}; font-variant-numeric:tabular-nums } .hkp header span { text-align:right; line-height:1.15 }
.hkp .say { padding:12px 16px 0; min-height:62px; font-size:21px; line-height:1.2; text-align:center; text-wrap:balance }
.hkp .pad { flex:1; min-height:0; position:relative; touch-action:none; overflow:hidden } .hkp .pad canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }
`);
const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); };
const grow = (pts, d) => pts.map(([x, y]) => { const r = Math.hypot(x, y); return [x + x / r * d, y + y / r * d]; });
// Stand on a wall: x runs along it, y runs away from the table.
const onWall = (g, [mx, my, nx, ny], fn) => { g.save(); g.translate(mx, my); g.transform(-ny, nx, -nx, -ny, 0, 0); fn(); g.restore(); };
const carpet = layer((g, W, H) => {
  g.fillStyle = PLUM; g.fillRect(0, 0, W, H); const u = H / 100, r = i => ((Math.sin(i * 127.1 + 3) * 43758.5) % 1 + 1) % 1; g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 95; i++) {
    const x = r(i) * W, y = r(i + 200) * H, c = ['#ff4f9a', '#28c7d8', '#ffb02e', '#7d5cff', '#5fdc7a'][i % 5]; g.save(); g.translate(x, y); g.rotate(r(i + 90) * 6.28); g.globalAlpha = .42; g.strokeStyle = g.fillStyle = c; g.lineWidth = .7 * u; g.beginPath();
    if (i % 4 === 0) { for (let k = 0; k < 6; k++) g.lineTo((k - 2.5) * 2 * u, (k % 2 ? 1 : -1) * 1.3 * u); g.stroke(); } else if (i % 4 === 1) { g.arc(0, 0, 2.3 * u, 0, 4.4); g.stroke(); } else if (i % 4 === 2) { g.moveTo(0, -2.2 * u); g.lineTo(2 * u, 1.4 * u); g.lineTo(-2 * u, 1.4 * u); g.closePath(); g.stroke(); } else for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(k * 2.4 * u, 0, .65 * u, 0, 7); g.fill(); }
    g.restore();
  }
  vignette(g, W, H, .75, '#0b0314'); grain(g, W, H, .09);
});

export function screen(root, api) {
  root.classList.add('hky'); const cv = canvas(root, 1.5), clock = dial('clk'), top = h('div', 'top', clock.el, h('b', '', 'Goals count double')), feed = h('div', 'feed'), hold = h('div', 'hold'); hold.hidden = true; root.append(top, feed, hold);
  const fx = sfx(api), bits = particles(260), shake = shaker(), at = new Map(), trails = new Map(), mood = new Map(), pops = [], rings = [], lines = []; let S = null, last = '';
  const who = id => S?.ps.find(p => p.id === id), nice = (c = CREAM) => mix(c, '#ffffff', .4);
  const board = layer((g, W, H) => {                      // the table itself, painted once per game
    g.translate(W / 2, H / 2); const t = S.table;
    path(g, grow(t, 46)); g.shadowColor = '#000b'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = '#8f1f55'; g.fill(); g.shadowColor = 'transparent';
    path(g, grow(t, 40)); g.fillStyle = '#e8387f'; g.fill(); path(g, grow(t, 14)); g.fillStyle = '#a01f58'; g.fill();
    path(g, t); const v = g.createRadialGradient(0, -120, 40, 0, 0, 760); v.addColorStop(0, '#fffdf6'); v.addColorStop(1, '#eadfca'); g.fillStyle = v; g.fill(); g.save(); g.clip();
    for (const s of S.seats) { const [mx, my, nx, ny] = s.g, c = who(s.id)?.c || '#888888'; glow(g, mx, my, 330, c, .5, false); g.strokeStyle = alpha(c, .75); g.lineWidth = 7; g.beginPath(); g.arc(mx, my, s.h * 1.12, 0, 7); g.stroke(); }
    const n = S.seats.length; g.strokeStyle = 'rgba(140,90,150,.5)'; g.lineWidth = 5; g.setLineDash([18, 16]);      // where one person's part of the table ends and the next begins
    S.seats.forEach((s, i) => { const q = S.seats[(i + 1) % n].g, x = n === 2 ? -s.g[3] : -s.g[2] - q[2], y = n === 2 ? s.g[2] : -s.g[3] - q[3], r = Math.hypot(x, y); g.beginPath(); g.moveTo(x / r * 92, y / r * 92); g.lineTo(x / r * 900, y / r * 900); g.stroke(); }); g.setLineDash([]);
    g.fillStyle = 'rgba(80,50,90,.17)'; for (let y = -500; y < 500; y += 27) for (let x = -756; x < 760; x += 27) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(232,56,127,.6)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke(); g.fillStyle = 'rgba(232,56,127,.6)'; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.restore();
    path(g, t); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
  });
  const goalMouth = (g, s, c, hot) => onWall(g, s.g, () => {
    if (s.shut) { g.fillStyle = '#6f6480'; g.beginPath(); g.roundRect(-s.h - 8, -4, s.h * 2 + 16, 34, 6); g.fill(); g.save(); g.clip(); g.strokeStyle = '#978bab'; g.lineWidth = 9; for (let x = -s.h - 30; x < s.h + 40; x += 30) { g.beginPath(); g.moveTo(x, 34); g.lineTo(x + 32, -8); g.stroke(); } g.restore(); return; }
    g.fillStyle = '#12061f'; g.fillRect(-s.h, -4, s.h * 2, 46); g.fillStyle = alpha(c, .5 + hot * .5); g.fillRect(-s.h, 14, s.h * 2, 28); g.fillStyle = mix(c, '#ffffff', hot * .8); g.fillRect(-s.h, 34, s.h * 2, 14);
    for (const q of [-1, 1]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(q * s.h, 0, 12, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(q * s.h, 0, 7.5, 0, 7); g.fill(); }
  });
  function paddle(g, x, y, c) {
    g.fillStyle = 'rgba(40,15,50,.28)'; g.beginPath(); g.arc(x + 5, y + 10, 39, 0, 7); g.fill(); g.fillStyle = mix(c, '#1a0826', .4); g.beginPath(); g.arc(x, y + 3, 38, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill();
    g.strokeStyle = mix(c, '#ffffff', .55); g.lineWidth = 4; g.beginPath(); g.arc(x, y, 31, 0, 7); g.stroke(); g.fillStyle = mix(c, '#1a0826', .35); g.beginPath(); g.arc(x, y + 2, 19, 0, 7); g.fill(); g.fillStyle = mix(c, '#ffffff', .3); g.beginPath(); g.arc(x, y - 4, 17, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x - 5, y - 10, 7, 4, -.5, 0, 7); g.fill();
  }
  const stop = loop((T, dt) => {
    const [W, H] = cv.fit(), g = cv.g; carpet(g, W, H); if (!S) return; const u = Math.min(H / 1270, W / 2240), playing = S.phase === 'play' && !S.waiting;
    g.save(); g.translate(W / 2, H / 2 + (S.ps.length % 2 ? -8 * u : 0)); g.scale(u, u); shake.apply(g, dt); g.save(); g.translate(-820, -600); board(g, 1640, 1200, S.seats.map(s => s.id + (who(s.id)?.c || '')).join()); g.restore();
    for (const s of S.seats) { const p = who(s.id), m = mood.get(s.id); if (m) m.t -= dt; goalMouth(g, s, p?.c || '#888888', m?.k === 'sad' && m.t > 0 ? clamp(m.t) * (.6 + .4 * Math.sin(T * 30)) : 0); }
    for (const k of S.pucks) {
      const q = at.get(k.no) || {x: k.x, y: k.y}; at.set(k.no, q); const jump = Math.hypot(k.x - q.x, k.y - q.y) > 170 || k.hold > 0; if (playing && !jump) { q.x += k.vx * dt; q.y += k.vy * dt; } q.x = jump ? k.x : follow(q.x, k.x, 26, dt); q.y = jump ? k.y : follow(q.y, k.y, 26, dt);
      const c = who(k.by)?.c, tr = trails.get(k.no) || []; trails.set(k.no, tr); if (jump) tr.length = 0; tr.push([q.x, q.y]); if (tr.length > 18) tr.shift(); g.lineCap = 'round';
      for (let i = 1; i < tr.length; i++) { g.strokeStyle = alpha(c || '#8d7a99', i / tr.length * .5); g.lineWidth = i / tr.length * 40; g.beginPath(); g.moveTo(...tr[i - 1]); g.lineTo(...tr[i]); g.stroke(); }
      if (k.hold > 0) { const s = S.seats[k.to], [nx, ny] = [-s.g[2], -s.g[3]], a = Math.atan2(ny, nx); g.save(); g.rotate(a); g.fillStyle = who(s.id)?.c || '#888888'; g.globalAlpha = .55 + .45 * Math.sin(T * 14); g.beginPath(); g.moveTo(78, 0); g.lineTo(44, -24); g.lineTo(44, 24); g.fill(); g.restore(); }      // this one is coming to you
      const z = k.hold > 0 ? 1 + k.hold * .7 : 1; g.fillStyle = 'rgba(40,15,50,.3)'; g.beginPath(); g.arc(q.x + 3, q.y + 7 * z, 25 * z, 0, 7); g.fill(); g.fillStyle = '#1c1026'; g.beginPath(); g.arc(q.x, q.y, 26 * z, 0, 7); g.fill(); g.strokeStyle = c || '#ffffff'; g.lineWidth = 7.5 * z; g.beginPath(); g.arc(q.x, q.y, 18 * z, 0, 7); g.stroke();
    }
    for (const no of at.keys()) if (!S.pucks.some(k => k.no === no)) { at.delete(no); trails.delete(no); }
    for (const s of S.seats) { const id = 'p' + s.id, q = at.p?.[id] || {x: s.x, y: s.y}; (at.p ??= {})[id] = q; q.x = follow(q.x, s.x, 40, dt); q.y = follow(q.y, s.y, 40, dt); if (!s.shut) paddle(g, q.x, q.y, who(s.id)?.c || '#888888'); }
    for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt * 3.4; if (r.t > 1) { rings.splice(i, 1); continue; } g.globalAlpha = 1 - r.t; g.strokeStyle = r.c; g.lineWidth = 9 * (1 - r.t) + 1; g.beginPath(); g.arc(r.x, r.y, 14 + r.s * r.t, 0, 7); g.stroke(); g.globalAlpha = 1; }
    bits.draw(g, dt);
    const most = Math.max(...S.ps.map(p => p.s));
    for (const s of S.seats) {                             // everybody stands behind their own goal, with their score
      const p = who(s.id); if (!p) continue; const [mx, my, nx, ny] = s.g, out = 104, x = mx - nx * out, y = my - ny * out, right = nx < .01, m = mood.get(s.id), on = m?.t > 0, hop = on && m.k === 'happy' && !calm ? Math.abs(Math.sin(T * 11)) * 16 : 0, near = S.pucks[0];
      const px = x, py = clamp(y + 44, -505, 590); pal(g, px, py - hop, 38, p.c, {t: T, seed: p.id, ground: false, hat: most > 0 && p.s === most ? 'crown' : '', mood: s.shut ? 'sleepy' : on ? m.k : 'ok', wave: hop ? 1 : 0, look: near ? [clamp((near.x - px) / 300, -1, 1), clamp((near.y - py) / 300, -1, 1)] : [0, 0], a: s.shut ? .5 : 1});
      g.textAlign = right ? 'left' : 'right'; const tx = px + (right ? 58 : -58); g.lineJoin = 'round'; const text = (t, yy, size, c) => { g.font = `900 ${size}px ${FONT}`; g.lineWidth = 12; g.strokeStyle = '#12061f'; g.strokeText(t, tx, yy); g.fillStyle = c; g.fillText(t, tx, yy); };
      text(p.n, py - 58, 42, s.shut ? '#a79bb5' : nice(p.c)); text(s.shut ? 'away' : p.s, py + 4, s.shut ? 40 : 70, s.shut ? '#a79bb5' : CREAM);
    }
    for (let i = pops.length; i--;) { const p = pops[i]; p.t += dt; if (p.t > 1.5) { pops.splice(i, 1); continue; } const k = Math.min(1, p.t * 7), z = calm ? 1 : k < 1 ? 1.8 - k * .8 : 1; g.save(); g.globalAlpha = Math.min(1, (1.5 - p.t) * 3); g.translate(p.x, p.y - p.t * 30); g.scale(z, z); g.textAlign = 'center'; g.font = `900 ${p.s}px ${FONT}`; g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#12061f'; g.strokeText(p.text, 0, 0); g.fillStyle = p.c; g.fillText(p.text, 0, 0); g.restore(); }
    g.restore();
  });
  const seat = id => S?.seats.find(s => s.id === id), pop = (x, y, text, c, s = 74) => pops.push({x, y, text, c, s, t: 0});
  return {
    update(s) {
      S = s; root.classList.toggle('rush', s.rush && s.phase === 'play'); clock.set(s.phase === 'ready' ? null : s.clock);
      const beat = s.phase + s.timer + '/' + s.clock; if (beat !== last) { last = beat; if (s.phase === 'ready' && s.timer) { api.tone(520, 520, .12, 'square', .1); } else if (s.phase === 'play' && s.clock <= 10) fx.tick(s.clock <= 5 ? 1 : 0); }
      const ready = !s.waiting && s.phase === 'ready'; hold.hidden = !s.waiting && !ready; hold.classList.toggle('go', ready); if (changed(hold, [ready, ready ? s.timer : s.waiting])) hold.replaceChildren(...(ready ? [String(s.timer || 1), h('small', '', 'Find your colour')] : [`Waiting for players to come back… ${s.waiting}`]));
    },
    event(e) {
      const c = who(e.id)?.c || '#ffffff';
      if (e.k === 'knock') { const p = clamp(e.p / 1400); rings.push({x: e.x, y: e.y, c, s: 40 + p * 70, t: 0}); bits.emit({x: e.x, y: e.y, n: 4 + p * 14 | 0, color: [c, '#ffffff', SUN], shape: 'spark', speed: 200 + p * 500, life: .35, size: 9}); if (p > .5) shake.hit(p * 7); api.tone(900 + p * 500, 420, .05, 'square', .05 + p * .1); api.tone(240, 120, .07, 'sine', .15 + p * .2); if (p > .6) api.hiss(.07, .3, 3500); }
      else if (e.k === 'wall') { api.tone(420, 300, .04, 'triangle', .05 + clamp(e.p / 1500) * .1); bits.emit({x: e.x, y: e.y, n: 3, color: '#ffffff', shape: 'spark', speed: 160, life: .25, size: 6}); }
      else if (e.k === 'goal') {
        const by = who(e.by), to = who(e.id), s = seat(e.id), b = seat(e.by), col = by?.c || '#b7a8c6'; if (!s) return; const [mx, my, nx, ny] = s.g;
        bits.emit({x: mx, y: my, n: 46, color: [col, '#ffffff', SUN], shape: 'paper', angle: Math.atan2(ny, nx), spread: 1.9, speed: 760, life: 1.1, size: 13, gravity: 240}); rings.push({x: mx, y: my, c: col, s: 260, t: 0}); shake.hit(18); flash(root, col, .22, 300);
        mood.set(e.id, {k: 'sad', t: 1.6}); pop(mx + nx * 120, my + ny * 120, by ? 'GOAL!' : e.own ? 'OWN GOAL!' : 'IN!', by ? nice(col) : CREAM, 92); if (e.lost) pop(mx - nx * 50, my - ny * 50, '-1', '#ff8f8f', 56);
        if (b) { mood.set(e.by, {k: 'happy', t: 1.8}); pop(b.g[0] - b.g[2] * 50, b.g[1] - b.g[3] * 50, '+' + e.v, SUN); }
        fx.boom(); if (by) { fx.ding(); [523, 784, 1047].forEach((f, i) => api.tone(f, f, .16, 'square', .07, i * .08)); } else fx.lose();
        const p = h('p', '', by ? `${by.n} scored on ${to?.n}` : e.own ? `${to?.n} scored on… ${to?.n}` : `One slipped past ${to?.n}`); p.style.setProperty('--c', col); lines.push(p); if (lines.length > 3) lines.shift(); feed.replaceChildren(...lines);
      }
      else if (e.k === 'serve') { api.tone(300, 760, .12, 'triangle', .12); rings.push({x: 0, y: 0, c: '#e8387f', s: 110, t: 0}); }
      else if (e.k === 'slip' || e.k === 'again') { fx.pop(); rings.push({x: e.x, y: e.y, c: '#e8387f', s: 120, t: 0}); if (e.k === 'again') pop(e.x, e.y, 'Fresh puck!', CREAM, 52); }
      else if (e.k === 'go') { fx.whoosh(); fx.gong(); banner(root, 'Go!', {color: SUN, ink: '#12061f', ms: 900}); }
      else if (e.k === 'extra') { fx.riser(.6); banner(root, 'Extra puck!', {sub: `${e.n} on the table now`, color: SUN, ink: '#12061f', ms: 1500}); }
      else if (e.k === 'rush') { fx.riser(.9); fx.gong(); banner(root, 'Last 30 seconds!', {sub: 'Goals count double', color: '#ff6fae', ink: '#12061f', ms: 1700}); }
      else if (e.k === 'whistle') { [0, .22].forEach(d => api.tone(2100, 1900, .16, 'square', .1, d)); api.tone(2100, 1700, .6, 'square', .1, .44); banner(root, 'Time!', {color: SUN, ink: '#12061f', ms: 2100}); }
      else if (e.k === 'open') { fx.pop(); const s = seat(e.id); if (s) pop(s.g[0], s.g[1], 'Back in!', nice(c), 56); }
    }, stop() { stop(); S = null; }};
}

export function phone(root, api) {
  const score = h('b'), info = h('span'), say = h('p', 'say'), pad = h('div', 'pad'), box = h('div', 'hkp', h('header', '', score, info), say, pad), cv = canvas(pad); root.append(box); press(box);
  // The thumb works like a laptop trackpad: it moves the paddle, wherever on the pad it lands.
  let S = null, on = true, live = false, finger = null, px = 0, py = 0, x = 0, y = 0, rest = -1e9, sent = '', sentAt = 0, gain = 2.4, view = null;
  const keep = () => { for (let i = 0; i < 12; i++) { let ok = true; for (const [nx, ny, c] of S.zone) { const d = c - nx * x - ny * y; if (d > .01) { x += nx * d; y += ny * d; ok = false; } } if (ok) break; } };
  const wake = () => { if (!live && on) { live = true; requestAnimationFrame(draw); } };
  function push(force) { const now = performance.now(), m = `${Math.round(x)},${Math.round(y)}`; if (!S || m === sent || (!force && now - sentAt < 30)) return; sent = m; sentAt = now; api.send({t: 'm', x: Math.round(x), y: Math.round(y)}); }
  const timer = setInterval(() => { if (finger !== null) push(); }, 15);
  function zoneShape() {                                   // cut the table down to the part this paddle can reach
    let pts = S.table; for (const [nx, ny, c] of S.zone) { const out = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c; if (da >= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); pts = out; } return pts;
  }
  function draw() {
    live = false; if (!on || !S || !view) return; const [W, H] = cv.fit(), g = cv.g, c = S.color, [mx, my, nx, ny] = S.g; g.clearRect(0, 0, W, H);
    const u = Math.min((W - 44) / view.w, (H - 90) / view.h); g.save(); g.translate(W / 2, H / 2 - 14); g.scale(u, u); g.translate(-view.cx, -view.cy); g.lineJoin = g.lineCap = 'round';
    path(g, S.table); g.fillStyle = '#3a2152'; g.fill(); g.strokeStyle = '#6b4a86'; g.lineWidth = 3 / u; g.stroke(); path(g, view.pts); g.fillStyle = g.strokeStyle = mix(c, '#fff6e3', .72); g.lineWidth = 60; g.fill(); g.stroke();
    onWall(g, S.g, () => { g.fillStyle = S.shut ? '#6f6480' : c; g.fillRect(-S.h, 2, S.h * 2, 30); });
    g.fillStyle = 'rgba(30,10,40,.25)'; g.beginPath(); g.arc(x + 4, y + 9, 38, 0, 7); g.fill(); g.fillStyle = c; g.strokeStyle = finger === null ? '#ffffff' : SUN; g.lineWidth = 7; g.beginPath(); g.arc(x, y, 36, 0, 7); g.fill(); g.stroke(); g.fillStyle = mix(c, '#ffffff', .4); g.beginPath(); g.arc(x, y - 3, 15, 0, 7); g.fill(); g.restore();
    g.fillStyle = CREAM; g.textAlign = 'center'; g.font = `800 17px ${FONT}`; g.fillText('Drag anywhere. Your goal is the thick edge.', W / 2, H - 18);
  }
  pad.onpointerdown = e => { if (finger !== null || !S) return; finger = e.pointerId; try { pad.setPointerCapture(finger); } catch {} px = e.clientX; py = e.clientY; wake(); };
  pad.onpointermove = e => { if (e.pointerId !== finger || !S) return; x += (e.clientX - px) * gain; y += (e.clientY - py) * gain; px = e.clientX; py = e.clientY; keep(); push(); wake(); };
  pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => { if (e.pointerId !== finger) return; finger = null; push(true); rest = performance.now(); wake(); };
  addEventListener('resize', wake);
  return {update(s) {
    const first = !S; S = s; if (first || (finger === null && performance.now() - rest > 1500)) { [x, y] = s.at; sent = s.at.join(); }
    if (changed(pad, [s.table, s.zone])) { const pts = zoneShape(), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys); view = {pts, cx: (a + b) / 2, cy: (c + d) / 2, w: b - a + 170, h: d - c + 170}; gain = clamp(Math.max(b - a, d - c) / 170, 1.7, 3.6); }
    const pts = s.score === 1 ? '1 pt' : s.score + ' pts'; if (score.textContent !== pts) score.textContent = pts; const place = s.lead ? s.score === s.lead ? 'In the lead!' : `${s.lead - s.score} behind the leader` : 'No goals yet', left = `${place} · ${s.clock}s`; if (info.textContent !== left) info.textContent = left;
    const line = s.waiting ? 'Waiting for the others to come back…' : s.shut ? 'Your goal opens again in a moment' : s.phase === 'ready' ? `You guard the goal in your colour. Starting in ${s.timer}` : s.phase === 'end' ? 'Time! Look at the big screen.' : s.rush ? 'Goals count double! Eyes on the big screen.' : 'Eyes on the big screen. Knock it into any other goal.'; if (say.textContent !== line) say.textContent = line;
    wake();
  }, event() {}, stop() { on = false; clearInterval(timer); removeEventListener('resize', wake); S = null; }};
}
