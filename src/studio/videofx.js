/* ================= VIDEO EFFECTS: LOOKS, MIX THE EFFECTS, COUNTING NUMBERS =================
   Pure helpers for the Video maker and Video templates (no DOM, tested in tests/videofx.test.ts):
   - VIDEO_LOOKS: one-tap looks (Energetic, Elegant, Corporate, Playful, Calm) that set the scene change, the text
     effect, the picture motion, the pace and the logo opening together. applyLook puts one on a video.
   - surpriseMix: gives each slide its own scene change, text effect and picture motion that still fit together.
     The same seed always gives the same mix, so a video looks the same in the preview and in the file.
   - countText: the numbers in a title part way through counting up (for the "Count up" text effect).
   - aimOf: a slide's "zoom ends here" point. */

const isObj = v => v && typeof v==="object" && !Array.isArray(v);

/** [id, name, hint, settings, pools for Mix the effects]. Every key named here is one the Video maker already has. */
const VIDEO_LOOKS = [
  { id:"energetic", name:"Energetic", hint:"Fast cuts, whip pans and words that pop.",
    set:{ anim:"whip", motion:"kenburns", textAnim:"pop", perSlide:2.5, logoAnim:"drop" },
    pool:{ anim:["whip","glitch","zoomthrough","logowipe","slide"], textAnim:["pop","cascade","kinetic","count"], motion:["kenburns","pan","zoomout"] } },
  { id:"elegant", name:"Elegant", hint:"Soft light leaks, slow zooms and words rising gently.",
    set:{ anim:"leak", motion:"zoomout", textAnim:"mask", perSlide:4.5, logoAnim:"grow" },
    pool:{ anim:["leak","fade","blur","circle"], textAnim:["mask","fade","underline"], motion:["zoomout","kenburns","shine"] } },
  { id:"corporate", name:"Corporate", hint:"Clean diagonal wipes, steady pans and underlined titles.",
    set:{ anim:"diagonal", motion:"pan", textAnim:"underline", perSlide:3.5, logoAnim:"wipe" },
    pool:{ anim:["diagonal","wipe","blinds","doors"], textAnim:["underline","mask","fade","count"], motion:["pan","kenburns","still"] } },
  { id:"playful", name:"Playful", hint:"Circles, page turns, the CMYK logo wipe and falling letters.",
    set:{ anim:"circle", motion:"kenburns", textAnim:"cascade", perSlide:3, logoAnim:"drop" },
    pool:{ anim:["circle","page","logowipe","stripes"], textAnim:["cascade","pop","highlight"], motion:["kenburns","parallax","pan"] } },
  { id:"calm", name:"Calm", hint:"Slow fades, gentle movement and plenty of time on each slide.",
    set:{ anim:"fade", motion:"kenburns", textAnim:"fade", perSlide:5, logoAnim:"grow" },
    pool:{ anim:["fade","blur","leak","rise"], textAnim:["fade","mask","highlight"], motion:["kenburns","zoomout","still"] } }
];
const lookOf = id => VIDEO_LOOKS.find(l=>l.id===id)||null;

/** Puts a look on a video: its scene change, text effect, picture motion, pace (when the length comes from the slides)
    and logo opening. Each slide's own effects are cleared so the look shows everywhere; layouts, words and pictures stay. */
function applyLook(v,id){
  const L=lookOf(id); if (!L||!isObj(v)) return v;
  Object.entries(L.set).forEach(([k,x])=>{ if (k==="perSlide"&&v.auto===false) return; v[k]=x; });
  (Array.isArray(v.slides)?v.slides:[]).forEach(s=>{ if (!isObj(s)) return; s.anim=""; s.textAnim=""; if (s.motion!=="aim") s.motion=""; });
  v.look=L.id;
  return v;
}

/** A small seeded random number maker (mulberry32): the same seed, the same numbers. */
function rng(seed){
  let a=0; const s=String(seed||"dorma"); for (let i=0;i<s.length;i++) a=(Math.imul(a^s.charCodeAt(i),2654435761)+i)>>>0;
  return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
}
/** Mix the effects: each slide gets a scene change, text effect and picture motion from one look's choices (the video's own
    look, else one picked by the seed), never the same scene change twice in a row. Returns the look used.
    A slide aimed with "zoom ends here" keeps its aimed zoom. */
function surpriseMix(v,seed){
  if (!isObj(v)) return null;
  const r=rng(seed), L=lookOf(v.look)||VIDEO_LOOKS[Math.floor(r()*VIDEO_LOOKS.length)];
  const pick=(list,not)=>{ const l=list.filter(x=>x!==not); return (l.length?l:list)[Math.floor(r()*(l.length?l.length:list.length))]; };
  let last="";
  (Array.isArray(v.slides)?v.slides:[]).forEach(s=>{ if (!isObj(s)) return;
    s.anim=pick(L.pool.anim,last); last=s.anim;
    s.textAnim=pick(L.pool.textAnim);
    if (s.motion!=="aim") s.motion=pick(L.pool.motion); });
  return L.id;
}
/** The effect settings of every slide, to put back with restoreMix (Undo after Mix the effects or a look). */
function snapshotMix(v){
  return { look:v&&v.look||"", top:v?{ anim:v.anim, motion:v.motion, textAnim:v.textAnim, perSlide:v.perSlide, logoAnim:v.logoAnim }:{},
    slides:(v&&Array.isArray(v.slides)?v.slides:[]).map(s=>({ anim:s.anim||"", motion:s.motion||"", textAnim:s.textAnim||"" })) };
}
function restoreMix(v,snap){
  if (!isObj(v)||!isObj(snap)) return v;
  Object.assign(v,snap.top||{}); v.look=snap.look||"";
  (v.slides||[]).forEach((s,i)=>{ const o=(snap.slides||[])[i]; if (o) Object.assign(s,o); });
  return v;
}

/* ---------- counting numbers ---------- */
const AR_DIGITS="٠١٢٣٤٥٦٧٨٩", FA_DIGITS="۰۱۲۳۴۵۶۷۸۹";
const toLatin = s => s.replace(/[٠-٩]/g,d=>String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g,d=>String(FA_DIGITS.indexOf(d)));
/** Numbers in a text: Latin, Arabic-Indic or Persian digits, with thousands commas and one decimal point. */
const NUM_RE = /[0-9٠-٩۰-۹](?:[0-9٠-٩۰-۹]|[,٬](?=[0-9٠-٩۰-۹]{3}))*(?:[.٫][0-9٠-٩۰-۹]+)?/g;
/** Has the text a number that can count up? */
const hasNumber = s => { NUM_RE.lastIndex=0; return NUM_RE.test(String(s||"")); };
/** The text with every number part way up from zero: q 0→1 (eased by the caller). Keeps the digits' script, the thousands
    commas, the decimals and everything around the number (so "+25 years" or "٢٥ عاماً" count as they read).
    A number that looks like a year (1900 to 2100, no commas) counts from 100 years before instead of from zero. */
function countText(str,q){
  str=String(str||""); q=Math.max(0,Math.min(1,+q||0));
  return str.replace(NUM_RE,tok=>{
    const ar=/[٠-٩]/.test(tok), fa=/[۰-۹]/.test(tok), lat=toLatin(tok), comma=/[,٬]/.test(tok), sep=/٬/.test(tok)?"٬":",";
    const dot=/٫/.test(tok)?"٫":".", plain=lat.replace(/[,٬]/g,"").replace("٫","."), val=parseFloat(plain); if (!Number.isFinite(val)) return tok;
    const dec=(plain.split(".")[1]||"").length, year=!comma&&!dec&&val>=1900&&val<=2100, from=year?val-100:0;
    let out=(from+(val-from)*q).toFixed(dec);
    if (comma){ const [i,d]=out.split("."); out=i.replace(/\B(?=(\d{3})+(?!\d))/g,sep)+(d?"."+d:""); }
    if (dec) out=out.replace(".",dot);
    if (ar) out=out.replace(/[0-9]/g,d=>AR_DIGITS[+d]); else if (fa) out=out.replace(/[0-9]/g,d=>FA_DIGITS[+d]);
    return out; });
}

/** A slide's "zoom ends here" point {x,y} (0 to 1 across and down the picture), or null. */
function aimOf(s){
  const a=isObj(s)&&isObj(s.aim)?s.aim:null; if (!a) return null;
  const x=+a.x, y=+a.y; if (!Number.isFinite(x)||!Number.isFinite(y)) return null;
  return { x:Math.max(0,Math.min(1,Math.round(x*1000)/1000)), y:Math.max(0,Math.min(1,Math.round(y*1000)/1000)) };
}

export { VIDEO_LOOKS, lookOf, applyLook, rng, surpriseMix, snapshotMix, restoreMix, countText, hasNumber, aimOf };
