// Camera games: the camera, getting people in place, and turns. The body maths is in body.js.
// Everything here runs in this browser. No video leaves the computer.
import {h, css, changed} from '/lib.js';
import {Slot, body, clamp, finish, fix, follow, handUp, mix, seat} from '/body.js';
export {clamp, mix};
css('motion', `
.mo { background:#10222b; color:#fff }
.mo canvas { position:absolute; inset:0; width:100%; height:100% }
.mo .ask { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2.2vh; padding:0 12vw 8vh; text-align:center; background:radial-gradient(circle at 50% 35%, #21566d, #10222b 70%) }
.mo .ask h2 { font-size:4.6vw; font-weight:900; line-height:1.05; text-wrap:balance } .mo .ask p { font-size:1.8vw; line-height:1.4; max-width:62vw; text-wrap:balance } .mo .ask p.bad { background:#5a1f2b; border-radius:1vw; padding:1vw 1.6vw }
.mo .ask div { display:flex; flex-wrap:wrap; gap:1vw; justify-content:center }
.mo .ask button { flex:none; font-size:1.6vw; font-weight:800; padding:1vw 1.8vw; background:#0b3a53; color:#fff } .mo .ask button.go { font-size:2.2vw; font-weight:900; background:#ffd34d; color:#10222b }
.mo .bar { position:absolute; left:2.2vw; bottom:3.5vh; display:flex; gap:.7vw; align-items:center; transition:opacity .4s } .mo .bar button, .mo .bar select { flex:none; font:inherit; font-size:1.4vw; color:#fff; background:#0b3a53; border:0; border-radius:.8vw; padding:.8vw 1.1vw; max-width:24vw }
.still .mo .bar, .still #controls { opacity:0; pointer-events:none } #controls { transition:opacity .4s }
.mm { height:100%; background:#10222b; color:#fff; padding:28px 22px; display:flex; flex-direction:column; justify-content:center; gap:16px; text-align:center }
.mm h2 { font-size:38px; font-weight:900; line-height:1.05; text-wrap:balance } .mm p { font-size:20px; line-height:1.35; text-wrap:balance } .mm.up { background:#ffd34d; color:#10222b } .mm button { background:#0b3a53; color:#fff; font-size:19px; min-height:56px }
`);
export const FONT = 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif';
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function text(g, s, x, y, px, fill = '#fff', align = 'center', line = '#10222b') {
  g.font = `900 ${px}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (line) { g.lineWidth = px * .2; g.strokeStyle = line; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y);
}
export function fitText(g, s, x, y, px, wide, ...rest) { g.font = `900 ${px}px ${FONT}`; const w = g.measureText(s).width; text(g, s, x, y, w > wide ? px * wide / w : px, ...rest); }

// ---- the camera and the body tracker ----
const MODEL = '/vendor/pose_landmarker_full.task', PHONE = /iphone|pixel|galaxy|android|phone|droidcam|camo|iriun/i;
const wait = (p, ms, why) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(Error(why), {name: 'Slow'})), ms))]);
const eye = document.createElement('canvas'); eye.width = 64; eye.height = 36;       // a tiny copy of the picture: brightness, shirt colours, repeats
export const tracker = {
  on: false, wanted: false, error: '', note: '', aspect: 16 / 9, people: [], t: 0, cost: 0, fake: null, video: null, stream: null, model: null, n: 2, cams: [], opening: 0,
  got: null, light: 1, looks: 0, frozen: false, last: 0, behind: .02, moved: 0,
  async open(id) {
    this.close(); this.wanted = true; this.error = this.note = ''; const mine = ++this.opening;
    if (this.fake) { this.on = true; this.moved = performance.now() / 1000; return; }
    try {
      if (!navigator.mediaDevices) throw Object.assign(Error(), {name: 'Insecure'});
      // 960 x 540 is plenty: the model shrinks each person to 256 pixels anyway.
      const want = d => ({audio: false, video: {...(d ? {deviceId: {exact: d}} : {}), width: {ideal: 960}, height: {ideal: 540}, frameRate: {ideal: 30, max: 30}}}), ask = d => navigator.mediaDevices.getUserMedia(want(d));
      const saved = id || localStorage.getItem('camera'); let stream;
      try { stream = await ask(saved); } catch (e) { if (!saved || !/Overconstrained|NotFound/.test(e.name)) throw e; stream = await ask(); this.note = 'Your usual camera isn’t connected, so this is another one.'; }
      if (mine !== this.opening) { stream.getTracks().forEach(t => t.stop()); return; }
      this.stream = stream; await this.list();
      const phone = !saved && this.cams.find(d => PHONE.test(d.label) && !/desk/i.test(d.label));
      if (phone && this.camera() !== phone.deviceId) { try { const s = await ask(phone.deviceId); stream.getTracks().forEach(t => t.stop()); stream = s; } catch { /* the first camera still works */ } }
      if (mine !== this.opening) { stream.getTracks().forEach(t => t.stop()); return; }
      this.stream = stream; const track = stream.getVideoTracks()[0]; this.phone = PHONE.test(track.label);
      track.onended = () => { if (this.stream === stream) this.fail('The camera was disconnected. Plug it back in, or pick another one.'); };
      const v = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = stream; await wait(v.play(), 9000, 'slow');
      if (id) localStorage.setItem('camera', id);
      this.model ||= await this.load(); if (mine !== this.opening) return;
      this.video = v; this.watch(v); this.on = true; this.moved = performance.now() / 1000;
    } catch (e) {
      if (mine !== this.opening) return; console.warn('camera', e.name, e.message);
      this.fail({NotAllowedError: 'The camera is blocked. Click the camera icon in the address bar and choose Allow. If that doesn’t help: System Settings, Privacy & Security, Camera, and switch on Chrome.', NotFoundError: 'I can’t find a camera. Plug one in, or connect your phone as a webcam.', NotReadableError: 'Another app is using the camera. Close FaceTime, Zoom or Photo Booth, then try again.', AbortError: 'The camera didn’t start. Unplug it, plug it back in and try again.', Slow: 'The camera is on but sends no picture. If it’s a phone, wake it up and choose webcam again.', Insecure: 'Open this page at http://localhost:8080 on the Mac itself. Browsers only allow the camera there.'}[e.name] || 'The camera didn’t start. Try again, or pick another one.');
    }
  },
  async load() {
    const {PoseLandmarker} = await import('/vendor/vision_bundle.mjs');
    return PoseLandmarker.createFromOptions({wasmLoaderPath: '/vendor/vision_wasm_internal.js', wasmBinaryPath: '/vendor/vision_wasm_internal.wasm'}, {baseOptions: {modelAssetPath: MODEL, delegate: 'GPU'}, runningMode: 'VIDEO', numPoses: this.n});
  },
  async list() { try { this.cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.deviceId); } catch { /* keep the old list */ } },
  close() { this.opening++; this.on = false; this.people = []; this.stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); if (this.video) this.video.srcObject = null; this.stream = this.video = this.got = null; this.frozen = false; },
  fail(why) { this.close(); this.wanted = false; this.error = why; },
  camera() { return this.stream?.getVideoTracks()[0]?.getSettings().deviceId; },
  // Looking for more people than are there makes the model search the whole picture every time, and changing the
  // number costs about 0.2 s. So: one spare while people get in place, exactly the players after that.
  poses(n) { if (this.n !== n) { this.n = n; this.model?.setOptions({numPoses: n}); } },
  watch(v) {                                      // told about each new camera picture, so none is looked at twice
    if (!v.requestVideoFrameCallback) { this.got = null; return; }
    const next = (now, m) => { if (this.video !== v) return; const c = m.captureTime; this.got = {t: (c > now - 1000 && c <= now ? c : now) / 1000}; v.requestVideoFrameCallback(next); }; v.requestVideoFrameCallback(next);
  },
  // How long ago the body really was where we now see it.
  delay(choice) { return choice === 'short' ? .06 : choice === 'long' ? .3 : clamp(this.behind + (this.phone ? .16 : .06), .06, .35); },
  // Look at the newest picture, at most hz times a second. Returns true if there was a new one.
  tick(now, hz = 30) {
    if (!this.on || !hz) { this.moved = now; return false; }
    if (now - this.last < 1 / hz - .012) return false;
    if (this.fake) { this.t = this.last = this.moved = now; this.looks++; this.people = this.fake(now).map(finish); return true; }
    const v = this.video; if (!v || v.readyState < 2) return this.stuck(now);
    if (!v.requestVideoFrameCallback && v.currentTime !== this.at) { this.at = v.currentTime; this.got = {t: now}; }
    if (!this.got) return this.stuck(now); if (now - this.last < this.cost * .0012) return false;      // leave time to draw the game
    const t = this.got.t; this.got = null; this.last = now; this.aspect = v.videoWidth / v.videoHeight;
    const e = eye.getContext('2d', {willReadFrequently: true}); e.drawImage(v, 0, 0, 64, 36); const px = this.px = e.getImageData(0, 0, 64, 36).data, was = this.was; let sum = 0, same = !!was; for (let i = 0; i < px.length; i += 4) { sum += px[i + 1]; if (same && px[i + 1] !== was[i + 1]) same = false; }
    this.was = px; this.light = mix(this.light, sum / 2304 / 255, .1); if (same) return this.stuck(now);      // a slow phone camera sent the same picture again
    this.moved = now; this.frozen = false; const t0 = performance.now(), r = this.model.detectForVideo(v, t0); this.cost = mix(this.cost || 14, performance.now() - t0, .1); this.behind = mix(this.behind, clamp(performance.now() / 1000 - t, 0, .3), .1);
    this.people = r.landmarks.map(l => body(l, this.aspect)); if (this.people.length > 1 || this.n > 1) for (const p of this.people) p.tint = this.shirt(p);
    this.t = t; this.looks++; return true;
  },
  stuck(now) { this.frozen = now - this.moved > 3; return false; },
  shirt(p) {                                      // average colour of their top, to tell people apart when they cross
    let r = 0, gr = 0, b = 0, n = 0; for (const [i, j] of [[.5, .3], [.35, .35], [.65, .35], [.5, .5], [.4, .6], [.6, .6]]) {
      const x = mix(mix(p.ls.x, p.rs.x, i), mix(p.lh.x, p.rh.x, i), j), y = mix(p.sh.y, p.hip.y, j), c = Math.round((1 - x / this.aspect) * 63), d = Math.round(y * 35); if (c < 0 || c > 63 || d < 0 || d > 35) continue;
      const q = (d * 64 + c) * 4; r += this.px[q]; gr += this.px[q + 1]; b += this.px[q + 2]; n++; } return n ? [r / n / 255, gr / n / 255, b / n / 255] : null;
  },
};
navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (tracker.cams.length) tracker.list(); });

// ---- drawing ----
const scenes = new Map();
// Draw something elaborate once and reuse the picture. key says what it shows; it is redrawn when key or size changes.
export function scene(name, key, W, H, paint, d = pixels(W, H)) {
  let s = scenes.get(name); const k = `${key}|${W}|${H}|${d}`; if (s?.k !== k) { s = {k, c: s?.c || document.createElement('canvas')}; s.c.width = Math.max(1, Math.ceil(W * d)); s.c.height = Math.max(1, Math.ceil(H * d)); const q = s.c.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0); paint(q, W, H); scenes.set(name, s); }
  return s.c;
}
const pixels = (W, H) => Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.7e6 / (W * H)));       // sharp from the sofa without painting a 5K picture
const shades = {}; export function shade(c, f) {  // lighter (f > 0) or darker
  const k = c + f; if (shades[k]) return shades[k]; let s = c.replace('#', ''); if (s.length === 3) s = [...s].map(x => x + x).join(''); const v = [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16)); if (v.some(isNaN)) return c;
  return shades[k] = `rgb(${v.map(x => Math.round(f > 0 ? x + (255 - x) * f : x * (1 + f))).join()})`;
}
const BONES = [['lh', 'lk', .3], ['lk', 'la', .24], ['rh', 'rk', .3], ['rk', 'ra', .24]], ARMS = [['ls', 'le', .25], ['le', 'lw', .2], ['rs', 're', .25], ['re', 'rw', .2]];
const layers = [];
// unit = how many pixels tall the torso is; (x, y) = where the hips go. plain: a flat silhouette.
export function figure(g, p, x, y, unit, color, o = {}) {
  if (o.alpha < 1) {                              // draw solid on the side first, so limbs don't show through each other
    const r = Math.ceil(unit * 3.3), px = r * 2; let l = layers.find(q => q.width === px); if (!l) { l = layers.length < 6 ? document.createElement('canvas') : layers.shift(); l.width = l.height = px; layers.push(l); }
    const q = l.getContext('2d'); q.clearRect(0, 0, px, px); figure(q, p, r, r, unit, color, {...o, alpha: 1}); g.save(); g.globalAlpha = o.alpha; g.drawImage(l, x - r, y - r); g.restore(); return;
  }
  const k = unit / (o.size || p.size), at = q => [x + (q.x - (o.ox ?? p.hip.x)) * k, y + (q.y - (o.oy ?? p.hip.y)) * k];
  const s = at(p.sh), n = at(p.n), d = Math.hypot(n[0] - s[0], n[1] - s[1]) || 1, f = clamp(d, unit * .42, unit * .64) / d, hx = s[0] + (n[0] - s[0]) * f, hy = s[1] + (n[1] - s[1]) * f;
  g.save(); g.lineCap = g.lineJoin = 'round';
  const line = (a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }, ball = (q, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); };
  const torso = (c, w) => { g.strokeStyle = g.fillStyle = c; g.lineWidth = w; g.beginPath(); for (const q of ['ls', 'rs', 'rh', 'lh']) g.lineTo(...at(p[q])); g.closePath(); g.stroke(); g.fill(); };
  const flat = (c, grow) => { for (const [a, b, w] of [...BONES, ...ARMS]) if (o.all || (p[a].v >= .3 && p[b].v >= .3)) line(at(p[a]), at(p[b]), unit * w + grow, c); torso(c, unit * .3 + grow); ball([hx, hy], unit * .34 + grow / 2, c); };
  if (o.outline) flat(o.outline, unit * .13); if (o.plain) { flat(color, 0); g.restore(); return; }
  const dark = shade(color, -.35), light = shade(color, .35), trouser = shade(color, -.62), up = unit * .045;
  const limb = (a, b, w, c, hi) => { a = at(a); b = at(b); line(a, b, unit * w, c); line([a[0] - up, a[1] - up], [b[0] - up, b[1] - up], unit * w * .36, hi); };
  for (const [a, b, w] of BONES) if (p[a].v >= .3 && p[b].v >= .3) limb(p[a], p[b], w, trouser, shade(color, -.45));
  for (const q of ['la', 'ra']) if (p[q].v >= .3) { const [fx, fy] = at(p[q]); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(fx + (q === 'la' ? -1 : 1) * unit * .06, fy + unit * .06, unit * .2, unit * .12, 0, 0, 7); g.fill(); }
  torso(dark, unit * .32); g.translate(-up * .6, -up * .6); torso(color, unit * .24); g.translate(up * .6, up * .6); { const a = at(p.ls), b = at(p.lh); line([a[0], a[1] + unit * .06], [b[0], b[1] - unit * .1], unit * .1, light); }
  const skin = o.skin || '#f3c9a2'; line(s, [hx, hy], unit * .2, shade(skin, -.2)); ball([hx, hy], unit * .35, shade(skin, -.22)); ball([hx - up * .5, hy - up * .6], unit * .32, skin);
  g.strokeStyle = color; g.lineWidth = unit * .11; g.beginPath(); g.arc(hx, hy + unit * .02, unit * .31, 3.5, 5.92); g.stroke();       // headband
  for (const [a, b, w] of ARMS) if (p[a].v >= .3 && p[b].v >= .3) limb(p[a], p[b], w, b === 'lw' || b === 'rw' ? skin : dark, b === 'lw' || b === 'rw' ? '#fff8' : light);
  for (const q of ['lw', 'rw']) if (p[q].v >= .3) ball(at(p[q]), unit * .14, '#fff');
  for (const e of [-1, 1]) { ball([hx + e * unit * .12, hy + unit * .01], unit * .075, '#fff'); ball([hx + e * unit * .12, hy + unit * .02], unit * .04, '#10222b'); } g.strokeStyle = '#10222b'; g.lineWidth = unit * .035; g.beginPath(); g.arc(hx, hy + unit * .1, unit * .1, .3, 2.84); g.stroke();
  g.restore();
}
// Build a body from arm angles in degrees (0 = screen right, 90 = up).
export function posed([lu, lf, ru, rf], wide = .3) {
  const go = (q, a, r) => ({x: q.x + Math.cos(a * Math.PI / 180) * r, y: q.y - Math.sin(a * Math.PI / 180) * r, v: 1}), P = (x, y) => ({x, y, v: 1});
  const p = {n: P(0, -1.5), ls: P(-.36, -1), rs: P(.36, -1), lh: P(-.22, 0), rh: P(.22, 0), lk: P(-.22 - wide * .5, .85), rk: P(.22 + wide * .5, .85), la: P(-.22 - wide, 1.7), ra: P(.22 + wide, 1.7)};
  p.le = go(p.ls, lu, .6); p.lw = go(p.le, lf, .6); p.re = go(p.rs, ru, .6); p.rw = go(p.re, rf, .6); return finish(p);
}
function panel(g, x, y, w, hh, r, c = 'rgba(10,24,32,.82)') { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, hh, r); g.fill(); }
function tick(g, x, y, r, f = 1) { g.fillStyle = '#23c16b'; g.beginPath(); g.arc(x, y, r * Math.min(1, f * 1.3), 0, 7); g.fill(); if (f < .4) return; g.strokeStyle = '#fff'; g.lineWidth = r * .26; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - r * .42, y + r * .02); g.lineTo(x - r * .1, y + r * .36); g.lineTo(x + r * .46, y - r * .32); g.stroke(); }
const list = a => a.length < 2 ? a[0] || '' : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

// ---- the shell every camera game runs in ----
// info: {id, icon, title, brief, feet, demo(g, x, y, unit, t, color)}
// make({slots, api, rand, round, rounds, ps, opt, delay(), done}) returns {frame(g, W, H, T, dt, fresh), hz() -> looks a second needed now, 0 = none}
const taught = new Set();                         // who has already seen which how-to
export function motionScreen(root, api, info, make) {
  root.className = 'mo'; const c = h('canvas'), g = c.getContext('2d', {alpha: false}), ask = h('div', 'ask'), bar = h('div', 'bar'); root.append(c, ask, bar);
  let S = null, slots = [], game = null, key = '', cams = '', claimed = 0, ghosts = [], prevT = 0, nextT = 0, moved = 0, on = true;
  let count = 0, sent = 0, since = 0, demo = 0, okAll = 0, pause = null, extra = false, woke = 0, retried = 0, failed = -1e9, ghosted = false;
  const tell = (k, more) => api.send('motion', {k, rev: S?.rev, ...more}), mine = () => S && S.cam === api.me(), person = id => S.ps.find(p => p.id === id) || {n: '?', c: '#888', s: 0};
  const start = async id => { ask._sig = null; const again = S?.phase === 'play' && mine(), p = tracker.open(id); draw(); await p; if (tracker.on && on && document.hidden) { tracker.napping = tracker.camera() || true; tracker.close(); return; } if (tracker.on && on) { claimed = performance.now(); tell('cam'); if (again) tell('again'); } draw(); };
  if (tracker.wanted) start();
  const button = (label, fn, cls = '') => { const b = h('button', cls, label); b.onclick = () => { fn(); b.blur(); }; return b; };
  const picker = h('select'), skip = button('Skip this turn', () => tell('skip')), again = button('Start this turn again', () => tell('again')), without = button('', () => tell('without', {ids: missing().map(s => s.id)}));
  picker.ariaLabel = 'Camera'; picker.onchange = () => { start(picker.value); picker.blur(); }; bar.append(without, again, skip, picker);
  const quit = () => { game?.stop?.(); game = null; }, missing = () => slots.filter(s => !s.ready);
  // Buttons hide while playing; moving the mouse brings them back.
  const move = () => { moved = performance.now(); }; addEventListener('pointermove', move); addEventListener('keydown', move);
  // Nobody can see a hidden tab: let go of the camera, and take it back afterwards.
  let nap = 0; const hide = () => { clearTimeout(nap); if (document.hidden) nap = setTimeout(() => { if (tracker.on && !tracker.fake) { tracker.napping = tracker.camera() || true; tracker.close(); } }, 2500); else if (tracker.napping) { const id = tracker.napping; tracker.napping = null; if (S && S.cam !== null && !mine()) { tracker.wanted = false; draw(); return; } tracker.wanted = true; start(id === true ? undefined : id); } }; document.addEventListener('visibilitychange', hide);
  function draw() {
    if (!S) return;
    const busy = tracker.wanted && !tracker.on, taken = S.cam !== null && !mine() && !busy; ask.hidden = mine() && tracker.on; bar.hidden = !ask.hidden;
    if (tracker.cams.length) { const k = JSON.stringify([tracker.cams.map(d => d.label), tracker.camera()]); if (k !== cams) { cams = k; picker.replaceChildren(...tracker.cams.map((d, i) => { const o = h('option', '', d.label || `Camera ${i + 1}`); o.value = d.deviceId; o.selected = d.deviceId === tracker.camera(); return o; })); } }
    picker.hidden = tracker.cams.length < 2; again.hidden = S.phase !== 'play'; skip.hidden = S.phase === 'rest';
    const gone = S.phase === 'place' && slots.length > 1 && since > 8 && missing().length && missing().length < slots.length ? list(missing().map(s => s.name)) : ''; without.hidden = !gone; if (gone && changed(without, gone)) without.textContent = `Start without ${gone}`;
    if (ask.hidden || !changed(ask, [busy, taken, tracker.error, tracker.cams.map(d => d.label)])) return;
    const b = button(taken ? 'Use this screen instead' : tracker.error ? 'Try again' : 'Turn on the camera', () => start(), 'go');
    const others = tracker.error && tracker.cams.length > 1 ? h('div', '', ...tracker.cams.map((d, i) => button(d.label || `Camera ${i + 1}`, () => start(d.deviceId)))) : null;
    ask.replaceChildren(...(busy ? [h('h2', '', 'Starting the camera…'), h('p', '', 'If the browser asks, choose Allow.')]
      : taken ? [h('h2', '', 'Playing on the other screen'), h('p', '', 'The screen with the camera is running this game.'), b]
      : [h('h2', '', `${info.icon} ${info.title} needs a camera`), ...(tracker.error ? [h('p', 'bad', tracker.error)] : [h('p', '', 'Put it at chest height by this screen, facing the players. Stand about 3 metres back.')]), b, ...(others ? [others] : []), h('p', '', 'The video stays on this computer. Nothing is recorded.')]));
  }
  function video(x, y, w, hh, dim) {              // mirrored picture, cropped to fill
    g.save(); g.beginPath(); g.roundRect(x, y, w, hh, x ? hh * .06 : 0); g.clip(); g.fillStyle = '#1c3541'; g.fillRect(x, y, w, hh);
    const a = tracker.aspect, s = Math.max(w / a, hh), vw = s * a, ox = x + (w - vw) / 2, oy = y + (hh - s) / 2, v = tracker.video;
    if (v?.videoWidth) { g.save(); g.translate(ox + vw, oy); g.scale(-1, 1); g.drawImage(v, 0, 0, vw, s); g.restore(); }
    if (dim) { g.fillStyle = `rgba(16,34,43,${dim})`; g.fillRect(x, y, w, hh); } g.restore(); return {s, ox, oy};
  }
  function place(W, H, T, dt) {
    const u = H / 100, n = slots.length, any = slots.some(s => s.p && !s.lost(T, 1)); since += dt;
    // Few looks are needed while people get in place, and hardly any while nobody is there.
    const fresh = tracker.tick(T, count > 0 ? 15 : any ? 15 : since > 30 ? 4 : 10), t = tracker.t;
    if (fresh) {
      if (count > 0) follow(slots, tracker.people, t); else ghosted = seat(slots, tracker.people, t, tracker.aspect, since < 25 ? ghosts : []);
      for (const s of slots) { if (!s.p || s.lost(t)) continue; const step = clamp(t - (s.looked ?? t), 0, .3); s.looked = t; s.hint = fix(s, {aspect: tracker.aspect, feet: info.feet, light: tracker.light, slots, patient: s.good < 0 || since > 14}); s.hand = handUp(s.p) ? s.hand + step : 0;
        s.good = s.hint ? Math.max(0, s.good - step * 2) : s.good + step; const was = s.ready; if (s.good > 1 || s.hand > .35) s.ready = true; if (s.ready && !was) api.tone(500, 900, .15); if (s.ready && s.hint && s.hint !== 'Stand still' && count <= 0 && !s.hand && s.good === 0) s.ready = false; }
    }
    g.fillStyle = '#10222b'; g.fillRect(0, 0, W, H); const vh = H - u * 21, vw = Math.min(W, vh * tracker.aspect), V = video((W - vw) / 2, u * 21, vw, vh, .2), seen = slots.filter(s => s.p && !s.lost(T, .8)).length, all = seen === n && slots.every(s => s.ready), fresher = slots.some(s => !taught.has(info.id + s.id)); if (any) demo += dt;
    g.drawImage(scene('vignette', '', W, H, q => { const r = q.createRadialGradient(W / 2, H * .55, H * .4, W / 2, H * .55, W * .62); r.addColorStop(0, 'rgba(10,24,32,0)'); r.addColorStop(1, 'rgba(10,24,32,.85)'); q.fillStyle = r; q.fillRect(0, 0, W, H); }), 0, 0, W, H);
    slots.forEach((s, i) => {
      const live = s.p && !s.lost(T, .8);
      if (!live) { const x = W * (i + .5) / n, y = H * .56 + Math.sin(T * 3) * u; figure(g, GHOST, x, y, u * 18, s.color, {alpha: .35, plain: true, all: true, outline: '#fff'}); text(g, s.name, x, H * .3, u * 6); return; }
      const p = s.at(T), z = p.big * V.s, x = V.ox + p.hip.x * V.s, y = V.oy + p.hip.y * V.s; figure(g, p, x, y, p.size * V.s, s.color, {alpha: s.ready ? .85 : .6, outline: s.ready ? '#23c16b' : '#fff'});
      const top = Math.max(u * 26.5, V.oy + (p.n.y - p.big * .75) * V.s); text(g, s.name, x + u * 5, top, u * 6, '#fff'); g.font = `900 ${u * 6}px ${FONT}`; const tx = x - g.measureText(s.name).width / 2; if (s.ready) tick(g, tx, top, u * 3.6); else { g.strokeStyle = '#fff8'; g.lineWidth = u; g.beginPath(); g.arc(tx, top, u * 3, 0, 7); g.stroke(); g.strokeStyle = '#23c16b'; g.beginPath(); g.arc(tx, top, u * 3, -1.57, -1.57 + clamp(Math.max(s.good, s.hand * 2.8), 0, 1) * 6.283); g.stroke(); }
      if (!s.ready && s.hint) { const w = u * 5 * s.hint.length * .56 + u * 5, by = clamp(V.oy + (p.hip.y + .15 * p.big) * V.s, H * .45, H * .82); panel(g, clamp(x - w / 2, u * 2, W - w - u * 2), by - u * 4.6, w, u * 9.2, u * 3, '#ffd34d'); const cx = clamp(x, w / 2 + u * 2, W - w / 2 - u * 2); text(g, s.hint, cx, by, u * 5, '#10222b', 'center', null); }
    });
    if (count <= 0 && all && demo > (fresher ? 4.5 : .3)) { if ((okAll += dt) > .25) { count = 3; slots.forEach(s => { s.calibrate(); taught.add(info.id + s.id); }); tracker.poses(n); api.tone(440, 430, .15); } } else if (count <= 0) okAll = 0;
    if (count > 0) {
      const was = Math.ceil(count); count -= dt; if (Math.ceil(count) !== was && count > 0) api.tone(440, 430, .15);
      if (seen < n) { count = okAll = 0; for (const s of slots) if (s.lost(T, .8)) s.ready = false, s.good = 0; tracker.poses(Math.min(4, n + 1)); }
      else if (count <= 0) { count = .001; if (!sent || T - sent > 1.5) { if (!sent) api.tone(880, 870, .35); sent = T; tell('go'); } }
    }
    // what to do now, and a picture of the move
    const names = slots.map(s => s.name), absent = slots.filter(s => !s.p || s.lost(T, .8)).map(s => s.name), head = n === 1 ? `${names[0]}, you’re up` : n === 2 ? `${names[0]} on the left, ${names[1]} on the right` : `${names[0]} left, ${names[1]} middle, ${names[2]} right`;
    const old = ghosts.map(q => q.name), say = count > 0 ? info.brief : tracker.frozen ? 'The camera picture is frozen. Check the camera.' : ghosted && absent.length ? `${list(old)}, step out. ${list(absent)}, step in.` : seen < n ? `${list(absent)}, step into the picture` : all ? info.brief : tracker.note && since < 5 ? tracker.note : 'Stand still with your arms down. It starts by itself.';
    panel(g, 0, 0, W, u * 21, 0); fitText(g, head, W / 2, u * 7.5, u * 7, W * .9, '#ffd34d', 'center', null); fitText(g, say, W / 2, u * 15.8, u * 4.4, W * .9, '#fff', 'center', null);
    const wide = n > 1, w = wide ? Math.max(u * 24, (W - vw) / 2 - u * 2) : u * 38, hh = wide ? u * 34 : u * 44, x = wide ? u : W - w - u * 3, y = wide ? u * 23 : H - hh - u * 16;       // beside the players, not over them
    panel(g, x, y, w, hh, u * 3); fitText(g, 'How to play', x + w / 2, y + u * 4.5, u * 3.8, w * .9, '#ffd34d', 'center', null); g.save(); g.beginPath(); g.roundRect(x, y, w, hh, u * 3); g.clip(); info.demo(g, x + w / 2, y + hh * .56, wide ? u * 6 : u * 9, T, slots[0].color); g.restore();
    if (count > 0) { const f = count % 1; text(g, Math.ceil(count), W / 2, H * .58, u * (30 + f * 12), '#ffd34d'); }
  }
  function play(W, H, T, dt) {
    const n = slots.length, u = H / 100, hz = pause ? 15 : game.hz?.() ?? 30, live = slots.filter(s => !s.out), fresh = tracker.tick(T, hz), t = tracker.t;
    if (!hz) woke = T; let strangers = []; if (fresh) strangers = follow(slots, tracker.people, t);
    const away = hz && T - woke > 1.2 ? live.filter(s => s.lost(T, .9)) : [];
    // Someone vanished: stop the clock. The camera's mistakes must not cost anyone a life.
    if (away.length && !pause) { pause = {t: 0, back: 0, who: away}; api.tone(300, 200, .2); }
    if (pause) {
      pause.t += dt; if (away.length) { pause.back = 0; pause.who = away; } else if ((pause.back += dt) > .8) { for (const s of pause.who) if (s.p && !s.lost(T)) s.calibrate(); if (pause.wide) tracker.poses(n); pause = null; }
      if (pause && !pause.wide && pause.t > 1.5 && strangers.length + tracker.people.length >= tracker.n) { pause.wide = true; tracker.poses(Math.min(4, slots.length + 1)); }     // someone else may be hogging the tracker
      if (pause && pause.t > 14) { if (away.length === live.length) { pause = null; tell('again'); return; } for (const s of away) s.out = s.left = true; if (pause.wide) tracker.poses(n); pause = null; }
    }
    // After a gap a player is only found near where they were. Let anyone sensible take the place back.
    if (fresh && pause && pause.t > 1.2) for (const s of away) { const b = strangers.sort((a, b) => b.big - a.big).find(b => Math.abs(Math.log(b.big / (s.big || b.big))) < .7 && (pause.t > 4 || !s.tint || !b.tint || Math.hypot(...s.tint.map((v, i) => v - b.tint[i])) < .22)); if (b) { const base = s.base, n = s.jumps; const tint = s.tint; s.forget(); s.base = base; s.jumps = n; s.tint = tint; s.see(b, t); strangers = strangers.filter(q => q !== b); } }
    game.frame(g, W, H, T, pause ? 0 : dt, fresh && !pause);
    const w = u * 25, hh = u * 15.5, y = u * 3, px = u * 3, V = video(px, y, w, hh, 0); g.save(); g.beginPath(); g.rect(px, y, w, hh); g.clip(); for (const s of slots) if (s.p && hz && !s.lost(T)) { const p = s.at(T); figure(g, p, V.ox + p.hip.x * V.s, V.oy + p.hip.y * V.s, p.size * V.s, s.color, {alpha: .55, plain: true}); } g.restore();
    g.strokeStyle = pause ? '#ffd34d' : '#fff6'; g.lineWidth = u * .4; g.beginPath(); g.roundRect(px, y, w, hh, hh * .06); g.stroke();
    if (pause) { g.fillStyle = 'rgba(10,24,32,.72)'; g.fillRect(0, 0, W, H); video(W * .28, H * .3, W * .44, H * .44, 0); fitText(g, tracker.frozen ? 'The camera is frozen' : pause.back ? 'There you are!' : `I lost ${list(pause.who.map(s => s.name))}`, W / 2, H * .15, u * 10, W * .9, '#ffd34d'); fitText(g, tracker.frozen ? 'Wake the phone, or pick another camera at the bottom left.' : pause.back ? 'Carrying on…' : 'The game is waiting. Step back to where you were.', W / 2, H * .24, u * 5, W * .9); moved = performance.now(); }
  }
  function rest(W, H, T, dt) {
    tracker.tick(T, 0); const u = H / 100; since += dt;
    g.drawImage(scene('rest', '', W, H, q => { const r = q.createRadialGradient(W / 2, H * .3, 0, W / 2, H * .3, W * .7); r.addColorStop(0, '#27667f'); r.addColorStop(1, '#0d1c24'); q.fillStyle = r; q.fillRect(0, 0, W, H); }), 0, 0, W, H);
    text(g, S.turns > S.turn + 1 ? 'Nice!' : 'That’s everyone!', W / 2, H * .17, u * 12, '#ffd34d'); const f = clamp(since / .7, 0, 1);
    S.up.forEach((id, i) => { const p = person(id), y = H * .36 + i * u * 14; panel(g, W * .24, y - u * 6, W * .52, u * 12, u * 3, 'rgba(255,255,255,.1)'); g.fillStyle = p.c; g.beginPath(); g.arc(W * .24 + u * 7, y, u * 3.4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = u * .5; g.stroke(); fitText(g, p.n, W * .24 + u * 13, y, u * 7, W * .28, '#fff', 'left', null); text(g, `+${Math.round((S.last[id] ?? 0) * f)}`, W * .76 - u * 4, y, u * 7.5, '#ffd34d', 'right', null); });
    if (S.next.length) fitText(g, `Up next: ${list(S.next.map(id => person(id).n))}`, W / 2, H * .83, u * 6, W * .9);
  }
  const frame = now => {
    if (!on) return; requestAnimationFrame(frame); if (now < nextT - 3) return;       // no more often than needed, even on a 120 Hz screen
    const playing = S?.phase === 'play' && game; nextT = Math.max(now - 8, nextT) + 1000 / (playing ? 60 : 30); let dt = (now - prevT) / 1000; prevT = now; if (dt > .3) dt = 0;       // a long gap is an interruption, not playing time
    document.body.classList.toggle('still', S?.phase === 'play' && performance.now() - moved > 3000);
    if (S && tracker.on && S.cam !== null && !mine() && performance.now() - claimed > 2000) { tracker.close(); tracker.wanted = false; claimed = 0; }     // another screen took over
    if (!S || !mine() || !tracker.on) { if (claimed && !tracker.on && !tracker.wanted) { claimed = 0; tell('nocam'); } draw(); return; }
    const W = c.clientWidth, H = c.clientHeight, d = pixels(W, H), cw = Math.round(W * d), ch = Math.round(H * d); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } g.setTransform(d, 0, 0, d, 0, 0);
    const T = now / 1000;
    try { if (S.phase === 'place' && slots.length) place(W, H, T, dt); else if (playing) play(W, H, T, dt); else if (S.phase === 'rest') rest(W, H, T, dt); else { g.fillStyle = '#10222b'; g.fillRect(0, 0, W, H); } }
    catch (e) { console.error(e); if (now - failed > 6e4) retried = 0; failed = now; if (retried++ < 1) { tracker.model = null; start(tracker.camera()); } else tracker.fail('Body tracking stopped working. Try again, or reload the page.'); return; }
    if (tracker.frozen && T - tracker.moved > 6 && !tracker.fake) { const id = tracker.camera(); if (now - failed > 6e4) retried = 0; failed = now; if (retried++ < 2) start(id); else tracker.fail('The camera picture froze. If it’s a phone, wake it up and choose webcam again.'); }
    draw();
  };
  requestAnimationFrame(frame);
  return {
    update(s) {
      S = s; const k = JSON.stringify([s.turn, s.up, s.rev, s.phase, mine()]);
      if (k !== key) {
        key = k; const was = slots;
        if (s.phase === 'place') {
          const stay = was.filter(q => q.p && !s.up.includes(q.id)); if (stay.length) ghosts = stay.map(q => ({name: q.name, x: q.p.hip.x, tint: q.tint})); else if (was.some(q => q.p)) ghosts = [];
          slots = s.up.map(id => new Slot(person(id))); count = sent = since = demo = okAll = 0; ghosted = false; quit(); pause = null; tracker.poses(Math.min(4, slots.length + 1));
        } else if (s.phase === 'play') {
          if (mine() && !game && slots.length === s.up.length && slots.every(q => q.base && s.up.includes(q.id))) {
            let over = false; woke = performance.now() / 1000;
            game = make({slots, api, rand: rng(s.seed), round: s.round, rounds: s.rounds, ps: s.ps, opt: s.opt, delay: () => tracker.delay(s.opt.delay), done(scores) { if (over) return; over = true; tell('done', {turn: s.turn, scores}); }});
          } else if (mine() && !game) tell('again');      // told to play, but nobody is set up: do the setup again
        } else { since = 0; quit(); pause = null; }
      }
      draw();
    },
    event() {}, stop() { on = false; quit(); clearTimeout(nap); document.body.classList.remove('still'); removeEventListener('pointermove', move); removeEventListener('keydown', move); document.removeEventListener('visibilitychange', hide); const w = tracker.wanted; tracker.close(); tracker.wanted = w; tracker.napping = null; scenes.clear(); },
  };
}
const GHOST = posed([262, 268, 278, 272], .25);
export function motionPhone(root, api, info) {
  const box = h('div', 'mm'); root.append(box); const button = (label, t) => { const b = h('button', '', label); b.onclick = () => api.send({t, rev}); return b; }; let rev = 0;
  return {
    update(d) {
      rev = d.rev; if (!changed(box, [d.phase, d.up, d.who, d.later, d.score, d.camera, d.again, d.alone])) return;
      const up = d.up && d.phase !== 'rest'; box.className = 'mm' + (up ? ' up' : '');
      box.replaceChildren(...(up ? [h('h2', '', 'You’re up!'), h('p', '', 'Put your phone down and stand in front of the big screen.'), h('p', '', info.brief), ...(d.phase === 'place' ? [button('Skip me', 'skip')] : [d.again && button('Camera trouble? Start again', 'again'), d.alone && button('Skip me', 'skip')].filter(Boolean))]
        : [h('h2', '', d.later === 1 ? 'You’re next!' : d.later ? `${d.later} turns until you` : 'Watch the big screen'), h('p', '', d.phase === 'rest' ? 'Changing over…' : `${list(d.who)} ${d.who.length > 1 ? 'are' : 'is'} playing. Stay out of the camera’s view.`)]), h('p', '', `Your score: ${d.score}`));
      if (!d.camera) box.append(h('p', '', 'Waiting for the camera to be turned on at the big screen.'));
    }, event() {}, stop() {},
  };
}
