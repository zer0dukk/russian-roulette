// How a player looks: [hair style, hair colour, eye colour, clothes, gun, grip, headwear, two halves of the pill]. New rows go at the END (looks are stored and sent as numbers); ROWS is the order on the page. Sprites come in key colours (tools/chars.py) and are painted here.
const LOOKS = [
  ['머리 모양', ['헝클어진 머리', '단정한 머리', '뻗친 머리', '양 갈래', '긴 머리', '단발', '옆 꽁지머리', '아주 긴 머리']],
  ['머리색', ['잿빛 보라', '갈색', '검정', '금발', '은발', '남색', '빨강', '분홍', '민트', '하늘 반 분홍 반', '연분홍', '파랑과 노랑', '회갈색', '하양', '선명한 파랑']],
  ['눈 색', ['파랑', '검정', '초록', '보라', '빨강', '노랑', '하늘과 분홍', '보라와 빨강', '짙은 파랑', '회색', '밤하늘']],
  ['옷 색', ['검정', '하양', '올리브', '청록', '남색', '빨강', '연보라', '노랑']],
  ['총 색', ['보라 강철', '은색', '검정', '금색', '빨강', '파랑', '분홍', '초록', '무지개']],
  ['손잡이 색', ['적갈색', '검정', '하양', '금색', '파랑', '분홍', '초록', '무지개']],
  ['머리장식', ['없음', '체리와 콘', '새싹', '나뭇잎 리본', '새싹과 나뭇잎', '바보털', '밤하늘 새싹', '빨간 베레모']],
  ['알약 앞쪽', ['빨강', '하양', '검정', '금색', '파랑', '분홍', '초록', '보라', '하늘', '무지개']],
  ['알약 뒤쪽', ['하양', '빨강', '검정', '금색', '파랑', '분홍', '초록', '보라', '하늘', '무지개']]];
const ROWS = [0, 1, 6, 2, 3, 4, 5, 7, 8];
// the six characters the user drew, one press each (gun, grip and pill stay as they are): hair style, hair colour, eyes, clothes, headwear
const SETS = [['아이스크림', 7, 9, 6, 1, 1], ['연분홍 긴 머리', 7, 10, 7, 1, 5], ['새싹', 6, 11, 8, 1, 4], ['회갈색 단발', 5, 12, 9, 1, 0], ['밤하늘', 1, 13, 10, 1, 6], ['베레모', 1, 14, 4, 1, 7]];
const wearSet = (l, s) => [s[1], s[2], s[3], s[4], l[4], l[5], s[5], l[7], l[8]], setOf = l => SETS.findIndex(s => wearSet(l, s).join() === l.join());
const HAIRS = ['503c40 967e7c 685254', '463022 7e5c42 5a402c', '2c2222 5a4846 3c2e2e', 'a8883e e2ca7a c4a652', '969ca6 d0d4dc b0b6c0', '222a6c 485ab4 2e3a8c', '7c1e2c c84a50 982c38', 'c0708e f0b4c8 d48aa6', '3e8c7e 98d8c4 58a894',
  'a6d8f6 dcf2ff 82bce2|eea4d0 fbd0e8 d280b4|half', 'f6d2df fff0f5 e0b0c2', '58a0ea 90c8fc 3f82cc|fce0a4 fff2cc e4be78|inner', '82786f aaa096 685e56', 'eeedf8 ffffff c8c8dc', '4060d6 7090f6 2e46ae'];
// where the second hair colour goes, on the head as in frame 0. half = one colour on each side of the head: looking right shows the right side (blue), looking left the left one (pink), never both (user)
const TONE = { half: (x, y, flip) => !flip, inner: (x, y) => y >= 24 && y < 36 && x < 38 || y === 7 && x > 23 && x < 26 || y === 8 && x > 24 && x < 28 || y === 9 && x > 25 && x < 28 || y === 10 && x === 27 || x > 40 && x < 43 && y > 16 };
const EYES = ['2c3462', '322c28', '1e6e46', '604296', 'aa2832', 'b07a14', '3c8cc0 7cc4e8 b0589c e494cc', '5c1a74 e8302c', '2c2cb0 6088f4', '4a4a50 7c7c84', '2430b0 d47ce8'];   // one colour, upper and lower half, or both halves of each eye
const CLOTHES = ['24232c 3e3e4c 18171e 5a5a6c 100f15', 'c8c8d4 f0f0f6 a6a6b4 ffffff 82828f', '686034 827a4a 58502a b0aa78 463c28', '2c5c58 467c76 204846 96beb8 163634', '2a3868 40549a 1e2850 7c90d0 161e3c', '8c2434 b84452 6c1828 e08890 501020', 'ac98cc c4b2de 8c78b0 e2d6f0 6c5a90', 'b48c2c d8b450 94701e f4dc90 705414'];   // cloth, light, dark, shine, deep
// a metal in six steps from dark to shine, like GRAMP in table.js
const ramp = (h, s, k = 1) => [5, 15, 29, 47, 69, 93].map((l, i) => { const L = Math.min(96, l * k) / 100, a = s * Math.min(L, 1 - L) * (i === 5 ? .6 : 1), f = n => { const q = (n + h / 30) % 12; return Math.round(255 * (L - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); });
const RAINBOW = Object.assign(ramp(0, .8), { bow: [0, 32, 52, 120, 190, 225, 280, 325].map(h => ramp(h, .85).map(gunU32)) });   // eight bands that wander along the gun
// moving patterns that stick to the part they are on: fx(x, y, z on the part, light 0..5, dither 0..1) -> colour of the dot
const FXT = () => performance.now() / 1000, lit = (r, v, d) => r[Math.max(0, Math.min(5, Math.floor(v + d * .75 - .1)))], hues = (l, s, k) => l.map(h => ramp(h, s, k).map(gunU32)), W32 = gunU32('#ffffff'), at8 = (a, v) => a[Math.floor((v % a.length + a.length) % a.length)];
const cell = (x, y, z, s) => hash3(Math.floor(x / s) + 40, Math.floor(y / s) * 31 + Math.floor(z / s) * 57 + 900);
const FXP = (() => {
  const night = hues([240, 252, 278], .75, .62), star = gunU32('#a9b8ff'), aurora = hues([140, 158, 176, 200, 260, 290, 260, 200, 176, 158], .8, 1), holo = hues([330, 20, 55, 130, 185, 220, 275, 300], .85, 1.35), rock = ramp(10, .25, .4).map(gunU32), hot = ['#ffe88a', '#ffb02e', '#f4511e', '#a01810'].map(gunU32);
  const coal = ramp(265, .3, .38).map(gunU32), neon = ['#29f3ff', '#ff3df0'].map(gunU32), dimNeon = ['#0d7f99', '#8c1a90'].map(gunU32), ice = hues([190, 200, 212], .7, 1.38), cotton = hues([332, 318, 290, 235, 205, 235, 290, 318], .8, 1.35), cham = hues([...Array(24)].map((_, i) => i * 15), .8, 1.05), neg = [...GRAMP.steel].reverse().map(gunU32), err = hues([185, 310, 60], .95, 1.2), steel = GRAMP.dark.map(gunU32);
  return {
    밤하늘: (x, y, z, v, d) => { const T = FXT(), h = cell(x, y, z, 1.7); if (h > .94) return Math.sin(T * 3 + h * 900) > -.2 ? W32 : star; return lit(night[Math.max(0, Math.min(2, Math.floor(1.2 + Math.sin(x * .09 + y * .16 + T * .25) * 1.3 + d * .8)))], v, d); },
    오로라: (x, y, z, v, d) => { const T = FXT(); return lit(at8(aurora, x * .07 + Math.sin(y * .22 + x * .05 + T) * 1.6 + T * 1.1 + d), v + .3, d); },
    홀로그램: (x, y, z, v, d) => lit(at8(holo, x * .11 + y * .13 + v * .9 + FXT() * 1.4 + d * .7), v + .9, d),
    용암: (x, y, z, v, d) => { const T = FXT(), n = Math.abs(Math.sin(x * .3 + Math.sin(y * .45 + z * .3 + T * .7) * 1.4) + Math.sin(y * .4 - x * .17 + z * .25 + T * .45)); return n < .16 ? hot[0] : n < .3 ? hot[1] : n < .44 ? hot[2] : n < .54 + d * .15 ? hot[3] : lit(rock, v, d); },
    네온: (x, y, z, v, d) => { const T = FXT(), u = x + Math.abs(y) * .5 - T * 13, k = (u % 14 + 14) % 14, c = Math.floor(u / 14) & 1; return k < 2 ? neon[c] : k < 4 + d * 3 ? dimNeon[c] : lit(coal, v, d); },
    얼음: (x, y, z, v, d) => { const T = FXT(), h = cell(x, y, z, 2); if (h > .965 && Math.sin(T * 2 + h * 700) > .2) return W32; return lit(ice[Math.floor(cell(x + y * .8, y - x * .3, z, 7) * 3)], v + .7, d); },
    솜사탕: (x, y, z, v, d) => lit(at8(cotton, x * .08 + y * .05 + FXT() * .5 + d * .8), v + .8, d),
    카멜레온: (x, y, z, v, d) => lit(at8(cham, v * 4.2 + x * .06 + FXT() * 2.2 + d), v, d),
    네거티브: (x, y, z, v, d) => lit(neg, v, d),
    글리치: (x, y, z, v, d) => { const k = Math.floor(FXT() * 9), h = hash3(Math.floor(y / 3) + k * 7, Math.floor(x / 11) + k * 3 + 50); return lit(h > .74 ? err[Math.floor(h * 97) % 3] : steel, v + (h > .74 ? .6 : .3), d); } };
})();
const FANCY = Object.keys(FXP), MOVING = FANCY.map(k => ({ fx: FXP[k] })); LOOKS.forEach(([n, o]) => { if (/^(총|손잡이|알약)/.test(n)) o.push(...FANCY); });   // the same ten for the gun, the grip and the pill
const GUNS = [GRAMP.steel, ramp(225, .1, 1.12), ramp(260, .15, .55), ramp(42, .75, 1.05), ramp(354, .7), ramp(215, .7), ramp(330, .65, 1.15), ramp(145, .55), RAINBOW, ...MOVING];
const GRIPS = [GRAMP.wood, ramp(260, .15, .5), ramp(30, .15, 1.3), ramp(42, .75), ramp(215, .65), ramp(330, .6, 1.12), ramp(145, .5), RAINBOW, ...MOVING];
const u32 = r => r.bow || r.fx ? r : r.map(gunU32), paintOf = l => ({ steel: PAINT[0][l[4]], wood: PAINT[1][l[5]] }), PAINT = [GUNS.map(u32), GRIPS.map(u32)];
const PILLS = [GRAMP.red, GRAMP.white, ramp(260, .15, .55), ramp(42, .75, 1.05), ramp(215, .7), ramp(330, .65, 1.2), ramp(145, .55), ramp(275, .55), ramp(195, .7, 1.25), RAINBOW, ...MOVING].map(u32), pillOf = l => ({ red: PILLS[l[7]], white: PILLS[l[8] < 2 ? 1 - l[8] : l[8]] });
// ---- drawn on top of the head: the place is where the top left corner falls on frame 0; h l m = hair, digits = PAL
const PAL = { '#': '120e16', r: 'd8344c', R: 'f8909c', c: 'a87c62', C: 'c89c7c', k: '644236', b: '8cc8f0', B: 'd8f2ff', g: '8cc070', G: 'bce094', d: '5a8c48', t: '5c8ea8', n: '2420a0', N: '4a48e0', w: 'fff4ec', p: 'e0b4f0', s: '7c86b8', q: '8c1428', Q: 'b42c40', v: '5e0c1c' };
const CHERRY = [22, -4, '....dd|..dd..|.####.|#rRrr#|#Rrrr#|#rrrr#|.####.'], CONE = [28, -6, '..........##|........##C#|.......#Ck#.|.....##kCc#.|....#CckcC#.|...#kCckck#.|..#CckcCck#.|.#kCckckcc#.|.#Cckcckck#.|..#kcckcc#..|...######...'],
  SPROUT = [23, -9, '.....####|....#Gg#|...#Gdg#|...#gdg#|...#dg#.|....##..|...d....|..d.....|..d.....|..d.....|..dd....|...d....'],
LEAF = [34, 9, '.....###|...##Gg#|..#Ggdg#|.#ggdg#.|.#gdg#..|#dd##...|#dd#....|.#gG#...|.#gdG#..|..#gdg#.|...####.'], CURL = [22, -5, '......####|....##llh#|...#lh###.|..#lh#....|..#hh#....|..#hm#....|..#hhm#...|...#hhh...'],
  NIGHT = [22, -10, '..ttt.......|.tnnnt......|.tnxnt......|.tNnnt..ttt.|.tyNnt.tnnyt|.tNNxttnxnnt|..tNNtNNnnt.|..tpNpNNtt..|...twwptt...|...tww......|...s........|..s.........|..s.........|..s.........'],   // a sprout with the night sky in its leaves; x and y are stars that take turns
  BERET = [23, -2, '....#######.....|..##QQQQQQq##...|.#QQQqqqqqqqq##.|#QQqqqqqqqqqqqv#|#qqqqqqqqqqqqqv#|.#qqqqqqqqqqqvv#|..##vqqqqqqvvvv#|....###vvvvvvv#.|.......#######..'];
const WEAR = [[], [CHERRY, CONE], [SPROUT], [LEAF], [SPROUT, LEAF], [CURL], [NIGHT], [BERET]];
const LONG = [29, 20, [...Array(25)].map((_, y) => { const w = 10 + (y >> 2), end = y > 20 ? y - 20 : 0; return [...Array(w)].map((_, x) => x === w - 1 ? '#' : x === 0 ? (y > 4 ? '#' : 'h') : end && (x + 1) % 5 < end ? (y > 21 && (x + 1) % 5 < end - 1 ? '.' : '#') : x === w - 2 ? 'l' : (x === 4 || x === 8) && y > 3 ? 'm' : 'h').join(''); }).join('|')];
// hair styles made of an older one: [style, what is added]
const STYLE = { 5: [1, [28, 17, 'hhhhhhhhhhl#|hhhhhhhhhhl#|hhhhhhhhhhl#|.hhhhhhhhhl#|.hhhhhhhhhl#|.hhhmhhhhhl#|.hhhmhhhhll#|.#hhmhhmhhl#|.#hhm#hmhhm#|..#hm#hm#hm#|..#h#.#h#.##|...#...#....']], 6: [1, [36, 12, '..#####....|.#lllhh##..|#hhhhhhhh#.|#mhhhhhhhl#|#mhhhhhhhl#|.#mhhhhhhl#|..#mhhhhhl#|..#mhhhhhl#|...#hhmhhh#|...#hhmhhh#|...#hm#hhh#|....#h##hm#|....#h#.#h#|.....#..#h#|.........#.']], 7: [4, LONG] };
const HEAD = { 0: [0, 0], 1: [0, 1], aim0: [0, 0], aim1: [0, 1], self0: [0, 0], hit0: [4, 0], hit1: [3, 1] }, TOP = 11, SIDE = 6;   // how far the head has moved in each frame; room above it and beside it
const cleanLook = l => LOOKS.map(([, o], i) => { const v = Array.isArray(l) ? l[i] : 0; return Number.isInteger(v) && v >= 0 && v < o.length ? v : 0; });
const anyLook = () => LOOKS.map(([, o]) => Math.floor(Math.random() * o.length));
function manOf(look, frame, flip) {   // the name in IMG of this player in this pose; flip = looks to the right (left side of the table)
  const n = `man_${look.join('_')}_${frame}${flip ? 'r' : ''}`; if (IMG[n]) return n;
  const [base, more] = STYLE[look[0]] || [look[0]], s = IMG[`cs_${base}_${frame}`], [ox, oy] = HEAD[frame], wear = WEAR[look[6]], c = document.createElement('canvas'); c.width = s.width + SIDE * 2; c.height = s.height + TOP;
  const x = c.getContext('2d'), rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), key = { h: [1, 0, 255], l: [2, 0, 255], m: [3, 0, 255] }; x.drawImage(s, SIDE, TOP);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, put = (hx, hy, v) => { const X = hx + ox + SIDE, Y = hy + oy + TOP; if (X >= 0 && Y >= 0 && X < c.width && Y < c.height) { const i = (Y * c.width + X) * 4; d[i + 3] = v ? 255 : 0; if (v) [d[i], d[i + 1], d[i + 2]] = v; } };
  const stamp = ([px, py, rows]) => rows.split('|').forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') put(px + i, py + j, key[k] || rgb(PAL[k === 'x' || k === 'y' ? (k === 'x') === (oy === 0) ? 'w' : 'N' : k])); }));
  if (wear.some(w => w !== LEAF)) { for (let j = -3; j < 5; j++) for (let i = j < 4 ? 20 : 29; i < 34; i++) put(i, j, null); for (let i = 22; i < 29; i++) put(i, 3, rgb(PAL['#'])); put(28, 4, rgb(PAL['#'])); }   // the tuft makes room
  if (more) stamp(more); wear.forEach(stamp);
  const [one, two, zone] = HAIRS[look[1]].split('|').map((p, i) => i < 2 ? p.split(' ').map(rgb) : TONE[p]), cloth = CLOTHES[look[3]].split(' ').map(rgb), e = EYES[look[2]].split(' ').map(rgb), eye = e.length === 4 ? flip ? [e[2], e[3], e[0], e[1]] : e : [e[0], e[1] || e[0], e[0], e[1] || e[0]];
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3] || d[i + 1] !== 0 || d[i + 2] !== 255) continue; const hx = i / 4 % c.width - ox - SIDE, hy = Math.floor(i / 4 / c.width) - TOP - oy, k = d[i];
    const v = k < 4 ? (zone && zone(hx, hy, flip) ? two : one)[k - 1] : k === 4 ? eye[(hx > 23 ? 2 : 0) + (hy > 20 ? 1 : 0)] : cloth[k - 10]; if (v) [d[i], d[i + 1], d[i + 2]] = v;
  }
  if (flip) { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; x.putImageData(im, 0, 0); const y = o.getContext('2d'); y.translate(c.width, 0); y.scale(-1, 1); y.drawImage(c, 0, 0); IMG[n] = o; return n; }
  x.putImageData(im, 0, 0); IMG[n] = c; return n;
}
const oldLook = l => { if (l && l[6] > 1) l[6] = [0, 1][l[6] - 2] ?? l[6] - 2; return l; };   // saved before the moon headwear (2, 3) was taken out
let myLook; try { myLook = cleanLook(JSON.parse(localStorage.getItem('rr_look2')) || oldLook(JSON.parse(localStorage.getItem('rr_look'))) || anyLook()); } catch (_) { myLook = anyLook(); }
const keepLook = () => { try { localStorage.setItem('rr_look2', JSON.stringify(myLook)); } catch (_) { } }; keepLook();
