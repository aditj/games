// Small checks of setup and pairing, run by test_camera.py.
import assert from 'node:assert/strict'; import {joints, M, perform} from './bodies.mjs'; import {Slot, finish, fix, follow, seat} from '../web/body.js';
const P = (x, z = 3, pose = {}, tint = [.6, .2, .2]) => Object.assign(finish(joints({x, z, tall: 1.75}, pose)), {tint}), UP = {r: [[0, 170], [0, 175]]}, A = 16 / 9, two = () => [new Slot({id: 1, n: 'Ann', c: '#f00'}), new Slot({id: 2, n: 'Ben', c: '#00f'})];
let t = 1; const go = (slots, people, secs, ghosts) => { let g; for (const end = t + secs; t < end; t += .1) g = seat(slots, people(), t, A, ghosts); return g; };
{ const s = two(); go(s, () => [P(.7), P(-.7)], 1); assert.deepEqual(s.map(q => q.name), ['Ann', 'Ben']); assert(s[0].p.hip.x < s[1].p.hip.x, 'names go left to right');
  s[0].ready = true; const x = s[0].p.hip.x; go(s, () => [P(.7), P(-.7), P(0, 1.8, {}, [.1, .1, .8])], 1); assert(Math.abs(s[0].p.hip.x - x) < .05 && s[0].ready, 'someone closer to the camera must not take a place');
  go(s, () => [P(.7)], 1.2); assert(!s.find(q => q.lost(t)).ready, 'whoever left loses their tick'); }
{ const s = two(); go(s, () => [P(.7)], 1); assert(s[0].lost(t) && s[1].name === 'Ben' && s[1].p, 'only the one on the right is here, so Ann is the one missing'); }
{ const s = [new Slot({id: 2, n: 'Ben', c: '#00f'})], ghosts = [{name: 'Ann', x: P(0).hip.x, tint: [.6, .2, .2]}]; assert.equal(go(s, () => [P(0)], 1, ghosts), true); assert(!s[0].p, 'the last player still standing there is not the next one');
  go(s, () => [P(.1, 3, {}, [.2, .4, .7])], .5, ghosts); assert(s[0].p, 'someone in another shirt is'); const q = [new Slot({id: 2, n: 'Ben', c: '#00f'})]; go(q, () => [P(0, 3, UP)], .5, ghosts); assert(q[0].p, 'a raised hand always works'); }
{ const see = (b, o = {}) => { const s = new Slot({id: 1, n: 'A', c: '#fff'}); for (let i = 0; i < 6; i++) s.see(b, 1 + i / 30); return fix(s, {aspect: A, feet: true, light: .5, ...o}); };
  assert.equal(see(P(0)), ''); assert.equal(see(P(0, 1.2)), 'Step back'); assert.equal(see(P(0, 7)), 'Come closer'); assert.equal(see(P(-1.9)), 'Move right'); assert.equal(see(P(1.9)), 'Move left'); assert.equal(see(P(0), {light: .1}), 'Turn on more light'); assert.equal(see(P(0, 3, {squat: .4})), 'Stand up straight'); }
{ const s = two(); s[0].see(P(0), 1); s[1].see(P(.6), 1); const a = P(.4), b = P(.95); follow(s, [b, a], 1.1); assert(s[0].seen === 1.1 && s[1].seen === 1.1 && s[0].p.hip.x < s[1].p.hip.x, 'two people moving the same way keep their places'); }
console.log('camera checks: seating, ghosts, hints and pairing');
