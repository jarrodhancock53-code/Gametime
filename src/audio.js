// All sound is synthesised. Nothing plays until the first touch.
const Snd = (() => {
  let ac, out, mus, noise, muted = false, last = {}, mode = 0, step = 0, nextT = 0, timer = 0;
  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => {}); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    try {
      ac = new C(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.connect(ac.destination);
      out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(comp); mus = ac.createGain(); mus.gain.value = 0.32; mus.connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; }
      ac.resume().catch(() => {}); nextT = ac.currentTime + 0.1; clearInterval(timer); timer = setInterval(music, 60);
    } catch (e) { ac = null; }
  }
  const ok = (k, gap) => { if (!ac || muted || ac.state !== 'running') return false; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return false; last[k] = t; return true; };
  function tone(f0, f1, dur, vol, type = 'sine', at = 0, dst = out) { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02); }
  function hiss(f0, f1, dur, vol, q = 1, type = 'bandpass', at = 0, dst = out) { const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02); }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const pluck = (n, vol, at, dst = out, d = 0.28) => { tone(hz(n), hz(n), d, vol, 'triangle', at, dst); tone(hz(n + 12), hz(n + 12), d * 0.4, vol * 0.35, 'sine', at, dst); };
  // little sea-shanty loop: bass, marimba, shaker. Busier during bosses.
  const CH = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]], CB = [[45, 57, 60, 64], [44, 56, 59, 64], [45, 57, 60, 64], [40, 56, 59, 62]], ME = [1, 3, 2, 3, 1, 3, 2, 1, 2, 3, 1, 2, 3, 1, 2, 3];
  function music() {
    if (!ac || ac.state !== 'running') return; const t = ac.currentTime; if (nextT < t - 0.3) nextT = t + 0.05;
    while (nextT < t + 0.16) { const at = nextT - t, bar = (step >> 4) % 4, i = step & 15, c = (mode === 2 ? CB : CH)[bar], sp = mode === 2 ? 0.108 : mode === 1 ? 0.125 : 0.15;
      if (!muted) { if (i % 4 === 0 || (mode === 2 && i % 4 === 3)) tone(hz(c[0]) * (i === 8 ? 1.5 : 1), hz(c[0]) * (i === 8 ? 1.5 : 1), 0.24, 0.55, 'triangle', at, mus); if (i % 2 === 0 || (mode && (i * 7 + bar) % 5 === 0)) pluck(c[ME[(i + bar * 3) & 15]] + (i > 9 ? 12 : 0), mode ? 0.24 : 0.16, at, mus, 0.22); if (mode && i % 2) hiss(7000, 6000, 0.04, 0.12, 1, 'highpass', at, mus); if (mode && i % 8 === 4) hiss(1800, 900, 0.1, 0.3, 0.8, 'bandpass', at, mus); if (mode === 2 && i % 4 === 0) tone(120, 45, 0.14, 0.8, 'sine', at, mus); }
      nextT += sp; step++; }
  }
  let fc = 0, fT = 0, combo = 0, comboT = 0;
  return {
    init, setMode: m => { mode = m; }, get muted() { return muted; }, get state() { return ac ? ac.state : 'none'; },
    mute(v) { muted = v; if (out) out.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.02); }, pause() { if (ac && ac.state === 'running') ac.suspend().catch(() => {}); }, resume() { if (ac) ac.resume().catch(() => {}); },
    shoot(n, fr) { if (ok('sh', 0.075)) { const v = 0.05 + Math.min(0.07, n * 0.004); tone(fr ? 900 : 620 + Math.random() * 80, 170, 0.07, v, 'square'); hiss(3200, 900, 0.05, v * 1.1); } },
    hit() { if (ok('hit', 0.045)) hiss(2400, 1100, 0.035, 0.07, 2); },
    kill() { if (!ac) return; const t = ac.currentTime; combo = t - comboT < 0.5 ? Math.min(14, combo + 1) : 0; comboT = t; if (ok('k', 0.04)) { tone(320 + combo * 32, 90, 0.11, 0.17, 'triangle'); hiss(1500, 300, 0.09, 0.16); } },
    fish() { if (ok('fi', 0.04)) { const t = ac.currentTime; fc = t - fT < 0.6 ? Math.min(9, fc + 1) : 0; fT = t; pluck(79 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][fc], 0.13, 0, out, 0.14); } },
    smash() { if (ok('cr', 0.05)) { hiss(900, 160, 0.26, 0.5, 0.7); tone(190, 50, 0.22, 0.4, 'triangle'); } }, boom() { if (ok('bo', 0.08)) { hiss(700, 60, 0.6, 0.8, 0.5, 'lowpass'); tone(110, 28, 0.5, 0.7); } },
    gate(good) { if (ok('g', 0.1)) { if (good) [0, 4, 7, 12].forEach((n, i) => pluck(72 + n, 0.22, i * 0.05)); else { tone(260, 90, 0.35, 0.25, 'sawtooth'); tone(200, 70, 0.35, 0.2, 'square', 0.06); } } },
    ping() { if (ok('pg', 0.09)) { tone(2300, 1900, 0.09, 0.05, 'triangle'); tone(3450, 3000, 0.05, 0.025, 'sine'); } },
    tick(p) { if (ok('t', 0.05)) tone(700 + p * 700, 760 + p * 760, 0.05, 0.07, 'sine'); }, power() { if (ok('p', 0.1)) { [0, 7, 12, 16].forEach((n, i) => pluck(69 + n, 0.2, i * 0.045)); hiss(500, 5000, 0.3, 0.12); } },
    frenzy() { if (ok('f', 0.2)) { hiss(300, 4500, 0.5, 0.35); [0, 5, 9, 12, 17].forEach((n, i) => pluck(67 + n, 0.22, i * 0.05)); } }, hurt() { if (ok('h', 0.09)) { tone(420, 130, 0.16, 0.24, 'square'); hiss(900, 300, 0.1, 0.2); } },
    warn() { if (ok('w', 0.2)) { tone(520, 520, 0.1, 0.16, 'square'); tone(520, 520, 0.1, 0.16, 'square', 0.16); } }, slam() { if (ok('sl', 0.08)) { tone(130, 32, 0.4, 0.85); hiss(500, 80, 0.32, 0.6, 0.6, 'lowpass'); } },
    roar() { if (ok('r', 0.5)) { tone(95, 48, 0.9, 0.5, 'sawtooth'); tone(141, 60, 0.9, 0.28, 'square', 0.03); hiss(420, 120, 0.9, 0.5, 0.8); } }, bossDie() { if (ok('bd', 0.5)) { hiss(900, 40, 1.4, 0.9, 0.4, 'lowpass'); tone(160, 24, 1.2, 0.8); [0, 4, 7, 12, 16, 19].forEach((n, i) => pluck(60 + n, 0.25, 0.55 + i * 0.09)); } },
    win() { if (ok('wi', 0.5)) [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => pluck(67 + n, 0.26, i * 0.09, out, 0.4)); }, lose() { if (ok('lo', 0.5)) [7, 5, 3, 0].forEach((n, i) => pluck(57 + n, 0.26, i * 0.15, out, 0.4)); },
    milestone() { if (ok('ms', 0.3)) [0, 4, 7, 12, 16, 12, 16, 19].forEach((n, i) => pluck(72 + n, 0.2, i * 0.055)); },
    coin() { if (ok('c', 0.05)) { tone(1320, 1320, 0.05, 0.09, 'square'); tone(1760, 1760, 0.12, 0.09, 'square', 0.045); } }, buy() { if (ok('b', 0.08)) [0, 5, 9, 12].forEach((n, i) => pluck(74 + n, 0.2, i * 0.05)); }, tap() { if (ok('ta', 0.03)) tone(520, 380, 0.05, 0.12, 'triangle'); }, no() { if (ok('no', 0.1)) tone(200, 150, 0.12, 0.16, 'square'); }, sizzle() { if (ok('sz', 0.12)) hiss(5200, 3800, 0.2, 0.1, 0.6, 'highpass'); },
  };
})();
