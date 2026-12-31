/* ================= PRINTED DOTS =================
   One picture becomes the next through cyan, magenta and yellow dots that grow from a point (a pressed step, or the middle),
   each colour a little later than the one before. draw(p) paints any moment between 0 and 1, so the same drawing serves the
   site and a video. A small WebGL shader, no library. Used by site.js heroCarousel. */
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 res,from;uniform float p,cell;
float plate(float ang,float late){vec2 px=(v-from)*res;float c=cos(ang),s=sin(ang);vec2 q=mat2(c,-s,s,c)*px/cell;vec2 id=floor(q)+.5;float far=length(id*cell)/length(res);
  float g=clamp((p*1.75-late-far*.75)/.55,0.,1.);g=g*g*(3.-2.*g);float r=g*.78;return smoothstep(r,r-.09,length(q-id))*step(.001,g);}
void main(){vec3 a=texture2D(A,v).rgb,b=texture2D(B,v).rgb;if(p>=1.){gl_FragColor=vec4(b,1.);return;}
  gl_FragColor=vec4(mix(a,b,vec3(plate(.26,0.),plate(1.31,.2),plate(0.,.4))),1.);}`;

/** Dots on a canvas, or null when the browser has no WebGL. size: the dot size, 1 = as designed. */
export function dotsOn(canvas, { size = 1 } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = {}; ['A', 'B', 'res', 'from', 'p', 'cell'].forEach((n) => { u[n] = gl.getUniformLocation(pr, n); }); gl.uniform1i(u.A, 0); gl.uniform1i(u.B, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const tex = [0, 1].map((i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach((x) => gl.texParameteri(gl.TEXTURE_2D, x[0], x[1])); return t; });
  return {
    get lost() { return gl.isContextLost(); },
    /** The two pictures (canvases of the same shape) and where the dots start, 0 to 1 from the top left. Throws when a picture may not be read. */
    set(a, b, from = [.5, .5]) {
      canvas.width = a.width; canvas.height = a.height; gl.viewport(0, 0, a.width, a.height);
      [a, b].forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, x); });
      gl.uniform2f(u.res, a.width, a.height); gl.uniform2f(u.from, from[0], 1 - from[1]); gl.uniform1f(u.cell, Math.max(9, Math.max(a.width, a.height * .8) / 70) * Math.max(.4, Math.min(3, +size || 1)));
    },
    draw(p) { gl.uniform1f(u.p, Math.max(0, Math.min(1, p))); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    end() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}

const pics = (box) => [...box.querySelectorAll('img,video,canvas')].filter((el) => getComputedStyle(el).display !== 'none');
/** Lets a slide's pictures be read back. A picture whose host refuses goes back to normal, and that slide changes with a crossfade. */
export function readable(box) {
  box.querySelectorAll('img,video').forEach((el) => {
    if (!/^https?:/.test(el.src) || el.crossOrigin) return; const src = el.src;
    el.addEventListener('error', () => { if (!el.crossOrigin) return; el.removeAttribute('crossorigin'); el.src = src; }, { once: true });
    el.crossOrigin = 'anonymous'; el.src = src;
  });
}
/** Waits for a slide's picture, but not longer than `ms`. */
export function ready(box, ms = 1200) {
  const el = pics(box)[0]; if (!el || el.tagName === 'CANVAS') return Promise.resolve();
  const p = el.tagName === 'IMG' ? (el.loading = 'eager', el.decode().catch(() => {})) : el.readyState >= 2 ? Promise.resolve() : new Promise((ok) => el.addEventListener('loadeddata', ok, { once: true }));
  return Promise.race([p, new Promise((ok) => setTimeout(ok, ms))]);
}
/** What a slide shows right now (its crop and slow zoom included), painted on a canvas. null when it can't be read. */
export function snapshot(box, frame, max = 1600) {
  const el = pics(box)[0]; if (!el) return null;
  const iw = el.naturalWidth || el.videoWidth || (el.tagName === 'CANVAS' && el.width), ih = el.naturalHeight || el.videoHeight || (el.tagName === 'CANVAS' && el.height); if (!iw || !ih) return null;
  const F = frame.getBoundingClientRect(), R = el.getBoundingClientRect(); if (!F.width || !F.height) return null;
  const s = Math.min(Math.min(2, devicePixelRatio || 1), max / Math.max(F.width, F.height)), c = document.createElement('canvas'); c.width = Math.round(F.width * s); c.height = Math.round(F.height * s);
  const g = c.getContext('2d'); if (!g) return null; g.fillStyle = '#05060a'; g.fillRect(0, 0, c.width, c.height);
  const pos = getComputedStyle(el).objectPosition.split(' ').map((v) => (/%$/.test(v) ? parseFloat(v) / 100 : .5)), k = Math.max(R.width / iw, R.height / ih), sw = R.width / k, sh = R.height / k;
  try { g.drawImage(el, (iw - sw) * (pos[0] ?? .5), (ih - sh) * (pos[1] ?? .5), sw, sh, (R.left - F.left) * s, (R.top - F.top) * s, R.width * s, R.height * s); g.getImageData(0, 0, 1, 1); } catch { return null; }
  return c;
}
