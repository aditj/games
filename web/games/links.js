// Loose Threads: linen patches on a denim quilt. Found groups are stitched together in coloured thread.
import {h, css, strip, changed, loop, canvas} from '/lib.js';
import {layer, grain, vignette, badge, dial, sfx, confetti, press, flash, banner, calm} from '/fx.js';
const FONT = '"Avenir Next Condensed","Roboto Condensed","sans-serif-condensed","Arial Narrow",ui-rounded,system-ui,sans-serif';
const INK = '#1d2747', PATTERN = ['g0', 'g1', 'g2', 'g3'];
css('links', `
.lt, .ltp { font-family:${FONT}; font-weight:800; color:#fff; --thread:#c9b48a }
.g0 { --cloth:#157f79; --thread:#a9f0e4; --pat:radial-gradient(#ffffff2e 17%,#0000 19%) 0 0/1em 1em }
.g1 { --cloth:#b8520f; --thread:#ffe0a3; --pat:repeating-linear-gradient(90deg,#ffffff1f 0 .4em,#0000 .4em .95em) }
.g2 { --cloth:#b3245f; --thread:#ffc4dc; --pat:repeating-linear-gradient(0deg,#ffffff1c 0 .4em,#0000 .4em .9em),repeating-linear-gradient(90deg,#ffffff1c 0 .4em,#0000 .4em .9em) }
.g3 { --cloth:#5a3aa8; --thread:#dccbff; --pat:repeating-linear-gradient(45deg,#ffffff1f 0 .35em,#0000 .35em .9em) }
.lt canvas.bg, .lt>canvas { position:absolute; inset:0; width:100%; height:100% }
.lt .top { position:absolute; left:3vw; top:2.6vh; height:9vh; display:flex; align-items:center; gap:1.6vw; font-size:3.6vw; font-weight:900; line-height:1; white-space:nowrap }
.lt .top small { font-size:1.9vw; font-weight:800; background:#fff; color:${INK}; padding:.5vw 1.1vw; border-radius:.4vw; transform:rotate(-1.5deg) }
.lt .clock { position:absolute; right:3vw; top:2vh; font-size:3.4vw; --ring:#ffd34d; --back:#141c3a; --hot:#ff6b5e }
.lt .news { position:absolute; right:11vw; top:2.6vh; height:9vh; display:flex; align-items:center; gap:.8vw; font-size:2.3vw; max-width:38vw; white-space:nowrap }
.lt .news canvas { width:4vw; height:4vw; flex:none } .lt .news span { overflow:hidden; text-overflow:ellipsis }
.lt .quilt { position:absolute; left:3vw; top:14vh; width:62vw; height:70vh }
.lt .patch { position:absolute; padding:0 .75vw; width:calc(25% - .7vw); height:calc(25% - 1.2vh); display:grid; place-items:center; text-align:center; text-transform:uppercase; line-height:1.02; font-weight:900; color:${INK};
  background:repeating-linear-gradient(0deg,#0000 0 3px,#b79f6b17 3px 4px),repeating-linear-gradient(90deg,#0000 0 3px,#b79f6b17 3px 4px),#f7efdd; border-radius:.5vw; box-shadow:0 .5vh 0 #c5b48d,0 1vh 1.6vh #060b20aa; transition:left .8s cubic-bezier(.5,0,.2,1),top .8s cubic-bezier(.5,0,.2,1),background-color .4s,color .4s,opacity .4s }
.lt .patch::after, .lt .row::after, .ltp .tile::after, .ltp .band::after { content:''; position:absolute; inset:.35vw; border:.16vw dashed var(--thread,#c9b48a); border-radius:.35vw; pointer-events:none }
.lt .patch.lit { background:var(--pat),var(--cloth); color:#fff; box-shadow:0 .5vh 0 #0005,0 1vh 1.6vh #060b20aa; z-index:2; font-size:1em } .lt .patch.in { animation:lt-in .45s var(--d) both cubic-bezier(.3,1.5,.5,1) } @keyframes lt-in { from { opacity:0; transform:translateY(-5vh) rotate(-7deg) scale(1.2) } }
.lt .rows { position:absolute; left:66.4vw; right:3vw; top:14vh; height:70vh }
.lt .row { position:absolute; left:0; right:0; height:calc(25% - 1.2vh); border-radius:.5vw; background:var(--pat),var(--cloth); padding:.8vw 1.2vw; display:flex; flex-direction:column; justify-content:center; gap:.7vh; box-shadow:0 1vh 1.6vh #060b20aa }
.lt .row b { font-size:2vw; line-height:1.05; text-wrap:balance } .lt .row b.link { font-size:2.35vw; font-weight:900 } .lt .row b.new { animation:lt-in .45s both cubic-bezier(.3,1.5,.5,1) }
.lt .who { display:flex; align-items:center; gap:.35vw; min-height:2.9vw; font-size:1.6vw; white-space:nowrap } .lt .who canvas { width:2.9vw; height:2.9vw; flex:none } .lt .who i { font-style:normal; display:flex; align-items:center; gap:.3vw; min-width:0; overflow:hidden; text-overflow:ellipsis }
.lt .who.lots canvas { width:2.15vw; height:2.15vw }
.lt .card { position:absolute; left:3vw; width:62vw; top:14vh; height:69vh; background:#f7efdd; color:${INK}; border-radius:.8vw; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1.1vh; padding:2vw 5vw; text-align:center; z-index:4; box-shadow:0 1vh 2vh #060b20aa }
.lt .card::after { content:''; position:absolute; inset:.7vw; border:.25vw dashed #b3245f; border-radius:.6vw; pointer-events:none } .lt .card h2 { font-size:5vw; line-height:1.02; font-weight:900; text-wrap:balance } .lt .card p { font-size:2.3vw; text-wrap:balance }
.lt .card div { display:flex; align-items:center; gap:1vw; width:36vw; font-size:2.2vw; line-height:1 } .lt .card div canvas { width:3.3vw; height:3.3vw } .lt .card div b { flex:1; text-align:left; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
.ltp { height:100%; background:repeating-linear-gradient(135deg,#ffffff0a 0 2px,#0000 2px 5px),#28376b; padding:10px 10px 12px; display:flex; flex-direction:column; gap:9px; overflow:auto; font-size:18px }
.ltp .head { display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:19px; flex:none } .ltp .clk { background:#141c3a; border-radius:9px; padding:4px 12px; font-size:22px; font-variant-numeric:tabular-nums } .ltp .clk.hot { background:#c9302c } .ltp .pts { color:#ffd34d }
.ltp .note { min-height:46px; flex:none; display:grid; place-items:center; text-align:center; font-size:19px; line-height:1.15; text-wrap:balance } .ltp .note.bad { color:#ffc9c2 } .ltp .note.good { color:#ffe28a }
.ltp .grid { flex:1 1 0; min-height:290px; max-height:620px; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); grid-template-rows:repeat(4,minmax(0,1fr)); gap:7px }
.ltp .tile { position:relative; padding:0 4px; min-width:0; text-transform:uppercase; font-family:inherit; line-height:1.05; font-weight:900; color:${INK}; background:#f7efdd; border-radius:8px; box-shadow:0 4px 0 #c5b48d; transition:transform .12s }
.ltp .tile::after, .ltp .band::after { inset:3px; border-width:1.5px; border-radius:6px }
.ltp .tile.on { background:#ffd34d; box-shadow:0 1px 0 #a87d00; transform:translateY(3px) scale(.96); --thread:#7a5a00 } .ltp.stuck .tile { opacity:.55 }
.ltp .band { position:relative; background:var(--pat),var(--cloth); border-radius:8px; padding:6px 10px; display:flex; flex-direction:column; justify-content:center; text-align:center; min-width:0; line-height:1.15; font-size:16px } .ltp .grid .band { grid-column:1/-1 } .ltp .band b { font-size:18px; font-weight:900 } .ltp .band.new { animation:ltp-in .45s cubic-bezier(.3,1.6,.5,1) } @keyframes ltp-in { from { transform:scale(.7) rotate(-3deg) } }
.ltp .acts { display:grid; grid-template-columns:1fr 1fr 1.7fr; gap:8px; flex:none } .ltp .acts button { font-family:inherit; font-size:19px; padding:15px 4px; background:#141c3a; color:#fff; white-space:nowrap } .ltp .acts .go { background:#ffd34d; color:${INK}; font-size:22px; font-weight:900 } .ltp .acts .go:disabled { background:#4a5a90; color:#dbe2fa } .ltp.stuck .acts .go { background:#c9302c; color:#fff }
.ltp h2 { font-size:32px; line-height:1.05; font-weight:900; text-align:center; text-wrap:balance } .ltp p { font-size:19px; line-height:1.25; text-align:center; text-wrap:balance } .ltp .sum { font-size:58px; line-height:1; font-weight:900; color:#ffd34d; text-align:center } .ltp .mid2 { margin:auto 0; display:flex; flex-direction:column; gap:14px }
.ltp .bets { display:grid; grid-template-columns:1fr 1fr; gap:8px } .ltp .bets button { display:flex; align-items:center; gap:8px; font-family:inherit; font-size:18px; padding:10px; background:#f7efdd; color:${INK}; min-width:0; min-height:56px } .ltp .bets canvas { width:34px; height:34px; flex:none } .ltp .bets span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
.ltp .bets span { text-align:left; line-height:1.15 } .ltp .bets small { display:block; font-size:15px }
.ltp .band.miss { filter:saturate(.35) brightness(.8) }
@media (prefers-reduced-motion:reduce) { .lt *, .ltp * { animation:none !important; transition:none !important } }
`);
// The biggest type that keeps every word whole inside its patch.
let pen;
function fit(text, room, most) {
  pen ??= h('canvas').getContext('2d'); pen.font = `900 100px ${FONT}`;
  const wide = Math.max(...text.toUpperCase().split(' ').map(w => pen.measureText(w).width));
  return Math.min(most, room / wide * 100);
}
const denim = layer((g, W, H) => {
  g.fillStyle = '#28376b'; g.fillRect(0, 0, W, H); g.lineWidth = 1;
  for (let i = -H; i < W; i += 5) { g.strokeStyle = i % 3 ? 'rgba(255,255,255,.05)' : 'rgba(4,8,30,.16)'; g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke(); }
  g.strokeStyle = '#e0a33e'; g.lineWidth = H * .004; g.setLineDash([H * .02, H * .012]); for (const y of [.123, .855]) for (const o of [0, .008]) { g.beginPath(); g.moveTo(0, H * (y + o)); g.lineTo(W, H * (y + o)); g.stroke(); } g.setLineDash([]);
  vignette(g, W, H, .4, '#050a22'); grain(g, W, H, .07);
});
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

export function screen(root, api) {
  root.className = 'lt'; const {g, fit: size} = canvas(root, 1.5), fx = sfx(api);
  const top = h('div', 'top'), news = h('div', 'news'), clock = dial('clock'), quilt = h('div', 'quilt'), rows = h('div', 'rows'), card = h('div', 'card'), bar = h('div');
  root.append(top, news, clock.el, quilt, rows, card, bar);
  let S = null, last = 0, tiles = [];
  const stop = loop(() => { const [W, H] = size(); denim(g, W, H); });
  const place = s => {                                    // revealed groups swap their words into their own row
    const order = [...Array(16).keys()];
    s.rows.forEach((r, k) => (r.w || []).forEach((w, j) => { const to = k * 4 + j, from = order.indexOf(w); [order[to], order[from]] = [order[from], order[to]]; }));
    order.forEach((w, slot) => { const t = tiles[w]; t.style.left = slot % 4 * 25 + '%'; t.style.top = (slot >> 2) * 25 + '%'; const k = s.rows.findIndex(r => r.w?.includes(w)); t.classList.toggle('lit', k >= 0); PATTERN.forEach((c, i) => t.classList.toggle(c, i === k)); });
  };
  const measure = () => tiles.forEach(t => { t.style.fontSize = fit(t.textContent, innerWidth * .131, innerWidth * .029) + 'px'; });
  addEventListener('resize', measure);
  return {
    update(s) {
      S = s; const who = id => s.ps.find(p => p.id === id), face = (id, mood) => badge(who(id)?.c || '#888888', 64, {mood});
      if (changed(top, [s.n, s.boards])) top.replaceChildren('Loose Threads', h('small', '', `Board ${s.n} of ${s.boards}`));
      clock.set(s.phase === 'play' && !s.held ? s.timer : null, 15);
      if (s.phase === 'play' && s.timer !== last && s.timer <= 10) fx.tick(s.timer <= 5 ? 1 : 0); last = s.timer;
      if (changed(quilt, [s.n, s.words])) {
        tiles = s.words.map((w, i) => { const t = h('div', 'patch in', h('span', '', w)); t.style.setProperty('--d', i * .035 + 's'); setTimeout(() => t.classList.remove('in'), 1300); return t; });
        quilt.replaceChildren(...tiles); measure(); if (tiles.length) place(s);
      } else if (tiles.length && changed(rows.parentNode, s.rows.map(r => r.w))) place(s);
      if (changed(news, [s.phase, s.news, s.held])) {
        const n = s.news, p = n && who(n.id);
        news.replaceChildren(...(!p || s.held ? [] : [face(n.id, n.k === 'knot' ? 'dizzy' : 'happy'), h('span', '', {knot: `${p.n} is in a tangle`, first: `${p.n} is first to a group! +${n.v}`, found: `${p.n} found a group +${n.v}`, done: `${p.n} has all four!`}[n.k])]));
        if (p && !calm) news.animate([{transform: 'translateY(-4vh)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 260, easing: 'ease-out'});
      }
      if (changed(rows, [s.phase === 'reveal' || s.phase === 'scores', s.rows, s.ps.map(p => [p.n, p.c])])) {
        const end = s.phase === 'reveal' || s.phase === 'scores', had = rows._links || 0, now = s.rows.filter(r => r.link).length; rows._links = now;
        rows.replaceChildren(...s.rows.map((r, k) => {
          const names = r.by.map(([id]) => who(id)?.n).filter(Boolean), few = r.link && names.length < 3;
          const e = h('div', 'row ' + PATTERN[k], h('b', r.link ? 'link' + (k >= had ? ' new' : '') : '', r.link || (r.w ? 'What links them?' : end ? '' : `Worth ${r.v}`)),
            h('div', 'who' + (names.length > 5 ? ' lots' : ''), ...(names.length ? r.by.filter(([id]) => who(id)).map(([id, v], i) => h('i', '', face(id, 'happy'), few || (r.link && !i) ? `+${v} ${who(id).n}` : '')) : [r.link ? 'Nobody found this one!' : end ? '' : 'Not found yet'])));
          e.style.top = k * 25 + '%'; return e;
        }));
      }
      const show = s.held ? 'held' : s.phase === 'ready' || s.phase === 'scores' ? s.phase : ''; card.hidden = !show;
      if (show && changed(card, [show, s.n, show === 'scores' && s.gain])) {
        if (show === 'held') card.replaceChildren(h('h2', '', 'Waiting for the phones'), h('p', '', 'Everyone has lost connection. The clock is stopped.'));
        else if (show === 'ready') card.replaceChildren(h('h2', '', s.n === 1 ? 'Sixteen words. Four hidden groups.' : s.n === s.boards ? 'Last board!' : `Board ${s.n}`), h('p', '', 'First to find a group scores the most. A wrong guess freezes your phone.'));
        else { const best = s.ps.filter(p => s.gain[p.id] > 0).sort((a, b) => s.gain[b.id] - s.gain[a.id]); card.replaceChildren(h('h2', '', best.length ? `${list(best.filter(p => s.gain[p.id] === s.gain[best[0].id]).map(p => p.n))} won that board` : 'That one beat everybody'), ...best.map(p => h('div', '', badge(p.c, 64, {mood: 'happy'}), h('b', '', p.n), `+${s.gain[p.id]}`))); if (best.length > 6) card.style.gap = '.4vh'; }
        if (!calm) card.animate([{transform: 'scale(.9)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 260, easing: 'ease-out'});
      }
      strip(bar, s.ps, p => s.phase !== 'play' ? '' : s.done.includes(p.id) ? 'all 4!' : s.prog[p.id] ? `${s.prog[p.id]} of 4` : '', p => s.done.includes(p.id) && s.phase === 'play', {mood: p => !p.on ? 'sleepy' : s.phase === 'play' && s.stuck.includes(p.id) ? 'dizzy' : s.done.includes(p.id) ? 'happy' : 'ok'});
    },
    event(e) {
      if (e.k === 'go') { fx.page(); api.tone(440, 880, .25); }
      else if (e.k === 'found') { fx.ding(); fx.pop(); }
      else if (e.k === 'knot') api.tone(240, 150, .16, 'triangle', .1);
      else if (e.k === 'done') { fx.win(); if (e.first) { const p = S?.ps.find(p => p.id === e.id); banner(root, `${p?.n || 'Someone'} has all four!`, {sub: 'Everyone else: hurry up!', color: '#ffd34d', ms: 2300}); } }
      else if (e.k === 'stop') { api.tone(500, 180, .5); banner(root, e.early ? 'All done!' : 'Time!', {ms: 1100}); }
      else if (e.k === 'shown') { fx.page(); for (let i = 0; i < 4; i++) api.tone(180 + i * 30, 190 + i * 30, .12, 'triangle', .13, .5 + i * .22); }
      else if (e.k === 'named') { if (e.ok) { fx.ding(); flash(root, '#ffd34d', .25); } else fx.lose(); }
      else if (e.k === 'scores') { fx.win(); confetti(root, {n: 90}); }
    },
    stop() { stop(); removeEventListener('resize', measure); tiles = []; S = null; }};
}

export function phone(root, api) {
  const box = h('div', 'ltp'); root.append(box); press(box);
  let key = '', S = null, sel = new Set(), order = [], until = 0, wrong = -1, seen = 0, end = 0, sent = 0, clk, pts, note, grid, go;
  const btn = (c, f, ...k) => { const b = h('button', c, ...k); b.type = 'button'; b.onclick = f; return b; };
  const stuck = () => Math.max(0, Math.ceil((until - performance.now()) / 1000));
  const head = () => { clk = h('span', 'clk'); pts = h('span', 'pts'); return h('div', 'head', clk, `Board ${S.n} of ${S.boards}`, pts); };
  const live = () => {                                    // what changes between messages: the clock, the freeze, the button
    if (!S || S.phase !== 'play' || !clk) return;
    const t = Math.max(0, Math.min(S.timer, Math.ceil((end - performance.now()) / 1000))), text = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    if (clk.textContent !== text) clk.textContent = text; clk.classList.toggle('hot', t <= 15);
    if (!go?.isConnected) return;
    const f = stuck(), wait = performance.now() < sent, label = f ? `Frozen ${f}` : wait ? 'Checking…' : sel.size < 4 ? `Pick ${4 - sel.size}${sel.size ? ' more' : ''}` : 'Check';
    box.classList.toggle('stuck', f > 0); if (go.textContent !== label) go.textContent = label; go.disabled = f > 0 || wait || sel.size < 4;
  };
  const draw = () => {
    const got = S.found.flatMap(f => f.w), room = (Math.min(box.clientWidth, 480) - 20 - 21) / 4 - 9;
    order = order.filter(i => !got.includes(i)); sel = new Set([...sel].filter(i => !got.includes(i)));
    grid.replaceChildren(...S.found.map((f, k) => h('div', `band ${PATTERN[f.g]}${k >= seen ? ' new' : ''}`, h('b', '', f.link), h('span', '', f.w.map(i => S.words[i]).join(', ')))),
      ...order.map(i => { const b = btn('tile' + (sel.has(i) ? ' on' : ''), () => { if (sel.has(i)) sel.delete(i); else if (sel.size < 4) sel.add(i); else return; b.classList.toggle('on', sel.has(i)); b.setAttribute('aria-pressed', sel.has(i)); live(); }, S.words[i]); b.setAttribute('aria-pressed', sel.has(i)); b.style.fontSize = fit(S.words[i], room, 20) + 'px'; return b; }));
    seen = S.found.length; live();
  };
  const shuffle = () => { for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } draw(); };
  const board = () => {
    order = [...S.words.keys()]; sel = new Set(); seen = S.found.length; note = h('div', 'note'); note.setAttribute('role', 'status'); grid = h('div', 'grid');
    go = btn('go', () => { if (sel.size !== 4 || stuck()) return; sent = performance.now() + 1500; api.send({t: 'try', n: S.n, w: [...sel]}); live(); });
    box.replaceChildren(head(), note, grid, h('div', 'acts', btn('', shuffle, 'Shuffle'), btn('', () => { sel.clear(); draw(); }, 'Clear'), go)); draw();
  };
  const finished = () => {
    const me = h('div', 'mid2'), s = S, picked = s.left.find(p => p.id === s.call);
    me.append(h('h2', '', s.place === 1 ? 'You finished first!' : 'You found all four!'), h('div', 'sum', '+' + s.gain), h('p', '', s.clean ? 'No wrong guesses: 50 extra. Don’t give it away!' : 'Don’t give it away!'));
    if (s.called === true) me.append(h('p', '', 'You called it! +50'));
    else if (s.called === false) me.append(h('p', '', 'Wrong call. Somebody else got there.'));
    else if (s.call !== null) me.append(h('p', '', picked ? `You think ${picked.n} is next. Go and cheer!` : 'Your pick has dropped out.'));
    else if (s.left.length > 1) me.append(h('p', '', 'Who finishes next? Get it right for 50.'), h('div', 'bets', ...s.left.map(p => btn('', () => api.send({t: 'call', id: p.id}), badge(p.c, 68, {}), h('span', '', p.n, h('small', '', `${p.k} of 4 found`))))));
    else if (s.left.length) me.append(h('p', '', `Just ${s.left[0].n} to go.`));
    box.replaceChildren(head(), me);
  };
  const tick = setInterval(live, 200);
  return {
    update(s) {
      S = s; end = performance.now() + s.timer * 1000;
      const mode = s.phase === 'play' ? s.place ? 'done' : 'race' : s.phase, k = [s.n, mode].join();
      const fresh = k !== key; key = k;
      if (mode === 'race') {
        if (s.wrong !== wrong || fresh) { wrong = s.wrong; until = performance.now() + s.ice * 1000; sent = 0; }
        if (fresh) { box._found = ''; board(); }
        const f = JSON.stringify(s.found); if (box._found !== f) { box._found = f; sent = 0; if (!fresh) draw(); }
        const text = s.note || (s.rush ? '' : 'Tap four words that belong together.'), say = s.rush && !stuck() && !/close|wrong|don't|already/.test(s.note) ? 'Someone has all four. Hurry!' : text;
        if (note.textContent !== say) { note.textContent = say; note.className = 'note ' + (/^(So|Those|You)/.test(say) ? 'bad' : /\+/.test(say) ? 'good' : ''); sent = 0; }
      } else {
        box.classList.remove('stuck');
        if (mode === 'done') { if (changed(box, [k, s.gain, s.call, s.called, s.left])) finished(); }
        else if (changed(box, [k, s.rows, s.gain])) {
          clk = null;
          if (mode === 'ready') box.replaceChildren(h('div', 'mid2', h('h2', '', `Board ${s.n} of ${s.boards}`), h('p', '', 'Sixteen words are coming. Find four that belong together, four times.')));
          else box.replaceChildren(h('h2', '', mode === 'scores' ? 'This board' : 'Watch the big screen'), h('div', 'sum', '+' + s.gain), ...s.rows.map((r, i) => h('div', `band ${PATTERN[i]}${r.pts ? '' : ' miss'}`, h('b', '', r.link), h('span', '', r.w.join(', ')), h('span', '', r.pts ? `You got it: +${r.pts}` : 'You missed it'))), h('p', '', `${s.score} points in total`));
        }
      }
      if (pts && clk) pts.textContent = `${s.score} pts`; live();
    },
    event() {}, stop() { clearInterval(tick); S = null; }};
}
