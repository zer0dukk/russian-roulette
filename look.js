// How a player looks: [hair style, hair colour, eye colour, clothes, gun, grip]. Sprites come in key colours (tools/chars.py) and are painted here.
const LOOKS = [
  ['머리 모양', ['헝클어진 머리', '단정한 머리', '뻗친 머리', '양 갈래', '긴 머리']],
  ['머리색', ['잿빛 보라', '갈색', '검정', '금발', '은발', '남색', '빨강', '분홍', '민트']],
  ['눈 색', ['파랑', '검정', '초록', '보라', '빨강', '노랑']],
  ['옷 색', ['검정', '하양', '올리브', '청록', '남색', '빨강', '연보라', '노랑']],
  ['총 색', ['보라 강철', '은색', '검정', '금색', '빨강', '파랑', '분홍', '초록', '무지개']],
  ['손잡이 색', ['적갈색', '검정', '하양', '금색', '파랑', '분홍', '초록', '무지개']]];
const HAIRS = ['503c40 967e7c 685254', '463022 7e5c42 5a402c', '2c2222 5a4846 3c2e2e', 'a8883e e2ca7a c4a652', '969ca6 d0d4dc b0b6c0', '222a6c 485ab4 2e3a8c', '7c1e2c c84a50 982c38', 'c0708e f0b4c8 d48aa6', '3e8c7e 98d8c4 58a894'];
const EYES = ['2c3462', '322c28', '1e6e46', '604296', 'aa2832', 'b07a14'];
const CLOTHES = ['24232c 3e3e4c 18171e 5a5a6c 100f15', 'c8c8d4 f0f0f6 a6a6b4 ffffff 82828f', '686034 827a4a 58502a b0aa78 463c28', '2c5c58 467c76 204846 96beb8 163634', '2a3868 40549a 1e2850 7c90d0 161e3c', '8c2434 b84452 6c1828 e08890 501020', 'ac98cc c4b2de 8c78b0 e2d6f0 6c5a90', 'b48c2c d8b450 94701e f4dc90 705414'];   // cloth, light, dark, shine, deep
// a metal in six steps from dark to shine, like GRAMP in table.js
const ramp = (h, s, k = 1) => [5, 15, 29, 47, 69, 93].map((l, i) => { const L = Math.min(96, l * k) / 100, a = s * Math.min(L, 1 - L) * (i === 5 ? .6 : 1), f = n => { const q = (n + h / 30) % 12; return Math.round(255 * (L - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); });
const RAINBOW = Object.assign(ramp(0, .8), { bow: [0, 32, 52, 120, 190, 225, 280, 325].map(h => ramp(h, .85).map(gunU32)) });   // eight bands that wander along the gun
const GUNS = [GRAMP.steel, ramp(225, .1, 1.12), ramp(260, .15, .55), ramp(42, .75, 1.05), ramp(354, .7), ramp(215, .7), ramp(330, .65, 1.15), ramp(145, .55), RAINBOW];
const GRIPS = [GRAMP.wood, ramp(260, .15, .5), ramp(30, .15, 1.3), ramp(42, .75), ramp(215, .65), ramp(330, .6, 1.12), ramp(145, .5), RAINBOW];
const u32 = r => r.bow ? r : r.map(gunU32), paintOf = l => ({ steel: PAINT[0][l[4]], wood: PAINT[1][l[5]] }), PAINT = [GUNS.map(u32), GRIPS.map(u32)];
const cleanLook = l => LOOKS.map(([, o], i) => { const v = Array.isArray(l) ? l[i] : 0; return Number.isInteger(v) && v >= 0 && v < o.length ? v : 0; });
const anyLook = () => LOOKS.map(([, o]) => Math.floor(Math.random() * o.length));
function manOf(look, frame, flip) {   // the name in IMG of this player in this pose; flip = looks to the right (left side of the table)
  const n = `man_${look.join('_')}_${frame}${flip ? 'r' : ''}`; if (IMG[n]) return n;
  const s = IMG[`cs_${look[0]}_${frame}`], c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); if (flip) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(s, 0, 0);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)), map = {};
  HAIRS[look[1]].split(' ').forEach((h, i) => { map[1 + i] = rgb(h); }); map[4] = rgb(EYES[look[2]]); CLOTHES[look[3]].split(' ').forEach((h, i) => { map[10 + i] = rgb(h); });
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i + 1] === 0 && d[i + 2] === 255 && map[d[i]]) [d[i], d[i + 1], d[i + 2]] = map[d[i]];
  x.putImageData(im, 0, 0); IMG[n] = c; return n;
}
let myLook; try { myLook = cleanLook(JSON.parse(localStorage.getItem('rr_look')) || anyLook()); } catch (_) { myLook = anyLook(); }
const keepLook = () => { try { localStorage.setItem('rr_look', JSON.stringify(myLook)); } catch (_) { } }; keepLook();
