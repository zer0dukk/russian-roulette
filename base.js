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
// the user's whole song: the first part (188 beats at 168 a minute), then the second one (phase 2 in ILLUSION). It starts again at beat 388 while its end still rings on
const Music = { want: false, on: null, got: null,
  load() { return this.raw = this.raw || fetch('bgm/boss3_all.mp3').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).catch(e => { this.raw = null; throw e; }); },
  async play() {
    this.want = true; if (!AC || this.on) return; const me = this.on = { srcs: [] };
    try { this.got = this.got || await this.load().then(a => new Promise((ok, no) => AC.decodeAudioData(a, ok, no))).then(b => { let i = b.length; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); let j = 0; while (j < i && Math.abs(d[j]) < .001) j++; i = j; } return { b, lo: i / b.sampleRate }; }); } catch (_) { this.raw = null; if (this.on === me) this.on = null; return; }
    if (!this.want || this.on !== me) return; const { b, lo } = this.got, every = 388 * 60 / 168 - lo; me.g = AC.createGain(); me.g.connect(MUSG); let next = AC.currentTime + .05;
    const pump = () => { while (next < AC.currentTime + every) { const n = AC.createBufferSource(); n.buffer = b; n.connect(me.g); n.start(next, lo); me.srcs.push(n); n.onended = () => { me.srcs = me.srcs.filter(q => q !== n); }; next += every; } };   // the next pass is always waiting already
    pump(); me.t = setInterval(pump, 1000);
  },
  stop() { this.want = false; const m = this.on; this.on = null; if (!m || !m.g) return; clearInterval(m.t); m.g.gain.setTargetAtTime(0, AC.currentTime, .25); for (const n of m.srcs) n.stop(AC.currentTime + 1.5); } };
