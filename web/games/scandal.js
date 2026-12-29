import {h, css, strip, changed} from '/lib.js';
css('scandal', `
.sca,.scp { --ink:#17120f; --paper:#fbf3df; --red:#d9112f; --pink:#ff3f8e; --fat:Impact,"HelveticaNeue-CondensedBlack","Arial Narrow Bold",sans-serif; --body:Georgia,"Times New Roman",serif }
.sca { background:radial-gradient(#0002 22%,transparent 24%) 0 0/1.5vw 1.5vw,linear-gradient(120deg,#ff5a9d,#c80f5c); color:var(--ink); overflow:hidden }
.sca .page { position:absolute; left:6vw; right:6vw; top:3vh; bottom:18.5vh; background:linear-gradient(90deg,#0000 49.8%,#00000012 50%,#0000 50.4%),var(--paper); box-shadow:0 2vh 5vh #0007,.6vw .6vw 0 #e9dcbd,1.1vw 1.1vw 0 #cdbd97; padding:2vh 2.4vw; display:flex; flex-direction:column; transform:rotate(-.7deg) }
.sca .mast { display:flex; align-items:center; justify-content:space-between; border-bottom:.5vh double var(--ink); padding-bottom:1vh; font:700 1.45vw var(--body) }
.sca .mast b { font:400 4.3vw/1 var(--fat); background:var(--red); color:#fff; padding:.5vh 1.6vw; letter-spacing:.02em; text-transform:uppercase } .sca .mast span { flex:1 } .sca .mast span:last-child { text-align:right; font-size:2.6vw; font-variant-numeric:tabular-nums }
.sca .in { flex:1; min-height:0; display:flex; flex-direction:column; justify-content:center; align-items:center; gap:2.4vh; text-align:center; position:relative }
.sca .in > :not(.lips) { position:relative; z-index:1 } .sca .kick { font:400 2.2vw/1 var(--fat); background:var(--ink); color:#ffe14d; padding:.9vh 1.2vw; text-transform:uppercase; letter-spacing:.05em }
.sca .hl { font:400 6.6vw/1.04 var(--fat); text-transform:uppercase; text-wrap:balance; max-width:84vw } .sca .hl em { font-style:normal; color:var(--red) } .sca .hl.mid { font-size:4.4vw } .sca .hl.sm { font-size:2.7vw } .sca .hl.xl { font-size:11vw }
.sca .hl i { display:inline-block; width:3.2em; border-bottom:.12em solid var(--red); vertical-align:baseline }
.sca .sub { font:700 2vw/1.35 var(--body); max-width:70vw; text-wrap:balance }
.sca .spin { animation:scaspin 1.15s cubic-bezier(.2,.7,.3,1) both } @keyframes scaspin { 0% { transform:rotate(-1080deg) scale(.02) } 100% { transform:rotate(-.7deg) scale(1) } }
.sca .slam { animation:scaslam .5s 1.1s cubic-bezier(.2,1.6,.4,1) both } @keyframes scaslam { 0% { transform:scale(3); opacity:0 } }
.sca .clips { display:grid; grid-template-columns:repeat(3,1fr); gap:1.6vh 1.3vw; width:100% }
.sca .clip { background:#fff; border:.2vw solid var(--ink); padding:1.4vh .9vw; min-height:11vh; display:flex; align-items:center; justify-content:center; font:700 1.95vw/1.18 var(--body); box-shadow:.35vw .35vw 0 #0003; overflow-wrap:anywhere } .sca .clip:nth-child(3n+1) { transform:rotate(-1.3deg) } .sca .clip:nth-child(3n) { transform:rotate(1.1deg) } .sca .clip:nth-child(even) { background:#fff6c9 }
.sca .kisses { display:flex; gap:1vw; justify-content:center } .sca .kisses svg { width:6vw; fill:var(--red); animation:scaslam .35s both } .sca .kisses svg:nth-child(odd) { rotate:-14deg } .sca .kisses svg:nth-child(even) { rotate:9deg }
.sca .also { border-top:.3vh solid var(--ink); padding-top:1.2vh; width:100%; font:700 1.5vw/1.4 var(--body); display:flex; flex-wrap:wrap; gap:.4vh 2.2vw; justify-content:center } .sca .also b { color:var(--red) }
.sca .lips { position:absolute; width:17vw; right:-1vw; bottom:-2vh; fill:#ff3f8e; opacity:.2; rotate:-18deg } .sca.calm * { animation:none !important }
.scp { height:100%; overflow:auto; background:radial-gradient(#0002 22%,transparent 24%) 0 0/14px 14px,#d81b66; padding:12px; color:var(--ink) }
.scp .pg { min-height:100%; background:var(--paper); padding:12px 14px 16px; display:flex; flex-direction:column; gap:11px; box-shadow:0 5px 16px #0006 }
.scp .hd { display:flex; justify-content:space-between; align-items:center; border-bottom:3px double var(--ink); padding-bottom:7px; font:700 16px var(--body) } .scp .hd b { font:400 23px/1 var(--fat); background:var(--red); color:#fff; padding:5px 9px; text-transform:uppercase } .scp .hd i { font-style:normal; font-size:23px; min-width:30px; text-align:right }
.scp h2 { font:400 29px/1.1 var(--fat); text-transform:uppercase; text-wrap:balance } .scp h2 em { font-style:normal; color:var(--red) } .scp p { font:700 16px/1.35 var(--body) } .scp .gap { flex:1 }
.scp button { width:100%; background:#fff; color:var(--ink); border:3px solid var(--ink); border-radius:0; font:700 19px/1.2 var(--body); padding:13px 12px; text-align:left; box-shadow:3px 3px 0 #0003 } .scp button.on { background:#ffe14d } .scp button:disabled { opacity:.5 } .scp button.red { background:var(--red); color:#fff; font:400 24px/1 var(--fat); text-align:center; text-transform:uppercase; padding:15px } .scp button.quiet { background:none; border-width:2px; box-shadow:none; font-size:16px; text-align:center }
.scp .two { display:grid; grid-template-columns:1fr 1fr; gap:9px } .scp .two button { display:flex; align-items:center; gap:8px; min-width:0; overflow-wrap:anywhere } .scp .two i { width:18px; height:18px; border-radius:50%; border:2px solid var(--ink); flex:none }
.scp input { border:3px solid var(--ink); border-radius:0; font:700 19px var(--body) } .scp form { display:flex; flex-direction:column; gap:9px } .scp .huge { font:400 76px/1 var(--fat); color:var(--red) } .scp .note { color:var(--red); min-height:1.35em }
`);
const NS = 'http://www.w3.org/2000/svg';
const lips = cls => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 120 74'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls);
  for (const d of ['M4 33C22 20 34 4 46 4C53 4 56 9 60 9C64 9 67 4 74 4C86 4 98 20 116 33C98 30 78 27 60 31C42 27 22 30 4 33Z', 'M8 38C26 35 44 34 60 38C76 34 94 35 112 38C99 58 80 70 60 70C40 70 21 58 8 38Z']) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); } return s; };
const head = (s, end) => [s.head[0], h('em', '', s.head[1]), s.head[2] + ' ', end ?? h('i')];
const size = (...bits) => { const n = bits.join('').length; return n > 85 ? ' sm' : n > 48 ? ' mid' : ''; };
export function screen(root, api) {
  root.className = 'sca' + (api.calm ? ' calm' : ''); const bar = h('div'); let page = h('div'), clock = h('span'), last = 0, timers = [];
  root.append(page, bar); const later = (ms, f) => timers.push(setTimeout(f, api.calm ? 0 : ms));
  const show = (s, spin, ...kids) => { clock = h('span', '', ''); const fresh = h('div', 'page' + (spin ? ' spin' : ''), h('div', 'mast', h('span', '', `Scandal ${s.round} of ${s.rounds}`), h('b', '', 'Scandal Sheets'), clock), h('div', 'in', lips('lips'), ...kids)); page.replaceWith(fresh); page = fresh; };
  function reveal(s) {
    const best = s.top.map(i => s.options[i]), rest = s.options.filter((_, i) => !s.top.includes(i)), kisses = h('div', 'kisses');
    if (!best.length) { show(s, true, h('div', 'kick', 'Stop press'), h('div', 'hl', 'Nobody dared vote'), h('div', 'sub', 'The front page stays blank tonight.')); return; }
    const text = best[0].text, foot = h('div', 'sub slam', s.by ? `By ${s.by[0]}` : 'By a writer who wishes to stay anonymous');
    show(s, true, h('div', 'kick', s.tied ? 'Front page! The editor broke the tie' : 'Front page!'), h('div', 'hl' + (size(...s.head, text) || ' mid'), ...head(s, h('span', 'slam', text))), kisses, foot, rest.length > 0 && h('div', 'also', 'Also filed: ', ...rest.map(o => h('span', '', o.text, ' ', o.votes ? h('b', '', '💋'.repeat(o.votes)) : ''))));
    for (let i = 0; i < best[0].votes; i++) later(1700 + i * 260, () => { kisses.append(lips()); api.tone(500 + i * 90, 900 + i * 90, .12); });
  }
  return {update(s) {
    if (changed(root, [s.phase, s.round])) {
      timers.forEach(clearTimeout); timers = [];
      if (s.phase === 'cast') show(s, false, h('div', 'kick', 'Who here is most likely to'), h('div', 'hl' + size(s.ask, '                '), s.ask + '?'), h('div', 'sub', 'Vote in secret on your phone. The editor sometimes overrules the vote.'));
      else if (s.phase === 'star') show(s, true, h('div', 'kick slam', 'Exclusive! Tonight’s scandal stars'), h('div', 'hl xl slam', h('em', '', s.star.n)), h('div', 'sub slam', `Most likely to ${s.ask}`));
      else if (s.phase === 'write') show(s, false, h('div', 'kick', 'Finish the headline'), h('div', 'hl' + size(...s.head, '          '), ...head(s)), h('div', 'sub', {'Write only': 'Write', 'Pick only': 'Choose'}[s.lines] || 'Write or choose', ' an ending on your phone. Filthy is good. Funny is better.'));
      else if (s.phase === 'best') show(s, false, h('div', 'hl sm', ...head(s)), h('div', 'clips', ...s.options.map(o => h('div', 'clip', o.text))), h('div', 'sub', 'Read them out loud, then vote. 1 point a vote, 2 more for the front page.'));
      else reveal(s);
    }
    const timed = s.phase !== 'reveal' && s.phase !== 'star'; clock.textContent = timed ? s.timer : ''; if (timed && s.timer !== last && s.timer <= 5) api.tone(700, 690, .06); last = s.timer;
    strip(bar, s.ps, () => '', p => timed && s.wait.includes(p.id));
  }, event(e) {
    if (e.k === 'tick') { api.tone(1500, 900, .04, 'square', .08); }
    if (e.k === 'phase') { if (e.phase === 'star' || e.phase === 'reveal') { api.hiss(1, .3, 1200); api.tone(90, 60, .5, 'sawtooth', .2, 1.1); [392, 523, 659].forEach((f, i) => api.tone(f, f, .5, 'triangle', .16, 1.15 + i * .06)); } else api.tone(440, 660, .2); }
  }, stop() { timers.forEach(clearTimeout); }};
}
export function phone(root, api) {
  const pg = h('div', 'pg'), clk = h('i'); root.append(h('div', 'scp', pg)); let draft = '', was = '', place = '';
  const saved = (k, v) => { try { if (v === undefined) { const d = JSON.parse(sessionStorage.getItem('scandal-draft')); return d?.k === k ? d.v : ''; } sessionStorage.setItem('scandal-draft', JSON.stringify({k, v})); } catch {} return ''; };   // survives a reload
  const btn = (text, f, c = '') => { const b = h('button', c, text); b.type = 'button'; b.onclick = f; return b; }, send = (t, more) => api.send({t, ...more});
  return {update(s) {
    clk.textContent = s.phase === 'reveal' || s.phase === 'star' ? '' : s.timer;
    const key = s.phase + s.round; if (key !== was) { was = key; place = JSON.stringify([s.id, s.round, s.head]); draft = s.phase === 'write' ? saved(place) : ''; }
    if (!changed(pg, [key, s.done, s.vote, s.mine, s.note, s.hidden, s.cards, s.score, s.hush])) return;
    const top = h('div', 'hd', h('b', '', 'Scandal Sheets'), h('span', '', `${s.round} of ${s.rounds}`), clk);
    const hide = btn(s.hidden ? 'You’re out of the headlines. Tap to be in' : 'Keep me out of the headlines', () => send('hide', {on: !s.hidden}), 'quiet' + (s.hidden ? ' on' : ''));
    const skip = text => btn(text, () => send('pass'), 'quiet'), after = text => h('p', '', s.done ? text : '');
    if (s.phase === 'cast') pg.replaceChildren(top, h('h2', '', `Who’s most likely to ${s.ask}?`), h('div', 'two', ...s.who.map(p => { const i = h('i'); i.style.background = p.c; const b = h('button', s.vote === p.id ? 'on' : '', i, p.id === s.id ? 'Me!' : p.n); b.type = 'button'; b.onclick = () => send('cast', {who: p.id}); return b; })), after('In. You can still change it.'), h('div', 'gap'), skip('Skip'), hide, h('p', '', 'Both are private. Nobody is told.'));
    else if (s.phase === 'star') pg.replaceChildren(top, h('div', 'gap'), h('h2', '', s.you ? 'It’s you. Act surprised.' : [s.star.n, ', what have you done?'].join('')), h('p', '', 'Look at the big screen.'), h('div', 'gap'));
    else if (s.phase === 'write') {
      const typing = document.activeElement?.tagName === 'INPUT' && pg.contains(document.activeElement);
      const inp = h('input'), form = h('form', '', inp, h('button', 'red', 'Print it')); inp.maxLength = 60; inp.placeholder = 'Write your own ending'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Your ending'); inp.value = draft; inp.oninput = () => { draft = inp.value; saved(place, draft); };
      form.onsubmit = e => { e.preventDefault(); inp.blur(); send('line', {w: inp.value}); };
      pg.replaceChildren(top, h('h2', '', ...head(s, '…')), s.own ? form : '', h('p', 'note', s.note || (s.mine ? `Filed: “${s.mine}”. You can still change it.` : s.done ? 'Skipped. We’ll cover for you.' : '')), s.cards.length ? h('p', '', s.own ? 'Or use one of these:' : 'Choose an ending:') : '', ...s.cards.map((c, n) => btn(c, () => send('card', {n}), s.mine === c ? 'on' : '')), h('div', 'gap'), skip('Skip: write one for me'));
      pg.querySelectorAll('form button').forEach(b => { b.type = 'submit'; }); if (typing) inp.focus();
    } else if (s.phase === 'best') pg.replaceChildren(top, h('h2', '', ...head(s, '…')), ...s.options.map((o, n) => { const b = btn(o.text + (o.own ? ' (yours)' : ''), () => send('best', {n}), s.vote === n ? 'on' : ''); b.disabled = o.own; return b; }), skip('Skip this vote'));
    else if (s.hush) pg.replaceChildren(top, h('div', 'gap'), h('h2', '', 'Hold the front page…'), h('p', '', 'Look at the big screen.'), h('div', 'gap'));
    else pg.replaceChildren(top, h('div', 'gap'), h('h2', '', s.won ? 'You made the front page!' : s.gain ? 'Somebody liked yours' : 'Back to the gossip desk'), h('div', 'huge', '+' + s.gain), h('p', '', `${s.score} ${s.score === 1 ? 'point' : 'points'} so far. Everyone’s scores stay secret until the end.`), h('div', 'gap'), hide, btn(s.done ? 'Waiting for the others' : 'Next', () => send('next'), 'red'));
  }, stop() {}};
}
