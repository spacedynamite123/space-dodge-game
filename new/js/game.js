// The rules of the game: ship, planets, shots, score. No drawing and no sound here.
// Everything that happens is reported in run.events, and view.js / sound.js react to it.

const TUNE = {
  shipSpeed: 430,      // units per second
  shipGrip: 13,        // how fast the ship reaches that speed
  shipHit: 9,          // the part of the ship that can be hit is smaller than its drawing
  dashSpeed: 1350,
  dashTime: 0.16,
  dashWait: 1.5,       // a slice cuts the remaining wait in half
  ammo: 12,
  reload: 1,           // shots per second that come back by themselves
  skimAmmo: 3,
  skimGap: 30,         // how close counts as a skim
  fireEvery: 0.14,
  shotSpeed: 950,
  safeAfterHit: 2,
  notePull: 95,        // notes this close fly to the ship
  notePoints: 20,
  comboTime: 3.5,
  levelTime: 70,
};
const SIZES = {
  small:  { r: [17, 24], crack: 0, more: 1, slice: 100, pop: 30, notes: 1 },
  medium: { r: [33, 42], crack: 2, more: 3, slice: 200, pop: 80, notes: 2 },
  big:    { r: [60, 76], crack: 5, more: 5, slice: 300, pop: 150, notes: 3 },
  moon:   { r: [24, 24], crack: 0, more: 2, slice: 150, pop: 40, notes: 1 },
};
const STARS = [2500, 5000, 8500]; // the score needed for one, two and three stars
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, k) => a + (b - a) * k;

function createRun(fw, fh, { rng = Math.random, boss = false } = {}) {
  const run = {
    fw, fh, rng, t: 0, phase: 'level', endT: 0,
    score: 0, lives: 3, combo: 0, comboT: 0, bestCombo: 0,
    skims: 0, slices: 0, hits: 0, marks: [], progress: 0, notes: [], got: 0, stars: 0,
    ship: { x: fw / 2, y: fh * (fh > fw ? 0.6 : 0.78), vx: 0, vy: 0, safe: 1, dash: 0, wait: 0, dx: 0, dy: -1, fire: 0, ammo: TUNE.ammo, stun: 0 },
    planets: [], shots: [], warns: [], boss: null, events: [], script: [], next: 0, id: 0, practice: boss,
  };
  run.script = buildLevel(run);
  if (boss) { run.t = TUNE.levelTime; run.next = run.script.length; }
  return run;
}
const emit = (run, type, data = {}) => run.events.push({ type, ...data });

// ---------- the level ----------
function buildLevel(run) {
  const { fw, rng } = run, list = [];
  const lanes = clamp(Math.round(fw / 115), 4, 10), lane = fw / lanes, pace = 0.95 * Math.pow(4 / lanes, 0.78);
  const at = (t, f) => list.push({ t, f }), k = () => run.fw / fw; // k: the window may have been resized since
  let last = -1;
  const pick = () => { let l; do l = Math.floor(rng() * lanes); while (l === last); last = l; return (l + 0.5 + (rng() - 0.5) * 0.3) * lane; };
  // single planets, with a chance of larger ones; about one in five comes straight at you, so nowhere stays safe
  const drizzle = (from, to, speed, medium, big, every = 1) => {
    for (let t = from; t < to; t += pace * every * mix(0.8, 1.2, rng())) at(t, () => {
      const q = rng(), size = q < big ? 'big' : q < big + medium ? 'medium' : 'small';
      addPlanet(run, size, rng() < 0.22 ? clamp(run.ship.x + (rng() - 0.5) * 60, 40, run.fw - 40) : pick() * k(), null, (rng() - 0.5) * 36, speed * mix(0.85, 1.2, rng()) * (size === 'big' ? 0.72 : 1));
    });
  };
  // a full row with one way through, or crack your own way
  const wall = (t, speed) => at(t, () => {
    const gap = Math.floor(rng() * (lanes - 1)), wide = lanes > 6 ? 2 : 1, mid = (gap + (lanes > 6 ? 1.5 : 0.5)) * lane * k();
    for (let i = 0; i < 3; i++) addNote(run, mid, -60 - i * 42, 0, speed); // the notes show the way through
    for (let i = 0; i < lanes; i++) if (i < gap || i > gap + wide - (lanes > 6 ? 0 : 1)) addPlanet(run, 'medium', (i + 0.5) * lane * k(), -60, 0, speed, Math.min(42, lane * 0.36));
  });
  // small planets crossing diagonally; the dashed lines show their path first
  const shower = (t, side) => {
    const n = lanes > 6 ? 7 : 4;
    for (let i = 0; i < n; i++) at(t + i * 0.22, () => {
      const x = side < 0 ? -30 : run.fw + 30, y = run.fh * (-0.12 + (i / n) * 0.62), a = 0.62, v = 350;
      const vx = -side * Math.cos(a) * v, vy = Math.sin(a) * v;
      run.warns.push({ x1: x, y1: y, x2: x + vx * 4, y2: y + vy * 4, t: 0.85 });
      (run.later ||= []).push({ t: 0.85, f: () => addPlanet(run, 'small', x, y, vx, vy) });
    });
  };
  // a large planet carrying its own moons
  const family = (t, speed) => at(t, () => {
    const p = addPlanet(run, 'big', mix(0.25, 0.75, rng()) * run.fw, null, 0, speed);
    for (let i = 0; i < 2; i++) { const m = addPlanet(run, 'small', p.x, p.y, 0, 0, 17); m.of = p; m.a = i * Math.PI; m.d = p.r + 46; }
  });

  // a line of notes that sways from side to side
  const trail = (t, n, sway, speed = 150) => at(t, () => {
    const x = mix(0.25, 0.75, rng()) * run.fw, side = rng() < 0.5 ? -1 : 1;
    for (let i = 0; i < n; i++) addNote(run, clamp(x + side * Math.sin(i * 0.75) * sway, 40, run.fw - 40), -30 - i * 46, 0, speed);
  });
  // notes curved around a big planet: fly close to take them
  const curve = (t, speed) => at(t, () => {
    const p = addPlanet(run, 'big', mix(0.35, 0.65, rng()) * run.fw, -150, 0, speed), side = rng() < 0.5 ? 0 : Math.PI;
    for (let i = -2; i <= 2; i++) { const a = side + i * 0.42; addNote(run, p.x + Math.cos(a) * (p.r + 40), p.y + Math.sin(a) * (p.r + 40), 0, speed); }
  });
  trail(2.5, 5, 0); trail(10, 6, 70); curve(20.5, 105); trail(25, 6, 90); trail(38, 7, 110); curve(44.5, 110); trail(56, 7, 90, 175); curve(61, 125);

  drizzle(1, 6.5, 125, 0, 0);
  drizzle(6.5, 14, 135, 0.45, 0);
  wall(15, 125);
  drizzle(17.5, 28, 150, 0.35, 0.16);
  shower(28.5, -1); shower(31.5, 1);
  family(34, 88); drizzle(35, 46, 160, 0.35, 0.05, 1.35); family(41, 92);
  wall(47, 150); wall(50, 150); wall(53, 155);
  drizzle(56, 67, 178, 0.35, 0.12);
  shower(58, 1); shower(63.5, -1);
  return list.sort((a, b) => a.t - b.t);
}

function addPlanet(run, size, x, y, vx, vy, r) {
  const s = SIZES[size]; r ??= mix(s.r[0], s.r[1], run.rng());
  const p = { id: ++run.id, size, x, y: y ?? -r - 20, vx, vy, r, hp: s.crack, more: s.more, cracked: false, near: 0, skimmed: false, lit: 0, flash: 0, ang: -0.35, age: run.rng() * 9 };
  run.planets.push(p); return p;
}

function addNote(run, x, y, vx, vy, home = false) { run.notes.push({ x, y, vx, vy, home, v: 0, age: run.notes.length * 0.13 }); }
// what a sliced planet was hiding: the notes burst out, then fly to the ship
function spill(run, n, x, y) { for (let i = 0; i < n; i++) { const a = run.rng() * TAU; addNote(run, x, y, Math.cos(a) * 230, Math.sin(a) * 230, true); } }

// ---------- score ----------
function award(run, base, x, y, word, grows) {
  if (grows) { run.combo++; run.bestCombo = Math.max(run.bestCombo, run.combo); }
  if (grows || run.combo) run.comboT = TUNE.comboTime;
  const pts = Math.round(base * (1 + Math.min(29, Math.max(0, run.combo - 1)) * 0.1) / 10) * 10;
  run.score += pts;
  if (word) emit(run, 'word', { x, y, text: `${word} +${pts}` });
  return pts;
}
const mark = (run, kind) => run.marks.push([run.progress, kind]);

function slicePlanet(run, p, ang) {
  p.dead = true; run.slices++; mark(run, 1);
  award(run, SIZES[p.size].slice, p.x + p.r, p.y, 'Sliced', true);
  run.ship.wait *= 0.5; spill(run, SIZES[p.size].notes, p.x, p.y);
  emit(run, 'slice', { x: p.x, y: p.y, r: p.r, vx: p.vx, vy: p.vy, ang, combo: run.combo });
}
function popPlanet(run, p) {
  p.dead = true; award(run, SIZES[p.size].pop, 0, 0, '', false);
  emit(run, 'pop', { x: p.x, y: p.y, r: p.r });
}
function hurt(run) {
  const s = run.ship; if (s.safe > 0 || run.phase === 'lost' || run.phase === 'won') return;
  run.lives--; run.hits++; mark(run, 2); run.combo = 0; run.comboT = 0; s.safe = TUNE.safeAfterHit; s.stun = 0.15;
  emit(run, 'hurt', { x: s.x, y: s.y, lives: run.lives });
  if (run.lives <= 0) { run.phase = 'lost'; run.endT = 0; emit(run, 'lost', { x: s.x, y: s.y }); }
}

// ---------- one step ----------
// input: mx, my from -1 to 1; dragX, dragY in units since the last step; shoot; auto; dash (true once per press); dashDir for a flick
function stepRun(run, dt, input) {
  run.t += dt;
  if (run.phase === 'lost' || run.phase === 'won') run.endT += dt;
  while (run.next < run.script.length && run.script[run.next].t <= run.t) run.script[run.next++].f();
  if (run.later) { const due = []; run.later = run.later.filter(q => (q.t -= dt) > 0 || (due.push(q), false)); due.forEach(q => q.f()); }
  run.warns = run.warns.filter(w => (w.t -= dt) > 0);
  if (run.phase === 'level') {
    run.progress = Math.min(0.7, 0.7 * run.t / TUNE.levelTime);
    if (run.t >= TUNE.levelTime && (run.planets.length < 3 || run.t > TUNE.levelTime + 4)) startGiant(run);
  }
  if (run.comboT > 0 && (run.comboT -= dt) <= 0) run.combo = 0;
  if (run.phase !== 'lost') stepShip(run, dt, input);
  stepPlanets(run, dt);
  stepShots(run, dt);
  stepNotes(run, dt);
  if (run.boss) stepGiant(run, dt);
  if (run.phase !== 'lost') touch(run, dt);
  run.planets = run.planets.filter(p => !p.dead);
  run.shots = run.shots.filter(s => !s.dead);
  while (!run.practice && run.stars < 3 && run.score >= STARS[run.stars]) emit(run, 'star', { n: ++run.stars, x: run.ship.x, y: run.ship.y });
}

function stepShip(run, dt, input) {
  const s = run.ship, x0 = s.x, y0 = s.y;
  s.safe = Math.max(0, s.safe - dt); s.stun = Math.max(0, s.stun - dt);
  const waited = s.wait > 0; s.wait = Math.max(0, s.wait - dt); if (waited && !s.wait) emit(run, 'ready');
  s.ammo = Math.min(TUNE.ammo, s.ammo + TUNE.reload * dt);

  let mx = input.mx || 0, my = input.my || 0; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
  // a dash asked for just before it is ready still happens
  if (input.dash) { s.want = 0.15; s.wantDir = input.dashDir; }
  else if (s.want > 0 && (s.want -= dt) <= 0) { s.want = 0; if (s.wait > 0) emit(run, 'early'); }
  if (s.want > 0 && s.wait <= 0 && s.dash <= 0 && run.phase !== 'won') {
    s.want = 0;
    if (s.wantDir) { s.dx = s.wantDir.x; s.dy = s.wantDir.y; }
    else if (l > 0.2) { s.dx = mx / Math.hypot(mx, my); s.dy = my / Math.hypot(mx, my); }
    else { s.dx = 0; s.dy = -1; }
    s.dash = TUNE.dashTime; s.wait = TUNE.dashWait; s.fromX = s.x; s.fromY = s.y; s.through = false;
    emit(run, 'dash', { x: s.x, y: s.y, dx: s.dx, dy: s.dy });
  }
  if (s.dash > 0) {
    s.dash -= dt; s.x += s.dx * TUNE.dashSpeed * dt; s.y += s.dy * TUNE.dashSpeed * dt;
    if (s.dash <= 0) { s.vx = s.dx * 260; s.vy = s.dy * 260; s.safe = Math.max(s.safe, 0.12); emit(run, 'dashEnd'); }
  } else {
    const grip = 1 - Math.exp(-TUNE.shipGrip * dt), k = s.stun > 0 ? 0 : 1;
    if (input.dragX || input.dragY) {
      const d = Math.hypot(input.dragX, input.dragY), most = 1700 * dt, f = Math.min(1, most / d);
      s.x += input.dragX * f; s.y += input.dragY * f; s.vx = mix(s.vx, input.dragX * f / dt, grip); s.vy = mix(s.vy, input.dragY * f / dt, grip);
    } else {
      s.vx = mix(s.vx, mx * TUNE.shipSpeed * k, grip); s.vy = mix(s.vy, my * TUNE.shipSpeed * k, grip);
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
  }
  s.x = clamp(s.x, 18, run.fw - 18); s.y = clamp(s.y, 36, run.fh - 30);
  s.moved = Math.hypot(s.x - x0, s.y - y0);

  s.fire -= dt;
  const lined = input.auto && (autoTarget(run) || (run.boss && Math.abs(run.boss.x - s.x) < run.boss.R * 0.8 && !run.boss.cracked && run.planets.length === 0 && s.ammo > 8));
  if ((input.shoot || lined) && s.fire <= 0 && s.dash <= 0 && run.phase !== 'won') {
    if (s.ammo >= 1) { s.ammo--; s.fire = TUNE.fireEvery; run.shots.push({ x: s.x, y: s.y - 32 }); emit(run, 'shoot'); }
    else { s.fire = 0.3; if (input.shoot) emit(run, 'empty'); }
  }
}

// Shooting by itself: only at a planet straight ahead, and never at one that is already cracked, so you can slice it
function autoTarget(run) {
  const s = run.ship; let near = null;
  for (const p of run.planets) if (Math.abs(p.x - s.x) < p.r + 4 && p.y < s.y && p.y > -p.r * 0.4 && (!near || p.y > near.y)) near = p;
  return !!near && !near.cracked;
}

function stepPlanets(run, dt) {
  for (const p of run.planets) {
    p.age += dt; p.flash = Math.max(0, p.flash - dt * 6); p.lit = Math.max(0, p.lit - dt * 2.2);
    if (p.of) {
      if (p.of.dead) { p.vx = Math.cos(p.a + Math.PI / 2) * 90; p.vy = Math.sin(p.a + Math.PI / 2) * 60 + p.of.vy; p.of = null; }
      else { p.a += dt * 1.7; p.x = p.of.x + Math.cos(p.a) * p.d; p.y = p.of.y + Math.sin(p.a) * p.d; }
    } else { p.x += p.vx * dt; p.y += p.vy * dt; }
    const m = p.r + 130;
    if (p.y > run.fh + (p.of ? m * 2 : p.r + 30) || p.x < -m || p.x > run.fw + m || p.y < -m * 3) p.dead = true;
  }
}

function stepNotes(run, dt) {
  const s = run.ship, alive = run.phase !== 'lost';
  for (const n of run.notes) {
    n.age += dt; const dx = s.x - n.x, dy = s.y - n.y, d = Math.hypot(dx, dy) || 1;
    if (!n.home && alive && d < TUNE.notePull) { n.home = true; n.vx = n.vy = 0; }
    if (n.home && alive) { n.v += 1900 * dt; const go = Math.min(d, n.v * dt); n.x += dx / d * go; n.y += dy / d * go; n.vx *= 1 - 5 * dt; n.vy *= 1 - 5 * dt; }
    n.x += n.vx * dt; n.y += n.vy * dt;
    if (alive && d < 24) { n.dead = true; run.score += TUNE.notePoints; emit(run, 'note', { x: n.x, y: n.y, n: run.got++ }); }
    else if (n.y > run.fh + 40) n.dead = true;
  }
  run.notes = run.notes.filter(n => !n.dead);
}

function stepShots(run, dt) {
  for (const b of run.shots) {
    b.y -= TUNE.shotSpeed * dt; if (b.y < -30) { b.dead = true; continue; }
    for (const p of run.planets) {
      if (p.dead || p.y < -p.r * 0.6 || Math.hypot(p.x - b.x, p.y - b.y) > p.r + 4) continue;
      b.dead = true; p.flash = 1; emit(run, 'spark', { x: b.x, y: b.y });
      if (!p.cracked && p.hp > 0) { if (--p.hp === 0) { p.cracked = true; p.ang = mix(-1.3, 0.4, run.rng()); emit(run, 'crack', { x: p.x, y: p.y, r: p.r }); } }
      else if (--p.more <= 0) popPlanet(run, p);
      break;
    }
    if (!b.dead && run.boss) hitGiantWithShot(run, b);
  }
}

// ship against planets: slicing, bouncing, skimming and getting hit
function touch(run, dt) {
  const s = run.ship; if (run.phase === 'won') return;
  for (const p of run.planets) {
    if (p.dead) continue;
    const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy) || 1, gap = d - p.r - TUNE.shipHit;
    if (s.dash > 0) {
      if (gap > 8) continue;
      if (p.cracked || p.size === 'small' || p.size === 'moon') slicePlanet(run, p, Math.atan2(s.dy, s.dx));
      else bounce(run, dx / d, dy / d, p);
      continue;
    }
    if (gap < -p.r * 0.06) {
      if (s.safe > 0) continue;
      hurt(run); if (p.size !== 'big') { p.dead = true; emit(run, 'pop', { x: p.x, y: p.y, r: p.r }); }
      if (run.phase === 'lost') return;
    } else if (gap < TUNE.skimGap && s.safe <= 0.05) {
      p.lit = Math.max(p.lit, 0.6); p.litA = Math.atan2(dy, dx);
      if (!p.skimmed && (p.near += dt) > 0.07) {
        p.skimmed = true; p.lit = 1; run.skims++; mark(run, 0); s.ammo = Math.min(TUNE.ammo, s.ammo + TUNE.skimAmmo);
        award(run, 50, s.x, s.y - 44, 'Skim', true); emit(run, 'skim', { x: s.x, y: s.y, combo: run.combo });
      }
    }
  }
  if (run.boss) touchGiant(run);
}
// dashing into something still whole does not hurt: it cracks a little and throws you back
function bounce(run, nx, ny, p) {
  const s = run.ship; s.dash = 0; s.vx = nx * 420; s.vy = ny * 420; s.safe = Math.max(s.safe, 0.45); s.stun = 0.18;
  if (p) { p.flash = 1; p.hp -= 2; if (p.hp <= 0) { p.hp = 0; p.cracked = true; emit(run, 'crack', { x: p.x, y: p.y, r: p.r }); } }
  emit(run, 'bounce', { x: s.x, y: s.y }); emit(run, 'dashEnd');
}
