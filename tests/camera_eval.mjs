// Scores the body tracking on pretend people:  node tests/camera_eval.mjs [folder with an older web/]
// Reports real moves caught, missed, and invented, over noise, dropouts, 15/30 fps, late pictures and swaps.
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CAM, M, gauss, joints, perform, rng} from './bodies.mjs';
const here = dirname(fileURLToPath(import.meta.url)), old = process.argv[2], load = src => import('data:text/javascript,' + encodeURIComponent(src));
const KEYS = ['n', 'ls', 'rs', 'le', 're', 'lw', 'rw', 'lh', 'rh', 'lk', 'rk', 'la', 'ra'];

// ---- a pretend camera and pose model ----
const NIGHTS = {                                 // noise is a share of the torso; drop = chance a second of losing a person for 60-400 ms
  'good light, 30 fps': {fps: 30, noise: .012, glitch: .1, drop: .05}, 'dim room, 30 fps': {fps: 30, noise: .03, glitch: .5, drop: .2},
  'phone, 15 fps': {fps: 15, noise: .018, glitch: .25, drop: .1}, 'phone, dim, 15 fps': {fps: 15, noise: .035, glitch: .6, drop: .25},
};
const SHIRT = [[.62, .24, .2], [.2, .42, .62], [.3, .52, .3], [.45, .45, .45]];
function* film(cast, secs, night, seed) {        // yields {t, people: [body...], truth: [cast index...]}
  const r = rng(seed), gone = cast.map(() => 0), bad = cast.map(() => ({lw: 0, rw: 0})), lag = cast.map(() => null); let t = 0;
  while (t < secs) {
    const dt = 1 / night.fps, stamp = t + (r() - .5) * dt * .25, people = [], truth = [];
    const seen = cast.map(([who, script]) => perform(who, script, stamp));
    cast.forEach(([who], i) => {
      const q = seen[i], z = Math.hypot(q.ls.x - q.lh.x, q.ls.y - q.lh.y), size = z || .2;
      if (t > 1.2 && r() < night.drop * dt) gone[i] = t + .06 + r() * .34;
      const hidden = seen.some((o, k) => k !== i && Math.abs(o.lh.x - q.lh.x) < size * .55 && o.la.y > q.la.y);      // someone in front
      const prev = lag[i]; lag[i] = q; if (hidden || t < gone[i]) return;
      const b = {}; for (const k of KEYS) {
        const fast = prev ? Math.hypot(q[k].x - prev[k].x, q[k].y - prev[k].y) / dt / size : 0, arm = k[1] === 'w' || k[1] === 'e' ? 1.8 : 1, blur = Math.min(.2, fast * .012);
        b[k] = {x: q[k].x + gauss(r) * size * (night.noise * arm + blur * .3), y: q[k].y + gauss(r) * size * (night.noise * arm + blur * .3), v: Math.max(.3, .97 - blur * 1.5 - r() * .1)};
        if (prev) { b[k].x += (prev[k].x - q[k].x) * .15; b[k].y += (prev[k].y - q[k].y) * .15; }                     // the model lags a touch
      }
      for (const w of ['lw', 'rw']) { if (r() < night.glitch * dt) bad[i][w] = t + .03 + r() * .12; if (t < bad[i][w]) { b[w] = {x: b[w].x + (r() - .5) * size * 3, y: b[w].y - r() * size * 2, v: .05 + r() * .25}; } }
      b.tint = SHIRT[(who.shirt ?? i) % 4].map(v => v + gauss(r) * .04); people.push(b); truth.push(i);
    });
    const order = people.map((_, i) => [r(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]);     // the model lists people in any order
    yield {t: stamp, people: order.map(i => people[i]), truth: order.map(i => truth[i])}; t += dt;
  }
}

// ---- the two trackers behind one face ----
async function now() {
  const B = await load(readFileSync(join(here, '../web/body.js'), 'utf8'));
  return {name: 'new', slot: i => new B.Slot({id: i, n: 'p' + i, c: '#fff'}), start(ss) { ss.forEach(s => { s.calibrate(); s.sw = new B.Swing(); s.bl = {l: new B.Blade('l'), r: new B.Blade('r')}; }); },
    follow: (ss, ps, t) => { ps.forEach(B.finish); B.follow(ss, ps, t); }, first: (ss, ps, t) => ps.forEach((p, i) => { B.finish(p); ss[i].see(p, t); ss[i].tint = p.tint; }),
    swing: (s, t) => { const r = s.sw.see(s); return r?.v && !(t < s.wait) ? (s.wait = t + 3) : null; }, jump: s => s.air, duck: s => s.ducking,
    cut: s => { let v = 0; for (const h of 'lr') v = Math.max(v, s.bl[h].see(s)?.v || 0); return v > 2.4; }, seen: s => s.seen, B};
}
async function before(dir) {
  globalThis.document = {createElement: () => ({getContext: () => ({}), style: {}}), getElementById: () => 1};
  const m = readFileSync(join(dir, 'motion.js'), 'utf8').replace(/^import .*lib\.js.*$/m, 'const h = 0, css = () => 0, canvas = 0, loop = 0, changed = 0;'), b = readFileSync(join(dir, 'games/bowl.js'), 'utf8').replace(/^import .*$/m, 'const motionScreen = 0, motionPhone = 0, text = 0, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = 0;');
  const O = await load(m + '\nexport {Slot, follow, seat, finish};'), W = await load(b);
  return {name: 'old', slot: i => new O.Slot({id: i, n: 'p' + i, c: '#fff'}), start(ss) { ss.forEach(s => { s.calibrate(); s.arm = {lw: 0, rw: 0}; s.tr = {}; s.wait = 0; }); },
    follow: (ss, ps, t) => { ps.forEach(O.finish); O.follow(ss, ps, t); }, first: (ss, ps, t) => ps.forEach((p, i) => { O.finish(p); ss[i].see(p, t); }),
    swing: (s, t) => { if (t < s.wait || s.lost(t)) return null; const r = W.swing(s, s.arm); if (r) { s.arm = {lw: 0, rw: 0}; s.wait = t + 3; } return r; }, jump: s => s.rise() > .15, duck: s => s.drop() > .28 && s.rise() < .05,
    cut: (s, t) => { let hit = false; if (!s.lost(t)) for (const h of ['lw', 'rw']) { const a = (s.p[h].x - s.p.sh.x) / s.base.size, b = (s.p[h].y - s.p.sh.y) / s.base.size, o = s.tr[h]; s.tr[h] = {a, b, t}; if (o && t - o.t <= .2 && Math.hypot(a - o.a, b - o.b) / Math.max(.008, t - o.t) >= 1.6) hit = true; } return hit; }, seen: s => s.seen};
}

// ---- the tests ----
const pct = (a, b) => b ? `${Math.round(a / b * 100)}%`.padStart(5) : '    -';
const bodies = [{z: 3, tall: 1.75}, {z: 2.4, tall: 1.6}, {z: 3.6, tall: 1.88}, {z: 3, tall: 1.55}];
function run(E, cast, secs, night, seed, on) {
  const ss = cast.filter(c => !c[2]).map((_, i) => E.slot(i)); let ok = false;
  for (const f of film(cast, secs, night, seed)) {
    if (f.t < 1.2) { const ps = f.people.map((p, i) => [f.truth[i], p]).filter(q => q[0] < ss.length).sort((a, b) => a[0] - b[0]).map(q => q[1]); if (ps.length === ss.length) E.first(ss, ps, f.t); continue; }
    if (!ok) { ok = true; E.start(ss); } E.follow(ss, f.people, f.t); on(ss, f.t, f);
  }
}
export function score(E, night, reps = 12) {
  const o = {}, add = (k, hit, of, fake) => { const q = o[k] ||= [0, 0, 0]; q[0] += hit; q[1] += of; q[2] += fake; };
  for (let n = 0; n < reps; n++) {
    CAM.h = [1.1, .75, 1.6][n % 3]; const r = rng(900 + n * 17), who = bodies[n % 4], side = n % 2 ? 'l' : 'r', sd = 50 + n;
    // bowling: real swings, and arm movements that are not
    { const at = [2.5, 6, 9.5], moves = at.map(t => [t, M.bowl(side, .3 + r() * .4, r() * 16 - 8, r() * 45)]), hits = []; run(E, [[who, moves]], 13, night, sd, (ss, t) => E.swing(ss[0], t) && hits.push(t));
      const got = at.map(a => hits.filter(h => h > a + .3 && h < a + 1.6).length); add('bowl: swings', got.filter(Boolean).length, 3, hits.length - got.filter(Boolean).length); }
    for (const k of ['scratch', 'phone', 'wave', 'cheer', 'fold', 'clap']) { let bad = 0; run(E, [[who, [[2.5, M[k](side)], [6.5, M[k](side)]]]], 10, night, sd, (ss, t) => { if (E.swing(ss[0], t)) bad++; }); add('bowl: other arm moves', 0, 0, bad); if (process.env.SPLIT) add('  ' + k, 0, 0, bad); }
    // jumps and ducks. An event counts if it is seen while it happens (+0.15 s).
    const moves = (key, script, want, not) => { const seen = {jump: [], duck: []}; run(E, [[who, script]], 16, night, sd, (ss, t) => { if (t - E.seen(ss[0]) > .3) return; if (E.jump(ss[0])) seen.jump.push(t); if (E.duck(ss[0])) seen.duck.push(t); });
      const times = seen[want], real = script.filter(s => s[1].on !== undefined), hit = real.filter(([a, m]) => times.some(t => t > a + m.on - .02 && t < a + m.off + .15)).length;
      let fake = 0, last = -9; for (const t of times) if (!real.some(([a, m]) => t > a - .1 && t < a + m.len + .3)) { if (t - last > .4) fake++; last = t; } add(key, hit, real.length, fake); };
    const J = () => M.jump(.12 + r() * .22), walk = M.go(0, -.8, 1.3), back = M.go(0, .8, 1.3);
    moves('hop: jumps', [[2.5, J()], [5, J()], [7.5, J()], [10, J()], [12.5, J()]], 'jump'); moves('hop: ducks', [[2.5, M.squat(.3 + r() * .2)], [5.5, M.bend()], [8.5, M.squat(.35)], [11.5, M.bend()]], 'duck');
    moves('hop: tiptoes and walking', [[2.5, M.tiptoe()], [5, walk], [8, M.tiptoe()], [10.5, back], [13, M.tiptoe()]], 'jump'); moves('hop: walking, seen as ducks', [[2.5, walk], [6, back], [9, walk], [12, M.go(.5, .8, 1.3)]], 'duck');
    moves('hop: jumps after coming closer', [[2, walk], [5, J()], [7.5, J()], [10, J()], [12.5, J()]], 'jump'); moves('hop: ducks after coming closer', [[2, walk], [5, M.squat(.35)], [8, M.bend()], [11, M.squat(.35)]], 'duck');
    // sword hands
    { const at = [2, 3.5, 5, 6.5, 8]; let fake = 0; const got = new Set(); run(E, [[who, at.map(t => [t, M.slash(side, 1, .18 + r() * .15)])]], 10, night, sd, (ss, t) => { if (!E.cut(ss[0], t)) return; const i = at.findIndex(a => t > a && t < a + 1.05); i < 0 ? fake++ : got.add(i); }); add('fruit: slashes', got.size, 5, fake); }
    // who is who: share of looks where a player's slot holds the right body
    const same = (key, cast, secs, twin) => { let good = 0, all = 0; if (twin) cast.forEach(c => c[0] = {...c[0], shirt: 0}); run(E, cast, secs, night, sd, (ss, t, f) => { ss.forEach((s, i) => { if (Math.abs(E.seen(s) - f.t) > 1e-6) return; all++; const b = s.hist.at(-1), k = f.truth.findIndex((_, j) => f.people[j] === b.raw); const j = k >= 0 ? k : f.people.reduce((q, p, z) => Math.abs(p.lh.x - s.p.lh.x) < Math.abs(f.people[q].lh.x - s.p.lh.x) ? z : q, 0); if (f.truth[j] === i) good++; }); }); add(key, good, all, 0); };
    const A = {x: -.7, z: 3, tall: 1.75}, B = {x: .7, z: 3.2, tall: 1.65}, X = () => [[A, [[2, M.go(1.4, .35, 1.1 + r())], [6, M.go(-1.4, -.35, 1.1 + r())]]], [B, [[2, M.go(-1.4, 0, 1.1 + r())], [6, M.go(1.4, 0, 1.1 + r())]]]];
    same('who: two cross over', X(), 10); same('who: two cross, same shirts', X(), 10, true);
    same('who: someone walks behind', [[A, []], [B, []], [{x: -2.6, z: 4.7, tall: 1.8}, [[2, M.go(5.2, 0, 4)], [7, M.go(-5.2, 0, 4)]], true]], 12);
    same('who: player steps out and back', [[A, [[2, M.go(-2.6, 0, 1)], [5, M.go(2.4, 0, 1)]]], [B, []]], 9);
  }
  return o;
}
// Steadiness and delay of a hand: jitter while still (mm), and how far behind the drawn hand is while moving (ms).
export function feel(E, night) {
  CAM.h = 1.1;
  let still = [], late = []; const who = bodies[0], mm = 1000 * who.z / CAM.f;
  run(E, [[who, []]], 6, night, 5, (ss, t) => { if (t > 2) still.push(ss[0].p.rw.y); }); let j = 0; for (let i = 1; i < still.length; i++) j += (still[i] - still[i - 1]) ** 2; j = Math.sqrt(j / still.length) * mm;
  const sweep = [[2, Object.assign(t => ({r: [[0, 90 + 60 * Math.sin(t * 5)], [0, 90 + 60 * Math.sin(t * 5)]]}), {})]], tr = [];
  run(E, [[who, sweep]], 9, {...night, glitch: 0, drop: 0}, 5, (ss, t) => { if (t > 3) for (const d of [.0, .008, .016, .024]) { const p = ss[0].at ? ss[0].at(t + d) : ss[0].p; tr.push([t + d, p.rw.y]); } });
  let best = [9, 0]; for (let L = -.06; L < .2; L += .004) { let e = 0; for (const [t, y] of tr) e += (perform(who, sweep, t - L).rw.y - y) ** 2; if (e < best[0]) best = [e, L]; }
  return [j, best[1] * 1000];
}
const engines = [...(old ? [await before(old)] : []), await now()], all = {};
for (const E of engines) { const total = all[E.name] = {}; for (const [n, night] of Object.entries(NIGHTS)) { const s = score(E, night); for (const k in s) { const q = total[k] ||= {}; q[n] = s[k]; } (total['hand jitter mm / delay ms'] ||= {})[n] = feel(E, night); } }
if (process.argv.includes('--json') || !process.stdout.isTTY && process.env.JSON) console.log(JSON.stringify(all)); else {
  for (const E of engines) { console.log(`\n${E.name.toUpperCase()}`.padEnd(37) + Object.keys(NIGHTS).map(n => n.padEnd(21)).join('')); for (const [k, row] of Object.entries(all[E.name])) console.log(k.padEnd(36) + Object.values(row).map(q => (q.length === 2 ? `${q[0].toFixed(1)} mm, ${q[1].toFixed(0)} ms` : `${pct(q[0], q[1])}  false ${q[2]}`).padEnd(21)).join('')); }
}
