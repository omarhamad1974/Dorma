/* ================= SOCIAL › VIDEO MAKER: AD VIDEO TEMPLATES =================
   Ready ad layouts for the Video maker: pick a template, then the carousel (or one of your carousels, flow, news slider or
   Testimonials section) it shows, and the video is built by the Video maker as usual. A template sets the look only:
   the slide layout, how slides arrive, colours, size, the logo opening, timing, the closing words and the ad words
   (button, offer badge and end date, before/after labels). The slides' words and pictures come from the site.
   Built-in templates hold no client names, results or figures: the Client quote template only uses the Testimonials
   already on the site. The editor can save their own mix as a template (kept in the social plan, never published).
   No DOM code here, so it is tested on its own (tests/adtemplates.test.ts). */

const isObj = v => v && typeof v==="object" && !Array.isArray(v);
const T = (en="",ar="") => ({en,ar});
const tx = v => isObj(v) ? { en:String(v.en??""), ar:String(v.ar??"") } : { en:typeof v==="string"?v:"", ar:"" };
const clamp = (v,lo,hi,d) => { const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d; };

/** The ad words a video can carry (Video maker › Ad words). */
const AD_DEFAULTS = {
  template:"",                 // the ad template it was made with (built-in id or own "at-…")
  cta:T("",""),                // the button on each slide (empty: none)
  badge:T("",""),              // Offer layout: the small badge over the title
  ends:"",                     // Offer layout: the date the offer ends (YYYY-MM-DD), shown in a round stamp
  endsLabel:T("Ends","ينتهي"), // the word over that date
  before:T("Before","قبل"),    // Before/after reveal: the two labels
  after:T("After","بعد"),
  count:3                      // Count down opening: counts from this number to 1, then the logo
};
const dateOk = v => typeof v==="string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
function normalizeAd(a){
  a=isObj(a)?a:{};
  return { template:typeof a.template==="string"?a.template:"", cta:tx(a.cta), badge:tx(a.badge), ends:dateOk(a.ends)?a.ends:"",
    endsLabel:a.endsLabel==null?{...AD_DEFAULTS.endsLabel}:tx(a.endsLabel), before:a.before==null?{...AD_DEFAULTS.before}:tx(a.before),
    after:a.after==null?{...AD_DEFAULTS.after}:tx(a.after), count:Math.round(clamp(a.count,1,9,3)) };
}
/** The end date as people read it: "31 Dec" or "31 ديسمبر" (Western digits, like the rest of the site). */
function fmtEnds(iso,lang="en"){
  if (!dateOk(iso)) return "";
  const [y,m,d]=iso.split("-").map(Number), dt=new Date(Date.UTC(y,m-1,d));
  try { return dt.toLocaleDateString(lang==="ar"?"ar-u-nu-latn":"en-GB",{ day:"numeric", month:"short", timeZone:"UTC" }); }
  catch { return iso; }
}

/** What a template shows, offered first in the picker: carousel (incl. Ads only), quotes (Testimonials) or any. */
const SHOWS = [["carousel","A carousel"],["quotes","A Testimonials section"],["any","Any slider or flow"]];

/* ---------- the built-in templates ----------
   set: Video maker settings it changes. ad: its ad words (only filled into empty boxes). text: what goes under each
   slide's title when it is made from a slider (lede | flow | none). pair: each two slides become one before/after. */
const AD_TEMPLATES = [
  { id:"spotlight", name:"Product spotlight", hint:"One product or service per slide: its picture grows in a frame, the title and a button below.", shows:"carousel", text:"lede",
    set:{ layout:"spotlight", anim:"zoom", motion:"shine", textAnim:"pop", style:"blue", size:"vertical", logoAnim:"grow", logoSpot:"tc", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Ask us about it","اسألنا عنه"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{ cta:T("Request a quote","اطلب عرض سعر") } },
  { id:"reveal", name:"Before/after reveal", hint:"Each two slides become one: the first picture, then a line wipes across to show the second.", shows:"carousel", text:"none", pair:true,
    set:{ layout:"reveal", anim:"wipe", motion:"still", textAnim:"fade", style:"night", size:"portrait", logoAnim:"wipe", logoSpot:"bc", perSlide:5, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Your project could be next","مشروعك قد يكون التالي"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{ before:T("Before","قبل"), after:T("After","بعد") } },
  { id:"countdown", name:"Offer countdown", hint:"Counts down 3, 2, 1 to the logo, then the offer: a badge, big title, its end date in a stamp and a button.", shows:"carousel", text:"lede",
    set:{ layout:"offer", anim:"stripes", motion:"kenburns", textAnim:"kinetic", style:"cmyk", size:"vertical", logoAnim:"countdown", logoSpot:"tl", perSlide:4, showText:true,
      intro:{ on:true, seconds:4 }, outro:{ on:true, seconds:3.5, title:T("Don't miss it","لا تفوّت العرض"), line:T("Order now","اطلب الآن") } },
    ad:{ badge:T("Limited offer","عرض لفترة محدودة"), cta:T("Order now","اطلب الآن"), endsLabel:T("Ends","ينتهي") } },
  { id:"list", name:"Service list", hint:"Every slide's title in one list, each lighting up in turn over its picture.", shows:"any", text:"none",
    set:{ layout:"steps", anim:"fade", motion:"kenburns", textAnim:"fade", style:"blue", size:"vertical", logoAnim:"stripes", logoSpot:"br", perSlide:2.5, showText:false,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("All under one roof","كل ذلك تحت سقف واحد"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{} },
  { id:"quote", name:"Client quote", hint:"Real words from a Testimonials section on your site: the quote big, the name below. Nothing is made up.", shows:"quotes", text:"lede",
    set:{ layout:"quote", anim:"blur", motion:"still", textAnim:"type", style:"night", size:"square", logoAnim:"grow", logoSpot:"br", perSlide:6, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{} },
  { id:"logoonly", name:"Logo only", hint:"Your carousel as it is, with just your logo between the slides on your colour. No stripes.", shows:"carousel", text:"lede",
    set:{ layout:"full", anim:"logoonly", motion:"kenburns", textAnim:"mask", style:"site", size:"vertical", logoAnim:"grow", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{} },
  { id:"cinematic", name:"Cinematic", hint:"Warm light leaks, slow zooms and words rising gently. Good for big project pictures.", shows:"carousel", text:"lede",
    set:{ layout:"full", anim:"leak", motion:"zoomout", textAnim:"mask", style:"night", size:"landscape", logoAnim:"grow", logoSpot:"tl", perSlide:4.5, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{} },
  { id:"highlight", name:"Highlighted titles", hint:"A colour band under each picture and a marker sweeping behind each title.", shows:"any", text:"lede",
    set:{ layout:"band", anim:"diagonal", motion:"pan", textAnim:"highlight", style:"blue", size:"portrait", logoAnim:"wipe", logoSpot:"tr", perSlide:3.5, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{} },
  { id:"duo", name:"Split screen", hint:"Each two slides become one: two pictures side by side, opening like doors.", shows:"carousel", text:"none", pair:true,
    set:{ layout:"duo", anim:"doors", motion:"kenburns", textAnim:"underline", style:"night", size:"landscape", logoAnim:"grow", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{} },
  { id:"pip", name:"Picture in picture", hint:"Each two slides become one: the big picture, with the second one framed in a corner.", shows:"carousel", text:"lede", pair:true,
    set:{ layout:"pip", anim:"circle", motion:"kenburns", textAnim:"cascade", style:"site", size:"vertical", logoAnim:"drop", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:T("Request a quote","اطلب عرض سعر") } },
    ad:{} }
];

/** Every sample word the built-in templates write (so switching templates swaps them, but never the editor's own). */
let SAMPLE=null; const MORE=[];
/** Other ready templates of the same shape (Social › Video templates) whose sample words may also be swapped. */
function addSampleTemplates(list){ MORE.push(...(list||[])); SAMPLE=null; }
function sampleWords(){
  if (SAMPLE) return SAMPLE; SAMPLE=new Set(["Let's make it happen","لنصنعها معاً"]);
  const add=w=>{ if (isObj(w)) ["en","ar"].forEach(l=>{ if (w[l]) SAMPLE.add(w[l]); }); };
  [...AD_TEMPLATES,...MORE].forEach(t=>{ ["intro","outro"].forEach(p=>{ const x=t.set[p]; if (x){ add(x.title); add(x.line); } }); Object.values(t.ad||{}).forEach(add); });
  return SAMPLE;
}
/* the settings an own template keeps */
const LOOK_KEYS = ["layout","anim","motion","textAnim","style","custom","size","logo","logoAnim","logoSpot","logoSize","edgeSpace","overlays","perSlide","showText"];
let seq=0;
/** Saves the video's look and ad words as an own template. */
function adTemplateFrom(v,name){
  const set={}; LOOK_KEYS.forEach(k=>{ if (v[k]!==undefined) set[k]=JSON.parse(JSON.stringify(v[k])); });
  set.intro={ on:v.intro.on, seconds:v.intro.seconds, line:tx(v.intro.line) };
  set.outro={ on:v.outro.on, seconds:v.outro.seconds, title:tx(v.outro.title), line:tx(v.outro.line), showLogo:v.outro.showLogo };
  const ad=normalizeAd(v.ad); delete ad.template; delete ad.ends;          // the end date belongs to one offer
  return { id:"at-"+Date.now().toString(36)+(seq++).toString(36), name:String(name||"My ad").slice(0,60), own:true, hint:"",
    shows:v.from&&v.from.kind==="quotes"?"quotes":"any", text:v.from&&v.from.text||"lede", pair:["reveal","duo","pip"].includes(v.layout), set, ad };
}
function normalizeAdTemplate(t){
  if (!isObj(t)||typeof t.id!=="string") return null;
  return { id:t.id, name:String(t.name||"My ad"), own:true, hint:String(t.hint||""), shows:SHOWS.some(s=>s[0]===t.shows)?t.shows:"any",
    text:["lede","flow","none"].includes(t.text)?t.text:"lede", pair:!!t.pair, set:isObj(t.set)?t.set:{}, ad:isObj(t.ad)?t.ad:{} };
}

/** Puts a template on the video settings (in place). The words in the closing and the ad words are only filled where
    they are empty, unless replaceWords is on (a fresh video). The slides are not touched here. */
function applyAdTemplate(v,t,{replaceWords=false}={}){
  if (!t) return v;
  const S=t.set||{};
  LOOK_KEYS.forEach(k=>{ if (S[k]!==undefined) v[k]=isObj(S[k])?{...(v[k]||{}),...S[k]}:S[k]; });
  /* a box may be replaced when it's empty or still holds a template's own sample word (switching templates) */
  const free=v0=>{ const x=String(v0||"").trim(); return replaceWords||!x||sampleWords().has(x); };
  const fill=(obj,key,val)=>{ const cur=tx(obj[key]); ["en","ar"].forEach(l=>{ if (free(cur[l])) cur[l]=val?(val[l]||""):""; }); obj[key]=cur; };
  ["intro","outro"].forEach(part=>{ const s=S[part]; if (!isObj(s)) return; v[part]=isObj(v[part])?v[part]:{};
    ["on","seconds","showLogo"].forEach(k=>{ if (s[k]!==undefined) v[part][k]=s[k]; });
    ["title","line"].forEach(k=>{ if (s[k]) fill(v[part],k,tx(s[k])); }); });
  v.ad=normalizeAd(v.ad);
  const A=t.ad||{};
  ["cta","badge"].forEach(k=>fill(v.ad,k,A[k]?tx(A[k]):null));                    // a template without a button clears a sample one
  ["endsLabel","before","after"].forEach(k=>{ if (A[k]) fill(v.ad,k,tx(A[k])); });
  if (A.count) v.ad.count=Math.round(clamp(A.count,1,9,3));
  v.ad.template=t.id;
  return v;
}
/** Before/after: each two slides become one slide, the first picture before and the second after. The title is the
    first one's (or the second's when the first has none). An odd last slide stays on its own (no wipe). */
function pairSlides(slides){
  const out=[];
  for (let i=0;i<slides.length;i+=2){
    const a=slides[i], b=slides[i+1];
    if (!b){ out.push({...a, after:""}); break; }
    const has=x=>x&&(x.en||x.ar);
    out.push({ ...a, title:has(a.title)?{...a.title}:{...b.title}, text:has(a.text)?{...a.text}:{...(b.text||T())}, after:b.image||"" });
  }
  return out;
}
/** Stories (from maker.storySources) in the order a template wants them: the kind it shows first. */
function storiesFor(t,stories){
  const want=t&&t.shows||"any", score=st=>want==="quotes"?(st.kind==="quotes"?0:1):want==="carousel"?(st.ad?0:st.kind==="carousel"?1:2):0;
  return stories.map((st,i)=>({st,i})).sort((a,b)=>score(a.st)-score(b.st)||a.i-b.i).map(x=>x.st);
}

export { addSampleTemplates, AD_DEFAULTS, AD_TEMPLATES, SHOWS, normalizeAd, fmtEnds, adTemplateFrom, normalizeAdTemplate, applyAdTemplate, pairSlides, storiesFor, LOOK_KEYS };
