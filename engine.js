// Taken over from ILLUSION (web-game/game.js) by tools/extract.py: sound, text, sprites, effects.
function tone(f0, f1, len, vol = 0.06, type = 'square') {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.linearRampToValueAtTime(0, t + len);
  o.connect(g); g.connect(SFXG || AC.destination); o.start(t); o.stop(t + len);
}
// heartbeat thump: low sine body + triangle overtone (so laptop/phone speakers can hear it) + muffled noise
function thump(k = 1) {
  if (!AC) return;
  const t = AC.currentTime, out = AC.createGain(); out.gain.value = 1; out.connect(SFXG || AC.destination);
  for (const [type, f0, f1, v, len] of [['sine', 95, 48, 0.55, 0.18], ['triangle', 190, 90, 0.28, 0.12]]) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * k, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  const n = Math.floor(AC.sampleRate * 0.09), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0.5 * k; src.buffer = buf; src.connect(f); f.connect(g); g.connect(out); src.start(t);
}
function noise(len, vol = 0.08) {
  if (!AC) return;
  const n = Math.floor(AC.sampleRate * len), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  let v = 0; for (let i = 0; i < n; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v * (1 - i / n); }
  const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = vol; s.buffer = buf; s.connect(g); g.connect(SFXG || AC.destination); s.start();
}
const SFX = {
  test: () => { tone(784, 784, 0.09, 0.09); setTimeout(() => tone(1046, 1046, 0.14, 0.09), 90); },   // settings: effect-volume check
  blip: () => tone(880, 880, 0.03, 0.03), blipLow: () => tone(440, 440, 0.035, 0.03), move: () => tone(660, 660, 0.04, 0.03),
  select: () => tone(660, 990, 0.08), cancel: () => tone(500, 300, 0.08), hurt: () => noise(0.18, 0.12), hit: () => noise(0.1, 0.1),
  hammer: () => { tone(260, 120, .09, .05, 'triangle'); setTimeout(() => SFX.stamp(), 95); }, stamp: () => { thump(1.1); tone(210, 70, .12, .13, 'triangle'); noise(.05, .1); tone(1500, 1250, .07, .025, 'triangle'); },   // the hero's hammer: swing + landing, landing only
  slash: () => tone(1200, 200, 0.15), glitch: () => noise(0.35, 0.06), heal: () => tone(500, 1000, 0.25),
  knock: () => [0, 210, 420].forEach(t => setTimeout(() => { thump(.8); tone(170, 80, .09, .14, 'triangle'); noise(.04, .07); }, t)),
  heart: (gap = 190) => { thump(1); setTimeout(() => thump(0.75), gap); },
  clack: () => {   // dry fire, 철-컥: the hammer drops (thin, bright), then the metal seats (lower, louder, short ring) (user, 2026-12-28)
    if (!AC) return;
    const t0 = AC.currentTime, out = SFXG || AC.destination;
    const env = (at, v, len) => { const g = AC.createGain(); g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0008, at + len); g.connect(out); return g; };
    const hiss = (at, f, q, v, len) => { const n = Math.ceil(AC.sampleRate * len), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(), k = AC.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; s.buffer = b; s.connect(k); k.connect(env(at, v, len)); s.start(at); };
    const ring = (at, f0, f1, v, len, type) => { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len); o.connect(env(at, v, len)); o.start(at); o.stop(at + len); };
    hiss(t0, 3400, .9, .55, .035); ring(t0, 2310, 2200, .07, .045, 'square'); ring(t0, 420, 260, .12, .03, 'triangle');
    const t = t0 + .085; hiss(t, 1500, .7, .55, .06); hiss(t, 4200, 1.2, .2, .025); ring(t, 250, 105, .34, .075, 'triangle');
    for (const [f, v, len] of [[1130, .05, .08], [1790, .04, .11], [2870, .025, .13]]) ring(t, f, f * .985, v, len, 'square');
  },
  gunshot: () => { noise(0.35, 0.35); thump(1.2); tone(2400, 300, 0.12, 0.12, 'sawtooth'); },
  encounter: () => tone(200, 1400, 0.3), win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.09), i * 90)),
};
const sfx = (n, a) => SFX[n] && SFX[n](a);
// ---------------- coroutine helpers
let waiters = [], dt = 0;
const frame = () => new Promise(r => waiters.push(r));
async function wait(s) { let t = 0; while (t < s) { await frame(); t += dt; } }
async function waitOk() { await frame(); while (!P('ok')) await frame(); }

// ---------------- text
function wrap(s, max) {
  ctx.font = FONT;
  const out = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const cand = line ? line + ' ' + word : word;
      if (ctx.measureText(cand).width <= max) { line = cand; continue; }
      if (line) { out.push(line); line = ''; }
      for (const ch of word) { if (ctx.measureText(line + ch).width > max) { out.push(line); line = ''; } line += ch; }
    }
    out.push(line);
  }
  return out.join('\n');
}
// Canvas text is anti-aliased; scaled up with pixelated rendering, the half-transparent edge pixels
// look like a glow. Render each line once to a small canvas, snap alpha to 0/255, and cache it.
const textCache = new Map();
function lineImg(l, col, scale) {
  const key = l + '|' + col + '|' + scale;
  let c = textCache.get(key);
  if (c) return c;
  // Draw at 4x, then reduce each 4x4 block to one pixel by coverage. This gives the same crisp
  // glyphs on every OS (Windows can otherwise swap in odd hinted/bitmap shapes at 12px).
  const S = 4, f = `${12 * scale * S}px Galmuri11, monospace`;
  ctx.font = `${12 * scale}px Galmuri11, monospace`;
  const w = Math.max(1, Math.ceil(ctx.measureText(l).width) + 2), h = 14 * scale + 2;
  const big = document.createElement('canvas'); big.width = w * S; big.height = h * S;
  const bg = big.getContext('2d');
  bg.font = f; bg.fillStyle = '#fff'; bg.textBaseline = 'top'; bg.fillText(l, 0, S);
  const src = bg.getImageData(0, 0, w * S, h * S).data;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), d = g.createImageData(w, h), p = d.data;
  const hx = col.length === 4 ? '#' + [...col.slice(1)].map(ch => ch + ch).join('') : col;
  const rgb = [1, 3, 5].map(i => parseInt(hx.slice(i, i + 2), 16));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let a = 0;
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) a += src[((y * S + yy) * w * S + x * S + xx) * 4 + 3];
    if (a / (S * S) > 120) { const o = (y * w + x) * 4; p[o] = rgb[0]; p[o + 1] = rgb[1]; p[o + 2] = rgb[2]; p[o + 3] = 255; }
  }
  g.putImageData(d, 0, 0);
  if (textCache.size > 600) textCache.clear();
  textCache.set(key, c);
  return c;
}
function text(s, x, y, col, align = 'left', scale = 1) {
  s.split('\n').forEach((l, i) => {
    if (!l) return;
    const c = lineImg(l, col, scale);
    const ox = align === 'center' ? c.width / 2 : align === 'right' ? c.width : 0;
    ctx.drawImage(c, Math.round(x - ox), Math.round(y + i * 14 * scale - 1));
  });
}
function slice9(img, x, y, w, h, L = 6, R = 6, T = 6, B = 6) {
  const iw = img.width, ih = img.height, mw = iw - L - R, mh = ih - T - B, dw = w - L - R, dh = h - T - B;
  const parts = [[0, L, 0, L], [L, mw, L, dw], [iw - R, R, w - R, R]];
  const rows = [[0, T, 0, T], [T, mh, T, dh], [ih - B, B, h - B, B]];
  for (const [sy, sh, oy, oh] of rows) for (const [sx, sw, ox, ow] of parts) ctx.drawImage(img, sx, sy, sw, sh, x + ox, y + oy, ow, oh);
}
const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const spr = (n, x, y, s = 1) => { const im = IMG[n]; if (im && im.width) ctx.drawImage(im, Math.round(x), Math.round(y), im.width * s, im.height * s); };
const sprFeet = (n, x, y, s = 1) => { const im = IMG[n]; if (im && im.width) spr(n, x - im.width * s / 2, y - im.height * s, s); };
const sprMid = (n, x, y, s = 1) => { const im = IMG[n]; if (im && im.width) spr(n, x - im.width * s / 2, y - im.height * s / 2, s); };

const drawC = (c, x, y, s = 1) => ctx.drawImage(c, Math.round(x), Math.round(y), c.width * s, c.height * s);
function hash3(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function animIdle(A, t) { t %= A.len; for (const [f, d] of A.seq) { if (t < d) return f; t -= d; } return A.seq[0][0]; }
const hrand = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
function sprGlitch(n, x, y, s, amt) {
  const im = IMG[n]; if (!im || !im.width) return;
  const w = im.width, h = im.height, x0 = Math.round(x - w * s / 2), y0 = Math.round(y - h * s), tick = Math.floor(performance.now() / 45), a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * 0.3; ctx.drawImage(im, x0 + (hrand(tick, 9) < .5 ? -2 : 2) * s, y0, w * s, h * s); ctx.globalAlpha = a0;
  for (let r = 0; r < h; r += 2) {
    const q = hrand(tick, r); let off = q < .55 ? 0 : Math.round((hrand(r, tick) - .5) * 2 * amt);
    if (q > .93) off *= 3;   // an occasional big tear
    ctx.drawImage(im, 0, r, w, Math.min(2, h - r), x0 + off * s, y0 + r * s, w * s, Math.min(2, h - r) * s);
  }
}
function circlePx(cx, cy, r, col, step = 1, sq = 0.55) { const n = Math.max(12, Math.round(r * 6.3)); for (let i = 0; i < n; i += step) { const a = i / n * Math.PI * 2; rect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * sq), 2, 2, col); } }
function lineBox(x, y, w, h, c) { rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c); }
const FX = { muzzle: [50, 60, 70, 90] }, FXW = { muzzle: 24 }, FXS = { muzzle: 2 };
const fxLen = n => FX[n].reduce((a, b) => a + b, 0) / 1000;
function fxFrame(n, t) { let ms = t * 1000; for (let i = 0; i < FX[n].length; i++) { ms -= FX[n][i]; if (ms < 0) return i; } return -1; }
function playFx(n, x, y) { B.fx.push({ n, x, y, t: 0 }); return wait(fxLen(n)); }
function drawFxList() { for (const f of B.fx) { f.t += dt; const i = fxFrame(f.n, f.t), w = FXW[f.n], s = FXS[f.n], im = IMG['fx_' + f.n]; if (i >= 0) ctx.drawImage(im, i * w, 0, w, im.height, Math.round(f.x - w * s / 2), Math.round(f.y - w * s / 2), w * s, im.height * s); } B.fx = B.fx.filter(f => fxFrame(f.n, f.t) >= 0); }
function pop(s, x, y, col) { B.pops.push({ s, x, y, col, t: 0 }); }
