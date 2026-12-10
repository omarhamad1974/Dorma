/* ================= SOCIAL › VIDEO TEMPLATES =================
   The simple way to make a video: pick a ready template, pick what it is about (all services, one service or a few),
   and the slides fill themselves: titles from the service names (Pages and content → Categories, English and Arabic) and
   pictures or video clips from each service's Library category, pictures not used on the site yet first.
   One "seconds per slide" for every slide (a slide can still have its own), the scene change as one switch, a start
   time for each video clip, and one button that makes the wide (16:9) and portrait (9:16) files.
   This has nothing to do with the site's carousels: each video is kept on its own in the social plan
   (maker.vt.projects), never published. The video itself is a normal Video maker video (maker.js), so it can also be
   opened there for stickers, music and ad words.
   No DOM code here, so it is tested on its own (tests/videotemplates.test.ts). */
import { normalizeVideo, VIDEO_DEFAULTS, LIMITS, VIDEO_SIZES } from './maker';
import { applyAdTemplate, addSampleTemplates } from './adtemplates';
import { makePicker } from './smartfill';
import { childCategories, catFamily, labelOf } from './libcats';
import { socialSources } from './social';

const isObj = v => v && typeof v==="object" && !Array.isArray(v);
const T = (en="",ar="") => ({en,ar});
const tx = v => isObj(v) ? { en:String(v.en??""), ar:String(v.ar??"") } : { en:typeof v==="string"?v:"", ar:"" };
const clamp = (v,lo,hi,d) => { const n=+v; return Number.isFinite(n)?Math.max(lo,Math.min(hi,n)):d; };
const QUOTE = T("Request a quote","اطلب عرض سعر");

/* ---------- the ready templates ----------
   Same shape as the ad templates (adtemplates.js), so applyAdTemplate puts them on a video: set = the look (layout,
   scene change, picture motion, words animation, colours, logo opening, seconds per slide, opening and closing),
   ad = ad words. pair: each slide shows two pictures of the service (before, then a line wipes to after).
   scope: what it suits best (only a hint). Sample words only: no client names, results or numbers. */
const VT_TEMPLATES = [
  { id:"showcase", name:"Services showcase", hint:"Each service fills the screen with its picture and name. Good for all your services.", scope:"general",
    set:{ layout:"full", anim:"zoom", motion:"kenburns", textAnim:"fade", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:3.5, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"closeup", name:"One service close-up", hint:"Several pictures of one service grow in a frame, its name below. Best for one service.", scope:"one",
    set:{ layout:"spotlight", anim:"slide", motion:"shine", textAnim:"pop", style:"blue", logoAnim:"grow", logoSpot:"tc", perSlide:3, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Ask us about it","اسألنا عنه"), line:QUOTE } }, ad:{ cta:QUOTE } },
  { id:"quick", name:"Quick tour", hint:"Fast slides with a colour band and the CMYK stripes. Short and lively.", scope:"general",
    set:{ layout:"band", anim:"stripes", motion:"auto", textAnim:"kinetic", style:"cmyk", logoAnim:"stripes", logoSpot:"tr", perSlide:2, showText:false,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3, title:T("All under one roof","كل ذلك تحت سقف واحد"), line:QUOTE } }, ad:{} },
  { id:"offer", name:"Offer", hint:"Counts down to the logo, then a badge, big title and a button on each slide. Add the end date in Video maker if you like.", scope:"several",
    set:{ layout:"offer", anim:"wipe", motion:"kenburns", textAnim:"kinetic", style:"yellow", logoAnim:"countdown", logoSpot:"tl", perSlide:4, showText:false,
      intro:{ on:true, seconds:4 }, outro:{ on:true, seconds:3.5, title:T("Don't miss it","لا تفوّت العرض"), line:T("Order now","اطلب الآن") } },
    ad:{ badge:T("Special offer","عرض خاص"), cta:T("Order now","اطلب الآن") } },
  { id:"beforeafter", name:"Before and after", hint:"Two pictures of each service: the first, then a line wipes across to the second.", scope:"several", pair:true,
    set:{ layout:"reveal", anim:"wipe", motion:"still", textAnim:"fade", style:"night", logoAnim:"wipe", logoSpot:"bc", perSlide:5, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Your project could be next","مشروعك قد يكون التالي"), line:QUOTE } },
    ad:{ before:T("Before","قبل"), after:T("After","بعد") } },
  { id:"list", name:"Services list", hint:"The logo opens, then your services in one list, each lighting up in turn over its picture.", scope:"general",
    set:{ layout:"steps", anim:"fade", motion:"kenburns", textAnim:"fade", style:"blue", logoAnim:"stripes", logoSpot:"br", perSlide:2.5, showText:false,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("All under one roof","كل ذلك تحت سقف واحد"), line:QUOTE } }, ad:{} },
  { id:"clean", name:"Clean and light", hint:"A framed picture on a light background, soft fades. Calm and simple.", scope:"general",
    set:{ layout:"frame", anim:"fade", motion:"zoomout", textAnim:"fade", style:"light", logoAnim:"wipe", logoSpot:"tl", perSlide:3.5, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"logoonly", name:"Logo only", hint:"Your pictures full screen with just your logo between them on your colour. No stripes.", scope:"general",
    set:{ layout:"full", anim:"logoonly", motion:"kenburns", textAnim:"mask", style:"site", logoAnim:"grow", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"cinematic", name:"Cinematic", hint:"Warm light leaks, slow zooms and words rising gently.", scope:"general",
    set:{ layout:"full", anim:"leak", motion:"zoomout", textAnim:"mask", style:"night", logoAnim:"grow", logoSpot:"tl", perSlide:4.5, showText:true,
      intro:{ on:true, seconds:2.5 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"duo", name:"Split screen", hint:"Two pictures of each service side by side, opening like doors.", scope:"several", pair:true,
    set:{ layout:"duo", anim:"doors", motion:"kenburns", textAnim:"underline", style:"night", logoAnim:"grow", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"pip", name:"Picture in picture", hint:"A big picture of each service with a second one framed in a corner.", scope:"one", pair:true,
    set:{ layout:"pip", anim:"circle", motion:"kenburns", textAnim:"cascade", style:"site", logoAnim:"drop", logoSpot:"tr", perSlide:4, showText:true,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3.5, title:T("Let's make it happen","لنصنعها معاً"), line:QUOTE } }, ad:{} },
  { id:"energetic", name:"Fast and bold", hint:"Whip pans, glitches and letters dropping in. Short and punchy.", scope:"general",
    set:{ layout:"full", anim:"whip", motion:"kenburns", textAnim:"cascade", style:"cmyk", logoAnim:"drop", logoSpot:"tr", perSlide:2.5, showText:false,
      intro:{ on:true, seconds:2 }, outro:{ on:true, seconds:3, title:T("All under one roof","كل ذلك تحت سقف واحد"), line:QUOTE } }, ad:{} }
];
addSampleTemplates(VT_TEMPLATES);
const templateOf = id => VT_TEMPLATES.find(t=>t.id===id)||VT_TEMPLATES[0];

/** What the video is about. */
const SCOPES = [["general","General: all services"],["one","One service"],["several","A few services"]];
/** The sizes the one button can make (wide and portrait are ticked at first). */
const VT_SIZES = [["landscape","Wide 16:9"],["vertical","Portrait 9:16"],["portrait","Feed 4:5"],["square","Square 1:1"]];
const KINDS = [["both","Pictures and video clips"],["image","Pictures only"],["video","Video clips only"]];

/* ---------- the services (the category list) ---------- */
const kindOk = (m,kinds) => kinds==="video"?m.kind==="video"&&!m.embed:kinds==="image"?m.kind==="image":(m.kind==="image"||(m.kind==="video"&&!m.embed));
/** Pictures (and clips) in a category and its sub-categories. */
function picCount(cfg,id,kinds="both"){ const fam=catFamily(cfg,id); return (cfg.media||[]).filter(m=>m&&!m.hidden&&fam.has(m.category)&&kindOk(m,kinds)).length; }
/** A category's name in both languages: its own label, else its service page's title for the missing language. */
function serviceTitle(cfg,c){
  const l=c&&c.label, own=isObj(l)?tx(l):T(typeof l==="string"?l:"",""), page=c&&c.page?(cfg.pages||[]).find(p=>p&&p.id===c.page):null, pt=page?tx(page.title):T();
  return { en:own.en||pt.en||own.ar, ar:own.ar||pt.ar||own.en };
}
/** Every category that can be a service in a video: shown ones, with how many pictures and clips each has. */
function vtServices(cfg,kinds="both"){
  const postCats=new Set((cfg.posts||[]).map(p=>p&&p.category).filter(Boolean));
  return (cfg.categories||[]).filter(c=>c&&c.id&&!c.hidden).map(c=>{
    const kids=childCategories(cfg,c.id).filter(k=>!k.hidden);
    return { id:c.id, title:serviceTitle(cfg,c), name:labelOf(c)||c.id, parent:c.parent&&(cfg.categories||[]).some(x=>x&&x.id===c.parent)?c.parent:"",
      kids:kids.map(k=>k.id), count:picCount(cfg,c.id,kinds), page:c.page||"", posts:postCats.has(c.id) };
  });
}
/** Which services "General" takes when the editor hasn't chosen: the services (no sub-categories of their own) that have
    pictures and aren't blog post categories. When some have a service page, only those (and the ones under them). */
function generalDefault(cfg,kinds="both"){
  const all=vtServices(cfg,kinds), byId=new Map(all.map(s=>[s.id,s]));
  const leaf=all.filter(s=>!s.kids.length&&s.count>0&&!s.posts);
  const withPage=leaf.filter(s=>s.page||(s.parent&&byId.get(s.parent)&&byId.get(s.parent).page));
  return (withPage.length?withPage:leaf).map(s=>s.id);
}
/** The services the video shows, in order. */
function scopeIds(cfg,p){
  const ok=new Set((cfg.categories||[]).filter(c=>c&&c.id).map(c=>c.id));
  if (p.scope==="one") return ok.has(p.one)?[p.one]:[];
  if (p.scope==="several") return p.several.filter(id=>ok.has(id));
  return (Array.isArray(p.general)?p.general:generalDefault(cfg,p.kinds)).filter(id=>ok.has(id));
}
/** The short line under a title: the service page's opening words. */
function serviceText(cfg,c){
  const byId=new Map((cfg.categories||[]).map(x=>[x&&x.id,x])), pg=c.page||(c.parent&&byId.get(c.parent)&&byId.get(c.parent).page)||"";
  if (!pg) return T(); const s=socialSources(cfg).find(x=>x.key==="page:"+pg); return s?tx(s.summary):T();
}

/* ---------- filling the slides ---------- */
/**
 * The slides for a video: one (or perService) per service, pictures from its Library category. One service with
 * sub-categories gets a slide per sub-category (round and round until oneCount), else oneCount pictures with its name.
 * Before and after takes two pictures per slide. A service without pictures still gets a slide (big words).
 * @param {any} cfg  @param {any} p a project (normalizeProject)  @param {{used?: Set<string>}} [o]
 */
function buildSlides(cfg,p,{ used }={}){
  const pick=makePicker(cfg,{ used }), t=templateOf(p.template), per=t.pair?2:1;
  const byId=new Map((cfg.categories||[]).map(c=>[c&&c.id,c]));
  const rule=id=>({ cats:[id], kinds:p.kinds==="both"?"both":p.kinds, order:p.seed?"shuffle":"newest", seed:p.seed, unusedFirst:p.unusedFirst });
  const take=(id,n)=>{ if (!picCount(cfg,id,p.kinds)) return []; const ids=pick.take(rule(id),n);
    return ids.filter(x=>{ const m=(cfg.media||[]).find(mm=>mm&&mm.id===x); return m&&kindOk(m,p.kinds); }); };
  const slide=(c,key,imgs)=>({ key, title:serviceTitle(cfg,c), text:p.showText?serviceText(cfg,c):T(), showText:p.showText,
    image:imgs[0]||"", after:t.pair?imgs[1]||"":"", seconds:"", clipStart:0 });
  const out=[];
  scopeIds(cfg,p).forEach(id=>{
    const c=byId.get(id); if (!c) return;
    if (p.scope==="one"){
      const kids=childCategories(cfg,id).filter(k=>!k.hidden&&picCount(cfg,k.id,p.kinds)>0);
      for (let i=0;i<p.oneCount;i++){
        const k=kids.length?kids[i%kids.length]:c;
        out.push(slide(k,"vt:"+k.id+":"+i,take(k.id,per)));
      }
      return;
    }
    for (let i=0;i<p.perService;i++) out.push(slide(c,"vt:"+id+":"+i,take(id,per)));
  });
  /* the same picture twice in a row reads as a mistake: when a category ran out, leave the repeat empty (big words) */
  out.forEach((s,i)=>{ if (i&&s.image&&s.image===out[i-1].image&&p.scope!=="one") s.image=""; });
  return out;
}

/* ---------- a project: one video made from a template ---------- */
const PROJECT_DEFAULTS = { id:"", name:"", created:"", template:"showcase", scope:"general", one:"", several:[], general:null,
  perService:1, oneCount:4, kinds:"both", unusedFirst:true, showText:false, seed:"", sizes:["landscape","vertical"], made:[], video:null };
let seq=0;
const newId = () => "vt-"+Date.now().toString(36)+(seq++).toString(36);
function normalizeProject(p){
  p=isObj(p)?p:{}; const D=PROJECT_DEFAULTS, strs=a=>(Array.isArray(a)?a:[]).filter(x=>typeof x==="string"&&x);
  const sizes=strs(p.sizes).filter(s=>VT_SIZES.some(z=>z[0]===s));
  return { id:typeof p.id==="string"&&p.id?p.id:newId(), name:String(p.name||"").slice(0,80), created:typeof p.created==="string"?p.created:"",
    template:VT_TEMPLATES.some(t=>t.id===p.template)?p.template:D.template, scope:SCOPES.some(s=>s[0]===p.scope)?p.scope:D.scope,
    one:typeof p.one==="string"?p.one:"", several:strs(p.several), general:Array.isArray(p.general)?strs(p.general):null,
    perService:Math.round(clamp(p.perService,1,4,1)), oneCount:Math.round(clamp(p.oneCount,1,12,4)), kinds:KINDS.some(k=>k[0]===p.kinds)?p.kinds:"both",
    unusedFirst:p.unusedFirst!==false, showText:p.showText===true, seed:typeof p.seed==="string"?p.seed:"",
    sizes:sizes.length||Array.isArray(p.sizes)?sizes:[...D.sizes], made:strs(p.made).slice(0,12),
    video:normalizeVideo(isObj(p.video)?p.video:{}) };
}
/** Puts a template's look on the project's video. Sample words switch with the template; the editor's own stay. */
function applyVtTemplate(p,id,{ replaceWords=false }={}){
  const t=templateOf(id); p.template=t.id;
  const v=p.video; applyAdTemplate(v,t,{ replaceWords }); v.ad.template="vt:"+t.id;
  v.slides.forEach(s=>{ s.showText=p.showText; });
  return p;
}
/** Fills (or fills again) the slides from the template and what the video is about. Seconds per slide stay. */
function fillSlides(cfg,p,o){ p.video.slides=normalizeVideo({ slides:buildSlides(cfg,p,o) }).slides; return p; }
/** A new project: the template's look, the slides filled. */
function newProject(cfg,{ template="showcase", lang="en", name="" }={}){
  const p=normalizeProject({ template, name, created:new Date().toISOString() });
  p.video=normalizeVideo({ ...JSON.parse(JSON.stringify(VIDEO_DEFAULTS)), lang });
  applyVtTemplate(p,template,{ replaceWords:true });
  return fillSlides(cfg,p);
}
/** Sets every slide to the same seconds (and clears their own). */
function setAllSeconds(p,sec){ p.video.perSlide=clamp(sec,LIMITS.slideMin,LIMITS.slideMax,p.video.perSlide); p.video.auto=true; p.video.slides.forEach(s=>{ s.seconds=""; }); return p; }
/** Changes the scene change for the whole video (and clears slides' own). */
function setTransition(p,anim){ p.video.anim=anim; p.video.slides.forEach(s=>{ s.anim=""; }); return p; }
/** The video settings for one size. */
function videoForSize(p,size){ const v=normalizeVideo(p.video); v.size=VIDEO_SIZES.some(s=>s[0]===size)?size:v.size; v.name=p.name; return v; }
/** A name that reads well: "Services showcase · Printing" */
function projectName(cfg,p){
  if (p.name) return p.name;
  const t=templateOf(p.template), ids=scopeIds(cfg,p), byId=new Map((cfg.categories||[]).map(c=>[c&&c.id,c]));
  const first=ids[0]&&byId.get(ids[0]), lang=p.video&&p.video.lang||"en", nm=first?serviceTitle(cfg,first)[lang]||serviceTitle(cfg,first).en:"";
  return t.name+(p.scope==="general"?" · All services":nm?" · "+nm+(ids.length>1?" +"+(ids.length-1):""):"");
}

/** The saved videos (social plan maker.vt): { cur, projects[] }, newest first. */
function normalizeVt(x){
  x=isObj(x)?x:{}; const projects=(Array.isArray(x.projects)?x.projects:[]).filter(isObj).map(normalizeProject).slice(0,60);
  return { cur:typeof x.cur==="string"&&projects.some(p=>p.id===x.cur)?x.cur:(projects[0]?projects[0].id:""), projects };
}

export { VT_TEMPLATES, SCOPES, VT_SIZES, KINDS, templateOf, vtServices, generalDefault, scopeIds, serviceTitle, serviceText, picCount, buildSlides,
  PROJECT_DEFAULTS, normalizeProject, applyVtTemplate, fillSlides, newProject, setAllSeconds, setTransition, videoForSize, projectName, normalizeVt };
