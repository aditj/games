import {h, css, canvas, loop, changed} from '/lib.js';
css('mafia', `
.maf { background:#141c17; color:#f3e6c8 }
.maf canvas { position:absolute; inset:0; width:100%; height:100% }
.maf .right { position:absolute; left:48vw; right:3vw; top:5vh; height:66vh; display:flex; flex-direction:column; justify-content:center; gap:2.6vh }
.maf h2 { font-size:4.6vw; line-height:1; font-weight:900; text-wrap:balance }
.maf .do { font-size:1.9vw; line-height:1.3; color:#e0b04c }
.maf .line { font-size:2.15vw; line-height:1.35; font-weight:600; font-style:italic; text-wrap:pretty; min-height:14vh }
.maf .clock { position:absolute; right:3vw; top:3.5vh; font-size:5vw; line-height:1; font-weight:900; font-variant-numeric:tabular-nums }
.maf .cards { position:absolute; left:3vw; right:26vw; bottom:3vh; display:flex; gap:.8vw }
.maf .card { flex:0 1 9.4vw; min-width:0; height:20vh; background:#f3e6c8; color:#1c1712; border-radius:.6vw; padding:1.2vh .5vw; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:.8vh; text-align:center; position:relative; transition:transform .5s,background .5s }
.maf .card i { width:4vw; height:4vw; border-radius:50%; border:.25vw solid #1c1712 } .maf .card b { font-size:1.4vw; max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap } .maf .card small { font-size:1.05vw; min-height:1.3vw }
.maf .card.dead { background:#4d4638; color:#d5c7a5; transform:translateY(1.4vh) rotate(-3deg) } .maf .card.dead i { filter:grayscale(.8) brightness(.7) }
.maf .card.hit { transform:translateY(-2vh) scale(1.06); outline:.4vw solid #c8342b }
.maf .voices { display:flex; gap:.7vw; flex-wrap:wrap } .maf .voices button { flex:0 1 auto; background:#e0b04c; color:#141c17; font-size:1.4vw } .maf .voices .alt { background:#2d3b31; color:#f3e6c8 }
.mp { height:100%; background:#141c17; color:#f3e6c8; display:flex; flex-direction:column; gap:12px; padding:18px 16px 14px; overflow:auto }
.mp h2 { font-size:30px; line-height:1.1; text-wrap:balance } .mp p { font-size:18px; line-height:1.35 }
.mp .list { display:flex; flex-direction:column; gap:9px }
.mp .who { background:#f3e6c8; color:#1c1712; display:flex; align-items:center; gap:12px; text-align:left; padding:13px 14px; font-size:22px; border:4px solid transparent } .mp .who i { width:30px; height:30px; border-radius:50%; border:3px solid #1c1712; flex:none } .mp .who span { flex:1; min-width:0; overflow-wrap:anywhere } .mp .who em { font-size:16px; font-style:normal }
.mp .who.on { background:#e0b04c; border-color:#fff } .mp .who:disabled:not(.on) { opacity:.45 }
.mp .main { background:#e0b04c; color:#141c17 } .mp .main:disabled { background:#2d3b31; color:#b8b093 }
.mp .peek { margin-top:auto; flex:none; background:#2d3b31; color:#f3e6c8; font-size:18px; padding:16px; touch-action:none; min-height:62px; line-height:1.25 } .mp .peek.open { background:#f3e6c8; color:#1c1712 }
.mp .big { flex:1; min-height:240px; margin:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; font-size:24px; border-radius:20px; border:3px solid #e0b04c } .mp .big b { font-size:46px; line-height:1 } .mp .big small { font-size:19px; font-weight:700; max-width:280px; text-wrap:balance }
.mp .fact { background:#2d3b31; padding:12px 14px; border-radius:12px; font-size:19px } .mp .fact.bad { background:#c8342b; color:#fff } .mp .fact.good { background:#2f8a55; color:#fff }
`);
const TITLES = {deal: 'Who are you?', night: 'Night', dawn: 'Morning', talk: 'Find the liar', vote: 'Vote', verdict: 'The verdict', end: 'It is over'};

export function screen(root, api) {
  root.className = 'maf'; const {g, fit} = canvas(root);
  const head = h('h2'), todo = h('p', 'do'), line = h('p', 'line'), voices = h('div', 'voices'), clock = h('div', 'clock'), cards = h('div', 'cards');
  root.append(h('div', 'right', head, todo, line, voices), clock, cards);
  let S = null, night = 1, level = 0, meter = null, src = null, pending = 0, last = null, voice = 0, spokenBy = false;
  try { voice = +(localStorage.getItem('don-voice') || 0) % 3; } catch {}
  const quiet = () => { pending++; try { src?.stop(); } catch {} src = null; speechSynthesis?.cancel(); spokenBy = false; };
  async function talk(l) {
    if (!l) return; quiet(); const mine = pending, a = api.audio(); if (!a) return;
    try {
      const r = await fetch(`/voice/${l.id}?v=${voice}`); if (!r.ok) throw 0;
      const buf = await a.decodeAudioData(await r.arrayBuffer()); if (mine !== pending || !api.audio()) return;
      const s = a.createBufferSource(), low = a.createBiquadFilter(), vol = a.createGain(), echo = a.createDelay(), wet = a.createGain(); meter = a.createAnalyser(); meter.fftSize = 256;
      s.buffer = buf; s.playbackRate.value = .87;                        // slower and deeper
      low.type = 'lowshelf'; low.frequency.value = 220; low.gain.value = 7; vol.gain.value = 1.1; echo.delayTime.value = .085; wet.gain.value = .16;
      s.connect(low).connect(vol).connect(a.destination); low.connect(echo).connect(wet).connect(a.destination); low.connect(meter); s.start(); src = s;
    } catch {                                                            // no Mac voice: use the browser's own
      if (mine !== pending || !window.speechSynthesis) return; const u = new SpeechSynthesisUtterance(l.text); u.rate = .85; u.pitch = .4; u.onend = () => { spokenBy = false; }; spokenBy = true; speechSynthesis.speak(u);
    }
  }
  function buttons() {
    const on = !!api.audio(), b = (t, c, f) => { const e = h('button', c, t); e.onclick = f; return e; };
    voices.replaceChildren(...(on ? (S?.phase === 'deal' ? [b('Try another voice', 'alt', () => { voice = (voice + 1) % 3; try { localStorage.setItem('don-voice', voice); } catch {} talk(S.line); })] : []) : [b("Turn on the Godfather's voice", '', () => { api.unmute(); buttons(); talk(S.line); })]));
  }
  const data = new Uint8Array(128);
  const stop = loop((T, dt) => {
    const [W, H] = fit(); if (!S) return; const u = H / 100, isNight = S.phase === 'night' || S.phase === 'deal'; night += ((isNight ? 1 : 0) - night) * Math.min(1, dt * 1.5);
    let want = 0; if (src && meter) { meter.getByteTimeDomainData(data); for (const v of data) want = Math.max(want, Math.abs(v - 128) / 70); } else if (spokenBy) want = .4 + .4 * Math.sin(T * 17);
    level += (Math.min(1, want) - level) * Math.min(1, dt * 22);
    if (!!api.audio() !== buttons.on) { buttons.on = !!api.audio(); buttons(); if (!buttons.on) quiet(); }
    g.fillStyle = '#141c17'; g.fillRect(0, 0, W, H);
    const cx = W * .235, by = H * .745, mix = (a, b) => a.map((v, i) => Math.round(v + (b[i] - v) * night)), rgb = a => `rgb(${a})`;
    g.fillStyle = rgb(mix([240, 190, 110], [24, 36, 66])); g.fillRect(cx - u * 35, u * 8, u * 70, u * 46);      // window
    if (night > .3) { g.globalAlpha = (night - .3) / .7; g.fillStyle = '#f3e6c8'; g.beginPath(); g.arc(cx + u * 24, u * 18, u * 5, 0, 7); g.fill(); g.fillStyle = rgb(mix([240, 190, 110], [24, 36, 66])); g.beginPath(); g.arc(cx + u * 21.8, u * 17, u * 4.4, 0, 7); g.fill(); g.globalAlpha = 1; }
    g.fillStyle = rgb(mix([150, 100, 62], [14, 21, 40])); [[-35, 14, 24], [-21, 9, 32], [-12, 16, 20], [4, 10, 28], [14, 13, 17], [27, 8, 24]].forEach(([x, w, t]) => g.fillRect(cx + x * u, u * (54 - t), w * u, t * u));
    g.fillStyle = '#e0b04c'; for (let i = 0; i < 16; i++) if ((i * 7 + 3) % 5 < 2) g.fillRect(cx + (-33 + i * 4.1) * u, u * (39 + (i * 5) % 12), u * .9, u * 1.3);
    g.fillStyle = '#0d130f'; g.fillRect(cx - u * 37, u * 6, u * 74, u * 2.4); g.fillRect(cx - u * 37, u * 53, u * 74, u * 2.4); for (const x of [-37, -1, 34.6]) g.fillRect(cx + x * u, u * 6, u * 2.2, u * 49);
    const bob = Math.sin(T * 1.1) * .4 + level * .7, hy = by - u * 38 - bob * u;                                       // the man himself
    const el = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(cx + x * u, hy + y * u, a * u, b * u, r, 0, 7); g.fill(); };
    const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(cx + x * u, hy + y * u)); g.fill(); };
    poly('#241d1b', [-29, 40], [-25, 19], [-9, 11], [9, 11], [25, 19], [29, 40]); poly('#f3e6c8', [-7, 10], [7, 10], [0, 31]); poly('#c8342b', [-1.8, 14], [1.8, 14], [2.6, 27], [0, 31], [-2.6, 27]);
    poly('#37302c', [-9, 11], [-1, 32], [-13, 25]); poly('#37302c', [9, 11], [1, 32], [13, 25]); el(-13.5, 21, 1.9, 1.9, '#c8342b'); el(-13.5, 21, .9, .9, '#7f1c17');
    el(0, 0, 10.5, 13, '#c99a72'); el(-10.3, 1, 1.7, 3, '#b98860'); el(10.3, 1, 1.7, 3, '#b98860'); el(0, 8.6 + level * 1.4, 7.6, 4.8, '#c99a72');
    el(0, 9.2 + level * .6, 2.8, .5 + level * 2, '#3a1512'); poly('#241d1b', [-5.6, 7.6], [-3, 5.4], [0, 6], [3, 5.4], [5.6, 7.6], [0, 7.4]); el(0, 2.6, 2.1, 3, '#b98860');
    el(0, -4.4, 10.9, 4.6, 'rgba(20,14,12,.55)'); const blink = T % 4.3 < .12 ? .1 : 1; for (const s of [-1, 1]) { el(s * 4, -2.6, 1.5, 1 * blink, '#f3e6c8'); el(s * 4 + Math.sin(T * .5) * .6, -2.6, .65, .75 * blink, '#1c1712'); }
    el(0, -8, 19, 3.6, '#1c1712'); poly('#1c1712', [-11, -8], [-10, -20], [-3, -22.5], [0, -20.8], [3, -22.5], [10, -20], [11, -8]); poly('#c8342b', [-11, -8.4], [-10.7, -11.8], [10.7, -11.8], [11, -8.4]);
    g.fillStyle = '#4a2c1c'; g.fillRect(0, by, W, H - by); g.fillStyle = '#6b4128'; g.fillRect(0, by, W, u * 2);      // desk
    g.fillStyle = 'rgba(243,230,200,.12)'; for (let i = 0; i < 7; i++) { const t = (T * .13 + i / 7) % 1; g.globalAlpha = 1 - t; g.beginPath(); g.arc(cx + u * (25 + Math.sin(t * 7 + i) * 3), by - u * (3 + t * 42), u * (1 + t * 5), 0, 7); g.fill(); } g.globalAlpha = 1;
    g.save(); g.translate(cx + u * 25, by - u * 1.4); g.rotate(-.25); g.fillStyle = '#7a4a2a'; g.fillRect(-u * 7, -u * .8, u * 7, u * 1.6); g.fillStyle = '#ff7a3c'; g.fillRect(-u * .5, -u * .8, u * 1, u * 1.6); g.restore();
  });
  return {
    update(s) {
      S = s; const name = id => s.ps.find(p => p.id === id)?.n;
      head.textContent = s.phase === 'night' ? `Night ${s.day}` : TITLES[s.phase]; clock.textContent = s.clock ?? ''; line.textContent = s.line ? `“${s.line.text}”` : '';
      todo.textContent = s.phase === 'deal' ? `In this game: ${s.mix}. ` + (s.wait ? `Hold the card on your phone. Waiting for ${s.wait}.` : 'Everybody knows who they are.')
        : s.phase === 'night' ? (s.wait ? `Everyone picks a name on their phone. ${s.wait} still choosing.` : 'Everybody has chosen.')
        : s.phase === 'talk' ? `Talk out loud! Tap “Ready to vote” when you've heard enough (${s.ready} of ${s.quorum}).` : s.phase === 'vote' ? (s.wait ? `Vote on your phone. Waiting for ${s.wait}.` : 'All votes are in.') : '';
      if (changed(cards, [s.living, s.out, s.votes, s.roles, s.ps.map(p => [p.n, p.on])])) cards.replaceChildren(...s.ps.map(p => {
        const i = h('i'); i.style.background = p.c; const dead = !s.living.includes(p.id), got = s.votes ? Object.entries(s.votes).filter(([, t]) => t === p.id).map(([v]) => name(+v)) : [];
        return h('div', 'card' + (dead ? ' dead' : '') + (s.out === p.id ? ' hit' : ''), i, h('b', '', p.n), h('small', '', got.length ? `voted by ${got.join(', ')}` : s.roles[p.id] || (p.on ? '' : 'phone away')));
      }));
      if (s.line && s.line.id !== last) { last = s.line.id; buttons(); talk(s.line); }
    },
    event(e) { if (e.k === 'picked') api.tone(240, 200, .08, 'sine', .1); if (e.k === 'phase' && e.phase === 'dawn') api.tone(196, 262, .6, 'triangle', .08); if (e.k === 'phase' && e.phase === 'vote') api.tone(110, 82, .7, 'triangle', .15); },
    stop() { stop(); quiet(); }};
}

const ASK = {mafia: ['Who do you want gone?', 'If the doctor guesses right, they live.'], detective: ['Who do you want to investigate?', "You'll find out right away. Only one a night."], doctor: ['Who do you want to protect?', "It can be you, but not the same person twice in a row."], jester: ['Who should people gossip about?', 'The Godfather might mention them. Tomorrow, act guilty and get voted out!'], villager: ['Who do you suspect?', "Just a hunch. The Godfather might gossip about it."]};
export function phone(root, api) {
  const box = h('div', 'mp'); root.append(box); let S = null, peeked = false;
  const btn = (t, c, f) => { const b = h('button', c, t); b.type = 'button'; b.onclick = f; return b; };
  function secret(cls, closed) {                      // your role shows only while you hold it down
    const b = h('button', cls); b.type = 'button';
    const shut = () => { b.classList.remove('open'); b.replaceChildren(...closed()); };
    b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('open'); b.replaceChildren(h('b', '', S.roleName), h('small', '', (cls.includes('big') ? '' : ' · ') + S.job + (S.mates?.length ? ` Your partner is ${S.mates.map(m => m.n).join(' and ')}.` : ''))); if (!peeked) { peeked = true; setTimeout(() => { const m = box.querySelector('.main'); if (m) m.disabled = false; }, 600); } };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = shut; shut(); return b;
  }
  const peek = () => secret('peek', () => ['Hold here to see your role']);
  const list = (items, pick, locked) => h('div', 'list', ...items.map(t => { const i = h('i'); if (t.c) i.style.background = t.c; else i.style.visibility = 'hidden'; const b = btn('', 'who' + (pick === t.id ? ' on' : ''), () => { api.send({t: 'choose', id: t.id}); navigator.vibrate?.(20); }); b.append(i, h('span', '', t.n + (t.me ? ' (you)' : '')), h('em', '', pick === t.id ? 'chosen' : t.note || '')); b.disabled = !!locked; return b; }));
  return {update(s) {
    S = s; const {phase, dead} = s; if (!changed(box, [phase, s.day, dead, s.ready, s.pick, s.nready, s.quorum, s.targets, s.known, s.mates, s.all])) return;
    if (dead) { box.replaceChildren(h('h2', '', "You're dead"), h('p', '', 'Not a word! Enjoy knowing everything.'), h('div', 'list', ...s.all.map(p => h('p', 'fact', `${p.n}: ${p.role}${p.alive ? '' : ' (dead)'}`)))); return; }
    if (phase === 'deal') {
      const ok = btn(s.ready ? 'Waiting for the others…' : 'Got it', 'main', () => api.send({t: 'ready'})); ok.disabled = s.ready || !peeked;
      box.replaceChildren(h('h2', '', 'Your secret role'), h('p', '', "Tilt your phone away from the others first."), secret('peek big', () => [h('b', '', '🎩'), h('small', '', 'Press and hold to see who you are')]), ok); return;
    }
    if (phase === 'night') {
      let [q, sub] = ASK[s.role]; if (s.gentle && s.role === 'mafia') { q = 'Who gets a warning?'; sub = 'Nobody dies tonight. Your pick wakes up to a dead fish.'; }
      const found = s.role === 'detective' && s.known.find(k => k.id === s.pick), mate = (s.mates || []).filter(m => m.pick != null).map(m => h('p', 'fact', `${m.n} chose ${s.targets.find(t => t.id === m.pick)?.n}`));
      box.replaceChildren(h('h2', '', q), h('p', '', s.pick != null && !found ? 'Chosen. Tap someone else to change it.' : sub), ...(found ? [h('p', 'fact ' + (found.bad ? 'bad' : 'good'), `${found.n} is ${found.bad ? 'MAFIA!' : 'not Mafia.'}`)] : mate), ...(found ? [] : [list(s.targets, s.pick)]), peek()); return;
    }
    if (phase === 'vote') { box.replaceChildren(h('h2', '', 'Who leaves the family?'), h('p', '', s.pick != null ? 'Voted. Tap someone else to change it.' : 'Most votes goes. A tie saves everyone.'), list([...s.targets, {id: 0, n: 'Nobody'}], s.pick), peek()); return; }
    const facts = (s.known || []).map(k => h('p', 'fact ' + (k.bad ? 'bad' : 'good'), `You know: ${k.n} is ${k.bad ? 'Mafia' : 'not Mafia'}`));
    if (phase === 'talk') { const v = btn(s.ready ? `Waiting for others (${s.nready} of ${s.quorum})` : 'Ready to vote', 'main', () => api.send({t: 'ready'})); v.disabled = s.ready; box.replaceChildren(h('h2', '', "Talk! Who's lying?"), h('p', '', 'Put the phone down and look at each other. The vote opens when enough people are ready.'), v, peek()); return; }
    box.replaceChildren(h('h2', '', 'Listen to the Godfather'), h('p', '', 'Look at the big screen.'), ...(phase === 'end' ? [] : [peek()]));
  }, stop() {}};
}
