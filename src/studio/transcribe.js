/* ================= SPEECH TO TEXT IN THE BROWSER (free) =================
   Whisper (speech-to-text) and OPUS-MT (English ↔ Arabic) running on this computer with Transformers.js.
   The library loads from the free jsDelivr CDN and the models from Hugging Face the first time only (the browser
   keeps them), so there is no AI token, no key and no paid service. Only used in the studio (subspanel.js).
   The pure rules (cutting audio, making lines) live in subtitles.js. */
import { SUB_MODELS, TRANSLATE_MODELS, splitWindows, cuesFromChunks, joinCues } from './subtitles';

const LIB_URL = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const SR = 16000;
let LIB = null;
const PIPES = new Map();

/** Transformers.js, loaded once (also used by cutout.js for the subject cut-out). */
export async function lib() {
  if (!LIB) LIB = import(/* @vite-ignore */ LIB_URL).catch(e => { LIB = null; throw e; });
  return LIB;
}

/** One model, loaded once per page. onLoad(share 0..1) while it downloads. */
async function pipe(task, model, onLoad) {
  const key = task + '|' + model;
  if (PIPES.has(key)) return PIPES.get(key);
  const T = await lib();
  const files = new Map();
  const progress_callback = p => {
    if (!p || !p.file) return;
    if (p.status === 'progress' && p.total) files.set(p.file, [p.loaded || 0, p.total]);
    if (p.status === 'done' && files.has(p.file)) { const [, t] = files.get(p.file); files.set(p.file, [t, t]); }
    let a = 0, b = 0; files.forEach(([l, t]) => { a += l; b += t; });
    if (b) onLoad(a / b);
  };
  // wasm + 8-bit models: works in every modern browser and keeps the download small
  const p = await T.pipeline(task, model, { device: 'wasm', dtype: 'q8', progress_callback });
  PIPES.set(key, p);
  return p;
}

/** The video's sound as 16 kHz mono samples. */
export async function audioOf(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('The video file did not load (' + r.status + ').');
  const buf = await r.arrayBuffer();
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx;
  try { ctx = new AC({ sampleRate: SR }); } catch { ctx = new AC(); }
  try {
    const a = await ctx.decodeAudioData(buf);
    let data = a.getChannelData(0);
    if (a.numberOfChannels > 1) { const b = a.getChannelData(1), m = new Float32Array(data.length); for (let i = 0; i < m.length; i++) m[i] = (data[i] + b[i]) / 2; data = m; }
    if (a.sampleRate !== SR) { // older browsers ignore the asked rate: resample
      const off = new OfflineAudioContext(1, Math.ceil(a.duration * SR), SR), src = off.createBufferSource();
      const mono = off.createBuffer(1, data.length, a.sampleRate); mono.copyToChannel(data, 0); src.buffer = mono; src.connect(off.destination); src.start();
      data = (await off.startRendering()).getChannelData(0);
    }
    return data;
  } catch { throw new Error('This video has no sound this browser can read.'); }
  finally { try { ctx.close(); } catch { /* closed */ } }
}

/** Listens to the video and writes timed lines in the spoken language.
    lang: 'ar' | 'en' | 'auto'; quality: 'quick' | 'better'. onStep({ stage:'load'|'listen', share }). signal.aborted stops between pieces. */
export async function transcribe(url, { lang = 'auto', quality = 'better', onStep = () => {}, signal = { aborted: false } } = {}) {
  onStep({ stage: 'sound', share: 0 });
  const samples = await audioOf(url);
  const model = (SUB_MODELS[quality] || SUB_MODELS.better).id;
  const asr = await pipe('automatic-speech-recognition', model, share => onStep({ stage: 'load', share }));
  const wins = splitWindows(samples, SR);
  let cues = [], spoken = lang === 'auto' ? '' : lang;
  for (let i = 0; i < wins.length; i++) {
    if (signal.aborted) break;
    onStep({ stage: 'listen', share: i / wins.length });
    const [a, b] = wins[i];
    const opts = { return_timestamps: true, task: 'transcribe' };
    if (spoken) opts.language = spoken === 'ar' ? 'arabic' : 'english';
    const out = await asr(samples.subarray(a, b), opts);
    const text = out && out.text ? out.text : '';
    if (!spoken && text) spoken = /[؀-ۿ]/.test(text) ? 'ar' : 'en';
    cues = joinCues(cues, cuesFromChunks(out && out.chunks, { lang: spoken || 'en', offset: a / SR, end: b / SR }));
  }
  onStep({ stage: 'listen', share: 1 });
  return { lang: spoken || 'en', cues, seconds: samples.length / SR, stopped: !!signal.aborted };
}

/** Fills the other language of each line with the free translation model. Only empty boxes are filled. */
export async function translateCues(cues, from, { onStep = () => {}, signal = { aborted: false } } = {}) {
  const to = from === 'ar' ? 'en' : 'ar', M = TRANSLATE_MODELS[from + '-' + to];
  const todo = cues.filter(c => c[from] && !c[to]);
  if (!todo.length) return 0;
  const tr = await pipe('translation', M.id, share => onStep({ stage: 'loadTr', share }));
  let n = 0;
  for (let i = 0; i < todo.length; i++) {
    if (signal.aborted) break;
    onStep({ stage: 'translate', share: i / todo.length });
    const out = await tr(M.prefix + todo[i][from], { max_new_tokens: 200 });
    const t = Array.isArray(out) && out[0] ? String(out[0].translation_text || '').trim() : '';
    if (t) { todo[i][to] = t; n++; }
  }
  onStep({ stage: 'translate', share: 1 });
  return n;
}
