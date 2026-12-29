/* fx.js: the shared effects kit. Everything is drawn in code and costs nothing until you use it.

   NUMBERS   clamp lerp ease.{out,inOut,back,elastic}(0..1)   follow(now, want, speed, dt) smooth chase, same at any frame rate
   COLOUR    mix('#a00', '#fff', .3)   alpha('#a00', .5)
   LAYERS    const back = layer((g, W, H) => {...paint once...});  back(g, W, H, key)   key: repaint when it changes
             grain(g, W, H, .06) paper or film noise   halftone(g, W, H, ...)   vignette(g, W, H, .6)   use them inside a layer
   LIGHT     glow(g, x, y, radius, '#ffd34d', .8)   a cheap soft light (a cached picture, not a blur)
   PARTICLES const p = particles(300);  p.emit({x, y, n: 20, color: ['#f00', '#ff0'], speed: 300, life: 1, size: 8, gravity: 900,
             shape: 'dot|spark|paper|smoke|star|snow', angle, spread, drag, grow});  p.draw(g, dt)
   SHAKE     const s = shaker(calm);  s.hit(14);  s.apply(g, dt)   (translate, inside your own save/restore)
   PEOPLE    pal(g, x, y, r, colour, {yaw, mood, hat, t, seed, walk, wave, talk, look, lean, squash})   everyone's penguin. x, y is the ground
             under its feet and it stands about 2.2 r tall. yaw 1.57 faces us, 0 faces right.
             mood: ok happy scared angry sad sly sleepy dizzy wow out     hat: fedora beret helmet guard thief crown party scarf hardhat sleuth medic jester none
             badge(colour, px, {mood, hat})  the same penguin's head as a small still <canvas>
   MOMENTS   banner(root, 'BOOM!', {sub, color, ink, ms, tilt})   confetti(root, {colors, n})   flash(root, '#fff', .6)   count(el, 1200)
   CLOCK     const c = dial('clock');  root.append(c.el);  c.set(seconds or null, hotAt)   a round countdown: number inside a shrinking ring
             colours from CSS: --ring --back --hot, size from font-size
   PHONES    press(root)   every button in here squashes when touched. No loops running.
   SOUND     const s = sfx(api);  s.boom() pop() ding() win() lose() whoosh() tick(hot) stamp() splash() gong() coin() heart() riser() page() thud()
   SHADER    const sky = shader(canvas, fragmentBody, scale);  sky?.(time, {uName: 1, uPos: [x, y]})   null when WebGL is missing, so keep a
             CSS background behind it. The body gets `uv` (0..1, y up), `R` (pixels), `T` (seconds), hash() noise() fbm() and sets `col` (vec3).
   All of it respects prefers-reduced-motion. */
import {h, css} from '/lib.js';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;

// ---- numbers and colour ----
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const follow = (now, want, speed, dt) => now + (want - now) * (1 - Math.exp(-speed * dt));
export const ease = {
  out: t => 1 - (1 - clamp(t)) ** 3, inOut: t => (t = clamp(t)) < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => { t = clamp(t) - 1; return 1 + 2.7 * t ** 3 + 1.7 * t ** 2; },
  elastic: t => (t = clamp(t)) === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - .75) * TAU / 3) + 1,
};
const memo = new Map();
const rgb = c => { let v = memo.get(c); if (!v) { const s = c.length === 4 ? c.replace(/[^#]/g, '$&$&') : c; v = [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) || 0); memo.set(c, v); } return v; };
export const mix = (a, b, t) => { const k = a + b + t; let v = memo.get(k); if (!v) { const x = rgb(a), y = rgb(b); v = '#' + x.map((n, i) => Math.round(lerp(n, y[i], t)).toString(16).padStart(2, '0')).join(''); if (memo.size > 3000) memo.clear(); memo.set(k, v); } return v; };
export const alpha = (c, a) => `rgba(${rgb(c)},${a})`;

// ---- pictures painted once ----
const sheet = (w, t) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(t)); return c; };
export function layer(draw) {
  let c = null, was = '';
  return (g, W, H, key = '') => {
    const m = g.getTransform(), d = Math.hypot(m.a, m.b) || 1, now = [W, H, d, key].join();
    if (now !== was) { was = now; c = sheet(W * d, H * d); const q = c.getContext('2d'); q.scale(d, d); draw(q, W, H); }
    g.drawImage(c, 0, 0, W, H);
  };
}
let noiseTile = null;
export function grain(g, W, H, a = .06) {
  if (!noiseTile) { noiseTile = sheet(256, 256); const q = noiseTile.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); }
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(noiseTile, 'repeat'); g.fillRect(0, 0, W, H); g.restore();
}
export function halftone(g, W, H, {color = '#000', gap = 16, from = 0, to = 1, a = .12, size = .7} = {}) {   // dots that grow from one edge to the other
  g.save(); g.fillStyle = color; g.globalAlpha = a; g.beginPath();
  for (let y = 0, r = 0; y < H + gap; y += gap * .866, r++) { const s = clamp(lerp(from, to, y / H)) * gap * size; if (s > .3) for (let x = r % 2 * gap / 2; x < W + gap; x += gap) { g.moveTo(x + s, y); g.arc(x, y, s, 0, TAU); } }
  g.fill(); g.restore();
}
export function vignette(g, W, H, a = .6, color = '#000000') {
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.hypot(W, H) * .56);
  v.addColorStop(0, alpha(color, 0)); v.addColorStop(1, alpha(color, a)); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
const lights = new Map();
function light(color) {
  let c = lights.get(color); if (c) return c;
  c = sheet(128, 128); const q = c.getContext('2d'), v = q.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [s, a] of [[0, 1], [.2, .62], [.45, .24], [.7, .07], [1, 0]]) v.addColorStop(s, alpha(color, a));
  q.fillStyle = v; q.fillRect(0, 0, 128, 128); lights.set(color, c); return c;
}
export function glow(g, x, y, r, color = '#ffd34d', a = 1, add = true) {
  if (a <= 0 || r <= 0) return; const was = g.globalCompositeOperation, wa = g.globalAlpha;
  if (add) g.globalCompositeOperation = 'lighter'; g.globalAlpha = wa * Math.min(1, a); g.drawImage(light(color), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = was; g.globalAlpha = wa;
}

// ---- particles and shake ----
export function star(g, x, y, r, n = 5, inner = .45, turn = -1.571) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = turn + i * Math.PI / n, d = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); }
export function particles(cap = 300) {
  if (calm) cap = Math.min(cap, 60); let all = [];
  return {
    get size() { return all.length; }, clear() { all = []; },
    emit({x = 0, y = 0, n = 10, color = '#ffffff', speed = 200, angle = 0, spread = TAU, life = 1, size = 6, gravity = 0, drag = 1.6, shape = 'dot', grow = 0, wide = 0, tall = 0}) {
      const cs = [].concat(color);
      for (let i = 0; i < n; i++) {
        if (all.length >= cap) all.shift(); const a = angle + (Math.random() - .5) * spread, v = speed * (.35 + Math.random() * .75);
        all.push({x: x + (Math.random() - .5) * wide, y: y + (Math.random() - .5) * tall, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * (.6 + Math.random() * .6), s: size * (.55 + Math.random() * .8), c: cs[Math.random() * cs.length | 0], g: gravity, d: drag, k: shape, r: Math.random() * TAU, w: (Math.random() - .5) * 12, grow});
      }
    },
    draw(g, dt) {
      if (!all.length) return; all = all.filter(p => (p.t += dt) < p.life); const base = g.globalAlpha;
      for (const p of all) {
        const f = 1 - p.t / p.life, k = Math.exp(-p.d * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; const s = p.s * (1 + p.grow * (1 - f));
        g.globalAlpha = base * Math.min(1, f * 2.2);
        if (p.k === 'smoke') { g.globalAlpha = base * f * .55; g.drawImage(light(p.c), p.x - s * 1.7, p.y - s * 1.7, s * 3.4, s * 3.4); }
        else if (p.k === 'spark') { g.strokeStyle = p.c; g.lineWidth = s * .45 * f + .5; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); g.stroke(); }
        else if (p.k === 'paper') { g.fillStyle = p.c; const c = Math.cos(p.r) * s, q = Math.sin(p.r) * s, u = Math.cos(p.r * 1.7) * .5; g.beginPath(); g.moveTo(p.x + c, p.y + q); g.lineTo(p.x - q * u, p.y + c * u); g.lineTo(p.x - c, p.y - q); g.lineTo(p.x + q * u, p.y - c * u); g.fill(); }
        else if (p.k === 'star') { g.fillStyle = p.c; star(g, p.x, p.y, s * (.4 + f * .6), 5, .45, p.r); g.fill(); }
        else if (p.k === 'snow') { g.globalAlpha = base * Math.min(1, f * 3, p.t * 3) * .8; g.fillStyle = p.c; g.beginPath(); g.arc(p.x + Math.sin(p.t * 1.6 + p.r) * s * 2, p.y, s, 0, TAU); g.fill(); }
        else { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, Math.max(0, s * (.3 + f * .7)), 0, TAU); g.fill(); }
      }
      g.globalAlpha = base;
    }};
}
export function shaker(still = calm) {
  let v = 0, t = 0;
  return {hit(n) { v = Math.max(v, n); }, get now() { return v; }, apply(g, dt) { t += dt; v *= Math.exp(-6 * dt); if (still || v < .2) return; g.translate(Math.sin(t * 71) * v, Math.cos(t * 83) * v); g.rotate(Math.sin(t * 57) * v * .0007); }};
}

// ---- everyone's penguin ----
const INK = '#17212b';
function hatOn(g, hat, c, f, sx) {               // drawn in body units; (0,0) is the top of the head, f how much it faces us
  const E = (x, y, a, b, col, r = 0) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); };
  const P = (col, ...p) => { g.fillStyle = col; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
  if (hat === 'fedora') { E(0, .2, 1.12, .24, '#16110f'); g.fillStyle = '#2a2220'; g.beginPath(); g.moveTo(-.66, .18); g.quadraticCurveTo(-.66, -.5, -.34, -.52); g.quadraticCurveTo(0, -.36, .34, -.52); g.quadraticCurveTo(.66, -.5, .66, .18); g.fill(); P(c, [-.66, .16], [-.655, -.06], [.655, -.06], [.66, .16]); E(0, .22, 1.08, .13, '#2a2220'); }
  else if (hat === 'beret') { E(.12, .02, .86, .3, mix(c, '#1a0c14', .62), -.12); E(.06, -.05, .7, .2, mix(c, '#1a0c14', .42), -.12); E(.16, -.3, .06, .13, '#1a0c14', .3); }
  else if (hat === 'guard') { g.fillStyle = '#1f3566'; g.beginPath(); g.moveTo(-.72, .22); g.quadraticCurveTo(-1, -.42, 0, -.5); g.quadraticCurveTo(1, -.42, .72, .22); g.fill(); g.fillStyle = '#101c3a'; g.fillRect(-.72, .06, 1.44, .2); if (f > -.2) { E(sx * .5, .3, .62, .13, '#0a1226'); g.fillStyle = '#ffd34d'; star(g, sx * .5, -.14, .2); g.fill(); } }
  else if (hat === 'crown') { P('#ffc21a', [-.6, .22], [-.72, -.5], [-.32, -.14], [0, -.66], [.32, -.14], [.72, -.5], [.6, .22]); P('#e08a00', [-.6, .22], [-.62, .06], [.62, .06], [.6, .22]); for (const x of [-.72, 0, .72]) E(x, x ? -.52 : -.68, .1, .1, '#fff3c0'); E(0, -.05, .12, .14, '#ff4d4d'); }
  else if (hat === 'party') { P('#ff4d6d', [-.42, .2], [0, -.95], [.42, .2]); P('#ffd34d', [-.3, -.1], [-.18, -.42], [.28, -.24], [.36, .04]); E(0, -.97, .15, .15, '#ffffff'); }
  else if (hat === 'sleuth') { g.fillStyle = '#a5763f'; g.beginPath(); g.arc(0, .16, .76, Math.PI, 0); g.fill(); g.strokeStyle = '#6d4a22'; g.lineWidth = .05; g.beginPath(); for (const x of [-.4, 0, .4]) { g.moveTo(x, -.5); g.lineTo(x, .16); } g.moveTo(-.7, -.1); g.lineTo(.7, -.1); g.stroke(); E(0, .2, 1.02, .15, '#8a5f2f'); E(0, -.62, .2, .1, '#6d4a22'); E(-.72, .3, .17, .32, '#8a5f2f', .3); E(.72, .3, .17, .32, '#8a5f2f', -.3); }
  else if (hat === 'medic') { g.fillStyle = '#2fb7a6'; g.beginPath(); g.moveTo(-.76, .24); g.quadraticCurveTo(-.86, -.48, 0, -.5); g.quadraticCurveTo(.86, -.48, .76, .24); g.fill(); g.fillStyle = '#1d8c80'; g.fillRect(-.76, .1, 1.52, .15); E(sx * .4, -.02, .24, .24, '#e9f4f6'); E(sx * .4, -.02, .15, .15, '#9fc3cc'); }
  else if (hat === 'jester') { P('#8a4fd0', [-.7, .24], [-1.15, -.2], [-.62, -.72], [-.05, -.12], [0, .24]); P('#ffc21a', [.7, .24], [1.15, -.2], [.62, -.72], [.05, -.12], [0, .24]); P('#e23b5a', [-.34, .1], [0, -.95], [.34, .1]); for (const [x, y] of [[-1.15, -.18], [1.15, -.18], [0, -.97]]) E(x, y, .12, .12, '#fff3c0'); g.fillStyle = '#fff3c0'; g.fillRect(-.72, .1, 1.44, .14); }
  else if (hat === 'hardhat') { g.fillStyle = '#ffb31a'; g.beginPath(); g.arc(0, .2, .8, Math.PI, 0); g.fill(); g.fillStyle = '#e08a00'; g.fillRect(-.14, -.66, .28, .8); E(0, .22, 1, .15, '#ffc94d'); }
}
export function pal(g, x, y, r, color, o = {}) {
  const {yaw = 1.571, mood = 'ok', hat = '', t = 0, seed = 0, walk = 0, wave = 0, talk = 0, look = [0, 0], lean = 0, squash = 0, ground = true, a = 1, bust = false} = o;
  const out = mood === 'out', body = out ? mix(color, '#5b6670', .7) : color, dark = mix(body, INK, .34), deep = mix(body, INK, .62), lite = mix(body, '#ffffff', .38);
  const f = Math.sin(yaw), side = Math.cos(yaw), was = g.globalAlpha, step = Math.sin(walk);
  const E = (px, py, rx, ry, c, rot = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(px, py, Math.max(.001, rx), Math.max(.001, ry), rot, 0, TAU); g.fill(); };
  g.save(); g.translate(x, y); g.scale(r, r); g.globalAlpha = was * a;
  if (ground) { g.globalAlpha = was * a * .28; E(.1, .02, 1.12, .34, '#04202e'); g.globalAlpha = was * a; }
  g.rotate(lean + step * .05); g.scale(1 + squash, 1 - squash); g.lineJoin = g.lineCap = 'round';
  if (!bust) for (const s of [-1, 1]) { const fx = s * .42 * Math.max(.45, Math.abs(f)) + side * .16, up = Math.max(0, step * s) * .18; E(fx, -.05 - up, .36, .17, '#d96a12'); E(fx + side * .05, -.09 - up, .32, .13, '#ff9d2e'); }
  const flip = s => { const lift = s > 0 ? wave : mood === 'scared' || mood === 'wow' ? .9 : 0, sw = walk ? Math.sin(walk + s) * .16 : 0, flap = lift ? 2.3 * lift + Math.sin(t * 9 + s) * .3 : .12 + sw; g.save(); g.translate(s * .8 * Math.max(.35, Math.abs(f)) - side * .1, -1.2); g.rotate(-s * flap); E(s * .16, .42, .2, .56, deep, -s * .2); E(s * .13, .4, .15, .5, dark, -s * .2); g.restore(); };
  flip(-1); flip(1);
  const shape = () => { g.beginPath(); g.moveTo(0, -2.16); g.bezierCurveTo(.72, -2.16, .82, -1.62, .9, -1.05); g.bezierCurveTo(1.06, -.32, .7, 0, 0, 0); g.bezierCurveTo(-.7, 0, -1.06, -.32, -.9, -1.05); g.bezierCurveTo(-.82, -1.62, -.72, -2.16, 0, -2.16); g.closePath(); };
  shape(); g.lineWidth = .13; g.strokeStyle = deep; g.stroke();
  const v = g.createRadialGradient(-.38, -1.62, .1, -.1, -1, 1.5); v.addColorStop(0, lite); v.addColorStop(.38, body); v.addColorStop(1, dark); g.fillStyle = v; g.fill();
  g.save(); shape(); g.clip();
  if (f > -.55) {                                // white front, sliding round the body as it turns
    const w = clamp(.45 + f * .55, .12, 1), bx = side * .62;
    E(bx, -.62, .68 * w, .74, '#dfe9ee'); E(bx - .04, -.68, .62 * w, .7, '#ffffff');
    if (f > -.3) { E(bx * 1.05 - .27 * w, -1.5, .36 * w, .4, '#ffffff'); E(bx * 1.05 + .27 * w, -1.5, .36 * w, .4, '#ffffff'); }
  }
  g.globalAlpha = was * a * .3; E(.95, -.7, .34, 1.1, deep, .1); g.globalAlpha = was * a; g.restore();
  g.globalAlpha = was * a * .5; E(-.44, -1.86, .17, .1, '#ffffff', -.7); g.globalAlpha = was * a;
  if (hat === 'scarf') { g.lineWidth = .24; g.strokeStyle = '#fff6e0'; g.beginPath(); g.ellipse(0, -1.12, .82, .2, 0, .1, Math.PI - .1); g.stroke(); g.lineWidth = .24; g.beginPath(); g.moveTo(.42 + side * .1, -1); g.lineTo(.52, -.62); g.stroke(); }
  if (hat === 'fedora' && f > 0) { const q = side * .6; g.fillStyle = '#231c1a'; g.beginPath(); g.moveTo(-.78, -1); g.lineTo(q, -.45); g.lineTo(.78, -1); g.lineTo(.92, -.45); g.lineTo(.55, 0); g.lineTo(-.55, 0); g.lineTo(-.92, -.45); g.fill(); g.fillStyle = mix(color, '#000000', .25); g.beginPath(); g.moveTo(q - .1, -1); g.lineTo(q + .1, -1); g.lineTo(q + .14, -.6); g.lineTo(q, -.45); g.lineTo(q - .14, -.6); g.fill(); }
  if (hat === 'thief') { g.save(); shape(); g.clip(); g.fillStyle = '#131722'; g.fillRect(-1, -1.72, 2, .42); g.restore(); }
  // face
  const blink = mood !== 'wow' && mood !== 'scared' && (t + seed * 1.7) % 3.9 < .12, big = mood === 'scared' || mood === 'wow' ? 1.25 : 1;
  for (const s of [-1, 1]) {
    const q = yaw - s * .4, vis = Math.sin(q); if (vis < .08) continue; const ex = Math.cos(q) * .74, ey = -1.52, ew = .2 * big * Math.min(1, vis + .25), eh = .23 * big;
    if (out || mood === 'dizzy') { g.strokeStyle = INK; g.lineWidth = .08; g.beginPath(); g.moveTo(ex - .12, ey - .12); g.lineTo(ex + .12, ey + .12); g.moveTo(ex + .12, ey - .12); g.lineTo(ex - .12, ey + .12); g.stroke(); continue; }
    if (blink || mood === 'sleepy') { g.strokeStyle = INK; g.lineWidth = .075; g.beginPath(); g.arc(ex, ey - .04, .15, .3, Math.PI - .3); g.stroke(); continue; }
    if (mood === 'happy') { g.strokeStyle = INK; g.lineWidth = .1; g.beginPath(); g.arc(ex, ey + .07, .15, Math.PI + .25, -.25); g.stroke(); continue; }
    E(ex, ey, ew + .035, eh + .035, alpha(INK, .35)); E(ex, ey, ew, eh, '#ffffff'); const px = ex + look[0] * .08 + side * .06, py = ey + look[1] * .08 + .01, pr = mood === 'scared' ? .075 : .125;
    E(px, py, pr * Math.min(1, vis + .3), pr * 1.12, INK); E(px - .04, py - .05, .04, .045, '#ffffff');
    if (mood === 'angry' || mood === 'sly' || mood === 'sad') { const tilt = mood === 'sad' ? -s : s; g.strokeStyle = deep; g.lineWidth = .11; g.beginPath(); g.moveTo(ex - .2, ey - .2 - tilt * -.1 * (mood === 'sly' ? .3 : 1)); g.lineTo(ex + .2, ey - .2 + tilt * -.1 * (mood === 'sly' ? .3 : 1)); g.stroke(); }
  }
  if (f > -.35) {                                // beak
    const bx = side * .86, open = clamp(talk || (mood === 'scared' || mood === 'wow' ? .7 : mood === 'happy' ? .5 : 0)), w = .2 + Math.abs(side) * .06, tip = side * .3;
    if (open > .05) { g.fillStyle = '#7a1f16'; g.beginPath(); g.moveTo(bx - w, -1.28); g.quadraticCurveTo(bx + tip * .8, -1.12 + open * .42, bx + w, -1.28); g.fill(); g.fillStyle = '#d96a12'; g.beginPath(); g.moveTo(bx - w * .8, -1.2 + open * .1); g.quadraticCurveTo(bx + tip * .9, -1.02 + open * .42, bx + w * .8, -1.2 + open * .1); g.quadraticCurveTo(bx + tip * .7, -1.1 + open * .3, bx - w * .8, -1.2 + open * .1); g.fill(); }
    g.fillStyle = '#ff9d2e'; g.beginPath(); g.moveTo(bx - w, -1.29); g.quadraticCurveTo(bx, -1.5, bx + w, -1.29); g.quadraticCurveTo(bx + tip * .9, -1.1, bx + tip * 1.1, -1.12); g.quadraticCurveTo(bx + tip * .4, -1.1, bx - w, -1.29); g.fill();
    g.globalAlpha = was * a * .55; E(bx - .05 + tip * .2, -1.33, .08, .03, '#ffe0a8'); g.globalAlpha = was * a * .5; if (f > .2 && !out) for (const s of [-1, 1]) E(side * .62 + s * .42 * f, -1.24, .12, .08, '#ff8f9d'); g.globalAlpha = was * a;
  }
  if (hat && hat !== 'scarf' && hat !== 'thief' && hat !== 'helmet') { g.save(); g.translate(side * .08, -2.1); g.rotate(side * .06); hatOn(g, hat, color, f, side); g.restore(); }
  if (hat === 'thief') { g.save(); shape(); g.clip(); g.fillStyle = '#131722'; g.fillRect(-1, -2.3, 2, .42); g.fillStyle = '#2a3145'; g.fillRect(-1, -1.93, 2, .07); g.restore(); }
  if (hat === 'helmet') { g.lineWidth = .14; g.strokeStyle = '#f3e9d2'; g.beginPath(); g.ellipse(0, -1.5, 1.02, .98, 0, 0, TAU); g.stroke(); g.globalAlpha = was * a * .16; E(0, -1.5, 1, .95, '#bfefff'); g.globalAlpha = was * a * .7; g.lineWidth = .09; g.strokeStyle = '#ffffff'; g.beginPath(); g.ellipse(0, -1.5, .82, .78, 0, 3.5, 4.4); g.stroke(); }
  g.restore();
}
export function badge(color, px = 48, o = {}) {   // a still portrait for lists; crisp on any screen
  const d = 2, c = sheet(px * d, px * d), g = c.getContext('2d'), tall = o.hat && o.hat !== 'thief' && o.hat !== 'scarf' && o.hat !== 'helmet'; g.scale(d, d); g.beginPath(); g.arc(px / 2, px / 2, px / 2, 0, TAU); g.clip();
  const v = g.createLinearGradient(0, 0, 0, px); v.addColorStop(0, mix(color, '#ffffff', .72)); v.addColorStop(1, mix(color, '#ffffff', .4)); if (!o.clear) { g.fillStyle = v; g.fillRect(0, 0, px, px); }
  const r = px * (tall ? .35 : .41); pal(g, px / 2, px * (tall ? 1.17 : 1.15), r, color, {t: 1, ground: false, bust: true, ...o}); c.className = 'pal'; return c;
}

export function figure(color, o = {}) {              // a whole standing penguin for a podium; size it with CSS
  const c = sheet(320, 400), g = c.getContext('2d'); pal(g, 160, 375, 118, color, {t: 1, mood: 'happy', ...o}); c.className = 'pg'; return c;
}

// ---- big moments (DOM, so they sit above any canvas) ----
css('fx', `
.fx-banner { position:absolute; left:4vw; right:4vw; top:34vh; text-align:center; pointer-events:none; z-index:6; font-weight:900; font-size:9vw; line-height:1; color:var(--fx-c); -webkit-text-stroke:.9vw var(--fx-i); paint-order:stroke fill; animation:fx-in var(--fx-ms) both }
.fx-banner small { display:block; font-size:2.6vw; line-height:1.2; margin-top:1.4vh; -webkit-text-stroke:.55vw var(--fx-i); paint-order:stroke fill }
@keyframes fx-in { 0% { transform:scale(2.4) rotate(calc(var(--fx-r)*3)); opacity:0 } 9% { transform:scale(.93) rotate(var(--fx-r)); opacity:1 } 14% { transform:scale(1.03) rotate(var(--fx-r)) } 18%,86% { transform:rotate(var(--fx-r)); opacity:1 } 100% { transform:translateY(-6vh) rotate(var(--fx-r)); opacity:0 } }
.fx-flash { position:absolute; inset:0; pointer-events:none; z-index:7 }
.fx-confetti { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; z-index:8 }
canvas.pal { display:block; width:100%; height:100%; border-radius:50% }
@media (prefers-reduced-motion:reduce) { .fx-banner { animation:fx-soft var(--fx-ms) both } @keyframes fx-soft { 0%,100% { opacity:0 } 12%,86% { opacity:1 } } }`);
export function banner(root, text, {sub = '', color = '#ffffff', ink = '#17212b', ms = 1800, tilt = -3} = {}) {
  root.querySelector(':scope > .fx-banner')?.remove(); const e = h('div', 'fx-banner', text, sub && h('small', '', sub));
  for (const [k, v] of [['c', color], ['i', ink], ['ms', ms + 'ms'], ['r', tilt + 'deg']]) e.style.setProperty('--fx-' + k, v); root.append(e); setTimeout(() => e.remove(), ms); return e;
}
export function flash(root, color = '#ffffff', a = .7, ms = 420) { const e = h('div', 'fx-flash'); e.style.background = color; root.append(e); const k = e.animate([{opacity: calm ? a * .3 : a}, {opacity: 0}], {duration: ms, easing: 'ease-out', fill: 'forwards'}); k.onfinish = () => e.remove(); }
export function confetti(root, {colors = ['#ff4d4d', '#ffd34d', '#20b15a', '#2f7de1', '#ff7ac8'], n = 170, ms = 5200} = {}) {
  if (calm) return () => {}; const c = h('canvas', 'fx-confetti'), g = c.getContext('2d'), p = particles(n); root.append(c); const W = c.width = root.clientWidth || innerWidth, H = c.height = root.clientHeight || innerHeight, u = H / 900;
  for (const s of [0, 1]) p.emit({x: s ? W : 0, y: H * .72, n: n / 2, color: colors, shape: 'paper', angle: s ? -2.2 : -.94, spread: .75, speed: 1500 * u, gravity: 620 * u, drag: 1.25, life: 4.4, size: 11 * u});
  let on = true, was = performance.now(); const t0 = was, end = () => { on = false; c.remove(); };
  requestAnimationFrame(function f(now) { if (!on) return; if (now - t0 > ms || !p.size) return end(); g.clearRect(0, 0, W, H); p.draw(g, Math.min(.05, (now - was) / 1000)); was = now; requestAnimationFrame(f); }); return end;
}
export function count(el, to, ms = 700) {        // roll a number up or down
  const from = +el.textContent.replace(/[^\d.-]/g, '') || 0; if (from === to) return; if (calm) { el.textContent = to; return; } const t0 = performance.now(), key = el._count = {};
  const f = now => { if (el._count !== key) return; const k = ease.out((now - t0) / ms); el.textContent = Math.round(lerp(from, to, k)); if (k < 1) requestAnimationFrame(f); }; f(t0); requestAnimationFrame(f);
}
export function press(root) {
  root.addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (b && !b.disabled) b.animate(calm ? [{opacity: .6}, {opacity: 1}] : [{transform: 'scale(.93)', filter: 'brightness(1.25)'}, {transform: 'scale(1.03)', offset: .6}, {transform: 'none', filter: 'none'}], {duration: 260, easing: 'ease-out'}); }, {passive: true});
}

css('dial', `.fx-dial { display:inline-grid; place-items:center; width:1.9em; height:1.9em; border-radius:50%; background:conic-gradient(var(--ring,#ffd34d) calc(var(--p,1)*360deg),#0000 0) , var(--back,#0008); font-weight:900; font-variant-numeric:tabular-nums; line-height:1; position:relative; transition:--p 1s linear }
.fx-dial>span { display:grid; place-items:center; width:1.58em; height:1.58em; border-radius:50%; background:var(--back,#111) } .fx-dial.long>span { font-size:.74em; width:2.13em; height:2.13em }
.fx-dial.hot { --ring:var(--hot,#ff4d4d); --back:#d8262f !important; color:#fff }
@property --p { syntax:'<number>'; inherits:true; initial-value:1 }`);
export function dial(cls = '') {
  const n = h('span'), el = h('div', 'fx-dial ' + cls, n); let max = 0, was = null; el.hidden = true;
  return {el, set(v, hot = 10) {
    if (v === null || v === undefined || v === '') { el.hidden = true; was = null; return; } if (v === was) return; if (was === null || v > was + 1) { max = v; el.style.transition = 'none'; el.style.setProperty('--p', 1); el.offsetWidth; el.style.transition = ''; }
    el.hidden = false; n.textContent = v; el.classList.toggle('long', v > 99); el.style.setProperty('--p', max ? Math.max(0, (v - 1) / max) : 0); el.classList.toggle('hot', v <= hot); if (v <= hot && was !== null && !calm) n.animate([{transform: 'scale(1.35)'}, {transform: 'none'}], {duration: 320, easing: 'ease-out'}); was = v;
  }};
}

// ---- sound, built on the big screen's tone(from, to, seconds, wave, volume, delay) and hiss(seconds, volume, cutoff) ----
export function sfx({tone = () => {}, hiss = () => {}} = {}) {
  const chord = (fs, len, type, vol, gap = 0) => fs.forEach((f, i) => tone(f, f, len, type, vol, i * gap));
  return {
    boom() { hiss(1.5, .9, 420); hiss(.25, .7, 3200); tone(150, 26, 1.1, 'sawtooth', .28); tone(62, 24, 1.5, 'sine', .4); },
    thud() { hiss(.18, .5, 380); tone(120, 42, .22, 'sine', .4); }, stamp() { hiss(.09, .7, 1400); tone(170, 55, .16, 'square', .16); },
    pop() { tone(320, 900, .08, 'sine', .22); }, ding() { chord([1047, 1568], .5, 'sine', .16, .07); tone(2093, 2093, .7, 'sine', .05, .12); },
    win() { chord([523, 659, 784, 1047], .34, 'triangle', .2, .1); chord([523, 659, 784], 1, 'sine', .1); tone(1047, 1047, .9, 'triangle', .16, .4); }, lose() { [392, 370, 349].forEach((f, i) => tone(f, f * .97, .28, 'triangle', .18, i * .2)); tone(311, 196, .8, 'triangle', .2, .6); },
    whoosh() { hiss(.45, .32, 1500); tone(180, 620, .35, 'sine', .08); }, page() { hiss(.16, .25, 4200); }, tick(hot = 0) { tone(hot > .6 ? 1250 : 850, 600, .035, 'square', .05 + hot * .04); },
    splash() { hiss(.75, .55, 1300); tone(420, 80, .45, 'sine', .22); tone(700, 1300, .09, 'sine', .08, .3); tone(620, 1500, .08, 'sine', .06, .42); }, coin() { tone(1200, 1200, .07, 'square', .08); tone(1800, 1800, .3, 'square', .07, .07); },
    gong() { [98, 147, 233, 311].forEach((f, i) => tone(f, f * .985, 2.4 - i * .4, 'sine', .2 - i * .04)); hiss(.3, .15, 900); }, heart() { tone(68, 40, .16, 'sine', .45); tone(62, 36, .2, 'sine', .35, .24); }, riser(len = 1.2) { tone(110, 880, len, 'sawtooth', .06); tone(112, 890, len, 'triangle', .1); },
  };
}

// ---- one full-screen fragment shader ----
const HEAD = `precision highp float; uniform vec2 R; uniform float T; varying vec2 uv;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}\n`;
export function shader(c, body, scale = .6) {
  const gl = c.getContext('webgl', {alpha: false, antialias: false, depth: false, powerPreference: 'low-power'}); if (!gl) return null;
  const uniforms = body.slice(0, body.indexOf('void main')), make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0,1);}')); gl.attachShader(p, make(gl.FRAGMENT_SHADER, HEAD + uniforms + body.slice(uniforms.length))); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  const at = {}, loc = n => at[n] ??= gl.getUniformLocation(p, n);
  const draw = (t, u = {}) => {
    const w = Math.max(1, Math.round(c.clientWidth * scale)), t2 = Math.max(1, Math.round(c.clientHeight * scale)); if (c.width !== w || c.height !== t2) { c.width = w; c.height = t2; } gl.viewport(0, 0, w, t2);
    gl.uniform2f(loc('R'), w, t2); gl.uniform1f(loc('T'), t % 3600); for (const k in u) { const v = u[k]; if (typeof v === 'number') gl.uniform1f(loc(k), v); else gl['uniform' + v.length + 'fv'](loc(k), v); } gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  draw.end = () => gl.getExtension('WEBGL_lose_context')?.loseContext(); return draw;
}
