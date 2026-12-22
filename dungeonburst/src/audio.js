// 던전 버스트 — 소리: 효과음과 음악을 WebAudio로 즉석 합성한다 (파일 없음)
let ctx = null, master, sfxBus, musBus, comp, noiseBuf, delay, delayFb;
let muted = localStorage.getItem('db.mute') === '1';
const last = {};

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.75; sfxBus.connect(master);
  musBus = ctx.createGain(); musBus.gain.value = 0.32; musBus.connect(master);
  delay = ctx.createDelay(1); delay.delayTime.value = 0.28; delayFb = ctx.createGain(); delayFb.gain.value = 0.32;
  const dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600;
  delay.connect(dl); dl.connect(delayFb); delayFb.connect(delay); dl.connect(musBus);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem('db.mute', m ? '1' : '0'); if (master) master.gain.value = m ? 0 : 0.9; }

function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(f, dur, o = {}) {
  if (!ctx) return; const t = ctx.currentTime + (o.at || 0);
  const os = ctx.createOscillator(), g = ctx.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + (o.slide || dur));
  if (o.det) os.detune.value = o.det;
  let n = os; if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; fl.Q.value = o.q || 1; os.connect(fl); n = fl; }
  n.connect(g); g.connect(o.bus || sfxBus); env(g, t, o.a || 0.005, dur, o.v || 0.3);
  if (o.send) { const s = ctx.createGain(); s.gain.value = o.send; g.connect(s); s.connect(delay); }
  os.start(t); os.stop(t + (o.a || 0.005) + dur + 0.05);
}
function noise(dur, o = {}) {
  if (!ctx) return; const t = ctx.currentTime + (o.at || 0);
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.playbackRate.value = o.rate || 1;
  f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || 1;
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  s.connect(f); f.connect(g); g.connect(o.bus || sfxBus); env(g, t, o.a || 0.003, dur, o.v || 0.3);
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.1);
}
const gate = (k, ms) => { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; };

export const sfx = {
  swing(k = 1) { if (!gate('sw', 40)) return; noise(0.16, { f: 1800 * k, to: 500, q: 2.5, v: 0.22, ft: 'bandpass' }); },
  hit(big) { if (!gate('hit', big ? 20 : 35)) return; noise(0.08, { f: 900, ft: 'lowpass', v: big ? 0.5 : 0.3 }); tone(big ? 120 : 180, 0.1, { type: 'square', to: 50, v: big ? 0.28 : 0.16, lp: 900 }); },
  crit() { if (!gate('crit', 40)) return; tone(1400, 0.08, { type: 'triangle', to: 2400, v: 0.12 }); noise(0.1, { f: 5000, q: 4, v: 0.12 }); },
  boom(big = 1) { if (!gate('boom', 60)) return; noise(0.5 * big, { f: 400, to: 60, ft: 'lowpass', v: 0.55 }); tone(90, 0.45 * big, { type: 'sine', to: 30, v: 0.55 }); noise(0.25, { f: 2500, to: 600, q: 1, v: 0.15 }); },
  fire() { noise(0.4, { f: 600, to: 2200, ft: 'bandpass', q: 0.8, v: 0.25 }); tone(220, 0.3, { type: 'sawtooth', to: 110, v: 0.08, lp: 900 }); },
  zap() { if (!gate('zap', 50)) return; for (let i = 0; i < 4; i++) noise(0.05, { f: 3000 + i * 900, q: 6, v: 0.18, at: i * 0.03 }); tone(880, 0.18, { type: 'sawtooth', to: 220, v: 0.1, lp: 4000 }); },
  ice() { for (let i = 0; i < 5; i++) tone(1800 + i * 420, 0.25, { type: 'triangle', v: 0.06, at: i * 0.025 }); noise(0.4, { f: 6000, to: 2000, q: 2, v: 0.18 }); },
  dash() { noise(0.2, { f: 700, to: 3500, q: 1.2, v: 0.22 }); },
  bolt() { if (!gate('bolt', 60)) return; tone(660, 0.12, { type: 'triangle', to: 1320, v: 0.1 }); noise(0.1, { f: 4000, q: 3, v: 0.08 }); },
  knife() { if (!gate('kn', 30)) return; noise(0.08, { f: 5000, to: 2500, q: 5, v: 0.12 }); },
  gem() { if (!gate('gem', 45)) return; tone(1500 + Math.random() * 600, 0.08, { type: 'sine', v: 0.08 }); },
  level() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, { type: 'triangle', v: 0.16, at: i * 0.07, send: 0.3 })); noise(0.8, { f: 6000, to: 12000, q: 1, v: 0.06 }); },
  pick() { tone(784, 0.12, { type: 'triangle', v: 0.14 }); tone(1175, 0.2, { type: 'triangle', v: 0.14, at: 0.08, send: 0.3 }); },
  hurt() { tone(200, 0.2, { type: 'square', to: 80, v: 0.2, lp: 1200 }); noise(0.15, { f: 800, ft: 'lowpass', v: 0.3 }); },
  die() { tone(300, 1.2, { type: 'sawtooth', to: 40, v: 0.25, lp: 1500 }); noise(1.2, { f: 1000, to: 100, ft: 'lowpass', v: 0.35 }); },
  bone() { if (!gate('bone', 50)) return; for (let i = 0; i < 3; i++) tone(500 + Math.random() * 700, 0.05, { type: 'square', v: 0.05, at: i * 0.03, lp: 3000 }); },
  spawn() { if (!gate('sp', 120)) return; tone(110, 0.6, { type: 'sawtooth', to: 220, v: 0.06, lp: 600 }); noise(0.5, { f: 300, to: 1200, q: 3, v: 0.08 }); },
  shoot() { if (!gate('sh', 80)) return; noise(0.07, { f: 2500, q: 2, v: 0.15 }); tone(300, 0.06, { type: 'square', to: 150, v: 0.06 }); },
  warn() { if (!gate('wn', 150)) return; tone(440, 0.12, { type: 'square', v: 0.07, lp: 2000 }); tone(440, 0.12, { type: 'square', v: 0.07, lp: 2000, at: 0.16 }); },
  ult() { tone(55, 2.2, { type: 'sawtooth', to: 110, v: 0.3, lp: 700 }); [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 1.0, { type: 'triangle', v: 0.1, at: 0.1 + i * 0.06, send: 0.5 })); noise(1.5, { f: 200, to: 8000, q: 0.7, v: 0.2 }); },
  roar() { tone(70, 1.6, { type: 'sawtooth', to: 45, v: 0.35, lp: 500 }); tone(105, 1.6, { type: 'sawtooth', to: 60, v: 0.25, lp: 400, det: 30 }); noise(1.6, { f: 400, to: 150, ft: 'lowpass', v: 0.4 }); },
  clear() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, { type: 'sawtooth', v: 0.08, lp: 3000, at: i * 0.1, send: 0.4 })); },
  heal() { [660, 880, 1100].forEach((f, i) => tone(f, 0.3, { type: 'sine', v: 0.1, at: i * 0.06 })); },
  ui() { tone(900, 0.05, { type: 'triangle', v: 0.08 }); },
  chest() { [523, 784, 1047, 1568].forEach((f, i) => tone(f, 0.4, { type: 'triangle', v: 0.12, at: i * 0.09, send: 0.4 })); },
};

/* ---------------- 음악: 16칸 시퀀서 ---------------- */
const N = s => 440 * Math.pow(2, (s - 69) / 12);
const SONGS = {
  battle: { bpm: 126, prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', arp: true, bass: 'x.xx.xx.x.xx.x.x', lead: 0.06 },
  boss: { bpm: 140, prog: [[50, 53, 57], [50, 53, 57], [46, 50, 53], [48, 52, 55]], kick: 'x..xx..xx..xx.x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', arp: true, bass: 'xxxxxxxxxxxxxxxx', lead: 0.08, dark: true },
  title: { bpm: 84, prog: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]], kick: '', snare: '', hat: '', arp: true, pad: true, bass: 'x.......x.......', lead: 0.04 },
};
let song = null, step = 0, nextT = 0, timer = null, songName = '';
export function playMusic(name) {
  if (!ctx || songName === name) return; songName = name; song = SONGS[name]; step = 0; nextT = ctx.currentTime + 0.08;
  if (!timer) timer = setInterval(sched, 25);
}
export function stopMusic() { songName = ''; song = null; }
function sched() {
  if (!ctx || !song) return;
  const spb = 60 / song.bpm / 4;
  while (nextT < ctx.currentTime + 0.12) { playStep(step, nextT, spb); step = (step + 1) % 64; nextT += spb; }
}
function playStep(s, t, spb) {
  const at = t - ctx.currentTime, i = s % 16, bar = Math.floor(s / 16), ch = song.prog[bar % song.prog.length];
  if (song.kick[i] === 'x') { tone(150, 0.28, { to: 42, slide: 0.12, v: 0.55, bus: musBus, at }); }
  if (song.snare[i] === 'x') { noise(0.16, { f: 1800, q: 0.7, v: 0.28, bus: musBus, at }); tone(190, 0.08, { type: 'triangle', v: 0.12, bus: musBus, at }); }
  if (song.hat[i] === 'x') noise(0.035, { f: 9000, q: 1.5, v: i % 4 === 2 ? 0.1 : 0.05, ft: 'highpass', bus: musBus, at });
  if (song.bass[i] === 'x') tone(N(ch[0] - 24), spb * 1.6, { type: 'sawtooth', v: song.dark ? 0.2 : 0.17, lp: song.dark ? 420 : 600, q: 4, bus: musBus, at });
  if (song.arp) {
    const notes = [ch[0], ch[1], ch[2], ch[0] + 12, ch[2], ch[1] + 12, ch[0] + 12, ch[2] + 12];
    const n = notes[(s * (song.dark ? 3 : 1)) % 8] + (song.dark ? 0 : 12);
    if (song.pad ? i % 2 === 0 : true) tone(N(n), spb * 0.9, { type: song.dark ? 'sawtooth' : 'square', v: song.lead, lp: song.dark ? 2200 : 3200, bus: musBus, at, send: 0.35 });
  }
  if (song.pad && i === 0) ch.forEach(n => tone(N(n), spb * 15, { type: 'sawtooth', v: 0.035, a: 0.6, lp: 900, bus: musBus, at, det: Math.random() * 12 - 6 }));
  if (!song.pad && i === 0 && bar % 2 === 0) ch.forEach(n => tone(N(n), spb * 14, { type: 'sawtooth', v: 0.022, a: 0.3, lp: 1400, bus: musBus, at, send: 0.2 }));
}
