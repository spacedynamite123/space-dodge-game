// Lets a simple bot play many runs, to check that the level can be won and nothing breaks.
// Run it with: node test/bot.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const ctx = vm.createContext({ Math, console });
for (const f of ['game.js', 'giant.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx, { filename: f });
vm.runInContext('Object.assign(globalThis,{createRun,stepRun,TUNE})', ctx);
const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function bot(run, skill) {
  const s = run.ship, b = run.boss, dirs = [[0, 0]]; for (let i = 0; i < 8; i++) dirs.push([Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
  let best = null, low = Infinity; const open = b && b.cracked;
  for (const [mx, my] of dirs) {
    let cost = 0; const hx = open ? b.x : run.fw / 2, hy = run.fh * (open ? 0.6 : 0.78);
    const ex = Math.min(run.fw - 18, Math.max(18, s.x + mx * 170)), ey = Math.min(run.fh - 30, Math.max(36, s.y + my * 170));
    cost += Math.hypot(ex - hx, ey - hy) * (open ? 0.05 : 0.012);
    for (const p of run.planets) for (let q = 0.08; q <= skill.see; q += 0.08) {
      const x = Math.min(run.fw - 18, Math.max(18, s.x + mx * 400 * q)), y = Math.min(run.fh - 30, Math.max(36, s.y + my * 400 * q));
      const gap = Math.hypot(p.x + p.vx * q - x, p.y + p.vy * q - y) - p.r - 9; if (gap < 14) cost += (14 - gap) * (1.2 - q);
    }
    if (b && !b.cracked && b.state !== 'dead') { const d = Math.hypot(b.x - ex, b.y - ey) - b.R; if (d < 60) cost += 60 - d; if (b.state === 'slam') { const safe = b.R * 1.2 + 20, side = b.x < safe ? 1 : b.x > run.fw - safe ? -1 : Math.sign(s.x - b.x) || 1; cost += Math.max(0, safe - (ex - b.x) * side); } if (b.state === 'throw' && b.aim && !b.fired && Math.hypot(ex - b.aim[0], ey - b.aim[1]) < 90) cost += 40; }
    if (cost < low) { low = cost; best = [mx, my]; }
  }
  const ahead = run.planets.some(p => Math.abs(p.x - s.x) < p.r && p.y < s.y);
  let dash = false, mx = best[0], my = best[1];
  if (s.wait <= 0) {
    if (open && Math.hypot(b.x - s.x, b.y - s.y) < b.R + 190) { const d = Math.hypot(b.x - s.x, b.y - s.y); mx = (b.x - s.x) / d; my = (b.y - s.y) / d; dash = true; }
    else { const p = run.planets.find(p => (p.cracked || p.size === 'small') && Math.hypot(p.x - s.x, p.y - s.y) < p.r + 150 && p.y < s.y); if (p && run.rng() < 0.02) { const d = Math.hypot(p.x - s.x, p.y - s.y); mx = (p.x - s.x) / d; my = (p.y - s.y) / d; dash = true; } }
  }
  return { mx, my, shoot: ahead, dash };
}
function play(fw, fh, seed, skill, opts = {}) {
  const run = ctx.createRun(fw, fh, { rng: seeded(seed), ...opts }), dt = 1 / 120; let held = { mx: 0, my: 0 }, i = 0;
  while (run.t < 400 && !run.done && !(run.phase === 'lost' && run.endT > 1)) {
    const inp = i++ % skill.react === 0 ? (held = bot(run, skill)) : { ...held, dash: false };
    ctx.stepRun(run, dt, inp); run.events.length = 0;
    for (const v of [run.ship.x, run.ship.y, run.score, run.ship.ammo]) if (!Number.isFinite(v)) throw Error('bad number, seed ' + seed);
    if (run.planets.length > 90) throw Error('too many planets, seed ' + seed);
  }
  return run;
}
module.exports = { play, ctx };
const FIELDS = { computer: [1280, 720], phone: [460, 940] };
const SKILLS = { twitchy: { see: 0.8, react: 6 }, steady: { see: 0.5, react: 22 }, slow: { see: 0.35, react: 40 } };
function report(name, who, n) {
  const [fw, fh] = FIELDS[name], runs = Array.from({ length: n }, (_, i) => play(fw, fh, i + 1, SKILLS[who])), won = runs.filter(r => r.phase === 'won');
  const avg = (f, d = 0) => (runs.reduce((a, r) => a + f(r), 0) / n).toFixed(d);
  console.log(name.padEnd(9), who.padEnd(8), `won ${won.length}/${n}, reached the Giant ${runs.filter(r => r.boss).length}, score ${avg(r => r.score)}, skims ${avg(r => r.skims)}, slices ${avg(r => r.slices)}, hits ${avg(r => r.hits, 1)}, notes ${avg(r => r.got)}, stars 0/1/2/3: ${[0, 1, 2, 3].map(q => runs.filter(r => r.stars === q).length).join('/')}, scores ${runs.map(r => r.score).sort((a, b) => a - b).filter((_, i) => i % Math.ceil(n / 5) === 0).join(' ')}, ${avg(r => r.t)} seconds, stuck ${runs.filter(r => r.t >= 400).length}`);
}
if (require.main === module) {
  const [, , name, who, n = 40] = process.argv;
  if (name) report(name, who, +n);
  // one process per player, side by side, so the whole check stays quick
  else for (const f in FIELDS) for (const k in SKILLS) require('child_process').spawn(process.execPath, [__filename, f, k, n], { stdio: 'inherit' });
}
