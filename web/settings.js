// Settings for one game, drawn the same way on phones and on the big screen.
//   settingsPanel(el, card, send)   fill `el`. Call it again with a newer card (each "games" message brings one) and it updates in place.
//   settingsSheet(send)             a button plus a pop-up holding that panel: {button, update(card or null)}
//   changedCount(card)              how many settings differ from normal
// `card` is a game from the lobby's list: {id, name, settings, values}. `send` takes one message object.
import {h, css, changed} from '/lib.js';

css('settings', `
.set { container-type:inline-size; font-size:max(17px,1.5vw); line-height:1.2; font-weight:700; text-align:left; color:#e9f7fb }
.set * { box-sizing:border-box; margin:0 }
.set .row { padding:.7em 0; border-bottom:2px solid #ffffff1f }
.set .name { display:flex; align-items:center; gap:.5em; margin-bottom:.45em }
.set .name em { font-style:normal; font-size:.75em; background:#ffd34d; color:#0b3a53; border-radius:1em; padding:.1em .6em; flex:none }
.set button { font:inherit; font-weight:800; border:0; border-radius:.65em; cursor:pointer; touch-action:manipulation; flex:none }
.set button:focus-visible, .setpop button:focus-visible { outline:3px solid #fff; outline-offset:2px }
.set .seg { display:flex; gap:.3em; background:#062536; border-radius:.8em; padding:.25em }
.set .seg button { flex:1 1 0; min-width:0; min-height:2.6em; padding:.2em .3em; background:none; color:#e9f7fb }
.set .seg button:hover { background:#124c6b }
.set .seg button.on, .set .seg button.on:hover { background:#ffd34d; color:#0b3a53 }
.set .flip { display:flex; align-items:center; justify-content:space-between; gap:.7em }
.set .flip .name { margin:0 }
.set button.sw { width:4.6em; height:2.6em; padding:.25em; border-radius:1.3em; background:#062536; color:#e9f7fb; display:flex; align-items:center; justify-content:space-between }
.set button.sw::before { content:''; width:2.1em; height:2.1em; border-radius:50%; background:#8fb6c6 }
.set button.sw i { font-style:normal; flex:1; text-align:center }
.set button.sw.on { background:#ffd34d; color:#0b3a53; flex-direction:row-reverse } .set button.sw.on::before { background:#0b3a53 }
.set button.reset { width:100%; margin-top:1em; min-height:2.8em; background:#1d6381; color:#fff } .set button.reset:disabled { background:none; color:#a9cbd8; cursor:default }
@container (min-width:32em) {
  .set .row { display:flex; align-items:center; justify-content:space-between; gap:1.5em; padding:.5em 0 }
  .set .name { margin:0; flex:1 } .set .seg { flex:0 0 60% }
}
.setpop { position:fixed; inset:0; margin:auto; width:min(94vw,max(560px,58vw)); max-height:92%; padding:0; border:0; border-radius:max(20px,1.4vw); background:#0b3a53; color:#e9f7fb; overflow:auto; overscroll-behavior:contain }
.setpop::backdrop { background:#03141dcc }
.setpop header { position:sticky; top:0; z-index:1; display:flex; align-items:center; justify-content:space-between; gap:1em; background:#0b3a53; padding:max(14px,1.2vw) max(18px,2vw); font-size:max(20px,2vw) }
.setpop header b { font-weight:900 }
.setpop header button { flex:none; width:auto; font:inherit; font-size:.85em; font-weight:900; border:0; border-radius:.6em; padding:.5em 1.1em; background:#ffd34d; color:#0b3a53; cursor:pointer }
#lobby button.tune { background:#2b718c; color:#fff; font-size:19px; padding:12px }
.setpop .set { padding:0 max(18px,2vw) max(18px,1.6vw) }
`);

function words(v, unit) {
  if (typeof v === 'string') return v[0].toUpperCase() + v.slice(1);
  if (unit !== 's') return unit ? `${v} ${unit}` : `${v}`;
  if (v >= 60 && v % 60 === 0) return `${v / 60} min`;
  return v > 90 ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}` : `${v} s`;
}
const valueOf = (card, s) => card.values?.[s.key] ?? s.default;
export const changedCount = card => (card?.settings || []).filter(s => valueOf(card, s) !== s.default).length;

export function settingsPanel(el, card, send) {
  let box = el.querySelector(':scope > .set');
  if (!box) { box = h('div', 'set'); el.replaceChildren(box); }
  clearTimeout(box._wait);
  box._draw = () => draw(box, card, send);
  box._draw();
}

function draw(box, card, send) {
  // Show a tap straight away. The server's answer redraws it; if none comes, it goes back.
  const tap = (msg, values) => {
    send(msg); navigator.vibrate?.(15);
    draw(box, {...card, values}, send);
    clearTimeout(box._wait); box._wait = setTimeout(() => box._draw(), 2000);
  };
  const button = (cls, text, click) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = click; return b; };
  if (changed(box, [card.id, card.settings])) {        // a different game: build its rows once, so focus survives updates
    box._rows = card.settings.map(s => {
      const mark = h('em', '', 'changed'), name = h('div', 'name', h('span', '', s.label), mark), flip = typeof s.default === 'boolean';
      const keys = flip ? [button('sw', h('i'))] : s.choices.map(v => button('', words(v, s.unit)));
      keys.forEach(b => b.setAttribute('role', flip ? 'switch' : 'radio'));
      if (flip) keys[0].setAttribute('aria-label', s.label);
      const seg = flip ? keys[0] : h('div', 'seg', ...keys);
      if (!flip) { seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', s.label); }
      return {s, mark, flip, keys, row: h('div', flip ? 'row flip' : 'row', name, seg)};
    });
    box._reset = button('reset', 'Reset to normal');
    box.replaceChildren(...box._rows.map(r => r.row), box._reset);
  }
  for (const {s, mark, flip, keys} of box._rows) {
    const now = valueOf(card, s), set = v => () => v !== now && tap({t: 'option', game: card.id, key: s.key, value: v}, {...card.values, [s.key]: v});
    mark.hidden = now === s.default;
    keys.forEach((b, i) => {
      const on = flip ? now : s.choices[i] === now;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on); b.onclick = set(flip ? !now : s.choices[i]);
      if (flip) b.firstChild.textContent = now ? 'On' : 'Off';
    });
  }
  const n = changedCount(card);
  box._reset.disabled = !n; box._reset.textContent = n ? 'Reset to normal' : 'Everything is set to normal';
  box._reset.onclick = () => tap({t: 'defaults', game: card.id}, {});
}

export function settingsSheet(send) {
  const button = h('button', 'tune', 'Settings'), title = h('b'), done = h('button', '', 'Done'), body = h('div');
  const pop = h('dialog', 'setpop', h('header', '', title, done), body);
  button.type = done.type = 'button'; button.hidden = true; document.body.append(pop);
  let card = null;
  const fill = () => { title.textContent = card.name; settingsPanel(body, card, send); };
  button.onclick = () => { if (card) { fill(); pop.showModal(); pop.scrollTop = 0; button.blur(); } };
  done.onclick = () => pop.close();
  pop.onclick = e => { if (e.target === pop) pop.close(); };      // a tap outside closes it
  return {button, update(next) {
    next ||= null; if (next === card) return;
    card = next; const n = changedCount(card);
    button.hidden = !card?.settings?.length; button.textContent = n ? `Settings (${n} changed)` : 'Settings';
    if (!pop.open) return;
    if (button.hidden) pop.close(); else fill();
  }};
}
