// One match as this player sees it: `hero` = me (left), `boss` = the other player (right). Plays the events of rules.js one after another.
const jong = s => { const c = String(s).charCodeAt(String(s).length - 1); if (c >= 0xac00 && c <= 0xd7a3) return (c - 0xac00) % 28 > 0; return /[013678LMNRlmnr]$/.test(s); };
const jo = (s, a, b) => s + (jong(s) ? a : b);   // jo('행인', '이', '가')
let M = null;   // the running match: { me, foe, names, q, hp, last, sent, stop }
const side = w => w === M.me ? 'hero' : 'boss', foeName = () => M.names[M.foe];
const shellWord = v => v ? '실탄' : '공포탄';
function putSnap(s) {   // the state of the table from what we were sent. Chambers we may not know are filled in by count only, so nothing secret is on this device
  const D = B.duel, l = [...Array(s.live).fill(1), ...Array(s.blank).fill(0)], ch = Array(s.i).fill(0); let cur = s.cur;
  if (cur === null || cur === undefined) cur = s.flipped ? 1 - (l[0] ?? 0) : l[0]; const had = s.flipped ? 1 - cur : cur, at = l.indexOf(had); if (at >= 0) l.splice(at, 1);
  if (s.i < s.count) ch.push(cur, ...l);
  Object.assign(D, { ch, i: s.i, out: s.out.slice(), life: { hero: s.life[M.me], boss: s.life[M.foe] }, hand: { hero: s.hand[M.me], boss: s.hand[M.foe] }, turn: side(s.turn), stake: s.stake, flipped: s.flipped, amp: s.amp, know: { hero: s.cur !== null && s.cur !== undefined }, max: s.max, used: s.used });
  D.boom = s.out.map(o => o === 'live'); D.s = s;
}
function odds() { const D = B.duel; if (!D.ch.length) return 0; if (D.know.hero) return D.ch[D.i] ? 1 : 0; const n = D.s.live + D.s.blank, p = n ? D.s.live / n : 0; return D.flipped ? 1 - p : p; }
function newTable(max) {
  DUEL.hero = max; B.fx = []; B.pops = []; B.text = ''; B.list = null; B.pulse = 0; B.more = false; B.party[0].flash = 0;
  B.duel = { life: { hero: max, boss: max }, hand: { hero: [], boss: [] }, turn: 'hero', stake: 1, inv: false, phase: 1, ch: [], i: 0, out: [], boom: [], know: {}, rot: -.5, hb: .4, bpm: 0, pose: 'idle', max, used: false, invK: 1, mine: 'idle', y: 200, row: 0, cyl: 0 };
}
const POSE = { idle: [['0', .9], ['1', .8], ['0', .7], ['1', .9]], aim: [['aim0', .3], ['aim1', .3]], self: [['self0', .6]], hit: [['hit0', .07], ['hit1', .08]] }; for (const k in POSE) POSE[k] = { seq: POSE[k], len: POSE[k].reduce((a, f) => a + f[1], 0) };
// a line stays until the player moves on, or for 3.2 s: here somebody else is waiting
async function note(s, sec = 3.2) { B.text = wrap(s, 268); for (let t = 0; t < .25; t += dt) await frame(); B.more = true; for (let t = 0; t < sec && !P('ok') && !behind(); t += dt) await frame(); B.more = false; }
async function flash(s, sec) { B.text = wrap(s, 268); await wait(sec); }
const behind = () => M && (M.stop || M.q.length > 1);   // more has happened since: do not linger
async function choose(opts, desc, stop) {   // returns the index, -1 = back, null = no longer wanted
  B.text = ''; const L = B.list = { opts, desc, sel: 0, t: 0, got: null }; showActs(L);
  try {
    while (true) {
      await frame(); L.t += dt; if (stop()) return null; const n = opts.length, was = L.sel;
      if (P('left')) L.sel = L.sel % 2 ? L.sel - 1 : Math.min(n - 1, L.sel + 1); if (P('right')) L.sel = L.sel % 2 ? L.sel - 1 : Math.min(n - 1, L.sel + 1);
      if (P('up')) L.sel = L.sel > 1 ? L.sel - 2 : Math.min(n - 1, L.sel + 2 * (Math.ceil(n / 2) - 1)); if (P('down')) L.sel = L.sel + 2 < n ? L.sel + 2 : L.sel % 2;
      if (L.sel !== was) sfx('move');
      if (L.t < .35) { L.got = null; continue; }   // a press meant for the last line must not pick the first choice
      if (L.got !== null) { sfx(L.got < 0 ? 'cancel' : 'select'); return L.got; }
      if (P('ok')) { sfx('select'); return L.sel; } if (P('no')) { sfx('cancel'); return -1; }
    }
  } finally { B.list = null; showActs(null); }
}
const handText = h => h.length ? h.map(k => `「${TRICKS[k][0]}」`).join(' ') : '남은 속임수가 없다.';
const TURN = 45;   // seconds to decide; then the gun goes off at the other player by itself
async function askMe() {   // -> { self } / { trick } / null (something else happened)
  const D = B.duel, stop = () => M.stop || M.q.length > 0 || (M.left = TURN - (performance.now() - M.t0) / 1000) <= 0; M.t0 = performance.now(); M.asking = true; D.pose = 'idle'; D.aim = null; D.bpm = 1 - .45 * odds();
  const out = () => M.stop || M.q.length ? null : { self: false };   // time is up
  try {
    while (true) {
      const up = Math.min(RULES.top, D.stake + 1), hurt = D.stake + (D.amp ? RULES.amp : 0);
      const c = await choose(['나에게 쏜다', '상대에게 쏜다', `속임수 ${D.hand.hero.length}`, `상대 속임수 ${D.hand.boss.length}`], [D.stake < up ? `찰칵이면 한 번 더. 판돈이 ${up}${up === 2 || up === 4 ? '가' : '이'} 된다.` : '찰칵이면 한 번 더. 판돈은 이미 가장 높다.', `터지면 목숨 ${hurt}개를 뺏는다. 차례는 넘어간다.`, D.used ? '이번 차례에는 이미 썼다.' : '한 차례에 하나만 쓸 수 있다.', handText(D.hand.boss)], stop);
      if (c === null) return out(); if (c === 0 || c === 1) return { self: c === 0 };
      if (c === 3) { await note(`${foeName()}의 속임수: ${handText(D.hand.boss)}`); if (stop()) return out(); continue; }
      if (c !== 2) continue;
      if (!D.hand.hero.length || D.used) { await note(D.used ? '속임수는 한 차례에 하나만 쓸 수 있다.' : '남은 속임수가 없다.'); if (stop()) return out(); continue; }
      const h = D.hand.hero, k = await choose(h.map(q => TRICKS[q][0]), h.map(q => TRICKS[q][1]), stop); if (k === null) return out(); if (k < 0) continue;
      const no = whyNot(D.s, M.me, h[k]); if (no) { await note(no); if (stop()) return out(); continue; }
      return { trick: h[k] };
    }
  } finally { M.asking = false; M.left = null; }
}
const loadCues = (n, shut) => [[.25, 'open'], ...Array.from({ length: n }, (_, k) => [LOAD.t0 + (k + 1) * LOAD.w, 'in']), [shut + .2, 'shut'], [shut + .24, 'whirl']];
async function playLoad(e) {
  const D = B.duel, dry = D.cyl > 0; if (dry) await note('이제 터질 탄이 없다. 실린더를 새로 채운다.', 2);
  putSnap(e.s); D.cyl = e.s.cyl; D.row = 0; D.rot = -.5; D.spin = true; D.bpm = 0; const n = e.s.count, live = e.s.live;
  B.text = wrap(`새 실린더. ${n}칸 중 실탄 ${live}발, 공포탄 ${n - live}발.`, 268); const shut = LOAD.t0 + n * LOAD.w + .22;
  await duelGun(D, 'load', 'hero', { live, n, shut, len: shut + 1.75, cues: loadCues(n, shut) });
  D.rot = -.5; D.spin = false; D.row = n; sfx('cancel');
  await note(`내 속임수: ${handText(D.hand.hero)}`, 3.5);
}
async function playTrick(e) {
  const D = B.duel, who = side(e.who), me = who === 'hero', [name] = TRICKS[e.k], foe = foeName(), k = e.k; sfx('glitch');
  if (me) await flash(`「${name}」`, .5); else { D.pose = 'self'; await flash(`${jo(foe, '이', '가')} 「${name}」${jong(name) ? '을' : '를'} 썼다.`, .9); D.pose = 'idle'; }
  const rot0 = D.rot, left = { n: D.ch.length, left: D.ch.length - D.i };
  putSnap(k === 'pill' ? { ...e.s, life: { [M.me]: D.life.hero, [M.foe]: D.life.boss } } : e.s); if (k === 'trash') D.row = Math.max(D.row, 0);
  await duelGun(D, k, who, { ...left, hot: !!e.val, gain: e.got, ...(k === 'trash' ? { left: left.left } : k === 'undo' ? { left: left.left + 1 } : {}) });
  if (k === 'peek') await note(me ? `약실 안이 비친다. ${shellWord(e.val)}이다.` : `${jo(foe, '이', '가')} 약실 안을 들여다봤다.`);
  if (k === 'amp') await note('탄이 부풀어 올랐다. 이번 발이 터지면 목숨을 1개 더 가져간다.');
  if (k === 'undo') { for (let t = 0; t < .5; t += dt) { D.rot = rot0 - t / .5; await frame(); } D.rot = D.i - .5; tone(400, 1200, .2, .06); await note(`실린더가 거꾸로 돌았다. 방금 쏜 ${shellWord(e.val)}이 약실로 돌아왔다.`); }
  if (k === 'pill') {
    const at = DUEL_AT[who], g = e.got; D.life[who] = e.s.life[e.who];
    if (g < 0) { duelShatter(D, who, -g); D.lost = { who, n: -g, t: 0 }; B.shake = .25; thump(.8); } else sfx(g ? 'heal' : 'cancel'); pop(g > 0 ? '+' + g : `${g}`, at[0], at[1] - 40, g > 0 ? '#7af0b0' : g ? '#ff3a56' : '#d9b8ff');
    await note(g > 0 ? `${me ? '몸이 가벼워진다.' : `${foe}의 숨이 고르다.`} 목숨 ${g}개가 돌아왔다.` : g ? `${me ? '쓰다. 잘못 고른 알약이다.' : `${jo(foe, '이', '가')} 비틀거린다.`} 목숨 ${-g}개를 잃었다.` : `${me ? '달다. 그냥 사탕이었다.' : `${jo(foe, '이', '가')} 고개를 갸웃한다.`} 아무 일도 없다.`);
  }
  if (k === 'trash') { await note(`${shellWord(e.val)}이었다. 허공으로 날아가 버렸다.`); for (let t = 0; t < .35; t += dt) { D.rot = rot0 + t / .35; await frame(); } D.rot = D.i - .5; }
  if (k === 'flip') { tone(300, 1500, .25, .06); await note(D.know.hero ? `약실 안이 뒤집혔다. 이제 ${shellWord(D.ch[D.i])}이다.` : '약실 안이 뒤집혔다. 무엇이었든, 이제 그 반대다.'); }
}
async function playShot(e) {   // the flat cylinder and the heartbeat only, no 3D gun
  const D = B.duel, me = e.who === M.me, self = e.self, to = self === me ? 'hero' : 'boss', p = odds(), at = DUEL_AT[to], i = e.i, foe = foeName();
  D.aim = to; D[me ? 'mine' : 'pose'] = self ? 'self' : 'aim'; sfx('move'); tone(900, 600, .04, .08);
  B.text = wrap(me ? self ? '실린더를 내 쪽으로 돌린다…' : `실린더를 ${foe} 쪽으로 돌린다…` : self ? `${jo(foe, '이', '가')} 제 관자놀이를 가리킨다…` : `${jo(foe, '이', '가')} 나를 가리킨다…`, 268);
  D.bpm = .62 - .2 * p; await wait(.55);
  const dur = 1 + p * .9; let tk = 0;   // the chamber creeps under the hammer; the worse the odds, the slower
  for (let t = 0; t < dur; t += dt) { const k = t / dur; D.rot = i - .5 * (1 - k * k * (3 - 2 * k)); D.bpm = .6 - .32 * k; if (Math.floor(k * 4) !== tk) { tk = Math.floor(k * 4); tone(1300, 1100, .015, .04); } await frame(); }
  D.rot = i; tone(700, 500, .03, .08); noise(.02, .05); D.bpm = 0; await wait(.4 + Math.random() * (.3 + p * .4));   // everything stops for a moment
  putSnap(e.s);
  if (e.bang) {
    B.shake = .55; B.flashW = .08; playFx('muzzle', DUEL_C[0], DUEL_C[1] - 38); sfx('gunshot'); thump(.9); const lost = Math.min(e.loss, DUEL.hero - D.life[to]); duelShatter(D, to, lost);
    D[to === 'boss' ? 'pose' : 'mine'] = 'hit'; if (to === 'hero') B.party[0].flash = .5;
    D.lost = { who: to, n: e.loss, t: 0 }; pop('-' + e.loss, at[0], at[1] - 40, '#ff3a56'); B.pulse = 1;
    for (let k = 0; k < 34; k++) { const a = (self ? me ? Math.PI : 0 : to === 'boss' ? 0 : Math.PI) + (Math.random() - .5) * 2.2, v = 40 + Math.random() * 170; D.bits.push({ x: at[0], y: at[1] + (Math.random() - .5) * 16, u: Math.cos(a) * v, v: Math.sin(a) * v * .8 - 30, t: Math.random() * .3, s: 1 + (k % 3), c: to === 'hero' ? ['#ff3a56', '#a81030', '#ffd0d8'][k % 3] : ['#ff3a56', '#a81030', '#827a4a'][k % 3] }); }
    await wait(.55); await note(`탕! ${to === 'boss' ? jo(foe, '이', '가') : '내가'} 목숨 ${e.loss}개를 잃었다.`);
  } else {
    sfx('cancel'); noise(.03, .07); const more = me ? '한 번 더 쏜다.' : `${jo(foe, '이', '가')} 한 번 더 쏜다.`;
    await note(self ? `찰칵. ${more}${e.up ? ` 판돈이 ${e.s.stake}${e.s.stake === 3 ? '으' : ''}로 올랐다.` : ''}` : `찰칵. 차례가 ${me ? foe : '나'}에게 넘어간다.`, 2.4);
  }
  D.aim = null; D.pose = D.mine = 'idle'; for (let t = 0; t < .25; t += dt) { D.rot = i + .5 * t / .25; await frame(); } D.rot = i + .5; tone(1700, 1400, .02, .07);
}
function jump(s) { const D = B.duel; putSnap(s); D.cyl = s.cyl; D.row = s.count; D.rot = s.i - .5; D.spin = false; D.y = 0; D.gun = null; D.aim = null; D.pose = D.mine = 'idle'; D.bpm = 1 - .45 * odds(); }   // straight to a state, without the scenes in between
async function runMatch(m) {   // m from game.js. Returns 'win' / 'lose' / 'left'
  M = m; newTable(m.max); const D = B.duel; inGame = true; Music.play(); document.activeElement && document.activeElement.blur();
  if (m.at) jump(m.at); else { sfx('encounter'); for (let t = 0; t < .5; t += dt) { D.y = 200 * (1 - t / .5) ** 3; await frame(); } D.y = 0; sfx('select'); D.turn = side(m.first); await note(m.first === m.me ? '내가 먼저 쏜다.' : `${jo(foeName(), '이', '가')} 먼저 쏜다.`, 2); }
  let over = m.at && m.at.over;
  while (!over) {
    if (m.stop) return 'left';
    if (m.q.length) {
      if (m.q.length > 3) { const e = m.q.splice(0, m.q.length - 1).pop(); jump(e.s); if ((over = e.s.over)) break; }   // the tab slept: catch up
      const e = m.q.shift(); m.sent = false; if (e.t === 'load') await playLoad(e); else if (e.t === 'trick') await playTrick(e); else await playShot(e); D.bpm = e.s.over ? 0 : 1 - .45 * odds(); over = e.s.over; continue;
    }
    if (D.turn === 'hero' && !m.sent) { const a = await askMe(); if (a && !m.q.length) { m.sent = true; B.text = ''; m.act(a); } continue; }
    if (D.turn === 'boss') B.text = wrap(`${foeName()}의 차례. 남은 ${D.ch.length - D.i}발을 세고 있다…\n속임수: ${handText(D.hand.boss)}`, 268);
    await frame();
  }
  D.bpm = 0; const won = over === m.me; await wait(.5); Music.stop(); D[won ? 'pose' : 'mine'] = 'hit'; sfx(won ? 'win' : 'hurt');
  await note(won ? `${foeName()}의 목숨이 전부 꺼졌다.` : '내 목숨이 전부 꺼졌다.', 3); return won ? 'win' : 'lose';
}
function drawMan(look, pose, x, T, flip) { const n = manOf(look, animIdle(POSE[pose], T), flip); pose === 'hit' ? sprGlitch(n, x, 126, 1, 2) : sprFeet(n, x, 126); }
const listAt = L => L.opts.length > 4 ? [173, 13] : [180, 15];   // where the list starts and how far apart its lines are
function drawTable(T) {
  ctx.save(); if (B.shake > 0) { B.shake -= dt; ctx.translate(Math.round(Math.random() * 2 - 1), Math.round(Math.random() * 2 - 1)); }
  drawDuelBack(T); const D = B.duel, me = B.party[0]; if (me.flash > 0) me.flash -= dt;
  if (!(me.flash > 0 && Math.floor(me.flash * 20) % 2)) drawMan(M.looks[M.me], D.mine, 70, T + .7, true);
  drawMan(M.looks[M.foe], D.pose, 252, T, false);
  if (D.gun) { const l = M.looks[(D.gun.k === 'load' ? D.turn : D.gun.who) === 'hero' ? M.me : M.foe]; gunPaint = D.gun.k === 'pill' ? pillOf(l) : paintOf(l); }   // everybody's own gun and pill
  drawFxList(); drawDuel(); if (!D.gun) { plate(M.names[M.me], 48, 150, '#9ab8f5'); plate(M.names[M.foe], 272, 150, '#d9b8ff'); }
  ctx.drawImage(IMG['ui2/sel_panel'], 0, 170, W, 73);
  if (B.text) { text('>', 16, 178, '#fff'); text(B.text, 26, 178, '#fff'); if (B.more && Math.floor(T * 2.5) % 2) for (let j = 0; j < 4; j++) rect(300 + j, 226 + j, 7 - j * 2, 1, '#d9b8ff'); }
  if (B.list) { const L = B.list, rows = Math.ceil(L.opts.length / 2); [y0, dy] = listAt(L); L.opts.forEach((o, k) => text(o, 32 + k % 2 * 140, y0 + (k >> 1) * dy, k === L.sel ? '#b27cff' : '#fff')); spr('ui/ui_cursor', 20 + L.sel % 2 * 140, y0 + (L.sel >> 1) * dy); if (L.desc[L.sel]) text(wrap(L.desc[L.sel], 290), 20, y0 + 3 + rows * dy, '#d9b8ff'); }
  if (M.left !== null && M.left !== undefined && M.left < 15) plate(String(Math.max(0, Math.ceil(M.left))), 160, 20, M.left < 6 ? '#ff3a56' : '#ffd765');
  for (const p of B.pops) { p.t += dt; text(p.s, p.x, p.y - p.t * 20, p.col, 'center'); } B.pops = B.pops.filter(p => p.t < .8);
  if (B.flashW > 0) { B.flashW -= dt; rect(0, 0, W, H, '#ffffff'); } ctx.restore();
}
