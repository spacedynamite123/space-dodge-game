// Draws a run: the world, the planets, the Giant, sparks and score. It reads the run but never changes it.
const View = (() => {
  const c = $('game'), g = c.getContext('2d'), P = W[0];
  let cw = 0, ch = 0, s = 1, VW = 0, VH = 0, ox = 0, fw = 0, fh = 0;
  let sparks = [], halves = [], words = [], rings = [], shake = 0, flash = 0, dashFx = null, freeze = 0, readyGlow = 0, early = 0, starPop = 0, kick = { x: 0, y: 0 };
  const opt = { shake: 1, flash: 1 };

  // the playfield is measured in its own units, so the game plays the same on every screen
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2); cw = c.clientWidth; ch = c.clientHeight; // less than the window when a video sits beside the game
    c.width = Math.round(cw * d); c.height = Math.round(ch * d);
    if (cw / ch < 0.8) { s = cw / 460; fw = 460; } else { s = ch / 720; fw = Math.min(cw / s, 1300); }
    VW = cw / s; VH = ch / s; fh = VH; ox = (VW - fw) / 2; clearSprites(Math.min(3, d * s));
    return { fw, fh };
  }
  const prep = (scale = s) => { const d = c.width / cw; g.setTransform(d * scale, 0, 0, d * scale, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 1; };
  function clear() { sparks = []; halves = []; words = []; rings = []; shake = flash = freeze = readyGlow = early = starPop = 0; kick.x = kick.y = 0; dashFx = null; }

  function burst(x, y, n, speed, size = 3, col) {
    for (let i = 0; i < n && sparks.length < 260; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: size * (0.5 + Math.random() * 0.8), t: 0, life: 0.4 + Math.random() * 0.5, col: col || (i % 2 ? P.two : P.line) }); }
  }
  function react(e, run) {
    const at = [e.x, e.y];
    if (e.type === 'spark') burst(...at, 3, 160, 2, P.two);
    else if (e.type === 'crack') { burst(...at, 10, 220, 2.5, P.two); shake = Math.max(shake, e.r > 90 ? 9 : 2); }
    else if (e.type === 'pop') burst(...at, Math.min(16, 5 + e.r / 4), 90 + e.r * 3, 2.6);
    else if (e.type === 'slice') { halves.push({ ...e, t: 0, life: 1.1 }); burst(...at, 14, 120 + e.r * 3.4, 3); shake = Math.max(shake, 3 + e.r / 22); freeze = 0.035; }
    else if (e.type === 'dash') { // the push you feel: the whole view is thrown back, and the engine blasts behind the ship
      dashFx = { x: e.x, y: e.y, t: 0 }; kick.x = -e.dx * 15; kick.y = -e.dy * 15; shake = Math.max(shake, 2.5); rings.push({ x: e.x, y: e.y, r: 12, to: 76, t: 0, life: 0.3, col: P.line });
      const back = Math.atan2(-e.dy, -e.dx); for (let i = 0; i < 16; i++) { const a = back + (Math.random() - 0.5) * 1.1, v = 180 + Math.random() * 480; sparks.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.5 + Math.random() * 2.5, t: 0, life: 0.25 + Math.random() * 0.3, col: i % 3 ? P.flame : '#fff' }); }
    }
    else if (e.type === 'early') early = 1;
    else if (e.type === 'note') burst(...at, 4, 120, 2, P.two);
    else if (e.type === 'star') { starPop = 1; rings.push({ x: e.x, y: e.y, r: 20, to: 150, t: 0, life: 0.7, col: P.two }); words.push({ x: e.x - 60, y: e.y - 62, text: ['One star!', 'Two stars!', 'Three stars!'][e.n - 1], t: -0.6 }); }
    else if (e.type === 'skim') rings.push({ x: e.x, y: e.y, r: 30, to: 62, t: 0, life: 0.35, col: P.two });
    else if (e.type === 'bounce') { burst(...at, 8, 200, 2.5, '#fff'); shake = Math.max(shake, 5); }
    else if (e.type === 'ready') readyGlow = 1;
    else if (e.type === 'hurt') { burst(...at, 26, 300, 3.4, P.flame); shake = 14; flash = 0.45; freeze = 0.08; }
    else if (e.type === 'lost') { burst(...at, 40, 380, 4, P.flame); rings.push({ x: e.x, y: e.y, r: 10, to: 260, t: 0, life: 0.9, col: P.flame }); }
    else if (e.type === 'slam') { shake = 18; for (let i = 0; i < 26; i++) sparks.push({ x: e.x + (Math.random() - 0.5) * 240, y: e.y - 10, vx: (Math.random() - 0.5) * 700, vy: -Math.random() * 420, r: 2 + Math.random() * 3, t: 0, life: 0.7, col: i % 2 ? P.two : P.line }); }
    else if (e.type === 'giant') shake = 5;
    else if (e.type === 'strike') { burst(...at, 46, 460, 4); shake = 16; flash = 0.5; freeze = 0.11; rings.push({ x: e.x, y: e.y, r: e.r, to: e.r * 2.6, t: 0, life: 0.6, col: P.two }); }
    else if (e.type === 'won') { halves.push({ ...e, vx: 0, vy: 0, t: 0, life: 3, boss: true }); burst(...at, 90, 620, 5); for (let i = 0; i < 3; i++) rings.push({ x: e.x, y: e.y, r: e.r, to: e.r * (3 + i * 2), t: -i * 0.18, life: 1.3, col: P.line }); }
    else if (e.type === 'word') words.push({ x: e.x, y: e.y, text: e.text, t: 0 });
  }
  function step(dt) {
    for (const p of sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 2.4 * dt; p.vy *= 1 - 2.4 * dt; }
    for (const h of halves) { h.t += dt; h.x += h.vx * dt * 0.7; h.y += h.vy * dt * 0.7; }
    for (const w of words) { w.t += dt; w.y -= 26 * dt; } for (const r of rings) r.t += dt; if (dashFx) dashFx.t += dt;
    sparks = sparks.filter(p => p.t < p.life); halves = halves.filter(p => p.t < p.life); words = words.filter(p => p.t < 1); rings = rings.filter(p => p.t < p.life);
    kick.x *= Math.exp(-15 * dt); kick.y *= Math.exp(-15 * dt); early = Math.max(0, early - dt * 4); starPop = Math.max(0, starPop - dt * 1.6);
    shake *= Math.exp(-7 * dt); flash = Math.max(0, flash - dt * 1.8); readyGlow = Math.max(0, readyGlow - dt * 3);
  }
  const takeFreeze = () => { const f = freeze; freeze = 0; return f; };

  // ---------- notes and stars ----------
  function note(g, x, y, z, a = 1, glow = 0.8) {
    g.globalAlpha = a; g.fillStyle = P.two; g.beginPath(); g.ellipse(x - z * 0.22, y + z * 0.36, z * 0.3, z * 0.23, -0.35, 0, TAU); g.fill(); g.globalAlpha = 1;
    tube(g, () => { g.moveTo(x + z * 0.05, y + z * 0.32); g.lineTo(x + z * 0.05, y - z * 0.5); g.quadraticCurveTo(x + z * 0.14, y - z * 0.2, x + z * 0.4, y - z * 0.1); }, P.two, Math.max(1.6, z * 0.12), a, glow);
  }
  function star(g, x, y, r, full, size = 1) { // full goes from 0 to 1, filling from the left
    const path = () => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = (i % 2 ? r * 0.5 : r) * size; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };
    g.lineWidth = 1.6; g.strokeStyle = g.fillStyle = P.two; g.globalAlpha = full >= 1 ? 1 : 0.55; g.beginPath(); path(); g.stroke();
    if (full > 0) { g.save(); g.beginPath(); g.rect(x - r * 1.5, y - r * 1.5, full >= 1 ? r * 3 : r * (0.5 + 2 * full), r * 3); g.clip(); g.beginPath(); path(); g.fill(); g.restore(); } g.globalAlpha = 1;
  }

  // ---------- the Giant ----------
  function giantWarnings(b, t) {
    if (b.state === 'throw' && !b.fired && b.aim) { const [x, y] = b.from, a = Math.atan2(b.aim[1] - y, b.aim[0] - x); warn(g, () => { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 1500, y + Math.sin(a) * 1500); }, P.two, t); }
    if (b.state === 'ring' && !b.fired) {
      warn(g, () => g.arc(b.x, b.y, b.R * 1.45, b.gap + 0.38, b.gap - 0.38 + TAU), P.two, t);
      for (const q of [-0.3, 0.3]) warn(g, () => { const a = b.gap + q; g.moveTo(b.x + Math.cos(a) * b.R * 1.45, b.y + Math.sin(a) * b.R * 1.45); g.lineTo(b.x + Math.cos(a) * 1500, b.y + Math.sin(a) * 1500); }, P.line, t, 0.45);
    }
    if (b.state === 'slam' && b.marked) {
      g.globalAlpha = 0.12 + 0.05 * Math.sin(t * 14); g.fillStyle = P.two; g.fillRect(b.x - b.R * 1.05, 0, b.R * 2.1, fh); g.globalAlpha = 1;
      warn(g, () => { for (const q of [-1, 1]) { g.moveTo(b.x + q * b.R * 1.05, 0); g.lineTo(b.x + q * b.R * 1.05, fh); } }, P.two, t);
    }
  }
  function giant(b, run, t) {
    if (b.state === 'dead') return;
    const R = b.R, open = b.cracked, jolt = b.state === 'struck' ? Math.max(0, 1 - b.t) * 7 : 0, x = b.x + Math.sin(t * 70) * jolt, y = b.y;
    let size = 1, list = [0, 1, 2];
    if (b.state === 'slam') size = open ? smooth((b.t - 1.9) / 0.5) : 1 - smooth(b.t / 0.4);
    if (b.state === 'ring') size = b.fired ? smooth((b.t - 2) / 0.5) : 1 + 0.15 * Math.sin(t * 16);
    if (b.state === 'throw') list = [1, 2];
    const orbit = i => { const a = b.orbit + i * TAU / 3; return [x + Math.cos(a) * R * 1.62, y + Math.sin(a) * R * 0.46 + (open ? R * 0.3 : 0), Math.sin(a)]; };
    const path = (a, z, al) => { if (size > 0.02 && !open) tube(g, () => g.ellipse(x, y, R * 1.62, R * 0.46, 0, a, z), P.line, 1.4, al * Math.min(1, size), 0); };
    path(Math.PI, TAU, 0.4);
    for (const i of list) { const m = orbit(i); if (m[2] < 0) planet(g, m[0], m[1], R * 0.19 * size, t + i); }
    planet(g, x, y, R, t * 0.6, { crack: open, flash: b.flash }); eye(g, x, y, R * 0.27, 0, run.ship.x, run.ship.y, open || b.state === 'struck' ? -1 : 1);
    path(0, Math.PI, 0.75);
    for (const i of list) { const m = orbit(i); if (m[2] >= 0) planet(g, m[0], m[1], R * 0.24 * size, t + i); }
    if (b.state === 'throw' && !b.fired && b.from) planet(g, b.from[0], b.from[1], R * 0.25, t * 3);
  }

  // ---------- one frame ----------
  function draw(run, t, { dim = 0, hud = true } = {}) {
    prep(); backdrop(g, VW, VH, 0, t);
    const m = shake * opt.shake * 0.6; g.save(); g.translate(ox + Math.sin(t * 91) * m + kick.x * opt.shake, Math.cos(t * 83) * m + kick.y * opt.shake);
    if (ox > 24) for (const x of [0, fw]) tube(g, () => { g.moveTo(x, 0); g.lineTo(x, fh); }, P.line, 1.2, 0.25, 0);
    for (const w of run.warns) warn(g, () => { g.moveTo(w.x1, w.y1); g.lineTo(w.x2, w.y2); }, P.two, t, 0.7);
    if (run.boss) giantWarnings(run.boss, t);
    for (const h of halves) { const k = h.t / h.life; planet(g, h.x, h.y, h.r, 1, { crack: 1, split: smooth(k * 1.15) * (h.boss ? 2 : 1.7) + 0.02, ang: h.ang, alpha: 1 - k * k }); }
    if (run.boss) giant(run.boss, run, t);
    for (const p of run.planets) planet(g, p.x, p.y, p.r, p.age, { crack: p.cracked, ang: p.ang, flash: p.flash, lit: p.lit ? { a: p.litA, v: p.lit } : null });
    for (const n of run.notes) note(g, n.x, n.y + Math.sin(n.age * 5) * 3, 27);
    for (const b of run.shots) tube(g, () => { g.moveTo(b.x, b.y); g.lineTo(b.x, b.y - 14); }, P.two, 3, 1, 1.2);
    for (const r of rings) if (r.t > 0) { const k = r.t / r.life; tube(g, () => g.arc(r.x, r.y, mix(r.r, r.to, smooth(k)), 0, TAU), r.col, 3, 1 - k, 0.8); }
    for (const p of sparks) dot(g, p.x, p.y, p.r, p.col, 1 - p.t / p.life);
    if (run.phase !== 'lost') drawShip(run, t);
    for (const w of words) txt(g, w.text, clamp(w.x + 14, 8, fw - 150), w.y, w.t < 0 ? 26 : 22, P.ink, 'left', clamp((1 - w.t) * 2.5));
    g.restore();
    if (flash > 0 && opt.flash) { g.globalAlpha = flash; g.fillStyle = '#fff'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (dim) { g.globalAlpha = dim; g.fillStyle = P.bg; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
    if (hud) drawHud(run, t);
  }
  function drawShip(run, t) {
    const q = run.ship, dash = q.dash > 0;
    if (dashFx && (dash || dashFx.t < 0.4)) trail(g, dashFx.x, dashFx.y, q.x, q.y, P.line, 1, dash ? 1 : clamp(1 - dashFx.t / 0.4)); else if (!dash) dashFx = null;
    const blink = q.safe > 0.15 && !dash && run.phase !== 'won' && Math.sin(t * 26) < -0.1;
    const tilt = dash ? Math.atan2(q.dy, q.dx) + Math.PI / 2 : clamp(q.vx * 0.0011, -0.45, 0.45), ready = q.wait <= 0;
    if (run.boss && run.boss.state === 'open' && !dash) warn(g, () => { const a = Math.atan2(run.boss.y - q.y, run.boss.x - q.x); g.moveTo(q.x + Math.cos(a) * 54, q.y + Math.sin(a) * 54); g.lineTo(run.boss.x - Math.cos(a) * run.boss.R * 1.1, run.boss.y - Math.sin(a) * run.boss.R * 1.1); }, '#fff', t, 0.45 + 0.3 * Math.sin(t * 9));
    // the ship stretches as it launches and squashes as it lands
    const land = dashFx && !dash ? clamp(1 - (dashFx.t - TUNE.dashTime) / 0.2) : 0, long = dash ? 1.38 : 1 - land * 0.2 * Math.cos(land * 5);
    g.save(); g.translate(q.x, q.y); g.rotate(tilt); g.scale(1 / Math.sqrt(long), long); ship(g, 0, 0, 1, 0, { flame: (dash ? 2.4 : ready ? 0.95 : 0.4) + 0.2 * Math.sin(t * 24), ammo: q.ammo, hit: blink }); g.restore();
    // the orange line under the ship fills while the dash recharges
    if (!ready) { const k = 1 - q.wait / TUNE.dashWait, no = early * Math.sin(t * 60) * 5; g.save(); g.translate(no, 0); tube(g, () => g.arc(q.x, q.y, 54, Math.PI / 2 - 0.6, Math.PI / 2 + 0.6), P.flame, 3, 0.25, 0); tube(g, () => g.arc(q.x, q.y, 54, Math.PI / 2 - 0.6 * k, Math.PI / 2 + 0.6 * k), early > 0 ? '#fff' : P.flame, 3 + early * 2, 1, 0.6); g.restore(); }
    else if (readyGlow > 0) tube(g, () => g.arc(q.x, q.y, 54, Math.PI / 2 - 0.6, Math.PI / 2 + 0.6), P.flame, 3.4, readyGlow, 1.4);
  }
  function drawHud(run, t) {
    const m = Math.max(18, VW * 0.03), top = safeTop() / s, narrow = VW < 660;
    txt(g, run.score.toLocaleString('en'), m, 46 + top, 34, P.ink);
    const row = 68 + top; let nx = m + 12;
    if (!run.practice) { for (let i = 0; i < 3; i++) star(g, m + 10 + i * 25, row, 10, clamp((run.score - (STARS[i - 1] || 0)) / (STARS[i] - (STARS[i - 1] || 0))), i === run.stars - 1 ? 1 + starPop * 0.7 : 1); nx += 84; }
    note(g, nx, row, 20, 1, 0); txt(g, String(run.got), nx + 14, row + 7, 19, P.ink);
    if (run.combo > 1) txt(g, 'Combo ×' + run.combo, m, 104 + top, 18, P.ink, 'left', run.comboT < 1 ? 0.35 + 0.65 * run.comboT : 1);
    const right = VW - 74 / s; for (let i = 0; i < 3; i++) if (i < run.lives) ship(g, right - 8 - i * 27, 38 + top, 0.6 * (SKIN.life || 1), 0, { flame: 0 }); else dot(g, right - 8 - i * 27, 36 + top, 3, P.ink, 0.35);
    if (run.boss) {
      const x = VW / 2, y = narrow ? 100 + top : 34 + top; txt(g, 'The Giant', x, y, 22, P.ink, 'center');
      for (let i = 0; i < 3; i++) if (i < run.boss.hp) planet(g, x - 26 + i * 26, y + 22, 9, 0); else tube(g, () => g.arc(x - 26 + i * 26, y + 22, 8, 0, TAU), P.ink, 1.5, 0.4, 0);
    } else { // how far through the level: the needle moving along one groove
      const w = Math.min(230, VW * 0.3), x = (VW - w) / 2, y = (narrow ? 92 : 34) + top, k = clamp(run.t / TUNE.levelTime); tube(g, () => { g.moveTo(x, y); g.lineTo(x + w, y); }, P.line, 2, 0.3, 0); tube(g, () => { g.moveTo(x, y); g.lineTo(x + w * k, y); }, P.line, 2.4, 1, 0.7); dot(g, x + w * k, y, 5, '#fff'); eye(g, x + w + 16, y, 9, 0, 0, y, 1);
    }
  }
  let inset = 0; const safeTop = () => inset;

  function pauseMark() { if (tall()) return; prep(1); for (const q of [-1, 1]) tube(g, () => { g.moveTo(cw * 0.74 + q * 26, ch * 0.5 - 52); g.lineTo(cw * 0.74 + q * 26, ch * 0.5 + 52); }, P.line, 17, 1, 0); }
  function countIn(left) {
    prep(1); const n = Math.ceil(left), k = n - left, x = cw / 2, y = ch * 0.42; dot(g, x, y, 92, P.bg, 0.85); tube(g, () => g.arc(x, y, 84, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - k)), P.line, 6, 1, 1);
    g.textBaseline = 'middle'; txt(g, String(n), x, y + 5, 96, P.ink, 'center'); g.textBaseline = 'alphabetic';
  }
  const shape = matchMedia('(max-width:699px),(max-aspect-ratio:4/5)'), tall = () => shape.matches; // the same rule as in style.css
  // where the big record goes on wide screens: to the right, and clear of the menu when a video takes part of the window
  function beside(at, R) {
    if (cw >= innerWidth) return [cw * at, ch * 0.5, R]; const from = clamp(innerWidth * 0.06, 28, 96) + Math.min(innerWidth * 0.42, 440) + 8;
    R = Math.min(R, (cw - from) / 2 - 8); return [(from + cw) / 2, ch * 0.5, R];
  }
  // the menu: a record playing, with the ship as its needle
  function menu(t, spin, place, playing, behind) {
    prep(1); g.fillStyle = P.bg; g.fillRect(0, 0, cw, ch); stars(g, cw, ch, 0, t);
    const [x, y, R] = tall() ? [cw / 2, ch * 0.385, Math.min(cw * 0.36, ch * 0.19)] : beside(0.7, Math.min(ch * 0.42, cw * 0.27));
    for (let i = 0; i < 3; i++) { const b = (spin * 1.9 % 1 + i) / 3; tube(g, () => g.arc(x, y, R * (1.02 + b * 0.42), 0, TAU), P.line, 1.8, (playing ? 0.5 : 0.12) * (1 - b), 0); }
    g.save(); g.translate(x, y); disc(g, R, spin * 1.6);
    const a = tall() ? -0.75 : -2.35, r = R * mix(0.95, 0.34, place); g.lineCap = 'butt';
    for (let i = 0; i < 9; i++) tube(g, () => g.arc(0, 0, r, a + 0.04 + i * 0.16, a + 0.04 + (i + 1) * 0.16), '#fff', cl(R / 90, 1.4, 3.2), (1 - i / 9) * (playing ? 0.95 : 0.4), i < 4 ? 0.8 : 0);
    g.lineCap = 'round'; ship(g, Math.cos(a) * r, Math.sin(a) * r, cl(R / 190, 0.62, 1.45), 0, { tilt: a, flame: playing ? 0.8 + 0.25 * Math.sin(t * 22) : 0.2 }); g.restore();
    if (behind && tall()) { g.globalAlpha = 0.85; g.fillStyle = P.bg; g.fillRect(0, 0, cw, ch); g.globalAlpha = 1; } // settings lie on top of it on a phone
  }
  // the shop: the ship you are looking at, in the middle of its record. since: seconds since you picked it, won: since you unlocked it
  function shop(t, skin, since, won, box) {
    prep(1); g.fillStyle = P.bg; g.fillRect(0, 0, cw, ch); stars(g, cw, ch, 0, t);
    const [x, y, R] = tall() ? [cw / 2, box.y + box.h / 2, Math.min(box.h * 0.47, cw * 0.4)] : beside(0.72, Math.min(ch * 0.4, cw * 0.24)), pop = clamp(1 - won / 0.5);
    for (let i = 0; i < 3; i++) { const b = (won - i * 0.16) / 1.1; if (b > 0 && b < 1) tube(g, () => g.arc(x, y, R * (1 + b * 0.7), 0, TAU), skin.line, 4, 1 - b, 1); }
    g.save(); g.translate(x, y); disc(g, R, t * 0.7); dot(g, 0, 0, R * 0.68, P.bg); tube(g, () => ring(g, R * 0.68), skin.line, 2.4, 0.9, 0.9); g.restore();
    ship(g, x, y + Math.sin(t * 2.1) * R * 0.02 - R * 0.03, R * 0.0145 * (0.8 + 0.2 * smooth(since / 0.22)) * (1 + 0.25 * pop), 0, { skin, tilt: Math.sin(t * 1.3) * 0.09, flame: 0.85 + 0.2 * Math.sin(t * 22) + pop * 1.2 });
  }
  function tile(cv, skin) { // a small still picture of one ship
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    const q = cv.getContext('2d'); q.scale(d, d); q.lineCap = q.lineJoin = 'round'; ship(q, w / 2, h / 2 - 1, Math.min(w, h) / 76, 0, { skin, flame: 0.7 });
  }
  // the end: the run pressed into a record
  function end(run, t, k, best, box) {
    prep(1); g.fillStyle = P.bg; g.fillRect(0, 0, cw, ch); stars(g, cw, ch, 0, t);
    const [x, y, R] = tall() ? [cw / 2, box.y + box.h / 2, Math.min(box.h * 0.46, cw * 0.36)] : beside(0.72, Math.min(ch * 0.4, cw * 0.24));
    if ((best || run.phase === 'won') && k > 0.99) for (let i = 0; i < 3; i++) { const b = (t * 0.45 + i / 3) % 1; tube(g, () => g.arc(x, y, R * (1.02 + b * 0.3), 0, TAU), P.line, 2.4, 0.65 * (1 - b), 0.6); }
    const len = Math.max(0.02, Math.min(0.999, run.progress)); runRecord(g, x, y, R, len * k, t, { len, marks: run.marks, won: run.phase === 'won' });
  }
  // a small picture inside the settings
  function pane(cv) {
    const d = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w) return null; if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const q = cv.getContext('2d'); q.setTransform(d, 0, 0, d, 0, 0); q.lineCap = 'round'; q.lineJoin = 'round'; q.globalAlpha = 1; q.fillStyle = P.body; q.fillRect(0, 0, w, h); return { q, w, h };
  }
  // the place to try your sensitivity: a ship that follows your finger exactly as in the game
  function tryout(cv, p, t) {
    const o = pane(cv); if (!o) return; const { q, w, h } = o, k = clamp(1 - p.t / 0.45), m = opt.shake * 9 * Math.exp(-15 * p.t);
    q.save(); q.translate(-p.dx * m, -p.dy * m); if (k > 0) { trail(q, p.fromX, p.fromY, p.x, p.y, P.line, 0.95, k); tube(q, () => q.arc(p.fromX, p.fromY, 60 * (1 - k) + 8, 0, TAU), P.line, 3, k, 0.6); }
    ship(q, p.x, p.y, 0.9, 0, { tilt: p.t < 0.16 ? Math.atan2(p.dy, p.dx) + Math.PI / 2 : 0, flame: p.t < 0.16 ? 2.4 : 0.8 + 0.2 * Math.sin(t * 22) }); q.restore();
    txt(q, k > 0 ? 'Dash!' : p.used ? '' : 'Try it here: drag, then flick', w / 2, h - 14, 17, P.ink, 'center');
  }
  function preview(cv, t) {
    const o = pane(cv); if (!o) return; const { q, w, h } = o;
    const u = t % 2.8, e = u - 1, sh = e > 0 && e < 0.5 ? opt.shake * 4.5 * (1 - e * 2) : 0, cx = w * 0.52, cy = h / 2, sx = u < 1 ? mix(-40, w * 0.2, ss(u / 0.6)) : mix(w * 0.2, w * 0.86, ss(e / 0.14)) + (u > 2 ? (u - 2) ** 2 * w * 0.9 : 0);
    q.save(); q.translate(Math.sin(t * 95) * sh, Math.cos(t * 80) * sh);
    if (u < 1.07) planet(q, cx, cy, 38, t, { crack: u > 0.45, ang: 0.1 }); else if (u < 2.2) planet(q, cx, cy, 38, t, { crack: 1, split: ss((u - 1.07) * 1.3) * 1.5, ang: 0.1 });
    if (e > 0 && e < 0.7) trail(q, w * 0.2, cy, sx, cy, P.line, 0.95, cl((0.7 - e) * 3)); ship(q, sx, cy, 0.95, 0, { tilt: Math.PI / 2, flame: e > 0 && e < 0.2 ? 2 : 0.9 }); q.restore();
    if (opt.flash && e > 0.03 && e < 0.2) { q.globalAlpha = (0.2 - e) * 3.2; q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.globalAlpha = 1; }
  }
  return { resize, clear, react, step, takeFreeze, draw, pauseMark, countIn, menu, shop, tile, end, preview, tryout, opt, canvas: c, setInset: v => { inset = v; }, get scale() { return s; }, get field() { return { fw, fh }; } };
})();
