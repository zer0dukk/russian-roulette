// Menu, room and the match's referee. The player who made the room is 'a' and their device runs the rules; the guest is 'b'.
const $ = id => document.getElementById(id), LOST = 14000, GIVEUP = 45000, IDLE = 100000;
const store = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (_) { return null; } }, set: (k, v) => { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { } } };
let R = null;   // the room: { code, host, net, id, names, max, wins, S, log, guest, ... }
const myName = () => ($('name').value.trim().replace(/\s+/g, ' ') || '').slice(0, 6);
const goodRange = r => { const [lo, hi] = RULES.span; return Array.isArray(r) && r.length === 2 && r.every(Number.isInteger) && lo <= r[0] && r[0] <= r[1] && r[1] <= hi ? [r[0], r[1]] : [...RULES.n]; };
const safeName = (s, d) => { s = typeof s === 'string' ? s.trim().slice(0, 6) : ''; return s || d; };
function page(p) { document.body.dataset.page = p; for (const s of document.querySelectorAll('[data-on]')) s.hidden = !s.dataset.on.split(' ').includes(p); }
function say(s, bad) { for (const e of document.querySelectorAll('.msg')) { e.textContent = s || ''; e.classList.toggle('bad', !!bad); } }
const busy = v => { for (const b of [$('make'), $('join')]) b.disabled = v; };
const send = m => R && R.net.send({ ...m, f: R.id });
function save() { if (!R) return; store.set('rr', { at: Date.now(), code: R.code, host: R.host, id: R.id, names: R.names, looks: R.looks, max: R.max, range: R.range, wins: R.wins, S: R.S, guest: R.guest, first: R.first, round: R.round }); }

function makeRoom(old) {
  busy(true); say(old ? '방으로 돌아가는 중…' : '방을 만드는 중…'); const code = old ? old.code : NET.code();
  R = { code, host: true, me: 'a', id: old ? old.id : NET.code() + NET.code(), names: old ? old.names : { a: safeName(myName(), '방장'), b: '' }, looks: { a: myLook, b: old ? cleanLook(old.looks && old.looks.b) : myLook }, max: old ? old.max : 10, range: goodRange(old && old.range), wins: old ? old.wins : { a: 0, b: 0 }, S: old ? old.S : null, guest: old ? old.guest : null, first: old ? old.first : null, round: old ? old.round : 0, log: [], again: {}, seen: Date.now(), moved: Date.now() };
  open_(); R.net.on.up = () => { if (!R || !R.host) return; if (!R.up) { R.up = true; busy(false); say(''); if (R.S && !R.S.over && R.guest) begin(true); else lobby(); } send({ k: 'here' }); if (R.S) tick(); };
}
function joinRoom(code, old) {
  code = NET.clean(code); if (code.length !== 5) return say('방 코드는 다섯 글자다.', true);
  busy(true); say('방을 찾는 중…'); const t0 = Date.now();
  R = { code, host: false, me: 'b', id: old ? old.id : NET.code() + NET.code(), names: { a: '', b: safeName(myName(), '손님') }, max: 10, range: [...RULES.n], looks: { a: myLook, b: myLook }, wins: { a: 0, b: 0 }, seen: Date.now(), again: {}, got: 0 };
  const knock = () => send({ k: 'hi', name: R.names.b, look: myLook }), me = R; open_(); R.net.on.up = () => { if (R === me) knock(); };
  R.find = setInterval(() => { if (R !== me || R.in) return clearInterval(me.find); if (Date.now() - t0 > 9000) { leave(); say(me.net.ok ? '그 코드의 방이 없다. 코드를 다시 확인해 줘.' : '서버에 연결하지 못했다. 인터넷을 확인하고 다시 눌러 줘.', true); } else knock(); }, 1500);
}
function open_() {
  const me = R; Music.load().catch(() => { }); R.net = NET.open(R.code); R.net.on.msg = m => { if (R === me && m && m.f !== R.id) R.host ? hostMsg(m) : guestMsg(m); };
  R.beat = setInterval(() => { if (R === me) tick(); }, 3000);
  if (R.host) R.slow = setTimeout(() => { if (R === me && !R.up) { leave(); say('서버에 연결하지 못했다. 인터넷을 확인하고 다시 눌러 줘.', true); } }, 12000);
}
function leave(tell = true) {
  if (!R) return; const r = R; if (tell) send({ k: 'bye' }); R = null; clearInterval(r.beat); clearInterval(r.find); clearTimeout(r.slow); r.net.close(); store.set('rr', null); if (r.M) r.M.stop = true;
  busy(false); lost(false); Music.stop(); history.replaceState(null, '', location.pathname + location.search); page('title'); say('');
}
function tick() {   // every 3 s: we are here, and this is how far the match is (so a message that got lost is noticed)
  if (R.host) { send({ k: 'hb', n: R.S ? R.S.n : 0, r: R.round }); if (R.S && !R.S.over && R.S.turn === 'b' && Date.now() - R.moved > IDLE && !gone()) move('b', { self: false }); }
  else { send({ k: 'hb' }); if (R.M && R.M.pend && Date.now() - R.M.pend.t > 2500) { R.M.pend.t = Date.now(); send(R.M.pend.m); } }
  if (R.in || R.guest) lost(gone());
}
const gone = () => Date.now() - R.seen > LOST;
function lost(v) { $('lost').hidden = !v; if (v) $('claim').hidden = !(inGame && Date.now() - R.seen > GIVEUP); }

// ---------------- the host's side
function hostMsg(m) {
  if (m.k === 'here') return;   // two hosts on one code: practically impossible (33 million codes)
  if (m.k === 'hi') {
    if (R.guest && R.guest !== m.f) return send({ k: 'full', to: m.f }); const fresh = !R.guest; R.guest = m.f; R.seen = Date.now();
    R.names.b = safeName(m.name, '손님'); R.looks.b = cleanLook(m.look); if (R.names.b === R.names.a) R.names.b = R.names.b.slice(0, 5) + '2'; welcome(); if (fresh) sfx('select'); if (!inGame) lobby(); save(); return;
  }
  if (m.f !== R.guest) return; R.seen = Date.now(); lost(false);
  if (m.k === 'act' && R.S && m.r === R.round) { if (m.n === R.S.n) move('b', m.a); else if (m.n < R.S.n) resend(m.n); }
  if (m.k === 'sync') m.r === R.round ? resend(m.n) : welcome();
  if (m.k === 'look') { R.looks.b = cleanLook(m.look); save(); }
  if (m.k === 'again') { R.again.b = true; rematch(); }
  if (m.k === 'bye') other_left();
}
function welcome() { send({ k: 'in', to: R.guest, names: R.names, looks: R.looks, max: R.max, range: R.range, wins: R.wins, r: R.round, first: R.first, s: R.S ? snapFor(snap(R.S), 'b') : null }); }
function resend(n) { const l = R.log.filter(e => e.n > n); if (l.length && l[0].n === n + 1) send({ k: 'ev', r: R.round, l: l.map(e => viewOf(e, 'b')) }); else welcome(); }
function start() {
  if (!R || !R.host || !R.guest || gone()) return; R.first = R.first ? other(R.first) : rnd(2) ? 'a' : 'b'; R.round++; R.S = newMatch(R.max, R.first, R.range); R.S.n = 1; R.log = [{ t: 'load', n: 1, s: snap(R.S) }]; R.again = {}; R.moved = Date.now();
  send({ k: 'go', names: R.names, looks: R.looks, max: R.max, range: R.range, wins: R.wins, r: R.round, first: R.first, l: [viewOf(R.log[0], 'b')] }); save(); begin(false);
}
function move(w, a) {   // the only place where the match moves on
  const l = act(R.S, w, a); if (!l) return; R.log.push(...l); R.moved = Date.now(); if (R.S.over) R.wins[R.S.over]++;
  send({ k: 'ev', r: R.round, l: l.map(e => viewOf(e, 'b')), wins: R.wins }); if (R.M) R.M.q.push(...l.map(e => viewOf(e, 'a'))); save();
}
function rematch() { if (R.again.a && R.again.b && !inGame) start(); else ended(); }

// ---------------- the guest's side
function guestMsg(m) {
  if (m.to && m.to !== R.id) return;
  if (m.k === 'full') { leave(false); return say('이미 두 명이 들어간 방이다.', true); }
  if (!R.in && m.k !== 'in') return; R.seen = Date.now(); if (R.in) lost(false);
  if (m.k === 'in') {
    const fresh = !R.in; R.in = true; clearInterval(R.find); Object.assign(R, { names: m.names, looks: looksOf(m.looks), max: m.max, range: goodRange(m.range), wins: m.wins }); busy(false); say(''); if (fresh) sfx('select');
    if (m.s && !m.s.over && (m.r !== R.round || !inGame)) { if (R.M) R.M.stop = true; R.round = m.r; R.first = m.first; R.got = m.s.n; begin(true, m.s); }
    else if (m.s && inGame && m.r === R.round && m.s.n > R.got) { R.got = m.s.n; R.M.pend = null; R.M.q.push({ t: 'jump', n: m.s.n, s: m.s }); }
    else if (!inGame) { R.round = m.r; m.s ? ended() : lobby(); } save();
  }
  if (m.k === 'go' && m.r !== R.round) { if (R.M) R.M.stop = true; Object.assign(R, { names: m.names, looks: looksOf(m.looks), max: m.max, range: goodRange(m.range), wins: m.wins, round: m.r, first: m.first, got: 0, again: {} }); begin(false); take(m.l); save(); }
  if (m.k === 'look') R.looks.a = cleanLook(m.look);
  if (m.k === 'max') { R.max = m.max; R.range = goodRange(m.range); if (!inGame) lobby(); }
  if (m.k === 'ev' && m.r === R.round) { if (m.wins) R.wins = m.wins; take(m.l); }
  if (m.k === 'hb' && m.r !== undefined) { if (m.r !== R.round) send({ k: 'hi', name: R.names.b, look: myLook }); else if (m.n > R.got) send({ k: 'sync', n: R.got, r: R.round }); }
  if (m.k === 'here') send({ k: 'hi', name: R.names.b, look: myLook });
  if (m.k === 'again') { R.again.a = true; if (!inGame) ended(); }
  if (m.k === 'bye') other_left();
}
function take(l) { for (const e of l) if (e.n === R.got + 1) { R.got = e.n; if (R.M) { R.M.pend = null; R.M.q.push(e); } } else if (e.n > R.got) return send({ k: 'sync', n: R.got, r: R.round }); }

const looksOf = l => ({ a: cleanLook(l && l.a), b: myLook });

// ---------------- both
function other_left() {
  const play = inGame && R.M && !R.M.stop, r = R; lost(false);
  if (R.host && !play) { R.guest = null; R.S = null; R.first = null; R.again = {}; R.wins = { a: 0, b: 0 }; R.names.b = ''; lobby(); say('상대가 나갔다. 같은 코드로 다시 들어올 수 있다.'); save(); return; }
  leave(false); say(play ? `${jo(r.names[other(r.me)], '이', '가')} 나갔다. 내가 이겼다.` : '상대가 나갔다.');
}
async function begin(back, s) {
  const r = R, at = back ? s || snapFor(snap(R.S), 'a') : null; page('game'); say('');
  const m = r.M = { me: r.me, foe: other(r.me), names: r.names, looks: r.looks, max: r.max, first: r.first, q: r.host && !back ? r.log.map(e => viewOf(e, 'a')) : [], at, left: null,
    act: a => { if (R !== r) return; if (r.host) return move('a', a); m.pend = { t: Date.now(), m: { k: 'act', r: r.round, n: r.got, a } }; send(m.pend.m); } };
  while (inGame) await frame();   // the last match on this device has to let go first
  if (R !== r || r.M !== m) return;
  let out = 'left'; try { out = await runMatch(m); } finally { inGame = false; } if (R !== r || r.M !== m || out === 'left') return; r.last = out; $('verdict').textContent = out === 'win' ? '이겼다!' : '졌다…'; $('verdict').className = out; ended();
}
function lobby() {
  if (!R) return; if (document.body.dataset.page !== 'look') page('lobby'); /* else still dressing up */ $('code').textContent = R.code; const f = R.host ? R.guest && R.names.b : R.names.a; document.body.classList.toggle('host', R.host);
  $('who').textContent = R.host ? f ? `${jo(f, '이', '가')} 들어왔다!` : '친구를 기다리는 중… 코드나 링크를 보내 줘.' : `${f}의 방에 들어왔다. 방장이 시작하기를 기다리는 중…`;
  $('start').disabled = !f; $('start').hidden = $('share').hidden = !R.host; for (const b of $('lives').children) { b.classList.toggle('on', +b.value === R.max); b.disabled = !R.host; }
  $('least').textContent = R.range[0]; $('most').textContent = R.range[1]; for (const b of document.querySelectorAll('#range button')) { const v = R.range[+b.dataset.i] + +b.dataset.d; b.hidden = !R.host; b.disabled = v < RULES.span[0] || v > RULES.span[1]; }
}
function ended() {
  if (!R || inGame) return; page('end'); const f = other(R.me), n = R.names; $('score').textContent = `${n[R.me]} ${R.wins[R.me]} : ${R.wins[f]} ${n[f]}`;
  $('again').disabled = !!R.again[R.me]; say(R.again[R.me] ? `${jo(n[f], '을', '를')} 기다리는 중…` : R.again[f] ? `${jo(n[f], '이', '가')} 한 번 더 하고 싶어 한다.` : '');
}
function showActs(L) {   // the choices as real buttons under the picture (touch screens)
  const box = $('acts'); box.textContent = ''; if (!L) return;
  L.opts.forEach((o, k) => { const b = document.createElement('button'), i = document.createElement('small'); b.type = 'button'; b.textContent = o; i.textContent = L.desc[k] || ''; b.append(i); b.onclick = () => { L.sel = k; L.got = k; }; box.append(b); });
  if (L.opts[0] !== '나에게 쏜다') { const b = document.createElement('button'); b.type = 'button'; b.className = 'back'; b.textContent = '뒤로'; b.onclick = () => { L.got = -1; }; box.append(b); }
}
function dress() {   // the page with the rows; a change is sent at once, so the other side sees it too
  const box = $('rows'); box.textContent = ''; const set = () => { keepLook(); if (R) { R.looks[R.me] = myLook; send({ k: 'look', look: myLook }); save(); } sfx('move'); };
  const row = (name, text, turn) => { const e = document.createElement('div'), n = document.createElement('span'), v = document.createElement('output'); e.className = 'row pick'; n.textContent = name; v.textContent = text();
    const b = [-1, 1].map(d => { const q = document.createElement('button'); q.type = 'button'; q.textContent = d < 0 ? '◀' : '▶'; q.setAttribute('aria-label', `${name} ${d < 0 ? '이전' : '다음'}`); q.onclick = () => { turn(d); all.forEach(f => f()); set(); }; return q; });
    e.append(n, b[0], v, b[1]); box.append(e); all.push(() => { v.textContent = text(); }); }, all = [];
  row('캐릭터', () => setOf(myLook) < 0 ? '직접 꾸미기' : SETS[setOf(myLook)][0], d => { const k = setOf(myLook), n = SETS.length; myLook = wearSet(myLook, SETS[k < 0 ? (d > 0 ? 0 : n - 1) : (k + d + n) % n]); });
  for (const i of ROWS) { const [name, o] = LOOKS[i]; row(name, () => o[myLook[i]], d => { myLook = myLook.map((q, k) => k === i ? (q + d + o.length) % o.length : q); }); }
  const show = $('show'); show.textContent = ''; for (const k of ['load', ...Object.keys(TRICKS)]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = k === 'load' ? '장전' : TRICKS[k][0]; b.onclick = () => demo(k); show.append(b); }
  $('dice').onclick = () => { myLook = anyLook(); set(); dress(); }; page('look');
}
let demoD = null;   // the trick that is being shown on the dress-up page, with your own gun; the menu steps aside where it would cover it
async function demo(k) {
  audioInit(); if (demoD) return; const D = demoD = { ch: [1, 0, 1, 0, 0, 1], i: 0, gun: null }, n = 6, shut = LOAD.t0 + n * LOAD.w + .22; document.body.classList.add('demo');
  try { await duelGun(D, k, 'hero', k === 'load' ? { live: 2, n, shut, len: shut + 1.75, cues: loadCues(n, shut) } : { hot: true, gain: 1 }); if (k === 'pill') sfx('heal'); } finally { demoD = null; document.body.classList.remove('demo'); }
}
for (const b of document.querySelectorAll('.dress')) b.onclick = dress; $('done').onclick = () => { page('title'); if (R) lobby(); };
const link = () => location.origin + location.pathname + location.search + '#' + R.code;
$('make').onclick = () => { audioInit(); makeRoom(); }; $('entry').onsubmit = e => { e.preventDefault(); audioInit(); $('codein').blur(); if (!$('join').disabled) joinRoom($('codein').value); };
$('codein').oninput = e => { const v = NET.clean(e.target.value); if (v !== e.target.value && !e.isComposing) e.target.value = v; };
$('start').onclick = start; $('again').onclick = () => { if (!R) return; R.again[R.me] = true; send({ k: 'again' }); R.host ? rematch() : ended(); };
for (const b of document.querySelectorAll('.leave')) b.onclick = () => leave();
for (const b of $('lives').children) b.onclick = () => { if (!R || !R.host) return; R.max = +b.value; rules_(); };
function rules_() { send({ k: 'max', max: R.max, range: R.range }); save(); sfx('move'); lobby(); }
for (const b of document.querySelectorAll('#range button')) b.onclick = () => {   // the fewest never passes the most: moving one pushes the other along
  if (!R || !R.host) return; const i = +b.dataset.i, v = R.range[i] + +b.dataset.d, [lo, hi] = RULES.span; if (v < lo || v > hi) return; R.range = i ? [Math.min(R.range[0], v), v] : [v, Math.max(R.range[1], v)]; rules_(); };
$('share').onclick = async () => {
  const url = link(), t = $('share'), was = '초대 링크 보내기'; try { if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: '러시안룰렛', text: `러시안룰렛 한 판! 방 코드 ${R.code}`, url }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(url); t.textContent = '링크를 복사했다'; } catch (_) { prompt('이 링크를 친구에게 보내 줘.', url); } setTimeout(() => { t.textContent = was; }, 1800); };
$('claim').onclick = () => { leave(); say('상대의 연결이 끊겨서 내가 이겼다.'); };
$('quit').onclick = () => { $('sure').hidden = false; }; $('stay').onclick = () => { $('sure').hidden = true; }; $('go').onclick = () => { $('sure').hidden = true; leave(); };
$('help').onclick = () => { $('rules').hidden = false; $('close').focus(); }; $('help2').onclick = $('help').onclick; $('close').onclick = () => { $('rules').hidden = true; };
for (const k of ['bgm', 'sfx']) { const e = $(k); e.value = VOL[k]; e.oninput = () => { audioInit(); setVol(k, +e.value); if (k === 'sfx') sfx('blip'); }; }
try { $('name').value = localStorage.getItem('rr_name') || ''; } catch (_) { } $('name').onchange = () => { try { localStorage.setItem('rr_name', myName()); } catch (_) { } };
$('tricks').innerHTML = Object.values(TRICKS).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
cv.addEventListener('pointerdown', e => {   // a tap picks a choice, or moves the text on
  if (demoD) return queued.add('ok');
  if (!playing()) return; e.preventDefault(); const L = B.list; if (!L) return queued.add('ok'); const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, [y0, dy] = listAt(L), k = Math.floor((y - y0 + 2) / dy) * 2 + (x > 160 ? 1 : 0);
  if (y >= y0 - 2 && k < L.opts.length) { L.sel = k; L.got = k; } });
cv.addEventListener('pointermove', e => { const L = B.list; if (!L || e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, [y0, dy] = listAt(L), k = Math.floor((y - y0 + 2) / dy) * 2 + (x > 160 ? 1 : 0); if (y >= y0 - 2 && k < L.opts.length) L.sel = k; });

// ---------------- the picture behind the menu: the room, two players, a cylinder that turns
const rival = [1, 1, 1, 2, 0, 0, 0, 0, 0];   // 행인, across the table on the title
const menuBack = T => { const D = B.duel; B.duel = null; drawDuelBack(T); B.duel = D; };
function drawLookScene(T) {   // dressing up: three times as big, going through the poses, seen from your side and then from the other player's, with the gun beside it
  menuBack(T); if (demoD) { gunPaint = demoD.gun && demoD.gun.k === 'pill' ? pillOf(myLook) : paintOf(myLook); drawDuelGun(demoD); rect(0, 172, W, 68, '#000'); if (demoD.gun) { const k = demoD.gun.k; text(k === 'load' ? '장전' : `「${TRICKS[k][0]}」`, 160, 182, '#d9b8ff', 'center'); } return; }
  const t = T % 7, p = t < 3.4 ? 'idle' : t < 5 ? 'aim' : t < 6.4 ? 'self' : 'hit'; spr(manOf(myLook, animIdle(POSE[p], T), T % 14 < 7), 78 - (25 + SIDE) * 3, 172 - (47 + TOP) * 3, 3);
  const m = gunM = gunM || gunModel(), G = gm.of(gm.rx(.28), gm.ry(Math.sin(T * .9) * .7), gm.at(-12, 4, 0)), c = { ...GCAM }; gunPaint = { ...paintOf(myLook), ...pillOf(myLook) }; Object.assign(GCAM, { px: 1.12, cx: 226, cy: 74 });
  ctx.drawImage(gunRaster([[m.body, G], [gunCyl(6), gm.of(G, gm.rx(T * 1.2))], [m.ham, gm.of(G, gm.at(-19, 3, 0))], ...[[0, 'red'], [Math.PI, 'white']].map(([a, s]) => [m.half, gm.of(gm.at(-58, 40 + Math.sin(T * 2) * 2, 20), gm.rz(.35), gm.ry(Math.sin(T * .9) * .5 + a), gm.rx(T)), { s }])]), 0, 0); Object.assign(GCAM, c); rect(0, 170, W, 70, '#000');
}
function drawMenuScene(T) {
  menuBack(T); const n = 6, step = Math.floor(T / 1.6), k = Math.min(1, (T / 1.6 - step) * 5), D = { ch: Array(n).fill(0), i: -1, out: [], boom: [], know: {}, rot: step + k * k * (3 - 2 * k), y: 12, invK: 1, spin: true };
  if (step !== drawMenuScene.s) { drawMenuScene.s = step; B.pulse = .8; } B.pulse = Math.max(0, B.pulse - dt * 1.5); drawMan(myLook, 'idle', 70, T + .7, true); const f = R && (R.host ? R.guest : R.in) ? R.looks[other(R.me)] : R ? null : rival; if (f) drawMan(f, 'idle', 252, T, false);
  drawDuelCyl(D); if (B.pulse > 0) { ctx.globalAlpha = B.pulse * .4; ctx.drawImage(softEdge(), 0, 0); ctx.globalAlpha = 1; } rect(0, 170, W, 70, '#000');
}
let last = performance.now();
function loop(now) {
  dt = Math.min(.05, (now - last) / 1000); last = now; pressed = new Set(queued); queued.clear(); const w = waiters; waiters = []; const T = now / 1000;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); if (playing() && B.duel) drawTable(T); else if (document.body.dataset.page === 'look') drawLookScene(T); else drawMenuScene(T); w.forEach(r => r()); requestAnimationFrame(loop);
}
(async () => {
  page('title'); await Promise.all([document.fonts.load(FONT, '가').catch(() => { }), ...Object.entries(ART).map(([n, u]) => new Promise(ok => { const i = IMG[n] = new Image(); i.onload = i.onerror = ok; i.src = u; }))]);
  requestAnimationFrame(loop); const old = store.get('rr'), hash = NET.clean(location.hash.slice(1));
  if (old && Date.now() - old.at < 15 * 60000 && (!hash || hash === old.code)) { if (old.host) makeRoom(old); else { $('name').value = $('name').value || old.names.b; joinRoom(old.code, old); } }
  else if (hash.length === 5) { $('codein').value = hash; say(`${hash} 방에 초대받았다. 이름을 정하고 들어가기를 눌러 줘.`); }
})();
addEventListener('beforeunload', save); addEventListener('hashchange', () => { const h = NET.clean(location.hash.slice(1)); if (!R && h.length === 5) $('codein').value = h; });
