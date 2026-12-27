// The table, the cylinder and the 3D revolver, taken over from ILLUSION (web-game/game.js) by tools/extract.py.
const duelBangs = (D, v) => !!v !== D.inv;   // upside-down room: live rounds click and blanks go off
const DUEL_C = [160, 64], DUEL_AT = { hero: [70, 96], boss: [252, 97] };   // middle of the cylinder; heads
const duelPip = (D, w, k) => { const n = w === 'boss' ? D.max : DUEL[w], per = 10, r = Math.floor(k / per), rows = Math.ceil(n / per), m = Math.min(per, n - r * per); return [(w === 'hero' ? 70 : 252) - m * 4 + 1 + (k % per) * 8, (w === 'hero' ? 68 : 58) - (rows - 1 - r) * 9, m, k % per]; };
function duelShatter(D, w, n) { D.bits = D.bits || []; for (let k = 0; k < n; k++) { const [x, y] = duelPip(D, w, D.life[w] + k); for (let i = 0; i < 9; i++) D.bits.push({ x: x + 3, y: y + 3, u: (Math.random() - .5) * 90, v: -30 - Math.random() * 60, t: 0, s: 1 + (i % 3), c: w === 'hero' ? ['#6a9cf5', '#cfe0ff'][i & 1] : ['#d9b8ff', '#8f55ff'][i & 1] }); } }   // lost lives break and fall
// ---- the revolver: a small software 3D renderer that draws straight into game pixels (z-buffer, 6-step colour ramps, 4x4 dither, black outline).
// It comes up at a slant whenever a trick is used, and the trick is done to it (user, 2026-12-25, after Buckshot Roulette).
// Gun space: x = towards the muzzle, y = up, z = sideways; the cylinder turns about the x axis through 0,0
const GUN = { w: 320, h: 172, len: { peek: 2.7, undo: 2.1, trash: 2.4, flip: 2.5, amp: 2.9, pill: 2.7 } };
const GRAMP = { steel: ['#0d0a16', '#241d38', '#3f365c', '#665a8e', '#9d90c8', '#e6dcff'], dark: ['#07050c', '#120d1e', '#1f1832', '#322850', '#4c3f74', '#8576b4'], wood: ['#1c0a14', '#3c1626', '#632539', '#8c3c4c', '#b4606a', '#eaa0a0'], gold: ['#3a2210', '#6e4218', '#a87028', '#dca848', '#ffe08a', '#fffbe0'], hole: ['#020104', '#020104', '#020104', '#07050c', '#0c0916', '#120d1e'], red: ['#3a0614', '#7a0c22', '#b81a30', '#ff2a3a', '#ff7a80', '#ffe0e0'], amber: ['#2e0e04', '#6a280a', '#a84a14', '#e07a28', '#ffb45c', '#fff0c8'], white: ['#3c3648', '#6e6680', '#a8a0b8', '#d8d0e4', '#f4f0ff', '#ffffff'], grey: ['#1e1b26', '#3c3648', '#5e566e', '#8c849c', '#bcb4cc', '#f4f0ff'], hot: ['#7a0c22', '#c02030', '#ff4a48', '#ff9a58', '#ffe08a', '#ffffff'] };
let gunPaint = {};   // the ramps of the player whose gun is shown (look.js)
let gunR = null, gunRim = 1; const gunCyls = {};
const gunU32 = c => { const v = parseInt(c.slice(1), 16); return (0xff000000 | (v & 255) << 16 | (v & 0xff00) | v >> 16) >>> 0; };
function gunMesh(fn) {   // a mesh = list of [ramp, 9 numbers]; lathe = turned about an axis along x, slab = a flat outline given a thickness with bevelled edges
  const T = [], tri = (m, a, b, c) => T.push([m, ...a, ...b, ...c]), quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };
  const lathe = (m, pts, y = 0, z = 0, n = 20, rf = null) => { for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const P = (p, q) => { const a = q / n * Math.PI * 2, r = p[1] * (rf ? rf(a, p) : 1); return [p[0], y + Math.cos(a) * r, z + Math.sin(a) * r]; }; quad(pts[i][2] || m, P(pts[i], k), P(pts[i], k + 1), P(pts[i + 1], k + 1), P(pts[i + 1], k)); } };
  const box = (m, x0, x1, y0, y1, z0, z1) => { const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; for (const f of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]]) quad(m, ...f.map(i => v[i])); };
  const slab = (m, P, t, bev = 1.5) => {
    let A = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; A += p[0] * q[1] - q[0] * p[1]; }); if (A < 0) P = [...P].reverse(); const n = P.length;
    const In = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), nx = -u[1] / lu - v[1] / lv, ny = u[0] / lu + v[0] / lv, l = Math.hypot(nx, ny) || 1; return [p[0] + nx / l * bev, p[1] + ny / l * bev]; });
    for (const s of [1, -1]) { P.forEach((p, i) => { const j = (i + 1) % n; quad(m, [...p, s * (t - bev)], [...P[j], s * (t - bev)], [...In[j], s * t], [...In[i], s * t]); });
      const L = In.map((_, i) => i), cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let g = 0;   // ears off, one at a time
      while (L.length > 2 && g++ < 200) for (let i = 0; i < L.length; i++) { const a = In[L[(i + L.length - 1) % L.length]], b = In[L[i]], c = In[L[(i + 1) % L.length]]; if (L.length > 3 && (cr(a, b, c) <= 0 || L.some(k => { const p = In[k]; return p !== a && p !== b && p !== c && cr(a, b, p) >= 0 && cr(b, c, p) >= 0 && cr(c, a, p) >= 0; }))) continue; tri(m, [...a, s * t], [...b, s * t], [...c, s * t]); L.splice(i, 1); break; } }
    P.forEach((p, i) => { const q = P[(i + 1) % n]; quad(m, [...p, t - bev], [...q, t - bev], [...q, bev - t], [...p, bev - t]); });
  };
  const disc = (m, x, y, z, r, n = 10) => { for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832; tri(m, [x, y, z], [x, y + Math.cos(a) * r, z + Math.sin(a) * r], [x, y + Math.cos(b) * r, z + Math.sin(b) * r]); } };
  fn({ tri, quad, lathe, box, slab, disc }); return T;
}
const gunHole = n => [n > 10 ? 7.2 : n > 9 ? 6.9 : n > 8 ? 6.4 : n > 7 ? 5.9 : 5.5, n > 10 ? 1.5 : n > 9 ? 1.6 : n > 7 ? 1.75 : 2.2];   // where the chambers sit on the cylinder and how wide they are
function gunCyl(n) {   // cylinder with n chambers and flutes; the shells are the materials c0, c1 ... (c0 = under the hammer)
  return gunCyls[n] = gunCyls[n] || gunMesh(({ lathe, disc }) => {
    const seg = n * 6; lathe('steel', [[-11, 0], [-11, 8.6], [-10.2, 9.6], [-6.5, 9.8], [-6, 9.3], [-5.4, 9.8], [-3, 9.8], [2, 9.9], [9, 9.9], [11, 9.4], [12, 8.4], [12, 0]], 0, 0, seg, (a, p) => p[0] > -3 && p[0] < 11.5 && p[1] > 0 ? 1 - .2 * Math.max(0, Math.cos((a - Math.PI / n) * n)) ** 2 : 1);
    const [R, r] = gunHole(n); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, y = Math.cos(a) * R, z = Math.sin(a) * R; disc('hole', -11.15, y, z, r + .35); disc('c' + k, -11.4, y, z, r); disc('p' + k, -11.6, y, z, r * .4, 6); disc('hole', 12.15, y, z, r); disc('t' + k, 12.1, y, z, r * .8, 8); }
    lathe('dark', [[-12.4, 0], [-12.4, 1.6], [-11, 1.6]], 0, 0, 8); lathe('steel', [[12, 1.3], [19, 1.3], [19, 0]], 0, 0, 8);
  });
}
function gunModel() {
  const barrel = gunMesh(({ lathe, box, slab }) => {
    lathe('steel', [[21, 5.6], [24, 5.6], [24.5, 4.9], [70, 4.6], [71, 5.3], [75, 5.3], [76, 4.7], [76, 2.9], [75.4, 2.7, 'hole'], [66, 2.5, 'hole'], [66, 0]], 6.4, 0, 22);   // barrel and bore
    box('steel', 21, 73, 10.8, 13.2, -1.7, 1.7); for (let x = 25; x < 68; x += 5) box('hole', x, x + 2.4, 11.4, 12.4, -1.78, 1.78);   // vented rib
    slab('steel', [[21, 3.4], [66, 3], [70, .6], [66, -2.4], [21, -5]], 2.9, 1); lathe('dark', [[60, 0], [60, 1.4], [69.5, 1.4], [70.5, 0]], -.6, 0, 8);
    slab('dark', [[64, 13], [72, 13], [72, 17.6], [70, 17.6]], 1, .3); box('red', 71.6, 72.3, 14.6, 17.2, -.8, .8);
  });
  const body = gunMesh(({ lathe, box, slab, disc }) => {
    slab('steel', [[-22, 11], [-19, 15], [21, 15], [21, 10.6], [-13, 10.6], [-13, -11], [21, -11], [21, -15], [-14, -15.5], [-20, -14], [-24, 2], [-27, 7]], 5.2, 1.3);   // frame, open where the cylinder sits
    slab('steel', [[14.5, 10.8], [22, 10.8], [22, -11.2], [14.5, -11.2]], 5.2, .8); disc('dark', -15.5, 0, 0, 7, 12);
    slab('dark', [[-20, 14.8], [-13, 14.8], [-13, 17], [-18, 17.4]], 2.6, .5); box('red', -20.2, -19.6, 15, 16.6, -.7, .7);   // sights
    slab('wood', [[-20, 7], [-27, 3], [-30.5, -6], [-37, -20], [-45, -33], [-44.5, -37.5], [-39, -39.5], [-28.5, -36], [-25.5, -26], [-20, -17], [-15, -13.5]], 6, 2.4);
    slab('steel', [[-21, 10], [-28.5, 5.5], [-32.5, -5], [-39, -19.5], [-47, -32.5], [-46.4, -38.4], [-39, -41.4], [-27, -37.6], [-27.4, -35.6], [-39, -39.2], [-44.6, -37], [-45, -32.8], [-37, -20], [-30.6, -6], [-27, 3], [-20, 7]], 3.4, .7);   // back strap
    for (let k = 0; k < 14; k++) { const A = q => { const t = Math.PI * q / 14; return [-1.5 - Math.cos(t) * 12.5, -14 - Math.sin(t) ** .8 * 13]; }, a = A(k), b = A(k + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * .9, ny = (b[0] - a[0]) / l * .9; slab('steel', [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]], 1.9, .4); }
    slab('gold', [[-4.5, -14], [-1, -14], [-.6, -18], [1.8, -22.4], [.6, -23.4], [-3, -19.5]], 1.2, .3);
  });
  const stud = gunMesh(({ tri }) => { for (const s of [1, -1]) for (let k = 0; k < 10; k++) { const a = k / 10 * 6.2832, b = (k + 1) / 10 * 6.2832; for (const [m, r, z] of [['dark', 2.6, 6.1], ['gold', 2, 6.3]]) tri(m, [-31, -17, s * z], [-31 + Math.cos(a) * r, -17 + Math.sin(a) * r, s * z], [-31 + Math.cos(b) * r, -17 + Math.sin(b) * r, s * z]); } });
  return {
    frame: body.concat(stud), barrel, body: body.concat(stud, barrel),
    ham: gunMesh(({ slab }) => slab('dark', [[-2, -4], [2.6, -4], [2.6, 8], [1, 11], [-5, 13.4], [-7.6, 12.2], [-3.4, 8.6]], 1.7, .5)),   // turns about its foot
    crane: gunMesh(({ box }) => box('dark', 12.6, 15, -1.6, 1.6, 0, 1)),   // stretched to reach the cylinder
    bottle: gunMesh(({ lathe }) => { lathe('amber', [[0, 0], [0, 13], [1.5, 14.5], [34, 14.5], [37, 12], [39, 9.6], [44, 9.6], [44, 8.4, 'hole'], [30, 8, 'hole'], [30, 0]], 0, 0, 28); lathe('white', [[7, 14.8], [28, 14.8]], 0, 0, 28); lathe('red', [[14, 15], [17, 15]], 0, 0, 28); }),
    cap: gunMesh(({ lathe }) => lathe('white', [[0, 0], [0, 11.6], [8, 11.6], [9.6, 10], [9.6, 0]], 0, 0, 28, (a, p) => p[1] > 11 ? 1 - .05 * (Math.cos(a * 14) > 0) : 1)),
    half: gunMesh(({ lathe }) => lathe('s', [[0, 0, 'hole'], [0, 6], [9, 6], [12.4, 4.9], [14.4, 2.8], [15, 0]], 0, 0, 20)),
    shell: gunMesh(({ lathe }) => lathe('s', [[-7, 0, 'gold'], [-7, 4.6, 'gold'], [-5.6, 4.6, 'gold'], [-5.4, 3.9, 'gold'], [-2, 3.9], [6, 3.9], [7, 3.1], [7, 0]], 0, 0, 14)),
    loupe: gunMesh(({ lathe, box }) => { lathe('gold', [[-1.6, 14.6], [0, 13], [1.6, 14.6], [0, 16.4], [-1.6, 14.6]], 0, 0, 28); lathe('dark', [[-1, 15.8], [1, 15.8]], 0, 0, 28); box('gold', -1.6, 1.6, -21, -15, -1.6, 1.6); box('wood', -2.3, 2.3, -39, -21, -2.3, 2.3); })
  };
}
// matrices are 12 numbers, rows of 4
const gm = { mul: (a, b) => { const o = new Array(12); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); return o; }, at: (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z], sc: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0], rx: a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; }, ry: a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0]; }, rz: a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; }, of: (...m) => m.reduce(gm.mul) };
const GCAM = { px: 1.72, f: 300, cx: 160, cy: 86 };
const gunProj = (m, x, y, z) => { const X = m[0] * x + m[1] * y + m[2] * z + m[3], Y = m[4] * x + m[5] * y + m[6] * z + m[7], Z = m[8] * x + m[9] * y + m[10] * z + m[11], k = GCAM.f / Math.max(40, GCAM.f - Z) * GCAM.px; return [GCAM.cx + X * k, GCAM.cy - Y * k, Z]; };
function gunRaster(list) {   // list = [[mesh, matrix, { material: ramp name or null }, heat, neg]] -> canvas; neg = the x up to which the colours are turned over
  const { w, h } = GUN, B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  if (!gunR) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); gunR = { c, x, im, px: new Uint32Array(im.data.buffer), z: new Float32Array(w * h), id: new Uint8Array(w * h), ramp: Object.fromEntries(Object.entries(GRAMP).map(([k, v]) => [k, v.map(gunU32)])), front: gunU32('#ffffff'), rim: gunU32('#d0489a') }; }
  const { px, z, id, rim, front } = gunR, ramp = { ...gunR.ramp, ...gunPaint }, shift = 1e4 - Math.floor(performance.now() / 60); px.fill(0); z.fill(-1e9); id.fill(0);
  list.forEach(([mesh, m, mats, heat = 0, neg = null], part) => { for (const t of mesh) {
    let mat = t[0]; if (mats && mat in mats) mat = mats[mat]; const R = ramp[mat]; if (!R) continue;
    const V = [1, 4, 7].map(i => { const x = t[i], y = t[i + 1], q = t[i + 2]; return [m[0] * x + m[1] * y + m[2] * q + m[3], m[4] * x + m[5] * y + m[6] * q + m[7], m[8] * x + m[9] * y + m[10] * q + m[11]]; }), [a, b, c] = V;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const l = Math.hypot(nx, ny, nz); if (l < 1e-6) continue; const s = nz < 0 ? -1 / l : 1 / l; nx *= s; ny *= s; nz *= s;
    const df = Math.max(0, nx * -.42 + ny * .74 + nz * .52), sp = Math.max(0, nx * -.23 + ny * .4 + nz * .88) ** 26, v = .55 + df * 3.1 + sp * 2.6, edge = mat !== 'hole' ? gunRim * (1 - nz) * Math.max(0, nx) * 1.5 + Math.max(0, -ny) * .35 - .25 : 0;
    const [A, B2, C] = V.map(p => { const k = GCAM.f / Math.max(40, GCAM.f - p[2]) * GCAM.px; return [GCAM.cx + p[0] * k, GCAM.cy - p[1] * k, p[2]]; }), ar = (B2[0] - A[0]) * (C[1] - A[1]) - (B2[1] - A[1]) * (C[0] - A[0]); if (Math.abs(ar) < 1e-4) continue;
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B2[0], C[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B2[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B2[1], C[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B2[1], C[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + .5, Y = y + .5, u = ((B2[0] - X) * (C[1] - Y) - (B2[1] - Y) * (C[0] - X)) / ar, q = ((C[0] - X) * (A[1] - Y) - (C[1] - Y) * (A[0] - X)) / ar, r = 1 - u - q; if (u < -.001 || q < -.001 || r < -.001) continue;
      const Z = u * A[2] + q * B2[2] + r * C[2], i = y * w + x; if (Z <= z[i]) continue; z[i] = Z; id[i] = part + 1; const d = (B4[(y & 3) * 4 + (x & 3)] + .5) / 16;
      px[i] = edge > .35 + d * .3 ? rim : R.fx && heat <= d ? R.fx(u * t[1] + q * t[4] + r * t[7], u * t[2] + q * t[5] + r * t[8], u * t[3] + q * t[6] + r * t[9], v, d) : (heat > d ? ramp.hot : R.bow ? R.bow[(((x + y + shift) >> 3) % 8 + 8) % 8] : R)[Math.max(0, Math.min(5, Math.floor(v + d * .75 - .1)))];
      if (neg !== null) { const mx = u * t[1] + q * t[4] + r * t[7]; if (mx < neg - 1.6) px[i] = (~px[i] & 0xffffff | 0xff000000) >>> 0; else if (mx < neg) px[i] = front; }
    }
  } });
  const ink = gunU32('#08050e'), out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, on = id[i]; let hit = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (on ? id[j] && (z[j] - z[i] > 4.5 || id[j] !== on && z[j] - z[i] > 1) : id[j]) { hit = 1; break; } } if (hit) out.push(i); }
  for (const i of out) px[i] = ink; gunR.x.putImageData(gunR.im, 0, 0); return gunR.c;
}
const gunK = (a, b, t) => { const v = Math.max(0, Math.min(1, (t - a) / (b - a))); return v * v * (3 - 2 * v); };
let gunM = null, gunLens = null; const duelSoft = {};
function softCv(key, w, h, col, fn) {   // one colour, its density (0..1) given per dot and dithered
  if (duelSoft[key]) return duelSoft[key]; const c = document.createElement('canvas'), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = col;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (fn(i, j) > (B4[(j & 3) * 4 + (i & 3)] + .5) / 16) x.fillRect(i, j, 1, 1); return duelSoft[key] = c;
}
const softLight = () => ['#0f0a1c', '#170f2c', '#21163f', '#2d1e54'].map((c, k) => softCv('lamp' + k, W, 172, c, (i, j) => 1.25 - Math.hypot((i - 160) / 172, (j - 132) / 66) * (1.05 + k * .42)));
const softDark = () => softCv('dark', W * 2, 344, '#030106', (i, j) => (Math.hypot(i - W, (j - 172) * 1.05) - 34) / 46);   // dark everywhere but around its middle
const softEdge = () => softCv('edge', W, 172, '#c80c2c', (i, j) => (Math.hypot((i - 160) / 160, (j - 86) / 86) - .98) * 1.5);
function gunSpark(q, x, y, n, sp, col = ['#ffffff', '#ffd765', '#ff8a4a']) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, v = sp * (.3 + Math.random()); (q.sparks = q.sparks || []).push({ x, y, u: Math.cos(a) * v, v: Math.sin(a) * v - sp * .3, t: 0, l: .25 + Math.random() * .4, c: col[i % col.length] }); } }
function drawSparks(q) { if (q.sparks) q.sparks = q.sparks.filter(s => { s.t += dt; s.x += s.u * dt; s.y += s.v * dt; s.v += 260 * dt; if (s.t > s.l) return false; for (let k = 0; k < 3; k++) rect(Math.round(s.x - s.u * .012 * k), Math.round(s.y - s.v * .012 * k), 1, 1, s.c); return true; }); }
function drawDuelPill(q, M, t, L, on, s, T) {   // 알약: the bottle rattles, tips one capsule out, it hangs there, breaks, and only then you know
  const K = gunK, V = gm.rx(.25), rat = t > .42 && t < .8 ? Math.sin(t * 62) * .12 : 0, tip = K(.95, 1.25, t), away = K(1.45, 1.8, t), P = gm.of(V, gm.at(-s * (26 + away * 90), -16 - (1 - K(0, .35, t)) * 100 + tip * 20 + Math.abs(rat) * 18, 0), gm.rz(rat - s * tip * 1.9), gm.at(0, -8, 0), gm.rz(Math.PI / 2)), list = [];
  if (away < 1) { list.push([M.bottle, P]); const c = K(.8, 1.15, t); if (c < 1) list.push([M.cap, gm.of(P, gm.at(42 + c * 60, s * c * 40, 0), gm.rz(c * 4))]); }
  if (t > 1.2) {
    const u = K(1.2, 1.75, t), b = Math.max(0, t - 2.05), x = s * (6 - 6 * u), y = 4 - Math.sin(u * 3.14) * 14 + 6 * u + Math.sin(T * 3) * 1.5, z = 20 + u * 75, sh = t > 1.9 && !b ? (Math.random() - .5) * 2.4 : 0;
    const R = gm.of(gm.at(x + sh, y, z), gm.rz(.5 + (1 - u) * 5), gm.ry(.5 + Math.sin(T * 1.4) * .25), gm.rx(T * 1.5)); if (b < .65) for (const [d, m] of [[1, 'red'], [-1, 'white']]) list.push([M.half, gm.of(R, gm.at(d * b * 110, d * b * 30 - b * b * 160, 0), gm.rz(d * b * 7), ...(d < 0 ? [gm.ry(Math.PI)] : [])), { s: m }]);
    if (b && !q.broke) { q.broke = 1; gunSpark(q, 160, 78, 46, 150, q.gain > 0 ? ['#7af0b0', '#eafff2', '#2fae8a'] : ['#ff3a56', '#a81030', '#ffd0d8']); }
    if (b) { ctx.globalAlpha = Math.max(0, 1 - b / .6) * on; ctx.drawImage(q.gain > 0 ? softCv('good', W, 172, '#2a8a70', (i, j) => 1.05 - Math.hypot((i - 160) / 150, (j - 78) / 82)) : softEdge(), 0, 0); ctx.globalAlpha = 1; }
  }
  ctx.globalAlpha = on; ctx.drawImage(gunRaster(list), 0, 0); ctx.globalAlpha = 1; drawSparks(q);
}
// loading, one slot per round: first the cylinder brings the next empty chamber to the top, then the round, which was already falling, slides straight into it
const feedTurn = (j, n) => { const i = Math.max(0, Math.min(n - 1, Math.floor(j))); return i ? 1 - i - gunK(0, .4, j - i) : 0; };   // how far the cylinder has turned after j slots, in chambers
function gunFeed(list, C, n, u, mat) {   // one round on its way (u 0..1, 1 = in). C = the cylinder's place without its turning, so rounds come from the same side every time
  if (u <= 0 || u >= 1) return; const [R, r] = gunHole(n), a = gunK(0, .78, u), b = gunK(.8, 1, u), z = 1 + (r / 4.2 - 1) * gunK(0, .8, u);
  list.push([gunM.shell, gm.of(C, gm.at(-30 - (1 - a) * 16 + (18.6 + 7 * z) * b, R + (1 - a) * 72, (1 - a) * 6), gm.rz((1 - a) * 2.4), gm.sc(z, z, z)), { s: mat }]);
}
const LOAD = { t0: .5, w: .13, fall: .42 };   // seconds: first slot, one slot, a round's whole way
function drawDuelGun(D) {
  const q = D.gun; if (!q) return; const M = gunM = gunM || gunModel(), t = q.t, L = q.len || GUN.len[q.k], K = gunK, me = q.who === 'hero', T = performance.now() / 1000, on = K(0, .25, t) * (1 - K(L - .22, L, t)), col = v => v ? 'red' : 'grey', n = q.n;
  // dark, with one lamp over the gun
  ctx.globalAlpha = .93 * on; rect(0, 0, W, 172, '#05030a'); ctx.globalAlpha = on; for (const c of softLight()) ctx.drawImage(c, 0, 0); ctx.globalAlpha = 1;
  if (q.k === 'pill') return drawDuelPill(q, M, t, L, on, me ? 1 : -1, T);
  // what the trick does: opens the cylinder towards you, tips, rolls or shakes the gun
  let open = 0, tip = 0, rear = 0, lift = 0, cyl = 0; const end = K(L - .5, L - .25, t), jit = q.hit > 0 ? (Math.random() - .5) * 3 : 0; q.hit = Math.max(0, q.hit - dt);
  if (q.k === 'peek' || q.k === 'trash' || q.k === 'amp') { rear = K(.15, .55, t) * (1 - end); open = K(.45, .75, t) * (1 - end); cyl = (1 - K(.7, 1, t)) * 4; } if (q.k === 'trash') { tip = -.22 * K(.75, 1, t) * (1 - K(1.02, 1.12, t)) + .6 * K(1.02, 1.14, t) * (1 - K(1.35, 1.8, t)); lift = tip * 16; }
  if (q.k === 'undo') { rear = K(.1, .5, t) * .9; cyl = -K(.5, 1.6, t) * 9; }
  if (q.k === 'load') { const e = K(q.shut, q.shut + .22, t); rear = K(.1, .45, t) * (1 - e); open = K(.25, .5, t) * (1 - e); cyl = t < q.shut + .2 ? feedTurn((t - LOAD.t0) / LOAD.w, n) : 1 - n - n * 4 * (1 - (1 - Math.min(1, t - q.shut - .2)) ** 3); }   // the whirl goes on from where the last round went in
  const yaw = .78 - rear * 1.56 + Math.sin(T * 1.6) * .05 + (1 - K(0, .5, t)) * (q.k === 'load' ? 1.1 : 2.4), s = me ? 1 : -1;
  const V = gm.of(gm.rx(.3), gm.at(jit * .5, (1 - on) * -90 + lift, 0)), G = gm.of(V, gm.ry(me ? yaw : Math.PI - yaw), gm.rz(tip + Math.sin(T * 1.1) * .02), gm.at(-12, 4, 0));
  const oa = open * 1.45, cy = -9 + Math.cos(oa) * 9, cz = s * (Math.sin(oa) * 9 + open * 9), C = gm.of(G, gm.at(0, cy - open * 1.5, cz), gm.rx(cyl * Math.PI * 2 / n)), C0 = gm.of(G, gm.at(0, cy - open * 1.5, cz)), list = [];
  const mats = {}; for (let k = 0; k < n; k++) { const full = q.k === 'load' ? t > LOAD.t0 + (k + 1) * LOAD.w : k < q.left && !(k === 0 && (q.k === 'trash' && t > 1.1 || q.k === 'amp' && t > .95 && t < 2.12 || q.k === 'undo' && t < 1.55)); mats['c' + k] = full ? 'gold' : 'hole'; mats['p' + k] = full ? q.k === 'load' && t < q.shut ? k < q.live ? 'red' : 'grey' : 'dark' : null; mats['t' + k] = full ? 'grey' : null; }
  const heat = q.k === 'amp' && t > 2.12 ? .75 * (1 - K(2.2, L, t)) : 0, cock = q.k === 'undo' ? 1 - K(.6, 1.3, t) : 0;
  if (q.k === 'flip') {   // the turning over runs from the back of the cylinder to the muzzle while the two spin against each other
    const u = K(.4, 1.75, t), neg = -14 + 94 * K(.5, 1.6, t); list.push([M.frame, G], [M.barrel, gm.of(G, gm.at(0, 6.4, 0), gm.rx(u * Math.PI * 6), gm.at(0, -6.4, 0)), null, 0, neg], [gunCyl(n), gm.of(G, gm.rx(-u * Math.PI * 4)), mats, 0, neg]);
  } else list.push([M.body, G, null, heat * .5], [gunCyl(n), C, mats, heat * .3]);
  list.push( [M.ham, gm.of(G, gm.at(-19, 3, 0), gm.rz(cock * .75))]);
  if (open > .02) list.push([M.crane, gm.of(G, gm.at(0, -9, 0), gm.at(0, open * 1.2, s > 0 ? 0 : -Math.abs(cz)), gm.sc(1, 1, Math.max(1, Math.abs(cz))))]);
  const hole = (() => { const [R] = gunHole(n); return gunProj(C, -11.6, R, 0); })(), wpos = (x, y, z) => { const k = GCAM.f / (GCAM.f - z) * GCAM.px; return [(x - GCAM.cx) / k, (GCAM.cy - y) / k, z]; };   // a world place that lands on a given screen dot
  const shellAt = (x, y, r, z = 70) => gm.of(gm.at(...wpos(x, y, z)), gm.rz(r), gm.ry(.5));
  if (q.k === 'trash' && t > 1.1) { const v = t - 1.1, u = v < .35 ? v * 1.1 : v < .75 ? .385 + (v - .35) * .28 : .497 + (v - .75) * 1.5, x0 = q.sx ?? (q.sx = hole[0]), y0 = q.sy ?? (q.sy = hole[1]); if (u < 1.2) list.push([M.shell, shellAt(x0 - s * u * 120, y0 - Math.sin(Math.min(1.2, u) * 2.7) * 78 + u * u * 40, s * u * 11, 60 + u * 130), { s: col(q.hot) }]); }   // flicked out: up past you, hanging for a moment so the colour can be read, and gone
  if (q.k === 'undo' && t > .35 && t < 1.55) { const u = K(.35, 1.55, t); list.push([M.shell, shellAt(hole[0] + (1 - u) * (me ? -110 : 110), hole[1] - Math.sin(u * 3.1) * 46 + (1 - u) * 20, -(1 - u) * 11), { s: col(q.hot) }]); }
  let big = null; if (q.k === 'amp' && t > .95 && t < 2.12) {
    const u = K(.95, 1.3, t), b = Math.max(0, (t - 2.02) / .1), p1 = K(1.42, 1.5, t), p2 = K(1.7, 1.78, t), over = .22 * (Math.max(0, 1 - Math.abs(t - 1.5) / .1) + Math.max(0, 1 - Math.abs(t - 1.78) / .1)), sz = 1 + .3 * p1 + .4 * p2 + over, x = hole[0] + s * u * 46 * (1 - b), y = hole[1] - u * 46 * (1 - b), sh = t > 1.8 && !b ? (Math.random() - .5) * 2 : 0;
    big = [x + sh, y, sz, p1, p2, b]; list.push([M.shell, gm.of(gm.at(...wpos(x + sh, y, 80)), gm.rz(-.35 * s * (1 - b) + u * 6.2832), gm.ry(.5), gm.sc(sz, sz, sz)), { s: 'gold' }, .25 * p1 + .5 * p2]);   // which kind it is does not show
  }
  if (q.k === 'load') for (let k = 0; k < n; k++) gunFeed(list, C0, n, 1 + (t - LOAD.t0 - (k + 1) * LOAD.w) / LOAD.fall, k < q.live ? 'red' : 'grey');
  let lens = null; if (q.k === 'peek') { const u = K(.8, 1.15, t) * (1 - end); if (t > .75) { lens = [hole[0] + (1 - u) * (me ? 130 : -130), hole[1] + (1 - u) * 50, u]; list.push([M.loupe, gm.of(gm.at(...wpos(lens[0], lens[1], 60)), gm.rz(me ? .7 : -.7), gm.ry(1.5))]); } }
  const zoom = lens && lens[2] > .98 && (() => {   // through the glass: the same gun drawn again three times as near, with the round's colour showing to you only
    const c = { ...GCAM }, z = 2.6; Object.assign(GCAM, { px: c.px * z, cx: hole[0] - (hole[0] - c.cx) * z, cy: hole[1] - (hole[1] - c.cy) * z }); const im = gunRaster([[gunCyl(n), C, me ? { ...mats, c0: q.hot ? 'red' : 'grey', p0: 'gold' } : { ...mats, c0: 'hole', p0: null }], [M.body, G]]); Object.assign(GCAM, c); const o = gunLens = gunLens || document.createElement('canvas'); o.width = W; o.height = 172; o.getContext('2d').drawImage(im, 0, 0); return o; })();
  const im = gunRaster(list);
  if (q.k === 'undo' && t > .4 && t < 1.7) { ctx.globalAlpha = .16; for (const k of [3, 2, 1]) ctx.drawImage(im, Math.round(s * k * 7 * Math.sin(K(.4, 1.7, t) * 3.14)), 0); ctx.globalAlpha = 1; }   // it drags itself along backwards
  ctx.drawImage(im, 0, 0);
  // drawn over it, flat
  if (zoom) {
    const [x, y] = lens.map(Math.round); for (let j = -26; j <= 26; j++) { const w = Math.round(Math.sqrt(690 - j * j)); if (me || q.k !== 'peek') ctx.drawImage(zoom, x - w, y + j, w * 2, 1, x - w, y + j, w * 2, 1); else for (let i = -w; i < w; i += 2) rect(x + i, y + j, 2, 1, ['#0a0612', '#1a1028', '#3b2560', '#8a5cd6'][Math.floor(hash3(i + Math.floor(T * 20) * 7, j) ** 3 * 4)]); }   // what it sees is not for you
    for (let k = 0; k < 9; k++) rect(x - 19 + k, y - 9 - k, 2, 1, '#ffffff'); for (let k = 0; k < 4; k++) rect(x - 14 + k, y - 9 - k, 1, 1, '#ffffff');
  }
  if (q.k === 'undo' && t > .4 && t < 1.6) for (let k = 0; k < 5; k++) { const y = Math.floor(hash3(Math.floor(T * 12), k) * 160), h = 3 + k * 2, o = Math.round((hash3(Math.floor(T * 12), k + 9) - .5) * 26); ctx.drawImage(ctx.canvas, 0, y, W, h, o, y, W, h); }   // the picture slips like a tape run back
  if (big) {
    const [x, y, sz, p1, p2, b] = big; for (const t0 of [1.46, 1.74]) { const v = (t - t0) / .4; if (v > 0 && v < 1) { const r = 16 + v * 120; ctx.globalAlpha = (1 - v) * .9; for (let k = 0; k < r * 6; k++) { const a = k / (r * 6) * 6.2832; rect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2, t0 < 1.5 ? '#ffb45c' : '#fff0c8'); } ctx.globalAlpha = 1; } }   // each swelling sends out a ring
    if (p1 && !b) { const N = p2 ? 3 : 1; for (let k = 0; k < N; k++) { const a = hash3(Math.floor(T * 18), k) * 6.2832, L2 = 20 + sz * 12; let px = x + Math.cos(a) * 9 * sz, py = y + Math.sin(a) * 9 * sz; for (let i = 0; i < 4; i++) { const nx = x + Math.cos(a) * (9 * sz + L2 * (i + 1) / 4) + (Math.random() - .5) * 9, ny = y + Math.sin(a) * (9 * sz + L2 * (i + 1) / 4) + (Math.random() - .5) * 9; for (let w = 0; w < 8; w++) rect(Math.round(px + (nx - px) * w / 8), Math.round(py + (ny - py) * w / 8), i ? 1 : 2, 1, i < 2 ? '#ffffff' : '#ffb45c'); px = nx; py = ny; } } }   // it cannot hold still
  }
  if (q.k === 'amp' && t > 2.12 && !q.slam) { q.slam = 1; q.hit = .16; gunSpark(q, hole[0], hole[1], 40, 190); q.sparked = 1; } if (q.k === 'amp' && t > 2.12 && t < 2.2) { ctx.globalAlpha = 1 - (t - 2.12) / .08; rect(0, 0, W, 172, '#fff0c8'); ctx.globalAlpha = 1; }
  if (q.hit > 0 && !q.sparked) { const p = gunProj(G, q.hx, 4, s * 8); q.sparked = 1; gunSpark(q, p[0], p[1], 14, 110); } if (!q.hit) q.sparked = 0; drawSparks(q);
}
GUN.len.load = 3; const GUN_CUE = { load: [[.25, 'open']], peek: [[.45, 'open'], [1.15, 'see'], [2.4, 'shut']], undo: [[.5, 'back'], [.8, 'back'], [1.1, 'back'], [1.55, 'shut']], trash: [[.45, 'open'], [1.08, 'fling'], [2.3, 'shut']], flip: [[.4, 'turn'], [1.75, 'shut']], pill: [[.45, 'rattle'], [.62, 'rattle'], [.8, 'open'], [1.25, 'drop'], [2.05, 'crush']], amp: [[.45, 'open'], [.95, 'drop'], [1.42, 'swell'], [1.7, 'swell'], [2.12, 'ram'], [2.6, 'shut']] };
const gunCue = (q, s, c, k) => ({ in: () => { tone(1300 + c * 60, 700, .035, .06); noise(.02, .04); }, whirl: () => { for (let z = 0; z < 12; z++) setTimeout(() => tone(1700, 1400, .015, .04), z * z * 6); }, open: () => { tone(1500, 700, .05, .06); noise(.05, .04); }, see: () => tone(700, 1400, .15, .05, 'triangle'), back: () => tone(500 + c * 200, 900 + c * 200, .1, .05), shut: () => { sfx('cancel'); noise(.04, .06); q.hit = .1; q.hx = k === 'amp' ? 60 : 0; }, drop: () => tone(1800, 500, .4, .03, 'triangle'), swell: () => { const h = c > 3 ? 1.4 : 1; tone(110 * h, 440 * h, .22, .09, 'sawtooth'); thump(.35 * h); }, ram: () => { thump(1); noise(.12, .1); tone(200, 50, .35, .1, 'sawtooth'); }, fling: () => { noise(.09, .09); tone(500, 2200, .18, .05, 'triangle'); }, rattle: () => { for (let z = 0; z < 4; z++) setTimeout(() => { tone(2100 + z * 150, 1500, .012, .05); noise(.01, .04); }, z * 32); }, crush: () => { noise(.05, .1); q.gain > 0 ? tone(500, 1500, .4, .06, 'triangle') : tone(300, 60, .5, .09, 'sawtooth'); }, turn: () => { tone(160, 1300, 1.2, .05, 'sawtooth'); for (let z = 0; z < 16; z++) setTimeout(() => tone(1500, 1200, .012, .03), z * 75); } })[s]();
async function duelGun(D, k, who, o) {   // plays the trick on the gun; Z = faster
  const q = D.gun = { k, who, t: 0, n: D.ch.length, left: D.ch.length - D.i, hit: 0, hx: 0, ...o }, len = q.len || GUN.len[k], cues = q.cues || GUN_CUE[k]; if (k === 'trash') q.left++; let c = 0, sp = 1; sfx('move');
  while (q.t < len) {
    q.t += dt * sp; if (q.t > .3 && P('ok')) sp = 2.6;
    while (cues[c] && q.t >= cues[c][0]) { gunCue(q, cues[c++][1], c, k); }
    await frame();
  }
  D.gun = null;
}
let duelRoomCv = null, duelVoidCv = null;
function duelRoom(inv) {   // the card room, and the same room turned pale for the dealer's turns in phase 2 (user: alike)
  const c = document.createElement('canvas'); c.width = W; c.height = 172; const x = c.getContext('2d'), B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], f = (col, a, b, u = 1, v = 1) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b), Math.round(u), Math.round(v)); };
  const P5 = ['#0b0713', '#140c22', '#1e1233', '#2b1a48', '#3b2560', '#4e337a'], RED = ['#0c0410', '#1c0818', '#340e24', '#541832', '#782542', '#a03a56'], PALE = ['#a68fd0', '#c0ade2', '#d6c8ee', '#e6dcf6', '#f3edfc', '#ffffff'], TEAL = ['#2c4a5c', '#46708a', '#6c9ab0', '#98c0d0', '#c4dfe8', '#eef8fa'], pick = (R, v, i, j) => R[Math.max(0, Math.min(5, Math.floor(v + B4[(j & 3) * 4 + (i & 3)] / 16)))];
  for (let j = 0; j < 172; j++) for (let i = 0; i < W; i++) {
    const cone = 1 - Math.abs(i - 160) / (22 + j * 1.05), wall = j < 128; let v = (wall ? .6 : .4) + Math.max(0, cone) * (wall ? 2.4 : 3) * Math.min(1, .35 + j / 110), R = inv ? PALE : P5;
    for (const [px, a] of [[70, 1.2], [252, 2.6]]) v += Math.max(0, 1 - Math.hypot(i - px, (j - 96) * .9) / 46) * a;   // a light behind each player, so the dark dealer stands out
    if (wall) { const p = (i + 20) % 40; if (j < 100) v += p < 2 ? -.8 : p === 2 ? .7 : p > 8 && p < 34 && j > 10 && j < 92 ? (p === 9 || j === 11 ? -.5 : p === 33 || j === 91 ? .5 : .12) : 0; else if (j < 103) v += 1.1 - (j - 100) * .5; else v += (p + 20) % 40 < 1 ? -.6 : -.25; }   // panelled wall, dado rail
    else { const d = j - 126, u = Math.floor((i - 160) / (6 + d * .95) + 100), w = Math.floor(44 / d * 2.2); v += (u + w) & 1 ? .85 : -.35; }   // chequered floor running away from you
    const cur = i < 160 ? i : W - 1 - i, wid = 30 - Math.max(0, 14 - Math.abs(j - 70) * .22) + (j > 76 ? (j - 76) * .06 : 0); if (cur < wid && j < 136 + Math.sin(cur * .7) * 2) { R = inv ? TEAL : RED; v = 1.2 + Math.sin(cur * .75 + Math.sin(j * .02) * 2) * 1.3 + cur / 30 + (Math.abs(j - 76) < 3 ? 1.6 : 0); if (cur > wid - 1.5) v = 0; }   // curtains, tied back
    f(pick(R, v, i, j), i, j);
  }
  f(inv ? '#7a5eae' : '#0b0713', 0, 128, W, 1); f(inv ? '#3a2560' : '#000000', 159, 0, 3, 8); for (let k = 0; k < 9; k++) f(inv ? (k < 2 ? '#7a5eae' : k < 7 ? (k & 1 ? '#5a3c8a' : '#4a2f78') : '#2a1840') : k < 2 ? '#5a4488' : k < 7 ? (k & 1 ? '#3b2560' : '#33205a') : '#ffe9a8', 160 - 7 - k * 2, 6 + k, 15 + k * 4, 1);   // lamp
  const el = (cy, rx, ry, col) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2)); f(col, 160 - w, cy + j, w * 2, 1); } }, A = inv ? ['#8a72b8', '#5a3c8a', '#2a1840', '#b4dcd2', '#d2f0e8', '#bfe4da'] : ['#07040c', '#2a0f22', '#d9b8ff', '#5a1c3a', '#3d1029', '#481633'];
  el(150, 73, 20, A[0]); el(147, 73, 20, A[1]); el(143, 73, 20, A[2]); el(143, 72, 19, A[3]); el(143, 69, 17, A[4]);
  for (let j = 126; j < 160; j++) for (let i = 90; i < 230; i++) if ((i + j * 3) % 7 === 0 && ((i - 160) / 68) ** 2 + ((j - 143) / 16) ** 2 < 1) f(A[5], i, j);
  return c;
}
function drawDuelBack(T) {
  const D = B.duel, inv = !!(D && D.inv), [cx, cy] = DUEL_C, turn = D ? (D.wheel = (D.wheel ?? 0) + ((D.rot || 0) * .5 - (D.wheel ?? 0)) * Math.min(1, dt * 4)) : 0; ctx.globalAlpha = Math.min(1, B.entry * 1.5);
  ctx.drawImage(inv ? duelVoidCv || (duelVoidCv = duelRoom(true)) : duelRoomCv || (duelRoomCv = duelRoom(false)), 0, 0); ctx.save(); ctx.beginPath(); ctx.rect(30, 0, W - 60, 100); ctx.clip();
  const way = inv ? -1 : 1, a0 = way * (T * .05 + turn), G = ctx.globalAlpha, [c1, c2, c3] = inv ? ['#a68fd0', '#c8b6e6', '#d6c8ee'] : ['#4e337a', '#2b1a48', '#33205a']; ctx.globalAlpha = G * .8; circlePx(cx, cy, 62, c1, 1, 1); circlePx(cx, cy, 58, c2, 1, 1); circlePx(cx, cy, 104, c3, 1, 1);   // a great cylinder set in the wall turns with the small one, backwards in the other room
  for (let k = 0; k < 6; k++) { const a = a0 + k * Math.PI / 3; circlePx(cx + Math.cos(a) * 83, cy + Math.sin(a) * 83, 17, c1, 1, 1); circlePx(cx + Math.cos(a) * 83, cy + Math.sin(a) * 83, 14, inv ? '#d6c8ee' : '#1e1233', 1, 1); } for (let k = 0; k < 36; k++) { const a = a0 + k * Math.PI / 18; rect(Math.round(cx + Math.cos(a) * 65) - 1, Math.round(cy + Math.sin(a) * 65) - 1, 3, 3, c1); } ctx.restore();
  ctx.globalAlpha = G * .5; for (let k = 0; k < 16; k++) { const y = (hash3(k, 4) * 126 + T * (3 + k % 4)) % 126; rect(Math.round(95 + hash3(k, 2) * 130 + Math.sin(T * .5 + k) * 6), Math.round(inv ? 126 - y : y), 1, 1, inv ? '#5a3c8a' : '#d9b8ff'); } ctx.globalAlpha = G;   // dust: falls here, rises there
  ctx.globalAlpha = 1;
}
let duelCyl = null;
function drawDuelCyl(D) {   // laid out like drawn dots: whole-pixel middles, one-pixel outlines and the same stamp for every chamber, so 11 of them stay as clean as 6
  const S = 82, m = 41, n = D.ch.length || 6, step = Math.PI * 2 / n, R = Math.round((n > 9 ? 38 : 35) * (1 + (B.pulse || 0) * .04)) - .4, sn = Math.sin(Math.PI / n), ring = (R - 4) / (1 + sn), cr = Math.floor(Math.min(ring * sn - 1.5, 11)) + .5;
  if (!duelCyl) { duelCyl = document.createElement('canvas'); duelCyl.width = duelCyl.height = S; }
  const g = duelCyl.getContext('2d'), im = g.createImageData(S, S), o = new Uint32Array(im.data.buffer), hexc = c => { const v = parseInt(c.slice(1), 16); return 0xff000000 | (v & 255) << 16 | (v & 0xff00) | v >> 16; };
  const fg = hexc(D.inv && D.invK > .1 ? '#000000' : '#ffffff'), bg = hexc(D.inv && D.invK > .1 ? '#ffffff' : '#000000'), RED = hexc('#ff2a3a'), DIM = hexc(D.inv ? '#b8b0c4' : '#4a4458'), LIL = hexc('#9a5cf0'), YEL = hexc('#ffe14a'), GLD = hexc('#a87028'), blink = Math.floor(performance.now() / 220) % 2;
  const spot = (k, r) => { const a = -Math.PI / 2 + (k - D.rot) * step; return [m + Math.round(Math.cos(a) * r), m + Math.round(Math.sin(a) * r)]; };
  const disc = (cx, cy, r, line, fill, inside) => { const q = Math.ceil(r), r2 = r * r; for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { if (i * i + j * j > r2 || inside && !inside(cx + i, cy + j)) continue; const u = Math.abs(i) + 1, v = Math.abs(j) + 1; o[(cy + j) * S + cx + i] = u * u + j * j > r2 || i * i + v * v > r2 ? line : fill; } };
  disc(m, m, R, fg, bg); for (let k = 0; k < n; k++) { const [x, y] = spot(k + .5, R + .4); disc(x, y, 3.2, fg, fg, (X, Y) => (X - m) ** 2 + (Y - m) ** 2 <= R * R); }   // the rim, and a bite out of it between every two chambers
  disc(m, m, 3.2, fg, bg);
  for (let k = 0; k < n; k++) {
    const [x, y] = spot(k, ring), cur = k === D.i && !D.spin && D.ch.length, out = D.out[k], ink = D.boom[k] ? RED : DIM; disc(x, y, cr, out ? ink : cur ? (D.amp ? (blink ? YEL : GLD) : D.flipped && blink ? RED : LIL) : fg, bg); if (cur && D.amp && blink) { disc(x, y, cr, YEL, YEL); disc(x, y, cr - 2, bg, bg); }   // 증폭: the chamber under the hammer blinks yellow (user)
    if (cur && D.know.hero) disc(x, y, cr - 2, duelBangs(D, D.ch[k]) ? RED : DIM, duelBangs(D, D.ch[k]) ? RED : DIM);
    if (D.sc && D.sc.full) disc(x, y, cr - 2, RED, RED);
    if (out === 'trash') { const q = Math.floor((cr - 1) * .7); for (let i = -q; i <= q; i++) o[(y + i) * S + x + i] = ink; } else if (out) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) o[(y + j) * S + x + i] = ink;
  }
  g.putImageData(im, 0, 0); const cy = DUEL_C[1] + Math.round(D.y); ctx.drawImage(duelCyl, DUEL_C[0] - m, cy - m);
  const h = D.inv && D.invK > .1 ? '#000000' : '#ffffff', down = D.sc ? (D.sc.full && D.sc.b > 61 && D.sc.true ? -4 : 1) : D.aim && !D.bpm ? 1 : -1;   // the hammer: lifted, and down in the last silence
  for (let k = 0; k < 4; k++) rect(DUEL_C[0] - 3 + k, cy - Math.round(R + .4) - 7 + k * 1 + down, 7 - k * 2, 1, h); rect(DUEL_C[0] - 1, cy - Math.round(R + .4) - 10 + down, 3, 3, h);
}
function duelShell(x, y, live, hot) {   // live = pointed tip, blank = flat; red = goes off right now
  const c = hot ? '#ff2a3a' : '#8c849c', l = hot ? '#ff9aa0' : '#c4bcd2'; rect(x, y, 5, 9, '#000'); rect(x + 1, y + 3, 3, 4, c); rect(x + 1, y + 3, 1, 4, l); rect(x + 1, y + 7, 3, 1, '#e0b860'); if (live) { rect(x + 2, y + 1, 1, 1, l); rect(x + 1, y + 2, 3, 1, c); } else rect(x + 1, y + 2, 3, 1, '#5a5268');
}
const plate = (s, x, y, col) => { const w = lineImg(s, col, 1).width; rect(x - w / 2 - 3, y, w + 6, 14, '#000'); text(s, x, y + 1, col, 'center'); };
function duelLivesOf(D, w) {   // one side's lives over its head, and the arrow when it is its turn
  const sc = D.sc, T = performance.now() / 1000, [x, y] = w === 'hero' ? [70, 58] : [252, 58];
  const n = w === 'boss' ? D.max : DUEL[w], per = 10, rows = Math.ceil(n / per); if (sc && sc.black > .5 && w === 'boss') return;   // eight to a row
  for (let k = 0; k < n; k++) { const r = Math.floor(k / per), m = Math.min(per, n - r * per), X = Math.round(x - m * 4) + 1 + (k % per) * 8, Y = y - (rows - 1 - r) * 9; if (k % per === 0) rect(X - 2, Y - 2, m * 8 + 2, 10, '#000');
    const on = k < D.life[w], f = D.lost && D.lost.who === w && k >= D.life[w] && k < D.life[w] + D.lost.n && Math.floor(D.lost.t * 14) % 2, c = f ? '#ffffff' : on ? (w === 'hero' ? (sc && sc.last && B.pulse > .35 ? '#ff3a56' : '#6a9cf5') : '#d9b8ff') : '#3a2f4a'; for (let j = -3; j <= 3; j++) { const q = 3 - Math.abs(j); if (on || f) rect(X + 3 - q, Y + 3 + j, q * 2 + 1, 1, c); else { rect(X + 3 - q, Y + 3 + j, 1, 1, c); rect(X + 3 + q, Y + 3 + j, 1, 1, c); } } }
  if (D.turn === w && !D.spin && !D.aim && !sc) { const yy = y - 11 - (rows - 1) * 9 + Math.round(Math.sin(T * 5) * 1.5); for (let j = 0; j < 4; j++) rect(x - 3 + j, yy + j, 7 - j * 2, 1, D.inv ? '#2a1840' : '#ffffff'); }
}
function drawDuel() {
  const D = B.duel; if (!D) return; const T = performance.now() / 1000, hot = v => duelBangs(D, v);
  // tension: the room darkens, the edges beat red with the heart
  if (D.bpm) { D.hb -= dt; if (D.hb <= 0) { D.hb = D.bpm; sfx('heart', Math.min(190, D.bpm * 450)); B.pulse = 1; } } if (B.pulse > 0) B.pulse = Math.max(0, B.pulse - dt * 2.2);
  D.dark = (D.dark || 0) + ((D.aim ? .42 : 0) - (D.dark || 0)) * Math.min(1, dt * 3);
  if (D.dark > .01) { const a = D.aim ? DUEL_AT[D.aim] : D.aimAt || [160, 86]; D.aimAt = a; ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 172); ctx.clip(); ctx.globalAlpha = Math.min(1, D.dark * 1.9); ctx.drawImage(softDark(), a[0] - W, a[1] - 172); ctx.restore(); }
  const sc = null;
  if (B.pulse > 0) { ctx.globalAlpha = B.pulse * (sc ? sc.red : D.aim ? .95 : .4); ctx.drawImage(softEdge(), 0, 0); ctx.globalAlpha = 1; }
  if (D.burst === undefined || D.burst < 1.6) drawDuelCyl(D); else { const c = [...D.ch]; D.ch = [0, 0, 0, 0, 0, 0]; const o = D.out; D.out = []; D.i = 9; drawDuelCyl(D); D.ch = c; D.out = o; }
  // what is still inside, laid out on the table by kind, not in order
  const left = D.spin ? [...D.ch].sort((a, b) => b - a) : D.ch.slice(D.i); if (!D.spin && D.flipped) left[0] = 1 - left[0];
  left.sort((a, b) => b - a); const l = left.filter(Boolean).length, x0 = 160 - left.length * 4; left.forEach((v, k) => { if (k < D.row && !(sc && sc.dim > 1)) duelShell(x0 + k * 8, 129, v, hot(v)); });
  if (D.row && !D.spin && !B.say && !D.flipFx && !sc) { const a = `실탄 ${l}`, b = `공포탄 ${left.length - l}`, wa = lineImg(a, '#fff', 1).width, wb = lineImg(b, '#fff', 1).width, x = Math.round(160 - (wa + wb + 8) / 2); rect(x - 4, 105, wa + wb + 16, 14, '#000'); text(a, x, 106, hot(1) ? '#ff5a6a' : '#a59cb8'); text(b, x + wa + 8, 106, hot(0) ? '#ff5a6a' : '#a59cb8'); }
  [D.flipped && ['반전', '#ff5a6a'], D.amp && ['증폭', '#ffd765']].filter(Boolean).forEach(([s, c], k, a) => plate(s, 160, DUEL_C[1] - 7 * a.length + k * 14, c));
  // stake: chips on the table
  if (!sc) for (let k = 0; k < D.stake; k++) { const y = 152 - k * 4; rect(136, y, 15, 5, '#000'); rect(137, y, 13, 4, k >= 2 ? '#ff2a3a' : k ? '#c86adf' : '#7a3cc8'); for (const q of [138, 142, 146]) rect(q, y + 1, 2, 2, '#fff'); }
  if (!sc) text(`판돈 ${D.stake}`, 156, 142, D.inv ? (D.stake >= 3 ? '#a8102c' : '#2a1840') : D.stake >= 3 ? '#ff6a78' : D.stake === 2 ? '#f0b8ff' : '#d9b8ff');
  // lives over the heads, whose turn it is, and who is being aimed at
  if (D.lost && (D.lost.t += dt) > .9) D.lost = null;
  duelLivesOf(D, 'hero'); duelLivesOf(D, 'boss');
  if (D.bits) D.bits = D.bits.filter(b => { b.t += dt; b.x += b.u * dt; b.y += b.v * dt; b.v += 240 * dt; if (b.t > 1 || b.y > 170) return false; rect(Math.round(b.x), Math.round(b.y), b.s, b.s, b.c); return true; });
  if (D.gun) drawDuelGun(D);
}
