// Camera games: body tracking, getting people in place, and turns.
// Everything here runs in this browser. No video leaves the computer.
import {h, css, canvas, loop, changed} from '/lib.js';
css('motion', `
.mo { background:#10222b; color:#fff }
.mo canvas { position:absolute; inset:0; width:100%; height:100% }
.mo .ask { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2.4vh; padding:0 14vw 8vh; text-align:center; background:#10222b }
.mo .ask h2 { font-size:4.6vw; font-weight:900; line-height:1.05; text-wrap:balance } .mo .ask p { font-size:1.7vw; line-height:1.4; max-width:56vw; text-wrap:balance }
.mo .ask button { flex:none; font-size:2vw; font-weight:900; padding:1.1vw 2.4vw; background:#ffd34d; color:#10222b }
.mo .bar { position:absolute; left:2.2vw; bottom:3.5vh; display:flex; gap:.7vw; align-items:center } .mo .bar button, .mo .bar select { flex:none; font:inherit; font-size:1.15vw; color:#fff; background:#0b3a53; border:0; border-radius:.8vw; padding:.8vw 1.1vw; max-width:24vw }
.mo .bar { transition:opacity .4s } .still .mo .bar, .still #controls { opacity:0; pointer-events:none } #controls { transition:opacity .4s }
.mm { height:100%; background:#10222b; color:#fff; padding:28px 22px; display:flex; flex-direction:column; justify-content:center; gap:16px; text-align:center }
.mm h2 { font-size:38px; font-weight:900; line-height:1.05; text-wrap:balance } .mm p { font-size:20px; line-height:1.35; text-wrap:balance } .mm.up { background:#ffd34d; color:#10222b } .mm button { background:#0b3a53; color:#fff; font-size:18px }
`);
export const FONT = 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",system-ui,sans-serif';
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, f) => a + (b - a) * f;
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function text(g, s, x, y, px, fill = '#fff', align = 'center', line = '#10222b') {
  g.font = `900 ${px}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (line) { g.lineWidth = px * .2; g.strokeStyle = line; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y);
}

// ---- body tracking ----
const IDX = {n: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28};
const mid = (a, b) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
// Mirrored, so moving right moves you right on screen. Units: 1 = the picture's height.
function body(lm, aspect) {
  const p = {}; for (const k in IDX) { const q = lm[IDX[k]]; p[k] = {x: (1 - q.x) * aspect, y: q.y, v: q.visibility ?? 1}; }
  return finish(p);
}
function finish(p) { p.sh = mid(p.ls, p.rs); p.hip = mid(p.lh, p.rh); p.size = Math.max(.02, Math.hypot(p.sh.x - p.hip.x, p.sh.y - p.hip.y)); return p; }
function smooth(old, now, f) { const p = {}; for (const k in IDX) p[k] = {x: mix(old[k].x, now[k].x, f), y: mix(old[k].y, now[k].y, f), v: now[k].v}; return finish(p); }

export const tracker = {
  on: false, wanted: false, error: '', aspect: 16 / 9, people: [], frame: 0, t: 0, cost: 0, fake: null, video: null, stream: null, model: null, cams: [], opening: 0,
  async open(id) {
    this.close(); this.wanted = true; this.error = ''; const mine = ++this.opening;
    if (this.fake) { this.on = true; return; }
    try {
      if (!navigator.mediaDevices) throw Error('Open this page at http://localhost:8080 on the Mac itself. Browsers only allow the camera there.');
      const saved = id || localStorage.getItem('camera') || undefined, want = d => ({audio: false, video: {deviceId: d ? {ideal: d} : undefined, width: {ideal: 1280}, height: {ideal: 720}, frameRate: {ideal: 60}}});
      let stream = await navigator.mediaDevices.getUserMedia(want(saved));
      this.cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      const phone = !saved && this.cams.find(d => /iphone|pixel|galaxy|android|phone/i.test(d.label) && !/desk/i.test(d.label));
      if (phone && stream.getVideoTracks()[0].getSettings().deviceId !== phone.deviceId) { stream.getTracks().forEach(t => t.stop()); stream = await navigator.mediaDevices.getUserMedia(want(phone.deviceId)); }
      if (mine !== this.opening) { stream.getTracks().forEach(t => t.stop()); return; }
      if (id) localStorage.setItem('camera', id);
      this.stream = stream; stream.getVideoTracks()[0].onended = () => { if (this.stream === stream) { this.close(); this.error = 'The camera was disconnected.'; } };
      const v = this.video = document.createElement('video'); v.muted = v.playsInline = true; v.srcObject = stream; await v.play();
      if (!this.model) {
        const {PoseLandmarker} = await import('/vendor/vision_bundle.mjs');
        this.model = await PoseLandmarker.createFromOptions({wasmLoaderPath: '/vendor/vision_wasm_internal.js', wasmBinaryPath: '/vendor/vision_wasm_internal.wasm'},
          {baseOptions: {modelAssetPath: '/vendor/pose_landmarker_full.task', delegate: 'GPU'}, runningMode: 'VIDEO', numPoses: 3});
      }
      if (mine === this.opening) this.on = true;
    } catch (e) {
      if (mine !== this.opening) return;
      this.close(); this.wanted = false;
      this.error = e.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in the browser’s address bar and in System Settings, Privacy & Security, Camera.' : e.name === 'NotFoundError' ? 'No camera found.' : e.message;
    }
  },
  close() { this.opening++; this.on = false; this.people = []; this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.video = null; this.last = -1; },
  camera() { return this.stream?.getVideoTracks()[0].getSettings().deviceId; },
  poses(n) { if (this.model && this.n !== n) { this.n = n; this.model.setOptions({numPoses: n}); } },
  // Returns true when there is a new picture.
  tick(now) {
    if (!this.on) return false;
    if (this.fake) { this.t = now; this.frame++; this.people = this.fake(now).map(finish); return true; }
    const v = this.video; if (!v || v.readyState < 2 || v.currentTime === this.last) return false;
    if (now - this.t < this.cost * .0017) return false;     // leave time to draw the game between looks
    this.last = v.currentTime; this.aspect = v.videoWidth / v.videoHeight; const t0 = performance.now();
    const r = this.model.detectForVideo(v, t0); this.cost = mix(this.cost, performance.now() - t0, .1);
    this.people = r.landmarks.map(l => body(l, this.aspect)); this.t = now; this.frame++; return true;
  },
};

// One slot per person playing. A slot follows whoever is nearest to where its person last was.
class Slot {
  constructor(p) { this.id = p.id; this.name = p.n; this.color = p.c; this.p = null; this.seen = -9; this.ready = false; this.base = null; this.hist = []; }
  see(b, t) { this.p = this.p && t - this.seen < .5 ? smooth(this.p, b, .7) : b; this.seen = t; this.hist.push({t, p: this.p}); while (this.hist[0].t < t - .8) this.hist.shift(); if (this.base) this.settle(); }
  lost(t) { return t - this.seen > .6; }
  // Standing height drifts as people shuffle about, so follow it slowly while they stand still.
  settle() { const b = this.base, p = this.p; if (Math.abs(this.rise()) < .1) { b.hip.y = mix(b.hip.y, p.hip.y, .03); b.sh.y = mix(b.sh.y, p.sh.y, .03); b.size = mix(b.size, p.size, .03); } }
  rise() { return (this.base.hip.y - this.p.hip.y) / this.base.size; }       // + when jumping, in torso lengths
  drop() { return (this.p.sh.y - this.base.sh.y) / this.base.size; }         // + when ducking
  calibrate() {
    const m = f => { const a = this.hist.map(x => f(x.p)).sort((x, y) => x - y); return a[a.length >> 1]; };
    this.base = {hip: {x: m(p => p.hip.x), y: m(p => p.hip.y)}, sh: {x: m(p => p.sh.x), y: m(p => p.sh.y)}, size: m(p => p.size)};
  }
}
function follow(slots, people, t) {
  const pairs = []; slots.forEach(s => s.p && people.forEach(b => { const d = Math.hypot(b.hip.x - s.p.hip.x, (b.hip.y - s.p.hip.y) * .5) / s.p.size; if (d < 2.2) pairs.push([d, s, b]); }));
  const did = new Set(); for (const [, s, b] of pairs.sort((a, b) => a[0] - b[0])) if (!did.has(s) && !did.has(b)) { did.add(s).add(b); s.see(b, t); }
}
function seat(slots, people, t) {                 // before a turn: biggest people, left to right
  const front = [...people].sort((a, b) => b.size - a.size).slice(0, slots.length).sort((a, b) => a.hip.x - b.hip.x);
  if (front.length === slots.length) slots.forEach((s, i) => s.see(front[i], t)); else follow(slots, front, t);
  for (const s of slots) if (s.lost(t)) s.ready = false;
}

// ---- drawing people ----
const BONES = [['lh', 'lk'], ['lk', 'la'], ['rh', 'rk'], ['rk', 'ra'], ['ls', 'le'], ['le', 'lw'], ['rs', 're'], ['re', 'rw']];
// unit = how many pixels tall the torso is; (x, y) = where the hips go
const layer = document.createElement('canvas');
export function figure(g, p, x, y, unit, color, o = {}) {
  if (o.alpha < 1) {                              // draw solid on the side first, so limbs don't show through each other
    const r = Math.ceil(unit * 4.2), d = Math.min(2, devicePixelRatio || 1), px = r * 2 * d; if (layer.width !== px) layer.width = layer.height = px;
    const q = layer.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, px, px); q.setTransform(d, 0, 0, d, 0, 0); figure(q, p, r, r, unit, color, {...o, alpha: 1});
    g.save(); g.globalAlpha = o.alpha; g.drawImage(layer, x - r, y - r, r * 2, r * 2); g.restore(); return;
  }
  const k = unit / (o.size || p.size), at = q => [x + (q.x - (o.ox ?? p.hip.x)) * k, y + (q.y - (o.oy ?? p.hip.y)) * k];
  g.save(); g.globalAlpha = o.alpha ?? 1; g.lineCap = g.lineJoin = 'round';
  const draw = (col, grow) => {
    g.strokeStyle = g.fillStyle = col;
    for (const [a, b] of BONES) { if (p[a].v < .3 || p[b].v < .3) continue; g.lineWidth = unit * (a[1] === 'h' || a[1] === 'k' ? .3 : .24) + grow; g.beginPath(); g.moveTo(...at(p[a])); g.lineTo(...at(p[b])); g.stroke(); }
    g.lineWidth = unit * .3 + grow; g.beginPath(); for (const q of ['ls', 'rs', 'rh', 'lh']) g.lineTo(...at(p[q])); g.closePath(); g.stroke(); g.fill();
    const [hx, hy] = head; g.beginPath(); g.arc(hx, hy, unit * .33 + grow / 2, 0, 7); g.fill();
  };
  const s = at(p.sh), n = at(p.n), d = Math.hypot(n[0] - s[0], n[1] - s[1]) || 1, f = clamp(d, unit * .4, unit * .62) / d, head = [s[0] + (n[0] - s[0]) * f, s[1] + (n[1] - s[1]) * f];
  if (o.outline) draw(o.outline, unit * .12); draw(color, 0);
  if (!o.plain) { g.fillStyle = '#fff'; for (const e of [-1, 1]) { g.beginPath(); g.arc(head[0] + e * unit * .12, head[1] - unit * .04, unit * .075, 0, 7); g.fill(); } g.fillStyle = '#10222b'; for (const e of [-1, 1]) { g.beginPath(); g.arc(head[0] + e * unit * .12, head[1] - unit * .03, unit * .038, 0, 7); g.fill(); } g.strokeStyle = '#10222b'; g.lineWidth = unit * .035; g.beginPath(); g.arc(head[0], head[1] + unit * .06, unit * .1, .3, 2.84); g.stroke(); }
  g.restore();
}
// Build a body from arm angles in degrees (0 = screen right, 90 = up).
export function posed([lu, lf, ru, rf], wide = .3) {
  const go = (q, a, r) => ({x: q.x + Math.cos(a * Math.PI / 180) * r, y: q.y - Math.sin(a * Math.PI / 180) * r, v: 1}), P = (x, y) => ({x, y, v: 1});
  const p = {n: P(0, -1.5), ls: P(-.36, -1), rs: P(.36, -1), lh: P(-.22, 0), rh: P(.22, 0), lk: P(-.22 - wide * .5, .85), rk: P(.22 + wide * .5, .85), la: P(-.22 - wide, 1.7), ra: P(.22 + wide, 1.7)};
  p.le = go(p.ls, lu, .6); p.lw = go(p.le, lf, .6); p.re = go(p.rs, ru, .6); p.rw = go(p.re, rf, .6); return finish(p);
}

// ---- the shell every camera game runs in ----
// make({slots, api, rand, round, done, ps}) returns {frame(g, W, H, T, dt, fresh)}
export function motionScreen(root, api, info, make) {
  root.className = 'mo'; const {g, fit} = canvas(root), ask = h('div', 'ask'), bar = h('div', 'bar'); root.append(ask, bar);
  let S = null, slots = [], game = null, key = '', count = 0, sent = false, cams = '', claimed = false;
  const tell = (k, more) => api.send('motion', {k, ...more}), mine = () => S && S.cam === api.me();
  const start = async id => { ask._sig = null; const p = tracker.open(id); draw(); await p; if (tracker.on) { claimed = true; tell('cam'); } draw(); };
  if (tracker.wanted) start();
  const picker = h('select'), skip = h('button', '', 'Skip this turn'); picker.ariaLabel = 'Camera';
  picker.onchange = () => { start(picker.value); picker.blur(); }; skip.onclick = () => { tell('skip'); skip.blur(); };
  bar.append(skip, picker);
  // Buttons hide while playing; moving the mouse brings them back.
  let moved = 0; const move = () => { moved = performance.now(); }; addEventListener('pointermove', move); addEventListener('keydown', move);
  const person = id => S.ps.find(p => p.id === id) || {n: '?', c: '#888', s: 0};
  function draw() {
    if (!S) return;
    const busy = tracker.wanted && !tracker.on, taken = S.cam !== null && !mine();
    ask.hidden = mine() && tracker.on; bar.hidden = !ask.hidden;
    if (tracker.cams.length) { const c = JSON.stringify([tracker.cams.map(d => d.label), tracker.camera()]); if (c !== cams) { cams = c; picker.replaceChildren(...tracker.cams.map((d, i) => { const o = h('option', '', d.label || `Camera ${i + 1}`); o.value = d.deviceId; o.selected = d.deviceId === tracker.camera(); return o; })); } }
    picker.hidden = tracker.cams.length < 2;
    if (ask.hidden || !changed(ask, [busy, taken, tracker.error])) return;
    const b = h('button', '', taken ? 'Use this screen instead' : 'Turn on the camera'); b.onclick = () => start();
    ask.replaceChildren(...(busy ? [h('h2', '', 'Starting the camera…'), h('p', '', 'If the browser asks, choose Allow.')]
      : taken ? [h('h2', '', 'Playing on the other screen'), h('p', '', 'The screen with the camera is running this game.'), b]
      : [h('h2', '', `${info.icon} ${info.title} needs a camera`), h('p', '', 'Put it at chest height under or over this screen, facing the players, about 3 metres back. If a phone is connected as a webcam, you can pick it at the bottom left.'), h('p', '', 'The video stays on this computer. Nothing is recorded.'), ...(tracker.error ? [h('p', '', tracker.error)] : []), b]));
  }
  function video(x, y, w, hh, dim) {              // mirrored picture, cropped to fill
    g.save(); g.beginPath(); g.rect(x, y, w, hh); g.clip(); g.fillStyle = '#1c3541'; g.fillRect(x, y, w, hh);
    const a = tracker.aspect, s = Math.max(w / a, hh), vw = s * a, ox = x + (w - vw) / 2, oy = y + (hh - s) / 2, v = tracker.video;
    if (v?.videoWidth) { g.save(); g.translate(ox + vw, oy); g.scale(-1, 1); g.drawImage(v, 0, 0, vw, s); g.restore(); }
    if (dim) { g.fillStyle = `rgba(16,34,43,${dim})`; g.fillRect(x, y, w, hh); }
    g.restore(); return {s, ox, oy};
  }
  const stop = loop((T, dt) => {
    document.body.classList.toggle('still', S?.phase === 'play' && performance.now() - moved > 3000);
    const [W, H] = fit(), u = H / 100; g.fillStyle = '#10222b'; g.fillRect(0, 0, W, H);
    if (!S || !mine() || !tracker.on) { if (claimed && !tracker.on && !tracker.wanted) { claimed = false; tell('nocam'); } draw(); return; }
    let fresh = false; try { fresh = tracker.tick(T); } catch (e) { console.error(e); tracker.close(); tracker.wanted = false; tracker.error = 'Body tracking stopped working. Try turning the camera on again.'; return; }
    const people = tracker.people;
    if (S.phase === 'place') {
      if (fresh) { if (count > 0) follow(slots, people, T); else seat(slots, people, T); }
      const seen = slots.filter(s => !s.lost(T)).length, V = video(0, 0, W, H, .45), n = slots.length;
      for (const s of slots) if (s.p && !s.lost(T)) {
        const p = s.p; figure(g, p, V.ox + p.hip.x * V.s, V.oy + p.hip.y * V.s, p.size * V.s, s.color, {alpha: s.ready ? .95 : .6, outline: s.ready ? '#ffd34d' : '#fff'});
        if (Math.min(p.lw.y, p.rw.y) < p.n.y && !s.ready) { s.ready = true; api.tone(500, 900, .15); }
        text(g, s.name, V.ox + p.hip.x * V.s, Math.max(u * 25, V.oy + (p.n.y - p.size * .75) * V.s), u * 5, s.ready ? '#ffd34d' : '#fff');
      }
      const feet = !info.feet || slots.every(s => s.p && s.p.la.v > .4 && s.p.ra.v > .4 && Math.max(s.p.la.y, s.p.ra.y) < 1);
      if (count <= 0 && seen === n && slots.every(s => s.ready) && feet) { count = 3.2; }
      if (count > 0) {
        const was = Math.ceil(count); count -= dt; if (Math.ceil(count) !== was && count > 0) api.tone(440, 430, .15);
        if (seen < n) { count = 0; for (const s of slots) s.ready = false; }
        else if (count <= 0) { slots.forEach(s => s.calibrate()); count = -1; if (!sent) { sent = true; api.tone(880, 870, .35); tell('go'); } }
      }
      const names = slots.map(s => s.name), where = n === 1 ? names[0] : n === 2 ? `${names[0]} on the left, ${names[1]} on the right` : `${names[0]} left, ${names[1]} middle, ${names[2]} right`;
      g.fillStyle = 'rgba(16,34,43,.78)'; g.fillRect(0, 0, W, u * 21); text(g, where, W / 2, u * 7.5, u * (n > 2 ? 5.5 : 7), '#ffd34d', 'center', null);
      text(g, count > 0 ? info.brief : seen < n ? (people.length < n && people.length ? `I can see ${people.length} of ${n}. Step into the picture.` : 'Step into the picture.') : !feet && slots.every(s => s.ready) ? 'Step back until I can see your feet.' : 'Raise a hand when you’re ready.', W / 2, u * 15.5, u * 4, '#fff', 'center', null);
      if (count > 0) text(g, Math.ceil(Math.min(3, count)), W / 2, H * .55, u * 34, '#ffd34d');
    } else if (S.phase === 'play' && game) {
      if (fresh) follow(slots, people, T);
      game.frame(g, W, H, T, dt, fresh);
      const w = u * 27, hh = u * 17, y = u * 3, px = u * 3, V = video(px, y, w, hh, 0);
      g.save(); g.beginPath(); g.rect(px, y, w, hh); g.clip(); for (const s of slots) if (s.p && !s.lost(T)) figure(g, s.p, V.ox + s.p.hip.x * V.s, V.oy + s.p.hip.y * V.s, s.p.size * V.s, s.color, {alpha: .6, plain: true}); g.restore();
      const gone = slots.filter(s => s.lost(T) && !s.out); if (gone.length) text(g, `${gone.map(s => s.name).join(' and ')}, step back into view!`, W / 2, H * .5, u * 6, '#ffd34d');
    } else if (S.phase === 'rest') {
      text(g, S.turns > S.turn + 1 ? 'Nice!' : 'That’s everyone!', W / 2, H * .2, u * 11, '#ffd34d', 'center', null);
      S.up.forEach((id, i) => { const p = person(id), y = H * .38 + i * u * 12; g.fillStyle = p.c; g.beginPath(); g.arc(W * .3, y, u * 3, 0, 7); g.fill(); text(g, p.n, W * .3 + u * 6, y, u * 7, '#fff', 'left', null); text(g, `+${S.last[id] ?? 0}`, W * .7, y, u * 7, '#ffd34d', 'right', null); });
      if (S.next.length) text(g, `Up next: ${S.next.map(id => person(id).n).join(', ')}`, W / 2, H * .82, u * 5, '#fff', 'center', null);
    }
  });
  return {
    update(s) {
      S = s; const k = JSON.stringify([s.turn, s.up, s.phase === 'place' ? 0 : 1, mine()]);
      if (k !== key) {
        const old = key; key = k;
        if (s.phase === 'place') { slots = s.up.map(id => new Slot(person(id))); count = 0; sent = false; game = null; tracker.poses(Math.min(4, slots.length + 1)); }
        else if (s.phase === 'play' && mine() && old && slots.length && slots.every(x => x.base)) {
          let over = false; game = make({slots, api, rand: rng(s.seed), round: s.round, rounds: s.rounds, ps: s.ps, done(scores) { if (over) return; over = true; tell('done', {turn: s.turn, scores}); }});
        }
      }
      draw();
    },
    event() {}, stop() { stop(); document.body.classList.remove('still'); removeEventListener('pointermove', move); removeEventListener('keydown', move); const w = tracker.wanted; tracker.close(); tracker.wanted = w; },
  };
}
export function motionPhone(root, api, info) {
  const box = h('div', 'mm'); root.append(box);
  return {
    update(d) {
      if (!changed(box, [d.phase, d.up, d.who, d.later, d.score, d.camera])) return;
      box.className = 'mm' + (d.up && d.phase !== 'rest' ? ' up' : ''); const skip = h('button', '', 'Skip me'); skip.onclick = () => api.send({t: 'skip'});
      box.replaceChildren(...(d.up && d.phase !== 'rest' ? [h('h2', '', 'You’re up!'), h('p', '', 'Put your phone down and stand in front of the big screen.'), h('p', '', info.brief), ...(d.phase === 'place' ? [skip] : [])]
        : [h('h2', '', d.later === 1 ? 'You’re next!' : d.later ? `${d.later} turns until you` : 'Watch the big screen'), h('p', '', d.phase === 'rest' ? 'Changing over…' : `${d.who.join(', ')} ${d.who.length > 1 ? 'are' : 'is'} playing. Stay out of the camera’s view.`)]), h('p', '', `Your score: ${d.score}`));
      if (!d.camera) box.append(h('p', '', 'Waiting for the camera to be turned on at the big screen.'));
    }, event() {}, stop() {},
  };
}
