import {h, css, strip, changed, paint} from '/lib.js';
css('scribble', `
.scr { background:#2f6bd8; color:#fff }
.scr .paper { position:absolute; left:3vw; top:15vh; height:69vh; aspect-ratio:1; background:#fff; border-radius:1vw; box-shadow:0 1.2vh 0 #1f4da3; overflow:hidden } .scr .paper canvas { width:100%; height:100%; display:block }
.scr .cover { position:absolute; inset:0; background:#fff; color:#1b2a4a; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; font-size:3.4vw; line-height:1.1; font-weight:900; padding:2vw; text-wrap:balance } .scr .cover small { font-size:1.6vw; font-weight:600; margin-top:1.6vh }
.scr .mask { position:absolute; left:3vw; right:14vw; top:3.6vh; height:9vh; display:flex; align-items:center; gap:.55vw; font-size:4.2vw; font-weight:900 } .scr .mask i { font-style:normal; min-width:2.7vw; text-align:center; border-bottom:.45vw solid #fff; line-height:1.05 } .scr .mask i.gap { border:0; min-width:1.4vw }
.scr .clock { position:absolute; right:3vw; top:2.6vh; font-size:5.4vw; font-weight:900; font-variant-numeric:tabular-nums } .scr .clock.hot { color:#ffd34d }
.scr .side { position:absolute; left:calc(6vw + 69vh); right:3vw; top:15vh; height:58vh; display:flex; flex-direction:column; justify-content:flex-end; gap:1vh; overflow:hidden }
.scr .say { font-size:1.9vw; line-height:1.15; background:#1f4da3; border-radius:.9vw; padding:.7vw 1.1vw; overflow-wrap:anywhere; align-self:flex-start; max-width:100% } .scr .say.ok { background:#ffd34d; color:#1b2a4a; font-weight:900; font-size:2.3vw }
.scr .strip { right:27vw }
.sb { height:100%; background:#2f6bd8; color:#fff; padding:12px 14px; display:flex; flex-direction:column; gap:10px; overflow:auto }
.sb h2 { font-size:25px; line-height:1.15; text-wrap:balance } .sb p { font-size:18px; line-height:1.3; min-height:1.3em } .sb .clk { float:right; margin-left:12px; font-variant-numeric:tabular-nums }
.sb .paper { width:100%; max-width:min(100%,58dvh); aspect-ratio:1; margin:0 auto; background:#fff; touch-action:none; display:block; border-radius:8px; flex:none }
.sb .tools { display:flex; flex-wrap:wrap; gap:7px; justify-content:center } .sb .tools button { width:40px; height:40px; padding:0; border-radius:50%; border:3px solid #fff; font-size:17px } .sb .tools button.on { outline:4px solid #ffd34d } .sb .tools .w { background:#fff; color:#1b2a4a }
.sb .row { display:flex; gap:8px } .sb .row button { flex:1; padding:12px 6px; font-size:18px; background:#1f4da3; color:#fff }
.sb .mask { font:900 30px ui-monospace,Menlo,monospace; letter-spacing:.22em; text-align:center; overflow-wrap:anywhere; padding:8px 0 } .sb form { display:flex; flex-direction:column; gap:10px } .sb .opt { font-size:24px; padding:20px 12px } .sb .opt small { display:block; font-size:14px; font-weight:600 }
.sb.got { background:#1f8f58 } .sb .gain { font-size:62px; font-weight:900; color:#ffd34d }
`);
const load = async id => (await fetch('/art/' + id)).json();
export function screen(root, api) {
  root.className = 'scr'; const mask = h('div', 'mask'), clock = h('div', 'clock'), cv = h('canvas'), cover = h('div', 'cover'), side = h('div', 'side'), bar = h('div');
  root.append(mask, clock, h('div', 'paper', cv, cover), side, bar); cv.width = cv.height = 1000; const g = cv.getContext('2d');
  let art = [], last = 0, turn = 0; const redraw = () => { g.clearRect(0, 0, 1000, 1000); paint(g, art, 1000); };
  return {
    update(s) {
      const who = id => s.ps.find(p => p.id === id), cur = who(s.cur);
      if (s.turn !== turn) { const joined = !turn && s.phase !== 'choose'; turn = s.turn; art = []; redraw(); if (joined) load(s.cur).then(a => { art = a; redraw(); }).catch(() => {}); }
      clock.textContent = s.phase === 'reveal' ? '' : s.timer; clock.classList.toggle('hot', s.timer <= 10); if (s.phase === 'draw' && s.timer !== last && s.timer <= 5) api.tone(700, 690, .06); last = s.timer;
      cover.hidden = s.phase !== 'choose';
      if (changed(cover, [s.turn])) cover.replaceChildren(`${cur?.n} is choosing a word…`, h('small', '', `Drawing ${s.turn} of ${s.turns}. Get your phones ready to guess!`));
      if (changed(mask, [s.phase, s.mask, s.word, cur?.n])) mask.replaceChildren(...(s.phase === 'reveal' ? [s.word ? `It was “${s.word}”` : `${cur?.n} left the drawing board`] : s.phase === 'choose' ? [`${cur?.n} is up`] : [...s.mask].map(c => h('i', c === ' ' ? 'gap' : '', c === '_' ? ' ' : c.toUpperCase()))));
      if (changed(side, [s.phase, s.feed, s.gain])) side.replaceChildren(...(s.phase === 'reveal' ? Object.entries(s.gain).sort((a, b) => b[1] - a[1]).map(([id, v]) => h('div', 'say' + (v ? ' ok' : ''), `${who(+id)?.n}  +${v}`)) : s.feed.map(f => h('div', 'say' + (f.ok ? ' ok' : ''), f.ok ? `${who(f.id)?.n} got it!` : `${who(f.id)?.n}: ${f.w}`))));
      strip(bar, s.ps, p => p.id === s.cur ? '✏️' : s.got.includes(p.id) ? '✓' : '', p => p.id === s.cur);
    },
    event(e) {
      if (e.k === 'ink') { if (e.new || !art.length) art.push({c: e.c, w: e.w, p: [...e.p]}); else art.at(-1).p.push(...e.p); const p = art.at(-1).p; paint(g, [{...art.at(-1), p: p.slice(Math.max(0, p.length - e.p.length - 2))}], 1000); }
      else if (e.k === 'undo') { art.pop(); redraw(); } else if (e.k === 'clear') { art = []; redraw(); }
      else if (e.k === 'got') [660, 880, 1320].forEach((f, i) => api.tone(f, f, .15, 'triangle', .2, i * .07)); else if (e.k === 'nope') api.tone(260, 220, .07, 'triangle', .08);
      else if (e.k === 'go') api.tone(523, 1046, .25); else if (e.k === 'reveal') api.tone(e.ok ? 392 : 300, e.ok ? 784 : 120, .4);
    }, stop() {}};
}
const COLORS = ['#1b1b22', '#e23b3b', '#f59a23', '#f7d13d', '#2fa65a', '#2f7de1', '#8a4fd0', '#f291b6', '#8a5a36', '#ffffff'], WIDTHS = [8, 22, 55];
export function phone(root, api) {
  const box = h('div', 'sb'), clk = h('span', 'clk'); root.append(box);
  let cv, g, strokes = [], cur = null, finger = null, sent = 0, fresh = true, color = COLORS[0], width = WIDTHS[0], key = '', live = false, note, mask, found;
  const redraw = () => { g.clearRect(0, 0, 800, 800); paint(g, strokes, 800); };
  const flush = () => { if (!cur || cur.p.length <= sent) return; for (; sent < cur.p.length; sent += 300) { api.send({t: 'ink', new: fresh, c: cur.c, w: cur.w, p: cur.p.slice(sent, sent + 300)}); fresh = false; } sent = cur.p.length; };
  const timer = setInterval(() => { if (live) flush(); }, 50);
  const lift = () => { flush(); cur = null; finger = null; };
  const btn = (t, f, c = '') => { const b = h('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  function drawing(s) {
    cv = h('canvas', 'paper'); cv.width = cv.height = 800; g = cv.getContext('2d'); strokes = []; cur = null; finger = null; live = true;
    load(s.id).then(a => { strokes = [...a, ...strokes]; redraw(); }).catch(() => {});
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.round(Math.min(1, Math.max(0, v)) * 1000)); };
    cv.onpointerdown = e => { if (finger !== null) return; finger = e.pointerId; try { cv.setPointerCapture(finger); } catch {} cur = {c: color, w: width, p: at(e)}; strokes.push(cur); sent = 0; fresh = true; redraw(); };
    cv.onpointermove = e => { if (e.pointerId !== finger || !cur) return; const [x, y] = at(e), p = cur.p; if (Math.hypot(x - p.at(-2), y - p.at(-1)) < 5) return; p.push(x, y); paint(g, [{...cur, p: p.slice(-4)}], 800); };
    cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === finger) lift(); };
    const tools = h('div', 'tools'), pick = () => tools.replaceChildren(
      ...COLORS.map((c, i) => { const b = btn('', () => { color = c; pick(); }, c === color ? 'on' : ''); b.style.background = c; b.setAttribute('aria-label', c === '#ffffff' ? 'White, rubs out' : 'Colour ' + (i + 1)); return b; }),
      ...WIDTHS.map((w, i) => btn(['S', 'M', 'L'][i], () => { width = w; pick(); }, 'w' + (w === width ? ' on' : '')))); pick();
    found = h('p');
    box.replaceChildren(h('h2', '', clk, 'Draw: ' + s.word), cv, tools, h('div', 'row', btn('Undo', () => { lift(); strokes.pop(); redraw(); api.send({t: 'undo'}); }), btn('Clear', () => { lift(); strokes = []; redraw(); api.send({t: 'clear'}); })), found);
  }
  function guessing(s) {
    const inp = h('input'), form = h('form', '', inp, h('button', '', 'Guess')); Object.assign(inp, {maxLength: 32, autocomplete: 'off', autocapitalize: 'none', spellcheck: false, enterKeyHint: 'send', placeholder: 'type your guess'}); inp.setAttribute('autocorrect', 'off'); inp.setAttribute('aria-label', 'Your guess');
    form.onsubmit = e => { e.preventDefault(); if (inp.value.trim()) api.send({t: 'guess', w: inp.value}); inp.value = ''; inp.focus(); };
    mask = h('div', 'mask'); note = h('p'); note.setAttribute('role', 'status'); box.replaceChildren(h('h2', '', clk, `What is ${s.who} drawing?`), mask, form, note);
  }
  return {update(s) {
    clk.textContent = s.phase === 'reveal' ? '' : s.timer; const k = [s.turn, s.phase, s.mine, s.got && s.phase === 'draw'].join();
    if (k !== key) {
      key = k; if (live) { lift(); live = false; } box.classList.toggle('got', s.got && s.phase === 'draw');
      if (s.phase === 'choose') box.replaceChildren(...(s.mine ? [h('h2', '', clk, 'Your turn! Pick a word to draw'), ...s.options.map((o, i) => { const b = btn(o, () => api.send({t: 'choose', i}), 'opt'); b.append(h('small', '', ['Easy', 'Medium', 'Hard'][i])); return b; })] : [h('h2', '', clk, `${s.who} is choosing a word…`), h('p', '', 'Watch the big screen and get ready to type.')]));
      else if (s.phase === 'reveal') box.replaceChildren(h('h2', '', s.word ? `It was “${s.word}”` : 'Drawing skipped'), h('div', 'gain', '+' + s.gain), h('p', '', `${s.score} points in total`));
      else if (s.mine) drawing(s);
      else if (s.got) box.replaceChildren(h('h2', '', clk, 'You got it!'), h('div', 'gain', '+' + s.gain), h('p', '', 'Shh. Don’t say it out loud.'));
      else guessing(s);
    }
    if (s.phase !== 'draw') return;
    if (s.mine) found.textContent = s.found ? `${s.found} guessed it!` : 'No letters or numbers, please.';
    else if (!s.got) { mask.textContent = [...s.mask].map(c => c === ' ' ? '\u00a0' : c).join(''); note.textContent = s.note; }
  }, event() {}, stop() { clearInterval(timer); }};
}
