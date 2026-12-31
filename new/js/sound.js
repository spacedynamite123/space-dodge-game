// All sound is made here by the browser: a small original tune and the effects. No music files, so no licences.
const Sound = (() => {
  let ac, musicBus, fxBus, noise, timer, step = 0, nextAt = 0, song = null, own = null, volM = 0.8, volF = 0.7;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  // chords and melody, as notes on a keyboard (69 is the A above middle C)
  const CH = { Am: [45, 57, 60, 64], F: [41, 57, 60, 65], C: [48, 55, 60, 64], G: [43, 55, 59, 62], E: [40, 56, 59, 64], Dm: [38, 57, 62, 65] };
  const _ = 0;
  const HOOK = [69, _, 72, _, 76, _, 74, 72, 69, _, _, 72, _, _, 69, _, 67, _, 72, _, 76, _, 79, 76, 74, _, _, 71, _, _, _, _];
  const REPLY = [81, _, 79, _, 76, _, 74, 76, 72, _, _, 69, _, 72, 74, _, 76, _, 74, _, 72, _, 67, 72, 71, _, 74, _, 76, _, _, _];
  const BOSS = [69, _, _, 69, _, 68, 69, _, 72, _, _, 71, _, 69, 68, _, 69, _, _, 69, _, 72, 76, _, 77, _, 76, _, 74, _, 71, _];
  const TUNEFUL = [...HOOK, ...REPLY].filter(Boolean);
  const SONGS = {
    theme: { bpm: 112, bars: 32, chords: ['Am', 'F', 'C', 'G'], lead: b => [null, HOOK, REPLY, HOOK][Math.floor(b / 8)], drums: b => (b >= 4 ? 1 : 0) },
    giant: { bpm: 126, bars: 16, chords: ['Am', 'F', 'Dm', 'E'], lead: b => (b >= 4 ? BOSS : null), drums: () => 2 },
  };
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); const press = ac.createDynamicsCompressor(); press.connect(ac.destination);
    musicBus = ac.createGain(); fxBus = ac.createGain(); musicBus.connect(press); fxBus.connect(press); Songs.attach(ac); level();
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function level() { Songs.volume(volM); if (!ac) return; musicBus.gain.setTargetAtTime(volM * volM * 0.55, ac.currentTime, 0.03); fxBus.gain.setTargetAtTime(volF * volF * 0.9, ac.currentTime, 0.02); }
  function tone(bus, type, f0, f1, t, len, vol, cut) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    let out = o; if (cut) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(200, cut * 0.35), t + len); o.connect(l); out = l; }
    out.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(bus, t, len, vol, f0, f1, type = 'bandpass') {
    const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; l.type = type; l.Q.value = 0.9;
    l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(l).connect(g).connect(bus); s.start(t, Math.random() * 0.4, len + 0.02);
  }
  function tick() {
    if (!song || !ac || ac.state !== 'running') return;
    const S = SONGS[song], len = 60 / S.bpm / 4; if (nextAt < ac.currentTime - 0.2) nextAt = ac.currentTime + 0.05;
    while (nextAt < ac.currentTime + 0.16) {
      const t = nextAt, bar = Math.floor(step / 16) % S.bars, i = step % 16, ch = CH[S.chords[bar % 4]], d = S.drums(bar), lead = S.lead(bar);
      if (i % 2 === 0) tone(musicBus, 'sawtooth', hz(ch[1 + [0, 1, 2, 1, 0, 2, 1, 2][i / 2]] + 12), hz(ch[1 + [0, 1, 2, 1, 0, 2, 1, 2][i / 2]] + 12), t, 0.2, 0.07, 2200);
      if ([0, 3, 6, 8, 11, 14].includes(i)) tone(musicBus, 'triangle', hz(ch[0]), hz(ch[0]), t, len * 2.4, 0.34);
      if (i === 0) for (const n of ch.slice(1)) tone(musicBus, 'triangle', hz(n), hz(n), t, len * 15, 0.05);
      if (lead && i % 2 === 0) { const n = lead[(bar % 4) * 8 + i / 2]; if (n) { tone(musicBus, 'square', hz(n), hz(n), t, len * 3.4, 0.075, 3200); tone(musicBus, 'sine', hz(n), hz(n), t + len * 3, len * 3, 0.04); } }
      if (d && (i === 0 || i === 8 || (d > 1 && i % 4 === 0))) tone(musicBus, 'sine', 130, 42, t, 0.16, 0.6);
      if (d && (i === 4 || i === 12)) hiss(musicBus, t, 0.13, 0.2, 1900, 1200);
      if (d && (i % 4 === 2 || (d > 1 && i % 2 === 0))) hiss(musicBus, t, 0.04, 0.09, 8500, 8000, 'highpass');
      step++; nextAt += len;
    }
  }
  const SCALE = [69, 72, 74, 76, 79, 81, 84, 86, 88, 91];
  const note = combo => SCALE[Math.min(SCALE.length - 1, Math.max(0, combo - 1))];
  const FX = {
    shoot: t => tone(fxBus, 'square', 920, 340, t, 0.07, 0.09, 4000),
    empty: t => tone(fxBus, 'triangle', 150, 110, t, 0.06, 0.2),
    spark: t => hiss(fxBus, t, 0.05, 0.12, 5200, 2600),
    crack: t => { hiss(fxBus, t, 0.2, 0.45, 3200, 500); tone(fxBus, 'triangle', 620, 190, t, 0.2, 0.25); },
    pop: t => { hiss(fxBus, t, 0.12, 0.28, 1700, 400); tone(fxBus, 'triangle', 330, 120, t, 0.12, 0.22); },
    // a click and a thump you can almost feel, then the whoosh
    dash: t => { hiss(fxBus, t, 0.03, 0.5, 3000, 1800); tone(fxBus, 'sine', 230, 52, t, 0.2, 0.85); tone(fxBus, 'triangle', 520, 130, t, 0.1, 0.3); hiss(fxBus, t + 0.01, 0.26, 0.5, 600, 4600); },
    early: t => { tone(fxBus, 'triangle', 190, 150, t, 0.05, 0.25); tone(fxBus, 'triangle', 150, 120, t + 0.07, 0.05, 0.2); },
    // each note you collect plays the next note of the song
    note: (t, e) => { const n = hz(TUNEFUL[e.n % TUNEFUL.length] + 12); tone(fxBus, 'triangle', n, n, t, 0.22, 0.24); tone(fxBus, 'sine', n * 2, n * 2, t, 0.12, 0.08); },
    star: (t, e) => [76, 81, 88].slice(0, e.n || 3).forEach((n, i) => { tone(fxBus, 'triangle', hz(n), hz(n), t + i * 0.1, 0.5, 0.32); tone(fxBus, 'square', hz(n), hz(n), t + i * 0.1, 0.2, 0.05, 3000); }),
    ready: t => tone(fxBus, 'sine', 880, 880, t, 0.09, 0.1),
    bounce: t => { tone(fxBus, 'square', 210, 90, t, 0.16, 0.2, 1500); hiss(fxBus, t, 0.08, 0.3, 900, 400); },
    // skims and slices climb the scale of the song, so a combo plays a melody
    skim: (t, e) => { const n = hz(note(e.combo)); tone(fxBus, 'triangle', n, n, t, 0.28, 0.32); tone(fxBus, 'sine', n * 2, n * 2, t + 0.05, 0.3, 0.12); },
    slice: (t, e) => { hiss(fxBus, t, 0.24, 0.5, 5200, 700); const n = note(e.combo); [0, 7, 12].forEach((d, i) => tone(fxBus, 'triangle', hz(n + d), hz(n + d), t + i * 0.035, 0.34, 0.2)); },
    hurt: t => { tone(fxBus, 'sawtooth', 300, 48, t, 0.45, 0.4, 1800); hiss(fxBus, t, 0.35, 0.6, 1300, 180); },
    lost: t => [69, 65, 60, 57, 45].forEach((n, i) => tone(fxBus, 'triangle', hz(n), hz(n - 1), t + 0.25 + i * 0.15, 0.4, 0.3)),
    giant: t => { tone(fxBus, 'sawtooth', 58, 41, t, 1.5, 0.45, 700); hiss(fxBus, t, 1.2, 0.25, 180, 420); },
    throw: t => hiss(fxBus, t, 0.3, 0.4, 420, 1700),
    slam: t => { tone(fxBus, 'sine', 115, 26, t, 0.6, 0.95); hiss(fxBus, t, 0.5, 0.7, 700, 90, 'lowpass'); },
    open: t => [76, 81].forEach((n, i) => tone(fxBus, 'square', hz(n), hz(n), t + i * 0.09, 0.2, 0.12, 3500)),
    strike: (t, e) => { FX.slam(t); FX.slice(t, e); },
    won: t => [69, 72, 76, 81, 84, 88].forEach((n, i) => { tone(fxBus, 'triangle', hz(n), hz(n), t + 0.4 + i * 0.11, 0.7, 0.28); tone(fxBus, 'square', hz(n - 12), hz(n - 12), t + 0.4 + i * 0.11, 0.4, 0.06, 2500); }),
    count: t => tone(fxBus, 'triangle', 520, 520, t, 0.12, 0.3),
  };
  const lastAt = {};
  return {
    start,
    play(type, e = {}) { if (!ac || ac.state !== 'running' || !FX[type] || e.quiet) return; const t = ac.currentTime; if (t - (lastAt[type] || 0) < 0.03) return; lastAt[type] = t; FX[type](t, e); },
    // music('theme') starts or carries on, music('theme', true) starts from the top, hold() lifts the needle
    // with your own songs on, they simply carry on through menus, runs and the boss
    music(name, restart) { if (!ac) return; if (own) { song = name; own.play(); return; } if (name !== song || restart) step = 0; song = name; clearInterval(timer); nextAt = ac.currentTime + 0.06; timer = setInterval(tick, 40); },
    hold() { clearInterval(timer); timer = null; own?.pause(); },
    rest() { if (!own) this.hold(); }, // the end of a run: the game's tune stops, your songs do not
    use(player) { if (player === own) return; const on = this.playing; this.hold(); own = player; if (on) this.music('theme', true); },
    get own() { return !!own; },
    volumes(m, f) { volM = m; volF = f; level(); },
    get playing() { return own ? own.playing : !!timer; },
    get place() { if (own) return own.place; const S = SONGS[song || 'theme']; return (step % (S.bars * 16)) / (S.bars * 16); },
    get length() { const S = SONGS.theme; return S.bars * 4 * 60 / S.bpm; },
    get beat() { return step / 4; },
  };
})();
