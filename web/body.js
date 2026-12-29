// The maths behind the camera games: steadying the body tracker, telling people apart, and reading
// jumps, ducks, bowling swings and sword hands. No page, camera or drawing here, so tests/camera_eval.mjs can run it.
//
// Units: 1 = the picture's height. Mirrored: moving to your right moves you right on screen.
// A "torso" (shoulders to hips, about half a metre) is the ruler for everything, so distance and height don't matter.
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mix = (a, b, f) => a + (b - a) * f;
const IDX = {n: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28};
export const JOINTS = Object.keys(IDX);
const CORE = {n: 1, ls: 1, rs: 1, lh: 1, rh: 1}, HIPS = {lh: 1, rh: 1, ls: 1, rs: 1};
const mid = (a, b) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});
const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

export function body(lm, aspect) {
  const p = {}; for (const k in IDX) { const q = lm[IDX[k]]; p[k] = {x: (1 - q.x) * aspect, y: q.y, v: q.visibility ?? 1}; }
  return finish(p);
}
// size: shoulders to hips. big: how large they look even when bent over (then the torso looks short but the shoulders don't).
export function finish(p) {
  p.sh = mid(p.ls, p.rs); p.hip = mid(p.lh, p.rh); p.size = Math.max(.02, Math.hypot(p.sh.x - p.hip.x, p.sh.y - p.hip.y));
  p.big = Math.max(p.size, Math.abs(p.ls.x - p.rs.x) * 1.35); return p;
}

// ---- One Euro filter: steady when still, quick when moving (Casiez et al., 2012) ----
const alpha = (cut, dt) => 1 / (1 + 1 / (6.2832 * cut * dt));
class Joint {
  constructor(q, t) { this.x = this.rx = q.x; this.y = this.ry = q.y; this.vx = this.vy = 0; this.t = this.good = t; this.odd = null; }
  see(q, t, size, min, beta) {
    const dt = t - this.t; if (dt <= 0) return;
    const wx = (q.x - this.rx) / dt, wy = (q.y - this.ry) / dt, a = alpha(5, dt); this.vx = mix(this.vx, wx, a); this.vy = mix(this.vy, wy, a);
    const f = alpha(min + beta * Math.hypot(this.vx, this.vy) / size, dt); this.x = mix(this.x, q.x, f); this.y = mix(this.y, q.y, f);
    this.rx = q.x; this.ry = q.y; this.t = this.good = t; this.odd = null;
  }
}

// ---- one person who is playing ----
const TRUST = .35, FASTEST = 24;                  // least visibility to believe; torsos a second no hand can beat (about 12 m/s)
export class Slot {
  constructor(p) { this.id = p.id; this.name = p.n; this.color = p.c; this.forget(); }
  forget() { this.p = null; this.seen = -9; this.n = 0; this.j = null; this.hist = []; this.base = null; this.still = []; this.off = 0; this.tint = null; this.air = this.ducking = false; this.sprung = this.sank = -9; this.lastAir = this.lastDuck = -9; this.jumps = 0; this.ready = false; this.good = 0; this.hand = 0; this.fresh = 0; }
  // t is when the camera took the picture, not when we got round to it: speeds are only right that way.
  see(b, t) {
    const gap = t - this.seen; if (this.p && gap <= 0) return;
    if (!this.p || gap > .5) { this.j = {}; for (const k of JOINTS) this.j[k] = new Joint(b[k], t); if (gap > .5) this.hist = []; }
    const size = this.base?.size || b.size, p = {};
    for (const k of JOINTS) {
      const j = this.j[k], q = b[k];
      if (t > j.t) {
        const jump = Math.hypot(q.x - j.rx, q.y - j.ry) / size, wild = jump > .5 && jump / (t - j.t) > FASTEST;
        // One wild sample is a glitch. Two that agree with each other are real.
        if ((CORE[k] || q.v >= TRUST) && (!wild || (j.odd && Math.hypot(q.x - j.odd.x, q.y - j.odd.y) / size < .6)))
          { if (wild || t - j.good > .3) { const v = new Joint(q, t); this.j[k] = v; } else j.see(q, t, size, HIPS[k] ? 2.2 : 1.8, HIPS[k] ? 2.4 : 2); }
        else j.odd = {x: q.x, y: q.y};
      }
    }
    for (const k of JOINTS) { const j = this.j[k]; p[k] = {x: j.x, y: j.y, v: b[k].v, ok: CORE[k] ? true : t - j.good < .02}; }
    const hx = (p.lh.x + p.rh.x) / 2, hy = (p.lh.y + p.rh.y) / 2;           // a limb we can't see moves along with the body
    if (this.p) for (const k of JOINTS) if (!p[k].ok) { const j = this.j[k]; j.x += hx - this.p.hip.x; j.y += hy - this.p.hip.y; j.rx = j.x; j.ry = j.y; j.vx = j.vy = 0; p[k].x = j.x; p[k].y = j.y; }
    this.p = finish(p); this.seen = t; this.n++; this.hist.push({t, p, raw: b}); while (this.hist[0].t < t - 1) this.hist.shift();
    this.big = this.big && gap < .5 ? mix(this.big, p.big, .15) : p.big;
    if (this.base) { this.settle(t); this.read(t); }
  }
  lost(t, after = .6) { return t - this.seen > after; }
  // Where to draw them now: the last look, carried forward a little along each joint's path.
  at(t) {
    if (!this.p) return null; const lead = clamp(t - this.seen, 0, .1) * .75, p = {}; if (lead < .002) return this.p;
    for (const k of JOINTS) { const j = this.j[k], q = this.p[k]; p[k] = {x: q.x + j.vx * lead, y: q.y + j.vy * lead, v: q.v, ok: q.ok}; } return finish(p);
  }

  // ---- what "standing" looks like for this person ----
  calibrate() {
    const last = this.seen, h = this.hist.filter(x => x.t > last - .7), m = f => median(h.map(x => f(x.p))); if (!h.length) return;
    this.base = {hip: {x: m(p => p.hip.x), y: m(p => p.hip.y)}, sh: {x: m(p => p.sh.x), y: m(p => p.sh.y)}, n: m(p => p.n.y), size: m(p => p.size)}; this.still = []; this.off = 0;
  }
  // People shuffle about, and coming closer looks like growing. Follow them only while they stand still, and never
  // learn a jump or a duck as "standing" unless it goes on for so long that it must be how they stand now.
  settle(t) {
    const p = this.p, b = this.base, j = this.j, speed = Math.abs(j.lh.vy + j.rh.vy + j.ls.vy + j.rs.vy) / 4 / b.size, odd = Math.max(Math.abs(this.rise()), Math.abs(this.drop()));
    if (odd < .13) this.off = 0; else this.off ||= t;
    if (speed > .5 || (this.off && t - this.off < 1.6)) return;
    if (this.off) { this.still = this.still.filter(s => s.t > t - .3); if (this.still.length < 4) { this.still.push(sample(p, t)); if (this.still.length < 4) return; } }
    this.still.push(sample(p, t)); while (this.still[0].t < t - 2.5) this.still.shift(); if (this.still.length < 4) return;
    const m = k => median(this.still.map(s => s[k])); b.hip = {x: b.hip.x, y: m('hip')}; b.sh = {x: b.sh.x, y: m('sh')}; b.n = m('n'); b.size = m('size');
  }
  rise() { return Math.min(1.6 * (this.base.hip.y - this.p.hip.y), 1.6 * (this.base.sh.y - this.p.sh.y), .5 * (this.base.hip.y - this.p.hip.y + this.base.sh.y - this.p.sh.y)) / this.base.size; }    // + in the air: hips AND shoulders go up
  drop() { return ((this.p.sh.y - this.base.sh.y) * .6 + (this.p.n.y - this.base.n) * .4) / this.base.size; }       // + when ducking
  // big: 1 = normal, less = smaller movements count
  read(t) {
    const need = this.need || 1, r = this.rise(), v = -(this.j.lh.vy + this.j.rh.vy) / 2 / this.base.size; if (v > 1.6 * need) this.sprung = t;
    if (!this.air && r > .15 * need && t - (this.sprung ?? -9) < .3) { this.air = true; this.jumps++; } else if (this.air && r < .07 * need) this.air = false;
    if (this.air) this.lastAir = t;
    const d = this.drop(), sink = (this.j.ls.vy + this.j.rs.vy) / 2 / this.base.size; if (sink > .9 * need) this.sank = t;       // walking closer sinks too, but slowly
    if (!this.ducking && !this.air && d > .28 * need && t - (this.sank ?? -9) < .35) this.ducking = true; else if (this.ducking && (this.air || d < .18 * need)) this.ducking = false;
    if (this.ducking) this.lastDuck = t;
  }
}
const sample = (p, t) => ({t, hip: p.hip.y, sh: p.sh.y, n: p.n.y, size: p.size});

// ---- who is who ----
const tintGap = (a, b) => a && b ? Math.min(1, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / .45) : null;
// How badly body b fits slot s (null = can't be them): where they were heading, how big they look, and the colour of their top.
export function misfit(s, b, t) {
  if (!s.p) return null; const gap = t - s.seen, c = tintGap(s.tint, b.tint), go = Math.min(gap, .5), jv = s.j, vx = (jv.lh.vx + jv.rh.vx) / 2;
  const x = s.p.hip.x + vx * go, d = Math.hypot(b.hip.x - x, (b.hip.y - s.p.hip.y) * .5) / s.big, r = Math.abs(Math.log(b.big / s.big));
  if (d > Math.min(6, 1.1 + 3.2 * gap) || r > (gap > 1 ? .5 : .4)) return null;
  if (c !== null && c > (gap > .25 ? .5 : .7)) return null;      // wearing something else: not them
  return d + r * 1.5 + (c === null ? 0 : c * 2.5);
}
// Try every pairing and keep the best, so one person's nearest match can't steal another's.
export function follow(slots, people, t) {
  const cost = slots.map(s => people.map(b => s.out && s.lost(t) ? null : misfit(s, b, t))); let best = Infinity, pick = [];
  const go = (i, used, sum, row) => {
    if (sum >= best) return; if (i === slots.length) { best = sum; pick = row; return; }
    people.forEach((b, k) => { if (!(used & 1 << k) && cost[i][k] !== null) go(i + 1, used | 1 << k, sum + cost[i][k], [...row, k]); }); go(i + 1, used, sum + 4, [...row, -1]);
  };
  go(0, 0, 0, []);
  const crowd = (b) => people.some(o => o !== b && Math.abs(o.hip.x - b.hip.x) < Math.max(o.big, b.big) * 1.1);
  slots.forEach((s, i) => { const b = people[pick[i]]; if (!b) return; s.see(b, t); if (b.tint && !crowd(b)) { const f = (tintGap(s.tint, b.tint) ?? 0) < .35 ? .2 : .03; s.tint = s.tint ? s.tint.map((v, k) => mix(v, b.tint[k], f)) : b.tint; } });
  return people.filter((_, k) => !pick.includes(k));             // strangers
}
export const handUp = p => ['l', 'r'].some(s => p[s + 'w'].v > .5 && p[s + 'w'].y < p.n.y - p.big * .12 && p[s + 'e'].y < p.sh.y + p.big * .25);
// Before a turn: fill the places, left to right. The same body keeps its place (and its tick) unless it leaves;
// someone else can only take over by raising a hand. `ghosts` played last and may still be standing there.
export function seat(slots, people, t, aspect, ghosts = []) {
  const who = slots.map(s => ({id: s.id, name: s.name, color: s.color})), extra = follow(slots, people, t).filter(b => b.big > .07);
  const ghost = b => !handUp(b) && ghosts.some(g => Math.abs(g.x - b.hip.x) / b.big < 1.3 && (tintGap(g.tint, b.tint) ?? 0) < .3);
  const score = b => b.big - Math.abs(b.hip.x - aspect / 2) * .12 + (handUp(b) ? 9 : 0); extra.sort((a, b) => score(b) - score(a));
  let ghosted = false;
  for (const b of extra) {
    if (ghost(b)) { ghosted = true; continue; }
    const s = slots.find(s => s.lost(t)) || (handUp(b) && [...slots].filter(s => !s.ready).sort((a, c) => a.big - c.big)[0]); if (!s) break;
    s.forget(); s.see(b, t); s.tint = b.tint || null;
  }
  for (const s of slots) if (s.lost(t)) s.ready = false, s.good = 0;
  // Names go by where you stand. With someone still missing, take the places nearest to where people are.
  const n = slots.length, here = slots.filter(s => s.p && !s.lost(t)).sort((a, b) => a.p.hip.x - b.p.hip.x), away = slots.filter(s => !here.includes(s)); let best = 1e9, spots = [];
  const go = (k, from, sum, row) => { if (k === here.length) { if (sum < best) { best = sum; spots = row; } return; } for (let i = from; i <= n - (here.length - k); i++) go(k + 1, i + 1, sum + Math.abs(here[k].p.hip.x / aspect - (i + .5) / n), [...row, i]); }; go(0, 0, 0, []);
  for (let i = 0; i < n; i++) { const k = spots.indexOf(i); slots[i] = k < 0 ? away.shift() : here[k]; } slots.forEach((s, i) => Object.assign(s, who[i]));
  return ghosted;
}
// One thing to put right, most important first ('' = good). Directions are as the player sees them.
export function fix(s, {aspect, feet, light, slots = [s], patient}) {
  const p = s.p, z = p.big, head = p.n.y - z * .5;
  if (light < .16) return 'Turn on more light';
  if (head < 0 || p.hip.y > .97 || z > .42) return 'Step back';
  if (z < .1) return 'Come closer';
  if (p.hip.x < z * .75) return 'Move right'; if (p.hip.x > aspect - z * .75) return 'Move left';
  if (slots.some(o => o !== s && o.p && Math.abs(o.p.hip.x - p.hip.x) < z * 1.1)) return 'Spread out';
  if (feet && !patient && (Math.max(p.la.y, p.ra.y) > 1 || Math.min(p.la.v, p.ra.v) < .3)) return 'Step back: show your feet';
  const legs = Math.min(p.la.v, p.ra.v) > .5 && ((p.la.y + p.ra.y) / 2 - p.hip.y) / z < 1.3; if (!patient && (legs || p.size < z * .72)) return 'Stand up straight';
  const v = (s.j.lh.vx + s.j.rh.vx) / 2 / z, w = (s.j.lh.vy + s.j.rh.vy) / 2 / z; if (Math.hypot(v, w) > .6) return 'Stand still';
  return '';
}

// ---- a bowling swing, with either hand ----
// The hand hangs low, then comes up fast on a nearly straight arm. Scratching, waving and phone-holding bend the elbow;
// cheering lifts both hands.
export class Swing {
  constructor(need = 2.4) { this.need = need; this.easy = false; this.reset(); }        // easy: take almost anything, for someone whose swing isn't being seen
  reset() { this.s = {l: {low: 0, since: 0}, r: {low: 0, since: 0}}; this.near = null; }
  see(slot) {                                     // null, {v, ang, spin, hand}, or {hint}
    const h = slot.hist, now = h.at(-1), z = slot.base?.size; if (!now || !z || now.t !== slot.seen) return null; const up = (p, k) => (p[k].y - p.sh.y) / z;     // 0 = shoulder height, 1 = hips
    for (const side of ['l', 'r']) {
      const a = this.s[side], w = side + 'w', e = side + 'e', other = side === 'l' ? 'rw' : 'lw'; if (!now.p[w].ok) continue;
      const y = up(now.p, w); if (y > .82) { a.since ||= now.t; a.low = now.t; a.done = false; continue; }
      const held = a.low - a.since; if (a.done || !a.since) { a.since = 0; continue; }
      if (now.t - a.low > .75) { a.since = 0; continue; }
      const prev = h.at(-2); if (y > .55 || (y > .22 && prev && up(prev.p, w) - y > .03)) continue;       // still on its way up: a bent elbow shows best near the top
      const path = h.filter(q => q.t >= a.low - .001 && q.p[w].ok); if (path.length < 2) continue;
      if (held < .1 && slot.n > 12) { a.done = true; continue; }
      let fast = 0; for (let i = 1; i < path.length; i++) { let k = i - 1; while (k > 0 && path[i].t - path[k].t < .055) k--; fast = Math.max(fast, (path[k].raw[w].y - path[i].raw[w].y) / (path[i].t - path[k].t) / z); }
      // A straight arm's elbow comes up half as far as its hand. Judge it where the forearm would show.
      const bends = path.filter(q => up(q.p, w) < .82 && up(q.p, w) > -.1 && q.p[e].v > .3).map(q => (2 * up(q.p, e) - up(q.p, w))), bend = bends.length ? Math.max(...bends.slice(-2)) : 0;
      const both = up(now.p, other) < .72 && now.p[other].ok;
      if (y < -.35) a.done = true;                // over the top: decide on what we have
      if (both) { a.done = true; continue; }
      if (!this.easy && Math.abs(now.p[w].x - now.p[side + 's'].x) / z > .72 || path.some(q => q.p[e].v > .3 && Math.abs(q.p[e].x - q.p[side + 's'].x) / z > (this.easy ? 1 : .48))) { a.done = true; continue; }      // out to the side: a wave
      if (bend > (this.easy ? .85 : .52)) { if (y < 0) a.done = true; continue; }
      if (fast < (this.easy ? Math.min(this.need, 1.5) : this.need)) { if (y < 0) { a.done = true; return {hint: 'Swing a bit faster'}; } continue; }
      const last = path.at(-1), first = path[0], dy = (first.p[w].y - last.p[w].y) / z, dx = (last.p[w].x - first.p[w].x - (last.p.sh.x - first.p.sh.x)) / z; if (dy < .3) continue;
      let spin = 0; if (path.length >= 5) { const tm = (first.t + last.t) / 2, m = path.reduce((q, r) => Math.abs(r.t - tm) < Math.abs(q.t - tm) ? r : q), d1 = (m.p[w].x - first.p[w].x) / z, d2 = (last.p[w].x - m.p[w].x) / z; spin = (d2 - d1) / dy; }
      this.reset(); return {v: clamp(5.4 + Math.max(0, fast - this.need) * .42, 5.4, 11), ang: soft(dx / dy, .2), spin: soft(spin, .3), hand: side, fast};
    }
    return null;
  }
}
const soft = (v, free) => Math.sign(v) * clamp(Math.abs(v) - free, 0, 1);      // forgive a slightly crooked arm

// ---- hands as swords ----
export class Blade {
  constructor(side) { this.w = side + 'w'; this.e = side + 'e'; this.last = null; this.n = -1; this.past = []; }
  // The newest piece of the hand's path, in torsos from the shoulders: {a, b, t0, t1, v} or null.
  see(s) {
    if (s.n === this.n || !s.p) return null; this.n = s.n; const p = s.p, z = s.base.size, w = p[this.w], e = p[this.e]; if (!w.ok) return null;
    const q = {x: (w.x + (w.x - e.x) * .3 - p.sh.x) / z, y: (w.y + (w.y - e.y) * .3 - p.sh.y) / z, t: s.seen}, o = this.last; this.last = q; const gap = o ? q.t - o.t : 9; if (gap < .5) this.pace = mix(this.pace || gap, gap, .2); if (gap > clamp((this.pace || 0) * 1.8, .16, .35)) { this.past = [q]; return null; }
    this.past.push(q); while (this.past.length > 2 && q.t - this.past[1].t >= .06) this.past.shift();      // speed over 60 ms or more: a tremble isn't a slash
    const s0 = this.past[0], d = Math.hypot(q.x - s0.x, q.y - s0.y); return {a: o, b: q, t0: o.t, t1: q.t, v: d < .26 ? 0 : d / (q.t - s0.t)};
  }
}
// Closest a hand came to something that was also moving. where(t) -> [x, y]
export function reach(c, where, shift = 0) {
  let best = 9; for (let i = 0; i <= 6; i++) { const f = i / 6, [x, y] = where(mix(c.t0, c.t1, f) + shift); best = Math.min(best, Math.hypot(mix(c.a.x, c.b.x, f) - x, mix(c.a.y, c.b.y, f) - y)); } return best;
}
