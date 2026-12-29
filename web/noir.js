// Shared by the two mystery games: the narrator's voice, and people drawn in code.
export function narrator(api, voice = 0) {
  let src = null, turn = 0, last = null, line = null, had = false;
  const quiet = () => { turn++; try { src?.stop(); } catch {} src = null; window.speechSynthesis?.cancel(); };
  async function talk() {
    quiet(); const mine = turn, a = api.audio(), l = line; if (!l || !a) return;
    try {
      const r = await fetch(`/voice/${l.id}?v=${voice}`); if (!r.ok) throw 0;
      const buf = await a.decodeAudioData(await r.arrayBuffer()); if (mine !== turn || !api.audio()) return;
      const s = a.createBufferSource(), low = a.createBiquadFilter(), echo = a.createDelay(), wet = a.createGain();
      s.buffer = buf; s.playbackRate.value = .92; low.type = 'lowshelf'; low.frequency.value = 200; low.gain.value = 5; echo.delayTime.value = .11; wet.gain.value = .18;
      s.connect(low).connect(a.destination); low.connect(echo).connect(wet).connect(a.destination); s.start(); src = s;
    } catch {                                   // no Mac voice: use the browser's own
      if (mine !== turn || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(l.text); u.rate = .9; u.pitch = .6; speechSynthesis.speak(u);
    }
  }
  return {
    say(l) { const on = !!api.audio(); if (had && !on) quiet(); had = on; if (l && l.id !== last) { last = l.id; line = l; talk(); } },
    stop: quiet};
}
const hash = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export const shade = (col, k) => {               // lighter (k > 0) or darker (k < 0); takes #hex or rgb()
  const c = col[0] === '#' ? [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)) : col.match(/\d+/g).map(Number);
  return `rgb(${c.map(v => Math.round(Math.max(0, Math.min(255, k < 0 ? v * (1 + k) : v + (255 - v) * k))))})`;
};
const SKIN = ['#f3c9a5', '#d99f74', '#a86f4a', '#7a4b31', '#eab68d'], HAIR = ['#2b1d18', '#7b3f1d', '#c98a3b', '#8f9197', '#4a2b55', '#b5452c'];

// A suspect's mugshot. Hat, glasses and scarf are facts of the case, so they are drawn big and plain.
export function portrait(s, px) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * 1.05);
  const g = c.getContext('2d'), k = px / 100, H = hash(s.n), skin = SKIN[H % 5], hair = HAIR[(H >>> 4) % 6], has = t => s.has.includes(t), style = (H >>> 7) % 4, wide = 1 + ((H >>> 10) % 3 - 1) * .09;
  g.scale(k, k);
  const b = g.createLinearGradient(0, 0, 0, 105); b.addColorStop(0, shade(s.c, -.25)); b.addColorStop(1, shade(s.c, -.72)); g.fillStyle = b; g.fillRect(0, 0, 100, 105);
  const glow = g.createRadialGradient(35, 25, 5, 50, 50, 70); glow.addColorStop(0, '#fff6'); glow.addColorStop(1, '#fff0'); g.fillStyle = glow; g.fillRect(0, 0, 100, 105);
  g.strokeStyle = '#0002'; g.lineWidth = 1; for (let y = 12; y < 100; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(100, y); g.stroke(); }
  const el = (x, y, a, d, col, r = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, d, r, 0, 7); g.fill(); };
  const poly = (col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.closePath(); g.fill(); };
  if (style === 1) el(50, 55, 26 * wide, 31, hair); if (style === 2) { el(27, 50, 9, 11, hair); el(73, 50, 9, 11, hair); }                    // long hair, side puffs
  g.fillStyle = shade(s.c, -.35); g.beginPath(); g.moveTo(6, 105); g.quadraticCurveTo(10, 82, 36, 78); g.lineTo(64, 78); g.quadraticCurveTo(90, 82, 94, 105); g.fill();
  poly(shade(s.c, -.55), [36, 78], [50, 104], [30, 105], [27, 82]); poly(shade(s.c, -.55), [64, 78], [50, 104], [70, 105], [73, 82]); poly('#f6efe0', [41, 77], [59, 77], [50, 97]);
  g.fillStyle = shade(skin, -.2); g.fillRect(42, 66, 16, 14); el(50, 51, 20 * wide, 24, skin); el(50 - 20 * wide, 53, 4, 6, skin); el(50 + 20 * wide, 53, 4, 6, skin);
  const sh = g.createLinearGradient(30, 0, 72, 0); sh.addColorStop(.45, '#0000'); sh.addColorStop(1, '#0004'); g.fillStyle = sh; g.beginPath(); g.ellipse(50, 51, 20 * wide, 24, 0, 0, 7); g.fill();
  g.fillStyle = hair; g.beginPath(); g.ellipse(50, 41, 21 * wide, 16, 0, Math.PI, 0); if (style === 3) g.lineTo(60, 34); g.quadraticCurveTo(50, 28, 50 - 21 * wide, 41); g.fill();
  const look = ((H >>> 13) % 3 - 1) * 1.3;
  for (const e of [-1, 1]) { el(50 + e * 8, 50, 4, 3.1, '#fff'); el(50 + e * 8 + look, 50.4, 1.8, 2.1, '#1b1420'); g.strokeStyle = hair; g.lineWidth = 2.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(50 + e * 4, 44.6 + (H >>> 15) % 3); g.lineTo(50 + e * 13, 43.4); g.stroke(); }
  el(50, 57, 2.8, 4, shade(skin, -.16)); g.strokeStyle = '#6b2b2b'; g.lineWidth = 1.8; g.beginPath(); g.arc(50, 60 + (H >>> 17) % 2 * 9, 6, (H >>> 17) % 2 ? 3.6 : .5, (H >>> 17) % 2 ? 5.8 : 2.6); g.stroke();
  if (has('glasses')) { g.strokeStyle = '#14141c'; g.lineWidth = 2.6; for (const e of [-1, 1]) { g.fillStyle = '#cfeaff66'; g.beginPath(); g.ellipse(50 + e * 9, 50, 7.4, 6.6, 0, 0, 7); g.fill(); g.stroke(); } g.beginPath(); g.moveTo(48, 49); g.lineTo(52, 49); g.moveTo(33.5, 48); g.lineTo(29, 47); g.moveTo(66.5, 48); g.lineTo(71, 47); g.stroke(); g.strokeStyle = '#fffc'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(38, 47); g.lineTo(41, 45); g.moveTo(56, 47); g.lineTo(59, 45); g.stroke(); }
  if (has('hat')) {
    const col = ['#22222c', '#5b3a22', '#33463a'][(H >>> 19) % 3], band = '#d7352b';
    if ((H >>> 21) % 2) { g.fillStyle = col; g.fillRect(34, 5, 32, 29); el(50, 34, 28, 4.6, col); el(50, 5.4, 16, 2.6, shade(col, .15)); g.fillStyle = band; g.fillRect(34, 25, 32, 5.5); }
    else { poly(col, [31, 33], [34, 15], [44, 10], [50, 14], [56, 10], [66, 15], [69, 33]); el(50, 33.5, 31, 5.4, col); g.fillStyle = band; g.fillRect(31.8, 25, 36.4, 5); }
  }
  if (has('scarf')) { const w = (y, col) => { g.strokeStyle = col; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, y); g.quadraticCurveTo(50, y + 11, 68, y); g.stroke(); }; w(75, '#d7352b'); w(79.5, '#f6efe0'); w(84, '#d7352b'); g.save(); g.translate(60, 86); g.rotate(-.1); ['#d7352b', '#f6efe0', '#d7352b', '#f6efe0'].forEach((q, i) => { g.fillStyle = q; g.fillRect(0, i * 5, 10, 5); }); g.restore(); }
  return c;
}

// A player in a trench coat. (x, y) is the feet, u the height of the whole person.
export function person(g, x, y, u, color, o = {}) {
  const T = o.t || 0, lit = o.lit ?? 1, p = u / 100, dark = q => shade(q, (lit - 1) * .86), sway = Math.sin(T * 1.3 + x) * .5;
  g.save(); g.translate(x, y); g.scale(p, p);
  const el = (a, b, c, d, f, r = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(a, b, c, d, r, 0, 7); g.fill(); };
  const poly = (f, ...q) => { g.fillStyle = f; g.beginPath(); q.forEach(v => g.lineTo(...v)); g.closePath(); g.fill(); };
  if (!o.seated) { el(0, 0, 17, 2.6, '#0007'); g.fillStyle = dark('#23232e'); g.fillRect(-8, -14, 6, 13); g.fillRect(2, -14, 6, 13); el(-6, -1, 5.6, 2.4, dark('#17171f')); el(6, -1, 5.6, 2.4, dark('#17171f')); }
  g.translate(sway, 0); const coat = dark(shade(color, -.18)), deep = dark(shade(color, -.48));
  g.fillStyle = coat; g.beginPath(); g.moveTo(-11, -65); g.quadraticCurveTo(-19, -62, -18, -42); g.lineTo(-15, -10); g.lineTo(15, -10); g.lineTo(18, -42); g.quadraticCurveTo(19, -62, 11, -65); g.fill();
  poly(deep, [-9, -65], [0, -44], [-3, -10], [2, -10], [3, -44], [9, -65]); poly(dark('#f6efe0'), [-5, -66], [5, -66], [0, -52]); poly(dark('#b52a24'), [-1.6, -63], [1.6, -63], [1.2, -50], [-1.2, -50]);
  g.fillStyle = deep; g.fillRect(-16.6, -39, 33.2, 4); g.fillStyle = dark('#e9c04c'); g.fillRect(-3, -39.6, 6, 5.2);
  g.strokeStyle = coat; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 15, -58); if (o.seated) { g.lineTo(s * 21, -40); g.lineTo(s * 8, -31); } else g.lineTo(s * 19, -32); g.stroke(); el(o.seated ? s * 6 : s * 19.4, o.seated ? -30.5 : -29, 3.4, 3.2, dark('#e9b48b')); }
  g.fillStyle = dark('#c98f67'); g.fillRect(-4, -70, 8, 7); el(0, -78, 10, 11.6, dark('#e9b48b'));
  const blink = (T + Math.abs(x)) % 3.7 < .12 ? .15 : 1, eye = Math.sin(T * .7 + x) * 1.2;
  if (o.mask) { g.fillStyle = '#111119'; g.beginPath(); g.ellipse(0, -79.5, 10.6, 3.9, 0, 0, 7); g.fill(); }
  for (const s of [-1, 1]) { el(s * 4, -79, 2.2, 1.9 * blink, dark('#ffffff')); el(s * 4 + eye * .6, -79, 1, 1.2 * blink, '#15121c'); }
  g.strokeStyle = dark('#7a2f2f'); g.lineWidth = 1.1; g.beginPath(); if (o.mask) g.arc(0, -75, 4.4, .4, 2.74); else if (o.sweat) { for (let i = -4; i <= 4; i++) g.lineTo(i, -71.6 + (i % 2 ? .7 : -.7)); } else { g.moveTo(-3, -71.6); g.lineTo(3, -71.6); } g.stroke();
  el(0, -86, 16, 2.9, dark(shade(color, -.6))); poly(dark(shade(color, -.6)), [-10, -86], [-8.6, -96], [-3, -98.4], [0, -96.8], [3, -98.4], [8.6, -96], [10, -86]); g.fillStyle = coat; g.fillRect(-9.8, -89.6, 19.6, 2.6);
  for (let i = 0; i < (o.sweat || 0); i++) { const q = (T * .7 + i * .37) % 1; g.globalAlpha = 1 - q; el((i % 2 ? 1 : -1) * (10 + i * 1.4), -84 + q * 22, 1.2, 2, '#9fdcff'); } g.globalAlpha = 1;
  if (o.mask) { el(25, -14, 11, 12, dark('#c9a86a')); g.fillStyle = dark('#8f7340'); g.fillRect(21, -28, 8, 4); g.fillStyle = dark('#4c3b1c'); g.font = '900 12px system-ui'; g.textAlign = 'center'; g.fillText('$', 25, -10); }
  g.restore();
}
