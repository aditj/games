import {h, css, strip, canvas, loop, changed} from '/lib.js';
css('ship', `
.ship { background:#1b1440; color:#fff }
.ship canvas { position:absolute; inset:0; width:100%; height:100% }
.ship .top { position:absolute; left:3vw; right:3vw; top:3.5vh; display:grid; grid-template-columns:1fr auto 1fr; gap:3vw; align-items:center; font-size:1.7vw }
.ship .top h2 { font-size:3vw; font-weight:900 }
.ship .gauge { height:2.4vw; border-radius:1.2vw; background:#0e0a26; overflow:hidden; margin-top:.5vw } .ship .gauge i { display:block; height:100%; border-radius:inherit; transition:width .25s }
.ship .big { position:absolute; left:0; right:0; top:17vh; text-align:center; font-size:5.6vw; font-weight:900; line-height:1; pointer-events:none; text-shadow:0 .4vw 0 #0e0a26 }
.ship .big small { display:block; font-size:2vw; font-weight:700; margin-top:1.4vh; text-shadow:none }
.ship .miss { position:absolute; left:0; right:0; bottom:16vh; text-align:center; font-size:2vw; color:#ff9aa8 }
.sp { height:100%; background:#1b1440; color:#fff; display:flex; flex-direction:column; position:relative }
.sp.flash { background:#8f1f3c }
.sp .order { min-height:27%; padding:14px 18px 20px; display:flex; flex-direction:column; justify-content:center; text-align:center; background:#ffd34d; color:#1b1440; position:relative; font-size:clamp(24px,7.6vw,38px); line-height:1.1; font-weight:900; text-wrap:balance }
.sp .order.none { background:#2c2263; color:#cfc6ff; font-size:22px }
.sp .order i { position:absolute; left:0; bottom:0; height:10px; background:#ff4d6d; width:100% }
.sp .panel { flex:1; display:grid; grid-template-columns:1fr 1fr; gap:10px; padding:10px; min-height:0 }
.sp .ctl { background:#2c2263; border-radius:18px; padding:10px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:18px; text-align:center; min-width:0 }
.sp .ctl p { font-size:17px; line-height:1.15 }
.sp .ctl button { touch-action:manipulation; padding:0 }
.sp .push { width:min(24vw,92px); aspect-ratio:1; border-radius:50%; background:#ff4d6d; border:6px solid #fff; box-shadow:0 7px 0 #0e0a26 } .sp .push:active { transform:translateY(6px); box-shadow:none }
.sp .sw { width:112px; height:58px; border-radius:29px; background:#0e0a26; position:relative; font-size:16px; color:#cfc6ff } .sp .sw::after { content:''; position:absolute; width:46px; height:46px; border-radius:50%; background:#fff; left:6px; top:6px; transition:left .12s }
.sp .sw span { position:absolute; right:14px; top:19px } .sp .sw.on { background:#43d18b; color:#0e0a26 } .sp .sw.on::after { left:60px } .sp .sw.on span { right:auto; left:16px }
.sp .dial { display:flex; width:100%; gap:3px } .sp .dial button { flex:1; height:54px; font-size:20px; border-radius:9px; background:#0e0a26; color:#fff; min-width:0 } .sp .dial button.on { background:#5cc8ff; color:#0e0a26 }
.sp .brace { position:absolute; inset:0; border-radius:0; font-size:52px; background:#ff4d6d; color:#fff } .sp .brace:disabled { background:#43d18b; color:#0e0a26 }
@media (orientation:landscape) { .sp .panel { grid-template-columns:repeat(4,1fr) } .sp .order { min-height:34% } .sp .push { width:64px } }
`);
export function screen(root, api) {
  root.className = 'ship'; const {g, fit} = canvas(root);
  const hull = h('i'), prog = h('i'), mid = h('h2'), big = h('div', 'big'), miss = h('div', 'miss'), bar = h('div'); prog.style.background = '#5cc8ff';
  root.append(h('div', 'top', h('div', '', 'Hull', h('div', 'gauge', hull)), mid, h('div', '', 'Distance to next sector', h('div', 'gauge', prog))), big, miss, bar);
  const stars = Array.from({length: 130}, () => ({x: Math.random(), y: Math.random(), z: .2 + Math.random()})), puffs = [];
  let S = null, shake = 0, red = 0, y = 0, missT = 0, rock = 0;
  const stop = loop((T, dt) => {
    const [W, H] = fit(), u = H / 100; g.fillStyle = '#1b1440'; g.fillRect(0, 0, W, H); if (!S) return;
    const warp = S.phase === 'warp' ? 5 : 1; shake *= Math.exp(-4 * dt); red = Math.max(0, red - dt); missT = Math.max(0, missT - dt); miss.style.opacity = Math.min(1, missT);
    g.fillStyle = '#cfc6ff';
    for (const s of stars) { s.x -= dt * .13 * s.z * warp; if (s.x < -.1) { s.x = 1.05; s.y = Math.random(); } g.globalAlpha = s.z * .8; g.fillRect(s.x * W, s.y * H, u * .5 * s.z * (warp > 1 ? 26 : 2), u * .45 * s.z); }
    g.globalAlpha = 1;
    const j = api.calm ? 0 : shake * u; y = Math.sin(T * 1.3) * u * 2.5;
    const hurt = 1 - S.hull / 100;
    if (Math.random() < .4 + hurt) puffs.push({x: W * .5 - u * 27, y: H * .61 + y + (Math.random() - .5) * u * 8, r: u * (1 + Math.random() * 2), t: 1, c: Math.random() < hurt ? '#5a4f8f' : '#ffb03a'});
    if (hurt > .4 && Math.random() < hurt * .3) puffs.push({x: W * .5 + (Math.random() - .5) * u * 20, y: H * .5 + y - u * 8, r: u * 2, t: 1.2, c: '#5a4f8f'});
    for (let i = puffs.length; i--;) { const p = puffs[i]; p.t -= dt * 1.3; p.x -= u * 45 * dt; if (p.t <= 0) puffs.splice(i, 1); else { g.globalAlpha = p.t * .8; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (2 - p.t), 0, 7); g.fill(); } }
    g.globalAlpha = 1; g.save(); g.translate(W * .5 + (Math.random() - .5) * j, H * .61 + y + (Math.random() - .5) * j); g.rotate(Math.sin(T * .9) * .04 + (Math.random() - .5) * hurt * .03);
    const oval = (x, yy, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x * u, yy * u, a * u, b * u, 0, 0, 7); g.fill(); };
    g.fillStyle = '#ff4d6d'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-14 * u, s * 7 * u); g.lineTo(-30 * u, s * 20 * u); g.lineTo(-24 * u, s * 4 * u); g.fill(); }
    oval(0, 0, 30, 12.5, '#f3efff'); g.save(); g.clip(); g.fillStyle = '#ff4d6d'; g.fillRect(17 * u, -20 * u, 20 * u, 40 * u); g.fillStyle = 'rgba(27,20,64,.13)'; g.fillRect(-40 * u, 4 * u, 80 * u, 20 * u); g.restore();
    const n = S.ps.length, gap = Math.min(9, 34 / n);        // crew at the windows
    S.ps.forEach((p, i) => { const x = (i - (n - 1) / 2) * gap - 5; oval(x, -1, gap * .42, gap * .42, '#1b1440'); oval(x, -.4 + Math.sin(T * 6 + i) * .3, gap * .3, gap * .3, p.on ? p.c : '#5a4f8f'); g.fillStyle = '#fff'; for (const e of [-1, 1]) { g.beginPath(); g.arc((x + e * gap * .1) * u, -1 * u, gap * .07 * u, 0, 7); g.fill(); } });
    g.strokeStyle = '#1b1440'; g.lineWidth = u * .5; for (let i = 0; i < Math.floor(hurt * 9); i++) { const x = (i * 7.3 % 40) - 22, yy = (i * 4.1 % 12) - 6; g.beginPath(); g.moveTo(x * u, yy * u); g.lineTo((x + 2) * u, (yy + 2) * u); g.lineTo((x + 1) * u, (yy + 3.4) * u); g.lineTo((x + 4) * u, (yy + 5) * u); g.stroke(); }
    g.restore();
    if (S.brace) { rock = 1 - S.brace.t / 5; g.save(); g.translate(W * (1.1 - rock * .32), H * (.2 + rock * .2)); g.rotate(T); g.fillStyle = '#8b6b5c'; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(Math.cos(i * .7) * u * (13 + i % 3 * 3), Math.sin(i * .7) * u * (13 + i % 2 * 3)); g.fill(); g.restore(); }
    if (red > 0) { g.fillStyle = `rgba(255,77,109,${red * .5})`; g.fillRect(0, 0, W, H); }
  });
  return {
    update(s) {
      S = s; hull.style.width = s.hull + '%'; hull.style.background = s.hull < 35 ? '#ff4d6d' : '#43d18b'; prog.style.width = s.p * 100 + '%'; mid.textContent = `Sector ${s.sector} of ${s.sectors}`;
      if (changed(big, [s.phase, s.sector, s.brace && [Math.ceil(s.brace.t), s.brace.left]])) {
        const need = s.brace && s.ps.filter(p => s.brace.left.includes(p.id)).map(p => p.n).join(', ');
        big.replaceChildren(...(s.phase === 'warp' ? [`Sector ${s.sector}`, h('small', '', s.sector === 1 ? 'Read your order out loud. Someone has that control!' : 'Hull patched. New controls, less time.')] : s.brace ? ['ASTEROID! BRACE!', h('small', '', `Still waiting on ${need}`)] : []));
      }
      strip(bar, s.ps, () => '', p => s.brace?.left.includes(p.id));
    },
    event(e) {
      if (e.k === 'miss') { shake = 5; red = .5; miss.textContent = `Nobody did it: “${e.text}”`; missT = 3; api.tone(200, 60, .35, 'sawtooth', .15); }
      if (e.k === 'crash') { shake = 14; red = 1; api.hiss(.9, .8, 500); } if (e.k === 'done') api.tone(600, 900, .09);
      if (e.k === 'asteroid') [0, .25, .5].forEach(d => api.tone(700, 400, .2, 'square', .12, d)); if (e.k === 'dodged' || e.k === 'warp') api.tone(300, 1200, .5);
    }, stop};
}
export function phone(root, api) {
  const text = h('span'), fill = h('i'), order = h('div', 'order', text, fill), panel = h('div', 'panel'), brace = h('button', 'brace', 'BRACE!');
  brace.type = 'button'; brace.onpointerdown = () => api.send({t: 'brace'}); const box = h('div', 'sp', order, panel, brace); root.append(box);
  let S = null, at = 0, f = 0, hull = 100, held = {};
  const stop = loop((T, dt) => { if (S?.order) { f = Math.max(0, f - dt / 9); fill.style.width = f * 100 + '%'; } });
  const set = (i, v) => { held[i] = {v, until: performance.now() + 350}; api.send({t: 'ctl', i, v}); draw(); };
  function draw() {
    const now = performance.now(), ctl = S.ctl.map((c, i) => held[i]?.until > now ? {...c, v: held[i].v} : c);
    if (!changed(panel, [S.sector, ctl])) return;
    panel.replaceChildren(...ctl.map((c, i) => {
      let w;
      if (c.kind === 'button') { w = h('button', 'push'); w.setAttribute('aria-label', c.name); w.onpointerdown = () => { api.send({t: 'ctl', i, v: 0}); navigator.vibrate?.(20); }; }
      else if (c.kind === 'switch') { w = h('button', 'sw' + (c.v ? ' on' : ''), h('span', '', c.v ? 'ON' : 'OFF')); w.onpointerdown = () => set(i, 1 - c.v); }
      else w = h('div', 'dial', ...[0, 1, 2, 3, 4].map(v => { const b = h('button', v === c.v ? 'on' : '', v); b.onpointerdown = () => set(i, v); return b; }));
      return h('div', 'ctl', h('p', '', c.name), w);
    }));
  }
  return {update(s) {
    if (s.sector !== S?.sector) held = {}; S = s; f = s.f ?? 0;
    order.classList.toggle('none', !s.order); fill.hidden = !s.order; text.textContent = s.phase === 'warp' ? 'Learn your controls. Next sector coming up…' : s.order || 'Listen out for your controls…';
    draw(); brace.hidden = !s.brace; brace.disabled = s.braced; brace.textContent = s.braced ? 'Bracing…' : 'BRACE!';
    if (s.hull < hull - 5) { box.classList.add('flash'); setTimeout(() => box.classList.remove('flash'), 200); } hull = s.hull;
  }, stop};
}
