// The Giant: throws moons, sends out a ring of them, then slams down.
// The last slam of each round splits it open, and a dash through the crack counts. Three dashes win.

const ROUNDS = [
  ['throw', 'throw', 'ring', 'slam'],
  ['throw', 'ring', 'throw', 'throw', 'slam', 'slam'],
  ['ring', 'throw', 'throw', 'throw', 'ring', 'slam', 'slam'],
];
const OPEN_TIME = 4.4;

function startGiant(run) {
  run.phase = 'boss'; run.bossT = 0;
  const R = Math.min(run.fw * 0.2, run.fh * 0.165);
  run.boss = { x: run.fw / 2, y: -R * 1.9, R, home: Math.max(run.fh * 0.27, R + 62), hp: 3, round: 0, state: 'enter', t: 0, queue: [], cracked: false, side: 1, flash: 0, orbit: 0 };
  emit(run, 'giant');
}
function setState(b, s) { b.state = s; b.t = 0; b.fired = false; }
function nextMove(run) {
  const b = run.boss; if (!b.queue.length) b.queue = [...ROUNDS[b.round]];
  setState(b, b.queue.shift());
  if (b.state === 'throw') { b.side *= -1; b.aim = null; }
  if (b.state === 'ring') {
    // the gap never opens where you already are, and it is always inside the screen
    const reach = Math.atan((run.fw / 2 - 70) / (run.fh * 0.5)), at = clamp(Math.atan2(run.ship.x - b.x, Math.max(80, run.ship.y - b.y)), -reach, reach);
    const jump = mix(0.42, 0.62, run.rng()) * (run.rng() < 0.5 ? -1 : 1), go = Math.abs(at + jump) > reach ? at - jump : at + jump;
    b.gap = Math.PI / 2 - clamp(go, -reach, reach);
  }
}
const moonSpot = (b, i) => { const a = b.orbit + i * TAU / 3; return [b.x + Math.cos(a) * b.R * 1.62, b.y + Math.sin(a) * b.R * 0.46, Math.sin(a)]; };

function stepGiant(run, dt) {
  const b = run.boss, s = run.ship, quick = [1, 0.88, 0.8][b.round] ?? 0.8;
  b.t += dt; run.bossT += dt; b.orbit += dt * 0.7; b.flash = Math.max(0, b.flash - dt * 5);
  if (run.phase === 'boss') run.progress = Math.max(run.progress, Math.min(0.99, 0.7 + 0.1 * (3 - b.hp) + 0.09 * Math.min(1, run.bossT / 60)));
  const homeward = k => { b.x = mix(b.x, run.fw / 2, 1 - Math.exp(-k * dt)); b.y = mix(b.y, b.home, 1 - Math.exp(-k * dt)); };

  if (b.state === 'enter') {
    b.y = mix(-b.R * 1.9, b.home, smooth(b.t / 2)); if (b.t > 2.5) nextMove(run);
  } else if (b.state === 'throw') {
    homeward(4); const warnT = 0.85 * quick, from = [b.x + b.side * b.R * 1.5, b.y + b.R * 0.1];
    if (b.t < warnT * 0.7 || !b.aim) b.aim = [s.x, s.y];
    b.from = from;
    if (!b.fired && b.t >= warnT) {
      b.fired = true; const a = Math.atan2(b.aim[1] - from[1], b.aim[0] - from[0]);
      addPlanet(run, 'moon', from[0], from[1], Math.cos(a) * 800, Math.sin(a) * 800, b.R * 0.25); emit(run, 'throw');
    }
    if (b.t > warnT + 0.5) nextMove(run);
  } else if (b.state === 'ring') {
    homeward(4); const warnT = 1.05 * quick;
    if (!b.fired && b.t >= warnT) {
      b.fired = true; emit(run, 'throw');
      for (let i = 0; i < 20; i++) {
        const a = b.gap + i * TAU / 20; if (Math.abs(Math.atan2(Math.sin(a - b.gap), Math.cos(a - b.gap))) < 0.36) continue;
        addPlanet(run, 'moon', b.x + Math.cos(a) * b.R * 1.15, b.y + Math.sin(a) * b.R * 1.15, Math.cos(a) * 290, Math.sin(a) * 290, b.R * 0.18);
      }
    }
    if (b.t > warnT + 1.5) nextMove(run);
  } else if (b.state === 'slam') {
    const track = 0.6 * quick, wait = track + 0.95 * quick, land = wait + 0.2, floor = run.fh - b.R * 0.92;
    if (b.t < track) { const to = clamp(s.x, b.R * 0.6, run.fw - b.R * 0.6); b.x += clamp(to - b.x, -900 * dt, 900 * dt); b.y = mix(b.y, b.home, 1 - Math.exp(-6 * dt)); }
    else if (b.t < wait) b.y = b.home;
    else if (b.t < land) { const k = (b.t - wait) / 0.2; b.y = mix(b.home, floor, k * k); }
    else if (!b.fired) {
      b.fired = true; b.y = floor; emit(run, 'slam', { x: b.x, y: run.fh });
      if (!b.queue.length) { b.cracked = true; emit(run, 'crack', { x: b.x, y: b.y, r: b.R }); }
    }
    b.marked = b.t >= track && b.t < land; b.lethal = b.t >= wait && b.t < land + 0.1;
    if (b.t > land + 0.45) { if (b.cracked) { setState(b, 'open'); emit(run, 'open'); } else if (b.t > land + 1.1) nextMove(run); else homeward(7); }
  } else if (b.state === 'open') {
    homeward(4.5);
    if (b.t > OPEN_TIME) { b.cracked = false; b.queue = ['ring', 'throw', 'slam']; emit(run, 'closed'); nextMove(run); }
  } else if (b.state === 'struck') {
    homeward(3); if (b.t > 1.5) nextMove(run);
  } else if (b.state === 'dead' && b.t > 3) run.done = true;
}

function hitGiantWithShot(run, shot) {
  const b = run.boss; if (b.state === 'dead' || Math.hypot(b.x - shot.x, b.y - shot.y) > b.R) return;
  shot.dead = true; b.flash = 0.6; run.score += 10; emit(run, 'spark', { x: shot.x, y: shot.y });
}

function touchGiant(run) {
  const b = run.boss, s = run.ship, dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy) || 1;
  if (s.dash > 0) {
    if (s.through) { if (d < b.R + 20 && s.dash < 0.03 && (s.throughT = (s.throughT || 0) + 1) < 60) s.dash = 0.03; return; }
    if (d > b.R + 12) return;
    if (!b.cracked) { if (b.state !== 'struck' && b.state !== 'dead') bounce(run, dx / d, dy / d); return; }
    strikeGiant(run); return;
  }
  if (b.cracked || b.state === 'struck' || b.state === 'dead' || b.state === 'enter') return;
  if (d < b.R * 0.96 + TUNE.shipHit) hurt(run);
}

function strikeGiant(run) {
  const b = run.boss, s = run.ship;
  // the dash carries you all the way through, then you are safe for a moment
  s.through = true; s.throughT = 0; s.safe = 2; s.wait = 0.4; b.cracked = false; b.hp--; b.flash = 1; b.ang = Math.atan2(s.dy, s.dx);
  run.slices++; mark(run, 1); spill(run, 5, b.x, b.y); award(run, 500, b.x + b.R, b.y, b.hp ? `${b.hp} to go` : 'Down', true);
  emit(run, 'strike', { x: b.x, y: b.y, r: b.R, hp: b.hp, ang: b.ang, combo: run.combo });
  for (const p of run.planets) { p.dead = true; emit(run, 'pop', { x: p.x, y: p.y, r: p.r, quiet: true }); }
  if (b.hp > 0) { b.round++; b.queue = []; setState(b, 'struck'); return; }
  setState(b, 'dead'); run.phase = 'won'; run.endT = 0; run.progress = 1;
  run.bonus = Math.max(1000, 3000 - Math.floor(run.bossT) * 20) + run.lives * 500; run.score += run.bonus;
  emit(run, 'won', { x: b.x, y: b.y, r: b.R, ang: b.ang });
}
