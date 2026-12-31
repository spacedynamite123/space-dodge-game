// Ties it together: screens, keys and touch, saving, and the clock.
const KEY = 'space-dodge-2', practice = new URLSearchParams(location.search).has('giant');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const save = { best: 0, stars: 0, notes: 0, ship: 'needle', owned: {}, mine: 0, video: 1, song: 0, music: 80, effects: 70, opt: { shake: calm ? 0 : 1, glow: 1, flash: calm ? 0 : 1, auto: 1, buzz: 1, move: 100, flick: 50 }, keys: { shoot: ['Space', 'Space'], dash: ['Shift', 'Shift'] }, learnt: {}, version: 1 };
const fresh = JSON.stringify({ music: save.music, effects: save.effects, opt: save.opt, keys: save.keys }); // what Restore defaults goes back to
try { const old = JSON.parse(localStorage.getItem(KEY)); for (const k in save) if (old && typeof old[k] === typeof save[k]) save[k] = typeof save[k] === 'object' ? { ...save[k], ...old[k] } : old[k]; } catch { /* nothing saved yet */ }
if (save.version < 2) { save.version = 2; save.opt.auto = 1; } // phones: shooting by itself became the normal way
if (save.version < 3) { save.version = 3; save.opt.flick = [80, 50, 20][save.opt.flick] ?? 50; } // three choices became a slider
if (!ownsShip(save, shipOf(save.ship))) save.ship = 'needle';
SKIN = shipOf(save.ship);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private window: play on without saving */ } };

let screen = 'menu', from = 'menu', run = null, clock = 0, sceneT = 0, last = 0, left = 0, slowT = 0, frozen = 0, spin = 0, wantTune = true, endAt = 0, newBest = false, armed = null;
const input = { mx: 0, my: 0, dragX: 0, dragY: 0, shoot: false, auto: false, dash: false, dashDir: null }, down = new Set();
const isTouch = () => document.body.classList.contains('touch');

function show(s) {
  screen = s; document.body.dataset.screen = s;
  if (s !== 'play') { down.clear(); input.shoot = false; input.dragX = input.dragY = 0; guns.clear(); press = null; tap = false; hint(''); }
  if (s === 'menu') { $('mshop').classList.toggle('new', SHIPS.some(q => !ownsShip(save, q) && save.notes >= q.price)); $('best').textContent = save.best ? `Best score ${save.best.toLocaleString('en')}` : 'Every planet is a record. Your ship is the needle.'; tune(wantTune); $('have').hidden = !save.stars && !save.notes; starRow('mstars', save.stars); $('mnotes').textContent = save.notes.toLocaleString('en'); $('mnotes').parentNode.setAttribute('aria-label', `${save.notes} notes`); }
}
function starRow(id, n) { [...$(id).children].forEach((q, i) => q.classList.toggle('on', i < n)); $(id).setAttribute('aria-label', `${n} of 3 stars`); }
function tune(on) { wantTune = on; if (on) Sound.music('theme'); else Sound.hold(); tuneIcon(on); }
function tuneIcon(on) { $('tune').setAttribute('aria-label', on ? 'Pause music' : 'Play music'); $('tunei').setAttribute('d', on ? 'M8 5v14M16 5v14' : 'M7 5v14l12-7z'); }

// ---------- playing ----------
function newRun() {
  Sound.start(); const { fw, fh } = View.field; run = createRun(fw, fh, { boss: practice }); View.clear(); slowT = frozen = 0;
  Sound.music(practice ? 'giant' : 'theme', true); show('play'); if (Sound.own) nowPlaying();
}
function pause() {
  if (screen !== 'play' && screen !== 'count') return; if (run.phase === 'lost' || run.phase === 'won') return;
  Sound.hold(); show('pause'); ask(false); $('where').textContent = run.boss ? 'Home Orbit, against the Giant' : `Home Orbit, ${Math.min(99, Math.round(run.t / TUNE.levelTime * 100))}% of the way to the Giant`; $('lose').textContent = run.score.toLocaleString('en'); $('pnow').hidden = !Sound.own;
}
function resume() { left = 3; Sound.start(); Sound.play('count'); show('count'); }
function ask(on) { $('sure').hidden = !on; $('choices').hidden = on; if (on) $('stay').focus(); }
function finish() {
  const won = run.phase === 'won', old = save.best; newBest = !practice && run.score > old; if (newBest) save.best = run.score; if (!practice) save.stars = Math.max(save.stars, run.stars); store();
  $('won').hidden = practice; starRow('ostars', 0); $('onotes').textContent = `+${run.got}`;
  $('oshop').hidden = practice || !SHIPS.some(q => !ownsShip(save, q) && save.notes >= q.price && save.notes - run.got < q.price); // only on the run that got you there
  Sound.rest(); endAt = clock; show('over');
  $('title').textContent = won ? 'Home Orbit cleared!' : newBest ? 'New record!' : 'Game over';
  $('diff').textContent = practice ? 'Practice run, so the score is not saved' : newBest ? (old ? `You beat your best by ${(run.score - old).toLocaleString('en')}` : 'Your first record') : run.score === old ? 'Exactly your best' : `${(old - run.score).toLocaleString('en')} points from your best`;
  $('who').textContent = won ? `The Giant is down. Bonus for time and lives: ${run.bonus.toLocaleString('en')}.` : run.boss ? `The Giant stopped you with ${run.boss.hp} ${run.boss.hp === 1 ? 'dash' : 'dashes'} to go.` : `You were ${Math.min(99, Math.round(run.t / TUNE.levelTime * 100))}% of the way to the Giant.`;
  if (!practice && run.stars < 3) $('who').textContent += `\nNext star at ${STARS[run.stars].toLocaleString('en')}.`;
  const icons = ['<circle cx="15" cy="15" r="4" fill="currentColor"/>', '<path d="M15 5v20"/>', '<path d="M5 19l5-9 5 9 5-9 5 9" stroke="#ff5a4a"/>', '<path d="M6 20a9 9 0 0 1 18 0M11 20a4 4 0 0 1 8 0"/>'];
  const word = (n, one, many) => [n, n === 1 ? one : many];
  $('stats').innerHTML = [word(run.skims, 'skim', 'skims'), word(run.slices, 'slice', 'slices'), word(run.hits, 'hit', 'hits'), [run.bestCombo ? '×' + run.bestCombo : '0', 'best combo']].map((q, i) => `<li><svg viewBox="0 0 30 30" aria-hidden="true">${icons[i]}</svg><span><b>${q[0]}</b>${q[1]}</span></li>`).join('');
}

// ---------- the shop: notes buy ships ----------
let look = SKIN, lookAt = 0, wonAt = -9;
const NOTE = document.querySelector('.note').outerHTML;
$('ships').innerHTML = SHIPS.map(q => `<button type="button" data-ship="${q.id}"><canvas aria-hidden="true"></canvas><span></span></button>`).join('');
function openShop(where) { from = where; look = SHIPS.find(q => !ownsShip(save, q) && save.notes >= q.price) || SKIN; lookAt = clock; wonAt = -9; show('shop'); shelf(); }
function shelf() {
  $('snotes').textContent = save.notes.toLocaleString('en'); $('snotes').parentNode.setAttribute('aria-label', `${save.notes} notes`);
  SHIPS.forEach((q, i) => {
    const b = $('ships').children[i], own = ownsShip(save, q); b.setAttribute('aria-pressed', q === look); b.classList.toggle('own', own);
    b.setAttribute('aria-label', `${q.name}, ${q === SKIN ? 'flying now' : own ? 'yours' : q.price + ' notes'}`);
    b.lastChild.innerHTML = q === SKIN ? 'Flying' : own ? 'Yours' : NOTE + q.price; View.tile(b.firstChild, q);
  });
  const own = ownsShip(save, look), short = look.price - save.notes, a = $('take');
  $('sname').textContent = look.name; $('sabout').textContent = look.about; a.setAttribute('aria-disabled', !own && short > 0);
  a.textContent = own ? 'Play' : short > 0 ? `${short} more ${short === 1 ? 'note' : 'notes'} to go` : `Unlock for ${look.price} notes`;
  a.style.setProperty('--v', own ? '0%' : clamp(save.notes / look.price) * 100 + '%');
}
// looking at a ship you own also puts you in it
function pick(q) { if (q !== look) { look = q; lookAt = clock; Sound.play('note', { n: SHIPS.indexOf(q) * 2 }); } if (ownsShip(save, q) && q !== SKIN) { SKIN = q; save.ship = q.id; store(); } shelf(); }
function take() {
  if (ownsShip(save, look)) return newRun(); if (!buyShip(save, look.id)) return Sound.play('early');
  SKIN = look; store(); wonAt = clock; Sound.play('star', { n: 3 }); buzz(BUZZ.star); shelf();
}

// ---------- your own songs ----------
let view = 0, sayT = 0; // which side of the Music screen is open: 0 the game's music, 1 yours
const time = s => s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '';
function openMusic() { $('tube').hidden = !Tube.works; $('web').hidden = Tube.works;  from = 'menu'; view = +!!save.mine; $('mmsg').textContent = ''; show('music'); songs(); }
function label() { const s = Sound.own && Songs.cur; $('nname').textContent = s ? s.name : 'Home Orbit theme'; $('vname').textContent = s ? s.name : ''; $('nsub').textContent = s ? 'From your songs' : 'Made for this game'; $('pname').textContent = s ? s.name : ''; }
function useMine(on) { on = on && Songs.list.length > 0; save.mine = +on; store(); Sound.use(on ? Songs : null); label(); room(); }
function showVideo(v) { save.video = v; store(); room(); songs(); }
// keeps a place for the video for as long as your list has a YouTube song in it, so the game never changes size during a run
function room() { const on = !!Sound.own && Songs.list.some(s => s.yt) && !!save.video; if (document.body.classList.contains('video') !== on) { document.body.classList.toggle('video', on); resized(); } }
function songs() {
  document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === view)); $('mine').hidden = !view; $('theirs').hidden = !!view; $('none').hidden = Songs.list.length > 0; document.querySelectorAll('[data-yt]').forEach(b => { b.hidden = Songs.list.some(s => s.yt === b.dataset.yt); }); $('first').hidden = !document.querySelector('[data-yt]:not([hidden])');
  $('flyrow').hidden = !Songs.list.some(s => s.yt); document.querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === save.video));
  $('list').replaceChildren(...Songs.list.map(s => {
    const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'), x = document.createElement('button'), here = Sound.own && s === Songs.cur;
    n.textContent = s.name; t.textContent = here ? 'Playing' : time(s.len); b.append(n, t); b.type = x.type = 'button'; b.setAttribute('aria-pressed', here); b.dataset.play = s.id;
    x.className = 'x'; x.dataset.drop = s.id; x.setAttribute('aria-label', `Remove ${s.name}`); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; li.append(b, x); return li;
  }));
}
function nowPlaying() { if (!Songs.cur) return; $('np').textContent = Songs.cur.name; $('np').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('np').classList.remove('on'), 3500); }
Songs.onchange(s => { save.song = s.id; store(); label(); if (screen === 'menu' && Sound.own) tuneIcon(Songs.playing); if (screen === 'music') songs(); if (screen === 'play') nowPlaying(); });
Songs.ontrouble((what, s) => {
  const text = what === 'stuck' ? save.video ? 'Tap the video to start the song.' : 'Your phone wants one tap on the video first. Turn Video on in Music, then tap it.' : what === 'offline' ? 'YouTube can’t be reached right now.' : `“${s.name}” only plays on YouTube itself.`;
  if (screen === 'music') { $('mmsg').textContent = text; songs(); } else { $('np').textContent = text; $('np').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('np').classList.remove('on'), 5000); }
});
async function addLink(yt, name) {
  const r = await Songs.link(yt, name); useMine(true); wantTune = true; Sound.start(); Songs.play(r.song); label(); songs();
  $('mmsg').textContent = r.old ? 'That song is already in your list.' : r.unsaved ? 'This song can’t be saved, so it is gone once you close the game.' : 'Song added.';
}
$('tube').addEventListener('submit', e => { e.preventDefault(); const v = Tube.parse($('link').value); if (!v) { $('mmsg').textContent = 'Paste a link to one YouTube video, not a playlist or a channel.'; return $('link').focus(); } $('link').value = ''; addLink(v); });
Songs.load().then(() => { Songs.choose(save.song); if (save.mine) useMine(true); songs(); });
$('music').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.m) { view = +d.m; $('mmsg').textContent = ''; if (!view || Songs.list.length) { useMine(!!view); wantTune = true; Sound.music('theme'); } songs(); }
  if (d.f) showVideo(+d.f);
  if (d.yt) addLink(d.yt, b.textContent);
  if (d.play) { const s = Songs.list.find(q => q.id === +d.play); useMine(true); wantTune = true; Songs.play(s); label(); songs(); }
  if (d.drop) { const s = Songs.list.find(q => q.id === +d.drop); Songs.remove(+d.drop); if (!Songs.list.length) { useMine(false); if (wantTune) Sound.music('theme'); } label(); songs(); $('mmsg').textContent = `${s.name} is removed from the game. The file itself is untouched.`; $('add').focus(); }
});
$('add').addEventListener('click', () => $('files').click());
$('files').addEventListener('change', async () => {
  const files = [...$('files').files]; $('files').value = ''; if (!files.length) return; $('mmsg').textContent = 'Adding…'; const r = await Songs.add(files), n = r.added.length;
  if (n) { useMine(true); wantTune = true; Sound.start(); if (screen === 'music') { Songs.play(r.added[0]); label(); } }
  $('mmsg').textContent = [n && r.unsaved ? 'There was no room to save these, so they are gone once you close the game.' : n ? (n === 1 ? 'Song added.' : `${n} songs added.`) : '', r.failed.length ? `This browser can’t play ${r.failed.join(', ')}.` : ''].filter(Boolean).join(' '); songs();
});

// Short tips, each shown until you have done the thing once
function hint(text) { const h = $('hint'); if (text && h.textContent !== text) h.textContent = text; h.classList.toggle('on', !!text); }
function learn(what) { if (!save.learnt[what]) { save.learnt[what] = 1; store(); } }
let moved = 0;
function tips(dt) {
  const L = save.learnt, t = isTouch(), key = k => save.keys[k][1], b = run.boss; if (run.phase === 'lost' || run.phase === 'won') return hint('');
  if (!L.move && (moved += run.ship.moved || 0) > 260) learn('move');
  if (!L.move) hint(t ? 'Drag anywhere to fly' : 'Fly with W A S D or the arrow keys');
  else if (b && b.cracked && b.round === 0) hint(t ? 'It is open! Flick towards it' : `It is open! Fly at it and press ${key('dash')}`);
  else if (b) hint('');
  else if (!L.slice && run.planets.some(p => p.cracked && p.y > 0)) hint(t ? 'Cracked! Flick through it' : `Cracked! Fly at it and press ${key('dash')}`);
  else if (run.t > 2 && (t ? !L.press && !save.opt.auto : !L.shoot)) hint(t ? 'Press and hold anywhere to shoot' : `Hold ${key('shoot')} to shoot`);
  else if (!L.skim && run.t > 9) hint('Fly close past a planet to refill your shots');
  else hint('');
}

function events() {
  for (const e of run.events) {
    View.react(e, run); Sound.play(e.type, e);
    if (e.type === 'giant') Sound.music('giant', true);
    if (e.type === 'lost' || e.type === 'won') { Sound.rest(); slowT = e.type === 'won' ? 1.4 : 0.8; }
    if (e.type === 'skim' || e.type === 'slice') learn(e.type);
    if (e.type === 'shoot' || e.type === 'empty') { tap = false; if (!input.auto) learn(isTouch() ? 'press' : 'shoot'); }
    if (e.type === 'note' && !practice) { save.notes++; store(); } // kept even if you lose
    if (BUZZ[e.type]) buzz(BUZZ[e.type]);
  }
  run.events.length = 0;
}
// what the phone does in your hand, in milliseconds (on, off, on...); iPhones do not let web pages do this
const BUZZ = { dash: 28, slice: 45, bounce: 35, hurt: 90, slam: 40, strike: [60, 40, 110], star: [25, 50, 25] };
function buzz(ms) { if (isTouch() && save.opt.buzz) try { navigator.vibrate?.(ms); } catch { /* not allowed here */ } }
const STEP = 1 / 120; let spare = 0;
function advance(dt) {
  if (frozen > 0) { frozen -= dt; return; }
  slowT = Math.max(0, slowT - dt); const d = dt * (slowT > 0 ? 0.32 : 1); sceneT += d; spare += d;
  const steps = Math.floor(spare / STEP); if (!steps) return; spare -= steps * STEP;
  const has = (...k) => k.some(q => down.has(q)) ? 1 : 0;
  input.mx = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft'); input.my = has('KeyS', 'ArrowDown') - has('KeyW', 'ArrowUp');
  if (press && !press.moved && clock - press.t > 0.16) { guns.add(press.id); press = null; }
  input.shoot = down.has(save.keys.shoot[0]) || guns.size > 0 || tap; input.auto = isTouch() && !!save.opt.auto;
  const dx = input.dragX / steps, dy = input.dragY / steps; input.dragX = input.dragY = 0;
  for (let i = 0; i < steps; i++) { stepRun(run, STEP, { ...input, dragX: dx, dragY: dy }); input.dash = false; input.dashDir = null; events(); }
  View.step(d); frozen = View.takeFreeze(); tips(d);
  if (run.done || (run.phase === 'lost' && run.endT > 1)) finish();
}

function frame(ms) {
  const now = ms / 1000, dt = Math.min(0.05, now - last || 0); last = now; clock += dt;
  const at = screen === 'settings' ? from : screen;
  if (screen === 'play') advance(dt);
  if (screen === 'count') { const n = Math.ceil(left); left -= dt; if (left <= 0) { Sound.music(run.boss ? 'giant' : 'theme'); show('play'); } else if (Math.ceil(left) !== n) Sound.play('count'); }
  if (screen === 'play') View.draw(run, sceneT);
  else if (screen === 'count') { View.draw(run, sceneT); View.countIn(Math.max(0.01, left)); }
  else if (at === 'pause') { View.draw(run, sceneT, { dim: screen === 'settings' ? 0.85 : $('app').clientWidth < 700 ? 0.76 : 0.62, hud: screen !== 'settings' }); if (screen === 'pause') View.pauseMark(); }
  else if (at === 'over') {
    const k = calm ? 1 : smooth((clock - endAt) / 2.2), s = Math.round(run.score * k / 10) * 10, t = (k >= 1 ? run.score : s).toLocaleString('en'); if ($('score').textContent !== t) $('score').textContent = t;
    if (!practice) for (let i = 0; i < run.stars; i++) { const q = $('ostars').children[i]; if (!q.classList.contains('on') && (k >= 1 || s >= STARS[i])) { starRow('ostars', i + 1); Sound.play('star', { n: i + 1 }); buzz(20); break; } }
    const b = $('space').getBoundingClientRect(); View.end(run, clock, k, newBest, { y: b.top - View.canvas.getBoundingClientRect().top, h: b.height });
  } else if (screen === 'shop') { const b = $('stage').getBoundingClientRect(); View.shop(clock, look, clock - lookAt, clock - wonAt, { y: b.top - View.canvas.getBoundingClientRect().top, h: b.height }); }
  else { const on = Sound.playing; if (on) spin += dt; View.menu(clock, spin, Sound.place, on, screen === 'settings' || screen === 'music'); }
  if (screen === 'settings') { View.preview($('pv'), clock); if (isTouch()) { stepTry(dt); View.tryout($('try'), pad, clock); } }
  requestAnimationFrame(frame);
}

// ---------- keys ----------
const same = c => c.replace(/^(Shift|Control|Alt|Meta)(Left|Right)$/, '$1');
const taken = /^(Key[WASD]|Arrow.*|Tab|Enter|Escape|KeyP|Control|Alt|Meta)$/;
addEventListener('keydown', e => {
  const code = same(e.code);
  if (armed) return rebind(e, code);
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.closest?.('button,input');
  if (screen === 'play') {
    if (code === 'Escape' || code === 'KeyP') { e.preventDefault(); if (!e.repeat) pause(); return; }
    if (code !== 'Tab') { e.preventDefault(); document.activeElement?.blur?.(); }
    if (code === 'KeyN' && !e.repeat && Sound.own && !Object.values(save.keys).some(k => k[0] === code)) return Songs.next();
    down.add(code); if (!e.repeat && (code === save.keys.dash[0] || (code === 'KeyK' && save.keys.shoot[0] !== 'KeyK'))) input.dash = true;
  } else if ((code === 'Escape' || code === 'KeyP') && !e.repeat) { if (screen === 'pause') resume(); else if (screen === 'settings' || screen === 'shop' || screen === 'music') back(); }
  else if (screen === 'shop' && (code === 'ArrowLeft' || code === 'ArrowRight')) { e.preventDefault(); const n = SHIPS.length; pick(SHIPS[(SHIPS.indexOf(look) + (code === 'ArrowLeft' ? n - 1 : 1)) % n]); $('ships').children[SHIPS.indexOf(look)].focus(); }
  else if ((code === 'Space' || code === 'Enter') && !e.repeat && !typing && (screen === 'menu' || (screen === 'over' && clock - endAt > 0.5))) { e.preventDefault(); newRun(); }
});
addEventListener('keyup', e => { down.delete(same(e.code)); if (e.code === 'Space' && e.target.classList?.contains('key')) e.preventDefault(); });
function rebind(e, code) {
  e.preventDefault(); e.stopPropagation(); const w = armed.dataset.key, other = w === 'shoot' ? 'dash' : 'shoot', name = code === 'Space' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : code.replace(/^Key/, '');
  const end = m => { armed.classList.remove('wait'); armed = null; keys(); $('keymsg').textContent = m; };
  if (code === 'Escape') return end('Click a key to change it.');
  if (taken.test(code) || save.keys[other][0] === code) { $('keymsg').textContent = `${name} is already used. Press another key.`; return; }
  save.keys[w] = [code, name]; store(); end(`${w === 'shoot' ? 'Shoot' : 'Dash'} is now ${name}.`);
}

// ---------- touch: drag to fly, flick to dash ----------
// With "Shoot by itself" off, a press that stays still becomes a shooting finger (and can steer),
// a press that moves first only flies, and a second finger always shoots.
let finger = null, fx = 0, fy = 0, press = null, tap = false; const guns = new Set(), flick = createFlick(), reach = () => 1.25 * save.opt.move / 100;
function flicked(dir) { if (!dir || screen !== 'play') return; input.dash = true; input.dashDir = dir; input.dragX = input.dragY = 0; }
addEventListener('pointerdown', e => {
  Sound.start(); if (screen === 'menu' && wantTune && !Sound.playing && !e.target.closest?.('#tune')) tune(true);
  if (e.pointerType !== 'mouse') document.body.classList.add('touch');
}, true);
View.canvas.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return; View.canvas.setPointerCapture(e.pointerId);
  if (finger !== null) { if (screen === 'play' && !save.opt.auto) guns.add(e.pointerId); return; }
  finger = e.pointerId; fx = e.clientX; fy = e.clientY; flick.down(fx, fy, e.timeStamp);
  if (!save.opt.auto) press = { id: finger, x: fx, y: fy, t: clock, moved: false };
});
View.canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== finger) return;
  if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) press.moved = true;
  if (screen === 'play') { input.dragX += (e.clientX - fx) / View.scale * reach(); input.dragY += (e.clientY - fy) / View.scale * reach(); }
  fx = e.clientX; fy = e.clientY; flicked(flick.move(fx, fy, e.timeStamp, save.opt.flick));
});
for (const n of ['pointerup', 'pointercancel']) View.canvas.addEventListener(n, e => {
  guns.delete(e.pointerId); if (e.pointerId !== finger) return; finger = null;
  if (n === 'pointerup') { if (press && !press.moved && screen === 'play') tap = true; flicked(flick.up(e.timeStamp, save.opt.flick)); } press = null;
});

// ---------- the place in the settings to try your sensitivity ----------
const pad = { x: 0, y: 0, dx: 0, dy: -1, fromX: 0, fromY: 0, t: 9, used: false }, padFlick = createFlick(); let padFinger = null, px = 0, py = 0;
function tryDash(dir) { if (!dir || pad.t < 0.3) return; Object.assign(pad, { dx: dir.x, dy: dir.y, fromX: pad.x, fromY: pad.y, t: 0 }); Sound.play('dash'); buzz(BUZZ.dash); }
function stepTry(dt) {
  const c = $('try'), w = c.clientWidth, h = c.clientHeight; if (!w) return; if (!pad.x) { pad.x = w / 2; pad.y = h * 0.45; } pad.t += dt;
  if (pad.t < TUNE.dashTime) { pad.x += pad.dx * TUNE.dashSpeed * View.scale * dt; pad.y += pad.dy * TUNE.dashSpeed * View.scale * dt; } pad.x = clamp(pad.x, 22, w - 22); pad.y = clamp(pad.y, 34, h - 30);
}
$('try').addEventListener('pointerdown', e => { if (padFinger !== null) return; padFinger = e.pointerId; px = e.clientX; py = e.clientY; $('try').setPointerCapture(padFinger); padFlick.down(px, py, e.timeStamp); });
$('try').addEventListener('pointermove', e => { if (e.pointerId !== padFinger) return; if (pad.t >= TUNE.dashTime) { pad.x += (e.clientX - px) * reach(); pad.y += (e.clientY - py) * reach(); } pad.used = true; px = e.clientX; py = e.clientY; tryDash(padFlick.move(px, py, e.timeStamp, save.opt.flick)); });
for (const n of ['pointerup', 'pointercancel']) $('try').addEventListener(n, e => { if (e.pointerId !== padFinger) return; padFinger = null; if (n === 'pointerup') tryDash(padFlick.up(e.timeStamp, save.opt.flick)); });
addEventListener('contextmenu', e => { if (isTouch()) e.preventDefault(); });

// ---------- buttons and settings ----------
const on = (id, f) => $(id).addEventListener('click', f);
function openSettings(where) { settled(); from = where; show('settings'); }
function back() { armed = null; const to = from; show(to); if (to === 'pause') ask(false); }
on('play', newRun); on('again', newRun); on('restart', newRun); on('hold', pause); on('resume', resume); on('stay', resume); on('quit', () => ask(true));
on('leave', () => { run = null; show('menu'); }); on('tomenu', () => { run = null; show('menu'); }); on('mset', () => openSettings('menu')); on('pset', () => openSettings('pause')); on('back', back);
on('mmusic', openMusic); on('vhide', () => showVideo(0)); on('ubak', back); for (const id of ['pnext', 'vnext']) on(id, () => { Songs.next(); label(); });
on('mshop', () => openShop('menu')); on('oshop', () => openShop('over')); on('sback', back); on('take', take);
$('ships').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(shipOf(b.dataset.ship)); });
on('tune', () => { Sound.start(); tune(!Sound.playing); });
function keys() { document.querySelectorAll('.key').forEach(b => { b.textContent = save.keys[b.dataset.key][1]; }); }
const SLIDERS = { vm: [save, 'music', ''], vf: [save, 'effects', ''], sm: [save.opt, 'move', '%'], sf: [save.opt, 'flick', ''] };
function apply() {
  const o = save.opt; if (GL !== o.glow) { GL = o.glow; clearSprites(); } View.opt.shake = o.shake; View.opt.flash = o.flash;
  document.body.classList.toggle('auto', !!o.auto);
  document.querySelectorAll('.seg').forEach(q => q.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === o[q.dataset.o])));
  for (const [id, [at, k, unit]] of Object.entries(SLIDERS)) { const q = $(id), v = at[k]; q.value = v; q.style.setProperty('--v', (v - q.min) / (q.max - q.min) * 100 + '%'); $(id + 'o').textContent = v + unit; } Sound.volumes(save.music / 100, save.effects / 100);
}
$('settings').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const q = b.closest('.seg');
  if (q) { save.opt[q.dataset.o] = +b.dataset.v; store(); apply(); if (q.dataset.o === 'buzz') buzz(60); }
  if (b.dataset.key) { armed = b; document.querySelectorAll('.key').forEach(k => k.classList.toggle('wait', k === b)); $('keymsg').textContent = `Press the new key, or Escape to keep ${save.keys[b.dataset.key][1]}.`; }
});
for (const id in SLIDERS) $(id).addEventListener('input', () => { const [at, k] = SLIDERS[id]; at[k] = +$(id).value; apply(); store(); });
// Restore defaults: only the settings; scores, notes, ships and songs stay. The same button takes it back.
let before = null;
function defaults(text) { const d = JSON.parse(text); save.music = d.music; save.effects = d.effects; Object.assign(save.opt, d.opt); save.keys = d.keys; store(); keys(); apply(); }
on('reset', () => {
  if (before) { defaults(before); before = null; $('rmsg').textContent = 'Your settings are back.'; }
  else { before = JSON.stringify({ music: save.music, effects: save.effects, opt: save.opt, keys: save.keys }); defaults(fresh); $('rmsg').textContent = 'Done. Your notes, ships and scores are unchanged.'; }
  $('reset').textContent = before ? 'Undo' : 'Restore defaults';
});
function settled() { before = null; $('reset').textContent = 'Restore defaults'; $('rmsg').textContent = ''; } // any later change ends the chance to undo
$('settings').addEventListener('input', settled); $('settings').addEventListener('click', e => { if (e.target.closest('.seg button,.key')) settled(); });
$('vf').addEventListener('change', () => { Sound.start(); Sound.play('skim', { combo: 3 }); });

// ---------- window ----------
function resized() {
  const old = View.field, now = View.resize(); if (screen === 'shop') shelf(); View.setInset(parseFloat(getComputedStyle($('app')).getPropertyValue('padding-top')) || 0);
  if (run && old.fw && (old.fw !== now.fw || old.fh !== now.fh)) { const kx = now.fw / old.fw, ky = now.fh / old.fh; run.fw = now.fw; run.fh = now.fh; for (const q of [run.ship, run.boss, ...run.planets, ...run.shots, ...run.notes]) if (q) { q.x *= kx; q.y *= ky; } if (run.boss) { run.boss.R = Math.min(now.fw * 0.2, now.fh * 0.165); run.boss.home = Math.max(now.fh * 0.27, run.boss.R + 62); } pause(); }
}
addEventListener('resize', resized); addEventListener('blur', () => { down.clear(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); quiet = Sound.playing; Sound.hold(); } else if (quiet) { quiet = false; Sound.music('theme'); } }); let quiet = false;
if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) document.body.classList.add('touch');
document.body.classList.toggle('buzzes', 'vibrate' in navigator && matchMedia('(any-pointer: coarse)').matches);
resized(); keys(); apply(); show('menu'); requestAnimationFrame(frame);
