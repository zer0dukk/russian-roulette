// Screen, keys, sound switch and the frame loop
const W = 320, H = 240, cv = document.getElementById('screen'), ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
const FONT = '12px Galmuri11, monospace', IMG = {};
const B = { duel: null, fx: [], pops: [], pulse: 0, shake: 0, flashW: 0, entry: 1, text: '', list: null, more: false, party: [{ flash: 0 }] };
const DUEL = { hero: 10 };   // our lives at the start (set per match)
const queued = new Set(); let pressed = new Set(); const P = k => pressed.has(k);
const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyZ: 'ok', Enter: 'ok', Space: 'ok', KeyX: 'no', Escape: 'no', ShiftLeft: 'no' };
addEventListener('keydown', e => {
  audioInit(); if (!playing() || /^(INPUT|SELECT|BUTTON)$/.test(e.target.tagName) && e.target.id !== 'screen') return;
  const k = KEYS[e.code] || (e.key === ' ' ? 'ok' : null); if (!k) return; e.preventDefault(); if (!e.repeat) queued.add(k);
}, true);
let inGame = false; const playing = () => inGame && !(M && M.stop);   // inGame stays true until a match that was left has let go of the table
let AC = null, SFXG = null, MUSG = null;
const VOL = { bgm: 6, sfx: 7 }; try { Object.assign(VOL, JSON.parse(localStorage.getItem('rr_vol') || '{}')); } catch (_) { }
function setVol(k, v) { VOL[k] = v; try { localStorage.setItem('rr_vol', JSON.stringify(VOL)); } catch (_) { } if (SFXG) SFXG.gain.value = VOL.sfx / 7; if (MUSG) MUSG.gain.value = VOL.bgm / 10 * .7; }
function audioInit() {
  if (AC) { if (AC.state !== 'running') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; }
  SFXG = AC.createGain(); SFXG.connect(AC.destination); MUSG = AC.createGain(); MUSG.connect(AC.destination); setVol('sfx', VOL.sfx); Music.want && Music.play();
}
addEventListener('pointerdown', audioInit, true); document.addEventListener('visibilitychange', () => { if (AC && !document.hidden) AC.resume(); });
// the user's track, looped without a gap: exactly 188 beats at 168 a minute, after the silence an mp3 has in front
const Music = { want: false, src: null, buf: null, g: null,
  async play() {
    this.want = true; if (!AC || this.src) return; const id = this.src = {};
    try { this.buf = this.buf || await fetch('bgm/boss3_1.mp3').then(r => r.arrayBuffer()).then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))); } catch (_) { if (this.src === id) this.src = null; return; }
    if (!this.want || this.src !== id) return; const n = AC.createBufferSource(), len = 188 * 60 / 168, lo = this.buf.duration - len > .03 ? 1057 / 44100 : 0; n.buffer = this.buf; n.loop = true; n.loopStart = lo; n.loopEnd = Math.min(this.buf.duration, lo + len);
    this.g = AC.createGain(); n.connect(this.g); this.g.connect(MUSG); n.start(0, lo); this.src = n;
  },
  stop() { this.want = false; const n = this.src; this.src = null; if (n && n.stop) { this.g.gain.setTargetAtTime(0, AC.currentTime, .25); n.stop(AC.currentTime + 1.5); } } };
