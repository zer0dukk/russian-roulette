// The rules, free of drawing and network. Only the host's device runs them; the other player is sent what they may see (viewOf).
const RULES = { top: 4, amp: 1, hand: 4, n: [6, 9], span: [6, 11] };   // highest stake, extra lives of 증폭, tricks after a reload, fewest / most chambers unless the host changes them, and how far they can be changed
const TRICKS = {
  peek: ['엿보기', '지금 약실에 든 것을 혼자만 본다.'],
  undo: ['되돌리기', '방금 쏜 탄을 약실로 되감는다. 무엇인지 둘 다 안다.'],
  trash: ['버리기', '지금 약실의 탄을 빼서 버린다. 무엇이었는지 둘 다 본다.'],
  flip: ['반전', '지금 약실의 실탄은 공포탄으로, 공포탄은 실탄으로 바뀐다.'],
  amp: ['증폭', '이번 발이 터지면 목숨을 1개 더 가져간다.'],
  pill: ['알약', '목숨 +1 80%, 무효 15%, -1 5%. 매 차례 1개.'] };
const other = w => w === 'a' ? 'b' : 'a';
const rnd = n => { const u = new Uint32Array(1); crypto.getRandomValues(u); return Math.floor(u[0] / 4294967296 * n); };
function newMatch(max, first, range = RULES.n) {
  const S = { max, range, life: { a: max, b: max }, hand: { a: [], b: [] }, turn: first, stake: 1, used: false, cyl: 0, n: 0, over: null };
  loadCyl(S); givePill(S, 'a'); givePill(S, 'b'); return S;
}
const givePill = (S, w) => { if (!S.hand[w].includes('pill')) S.hand[w].unshift('pill'); };   // one for sure every turn, beside the four drawn tricks; one that was not taken does not pile up (only one trick a turn anyway)
function loadCyl(S) {   // live rounds are always fewer than half; one blank more than live is rare
  const n = S.range[0] + rnd(S.range[1] - S.range[0] + 1), hi = Math.ceil(n / 2) - 1; let l = Math.max(1, hi - rnd(2)); if (n - 2 * l === 1 && l > 1 && rnd(10) < 6) l--;
  const ch = Array(n).fill(0).fill(1, 0, l); for (let i = n - 1; i > 0; i--) { const j = rnd(i + 1); [ch[i], ch[j]] = [ch[j], ch[i]]; }
  Object.assign(S, { ch, i: 0, out: [], know: {}, flipped: false, amp: false, cyl: S.cyl + 1 });
  for (const w of ['a', 'b']) while (S.hand[w].filter(k => k !== 'pill').length < RULES.hand) { const f = Object.keys(TRICKS).filter(k => k !== 'pill' && !S.hand[w].includes(k)); S.hand[w].push(f[rnd(f.length)]); }
}
const isDry = S => !S.flipped && !S.ch.slice(S.i).some(Boolean);
// can the one whose turn it is use trick k? s = a match or a view of one: { hand, used, i, out, flipped, count, life, max }
function whyNot(s, w, k) {
  if (!s.hand[w].includes(k)) return '그 속임수는 없다.';
  if (s.used) return '속임수는 한 차례에 하나만 쓸 수 있다.';
  if (k === 'undo' && s.flipped) return '뒤집은 약실이 있어서 되돌릴 수 없다.';
  if (k === 'undo' && !(s.i > 0 && s.out[s.i - 1] !== 'trash')) return '되돌릴 발이 없다. 방금 쏜 약실이 있어야 한다.';
  if (k === 'trash' && s.count - s.i < 2) return '마지막 한 발은 버릴 수 없다.';
  if (k === 'pill' && s.life[w] >= s.max) return '목숨이 이미 가득 차 있다.';
  return '';
}
function act(S, w, a) {   // a = { self } or { trick }. Returns what happened, as a list of events, or null if it is not allowed
  if (S.over || S.turn !== w || !a) return null; const ev = [], foe = other(w);
  const put = e => { S.n++; e.n = S.n; e.s = snap(S); ev.push(e); };
  if (a.trick) {
    const k = String(a.trick); if (!TRICKS[k] || whyNot({ ...S, count: S.ch.length }, w, k)) return null;
    S.hand[w].splice(S.hand[w].indexOf(k), 1); S.used = true; const e = { t: 'trick', who: w, k };
    if (k === 'peek') { S.know[w] = true; e.val = S.ch[S.i]; e.only = w; }
    if (k === 'undo') { S.i--; S.out.length = S.i; S.know = { a: true, b: true }; e.val = S.ch[S.i]; }
    if (k === 'trash') { e.val = S.ch[S.i]; S.out[S.i] = 'trash'; S.i++; S.know = {}; S.flipped = false; }
    if (k === 'flip') { S.ch[S.i] = 1 - S.ch[S.i]; S.flipped = true; }
    if (k === 'amp') S.amp = true;
    if (k === 'pill') { const q = rnd(20); e.got = q < 16 ? 1 : q < 19 ? 0 : -1; S.life[w] += e.got; if (S.life[w] <= 0) S.over = foe; }   // 80 / 15 / 5 %, from the user
    put(e);
  } else {
    const self = !!a.self, to = self ? w : foe, bang = !!S.ch[S.i], loss = bang ? S.stake + (S.amp ? RULES.amp : 0) : 0, stake = S.stake, was = S.i;
    S.out[S.i] = bang ? 'live' : 'blank'; S.i++; S.flipped = S.amp = false; S.know = {}; S.life[to] = Math.max(0, S.life[to] - loss);
    if (self && !bang) S.stake = Math.min(RULES.top, S.stake + 1); else { S.turn = foe; S.used = false; S.stake = 1; givePill(S, foe); }
    if (S.life[to] <= 0) S.over = other(to);
    put({ t: 'shot', who: w, self, bang, loss, up: S.stake > stake && self && !bang, i: was });
  }
  if (!S.over && isDry(S)) { loadCyl(S); put({ t: 'load' }); }
  return ev;
}
function snap(S) {
  const c = S.ch.slice(S.i); if (S.flipped) c[0] = 1 - c[0];   // the counts as they were before the swap, which is all that everybody knows
  return { max: S.max, life: { ...S.life }, hand: { a: [...S.hand.a], b: [...S.hand.b] }, turn: S.turn, stake: S.stake, used: S.used, cyl: S.cyl, count: S.ch.length, i: S.i, out: [...S.out], flipped: S.flipped, amp: S.amp, live: c.filter(Boolean).length, blank: c.filter(v => !v).length, over: S.over, n: S.n,
    cur: S.ch[S.i], know: { ...S.know } };   // cur and know leave the host only through viewOf
}
function snapFor(s, w) { const v = { ...s, cur: s.know[w] ? s.cur : null }; delete v.know; return v; }
function viewOf(e, w) { const v = { ...e, s: snapFor(e.s, w) }; if (e.only && e.only !== w) delete v.val; delete v.only; return v; }
if (typeof module !== 'undefined') module.exports = { RULES, TRICKS, newMatch, act, snap, snapFor, viewOf, whyNot, isDry, other };
