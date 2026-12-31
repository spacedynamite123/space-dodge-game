// Your own songs, played instead of the game's tune: music files from this device, or YouTube links (tube.js).
// The list is kept in this browser only. Files are never sent anywhere.
const Songs = (() => {
  const a = new Audio(); let list = [], cur = null, url = null, want = false, blocked = false, bad = 0, gain = null, vol = 0.8, db = null, changed = () => {}, trouble = () => {};
  const open = () => new Promise((ok, no) => { const q = indexedDB.open('space-dodge-songs', 1); q.onupgradeneeded = () => q.result.createObjectStore('songs', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => no(q.error); });
  const ask = (mode, f) => new Promise((ok, no) => { const t = db.transaction('songs', mode), q = f(t.objectStore('songs')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
  async function load() { try { db = await open(); list = (await ask('readonly', s => s.getAll())).filter(q => !q.yt || Tube.works).sort((x, y) => x.id - y.id); } catch { db = null; } return list; }
  // reads the length; null means this browser cannot play the file
  const probe = file => new Promise(done => {
    const p = new Audio(), u = URL.createObjectURL(file), end = v => { clearTimeout(late); p.onloadedmetadata = p.onerror = null; p.removeAttribute('src'); URL.revokeObjectURL(u); done(v); }, late = setTimeout(() => end(0), 4000);
    p.preload = 'metadata'; p.onloadedmetadata = () => end(Number.isFinite(p.duration) ? p.duration : 0); p.onerror = () => end(null); p.src = u;
  });
  async function add(files) {
    const out = { added: [], failed: [], unsaved: false }; let id = Date.now();
    for (const f of files) {
      const len = await probe(f); if (len === null) { out.failed.push(f.name); continue; }
      const s = { id: id++, name: f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ').trim() || 'Song', len, blob: f }; list.push(s); out.added.push(s);
      try { await put(s); } catch { out.unsaved = true; }
    }
    if (out.added.length) navigator.storage?.persist?.().catch(() => {});
    return out;
  }
  const put = s => { if (!db) return Promise.reject(Error('not saved')); return ask('readwrite', q => q.put(s)); };
  // a YouTube song; the name is filled in once YouTube tells us
  async function link(yt, name) {
    const old = list.find(q => q.yt === yt); if (old) return { song: old, old: true }; const s = { id: Date.now(), name: name || 'YouTube song', len: 0, yt }; list.push(s);
    try { await put(s); return { song: s }; } catch { return { song: s, unsaved: true }; }
  }
  function pick(s) { cur = s; if (url) URL.revokeObjectURL(url); url = null; if (s.yt) { a.pause(); a.removeAttribute('src'); } else { Tube.pause(); url = URL.createObjectURL(s.blob); a.src = url; } changed(s); }
  function play(s) { if (!list.length) return; want = true; if (s ? s !== cur : !cur) pick(s || list[0]); blocked = false; if (cur.yt) return Tube.play(cur.yt); a.play().catch(e => { if (e.name === 'NotAllowedError') blocked = true; }); }
  function step(n) { if (!list.length) return; const s = list[(list.indexOf(cur) + n + list.length) % list.length]; if (s === cur) { if (s.yt) Tube.again(); else a.currentTime = 0; } if (want) play(s); else pick(s); }
  function remove(id) {
    const i = list.findIndex(q => q.id === id), s = list[i]; if (!s) return; if (db) ask('readwrite', q => q.delete(id)).catch(() => {});
    if (s === cur) { if (list.length > 1) step(1); else { want = false; a.pause(); Tube.pause(); a.removeAttribute('src'); cur = null; } } list.splice(i, 1);
  }
  a.onended = () => step(1); a.onplaying = () => { bad = 0; };
  Tube.on({
    ended: () => { if (cur?.yt && want) step(1); }, stuck: () => trouble('stuck', cur), offline: () => trouble('offline', cur),
    playing(title, len) { bad = 0; if (!cur?.yt) return Tube.pause(); const new_ = (title && title !== cur.name) || !cur.len; if (title) cur.name = title; if (len) cur.len = len; if (new_) put(cur).catch(() => {}); if (!want || new_) { want = true; changed(cur); } },
    paused() { if (cur?.yt && want) { want = false; changed(cur); } }, // paused with the video's own button
    error() { const s = cur; if (!s?.yt) return; trouble('refused', s); if (want && ++bad < list.length) step(1); else want = false; },
  });
  a.onerror = () => { if (cur && want && ++bad < list.length) step(1); };
  addEventListener('click', () => { if (blocked && want) play(cur); }); // phones only let music start from a tap
  return {
    load, add, link, remove, play, next: () => step(1), pause() { want = false; blocked = false; a.pause(); Tube.pause(); },
    // through the same audio engine as the effects, because iPhones ignore a.volume
    attach(ac) { if (gain) return; gain = ac.createGain(); ac.createMediaElementSource(a).connect(gain); gain.connect(ac.destination); a.volume = 1; this.volume(vol); },
    volume(v) { vol = v; Tube.volume(v); if (gain) gain.gain.value = v * v * 0.8; },
    choose(id) { const s = list.find(q => q.id === id); if (s && !cur) pick(s); }, onchange(f) { changed = f; }, ontrouble(f) { trouble = f; },
    get list() { return list; }, get cur() { return cur; }, get playing() { return want; }, get place() { return cur?.yt ? Tube.place : a.duration > 0 && Number.isFinite(a.duration) ? a.currentTime / a.duration : 0; },
  };
})();
