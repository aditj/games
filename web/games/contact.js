import {h, css, strip, changed, canvas, loop} from '/lib.js';
import {layer, glow, grain, vignette, star, pal, badge, dial, sfx, confetti, press, flash, shaker, calm} from '/fx.js';
// The look: two minds in the night sky, trying to reach each other. Teal is the guessers, gold is the letters, red is the wordmaster.
css('contact', `
.ctc { background:#1b1456; color:#fff }
.ctc>canvas { position:absolute; inset:0; width:100%; height:100% }
.ctc .top { position:absolute; left:3vw; top:3.4vh; right:16vw; display:flex; align-items:center; gap:2vw } .ctc .top>span { font-size:2vw; line-height:1.15; color:#cfc6ff; width:10.5vw; flex:none }
.ctc .tiles { display:flex; gap:.6vw; min-width:0 } .ctc .tiles i { font-style:normal; width:min(8.6vw,var(--w,8.6vw)); height:19vh; font-size:min(8vw,calc(var(--w,8.6vw)*.92)); font-weight:900; display:grid; place-items:center; line-height:1; background:linear-gradient(#ffe891,#ffc42e); color:#3a2300; border-radius:1vw; box-shadow:0 1vh 0 #b97a08,0 1.6vh 2.4vh #0008 }
.ctc .tiles i.hid { background:#0f0a3a; color:#8f82e0; box-shadow:inset 0 .6vh 1vh #0008 } .ctc .tiles i.new { animation:ctc-tile .7s var(--d,0s) both cubic-bezier(.3,1.6,.5,1) } @keyframes ctc-tile { from { transform:translateY(-14vh) rotateX(90deg) scale(1.6); opacity:0 } }
.ctc .clock { position:absolute; right:3vw; top:3.4vh; font-size:4.6vw; --back:#0f0a3a; --ring:#48e0c8 }
.ctc .boss { position:absolute; left:2vw; width:22vw; top:28.5vh; text-align:center; font-size:2vw; line-height:1.15; overflow-wrap:anywhere } .ctc .boss b { display:block; font-size:2.6vw; color:#ffd34d }
.ctc .cards { position:absolute; left:27vw; right:3vw; top:33vh; bottom:16vh; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); grid-auto-rows:minmax(0,24vh); gap:1.6vh 1.3vw; max-height:51vh; align-content:center } .ctc .cards.one { grid-template-columns:minmax(0,46vw); justify-content:center } .ctc .cards.one p { font-size:3.4vw } .ctc .cards.many { grid-template-columns:repeat(3,minmax(0,1fr)); grid-auto-rows:minmax(0,1fr) }
.ctc .card { min-width:0; min-height:0; max-height:24vh; overflow:hidden; background:#f4f0ff; color:#22185f; border-radius:1.1vw; padding:1.2vh 1.2vw; display:flex; flex-direction:column; justify-content:center; gap:.6vh; box-shadow:0 .8vh 0 #0b0733; border:.35vw solid #0000 } .ctc .card.new { animation:ctc-in .45s both cubic-bezier(.3,1.5,.5,1) } @keyframes ctc-in { from { transform:translateY(9vh) scale(.7); opacity:0 } }
.ctc .card div { display:flex; align-items:center; gap:.6vw; font-size:1.6vw; color:#5a4db0 } .ctc .card div i { width:2.6vw; height:2.6vw; flex:none } .ctc .card div b { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap } .ctc .card em { font-style:normal; margin-left:auto; flex:none; background:#12a58e; color:#fff; padding:.2vh .7vw; border-radius:1vw; font-size:1.4vw } .ctc .card p { font-size:2.5vw; line-height:1.12; font-weight:900; overflow-wrap:anywhere } .ctc .many .card p { font-size:1.75vw } .ctc .card p.loud { color:#8a4a00 } .ctc .card.called { border-color:#2fe0c2 }
.ctc .help { position:absolute; left:28vw; right:5vw; top:34vh; bottom:17vh; display:flex; flex-direction:column; justify-content:center; gap:2.4vh; font-size:2.7vw; line-height:1.2; font-weight:800 } .ctc .help h2 { font-size:4vw; line-height:1.05; color:#ffd34d; text-wrap:balance; overflow-wrap:anywhere } .ctc .help p { display:flex; gap:1.2vw; align-items:center } .ctc .help p i { flex:none; font-style:normal; width:4vw; height:4vw; border-radius:50%; display:grid; place-items:center; background:#48e0c8; color:#0d2f3a; font-weight:900 }
.ctc .duel { position:absolute; left:25vw; right:25vw; top:25vh; bottom:15vh; display:flex; flex-direction:column; align-items:center; text-align:center; gap:1.4vh } .ctc .duel h2 { font-size:6.6vw; line-height:1; font-weight:900; color:#48f0d4; text-shadow:0 .6vh 0 #0b0733; animation:ctc-hit .5s both cubic-bezier(.3,1.7,.5,1) } @keyframes ctc-hit { from { transform:scale(3) rotate(-8deg); opacity:0 } }
.ctc .duel .q { font-size:2.8vw; line-height:1.14; font-weight:900; overflow-wrap:anywhere; text-wrap:balance; background:#f4f0ff; color:#22185f; padding:1.2vh 1.4vw; border-radius:1vw; max-width:100% } .ctc .duel .cd { font-size:6vw; --back:#0f0a3a; --ring:#48e0c8; flex:none } .ctc .duel .try { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:.5vh .9vw; font-size:1.9vw } .ctc .duel .try s { background:#ff5a5a; color:#fff; padding:.4vh .9vw; border-radius:.6vw; font-weight:900; text-decoration-thickness:.35vw; animation:ctc-hit .35s both }
.ctc .duel .try i { width:1.5vw; height:1.5vw; border-radius:50%; background:#ff5a5a; box-shadow:0 0 0 .25vw #fff } .ctc .duel .try i.gone { background:#0f0a3a; box-shadow:0 0 0 .25vw #6b5fc0 }
.ctc .duel h2.late { animation-delay:var(--at,1.9s) } .ctc .duel h2.bad { color:#ff8a7a } .ctc .duel .sub { font-size:2.3vw; line-height:1.2; text-wrap:balance; overflow-wrap:anywhere; animation:ctc-fade .4s calc(var(--at,1.9s) + .3s) both } @keyframes ctc-fade { from { opacity:0 } }
.ctc .duel.show { justify-content:center; gap:2.6vh }
.ctc .who { position:absolute; width:24vw; top:77.5vh; text-align:center; font-size:1.9vw; font-weight:900; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; text-shadow:0 .3vh .5vh #000 } .ctc .who.l { left:1.5vw } .ctc .who.r { right:1.5vw }
.ctc .said { position:absolute; width:23vw; top:26vh; height:22vh; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; gap:1vh } .ctc .said.l { left:2vw } .ctc .said.r { right:2vw } .ctc .said b { background:#fff; color:#22185f; border-radius:.9vw; padding:.7vh 1vw; line-height:1.1; font-size:min(3.6vw,calc(30vw/var(--n))); font-weight:900; max-width:100%; box-shadow:0 .7vh 0 #0b0733; animation:ctc-hit .45s var(--at) both cubic-bezier(.3,1.7,.5,1) } .ctc .said.few b { font-size:min(2.4vw,calc(26vw/var(--n))) } .ctc .said b { animation:ctc-hit .45s var(--at) both cubic-bezier(.3,1.7,.5,1),var(--v,none) .3s 1.9s both } .ctc .said b.ok { --v:ctc-ok } .ctc .said b.no { --v:ctc-no } @keyframes ctc-ok { to { background:#48f0d4 } } @keyframes ctc-no { to { background:#ffb3a8 } }
.ctc .end { position:absolute; left:26vw; right:5vw; top:32vh; bottom:16vh; display:flex; flex-direction:column; justify-content:center; gap:2.4vh } .ctc .end h2 { font-size:4.2vw; line-height:1.05; color:#ffd34d; text-wrap:balance; overflow-wrap:anywhere } .ctc .end div { display:flex; flex-wrap:wrap; gap:1.2vh 1vw } .ctc .end span { display:flex; align-items:center; gap:.7vw; background:#f4f0ff; color:#22185f; font-size:2.1vw; font-weight:900; padding:.8vh 1.2vw .8vh .7vw; border-radius:3vw } .ctc .end span i { width:3vw; height:3vw }
.ctc .oops { position:absolute; left:50%; top:26.5vh; transform:translateX(-50%); background:#ff5a5a; font-size:2vw; font-weight:900; padding:.8vh 1.6vw; border-radius:2vw; white-space:nowrap; z-index:3 }
.ctp { position:fixed; left:0; right:0; top:0; height:100%; background:#1f1766 radial-gradient(circle at 50% 0,#4a3bb8,#0000 62%); color:#fff; display:flex; flex-direction:column; gap:10px; padding:calc(10px + env(safe-area-inset-top)) 14px calc(12px + env(safe-area-inset-bottom)); overflow:hidden }
.ctp .hd { display:flex; align-items:center; gap:10px; flex:none; min-height:44px } .ctp .hd p { flex:1; min-width:0; font-size:16px; line-height:1.15; color:#d8d0ff; overflow-wrap:anywhere } .ctp .tl { display:flex; gap:3px; flex:none; max-width:66% } .ctp .tl i { font-style:normal; min-width:0; flex:0 1 32px; width:32px; height:40px; display:grid; place-items:center; font-size:min(26px,calc(200px/var(--n))); font-weight:900; background:linear-gradient(#ffe891,#ffc42e); color:#3a2300; border-radius:7px; box-shadow:0 3px 0 #b97a08 } .ctp .tl i.hid { background:#0f0a3a; color:#b9aef5; box-shadow:none }
.ctp .clk { flex:none; font-size:20px; background:#0f0a3a; border-radius:12px; padding:7px 10px; font-variant-numeric:tabular-nums } .ctp .clk.hot { background:#d8262f }
.ctp .bn { flex:none; display:flex; align-items:center; gap:10px; background:#48e0c8; color:#0b2b35; border-radius:14px; padding:9px 12px; font-size:17px; line-height:1.15; font-weight:900; text-align:left; width:100% } .ctp .bn b { font-size:28px; min-width:1.2em; text-align:center; font-variant-numeric:tabular-nums } .ctp .bn b:empty { display:none } .ctp .bn span { flex:1; min-width:0; overflow-wrap:anywhere } .ctp .bn.red { background:#ff6a5e; color:#2b0505 } .ctp .bn u { text-decoration:none; background:#0b2b35; color:#fff; border-radius:10px; padding:8px 11px; flex:none }
.ctp .nt { flex:none; font-size:17px; line-height:1.2; font-weight:800; color:#ffd9d4; background:#7d1f3a; border-radius:12px; padding:9px 12px; overflow-wrap:anywhere } .ctp .nt:empty { display:none }
.ctp .vw { flex:1; min-height:0; display:flex; flex-direction:column; gap:10px } .ctp .ls { flex:1; min-height:0; overflow:auto; display:flex; flex-direction:column; gap:10px } .ctp h2 { font-size:25px; line-height:1.1; font-weight:900; text-wrap:balance; overflow-wrap:anywhere } .ctp .vw p { font-size:18px; line-height:1.3; overflow-wrap:anywhere }
.ctp .cl { flex:none; background:#f4f0ff; color:#22185f; border-radius:16px; padding:11px 13px; display:flex; flex-direction:column; gap:7px } .ctp .cl small { font-size:15px; color:#5a4db0 } .ctp .cl p { font-size:21px; font-weight:900; line-height:1.15 } .ctp .cl button { padding:12px; font-size:21px; background:#12a58e; color:#fff } .ctp .cl em { font-style:normal; font-size:17px; color:#0a7a68 } .ctp .cl.me { background:#3a2ea0; color:#fff } .ctp .cl.me small { color:#cfc6ff } .ctp .cl.me button { background:#0f0a3a; font-size:17px; padding:10px }
.ctp .bt { flex:none; display:flex; flex-direction:column; gap:9px } .ctp .alt { background:#0f0a3a; color:#fff; font-size:18px; padding:12px }
.ctp form { flex:none; display:flex; flex-direction:column; gap:9px } .ctp form label { font-size:16px; color:#d8d0ff; display:flex; flex-direction:column; gap:4px } .ctp input { font-size:21px; padding:11px 13px } .ctp input.wd { text-transform:uppercase; font-weight:900 } .ctp input.wd::placeholder { text-transform:none; font-weight:600 } .ctp .rw { display:flex; gap:9px } .ctp .rw button { flex:1; font-size:21px; padding:13px 8px } .ctp .rw .alt { flex:0 0 88px; font-size:17px } .ctp button:disabled { opacity:.6 }
.ctp .op { font-size:25px; padding:16px; background:#f4f0ff; color:#22185f; text-transform:uppercase; letter-spacing:.03em; flex:none } .ctp .face { width:170px; height:170px; margin:auto; flex:none } .ctp .gn { font-size:66px; line-height:1; font-weight:900; color:#ffd34d; text-align:center } .ctp .live { background:#f4f0ff; color:#22185f; border-radius:16px; padding:12px 14px } .ctp .live p { font-size:24px; font-weight:900; line-height:1.15 } .ctp .live small { font-size:16px; color:#b3243a }
.ctp.low { gap:7px; padding-top:calc(6px + env(safe-area-inset-top)); padding-bottom:7px } .ctp.low .vw { gap:7px } .ctp.low h2 { font-size:19px } .ctp.low .rw button { padding:10px 8px } .ctp.low .face { display:none } .ctp.low .bn { padding:5px 10px; font-size:16px } .ctp.low .bn b { font-size:23px } .ctp.low .op { padding:9px; font-size:20px } .ctp.low .vw p { font-size:16px } .ctp.low .live p { font-size:19px } .ctp.low .live { padding:8px 12px } .ctp.low .nt { padding:6px 11px; font-size:16px } .ctp.low form { gap:6px } .ctp.low input { padding:9px 12px }
@media (prefers-reduced-motion:reduce) { .ctc *,.ctp * { animation-duration:.01s !important } }
`);
const quote = t => t ? `“${t}”` : '🗣 Says the clue out loud';
const up = w => w.toUpperCase();
const sky = layer((g, W, H) => {
  const v = g.createRadialGradient(W * .5, H * .55, 0, W * .5, H * .55, W * .7); v.addColorStop(0, '#5a45d6'); v.addColorStop(.5, '#33259a'); v.addColorStop(1, '#130d44'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const r = i => ((Math.sin(i * 91.7) * 9371.3) % 1 + 1) % 1; for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${.15 + .5 * r(i + 5)})`; star(g, r(i) * W, r(i * 3 + 1) * H * .85, H * (.002 + .005 * r(i * 7)), 4, .3); g.fill(); }
  g.fillStyle = '#0e0938'; g.beginPath(); g.ellipse(W / 2, H * 1.12, W * .8, H * .36, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(120,230,220,.35)'; g.lineWidth = H * .004; g.stroke(); vignette(g, W, H, .4, '#070322'); grain(g, W, H, .06);
});

export function screen(root, api) {
  root.className = 'ctc'; const {g, fit} = canvas(root, 1.5), fx = sfx(api), shake = shaker(calm), tiles = h('div', 'tiles'), lead = h('span'), clock = dial('clock'), boss = h('div', 'boss'), cards = h('div', 'cards'), help = h('div', 'help'), duel = h('div', 'duel'), cd = dial('cd'), end = h('div', 'end'), oops = h('div', 'oops'), bar = h('div');
  const nameL = h('div', 'who l'), nameR = h('div', 'who r'), saidL = h('div', 'said l'), saidR = h('div', 'said r');
  root.append(h('div', 'top', lead, tiles), clock.el, boss, cards, help, duel, end, nameL, nameR, saidL, saidR, oops, bar); oops.hidden = true;
  let S = null, seen = new Set(), last = 99, wasPre = '', turn = 0, timers = [], since = 0, phase = '', held = {};
  const who = id => S.ps.find(p => p.id === id), later = (ms, f) => timers.push(setTimeout(f, ms)), clear = () => { timers.forEach(clearTimeout); timers = []; };
  const stop = loop((T, dt) => {
    const [W, H] = fit(); sky(g, W, H); if (!S) return; since += dt; const u = H / 100, b = who(S.boss); g.save(); shake.apply(g, dt);
    const pair = S.live || S.show, by = pair && (S.show ? S.show.by : S.clues.find(c => c.n === S.live)?.by), giver = pair && who(by);
    if (giver) {
      const kind = S.show?.kind, done = since > 1.9, won = done && (kind === 'match' || kind === 'found'), lost = kind && (kind === 'block' ? since > .8 : done && kind === 'miss');
      const right = (S.show && S.show.kind !== 'block' ? S.show.locks.map(l => l.id) : S.live ? S.clues.find(c => c.n === S.live)?.locks || [] : []).map(who).filter(Boolean), lx = W * .135, rx = W * .865, y = H * .765, mid = y - 20 * u;
      if (right.length && !lost) { g.lineWidth = u * (won ? 1.6 : .7); g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.strokeStyle = won ? `rgba(255,226,120,${.9 - k * .25})` : `rgba(80,240,214,${.55 - k * .15})`; g.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40; if (won && q > .22 && q < .78) continue; g[won && q < .81 && q > .5 || !i ? 'moveTo' : 'lineTo'](lx + 9 * u + q * (rx - lx - 18 * u), mid + Math.sin(q * 18 - T * (calm ? 0 : 7) + k * 1.6) * Math.sin(q * 3.14) * u * (2.5 + k * 1.5)); } g.stroke(); } }
      glow(g, lx, y - 14 * u, 26 * u, won ? '#ffd34d' : lost ? '#ff5a5a' : '#48e0c8', .5); if (right.length) glow(g, rx, y - 14 * u, 26 * u, won ? '#ffd34d' : lost ? '#ff5a5a' : '#48e0c8', .5);
      const mood = won ? 'happy' : lost ? 'sad' : 'wow', feel = p => won && !S.show.locks.find(l => l.id === p.id)?.ok ? 'sad' : mood; pal(g, lx, y, 12 * u, giver.c, {t: T, yaw: 1.1, mood, wave: won ? 1 : 0, squash: Math.sin(T * 4) * .015});
      right.slice(1, 7).forEach((p, i) => pal(g, rx + (i % 2 ? 1 : -1) * (13 + (i >> 1) * 3) * u, y - (3 + (i >> 1) * 2) * u, 7 * u, p.c, {t: T, seed: i, yaw: 2, mood: feel(p)})); if (right[0]) pal(g, rx, y, 12 * u, right[0].c, {t: T, seed: 3, yaw: 2.04, mood: feel(right[0]), wave: feel(right[0]) === 'happy' ? 1 : 0, squash: Math.sin(T * 4 + 1) * .015});
    } else if (b) {
      const x = W * .13, y = H * .825; if (!calm) for (let i = 0; i < 3; i++) { const q = (T * .22 + i / 3) % 1; g.strokeStyle = `rgba(255,211,77,${.28 * (1 - q)})`; g.lineWidth = .5 * u; g.beginPath(); g.arc(x, y - 22 * u, (10 + q * 26) * u, 0, 7); g.stroke(); }
      const e = S.end?.why; pal(g, x, y, 14 * u, b.c, {t: T, hat: 'crown', yaw: 1.3 + Math.sin(T * .5) * .2, look: [Math.sin(T * .9), S.phase === 'pick' ? -1 : .2], mood: e === 'time' ? 'happy' : e === 'found' || e === 'out' ? 'sad' : S.phase === 'pick' ? 'ok' : 'sly', wave: e === 'time' ? 1 : 0, squash: Math.sin(T * 2.4) * .012});
    }
    g.restore();
  });
  const letters = (text, fresh, hid = 0) => { const n = text.length + hid; tiles.style.setProperty('--w', Math.min(8.6, 66 / Math.max(1, n) - .6) + 'vw'); tiles.replaceChildren(...[...text].map((c, i) => { const e = h('i', i >= fresh ? 'new' : '', up(c)); if (fresh === 0 || S.phase === 'end') e.style.setProperty('--d', (i - fresh) * .09 + 's'); return e; }), ...Array.from({length: hid}, () => h('i', 'hid', '?'))); };
  function reveal(s) {
    const {kind, by, word, locks} = s.show, b = who(s.boss)?.n, plate = (w, at, c) => { const e = h('b', c, up(w)); e.style.setProperty('--n', Math.max(5, w.length)); e.style.setProperty('--at', at + 's'); return e; };
    const good = kind === 'match' || kind === 'found', names = [by, ...locks.filter(l => l.ok).map(l => l.id)].map(i => who(i)?.n).filter(Boolean), list = names.length > 3 ? `${names.length} minds` : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
    saidL.replaceChildren(plate(word, kind === 'block' ? .7 : .4, good ? 'ok' : kind === 'block' ? 'no' : '')); saidR.classList.toggle('few', locks.length > 2); saidR.replaceChildren(...locks.map((l, i) => plate(l.w, 1.1 + i * .12, l.ok ? 'ok' : 'no')));
    const title = h('h2', 'late' + (good ? '' : ' bad'), {match: 'MATCH!', found: 'FOUND IT!', miss: 'NO MATCH', block: 'BLOCKED!'}[kind]), sub = h('div', 'sub', {match: `${list} meet. +2 each, and here comes a letter!`, found: `${list} hit the secret word itself! +5 each`, miss: 'Different words. That clue is gone.', block: `${b} named it: ${up(word)}. +2`}[kind]);
    duel.className = 'duel show'; if (kind === 'block') duel.style.setProperty('--at', '.1s'); else duel.style.removeProperty('--at'); duel.replaceChildren(h('div', 'q', quote(s.show.text)), title, sub);
  }
  return {
    update(s) {
      if (s.phase !== phase) { phase = s.phase; since = 0; } S = s; const b = who(s.boss), play = s.phase === 'play', live = s.clues.find(c => c.n === s.live), pair = !!(live || s.show);
      if (s.turn !== turn) { turn = s.turn; seen = new Set(); wasPre = ''; }
      clock.set(s.clock === null || pair ? null : Math.ceil(s.clock), 15); lead.textContent = s.phase === 'pick' ? `Word ${s.turn} of ${s.turns}` : s.end ? s.end.word ? 'The secret word was' : '' : 'The secret word starts with'; lead.style.width = s.phase === 'pick' ? 'auto' : '';
      if (changed(tiles, [s.phase === 'end', s.prefix, s.end?.word])) { const w = s.end?.word || s.prefix; letters(w, s.end?.word ? s.prefix.length : wasPre.length, s.end || !w ? 0 : 1); wasPre = s.prefix; }
      boss.hidden = pair; if (changed(boss, [b?.n, s.phase])) boss.replaceChildren(h('b', '', b?.n), s.phase === 'pick' ? 'is the wordmaster' : s.end ? 'was the wordmaster' : 'knows the word');
      cards.hidden = !play || !s.clues.length; help.hidden = !(s.phase === 'pick' || play && !s.clues.length); duel.hidden = nameL.hidden = nameR.hidden = !pair; saidL.hidden = saidR.hidden = !s.show; end.hidden = !s.end;
      if (!help.hidden && changed(help, [s.phase, b?.n, s.prefix])) help.replaceChildren(...(s.phase === 'pick' ? [h('h2', '', `${b?.n} is choosing a secret word…`), h('p', '', h('i', '', 1), 'Give a clue for any word with the same first letters'), h('p', '', h('i', '', 2), 'Know what somebody means? Call Contact!'), h('p', '', h('i', '', 3), `Match before ${b?.n} names it, and a letter opens`)] : [h('h2', '', `Think of any word that starts with ${up(s.prefix)}`), h('p', '', h('i', '', '✏️'), 'Type it on your phone with a sneaky clue'), h('p', '', h('i', '', '🤫'), `It can be anything. ${b?.n} is listening, so not too easy!`)]));
      if (!cards.hidden && changed(cards, s.clues)) { cards.className = 'cards' + (s.clues.length > 4 ? ' many' : ''); cards.replaceChildren(...s.clues.map(c => { const p = who(c.by), e = h('div', 'card' + (seen.has(c.n) ? '' : ' new') + (c.locks.length ? ' called' : ''), h('div', '', h('i', '', p && badge(p.c, 48)), h('b', '', p?.n), c.locks.length ? h('em', '', 'Next!') : ''), h('p', c.text ? '' : 'loud', quote(c.text))); return e; })); s.clues.forEach(c => seen.add(c.n)); }
      if (live) {
        const left = Math.ceil(s.timer); cd.set(left, 4); if (left !== last) { fx.tick(left <= 4 ? 1 : .3); if (left <= 4 && left) fx.heart(); last = left; }
        if (changed(duel, ['live', s.live, s.tries, b?.n])) { const q = duel._live === s.live; duel.className = 'duel'; duel._live = s.live; const row = h('div', 'try', ...(s.tries.length ? s.tries.map(w => h('s', '', up(w))) : []), h('span', '', s.tries.length < s.max ? `${b?.n} is trying to name it` : `${b?.n} is out of tries!`), ...Array.from({length: s.max}, (_, i) => h('i', i < s.max - s.tries.length ? '' : 'gone'))); if (q) duel.lastChild.replaceWith(row); else duel.replaceChildren(h('h2', '', 'CONTACT!'), h('div', 'q', quote(live.text)), cd.el, row); }
      } else { cd.set(null); if (s.show && changed(duel, ['show', s.show])) { duel._live = 0; reveal(s); } }
      if (pair) { const by = who((s.show || live).by), ids = s.show ? s.show.locks.map(l => l.id) : live.locks; nameL.textContent = by?.n || ''; nameR.textContent = ids.map(i => who(i)?.n).join(', '); }
      if (s.end && changed(end, s.end)) end.replaceChildren(h('h2', '', {found: s.log ? `${who(s.log.id)?.n} guessed the secret word!` : 'The guessers found it!', out: 'Every letter is out. The guessers win!', time: `Time's up! ${b?.n} kept the secret.`, left: `${b?.n} had to go. Next word!`, few: 'Not enough guessers right now.'}[s.end.why]), h('div', '', ...Object.entries(s.end.gain).sort((x, y) => y[1] - x[1]).map(([id, v]) => { const p = who(+id); return h('span', '', h('i', '', p && badge(p.c, 48, {mood: 'happy'})), `${p?.n} +${v}`); })));
      if (!s.show || since > 1.9) held = Object.fromEntries(s.ps.map(p => [p.id, p.s]));      // don't let the scores spoil the reveal
      strip(bar, s.ps.map(p => ({...p, s: held[p.id] ?? p.s})), p => p.id === s.boss ? 'wordmaster' : s.clues.some(c => c.by === p.id) ? 'clue' : '', p => p.id === s.boss);
    },
    event(e) {
      if (e.k === 'turn') { clear(); fx.page(); } else if (e.k === 'go') { fx.win(); } else if (e.k === 'clue') { fx.pop(); fx.page(); }
      else if (e.k === 'contact') { last = 99; fx.riser(.6); fx.gong(); flash(root, '#48e0c8', .55); shake.hit(16); } else if (e.k === 'join') fx.coin(); else if (e.k === 'nope') { fx.stamp(); shake.hit(8); }
      else if (e.k === 'block') { fx.stamp(); fx.boom(); shake.hit(24); flash(root, '#ff5a5a', .5); later(700, () => fx.lose()); }
      else if (e.k === 'match' || e.k === 'found' || e.k === 'miss') { later(400, () => fx.stamp()); later(1100, () => fx.stamp()); later(1900, () => { if (e.k === 'miss') { fx.lose(); shake.hit(10); } else { fx.win(); flash(root, '#ffd34d', .5); confetti(root, {n: e.k === 'found' ? 170 : 70}); } }); }
      else if (e.k === 'letter') { fx.ding(); fx.thud(); } else if (e.k === 'free') { oops.textContent = 'Nobody is making contact, so here is a free letter'; tip(); }
      else if (e.k === 'wrong') { fx.lose(); oops.textContent = `${who(e.id)?.n} guessed ${up(e.w)}. Not the secret word!`; tip(); } else if (e.k === 'end') { if (e.why === 'time') fx.gong(); else if (e.why === 'out' || e.why === 'found') { fx.win(); confetti(root, {n: 120}); } }
    }, stop() { stop(); clear(); S = null; }};
  function tip() { oops.hidden = false; if (!calm) oops.animate([{transform: 'translateX(-50%) scale(1.6)', opacity: 0}, {transform: 'translateX(-50%)', opacity: 1}], {duration: 260}); clearTimeout(tip.t); tip.t = setTimeout(() => oops.hidden = true, 3200); timers.push(tip.t); }
}

export function phone(root, api) {
  const btn = (t, f, c = '', type = 'button') => { const b = h('button', c, t); b.type = type; b.onclick = f; return b; };
  const field = (cls, ph, max, label) => { const i = h('input', cls); Object.assign(i, {maxLength: max, autocomplete: 'off', autocapitalize: 'none', spellcheck: false, placeholder: ph, enterKeyHint: 'send'}); i.setAttribute('autocorrect', 'off'); i.setAttribute('aria-label', label); return i; };
  const pre = h('div', 'tl'), top = h('p'), clk = h('span', 'clk'), num = h('b'), say = h('span'), join = h('u', '', 'Join in'), bn = btn('', () => live() && canJoin() && open('call', S.live), 'bn'), nt = h('div', 'nt'); nt.setAttribute('role', 'status'); bn.append(num, say, join);
  // Every form is built once and only shown or hidden, so an update can never wipe what somebody is typing.
  const list = h('div', 'ls'), giveB = btn('Give a clue', () => open('give')), guessB = btn('Guess the secret word', () => open('guess'), 'alt'), home = h('div', 'vw', list, h('div', 'bt', giveB, guessB));
  const back = () => btn('Back', () => open('home'), 'alt');
  const gw = field('wd', 'your secret word', 20, 'Your word'), gc = field('', 'or leave empty and say it aloud', 60, 'Your clue'), gs = btn('Send clue', null, '', 'submit'), gh = h('h2'), give = h('form', 'vw', gh, h('label', '', 'Your word (kept hidden)', gw), h('label', '', 'Your clue (everyone sees it)', gc), h('div', 'rw', back(), gs)); gw.enterKeyHint = 'next';
  const cq = h('p'), cw = field('wd', 'what word do they mean?', 20, 'The word you think they mean'), cs = btn('Contact!', null, '', 'submit'), cwho = h('small'), call = h('form', 'vw', h('div', 'cl', cwho, cq), cw, h('div', 'rw', back(), cs));
  const xw = field('wd', 'the whole word', 20, 'Your guess at the secret word'), xs = btn('Guess', null, '', 'submit'), xh = h('p'), guess = h('form', 'vw', h('h2', '', 'What is the secret word?'), xh, xw, h('div', 'rw', back(), xs));
  const bl = h('div', 'ls'), bw = field('wd', 'name their word', 20, 'The word you think they mean'), bs = btn('Block', null, '', 'submit'), bf = h('form', '', h('div', 'rw', bw, bs)), bossV = h('div', 'vw', bl, bf); bs.style.flex = '0 0 104px';
  const ow = field('wd', 'or type your own', 20, 'Your own secret word'), os = btn('Use it', null, '', 'submit'), of = h('form', '', h('div', 'rw', ow, os)), ops = h('div', 'ls'), pickV = h('div', 'vw', ops, of); os.style.flex = '0 0 104px';
  const plain = h('div', 'vw'), views = {home, give, call, guess, boss: bossV, pick: pickV, plain}, box = h('div', 'ctp', h('div', 'hd', pre, top, clk), bn, nt, ...Object.values(views)); root.append(box); press(box);
  let S = null, view = '', turn = 0, target = 0, noteK = 0, mine = '', busy = 0, fired = 0, dead = 0, deadFor = 0, roundEnd = 0, noteT = 0; const drafts = {};
  const live = () => S?.phase === 'count' && S.clues.find(c => c.n === S.live), canJoin = () => { const c = live(); return c && !c.mine && !c.locked && !S.boss; }, clean = v => v.normalize('NFKD').replace(/[^a-z]/gi, '').toLowerCase();
  const note = t => { clearTimeout(noteT); if (t) noteT = setTimeout(() => nt.textContent = '', 8000); nt.textContent = t || ''; if (t && !calm) nt.animate([{transform: 'translateX(-8px)'}, {transform: 'translateX(7px)'}, {transform: 'none'}], {duration: 220}); };
  const send = m => { if (busy) return false; note(''); if (api.send(m) === false) { note('Reconnecting. Try again in a moment.'); return false; } busy = setTimeout(() => { busy = 0; lock(); }, 3500); lock(); return true; };
  const lock = () => { for (const b of [gs, cs, xs, os]) b.disabled = !!busy; }, free = () => { clearTimeout(busy); busy = 0; lock(); };
  box.addEventListener('input', () => nt.textContent && note(''));
  function open(v, id) {
    if (v === 'call' && id !== target) { if (target) drafts[target] = cw.value; target = id; cw.value = drafts[id] || ''; }
    if (v !== view) note(''); view = v; draw(); ({give: gw, call: cw, guess: xw})[v]?.focus(); if (v === 'home') document.activeElement?.blur();
  }
  const fits = w => { if (w.length > 2 && w.startsWith(S.prefix)) return true; note(w.length > 2 ? `It has to start with ${up(S.prefix)}` : 'Type a word of 3 letters or more'); return false; };
  gw.onkeydown = e => { if (e.key !== 'Enter' || gc.value) return; e.preventDefault(); if (fits(clean(gw.value))) gc.focus(); };      // on to the clue first
  give.onsubmit = e => { e.preventDefault(); if (fits(clean(gw.value))) send({t: 'clue', w: gw.value, c: gc.value}); else gw.focus(); };
  call.onsubmit = e => { e.preventDefault(); if (fits(clean(cw.value))) send({t: 'contact', n: target, w: cw.value}); };
  guess.onsubmit = e => { e.preventDefault(); if (fits(clean(xw.value))) send({t: 'guess', w: xw.value}); };
  of.onsubmit = e => { e.preventDefault(); if (ow.value.trim()) send({t: 'secret', w: ow.value}); };
  bf.onsubmit = e => { e.preventDefault(); const w = clean(bw.value); if (!w) return; if (!live()) { note('Keep it ready. You can block once somebody calls Contact.'); return; } if (S.tries >= S.max) { note('No tries left'); return; } if (fits(w) && api.send({t: 'block', n: S.live, w: bw.value}) !== false) { note(''); bw.value = ''; } };
  function clocks() {
    if (!S) return; const now = performance.now(), c = live();
    if (c) {
      const left = Math.max(0, Math.ceil((dead - now) / 1000)); num.textContent = left;
      if (now >= dead && fired !== S.live) {                 // time's up: send whatever is typed rather than waste it
        fired = S.live; const w = clean((S.boss ? bw : cw).value); if (w.length > 2 && w.startsWith(S.prefix)) { if (S.boss && S.tries < S.max) { api.send({t: 'block', n: S.live, w}); bw.value = ''; } else if (canJoin() && view === 'call' && target === S.live) api.send({t: 'contact', n: S.live, w}); }
      }
    } else num.textContent = '';
    const t = S.phase === 'pick' ? Math.max(0, Math.ceil((dead - now) / 1000)) : S.phase === 'play' ? Math.max(0, Math.ceil((roundEnd - now) / 1000)) : ''; if (clk.textContent !== String(t)) clk.textContent = t; clk.hidden = t === ''; clk.classList.toggle('hot', t !== '' && t <= (S.phase === 'pick' ? 5 : 15));
  }
  const timer = setInterval(clocks, 200), tiles = (el, w, n) => { if (!changed(el, [w, n])) return; el.style.setProperty('--n', w.length); el.replaceChildren(...[...w].map((c, i) => h('i', i < n ? '' : 'hid', up(c)))); };
  function draw() {
    const s = S; for (const k in views) views[k].hidden = k !== view; const c = live(), P = up(s.prefix);
    tiles(pre, s.boss && s.word ? s.word : s.end?.word || s.prefix, s.prefix.length); pre.hidden = !s.prefix;
    top.textContent = s.phase === 'pick' ? s.boss ? 'You are the wordmaster' : `${s.who} is the wordmaster` : s.end ? '' : s.boss ? 'Your secret word' : 'Any word that starts like this';
    bn.hidden = !(c || s.show); bn.classList.toggle('red', s.boss && !!c); join.hidden = !canJoin() || view === 'call' && target === s.live;
    if (c) say.textContent = s.boss ? s.tries < s.max ? `Contact! Name ${c.who}'s word` : 'No tries left. Fingers crossed!' : c.mine ? `Contact on your clue! Keep quiet` : c.locked ? `You called it: ${up(s.locks[c.n])}` : `Contact on ${c.who}'s clue. Know it too?`; else if (s.show) say.textContent = 'Look at the big screen!';
    if (view === 'home' && changed(list, [s.clues, s.locks, s.mine, s.prefix, s.live])) {
      const at = list.scrollTop, others = s.clues.filter(x => !x.mine), me = s.clues.find(x => x.mine);
      list.replaceChildren(...others.map(x => h('div', 'cl', h('small', '', `${x.who} means a ${P}… word`), h('p', '', quote(x.text)), x.locked ? h('em', '', `You said ${up(s.locks[x.n])}. ${x.n === s.live ? 'Here we go!' : 'You are next.'}`) : btn(x.called && x.n !== s.live ? 'I know it too!' : 'I know it. Contact!', () => open('call', x.n)))),
        ...(me ? [h('div', 'cl me', h('small', '', `Your clue for ${up(s.mine)}`), h('p', '', quote(me.text)), me.called ? h('em', '', '') : btn('Take it back', () => api.send({t: 'back'})))] : []), ...(others.length ? [] : [h('p', '', me ? 'Now hope someone gets it. Clues from the others will show up here.' : `Think of any word that starts with ${P}, then give the others a clue for it. When two of you match, a new letter opens.`)])); list.scrollTop = at;
    }
    giveB.hidden = !!s.mine; guessB.disabled = !s.guess; guessB.textContent = s.guess ? 'Guess the secret word' : 'Another guess after the next letter'; gh.textContent = `Your word starts with ${P}`; gw.placeholder = `${P}…`; cw.placeholder = `${P}…`; xw.placeholder = `${P}…`; xh.textContent = 'You get one guess for each new letter. Everyone sees it.';
    if (view === 'call') { const t = s.clues.find(x => x.n === target); if (t) { cwho.textContent = `What does ${t.who} mean?`; cq.textContent = quote(t.text); } }
    if (view === 'boss' && changed(bl, [s.clues, s.live, s.tries])) bl.replaceChildren(...(c ? [h('div', 'live', h('p', '', quote(c.text)), h('small', '', `${s.max - s.tries} ${s.max - s.tries === 1 ? 'try' : 'tries'} left`))] : s.clues.length ? [h('p', '', 'What do they mean? Get ready to name it when someone calls Contact.'), ...s.clues.map(x => h('div', 'cl', h('small', '', x.who), h('p', '', quote(x.text))))] : [h('h2', '', 'Keep your word secret'), h('p', '', `The others are thinking of ${P}… words. When two of them make contact, name their word here to block it.`)]));
    if (view === 'pick' && changed(ops, s.options)) ops.replaceChildren(h('h2', '', 'Pick a secret word for the others to find'), ...s.options.map((o, i) => btn(o, () => api.send({t: 'choose', i}), 'op')));
    if (view === 'plain' && changed(plain, [s.phase, s.who, s.end, s.boss, s.score, s.color])) plain.replaceChildren(...(s.end ? [h('h2', '', s.end.word ? `The word was ${up(s.end.word)}` : 'On to the next word'), h('div', 'gn', '+' + s.end.gain), h('p', '', `${s.score} points in total`), h('div', 'face', badge(s.color, 170, {mood: s.end.gain ? 'happy' : 'ok', hat: s.boss ? 'crown' : ''}))] : [h('h2', '', `${s.who} is choosing a secret word…`), h('p', '', 'You will see its first letter. Get ready to think of words that start with it.'), h('div', 'face', badge(s.color, 170))]));
    clocks();
  }
  // iPhones slide the keyboard over the page, so follow the part that can really be seen.
  const vv = window.visualViewport, fitBox = () => { const H = vv ? vv.height : innerHeight; box.style.height = H + 'px'; box.style.transform = vv?.offsetTop ? `translateY(${vv.offsetTop}px)` : ''; box.classList.toggle('low', H < 560); };
  vv?.addEventListener('resize', fitBox); vv?.addEventListener('scroll', fitBox); addEventListener('resize', fitBox); fitBox();
  return {update(s) {
    const was = S; S = s; const now = performance.now(), key = `${s.turn}.${s.phase}.${s.live}`, at = now + s.timer * 1000; dead = key === deadFor ? Math.min(dead, at) : at; deadFor = key; if (s.clock !== null) roundEnd = now + s.clock * 1000;
    if (s.turn !== turn) { turn = s.turn; for (const i of [gw, gc, cw, xw, bw, ow]) i.value = ''; target = 0; noteK = s.note?.k || 0; view = ''; note(''); free(); }
    const typing = document.activeElement === ow; const kind = s.end || s.phase === 'pick' && !s.boss ? 'plain' : s.boss ? s.phase === 'pick' ? 'pick' : 'boss' : 'guesser', old = view;
    if (kind !== 'guesser') view = kind; else if (!['home', 'give', 'call', 'guess'].includes(view)) view = 'home';
    if (old !== view && old) document.activeElement?.blur();
    if (kind === 'guesser') {
      if (s.mine && s.mine !== mine) { gw.value = gc.value = ''; if (view === 'give') view = 'home'; free(); }
      mine = s.mine; if (view === 'call' && s.locks[target]) { cw.value = ''; delete drafts[target]; view = 'home'; free(); }
      if (was?.guess && !s.guess) { xw.value = ''; if (view === 'guess') view = 'home'; free(); }
      if (view === 'call' && !s.clues.some(c => c.n === target) && !s.show) { note('That clue has gone.'); view = 'home'; }
      if (view === 'home' && old !== 'home' && old !== '') document.activeElement?.blur();
    }
    if (s.note && s.note.k !== noteK) { noteK = s.note.k; note(s.note.text); free(); } else if (!s.note && noteK && was?.note) note('');
    draw(); if (typing && view === 'boss') bw.focus();       // the keyboard is already up: keep it for blocking
  }, event() {}, stop() { clearInterval(timer); clearTimeout(busy); clearTimeout(noteT); vv?.removeEventListener('resize', fitBox); vv?.removeEventListener('scroll', fitBox); removeEventListener('resize', fitBox); S = null; }};
}
