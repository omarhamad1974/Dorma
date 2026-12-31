/* ================= SOCIAL: CAPTIONS WRITTEN WITH AI =================
   Studio › Social: "Write with AI" for every platform at once. Each platform gets its own request to the ai-write
   edge function (Gemini, then the free fallbacks) in English and Arabic together, with the platform's own style from
   Social settings, the facts of the page or post, and the Writing help → Approved wording (the studio sends it with every request).
   The AI writes the words only. The call to action, the link and the approved hashtag sets are added here, the same way
   as the captions written from the site's text, so they stay under the editor's control. The AI may suggest a few extra
   hashtags on a last "TAGS:" line, which are added after the approved ones.
   No DOM code: tested on its own (tests/socialai.test.ts). */
import { inLang, stripMd, hashtagsFor, postLink, shorten, PLATFORM_NAME } from './social';

const isObj = v => v && typeof v==="object" && !Array.isArray(v);

/** How each platform's caption should read. Editable per platform in Social settings ("How the AI writes for …"). */
const PLATFORM_AI = {
  linkedin: "Professional and useful for business readers. Open with one clear line that states the point. Two or three short paragraphs. No emojis.",
  facebook: "Friendly and conversational. Open with a line that makes people stop. Short paragraphs. End with a simple question that invites comments. At most one emoji.",
  instagram: "Short and visual. The first line is under 125 characters and makes people stop scrolling. Short lines with line breaks between them. Up to three emojis."
};
/** Settings for AI captions (kept in the social plan, Social settings › Captions with AI). */
const AI_CAPTION_DEFAULTS = { tags:3, general:false, words:"" };

function normalizeAiCaptions(a){
  a=isObj(a)?a:{};
  const t=Math.round(+a.tags);
  return { tags:Number.isFinite(t)?Math.max(0,Math.min(10,t)):AI_CAPTION_DEFAULTS.tags, general:a.general===true, words:String(a.words||"").slice(0,400) };
}

/** Words and facts the AI may use: the source's own text on the site (and the post's body for blog and news posts). */
function captionFacts(cfg,src,{max=3500}={}){
  const out=[], add=(k,v)=>{ const s=String(v||"").trim(); if (s) out.push(k+": "+s); };
  ["en","ar"].forEach(l=>{
    const tag=l==="en"?"English":"Arabic";
    add(tag+" title",src.title&&src.title[l]);
    add(tag+" summary",src.summary&&src.summary[l]);
    const pts=(src.points||[]).map(p=>p&&p[l]).filter(Boolean); if (pts.length) add(tag+" points",pts.join(" | "));
    const sl=(src.slides||[]).map(s=>[s.title&&s.title[l],s.text&&s.text[l]].filter(Boolean).join(": ")).filter(Boolean); if (sl.length) add(tag+" steps or headings",sl.join(" | "));
  });
  if (src.page) add("On the page",src.page.en||src.page.ar);
  if (src.type==="post"){
    const id=src.key.slice(5), po=(cfg.posts||[]).find(p=>p&&(p.id||p.slug)===id);
    if (po){ ["en","ar"].forEach(l=>{ const body=stripMd(inLang(po.body,l)).replace(/\s+/g," ").trim(); if (body) add((l==="en"?"English":"Arabic")+" full text",body.slice(0,1500)); });
      if (po.date) add("Date",String(po.date).slice(0,10)); if (po.kind==="news") add("Kind","News"); }
  }
  const s=out.join("\n"); return s.length>max?s.slice(0,max):s;
}

/** How many characters the AI's words may take: the platform's most, minus room for the call to action, link and hashtags. */
function wordRoom(S,plat){
  const P=(S.platforms||{})[plat]||{}, max=+P.max||2200;
  const extra=(P.link?60:0)+40+((+P.tags||0)+(+((S.aiCaptions||{}).tags)||0))*18;
  return Math.max(120,Math.min(max-extra,plat==="linkedin"?1300:plat==="facebook"?700:900));
}

/** The brief for one platform. */
function captionBrief(S,plat,langs){
  const P=(S.platforms||{})[plat]||{}, A=normalizeAiCaptions(S.aiCaptions), name=PLATFORM_NAME[plat]||plat;
  const lines=[
    `Write a ${name} post about this page or post, using only the facts given.`,
    `How ${name} posts should read: ${String(P.ai||PLATFORM_AI[plat]||"").trim()}`,
    `Keep the words under ${wordRoom(S,plat)} characters${langs.length>1?" in each language":""}.`,
    "Do not add a link, a web address or a call to action line at the end: the studio adds the call to action, the link and the hashtags after your text."
  ];
  if (A.words) lines.push("Also: "+A.words);
  if (A.tags>0) lines.push(`After the post, on its own last line, write "TAGS:" and up to ${A.tags} relevant hashtags in the same language as that text (Arabic hashtags use _ between words). Only hashtags about the subject, no brand names you were not given.`);
  else lines.push("Do not write hashtags.");
  return lines.join("\n");
}

/** Style choices sent with the request: the platform's tone from Social settings. */
const TONE_TUNE = { professional:{ tone:"professional" }, friendly:{ tone:"friendly", formality:"conversational" }, short:{ length:"short", sentences:"short" } };
function captionTune(S,plat){ const P=(S.platforms||{})[plat]||{}; return { ...(TONE_TUNE[P.tone]||{}) }; }

/** Splits the AI's answer into the words and the hashtags it suggested (on a TAGS: line, or a last line of hashtags only). */
function splitTags(text){
  const lines=String(text||"").replace(/\r/g,"").split("\n"); const tags=[];
  while (lines.length){
    const last=lines[lines.length-1].trim();
    if (!last){ lines.pop(); continue; }
    const m=/^(?:tags|hashtags|الوسوم|وسوم|هاشتاقات|هاشتاج)\s*[:：]\s*(.*)$/i.exec(last);
    const onlyTags=/^(#[^\s#]+[\s,،]*)+$/.test(last);
    if (!m&&!onlyTags) break;
    tags.unshift(...(m?m[1]:last).split(/[\s,،]+/).map(t=>t.trim()).filter(Boolean));
    lines.pop();
  }
  const clean=tags.map(t=>t.replace(/^#*/,"#").replace(/[.!?؟،,;:]+$/,"")).filter(t=>t.length>1&&!/\s/.test(t));
  /* hashtags the AI put inside the last sentence are left in the words */
  return { body:lines.join("\n").replace(/\n{3,}/g,"\n\n").trim(), tags:[...new Set(clean)] };
}

/** One finished caption: the AI's words, then the call to action and link, then the approved hashtags and the AI's own. */
function finishCaption(cfg,S,src,plat,lang,aiText,{sets=null}={}){
  const P=(S.platforms||{})[plat]||{}, max=+P.max||2200, A=normalizeAiCaptions(S.aiCaptions);
  const { body, tags }=splitTags(aiText);
  const own=hashtagsFor(S,{ topic:src.topic, cats:src.cats||[], sets, lang, limit:+P.tags });
  const seen=new Set(own.map(t=>t.toLowerCase())), more=[];
  tags.forEach(t=>{ if (more.length<A.tags&&!seen.has(t.toLowerCase())&&!body.toLowerCase().includes(t.toLowerCase())){ seen.add(t.toLowerCase()); more.push(t); } });
  const bare=src.type==="greeting", cta=bare?"":inLang(P.cta,lang), link=P.link&&!bare?postLink(S,src.link,plat):"";   // an occasion has no link
  const tail=[[cta,link].filter(Boolean).join(plat==="facebook"?" ":"\n"),[...own,...more].join(" ")].filter(Boolean);
  const join=b=>[b,...tail].filter(Boolean).join("\n\n");
  let text=join(body);
  if (text.length>max){ const room=Math.max(0,body.length-(text.length-max)); text=join(shorten(body,room)); }
  if (text.length>max) text=shorten(text,max);
  return { text, length:text.length, max, over:text.length>max, aiTags:more };
}

export { PLATFORM_AI, AI_CAPTION_DEFAULTS, normalizeAiCaptions, captionFacts, wordRoom, captionBrief, captionTune, splitTags, finishCaption };
