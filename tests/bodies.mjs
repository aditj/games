// Pretend people for testing the camera games. Pure maths: used by camera_eval.mjs (skeletons) and
// devtools/camvideo.py (painted people for a fake webcam). Metres, a real pinhole camera, no browser.
const D = Math.PI / 180, ease = f => { f = Math.min(1, Math.max(0, f)); return f * f * (3 - 2 * f); };
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r() * .999999)) * Math.cos(6.2832 * r());
export const CAM = {h: 1.1, f: .5 / Math.tan(21 * D), aspect: 16 / 9};      // h: how high it stands. It is tipped to keep someone 3 m away in the middle.
// Mirrored picture coordinates, like motion.js: 1 = picture height, x grows to the right on screen.
const project = ([x, y, z]) => ({x: CAM.aspect / 2 + CAM.f * x / z, y: .5 - CAM.f * (y - CAM.h) / z - CAM.f * (CAM.h - 1.0) / 3, v: 1});
const limb = (o, side, len, [fwd, out]) => { const a = fwd * D, b = out * D; return [o[0] + Math.sin(b) * side * len, o[1] - Math.cos(b) * Math.cos(a) * len, o[2] - Math.cos(b) * Math.sin(a) * len]; };
const REST = {x: 0, z: 0, lift: 0, squat: 0, lean: 0, l: [[4, 7], [10, 5]], r: [[4, 7], [10, 5]]};
// who: {x, z (metres from the camera), tall}. pose: changes to REST. Returns the 13 joints the games use.
export function joints(who, pose = {}) {
  const p = {...REST, ...pose}, H = who.tall || 1.72, X = (who.x || 0) + p.x, Z = (who.z || 3) + p.z, q = {};
  const hip = [X, H * .53 + p.lift - p.squat, Z + (p.squat > .1 ? .12 : 0)], a = p.lean * D, up = (d, dx = 0) => [X + dx, hip[1] + Math.cos(a) * d, hip[2] - Math.sin(a) * d];
  q.lh = [X - .1, hip[1], hip[2]]; q.rh = [X + .1, hip[1], hip[2]]; q.ls = up(H * .285, -.18); q.rs = up(H * .285, .18); q.n = up(H * .405); q.n[2] -= .1;
  for (const [s, side] of [['l', -1], ['r', 1]]) {
    q[s + 'e'] = limb(q[s + 's'], side, H * .17, p[s][0]); q[s + 'w'] = limb(q[s + 'e'], side, H * .155, p[s][1]);
    q[s + 'a'] = [X + side * .12, .06 + p.lift, Z]; q[s + 'k'] = [X + side * (.11 + p.squat * .2), (hip[1] + q[s + 'a'][1]) / 2, Z - p.squat * .5];
  }
  const o = {}; for (const k in q) o[k] = project(q[k]); return o;
}
// ---- moves: each is f(t since it began) -> pose, or null once finished ----
const arms = (s, a, b) => s === 'l' ? {l: [a, b]} : {r: [a, b]};
const keys = list => t => {                      // [[time, number or array], ...] with smooth steps between
  let i = 1; while (i < list.length && t > list[i][0]) i++; if (i >= list.length) return list.at(-1)[1];
  const [t0, a] = list[i - 1], [t1, b] = list[i], f = ease((t - t0) / (t1 - t0)); return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * f) : a + (b - a) * f;
};
const one = (s, len, up, fo) => { const u = keys(up), f = keys(fo); return Object.assign(t => t > len ? null : arms(s, u(t), f(t)), {len}); };
const both = (len, up, fo) => { const u = keys(up), f = keys(fo); return Object.assign(t => t > len ? null : {l: [u(t), f(t)], r: [u(t), f(t)]}, {len}); };
const R0 = [4, 7], F0 = [10, 5];
export const M = {
  // back .45 s, forward over `dur`; cross = degrees the arm drifts sideways; bend = elbow bend at the finish
  bowl: (s, dur = .4, cross = 0, bend = 15) => one(s, 1.7 + dur, [[0, R0], [.45, [-42, 8]], [.45 + dur, [112, 7 + cross]], [.75 + dur, [112, 7 + cross]], [1.6 + dur, R0]], [[0, F0], [.45, [-35, 6]], [.45 + dur, [112 + bend, 7 + cross]], [.75 + dur, [112 + bend, 7 + cross]], [1.6 + dur, F0]]),
  scratch: s => one(s, 2, [[0, R0], [.4, [35, 35]], [1.4, [35, 35]], [1.9, R0]], [[0, F0], [.4, [168, -25]], [1.4, [160, -30]], [1.9, F0]]),
  phone: s => one(s, 2.4, [[0, R0], [.35, [25, 8]], [1.8, [25, 8]], [2.3, R0]], [[0, F0], [.35, [120, -15]], [1.8, [120, -15]], [2.3, F0]]),
  wave: s => one(s, 2.6, [[0, R0], [.45, [10, 75]], [2, [10, 75]], [2.5, R0]], [[0, F0], [.45, [5, 160]], [.75, [5, 195]], [1.05, [5, 150]], [1.35, [5, 195]], [1.65, [5, 150]], [2, [5, 170]], [2.5, F0]]),
  cheer: () => both(2, [[0, R0], [.35, [150, 20]], [1.2, [160, 20]], [1.8, R0]], [[0, F0], [.35, [165, 10]], [1.2, [170, 10]], [1.8, F0]]),
  fold: () => both(2.4, [[0, R0], [.5, [30, 8]], [1.8, [30, 8]], [2.3, R0]], [[0, F0], [.5, [85, -65]], [1.8, [85, -65]], [2.3, F0]]),
  clap: () => both(2, [[0, R0], [.35, [35, 10]], [1.6, [35, 10]], [2, R0]], [[0, F0], [.35, [85, 20]], [.55, [85, -30]], [.75, [85, 20]], [.95, [85, -30]], [1.15, [85, 20]], [1.35, [85, -30]], [1.6, [85, 0]], [2, F0]]),
  jump: (h = .28) => { const v = Math.sqrt(2 * 9.81 * h), air = 2 * v / 9.81, dip = keys([[0, 0], [.18, .11], [.27, 0]]), land = keys([[0, 0], [.09, .1], [.3, 0]]); return Object.assign(t => t < .27 ? {squat: dip(t)} : t < .27 + air ? {lift: v * (t - .27) - 4.905 * (t - .27) ** 2, ...(h > .2 ? {l: [[20, 30], [40, 30]], r: [[20, 30], [40, 30]]} : {})} : t < .6 + air ? {squat: land(t - .27 - air)} : null, {len: .6 + air, on: .27, off: .27 + air}); },
  tiptoe: () => { const k = keys([[0, 0], [.4, .075], [1.2, .075], [1.6, 0]]); return Object.assign(t => t > 1.7 ? null : {lift: k(t)}, {len: 1.7}); },
  squat: (d = .42) => { const k = keys([[0, 0], [.26, d], [.75, d], [1.05, 0]]); return Object.assign(t => t > 1.1 ? null : {squat: k(t), lean: k(t) * 40}, {len: 1.1, on: .2, off: .85}); },
  bend: () => { const k = keys([[0, 0], [.28, 62], [.75, 62], [1.05, 0]]); return Object.assign(t => t > 1.1 ? null : {lean: k(t), squat: k(t) / 62 * .1}, {len: 1.1, on: .2, off: .85}); },
  go: (dx, dz, len = 1.2) => { const f = keys([[0, 0], [len, 1]]); return Object.assign(t => ({x: dx * f(t), z: dz * f(t)}), {len}); },
  slash: (s, dir = 1, dur = .22) => one(s, dur + .5, [[0, R0], [.2, [70, 60 * dir]], [.2 + dur, [70, -50 * dir]], [.5 + dur, R0]], [[0, F0], [.2, [80, 80 * dir]], [.2 + dur, [70, -60 * dir]], [.5 + dur, F0]]),
  // a dance pose from the four angles MOVES uses (0 = screen right, 90 = up)
  hold: ([lu, lf, ru, rf], len = 1.6) => { const L = a => [0, 270 - a], Q = a => [0, a + 90]; return Object.assign(t => t > len ? null : {l: [L(lu), L(lf)], r: [Q(ru), Q(rf)]}, {len}); },
};
// script: [[start time, move], ...]. Walks (`go`) add up; everything else overrides the resting pose.
export function perform(who, script, t) {
  const p = {x: Math.sin(t * .9 + (who.x || 0) * 7) * .015, z: 0}; for (const [at, m] of script) if (t >= at) { const q = m(t - at); if (!q) continue; const {x = 0, z = 0, ...rest} = q; p.x += x; p.z += z; Object.assign(p, rest); }
  return joints(who, p);
}
