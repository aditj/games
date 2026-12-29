import {h, css, strip, changed, paint} from '/lib.js';
css('gallery', `
.gal { background:#7d2438; color:#fff8ea }
.gal::after { content:''; position:absolute; left:0; right:0; bottom:0; height:15vh; background:#4b1522; z-index:0 }
.gal .strip { z-index:1 }
.gal .clock { position:absolute; right:3vw; top:3.5vh; font-size:4.4vw; font-weight:900; font-variant-numeric:tabular-nums }
.gal .head { position:absolute; left:3vw; top:3.5vh; right:12vw; font-size:3.4vw; line-height:1.1; font-weight:900 }
.gal .head small { display:block; font-size:1.6vw; font-weight:600; margin-top:.8vh }
.gal .frame { position:absolute; left:5vw; top:21vh; height:60vh; aspect-ratio:1; background:#fff; border:1.5vh solid #e2b04a; outline:.6vh solid #a87722; box-shadow:0 2vh 0 #5b1828 }
.gal .frame canvas { width:100%; height:100%; display:block }
.gal .opts { position:absolute; left:calc(9vw + 63vh); right:3vw; top:19vh; height:64vh; display:flex; flex-direction:column; justify-content:center; gap:1.5vh }
.gal .opt { background:#fff8ea; color:#4b1522; border-radius:.5vw; padding:1.3vh 1.2vw; font-size:1.8vw; line-height:1.15; font-weight:800 }
.gal .opt small { display:block; font-size:1.2vw; font-weight:600; margin-top:.5vh; min-height:1.5vw }
.gal .opt.real { background:#e2b04a } .gal .easels { position:absolute; inset:25vh 5vw 20vh; display:flex; justify-content:center; align-items:center; gap:2.5vw }
.gal .ea { flex:0 1 15vw; aspect-ratio:1; background:#fff8ea; color:#4b1522; border:.7vw solid #e2b04a; display:flex; flex-direction:column; align-items:center; justify-content:center; font-size:1.7vw; text-align:center; gap:1vh; min-width:0 } .gal .ea i { width:4vw; height:4vw; border-radius:50% } .gal .ea small { font-size:1.2vw; font-weight:600 }
.gp { height:100%; background:#7d2438; color:#fff8ea; padding:12px 14px; display:flex; flex-direction:column; gap:10px; overflow:auto }
.gp h2 { font-size:25px; line-height:1.12; text-wrap:balance } .gp p { font-size:17px } .gp .clk { float:right; font-size:25px; margin-left:12px; font-variant-numeric:tabular-nums }
.gp .paper { width:100%; max-width:min(100%,58dvh); aspect-ratio:1; margin:0 auto; background:#fff; touch-action:none; display:block; border-radius:6px; flex:none }
.gp .tools { display:flex; flex-wrap:wrap; gap:7px; justify-content:center } .gp .tools button { width:40px; height:40px; padding:0; border-radius:50%; border:3px solid #fff8ea; font-size:17px } .gp .tools button.on { outline:4px solid #e2b04a } .gp .tools .w { background:#fff8ea; color:#4b1522 }
.gp .row { display:flex; gap:8px } .gp .row button { flex:1; padding:12px 6px; font-size:18px } .gp .plain { background:#4b1522; color:#fff8ea }
.gp .vote { background:#fff8ea; color:#4b1522; font-size:20px; padding:15px; text-align:left; line-height:1.15 } .gp .vote.on { background:#e2b04a } .gp .vote:disabled { opacity:.5 }
.gp .gain { font-size:62px; font-weight:900; color:#e2b04a }
`);
const load = async id => (await fetch('/art/' + id)).json();
export function screen(root, api) {
  root.className = 'gal'; const head = h('div', 'head'), clock = h('div', 'clock'), stage = h('div'), bar = h('div'); root.append(head, clock, stage, bar);
  let art = null, shownArt = null, last = 0;
  const pic = async id => { if (shownArt === id) return; shownArt = id; art = h('canvas'); art.width = art.height = 1000; const g = art.getContext('2d'); try { paint(g, await load(id), 1000); } catch { shownArt = null; } };
  const title = (a, b) => head.replaceChildren(a, h('small', '', b));
  return {update(s) {
    clock.textContent = s.phase === 'reveal' || s.phase === 'collect' ? '' : s.timer; if (s.timer !== last && s.timer <= 5 && s.phase !== 'reveal') api.tone(700, 690, .06); last = s.timer;
    const who = id => s.ps.find(p => p.id === id);
    if (changed(stage, [s.phase, s.now, s.wait, s.options])) {
      if (s.phase === 'draw' || s.phase === 'collect') {
        title('Draw the title on your phone', 'No letters or numbers. Being bad at this helps.');
        stage.replaceChildren(h('div', 'easels', ...s.ps.map(p => { const i = h('i'); i.style.background = p.c; return h('div', 'ea', i, p.n, h('small', '', s.wait.includes(p.id) ? 'painting…' : 'done')); })));
      } else {
        pic(s.now); const names = s.wait.map(id => who(id)?.n).filter(Boolean).join(', '), a = who(s.now)?.n;
        if (s.phase === 'title') title('What could this be called?', names ? `Invent a believable title. Waiting on ${names}` : 'All in!');
        else if (s.phase === 'vote') title('Which title is real?', names ? `Vote on your phone. Waiting on ${names}` : 'All in!');
        else title(`${a} was asked to draw…`, '1000 for spotting it, 500 to the artist each time. 500 for every person your fake fools.');
        stage.replaceChildren(h('div', 'frame', art), h('div', 'opts', ...(s.options || []).map(o => h('div', 'opt' + (o.real ? ' real' : ''), o.text,
          s.phase === 'reveal' && h('small', '', (o.real ? 'The real one! ' : o.by ? `Forged by ${who(o.by)?.n}. ` : 'Forged by the house. ') + (o.votes.length ? `Picked by ${o.votes.map(v => who(v)?.n).join(', ')}` : 'Nobody picked it'))))));
      }
    }
    strip(bar, s.ps, () => '', p => s.wait.includes(p.id));
  }, event(e) { if (e.k === 'tick') api.tone(500, 760, .1); if (e.k === 'phase') api.tone(e.phase === 'reveal' ? 392 : 523, e.phase === 'reveal' ? 784 : 540, .35); }, stop() {}};
}
const COLORS = ['#1f1a24', '#e23b3b', '#f59a23', '#f7d13d', '#2fa65a', '#2f7de1', '#8a4fd0', '#f291b6', '#8a5a36', '#ffffff'], WIDTHS = [8, 22, 55];
export function phone(root, api) {
  const box = h('div', 'gp'), clk = h('span', 'clk'), body = h('div'); body.style.display = 'contents'; root.append(box);
  let S = null, cv, g, strokes = [], cur = null, finger = null, color = COLORS[0], width = WIDTHS[0], key = '';
  const redraw = () => { g.clearRect(0, 0, 800, 800); paint(g, cur ? [...strokes, cur] : strokes, 800); };
  const flush = () => { if (cur && cur.p.length > 1) { strokes.push(cur); api.send({t: 'stroke', ...cur}); } cur = null; };
  function drawing(s) {
    cv = h('canvas', 'paper'); cv.width = cv.height = 800; g = cv.getContext('2d'); strokes = []; load(s.id).then(a => { strokes = [...a, ...strokes]; redraw(); }).catch(() => {});
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(v => Math.round(Math.min(1, Math.max(0, v)) * 1000)); };
    cv.onpointerdown = e => { if (finger !== null || S.done) return; finger = e.pointerId; try { cv.setPointerCapture(finger); } catch {} cur = {c: color, w: width, p: at(e)}; redraw(); };
    cv.onpointermove = e => { if (e.pointerId !== finger || !cur) return; const [x, y] = at(e), p = cur.p; if (Math.hypot(x - p.at(-2), y - p.at(-1)) < 5) return; p.push(x, y); if (p.length >= 1000) { flush(); cur = {c: color, w: width, p: [x, y]}; } redraw(); };
    cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId === finger) { finger = null; flush(); redraw(); } };
    const tools = h('div', 'tools'), pick = () => tools.replaceChildren(
      ...COLORS.map((c, i) => { const b = h('button', c === color ? 'on' : ''); b.style.background = c; b.setAttribute('aria-label', c === '#ffffff' ? 'White, rubs out' : 'Colour ' + (i + 1)); b.onclick = () => { color = c; pick(); }; return b; }),
      ...WIDTHS.map((w, i) => { const b = h('button', 'w' + (w === width ? ' on' : ''), ['S', 'M', 'L'][i]); b.onclick = () => { width = w; pick(); }; return b; })); pick();
    const btn = (t, f, c = '') => { const b = h('button', c, t); b.onclick = f; return b; };
    const done = btn('Done', () => api.send({t: S.done ? 'more' : 'done'}));
    box.replaceChildren(h('h2', '', clk, 'Draw: ' + s.prompt), cv, tools, h('div', 'row', btn('Undo', () => { strokes.pop(); redraw(); api.send({t: 'undo'}); }, 'plain'), btn('Clear', () => { strokes = []; redraw(); api.send({t: 'clear'}); }, 'plain'), done));
    box._done = done;
  }
  return {update(s) {
    S = s; clk.textContent = s.phase === 'reveal' ? '' : s.timer;
    if (s.phase === 'draw' || s.phase === 'collect') { if (key !== 'draw') { key = 'draw'; drawing(s); } if (s.phase === 'collect') { finger = null; flush(); } box._done.textContent = s.done ? 'Keep drawing' : 'Done'; cv.style.opacity = s.done ? .6 : 1; return; }
    const k = [s.phase, s.shown].join(); 
    if (s.phase === 'title' && !s.artist) {
      if (key !== k) { const inp = h('input'), form = h('form'), note = h('p'); form.style.cssText = 'display:flex;flex-direction:column;gap:12px'; inp.maxLength = 48; inp.placeholder = 'a…'; inp.autocomplete = 'off'; inp.autocapitalize = 'none'; inp.setAttribute('aria-label', 'Your fake title');
        form.onsubmit = e => { e.preventDefault(); inp.blur(); api.send({t: 'title', w: inp.value}); }; form.append(inp, h('button', '', 'Submit fake'), note); box.replaceChildren(h('h2', '', clk, 'Invent a title for the picture on the big screen'), form); box._note = note; }
      box._note.textContent = s.note || (s.mine ? `In: “${s.mine}”. You can still change it.` : '');
    } else if (s.phase === 'vote' && !s.artist) {
      if (changed(box, [k, s.vote]) || key !== k) box.replaceChildren(h('h2', '', clk, 'Which title is real?'), ...s.options.map((o, i) => { const b = h('button', 'vote' + (s.vote === i ? ' on' : ''), o.text + (o.own ? ' (yours)' : '')); b.disabled = o.own; b.onclick = () => api.send({t: 'vote', i}); return b; }));
    } else if (key !== k) box.replaceChildren(...(s.phase === 'reveal' ? [h('h2', '', `It was “${s.real}”`), h('div', 'gain', '+' + s.gain), h('p', '', `${s.score} points in total`)] : [h('h2', '', clk, 'This one is yours!'), h('p', '', 'Keep a straight face. You score when people spot the real title.')]));
    key = k;
  }, stop() {}};
}
