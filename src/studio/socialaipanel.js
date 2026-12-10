/* ================= STUDIO › SOCIAL: WRITE THE CAPTIONS WITH AI =================
   Runs the AI captions of socialai.js: one ai-write request per platform (English and Arabic together), checked
   against the Writing help → Approved wording, then finished with the call to action, link and hashtags. Used by Create posts,
   Post pictures and One click. Nothing is posted: the captions land in the boxes for the editor to read and change. */
import { Store, callFunction } from './store';
import { aiEnabled, checkAi } from './ai';
import { requestBody, viaNote } from './aitext';
import { checkGlossary } from '../../supabase/functions/ai-write/glossary';
import { PLATFORM_NAME } from './social';
import { captionBrief, captionFacts, captionTune, finishCaption, normalizeAiCaptions } from './socialai';

const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';

/** Is AI writing switched on and connected? Returns "" when ready, else a sentence for the editor. */
async function aiCaptionsReady(){
  if (!aiEnabled()) return "AI writing is switched off (Writing help › AI writer).";
  const st=await checkAi();
  if (st.state==="ready") return "";
  return st.state==="no_key"?"AI writing has no key yet (Writing help › AI writer).":st.state==="offline"?"AI writing needs the online studio.":st.state==="signed_out"?"Sign in to use AI writing.":"AI writing isn't available right now.";
}

/**
 * Writes captions with AI for these platforms and languages.
 * Returns { caps:{ [plat]:{en,ar} }, notes:[...] , errors:{ [plat]:message } }. Failed platforms are left out of caps.
 */
async function writeAiCaptions(src,{ plats, langs, sets=null, S, onPlatform=()=>{} }){
  const D=Store.draft, A=normalizeAiCaptions(S.aiCaptions), facts=captionFacts(D,src);
  const caps={}, errors={}, notes=[];
  await Promise.all(plats.map(async p=>{
    const r=await callFunction("ai-write",requestBody({ action:"write", langs, text:{}, brief:captionBrief(S,p,langs),
      field:{ label:PLATFORM_NAME[p]+" post", group:"Social", kind:"area", key:"caption" }, context:facts, ai:D.ai,
      general:A.general, tune:{ ...(D.ai&&D.ai.style||{}), ...captionTune(S,p), purpose:"auto", length:"auto" }, refs:[], glossary:D.glossary }));
    if (!r||!r.ok){ errors[p]=(r&&r.message)||"No answer came back."; onPlatform(p,null,errors[p]); return; }
    const chk=checkGlossary(D.glossary,{ ...(r.text||{}) }); const txt={ ...(r.text||{}), ...chk.text };
    if (chk.notes&&chk.notes.length) notes.push(...chk.notes.map(n=>PLATFORM_NAME[p]+": "+n.message));
    const out={}; langs.forEach(l=>{ out[l]=txt[l]?finishCaption(D,S,src,p,l,txt[l],{sets}).text:""; });
    caps[p]=out; onPlatform(p,out,"",viaNote(r));
  }));
  return { caps, errors, notes };
}

export { SPARK, aiCaptionsReady, writeAiCaptions };
