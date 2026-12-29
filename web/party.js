// The parts of the lobby, "how to play" and results that the big screen and the phones share.
import {h, css} from '/lib.js';

export const GROUPS = [['top', '⭐', 'Good for'], ['quick', '⚡', 'Quick'], ['mind', '🕵️', 'Mind games'], ['draw', '✏️', 'Drawing'], ['move', '📷', 'Camera'], ['adult', '🌶️', '18+']];
const PAINT = {ice: ['#36c5f0', '#1668b8'], fuse: ['#ff8a3c', '#c4262e'], ship: ['#7a6bff', '#2a1f8f'], mafia: ['#c23a4b', '#3a0f2a'], heist: ['#4d5b8c', '#141a38'],
  scribble: ['#ffc53d', '#e8652b'], gallery: ['#ff7eb6', '#8a2f8f'], bowl: ['#33c48d', '#0c6b62'], hurdle: ['#ffab40', '#c2417a'], dance: ['#e056fd', '#5b1fa8'], fruit: ['#8ddb52', '#1c7a4a']};
const hash = s => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
export function paintOf(card) {
  if (PAINT[card.id]) return PAINT[card.id];
  const a = card.adult ? 325 + hash(card.id) % 45 : hash(card.id) % 360;
  return [`hsl(${a} 72% 56%)`, `hsl(${a + 35} 68% 27%)`];
}

css('party', `
.art { position:relative; overflow:hidden; display:grid; place-items:center; background:linear-gradient(145deg,var(--a),var(--b)) }
.art::before { content:''; position:absolute; inset:-60%; background:repeating-conic-gradient(#ffffff17 0 9deg,#0000 9deg 24deg) }
.art::after { content:''; position:absolute; inset:0; background:radial-gradient(circle at 50% 42%,#ffffff40,#0000 58%) }
.art span { position:relative; z-index:1; line-height:1; filter:drop-shadow(0 .08em .06em #0006) }
.pg { display:block; overflow:visible; flex:none }
.steps { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:.7em; text-align:left }
.steps li { display:flex; align-items:center; gap:.7em; line-height:1.15 }
.steps li i { flex:none; width:1.9em; height:1.9em; border-radius:50%; background:#ffd34d; color:#0b3a53; display:grid; place-items:center; font-style:normal; font-weight:900 }
`);

/** A game's picture: its icon on its own colours. */
export function art(card, cls = '') {
  const e = h('div', 'art ' + cls, h('span', '', card.icon)), [a, b] = paintOf(card);
  e.style.setProperty('--a', a); e.style.setProperty('--b', b); e.setAttribute('aria-hidden', 'true'); return e;
}
export const steps = card => h('ol', 'steps', ...(card.steps || [card.how]).slice(0, 3).map((s, i) => h('li', '', h('i', '', i + 1), h('span', '', s))));

/** Somebody's penguin, facing you. */
export function penguin(color, mood = '') {
  const el = (t, o) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in o) e.setAttribute(k, o[k]); return e; };
  const s = el('svg', {viewBox: '0 0 100 112', class: 'pg', 'aria-hidden': 'true'}), add = (t, o) => s.append(el(t, o));
  for (const x of [34, 66]) add('ellipse', {cx: x, cy: 105, rx: 14, ry: 6, fill: '#ff9d2e'});
  if (mood === 'win') { add('ellipse', {cx: 9, cy: 40, rx: 8, ry: 20, fill: color, transform: 'rotate(-35 9 40)'}); add('ellipse', {cx: 91, cy: 40, rx: 8, ry: 20, fill: color, transform: 'rotate(35 91 40)'}); }
  else { add('ellipse', {cx: 9, cy: 64, rx: 8, ry: 21, fill: color, transform: 'rotate(18 9 64)'}); add('ellipse', {cx: 91, cy: 64, rx: 8, ry: 21, fill: color, transform: 'rotate(-18 91 64)'}); }
  add('ellipse', {cx: 50, cy: 56, rx: 42, ry: 50, fill: color}); add('ellipse', {cx: 50, cy: 70, rx: 30, ry: 33, fill: '#fff'});
  for (const x of [37, 63]) { add('circle', {cx: x, cy: 40, r: 13, fill: '#fff'}); add('circle', {cx: x + (x < 50 ? 2 : -2), cy: mood === 'sad' ? 45 : 41, r: 5.5, fill: '#12222b'}); }
  add('path', {d: 'M40 52 L60 52 L50 66 Z', fill: '#ff9d2e'});
  return s;
}

/** Can the people here play it? Bots count where the game allows them. */
export const enough = (card, S) => (card.bots === false ? S.people : S.ps ? S.ps.filter(p => p.on).length : S.total ?? S.people) >= card.min;
export const lacks = card => `Needs ${card.min}`;
export function inGroup(id, catalog, S) {
  if (id !== 'top') return catalog.filter(c => c.group === id);
  return (S.good || []).map(g => catalog.find(c => c.id === g)).filter(Boolean);
}
export const groupName = (g, people) => g[0] !== 'top' ? g[2] : people > 1 ? `Good for ${people}` : 'Favourites';

/** 1 for first, and people on the same score share a place. Roles instead of scores (Mafia) have no order. */
export const places = rows => rows.every(r => !/\d/.test(r.v)) ? rows.map(() => 1) : rows.map(r => 1 + rows.findIndex(q => q.v === r.v));
export const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');
