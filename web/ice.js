// Thin Ice on the big screen, and the lobby scene behind the menus.
//   const ice = iceScene(canvasElement, {tone, hiss, calm});
//   ice.update(state)   every state from the server, whatever game is on
//   ice.event(e)        Thin Ice's own events: hit dash splash item count go join roundend
const FONT = 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif';
const ICON = {big:'🐟', turbo:'🌶️', blast:'💥'};

export function iceScene(cv, {tone, hiss, calm}) {
  const g = cv.getContext('2d');
  let S = null, at = 0, W, H, scale, cx, cy, dpr;
  let bits = [], rings = [], falls = [], feed = [], shake = 0;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    scale = Math.min(H * .94, W * .52) / 1000; cx = W * .5; cy = H * .5;
  }
  addEventListener('resize', size); size();

  // ---- events ----
  const who = id => S?.ps.find(p => p.id === id);
  function burst(x, y, n, color, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = speed * (.3 + Math.random());
      bits.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 9, life: 1, color});
    }
  }
  function onEvent(e) {
    if (e.k === 'hit') {
      const f = Math.min(1, e.p / 1100);
      burst(e.x, e.y, 5 + f * 14, '#ffffff', 150 + f * 300);
      shake = Math.max(shake, f * 16); tone(260 - f * 120, 70, .13, 'square', .08 + f * .14);
    } else if (e.k === 'dash') hiss(.14, .12, 2600);
    else if (e.k === 'splash') {
      const p = who(e.id), b = who(e.by); if (!p) return;
      falls.push({p: {...p, x: e.x, y: e.y}, t: 0});
      burst(e.x, e.y, 30, '#bfeaf5', 380);
      rings.push({x: e.x, y: e.y, r: 20, max: 190, life: 1, color: '#e9f7fb'});
      hiss(.6, .5, 1100); tone(420, 90, .4, 'sine', .2);
      feed.push({text: b ? `${b.n} dunked ${p.n}` : `${p.n} slipped off`, life: 3});
      if (feed.length > 3) feed.shift();
    } else if (e.k === 'item') {
      if (e.kind === 'blast') { rings.push({x: e.x, y: e.y, r: 30, max: 330, life: 1, color: '#ffd34d'}); shake = 18; hiss(.5, .6, 700); }
      tone(500, 1100, .2);
    } else if (e.k === 'count') { falls = []; feed = []; [0, 1, 2].forEach(i => tone(440, 430, .15, 'triangle', .2, i)); }
    else if (e.k === 'go') tone(880, 870, .4);
    else if (e.k === 'join') tone(400, 700, .15);
    else if (e.k === 'roundend') [523, 659, 784].forEach((f, i) => tone(f, f, .3, 'triangle', .2, i * .11));
  }

  // ---- drawing ----
  function floe(R, grow) {
    g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = i / 72 * Math.PI * 2, r = Math.max(0, R + grow + Math.sin(a * 7) * 3 + Math.sin(a * 13 + 1) * 3);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
  }
  function penguin(p, x, y, s = 1, alpha = 1) {
    const r = p.r * s, sp = Math.hypot(p.vx, p.vy);
    g.save(); g.globalAlpha = alpha; g.translate(x, y);
    g.fillStyle = 'rgba(11,58,83,.22)'; g.beginPath(); g.ellipse(4, 9, r, r * .95, 0, 0, 7); g.fill();
    g.rotate(p.f);
    const st = Math.min(.16, sp / 5000); g.scale(1 + st, 1 - st);
    g.fillStyle = '#ff9d2e';                                     // feet
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-r * .78, s * r * .42, r * .3, r * .18, 0, 0, 7); g.fill(); }
    g.fillStyle = p.c;                                           // flippers and body
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-r * .15, s * r * .95, r * .42, r * .2, s * -.35, 0, 7); g.fill(); }
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    if (p.tb) { g.lineWidth = 6; g.strokeStyle = '#ffd34d'; g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(r * .3, 0, r * .52, r * .66, 0, 0, 7); g.fill();
    g.fillStyle = '#12222b';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(r * .42, s * r * .3, r * .12, 0, 7); g.fill(); }
    g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(r * .6, -r * .2); g.lineTo(r * 1.12, 0); g.lineTo(r * .6, r * .2); g.fill();
    g.restore();
  }
  function label(text, x, y, px, fill, line = '#0b3a53') {
    g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = px * .24; g.strokeStyle = line; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y);
  }
  let prev = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - prev) / 1000), T = now / 1000; prev = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#12617f'; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(233,247,251,.09)'; g.lineWidth = 3;     // swell
    for (let y = 20; y < H + 40; y += 54) {
      g.beginPath();
      for (let x = 0; x <= W + 30; x += 30) g.lineTo(x, y + Math.sin(x / 90 + T * .8 + y) * 7);
      g.stroke();
    }
    if (!S || S.mode) return;
    shake *= Math.exp(-9 * dt); const k = calm ? 0 : shake;
    const lob = S.phase === 'lobby', z = scale * (lob ? .62 : 1);
    g.translate(cx + (Math.random() - .5) * k, (lob ? H * .335 : cy) + (Math.random() - .5) * k); g.scale(z, z);
    const R = S.R, melting = S.phase === 'playing' && R < 499;

    if (R > 1) {
      floe(R, 16 + Math.sin(T * 2) * 3); g.fillStyle = 'rgba(233,247,251,.22)'; g.fill();
      g.save(); g.translate(0, 13); floe(R, 0); g.fillStyle = '#7cc3d9'; g.fill(); g.restore();
      floe(R, 0); g.fillStyle = '#eef9fc'; g.fill();
      g.save(); g.clip();
      g.strokeStyle = '#cbe8f1'; g.lineWidth = 5; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {                               // cracks creep in from the rim
        const a = i * .698 + .3; g.beginPath(); g.moveTo(Math.cos(a) * R, Math.sin(a) * R);
        g.lineTo(Math.cos(a + .07) * R * .86, Math.sin(a + .07) * R * .86);
        g.lineTo(Math.cos(a - .03) * R * .76, Math.sin(a - .03) * R * .76); g.stroke();
      }
      g.restore();
      if (melting) { floe(R, -4); g.lineWidth = 8; g.strokeStyle = `rgba(255,106,77,${.35 + .3 * Math.sin(T * 5)})`; g.stroke(); }
    }
    for (const i of S.items) {
      const y = i.y + Math.sin(T * 4 + i.x) * 5;
      g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(i.x, y, 31, 0, 7); g.fill();
      g.font = '36px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(ICON[i.kind], i.x, y + 2);
    }
    falls = falls.filter(f => (f.t += dt) < .7);
    for (const f of falls) penguin(f.p, f.p.x + f.p.vx * f.t * .25, f.p.y + f.p.vy * f.t * .25, 1 - f.t / .8, 1 - f.t / .7);

    const moving = S.phase === 'playing', ahead = moving ? Math.min(.05, (now - at) / 1000) : 0;
    const live = S.ps.filter(p => p.a);
    for (const p of live) {
      const x = p.x + p.vx * ahead, y = p.y + p.vy * ahead;
      if (p.d) for (let i = 3; i; i--) { g.globalAlpha = .13; g.fillStyle = p.c; g.beginPath(); g.arc(x - p.vx * .035 * i, y - p.vy * .035 * i, p.r * (1 - i * .12), 0, 7); g.fill(); g.globalAlpha = 1; }
      penguin(p, x, y);
    }
    for (const p of live) label(p.n, p.x + p.vx * ahead, p.y + p.vy * ahead - p.r - 24, 27, '#fff');

    bits = bits.filter(b => (b.life -= dt * 1.7) > 0);
    for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .96; b.vy *= .96; g.globalAlpha = b.life; g.fillStyle = b.color; g.beginPath(); g.arc(b.x, b.y, b.r * b.life, 0, 7); g.fill(); }
    rings = rings.filter(r => (r.life -= dt * 2) > 0);
    for (const r of rings) { g.globalAlpha = r.life; g.lineWidth = 12 * r.life; g.strokeStyle = r.color; g.beginPath(); g.arc(r.x, r.y, r.r + (r.max - r.r) * (1 - r.life), 0, 7); g.stroke(); }
    g.globalAlpha = 1;

    if (S.phase === 'lobby') {                                    // everyone waits on the ice
      if (!S.ps.length) label('Scan to join', 0, 0, 72, '#fff');
      S.ps.forEach((p, i) => {
        const n = S.ps.length, a = i / n * 6.283 - 1.57, d = n > 1 ? 270 : 0, x = Math.cos(a) * d, y = Math.sin(a) * d + Math.abs(Math.sin(T * 3 + i)) * -14;
        penguin({...p, r: 58, f: 1.57, vx: 0, vy: 0}, x, y, 1, p.on ? 1 : .4); label(p.n, x, y - 90, 36, '#fff');
      });
    } else if (S.phase === 'countdown') label(Math.max(1, Math.ceil(S.timer)), 0, 0, 230, '#ffd34d');
    else if (S.phase === 'roundend') {
      const w = who(S.winner); label(w ? `${w.n} survives!` : 'Nobody survives!', 0, -250, 84, '#ffd34d');
    } else if (S.phase === 'gameover') {
      const w = who(S.champion);
      if (w) { penguin({...w, r: 130, f: 1.57, vx: 0, vy: 0}, 0, 20 - Math.abs(Math.sin(T * 4)) * 30); label('👑', 0, -160 - Math.abs(Math.sin(T * 4)) * 30, 110, '#fff', 'transparent'); }
      label(w ? `${w.n} wins the match!` : 'Match over', 0, -330, 84, '#ffd34d');
      if (!calm && Math.random() < .3) burst((Math.random() - .5) * 900, -420, 4, ['#ff4d4d', '#ffd34d', '#8a5cff', '#20b15a'][Math.random() * 4 | 0], 260);
    } else if (S.phase === 'playing') {
      feed = feed.filter(f => (f.life -= dt) > 0);
      feed.forEach((f, i) => { g.globalAlpha = Math.min(1, f.life); label(f.text, 0, -455 + i * 42, 34, '#fff'); g.globalAlpha = 1; });
    }
  }
  requestAnimationFrame(frame);
  return {update(s) { S = s; at = performance.now(); }, event: onEvent};
}
