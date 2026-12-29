import {h, css, strip, canvas, loop} from '/lib.js';
css('fuse', `
.fuse { background:#d9431e; color:#fff }
.fuse canvas { position:absolute; inset:0; width:100%; height:100% }
.fp { background:#d9431e; color:#fff; height:100%; padding:14px 18px; display:flex; flex-direction:column; gap:12px; text-align:center }
.fp.mine { background:#2a1210 }
.fp .syl { font-size:84px; line-height:1; font-weight:900; letter-spacing:.04em; color:#ffd34d; min-height:84px }
.fp .who { font-size:22px } .fp .lives { font-size:24px; min-height:30px } .fp .note { font-size:19px; min-height:26px; color:#ffd34d }
.fp input { text-align:center; font-size:30px; text-transform:uppercase }
.fp.mine input { outline:5px solid #ffd34d }
`);
const FONT = 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif';

export function screen(root, api) {
  root.className = 'fuse'; const {g, fit} = canvas(root), bar = h('div'); root.append(bar);
  let S = null, ang = -1.57, boom = 0, tick = 0;
  const text = (t, x, y, px, c = '#fff') => { g.font = `900 ${px}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(t, x, y); };
  const stop = loop((T, dt) => {
    const [W, H] = fit(), u = Math.min(W * .62, H) / 100, cx = W / 2, cy = H * .465;
    g.fillStyle = boom > 0 ? '#ffd34d' : '#d9431e'; g.fillRect(0, 0, W, H);
    if (!S) return;
    g.fillStyle = 'rgba(42,18,16,.09)';
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + T * .04; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, W, a, a + .26); g.fill(); }
    const n = S.ps.length, pos = i => { const a = i / n * 6.283 - 1.57; return [cx + Math.cos(a) * u * 52, cy + Math.sin(a) * u * 31.5, a]; };
    const ci = S.ps.findIndex(p => p.id === S.cur);
    if (S.phase !== 'intro') { const [x, y] = pos(ci), want = Math.atan2(y - cy, x - cx); ang += Math.atan2(Math.sin(want - ang), Math.cos(want - ang)) * Math.min(1, dt * 11); }
    // spark trail pointing at whoever holds the bomb
    if (S.phase === 'turn') { g.save(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(u * 19.5, 0); g.lineTo(u * 15.5, -u * 4); g.lineTo(u * 15.5, u * 4); g.fill(); g.restore(); }
    S.ps.forEach((p, i) => {
      const [x, y] = pos(i), me = i === ci && S.phase !== 'intro', dead = !S.lives[p.id];
      g.globalAlpha = dead || !p.on ? .35 : 1;
      g.fillStyle = p.c; g.strokeStyle = me ? '#ffd34d' : '#fff'; g.lineWidth = u * (me ? 1.3 : .6);
      g.beginPath(); g.arc(x, y, u * (me ? 7 : 5.6), 0, 7); g.fill(); g.stroke();
      text(p.n[0].toUpperCase(), x, y + u * .3, u * 6);
      text(p.n, x, y - u * 9.6, u * 3.6);
      const typing = me && S.phase === 'turn', w = typing ? S.typed : S.last?.id === p.id ? S.last.w : '';
      text(dead ? 'out' : '♥'.repeat(S.lives[p.id]), x, y + u * 9.3, u * 3.2, '#ffd34d');
      if (typing && S.note) text(S.note, x, y + u * 13.6, u * 3, '#fff');
      else if (w) {                                   // highlight the matching letters as they type
        g.font = `900 ${u * (typing ? 5 : 3.6)}px ${FONT}`; const up = w.toUpperCase(), at = typing ? w.indexOf(S.syl) : -1; g.textAlign = 'left';
        let px = x - g.measureText(up).width / 2;
        [...up].forEach((ch, k) => { g.fillStyle = at >= 0 && k >= at && k < at + S.syl.length ? '#ffd34d' : '#fff'; g.fillText(ch, px, y + u * 13.8); px += g.measureText(ch).width; });
      }
      g.globalAlpha = 1;
    });
    const heat = S.phase === 'turn' ? S.heat : 0, j = api.calm ? 0 : heat * u * 1.2;
    if (S.phase === 'turn' && (tick -= dt) <= 0) { tick = .7 - heat * .52; api.tone(heat > .6 ? 900 : 600, 500, .05, 'square', .05); }
    if (boom > 0) {
      boom -= dt; const k = 1 - boom / 1.2; g.fillStyle = '#2a1210';
      for (let i = 0; i < 14; i++) { const a = i * .449, d = u * (10 + 45 * k); g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, u * 7 * (1 - k), 0, 7); g.fill(); }
    }
    if (S.phase === 'boom') { text('BOOM!', cx, cy - u * 3, u * 15, boom > 0 ? '#d9431e' : '#ffd34d'); text(`${S.syl.toUpperCase()} got ${S.ps[ci]?.n}`, cx, cy + u * 8, u * 4, boom > 0 ? '#2a1210' : '#fff'); }
    else {
      const s = 1 + Math.sin(T * (4 + heat * 22)) * (.02 + heat * .05);
      g.save(); g.translate(cx + (Math.random() - .5) * j, cy + (Math.random() - .5) * j); g.scale(s, s);
      g.strokeStyle = '#f3e3c3'; g.lineWidth = u * 1.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(u * 7, -u * 12); g.quadraticCurveTo(u * 11, -u * 20, u * 16, -u * 16.5); g.stroke();
      g.fillStyle = '#ffd34d'; for (let i = 0; i < 8; i++) { g.save(); g.translate(u * 16, -u * 16.5); g.rotate(i * .785 + T * 5); g.fillRect(u, -u * .3, u * (1.4 + Math.random() * 2), u * .6); g.restore(); }
      g.fillStyle = '#2a1210'; g.fillRect(u * 3, -u * 15.5, u * 8, u * 5); g.beginPath(); g.arc(0, 0, u * 14.5, 0, 7); g.fill();
      text(S.phase === 'intro' ? 'Ready?' : S.syl.toUpperCase(), 0, u * .5, u * (S.phase === 'intro' ? 6.5 : 11.5), '#ffd34d'); g.restore();
    }
  });
  return {
    update(s) { S = s; strip(bar, s.ps, p => s.lives[p.id] ? '' : 'out', p => p.id === s.cur && s.phase === 'turn'); },
    event(e) {
      if (e.k === 'boom') { boom = 1.2; api.hiss(1.1, .8, 500); api.tone(160, 30, .8, 'sawtooth', .25); }
      if (e.k === 'pass') api.tone(520, 1040, .12); if (e.k === 'nope') api.tone(200, 140, .2, 'square', .1);
    }, stop};
}

export function phone(root, api) {
  const who = h('p', 'who'), syl = h('p', 'syl'), inp = h('input'), note = h('p', 'note'), lives = h('p', 'lives');
  Object.assign(inp, {autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'go', maxLength: 24}); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('aria-label', 'Your word');
  const form = h('form', 'fp', who, syl, inp, note, lives); root.append(form);
  let S = null, turn = 0, shut = false;
  form.onsubmit = e => { e.preventDefault(); if (S?.mine && inp.value.trim()) { api.send({t: 'word', w: inp.value}); inp.value = ''; } };
  inp.oninput = () => S?.mine && api.send({t: 'type', w: inp.value.trim()});
  return {update(s) {
    if (s.turn !== turn) { turn = s.turn; inp.value = ''; if (s.mine) { inp.focus(); navigator.vibrate?.(60); } }
    S = s; const mine = s.mine && s.phase === 'turn'; form.classList.toggle('mine', mine);
    who.textContent = s.phase === 'intro' ? 'Tap the box so your keyboard is ready' : s.phase === 'boom' ? 'Boom!' : !s.lives ? `You're out. ${s.cur} has the bomb.` : mine ? 'You have the bomb! Use:' : `${s.cur} has the bomb`;
    syl.textContent = s.phase === 'turn' ? s.syl.toUpperCase() : ''; note.textContent = s.note;
    inp.placeholder = mine ? 'type a word' : 'wait for it…'; lives.textContent = s.lives ? 'Lives: ' + '♥'.repeat(s.lives) : '';
    shut = !s.lives && s.phase !== 'intro'; inp.hidden = shut;
  }, stop() {}};
}
