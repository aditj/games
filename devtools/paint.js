// Paint pretend people (tests/bodies.mjs joints) well enough for the real pose model to find them.
const LOOKS = [['#a33b32', '#2b3a5a', '#d8a27c', '#3a2418'], ['#2f6fa3', '#3b3b40', '#8d5a3c', '#15100c'], ['#4b8a4a', '#5a4a3a', '#e3b591', '#7a5230'], ['#c9b25a', '#27313a', '#a9714d', '#221812']];
function paintRoom(g, W, H, light = 1) {
  const b = g.createLinearGradient(0, 0, 0, H); b.addColorStop(0, '#cfc7bb'); b.addColorStop(.72, '#b7ab9b'); b.addColorStop(.721, '#8a6b4d'); b.addColorStop(1, '#6d523a'); g.fillStyle = b; g.fillRect(0, 0, W, H);
  g.fillStyle = '#7d8f86'; g.fillRect(W * .04, H * .5, W * .2, H * .26); g.fillStyle = '#5c4634'; g.fillRect(W * .8, H * .2, W * .13, H * .53); g.fillStyle = '#e9e2cf'; g.fillRect(W * .32, H * .1, W * .14, H * .2);
}
function paintPerson(g, W, H, p, i) {            // p is mirrored, as the games see it; the camera sees it the other way round
  const [shirt, legs, skin, hair] = LOOKS[i % 4], at = q => [W - q.x * H, q.y * H], S = Math.hypot((p.ls.x + p.rs.x - p.lh.x - p.rh.x) / 2, (p.ls.y + p.rs.y - p.lh.y - p.rh.y) / 2) * H, F = Math.max(S, Math.abs(p.ls.x - p.rs.x) * H * 1.3);
  const limb = (a, d, w0, w1, col) => { const [x0, y0] = at(a), [x1, y1] = at(d), n = Math.atan2(y1 - y0, x1 - x0) + 1.571, c = Math.cos(n), s = Math.sin(n), G = g.createLinearGradient(x0 - c * w0 * F, y0 - s * w0 * F, x0 + c * w0 * F, y0 + s * w0 * F); G.addColorStop(0, '#0004'); G.addColorStop(.4, '#fff2'); G.addColorStop(1, '#0005');
    for (const f of [col, G]) { g.fillStyle = f; g.beginPath(); g.moveTo(x0 + c * w0 * F, y0 + s * w0 * F); g.lineTo(x1 + c * w1 * F, y1 + s * w1 * F); g.arc(x1, y1, w1 * F, n, n + 3.142, true); g.lineTo(x0 - c * w0 * F, y0 - s * w0 * F); g.arc(x0, y0, w0 * F, n + 3.142, n, true); g.fill(); } };
  g.fillStyle = '#0003'; { const [x, y] = at({x: (p.la.x + p.ra.x) / 2, y: Math.max(p.la.y, p.ra.y) + .02}); g.beginPath(); g.ellipse(x, y, F * .6, F * .1, 0, 0, 7); g.fill(); }
  for (const s of 'lr') { limb(p[s + 'h'], p[s + 'k'], .17, .115, legs); limb(p[s + 'k'], p[s + 'a'], .115, .07, legs); const [x, y] = at(p[s + 'a']); g.fillStyle = '#e8e8e8'; g.beginPath(); g.ellipse(x + (s === 'l' ? 1 : -1) * F * .05, y + F * .08, F * .14, F * .075, 0, 0, 7); g.fill(); }
  const head = () => { const [x, y] = at(p.n), m = {x: (p.ls.x + p.rs.x) / 2, y: (p.ls.y + p.rs.y) / 2}; limb(m, p.n, .11, .1, skin); g.fillStyle = hair; g.beginPath(); g.ellipse(x, y - F * .1, F * .215, F * .26, 0, 0, 7); g.fill(); g.fillStyle = skin; g.beginPath(); g.ellipse(x, y - F * .03, F * .18, F * .235, 0, 0, 7); g.fill();
    for (const e of [-1, 1]) { g.fillStyle = skin; g.beginPath(); g.ellipse(x + e * F * .185, y - F * .03, F * .03, F * .055, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + e * F * .075, y - F * .06, F * .038, F * .02, 0, 0, 7); g.fill(); g.fillStyle = '#20140c'; g.beginPath(); g.arc(x + e * F * .075, y - F * .06, F * .018, 0, 7); g.fill(); g.fillRect(x + e * F * .075 - F * .045, y - F * .11, F * .09, F * .016); }
    g.fillStyle = '#0003'; g.beginPath(); g.ellipse(x, y + F * .01, F * .025, F * .035, 0, 0, 7); g.fill(); g.fillStyle = '#9c4a44'; g.beginPath(); g.ellipse(x, y + F * .09, F * .06, F * .018, 0, 0, 7); g.fill(); };
  const body = () => { g.fillStyle = g.strokeStyle = shirt; g.lineWidth = F * .2; g.lineJoin = 'round'; g.beginPath(); for (const k of ['ls', 'rs', 'rh', 'lh']) g.lineTo(...at(p[k])); g.closePath(); g.stroke(); g.fill(); const [a] = at(p.rs), [b] = at(p.ls), G = g.createLinearGradient(a, 0, b, 0); G.addColorStop(0, '#0003'); G.addColorStop(.35, '#fff1'); G.addColorStop(1, '#0003'); g.fillStyle = G; g.fill(); };
  body(); head();
  for (const s of 'lr') { limb(p[s + 's'], p[s + 'e'], .115, .08, shirt); limb(p[s + 'e'], p[s + 'w'], .075, .05, skin); const [x, y] = at(p[s + 'w']), [ex, ey] = at(p[s + 'e']), a = Math.atan2(y - ey, x - ex); g.fillStyle = skin; g.beginPath(); g.ellipse(x + Math.cos(a) * F * .09, y + Math.sin(a) * F * .09, F * .12, F * .065, a, 0, 7); g.fill(); }
}
function paintNoise(g, W, H, light, seed) {      // a dim, grainy webcam
  if (light < 1) { g.fillStyle = `rgba(8,8,16,${1 - light})`; g.fillRect(0, 0, W, H); }
}
