// 월하검 — WebAudio 합성 사운드 (외부 음원 없음)
// 가야금풍 뜯는 소리는 Karplus-Strong, 장구·북은 노이즈+사인, 범종은 부분음 합성.
let ctx = null, master = null, musicBus = null, sfxBus = null, verb = null;
let muted = false;
const plucks = new Map();
const noiseBuf = { b: null };

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.42; musicBus.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(comp);
  // 간단한 리버브 (임펄스 응답 합성)
  verb = ctx.createConvolver();
  const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  verb.buffer = ir;
  const vg = ctx.createGain(); vg.gain.value = 0.32; verb.connect(vg); vg.connect(comp);
  const nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  noiseBuf.b = nb;
}
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, ctx.currentTime, 0.05); }
export function isMuted() { return muted; }
const now = () => ctx.currentTime;

function env(g, t, a, peak, d, sus = 0.0001) {
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(sus, t + a + d);
}
function noise(t, dur, { type = 'bandpass', f0 = 2000, f1 = 600, q = 1, vol = 0.4, bus = sfxBus, rev = 0 } = {}) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf.b; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  const g = ctx.createGain(); env(g, t, 0.005, vol, dur);
  s.connect(f); f.connect(g); g.connect(bus); if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r); r.connect(verb); }
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
function tone(t, dur, { type = 'sine', f0 = 440, f1 = null, vol = 0.3, a = 0.005, bus = sfxBus, rev = 0, vib = 0 } = {}) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1); }
  const g = ctx.createGain(); env(g, t, a, vol, dur);
  o.connect(g); g.connect(bus); if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r); r.connect(verb); }
  o.start(t); o.stop(t + a + dur + 0.05);
}
// Karplus-Strong 현 (가야금풍)
function pluckBuf(freq) {
  const k = Math.round(freq * 4) / 4; if (plucks.has(k)) return plucks.get(k);
  const sr = ctx.sampleRate, N = Math.round(sr / freq), len = Math.floor(sr * 2.2);
  const b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(N);
  for (let i = 0; i < N; i++) ring[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / N * Math.PI));
  let p = 0, damp = 0.4968 + Math.min(0.0028, freq / 300000);
  for (let i = 0; i < len; i++) { const n = (p + 1) % N; const v = (ring[p] + ring[n]) * damp; d[i] = ring[p]; ring[p] = v; p = n; }
  plucks.set(k, b); return b;
}
function pluck(t, freq, vol = 0.5, bend = 0) {
  const s = ctx.createBufferSource(); s.buffer = pluckBuf(freq);
  if (bend) { s.playbackRate.setValueAtTime(1, t + 0.12); s.playbackRate.linearRampToValueAtTime(Math.pow(2, bend / 12), t + 0.32); }
  const g = ctx.createGain(); g.gain.value = vol;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3200;
  s.connect(f); f.connect(g); g.connect(musicBus); const r = ctx.createGain(); r.gain.value = 0.5; g.connect(r); r.connect(verb);
  s.start(t); s.stop(t + 2.2);
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

/* ---------------- 효과음 ---------------- */
export const sfx = {
  swing(lv = 1) { if (!ctx) return; const t = now(); noise(t, 0.13 + lv * 0.03, { f0: 5200, f1: 900, q: 1.4, vol: 0.32 + lv * 0.05 }); tone(t, 0.08, { type: 'triangle', f0: 900 + lv * 120, f1: 300, vol: 0.06 }); },
  hit(big = false) { if (!ctx) return; const t = now(); tone(t, big ? 0.22 : 0.13, { f0: big ? 150 : 190, f1: 45, vol: big ? 0.6 : 0.45 }); noise(t, 0.06, { type: 'highpass', f0: 3000, f1: 2000, vol: 0.35 }); tone(t, 0.05, { type: 'square', f0: 1600, f1: 700, vol: 0.06 }); },
  hurt() { if (!ctx) return; const t = now(); tone(t, 0.25, { type: 'sawtooth', f0: 300, f1: 90, vol: 0.18 }); noise(t, 0.15, { f0: 1200, f1: 300, vol: 0.3 }); },
  jump() { if (!ctx) return; const t = now(); tone(t, 0.09, { type: 'square', f0: 330, f1: 660, vol: 0.06 }); noise(t, 0.08, { f0: 2400, f1: 1200, vol: 0.1 }); },
  land() { if (!ctx) return; const t = now(); tone(t, 0.08, { f0: 110, f1: 50, vol: 0.25 }); noise(t, 0.06, { type: 'lowpass', f0: 800, f1: 200, vol: 0.15 }); },
  dash() { if (!ctx) return; const t = now(); noise(t, 0.22, { type: 'bandpass', f0: 600, f1: 3800, q: 0.8, vol: 0.32 }); },
  yelp() { if (!ctx) return; const t = now(); tone(t, 0.12, { type: 'square', f0: 820, f1: 1300, vol: 0.05 }); tone(t + 0.07, 0.1, { type: 'square', f0: 1200, f1: 600, vol: 0.05 }); },
  fire() { if (!ctx) return; const t = now(); noise(t, 0.25, { f0: 900, f1: 2600, q: 0.7, vol: 0.22 }); tone(t, 0.2, { f0: 520, f1: 260, vol: 0.06, type: 'triangle' }); },
  boom() { if (!ctx) return; const t = now(); noise(t, 0.5, { type: 'lowpass', f0: 2200, f1: 80, vol: 0.55, rev: 0.4 }); tone(t, 0.4, { f0: 90, f1: 30, vol: 0.6 }); },
  pillar() { if (!ctx) return; const t = now(); tone(t, 0.6, { type: 'sawtooth', f0: 1800, f1: 240, vol: 0.08, rev: 0.6 }); noise(t, 0.5, { f0: 4000, f1: 600, vol: 0.3, rev: 0.4 }); },
  warn() { if (!ctx) return; const t = now(); tone(t, 0.18, { type: 'triangle', f0: 1320, vol: 0.08, rev: 0.4 }); },
  skill() { if (!ctx) return; const t = now(); [0, 4, 7, 12, 16].forEach((s, i) => tone(t + i * 0.035, 0.6, { type: 'triangle', f0: hz(74 + s), vol: 0.07, rev: 0.7 })); noise(t, 0.45, { f0: 6000, f1: 800, vol: 0.3, rev: 0.5 }); },
  pickup() { if (!ctx) return; const t = now(); [0, 5, 9].forEach((s, i) => tone(t + i * 0.05, 0.14, { type: 'triangle', f0: hz(84 + s), vol: 0.08, rev: 0.3 })); },
  blink() { if (!ctx) return; const t = now(); tone(t, 0.3, { type: 'sine', f0: 1800, f1: 200, vol: 0.12, rev: 0.6 }); noise(t, 0.3, { f0: 5000, f1: 500, vol: 0.15, rev: 0.5 }); },
  roar() { if (!ctx) return; const t = now(); tone(t, 1.3, { type: 'sawtooth', f0: 140, f1: 70, vol: 0.28, vib: 9, rev: 0.6 }); tone(t, 1.3, { type: 'sawtooth', f0: 212, f1: 104, vol: 0.14, vib: 12, rev: 0.6 }); noise(t, 1.1, { type: 'lowpass', f0: 1600, f1: 200, vol: 0.4, rev: 0.6 }); },
  bell() { if (!ctx) return; const t = now(); [[1, 0.35, 4.5], [2.76, 0.16, 2.6], [5.4, 0.08, 1.6], [8.93, 0.04, 0.9], [0.5, 0.2, 5]].forEach(([r, v, d]) => tone(t, d, { f0: 98 * r, vol: v, a: 0.004, rev: 0.8, bus: musicBus })); },
  parry() { if (!ctx) return; const t = now(); [2400, 3610, 5220].forEach((f, i) => tone(t, 0.5 - i * 0.1, { type: 'sine', f0: f, vol: 0.12 - i * 0.03, a: 0.001, rev: 0.5 })); noise(t, 0.05, { type: 'highpass', f0: 6000, f1: 4000, vol: 0.4 }); },
  crit() { if (!ctx) return; const t = now(); tone(t, 0.3, { f0: 120, f1: 35, vol: 0.7 }); noise(t, 0.2, { type: 'highpass', f0: 4000, f1: 1500, vol: 0.4 }); tone(t, 0.25, { type: 'square', f0: 2200, f1: 900, vol: 0.06, rev: 0.4 }); },
  soul() { if (!ctx) return; const t = now(); tone(t, 0.07, { type: 'triangle', f0: hz(88 + Math.floor(Math.random() * 4) * 2), vol: 0.045, rev: 0.3 }); },
  chest() { if (!ctx) return; const t = now(); tone(t, 0.12, { f0: 160, f1: 90, vol: 0.4 }); [0, 4, 7, 11, 14].forEach((s, i) => pluck(t + 0.08 + i * 0.06, hz(72 + s), 0.5)); },
  crumble() { if (!ctx) return; const t = now(); noise(t, 0.7, { type: 'lowpass', f0: 1800, f1: 120, vol: 0.6, rev: 0.3 }); for (let i = 0; i < 5; i++) tone(t + i * 0.07, 0.1, { f0: 140 - i * 15, f1: 60, vol: 0.3 }); },
  wall() { if (!ctx) return; const t = now(); noise(t, 0.06, { f0: 1800, f1: 900, vol: 0.16 }); tone(t, 0.05, { f0: 220, f1: 120, vol: 0.12 }); },
  buy() { if (!ctx) return; const t = now(); [0, 7, 12].forEach((s, i) => tone(t + i * 0.06, 0.2, { type: 'square', f0: hz(79 + s), vol: 0.05, rev: 0.3 })); },
  ui() { if (!ctx) return; const t = now(); tone(t, 0.06, { type: 'square', f0: 990, vol: 0.05 }); },
  die() { if (!ctx) return; const t = now(); tone(t, 1.2, { type: 'triangle', f0: 440, f1: 110, vol: 0.2, rev: 0.6 }); },
  // 칼과 칼이 부딪는 쇳소리 (합)
  clang() { if (!ctx) return; const t = now(); [1870, 2950, 4410, 6230].forEach((f, i) => tone(t, 0.7 - i * 0.12, { type: i % 2 ? 'square' : 'sine', f0: f, f1: f * 0.985, vol: 0.13 - i * 0.025, a: 0.001, rev: 0.55 })); noise(t, 0.08, { type: 'highpass', f0: 7000, f1: 3500, vol: 0.5 }); tone(t, 0.12, { f0: 260, f1: 90, vol: 0.35 }); },
  // 막을 수 있는 공격의 하얀 번쩍임
  glint() { if (!ctx) return; const t = now(); tone(t, 0.32, { type: 'sine', f0: 3520, f1: 3400, vol: 0.09, a: 0.002, rev: 0.6 }); tone(t + 0.04, 0.25, { type: 'sine', f0: 5280, vol: 0.05, a: 0.002, rev: 0.6 }); },
  // 막을 수 없는 공격: 낮은 북 + 경고음
  danger() { if (!ctx) return; const t = now(); tone(t, 0.3, { type: 'sawtooth', f0: 220, f1: 200, vol: 0.12, rev: 0.3 }); tone(t, 0.3, { type: 'sawtooth', f0: 233, f1: 212, vol: 0.1, rev: 0.3 }); tone(t, 0.25, { f0: 80, f1: 40, vol: 0.45 }); },
  thud() { if (!ctx) return; const t = now(); tone(t, 0.45, { f0: 70, f1: 28, vol: 0.75 }); noise(t, 0.35, { type: 'lowpass', f0: 900, f1: 90, vol: 0.55, rev: 0.25 }); },
  issen() { if (!ctx) return; const t = now(); noise(t, 0.5, { type: 'bandpass', f0: 9000, f1: 700, q: 0.6, vol: 0.55, rev: 0.6 }); tone(t, 0.9, { type: 'sine', f0: 2600, f1: 1300, vol: 0.12, rev: 0.8 }); tone(t + 0.05, 0.7, { f0: 110, f1: 30, vol: 0.7 }); },
  break_() { if (!ctx) return; const t = now(); [0, 3, 7].forEach((s2, i) => tone(t + i * 0.04, 0.35, { type: 'square', f0: hz(86 + s2), vol: 0.06, rev: 0.5 })); noise(t, 0.3, { type: 'highpass', f0: 5000, f1: 2000, vol: 0.35, rev: 0.4 }); tone(t, 0.3, { f0: 160, f1: 50, vol: 0.5 }); },
  win() { if (!ctx) return; const t = now(); [62, 65, 67, 69, 72, 74, 77].forEach((m, i) => pluck(t + i * 0.09, hz(m), 0.6)); },
};

/* ---------------- 음악 시퀀서 ---------------- */
// 12스텝(3분할 4박) 장단. D=덩(양손) K=쿵 t=덕(채) .=쉼
const JANG = {
  gutgeori: 'D..t.tK..t.t',
  hwimori: 'D.tK.tD.tK.t',
};
// 계면조풍 선율(미디 음, 0=쉼, -1=이전음 유지). 한 마디=12스텝
const TUNES = {
  court: { bpm: 72, jang: 'gutgeori', root: 50, melody: [
    69, 0, 0, 67, 0, 69, 72, 0, 0, 0, 0, 0, 74, 0, 72, 0, 69, 0, 67, 0, 0, 0, 0, 0,
    69, 0, 72, 0, 74, 0, 76, 0, 0, 74, 0, 72, 69, 0, 0, 0, 0, 0, 67, 0, 64, 0, 62, 0,
    62, 0, 0, 64, 0, 67, 69, 0, 0, 67, 0, 64, 67, 0, 0, 0, 69, 0, 72, 0, 0, 0, 0, 0,
    74, 0, 76, 0, 74, 0, 72, 0, 69, 0, 0, 0, 67, 0, 69, 0, 64, 0, 62, 0, 0, 0, 0, 0] },
  gates: { bpm: 84, jang: 'gutgeori', root: 52, melody: [
    71, 0, 0, 69, 0, 71, 74, 0, 76, 0, 0, 0, 74, 0, 71, 0, 69, 0, 67, 0, 69, 0, 0, 0,
    64, 0, 67, 0, 69, 0, 71, 0, 0, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 71, 0, 0, 0,
    71, 0, 74, 0, 0, 76, 0, 74, 71, 0, 69, 0, 67, 0, 0, 69, 0, 71, 0, 0, 0, 0, 0, 0,
    76, 0, 0, 74, 0, 71, 69, 0, 67, 0, 64, 0, 67, 0, 69, 0, 71, 0, 0, 0, 0, 0, 0, 0] },
  boss: { bpm: 128, jang: 'hwimori', root: 50, melody: [
    74, 0, 72, 74, 0, 77, 76, 0, 74, 72, 0, 69, 72, 0, 69, 67, 0, 69, 0, 0, 62, 0, 0, 0,
    74, 0, 72, 74, 0, 77, 79, 0, 77, 76, 0, 74, 77, 0, 76, 74, 0, 72, 74, 0, 0, 0, 0, 0] },
  // 도깨비 마당: 자진모리풍으로 굵고 흥겹게
  dok: { bpm: 112, jang: 'hwimori', root: 45, melody: [
    69, 0, 0, 72, 0, 69, 67, 0, 64, 0, 0, 0, 62, 0, 64, 67, 0, 64, 62, 0, 57, 0, 0, 0,
    69, 0, 72, 74, 0, 72, 76, 0, 74, 72, 0, 69, 67, 0, 69, 64, 0, 62, 64, 0, 0, 0, 0, 0] },
  // 저승 다리: 느리고 날카로운 단조
  duel: { bpm: 96, jang: 'gutgeori', root: 47, melody: [
    71, 0, 0, 0, 74, 0, 71, 0, 70, 0, 0, 0, 0, 0, 66, 0, 0, 0, 67, 0, 0, 0, 0, 0,
    71, 0, 74, 0, 76, 0, 78, 0, 0, 0, 76, 0, 74, 0, 71, 0, 70, 0, 71, 0, 0, 0, 0, 0] },
  boss2: { bpm: 142, jang: 'hwimori', root: 49, melody: [
    73, 0, 76, 78, 0, 76, 73, 0, 71, 73, 0, 0, 78, 0, 81, 80, 0, 78, 76, 0, 73, 0, 0, 0,
    73, 0, 76, 78, 0, 81, 83, 0, 81, 80, 0, 78, 81, 0, 80, 78, 0, 76, 73, 0, 0, 0, 0, 0] },
};
let seq = null;
export function playMusic(name) {
  if (!ctx) return; stopMusic();
  const tune = TUNES[name]; if (!tune) return;
  const stepDur = 60 / tune.bpm / 3; // 한 박 = 3스텝
  let step = 0, next = now() + 0.1;
  const pat = JANG[tune.jang], boss = name.startsWith('boss') || name === 'dok' || name === 'duel';
  // 저음 지속음
  const dr = ctx.createOscillator(), dr2 = ctx.createOscillator(), dg = ctx.createGain(), df = ctx.createBiquadFilter();
  dr.type = 'triangle'; dr.frequency.value = hz(tune.root - 12); dr2.type = 'sawtooth'; dr2.frequency.value = hz(tune.root - 5);
  df.type = 'lowpass'; df.frequency.value = boss ? 520 : 340; dg.gain.value = 0;
  dg.gain.linearRampToValueAtTime(boss ? 0.07 : 0.05, now() + 3);
  dr.connect(df); dr2.connect(df); df.connect(dg); dg.connect(musicBus); dr.start(); dr2.start();
  const tick = () => {
    while (next < now() + 0.25) {
      const s = step % 12, m = tune.melody[step % tune.melody.length], t = next;
      const c = pat[s];
      if (c === 'D') { tone(t, boss ? 0.28 : 0.4, { f0: boss ? 95 : 82, f1: 42, vol: boss ? 0.5 : 0.38, bus: musicBus }); noise(t, 0.05, { type: 'highpass', f0: 2500, f1: 1800, vol: 0.12, bus: musicBus }); }
      if (c === 'K') tone(t, 0.3, { f0: 70, f1: 38, vol: 0.4, bus: musicBus });
      if (c === 't') noise(t, 0.045, { type: 'bandpass', f0: 3200, f1: 2600, q: 3, vol: 0.18, bus: musicBus });
      if (m > 0) { pluck(t, hz(m), boss ? 0.42 : 0.5, (step % 24 === 5) ? 1 : 0); if (boss && s % 6 === 0) pluck(t, hz(m - 12), 0.35); }
      if (boss && s % 3 === 0) pluck(t, hz(tune.root + (s < 6 ? 0 : 7) - 12), 0.32);
      if (name === 'boss2' && s % 2 === 0) tone(t, stepDur * 1.6, { type: 'sawtooth', f0: hz((m > 0 ? m : tune.root + 24) + 12), vol: 0.018, vib: 6, bus: musicBus });
      next += stepDur; step++;
    }
  };
  tick();
  seq = { id: setInterval(tick, 60), stop: () => { dg.gain.setTargetAtTime(0, now(), 0.3); dr.stop(now() + 1.2); dr2.stop(now() + 1.2); } };
}
export function stopMusic() { if (seq) { clearInterval(seq.id); seq.stop(); seq = null; } }
