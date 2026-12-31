// Songs from YouTube, through YouTube's own player. With the video on, the page keeps a strip for it beside
// the game (above it on a phone). With it off, the player sits behind the game and only its sound is left. YouTube's own rules ask for
// the video to be visible, so it could refuse to play that way one day; music files never have that problem.
const Tube = (() => {
  // YouTube needs a real web address: it refuses pages opened from a file, and some embedded pages block it
  const works = /^https?:$/.test(location.protocol) && self === top;
  let p = null, ready = null, id = null, want = false, vol = 0.8, on = {}, late = 0;
  const parse = text => {
    const s = text.trim(); if (/^[\w-]{11}$/.test(s)) return s;
    let u; try { u = new URL(/^https?:/i.test(s) ? s : 'https://' + s); } catch { return null; }
    const h = u.hostname.replace(/^(www|m|music)\./, ''), path = u.pathname.split('/'); let v = null;
    if (h === 'youtu.be') v = path[1]; else if (h === 'youtube.com' || h === 'youtube-nocookie.com') v = u.searchParams.get('v') || (/^(shorts|embed|live)$/.test(path[1]) ? path[2] : null);
    return /^[\w-]{11}$/.test(v || '') ? v : null;
  };
  function boot(first) { // nothing is loaded from YouTube before you choose one of its songs
    return ready ||= new Promise((ok, no) => {
      const s = document.createElement('script'), stop = setTimeout(() => no(Error('slow')), 12000); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = no; document.head.append(s);
      self.onYouTubeIframeAPIReady = () => { p = new YT.Player('yt', { width: '100%', height: '100%', videoId: first, playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: {
        onReady: () => { clearTimeout(stop); p.setVolume(vol * 100); ok(); }, onError: () => on.error?.(),
        onStateChange: e => { if (e.data === 0) on.ended?.(); if (e.data === 1) { clearTimeout(late); on.playing?.(p.getVideoData?.().title, p.getDuration()); } if (e.data === 2) on.paused?.(); },
      } }); };
    }).catch(e => { ready = null; throw e; });
  }
  async function play(v) {
    want = true; const other = v !== id; id = v; clearTimeout(late);
    try { await boot(v); } catch { if (want && id === v) on.offline?.(); return; }
    if (id !== v) return; if (other && p.getVideoData?.().video_id !== v) p[want ? 'loadVideoById' : 'cueVideoById'](v); else if (want) p.playVideo();
    if (want) late = setTimeout(() => { if (want && p.getPlayerState() !== 1 && p.getPlayerState() !== 3) on.stuck?.(); }, 3500); // some phones want a tap on the video itself, once
  }
  return {
    works, parse, play, pause() { want = false; clearTimeout(late); p?.pauseVideo?.(); }, again() { p?.seekTo?.(0); p?.playVideo?.(); },
    volume(v) { vol = v; p?.setVolume?.(v * 100); }, on(f) { on = f; }, get place() { const d = p?.getDuration?.() || 0; return d > 0 ? p.getCurrentTime() / d : 0; },
  };
})();
