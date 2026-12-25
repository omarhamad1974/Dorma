/* ================= 3D OBJECT ON SCROLL · TURNTABLE VIDEO =================
   Reads a short video of a product turning once and keeps a set of still frames, so scrolling can show any angle at
   once (moving a video backwards and forwards directly stutters on phones). Loaded only when needed. */

/** @returns {Promise<{ frames: HTMLCanvasElement[], w: number, h: number }>} onFirst is called with the first frame while the rest are read */
export async function readFrames(url, count, { max = 900, onFirst = (/** @type {any} */ _f) => {}, alive = () => true } = {}) {
  const blob = await (await fetch(url)).blob(), src = URL.createObjectURL(blob), v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = src;
  const wait = (ev, ms = 6000) => new Promise((ok, no) => { const t = setTimeout(() => { off(); no(new Error('video ' + ev)); }, ms); const done = () => { off(); ok(null); }, bad = () => { off(); no(new Error('video')); }; const off = () => { clearTimeout(t); v.removeEventListener(ev, done); v.removeEventListener('error', bad); }; v.addEventListener(ev, done); v.addEventListener('error', bad); });
  try {
    v.load(); await wait('loadeddata', 12000);
    try { await v.play(); v.pause(); } catch { /* iPhones only decode after a play; others don't need it */ }
    let len = v.duration;
    if (!isFinite(len)) { v.currentTime = 1e7; await wait('seeked'); len = v.currentTime; } // some recorded videos don't say how long they are
    const k = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k), frames = [];
    for (let i = 0; i < count && alive(); i++) {
      const t = (i / count) * Math.max(0.01, len - 0.04);
      if (Math.abs(v.currentTime - t) > 0.001) { const w8 = wait('seeked', 3000); v.currentTime = t; await w8; }
      const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h); frames.push(c);
      if (!i) onFirst({ frame: c, w, h });
    }
    return { frames, w, h };
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(src); }
}
