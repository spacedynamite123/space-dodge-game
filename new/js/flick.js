// Tells a flick from an ordinary drag. A flick is a quick stroke: either the finger leaves the glass while
// still moving fast, or it moves so fast that waiting for it to leave would only feel slow.
// Speeds are in screen pixels per second.
// Sensitivity goes from 0 (only a hard flick counts) to 100 (a light one is enough); 50 is normal.
const flickNeeds = sens => { const k = 1.6 ** ((50 - sens) / 50); return { up: 750 * k, move: 1900 * k }; };

function createFlick() {
  let trail = [], ready = true;
  const speed = (now, span) => {
    const from = trail.find(p => now - p.t <= span); if (!from) return null;
    const to = trail[trail.length - 1], dx = to.x - from.x, dy = to.y - from.y, dt = Math.max(16, to.t - from.t), d = Math.hypot(dx, dy);
    return { v: d / dt * 1000, d, x: dx / (d || 1), y: dy / (d || 1) };
  };
  const fire = s => { ready = false; return { x: s.x, y: s.y }; };
  return {
    down(x, y, t) { trail = [{ x, y, t }]; ready = true; },
    move(x, y, t, sens = 50) {
      trail.push({ x, y, t }); trail = trail.filter(p => t - p.t <= 120);
      const s = speed(t, 60); if (!s) return null;
      if (!ready) { if (s.v < 500) ready = true; return null; } // one stroke is one dash
      return s.v >= flickNeeds(sens).move && s.d >= 55 ? fire(s) : null;
    },
    up(t, sens = 50) {
      const last = trail[trail.length - 1]; if (!last || !ready || t - last.t > 50) return null; // it had stopped first
      const s = speed(t, 90); return s && s.v >= flickNeeds(sens).up && s.d >= 24 ? fire(s) : null;
    },
  };
}
