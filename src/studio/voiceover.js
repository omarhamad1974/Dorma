/* ================= VOICEOVER IN VIDEOS: plain rules =================
   Social › Video maker and Video templates: one short sentence and one voice file for each scene (the opening, each slide
   and the closing), kept apart for English and Arabic. The editor makes the files outside the studio (for example in
   ElevenLabs) and uploads them. A scene lasts as long as its voice and its pauses, never less, and the music drops while
   someone speaks.
   v.voice          the settings for the whole video (VOICE_DEFAULTS)
   scene.vo         one scene's { line{en,ar}, file{en,ar}, secs{en,ar}, and its own timing, empty = the video's }
   No page or browser code here and no import from maker.js (it imports this), so tests/voiceover.test.ts can check it.
   The card is in voicepanel.js, the sound in voicesound.js, and the sentence on screen is drawn in makerart.js. */
const isObj = v => v && typeof v==="object" && !Array.isArray(v);
const clamp = (v,lo,hi,d) => { const n=+v; return v!==""&&v!=null&&Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d; };
const tx = v => isObj(v) ? { en:String(v.en??""), ar:String(v.ar??"") } : { en:"", ar:"" };
const r2 = x => Math.round(x*100)/100;

export const VOICE_CAT = "voiceover";   // the Library category voice files are kept in, apart from Music
/** The timing the editor can set, for the whole video and for one scene: [key, label, min, max, step, unit, hint]. */
export const VO_TIMING = [
  ["delay","Pause before the voice",0,5,.1," s","After the scene starts."],
  ["after","Pause after the voice",0,5,.1," s","Before the next scene."],
  ["show","Sentence appears",-2,3,.1," s","0 = together with the voice. Below 0 = before it, above 0 = after it."],
  ["words","Speed of the words",.5,3,.1,"×","1 = in step with the voice. Higher = the words finish sooner."],
  ["rate","Speed of the voice",.8,1.25,.05,"×","1 = as recorded. The tone of the voice stays the same."]
];
export const VO_REVEAL = [["word","Word by word"],["all","All at once"]];
export const VO_PLACES = [["bottom","Lower part"],["middle","Middle"],["top","Top"]];
export const VO_LOOKS = [["box","White on a dark box"],["accent","On your accent colour"],["shadow","White with a shadow"]];
export const VO_SIZES = [["s","Small"],["m","Medium"],["l","Large"]];
export const VOICE_DEFAULTS = { on:false, volume:1, duck:.25, caption:true, reveal:"word", at:"bottom", look:"box", size:"m", delay:.5, after:.5, show:0, words:1, rate:1 };
const T0 = Object.fromEntries(VO_TIMING.map(([k])=>[k,VOICE_DEFAULTS[k]]));
const one = (v,list,d) => list.some(x=>x[0]===v)?v:d;

export function normalizeVoice(v){
  const D=VOICE_DEFAULTS; v=isObj(v)?v:{};
  const o={ on:v.on===true, volume:clamp(v.volume,0,1.5,D.volume), duck:clamp(v.duck,0,1,D.duck), caption:v.caption!==false,
    reveal:one(v.reveal,VO_REVEAL,D.reveal), at:one(v.at,VO_PLACES,D.at), look:one(v.look,VO_LOOKS,D.look), size:one(v.size,VO_SIZES,D.size) };
  VO_TIMING.forEach(([k,,lo,hi])=>{ o[k]=clamp(v[k],lo,hi,D[k]); });
  return o;
}
export function normalizeVo(s){
  s=isObj(s)?s:{}; const secs=isObj(s.secs)?s.secs:{};
  const o={ line:tx(s.line), file:tx(s.file), secs:{ en:clamp(secs.en,0,600,0), ar:clamp(secs.ar,0,600,0) } };
  VO_TIMING.forEach(([k,,lo,hi])=>{ o[k]=clamp(s[k],lo,hi,""); });
  return o;
}
/** True when this scene has its own timing. */
export const hasOwnTiming = vo => !!vo && VO_TIMING.some(([k])=>vo[k]!==""&&vo[k]!=null);
/** Takes one scene's own timing away, or puts the whole video's timing back to the usual. */
export function autoTiming(o,whole=false){ VO_TIMING.forEach(([k])=>{ o[k]=whole?T0[k]:""; }); return o; }

/** The sentence without the marks for the voice tool, such as [excited] or <break time="1s"/>. */
export const spokenText = s => String(s||"").replace(/<[^<>]*>|\[[^\][]*\]/g," ").replace(/\s+/g," ").trim();
/** How long a sentence takes to say, about, until its voice file is there. */
export const readingTime = s => { const n=spokenText(s).split(/\s+/).filter(Boolean).length; return n?r2(Math.max(1.2,n/2.4)):0; };

/** The scenes that can have a voice, in order: { key:"intro"|0…|"outro", n (the number its file starts with), obj }.
    The opening is 0, the slides are 1, 2, 3…, the closing comes after the last slide. */
export function voScenes(v){
  const out=[]; if (!v) return out;
  if (v.intro&&v.intro.on) out.push({ key:"intro", n:0, obj:v.intro });
  (v.slides||[]).forEach((s,i)=>out.push({ key:i, n:i+1, obj:s }));
  if (v.outro&&v.outro.on) out.push({ key:"outro", n:(v.slides||[]).length+1, obj:v.outro });
  return out;
}
/** Everything about one scene's voice in the video's language, or null when it has none (or the voiceover is off).
    secs: how long it speaks at the chosen speed; need: the shortest this scene can be. */
export function voOf(v,obj){
  if (!v||!v.voice||!v.voice.on||!obj||!obj.vo) return null;
  const lang=v.lang==="ar"?"ar":"en", G=v.voice, o=obj.vo, own=k=>o[k]!==""&&o[k]!=null?+o[k]:+G[k];
  const line=spokenText(o.line&&o.line[lang]), file=(o.file&&o.file[lang])||"";
  if (!line&&!file) return null;
  const rate=own("rate")||1, raw=file&&o.secs&&+o.secs[lang]>0?+o.secs[lang]:readingTime(line), secs=raw/rate, delay=own("delay"), after=own("after");
  return { line, file, rate, delay, after, show:own("show"), words:own("words")||1, secs:r2(secs), need:r2(delay+secs+after) };
}
/** The shortest a scene can be without cutting its voice off (0 = no voice). */
export const voNeed = (v,obj) => { const x=voOf(v,obj); return x?x.need:0; };

/* ---------- the sentence on screen ---------- */
/** How many letters of the sentence show at `local` seconds into the scene (0 = nothing yet). Whole words only. */
export function shownLetters(x,local,reveal="word"){
  if (!x||!x.line) return 0;
  const t=local-Math.max(0,x.delay+x.show); if (t<0) return 0;
  if (reveal==="all") return x.line.length;
  const span=Math.max(.2,x.secs/x.words*.92), upto=x.line.length*Math.min(1,t/span);
  let n=0; for (const w of x.line.matchAll(/\S+/g)){ if (n&&w.index>upto) break; n=w.index+w[0].length; }
  return n;
}

/* ---------- the music under the voice ---------- */
/** When someone speaks, from the video's timeline: [{ start, end }]. Pauses shorter than 1.6 s count as speaking, so the music doesn't pump. */
export function speaking(voices,gap=1.6){
  const out=[];
  [...voices].sort((a,b)=>a.at-b.at).forEach(x=>{ const l=out[out.length-1], end=x.at+x.secs; if (l&&x.at-l.end<gap) l.end=Math.max(l.end,end); else out.push({ start:x.at, end }); });
  return out;
}
/** How much of the music's volume is left at time t (1 = all of it): it goes down just before the voice and comes back after it. */
export function duckAt(t,talk,duck=.25){
  let k=0; talk.forEach(x=>{ const down=(t-(x.start-.35))/.35, up=(x.end+.7-t)/.7; k=Math.max(k,Math.min(1,down,up)); });
  return Math.round((1-Math.max(0,k)*(1-duck))*1000)/1000;
}

/* ---------- several files at once ---------- */
/**
 * Which file belongs to which scene. A file whose name starts with a number goes to the scene with that number
 * ("01 welcome.mp3"). When no name starts with one, the files go in order of name to the scenes that have a sentence
 * and no voice yet. Returns { pairs:[{ file, key }], left:[files without a scene], by:"number"|"order" }.
 */
export function matchFiles(files,scenes,lang="en"){
  const list=[...files], num=f=>{ const m=/^\D{0,2}?(\d{1,3})(?!\d)/.exec(String(f.name||"").trim()); return m?+m[1]:null; };
  const pairs=[], left=[], taken=new Set();
  if (list.some(f=>num(f)!=null)){
    list.forEach(f=>{ const n=num(f), sc=n==null?null:scenes.find(s=>s.n===n&&!taken.has(s.key)); if (sc){ taken.add(sc.key); pairs.push({ file:f, key:sc.key }); } else left.push(f); });
    return { pairs, left, by:"number" };
  }
  const free=scenes.filter(s=>{ const vo=s.obj.vo; return vo&&spokenText(vo.line[lang])&&!vo.file[lang]; });
  list.sort((a,b)=>String(a.name).localeCompare(String(b.name),"en",{numeric:true})).forEach((f,i)=>{ if (free[i]) pairs.push({ file:f, key:free[i].key }); else left.push(f); });
  return { pairs, left, by:"order" };
}
/** Every sentence of a language, one paragraph each, ready to paste into the voice tool. */
export const allLines = (v,lang) => voScenes(v).map(s=>((s.obj.vo&&s.obj.vo.line[lang])||"").trim()).filter(Boolean).join("\n\n");

/* ---------- faster or slower without changing the tone ---------- */
/**
 * Changes the speed of a voice and keeps its tone (WSOLA: short overlapping pieces, each moved to where it joins best).
 * @param {Float32Array[]} channels @param {number} rate 1.1 = 10% faster @param {number} sampleRate
 */
export function stretch(channels,rate,sampleRate){
  const src=channels[0], n=src?src.length:0;
  if (!n||Math.abs(rate-1)<.005) return channels.map(c=>c.slice());
  const H=Math.round(sampleRate*.024), W=H*2, seek=Math.round(sampleRate*.012), len=Math.round(n/rate);
  const win=new Float32Array(W); for (let i=0;i<W;i++) win[i]=.5-.5*Math.cos(2*Math.PI*i/W);
  const out=channels.map(()=>new Float32Array(len+W)), sum=new Float32Array(len+W);
  let prev=0;
  for (let k=0;k*H<len;k++){
    let at=Math.min(Math.round(k*H*rate),Math.max(0,n-W));
    if (k){
      const want=prev+H; let best=-Infinity, pick=at;                     // the piece that carries on best from the last one
      for (let d=-seek;d<=seek;d+=3){ const p=at+d; if (p<0||p+W>n) continue; let c=0, e=1e-9;
        for (let i=0;i<H;i+=6){ const b=src[p+i]; c+=(src[want+i]||0)*b; e+=b*b; }
        const s=c/Math.sqrt(e); if (s>best){ best=s; pick=p; } }
      at=pick;
    }
    channels.forEach((c,j)=>{ const o=out[j]; for (let i=0;i<W;i++) o[k*H+i]+=(c[at+i]||0)*win[i]; });
    for (let i=0;i<W;i++) sum[k*H+i]+=win[i];
    prev=at;
  }
  return out.map(o=>{ const r=new Float32Array(len); for (let i=0;i<len;i++) r[i]=sum[i]>.05?o[i]/sum[i]:o[i]; return r; });
}
