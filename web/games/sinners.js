import {h, css, strip, changed} from '/lib.js';
css('sinners', `
.sin { --p:#ff2e88; --c:#37e6ff; --r:#ff4b3e; background:#12060f; color:#fff; overflow:hidden; font-family:Futura,"Avenir Next","Trebuchet MS",system-ui,sans-serif }
.sin .wall { position:absolute; inset:0 0 17vh; background:
  radial-gradient(60vw 46vh at 50% 42%,#ff2e8855,transparent 70%), radial-gradient(34vw 50vh at 4% 20%,#37e6ff2e,transparent 70%), radial-gradient(34vw 50vh at 96% 20%,#ff4b3e33,transparent 70%),
  repeating-linear-gradient(0deg,#0007 0 .35vh,transparent .35vh 5vh), repeating-linear-gradient(90deg,#0005 0 .16vw,transparent .16vw 7vw), #2b1022 }
.sin .floor { position:absolute; left:0; right:0; bottom:0; height:17vh; background:linear-gradient(#ff2e8866,#1b0716 55%,#0c030a); border-top:.4vh solid #ff7ab5; box-shadow:0 -1vh 5vh #ff2e8877 }
.sin .haze { position:absolute; inset:-20%; background:radial-gradient(40vw 22vh at 30% 60%,#ff8ac41f,transparent 70%),radial-gradient(46vw 20vh at 75% 45%,#37e6ff17,transparent 70%); animation:sinhaze 19s ease-in-out infinite alternate }
@keyframes sinhaze { to { transform:translate(9vw,-4vh) scale(1.12) } }
.sin .top { position:absolute; left:3vw; right:3vw; top:3vh; height:4.2vw; display:flex; justify-content:space-between; align-items:center; font-size:1.7vw; letter-spacing:.04em }
.sin .top b { font-size:4vw; line-height:1; font-variant-numeric:tabular-nums; min-width:6vw; text-align:right; color:var(--c); text-shadow:0 0 .6vw var(--c) }
.sin .dbl { color:#ffd34d; text-shadow:0 0 .8vw #ff9d2e }
.sin .main { position:absolute; left:5vw; right:5vw; top:13vh; bottom:19vh; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3.4vh; text-align:center }
.sin .hye { font-family:"Snell Roundhand","Savoye LET","Brush Script MT",cursive; font-weight:700; font-size:4.6vw; line-height:1; color:#d8fbff; text-shadow:0 0 .35vw #fff,0 0 1vw var(--c),0 0 2.6vw var(--c) }
.sin .q { font-size:5vw; line-height:1.1; font-weight:700; max-width:82vw; text-wrap:balance; color:#ffe9f3; text-shadow:0 0 .3vw #fff,0 0 1vw var(--p),0 0 3vw var(--p),0 0 6vw var(--p); animation:sinon 1.1s steps(1) both }
@keyframes sinon { 0%,14%,24%,40% { opacity:.12 } 8%,18%,30%,46%,100% { opacity:1 } }
.sin .small .hye { font-size:2.7vw } .sin .small .q { font-size:3vw; animation:none }
.sin .say { font-size:2.1vw; line-height:1.35; max-width:66vw; text-wrap:balance }
.sin .bets { display:flex; gap:1.4vw; justify-content:center }
.sin .bets div { min-width:9vw; padding:2vh 1.4vw; border:.28vw solid var(--c); border-radius:1vw; font-size:3vw; font-weight:700; white-space:nowrap; background:#0a1a2599; box-shadow:0 0 1.2vw #37e6ff88,inset 0 0 1.2vw #37e6ff55; text-shadow:0 0 1vw var(--c) }
.sin .hearts { display:flex; gap:1.3vw; justify-content:center; align-items:flex-end }
.sin .hearts svg { width:min(8vw,14vh); overflow:visible; fill:#0000; stroke:#6b3454; stroke-width:5; stroke-linejoin:round; stroke-linecap:round }
.sin .hearts .lit { stroke:#ffd9ea; filter:drop-shadow(0 0 .3vw var(--p)) drop-shadow(0 0 1.3vw var(--p)); fill:#ff2e8855; animation:sinpop .35s }
.sin .hearts .maybe { stroke:#ffd9ea; fill:#ff2e8833; filter:drop-shadow(0 0 1vw var(--p)); animation:sinflick 1.3s steps(1) infinite }
@keyframes sinpop { 0% { transform:scale(1.5) } }
@keyframes sinflick { 0%,40%,55% { opacity:1 } 34%,48%,72% { opacity:.18 } }
.sin .big { font-size:6.6vw; line-height:1; font-weight:700; color:#fff4d1; text-shadow:0 0 .4vw #fff,0 0 1.4vw var(--r),0 0 4vw var(--r); animation:sinpop .4s }
.sin .main.end { top:10vh; gap:2.3vh } .sin .own { font-size:2.5vw; color:#ffd34d; text-shadow:0 0 1vw #ff9d2e; min-height:3.4vw }
.sin .hid { visibility:hidden } .sin.calm * { animation:none !important }
.sinp { min-height:100%; height:100%; overflow:auto; background:radial-gradient(120% 50% at 50% 0,#7a1450,transparent),#170813; color:#fff; padding:16px 18px 20px; display:flex; flex-direction:column; gap:14px; font-family:Futura,"Avenir Next","Trebuchet MS",system-ui,sans-serif }
.sinp .hd { display:flex; justify-content:space-between; font-size:17px; color:#ffc3dd } .sinp .hd b { color:#37e6ff; font-size:24px; line-height:1 }
.sinp h2 { font-size:29px; line-height:1.16; text-wrap:balance; text-shadow:0 0 14px #ff2e88 } .sinp p { font-size:17px; line-height:1.4; font-weight:600 }
.sinp .gap { flex:1 } .sinp button { font-family:inherit; width:100% } .sinp .yn { display:grid; grid-template-columns:1fr 1fr; gap:12px }
.sinp .yn button { height:140px; font-size:36px; background:#2b1022; color:#fff } .sinp .yn button:first-child { border:4px solid #ff2e88; box-shadow:0 0 18px #ff2e8899 } .sinp .yn button:last-child { border:4px solid #37e6ff; box-shadow:0 0 18px #37e6ff88 }
.sinp .quiet { background:#3a1a30; color:#ffe9f3; font-size:18px; padding:15px }
.sinp .bt { display:grid; grid-template-columns:1fr 1fr; gap:10px } .sinp .bt button { padding:17px 4px; font-size:23px; background:#2b1022; color:#fff; border:3px solid #37e6ff } .sinp .bt button.on { background:#37e6ff; color:#12060f }
.sinp .all { background:#2b1022; color:#ffd34d; border:3px solid #ffd34d; font-size:19px; padding:13px } .sinp .all.on { background:#ffd34d; color:#2b1022 } .sinp .all small { display:block; font-size:15px; font-weight:600 }
.sinp .huge { font-size:66px; line-height:1; color:#ffd34d; text-shadow:0 0 22px #ff9d2e }
`);
const NS = 'http://www.w3.org/2000/svg';
const heart = () => {                                     // a heart with horns and a tail
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 100 104'); s.setAttribute('aria-hidden', 'true');
  for (const d of ['M50 92C20 70 8 54 8 38C8 22 20 14 31 14C41 14 47 20 50 28C53 20 59 14 69 14C80 14 92 22 92 38C92 54 80 70 50 92Z', 'M22 15C14 12 12 5 14 0C18 6 24 8 31 9', 'M78 15C86 12 88 5 86 0C82 6 76 8 69 9'])
    { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); }
  return s;
};
export function screen(root, api) {
  root.className = 'sin' + (api.calm ? ' calm' : '');
  const left = h('span'), clock = h('b'), main = h('div', 'main'), bar = h('div');
  root.append(h('div', 'wall'), h('div', 'haze'), h('div', 'floor'), h('div', 'top', left, clock), main, bar);
  let last = 0, timers = [], own = null, held = {};
  const later = (ms, f) => timers.push(setTimeout(f, ms)), clear = () => { timers.forEach(clearTimeout); timers = []; };
  const ask = s => [h('div', 'hye', 'Have you ever…'), h('div', 'q', s.q + '?')];
  function reveal(s) {
    const n = s.people + s.devil, hearts = Array.from({length: n}, heart), big = h('div', 'big hid', `${s.bets[s.hit]} said yes`), dev = h('div', 'say hid', s.devil ? `Counting the Devil’s ${s.devil} coin${s.devil > 1 ? 's' : ''}` : 'Exact count, no Devil'), say = h('div', 'say hid', s.remark), names = s.right.map(id => s.ps.find(p => p.id === id)?.n).filter(Boolean);
    const won = h('div', 'say hid', names.length ? `Read the room: ${names.join(', ')}` : 'Nobody read the room'); own = h('div', 'own hid');
    main.classList.add('end'); main.replaceChildren(h('div', 'small', ...ask(s)), h('div', 'hearts', ...hearts), big, dev, say, won, own);
    const gap = api.calm ? 0 : 650; let t = api.calm ? 0 : 900;
    for (let i = 0; i < s.least; i++) { later(t, () => { hearts[i].classList.add('lit'); api.tone(196 * 2 ** (i / 6), 200 * 2 ** (i / 6), .5, 'sawtooth', .09); api.hiss(.15, .15, 3000); }); t += gap; }
    later(t, () => { for (let i = s.least; i < s.most; i++) hearts[i].classList.add('maybe'); }); t += s.most > s.least ? gap * 1.4 : gap * .6;
    later(t, () => { for (const e of [big, dev, say, won, own]) e.classList.remove('hid'); [262, 330, 392, 523].forEach((f, i) => api.tone(f, f, .5, 'triangle', .16, i * .08)); });
  }
  return {update(s) {
    if (!s.hush) held = Object.fromEntries(s.ps.map(p => [p.id, p.s]));
    clock.textContent = s.phase === 'reveal' ? '' : s.timer; if (s.timer !== last && s.timer <= 5 && s.phase !== 'reveal') api.tone(700, 690, .06); last = s.timer;
    if (changed(left, [s.round, s.double])) left.replaceChildren(`Confession ${s.round} of ${s.rounds}`, s.double ? h('span', 'dbl', '   Double points!') : '');
    if (changed(main, [s.phase, s.round])) {
      clear(); own = null; main.classList.remove('end');
      if (s.phase === 'confess') main.replaceChildren(...ask(s), h('div', 'say', (s.devil ? `Answer on your phone. Hide your screen. The Devil flips ${s.devil} coin${s.devil > 1 ? 's' : ''} and adds them in, so nobody can prove a thing.` : 'Answer on your phone. Hide your screen.')));
      else if (s.phase === 'bet') main.replaceChildren(h('div', 'small', ...ask(s)), h('div', 'hye', 'How many said yes?'), h('div', 'bets', ...s.bets.map(b => h('div', '', b))), h('div', 'say', `Look around. Who looks guilty? Count all ${s.people} of you` + (s.devil ? `, plus the Devil’s ${s.devil} coin${s.devil > 1 ? 's' : ''}.` : '.')));
      else reveal(s);
    }
    if (own && changed(own, s.owned)) { const names = s.owned.map(id => s.ps.find(p => p.id === id)?.n).filter(Boolean); own.textContent = names.length ? `${names.join(' and ')} ${names.length > 1 ? 'own' : 'owns'} it. Story time!` : ''; }
    strip(bar, s.ps.map(p => ({...p, s: held[p.id] ?? 0})), () => '', p => s.phase !== 'reveal' && s.wait.includes(p.id));
  }, event(e) {
    if (e.k === 'tick') api.tone(300, 620, .12); if (e.k === 'own') [523, 659, 784, 1046].forEach((f, i) => api.tone(f, f, .25, 'triangle', .2, i * .09));
    if (e.k === 'phase' && e.phase !== 'reveal') { api.tone(110, 108, .7, 'sawtooth', .08); api.hiss(.25, .2, 2500); }
  }, stop() { clear(); }};
}
export function phone(root, api) {
  const box = h('div', 'sinp'), clk = h('b'); root.append(box); let all = false, was = '';
  const btn = (text, f, c = '') => { const b = h('button', c, text); b.type = 'button'; b.onclick = f; return b; };
  return {update(s) {
    clk.textContent = s.phase === 'reveal' ? '' : s.timer;
    const key = s.phase + s.round; if (key !== was) { was = key; all = !!s.all; }
    if (!changed(box, [key, s.done, s.bet, s.all, s.owned, s.score, s.hush])) return;
    draw(s);
  }, stop() {}};
  function draw(s) {
    const head = h('div', 'hd', h('span', '', `${s.round} of ${s.rounds}${s.double ? ', double points' : ''}`), clk), send = (t, more) => api.send({t, ...more});
    if (s.phase === 'confess') box.replaceChildren(head, ...(s.done
      ? [h('div', 'gap'), h('h2', '', 'Sealed. Look innocent.'), h('p', '', 'Your answer stays hidden, even on this phone.'), h('div', 'gap'), btn('Change my answer', () => send('redo'), 'quiet')]
      : [h('h2', '', `Have you ever ${s.q}?`), h('div', 'gap'), h('div', 'yn', btn('Yes', () => send('answer', {v: 'yes'})), btn('No', () => send('answer', {v: 'no'}))), btn('Skip: let the Devil answer for me', () => send('answer', {v: 'skip'}), 'quiet'), h('p', '', 'Nobody sees what you pick, or that you skipped.')]));
    else if (s.phase === 'bet') {
      const bet = n => send('bet', {n, all}), allb = h('button', 'all' + (all ? ' on' : ''), all ? 'All in!' : 'Go all in', h('small', '', '3 points if exactly right, or nothing')); allb.type = 'button';
      allb.onclick = () => { all = !all; if (s.bet !== null) bet(s.bet); else draw(s); };
      box.replaceChildren(head, h('h2', '', 'How many said yes?'), h('p', '', (s.devil ? `Count the Devil’s ${s.devil} coin${s.devil > 1 ? 's' : ''} too. ` : '') + '2 points if right, 1 if next to it.'), h('div', 'bt', ...s.bets.map((b, i) => btn(b, () => bet(i), s.bet === i ? 'on' : ''))), allb, h('div', 'gap'), h('p', '', s.bet !== null ? 'Bet placed. You can still change it.' : s.done ? 'No bet this time.' : ''), btn('Skip this one', () => { all = false; send('pass'); }, 'quiet'));
    } else if (s.hush) box.replaceChildren(head, h('div', 'gap'), h('h2', '', 'Look up. The Devil is counting…'), h('div', 'gap'));
    else box.replaceChildren(head, h('h2', '', `${s.hit} said yes`), h('div', 'huge', '+' + s.gain), h('p', '', `${s.score} ${s.score === 1 ? 'point' : 'points'} so far`), h('div', 'gap'),
      !s.own ? '' : (s.owned ? h('p', '', 'The floor is yours. Tell them everything.') : btn('That was me, and there’s a story', () => send('own'), 'all')), s.own && !s.owned ? h('p', '', 'Only if you want to: this puts your name on the big screen.') : '', btn(s.done ? 'Waiting for the others' : 'Next', () => send('next'), 'quiet'));
  }
}
