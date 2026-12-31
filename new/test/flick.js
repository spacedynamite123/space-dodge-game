// Checks that drags stay drags and flicks become dashes. Run it with: node test/flick.js
const fs = require('fs'), path = require('path'), vm = require('vm'), ctx = vm.createContext({ Math });
vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/flick.js'), 'utf8') + ';globalThis.createFlick=createFlick', ctx);
// parts: [speed in pixels per second, milliseconds, direction in degrees]
function stroke(parts, { hz = 60, sens = 50, lift = 8 } = {}) {
  const f = ctx.createFlick(), out = []; let x = 200, y = 500, t = 0; const dt = 1000 / hz; f.down(x, y, t);
  for (const [v, ms, deg = 0] of parts) for (let e = 0; e < ms; e += dt) { t += dt; x += Math.cos(deg * Math.PI / 180) * v * dt / 1000; y += Math.sin(deg * Math.PI / 180) * v * dt / 1000; if (v) { const r = f.move(x, y, t, sens); if (r) out.push(r); } }
  const r = lift === null ? null : f.up(t + lift, sens); if (r) out.push(r); return out;
}
const cases = [
  ['slow drag, then lift', [[250, 600]], 0], ['steady drag, then lift', [[450, 500]], 0], ['quick dodge that stops', [[1300, 130], [150, 80]], 0],
  ['quick dodge, finger rests, lift', [[1300, 130], [0, 120]], 0], ['weaving left and right', [[900, 150], [900, 150, 180], [900, 150], [120, 60]], 0], ['a tap', [[60, 50]], 0],
  ['short flick and lift', [[1400, 70]], 1], ['normal flick and lift', [[2200, 80]], 1], ['drag, then flick up', [[200, 400], [1700, 80, -90]], 1],
  ['hard flick without lifting', [[200, 300], [3000, 90], [100, 200]], 1], ['two flicks without lifting', [[2800, 90], [100, 200], [2800, 90, 180], [100, 100]], 2], ['long hard swipe is one dash', [[2800, 220]], 1],
];
let bad = 0;
for (const hz of [60, 120]) for (const [name, parts, want] of cases) { const got = stroke(parts, { hz }).length; if (got !== want) { bad++; console.log('WRONG', hz + ' Hz', name, 'wanted', want, 'got', got); } }
const up = stroke([[200, 400], [1700, 80, -90]])[0]; if (!(up && up.y < -0.95)) { bad++; console.log('WRONG direction', up); }
// the slider really changes what counts
for (const [v, sens, want] of [[600, 50, 0], [600, 90, 1], [1000, 50, 1], [1000, 5, 0]]) { const got = stroke([[v, 90]], { sens }).length; if (got !== want) { bad++; console.log('WRONG sensitivity', sens, v, 'got', got); } }
console.log(bad ? bad + ' wrong' : `all ${cases.length * 2 + 5} checks pass`); process.exitCode = bad ? 1 : 0;
