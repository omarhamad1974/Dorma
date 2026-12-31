/* The Voiceover card in Social › Video maker and Video templates (rules in voiceover.js, sound in voicesound.js):
   the sentence of each scene, its voice file, one or many files at once, and the timing for the whole video or one scene. */
import './voicepanel.css';
import { h, plain, mediaItem, mediaUrl } from './core';
import { Store, scheduleSocialSave } from './store';
import { IC, card, toast, touch } from './admin';
import { copyText, LANG_NAME } from './socialpanel';
import { addToLibrary, audioType, choice, slider, line, fmtS } from './makerpanel';
import { voiceBuffer } from './voicesound';
import { recordButton, canRecord } from './recorder';
import { voiceWav, takeName, VOICE_RATE, VOICE_SECS } from './recordmodel';
import { videoTimeline } from './maker';
import { VOICE_CAT, VO_TIMING, VO_REVEAL, VO_PLACES, VO_LOOKS, VO_SIZES, VOICE_DEFAULTS, normalizeVo, normalizeVoice, hasOwnTiming, autoTiming, voScenes, voOf, spokenText, matchFiles, allLines } from './voiceover';
import { voiceOf, setServiceVoice } from './servicesource';

const socialSave = () => scheduleSocialSave();
const ACCEPT = "audio/*,.mp3,.m4a,.aac,.wav,.ogg";
export const voiceItems = D => (D.media||[]).filter(m=>m&&m.kind==="audio"&&m.category===VOICE_CAT&&mediaUrl(m));
const nn = n => String(n).padStart(2,"0");

/** Puts a Library voice file on a scene and notes how long it is. */
async function setVoice(D,vo,lang,id){
  vo.file[lang]=id; vo.secs[lang]=0; if (!id) return true;
  const b=await voiceBuffer(D,id); if (b) vo.secs[lang]=Math.round(b.duration*100)/100; return !!b;
}
/** Uploads one voice file to the Library, in its own category. */
async function uploadVoice(f,name=""){
  const label=name||f.name.replace(/\.[^.]+$/,"").replace(/[-_]+/g," ").trim()||"Voice";
  return addToLibrary(new File([f],f.name,{type:audioType(f)}),{ kind:"audio", label, category:VOICE_CAT });
}
/** A recording from the microphone, ready to listen to and keep. */
async function makeTake(blob){
  const ac=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,VOICE_RATE), b=await ac.decodeAudioData(await blob.arrayBuffer());
  const w=voiceWav(Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i)),b.sampleRate);
  return w&&{ blob:new Blob([w.bytes],{type:"audio/wav"}), secs:w.secs };
}
function filePick({ multiple=false, onFiles }){
  const i=h("input",{type:"file",accept:ACCEPT,multiple:multiple||null,hidden:true});
  i.addEventListener("change",()=>{ const f=[...(i.files||[])]; i.value=""; if (f.length) onFiles(f); }); return i;
}

/**
 * @param {any} v the video  @param {{ refresh:()=>void, redraw:()=>void, playScene:(start:number,end:number,scene?:any)=>void, pause?:()=>void, onLength?:()=>void, onSave?:()=>void, timeline?:()=>any, wordsOf?:((o:any)=>string)|null, more?:any }} o
 * pause: stops the preview while the microphone is on.
 * onSave: how a change is kept (the social plan). timeline: the scenes with their times. wordsOf(scene): its words, for "Fill the empty ones". more: what goes under the buttons.
 * refresh: draw the preview again; redraw: draw the settings and the preview again; onLength: the video's length changed.
 */
export function voiceCard(v,{ refresh, redraw, playScene, pause=()=>{}, onLength=()=>{}, onSave=socialSave, timeline=()=>videoTimeline(v), wordsOf=null, more=null }){
  const save=onSave;
  const D=Store.draft, lang=v.lang==="ar"?"ar":"en";
  if (!v.voice||typeof v.voice.delay!=="number") v.voice=normalizeVoice(v.voice);
  const G=v.voice, scenes=voScenes(v); scenes.forEach(s=>{ if (!s.obj.vo||!s.obj.vo.secs) s.obj.vo=normalizeVo(s.obj.vo); });
  const soft=()=>{ save(); refresh(); onLength(); };
  const head=h("p",{class:"adm-intro",style:"margin:0",text:"A short sentence and a voice for each scene. Press Record beside a sentence and say it, or add voice files made elsewhere (for example in ElevenLabs). Each scene lasts as long as its voice, and the music goes down while it speaks."});
  const on=h("label",{class:"toggle"},h("input",{type:"checkbox",checked:G.on||null,onchange:e=>{ G.on=e.target.checked; save(); redraw(); }}),"Use a voiceover");
  if (!G.on) return card("Voiceover",head,on);

  /* ----- the whole video ----- */
  const msg=h("p",{class:"hint vo-msg",role:"status"});
  const many=filePick({ multiple:true, onFiles:files=>addMany(files) });
  async function addMany(files){
    const m=matchFiles(files,scenes,lang); let done=0; const bad=[];
    if (!m.pairs.length){ msg.textContent=m.by==="number"?"No scene has those numbers. The numbers are beside each sentence below.":"Write the sentences first, or start each file's name with its scene number (01, 02…)."; return; }
    for (const p of m.pairs){ const s=scenes.find(x=>x.key===p.key); msg.textContent="Adding "+p.file.name+" to scene "+nn(s.n)+" ("+(done+bad.length+1)+" of "+m.pairs.length+")…";
      try { const it=await uploadVoice(p.file); if (it&&await setVoice(D,s.obj.vo,lang,it.id)) done++; else bad.push(p.file.name); } catch { bad.push(p.file.name); } }
    save(); redraw();
    toast([done+(done===1?" voice added":" voices added")+(m.by==="order"?" in order: listen to check each one is on its own scene.":"."),bad.length?"These didn't work: "+bad.join(", ")+".":"",m.left.length?"No scene for: "+m.left.map(f=>f.name).join(", ")+".":""].filter(Boolean).join(" "));
  }
  const fromSlides=()=>{ let n=0; scenes.forEach(s=>{ const o=s.obj, vo=o.vo; if (vo.line[lang].trim()) return; const get=k=>((o[k]&&o[k][lang])||"").trim(), t=wordsOf?wordsOf(o):(s.key==="outro"?get("title"):get("text")||get("title"))||(s.key==="intro"?get("line"):""); if (t){ vo.line[lang]=t; n++; } });
    save(); redraw(); toast(n?n+(n===1?" sentence":" sentences")+" filled from the slides. Change any of them.":"Every scene with words has a sentence already."); };
  const tools=h("div",{class:"mk-row"},
    h("button",{class:"btn sm",type:"button",text:"Fill the empty ones from the slides",onclick:fromSlides}),
    h("button",{class:"btn sm",type:"button",text:"Copy all sentences",title:"One paragraph for each scene, in "+LANG_NAME[lang],onclick:()=>{ const t=allLines(v,lang); if (!t){ toast("No sentences yet."); return; } copyText(t); }}),
    h("button",{class:"btn sm primary",type:"button",html:IC.up+"Add several voice files",onclick:()=>many.click()}),many);

  /* ----- one row for each scene ----- */
  const list=h("div",{class:"mk-slides"}), lib=voiceItems(D);
  const slots=[];
  const lengths=()=>{ const tl=timeline(); slots.forEach(f=>f(tl)); };
  scenes.forEach(s=>{
    const vo=s.obj.vo, id=vo.file[lang], item=id?mediaItem(D,id):null;
    const name=s.key==="intro"?"Opening":s.key==="outro"?"Closing":((s.obj.title&&s.obj.title[lang])||"Slide "+s.n);
    const long=h("span",{class:"mono vo-secs"});
    const part=tl=>tl.parts.find(p=>s.key===p.type||(p.type==="slide"&&p.index===s.key));
    slots.push(tl=>{ const x=voOf(v,s.obj), p=part(tl); long.textContent=(x&&x.file?"voice "+fmtS(x.secs)+" · ":x?"no voice yet, about "+fmtS(x.secs)+" · ":"")+(p?"scene "+fmtS(p.dur):""); });
    const up=filePick({ onFiles:async f=>{ msg.textContent="Uploading "+f[0].name+"…"; try { const it=await uploadVoice(f[0]); if (!it){ msg.textContent=""; return; } const ok=await setVoice(D,vo,lang,it.id); save(); redraw(); toast(ok?"Voice added to scene "+nn(s.n)+".":"The file was added, but this browser can't read its sound."); } catch(e){ msg.textContent="Upload failed: "+(e&&e.message||"try again"); } } });
    const pick=h("select",{"aria-label":"Voice file of scene "+s.n},h("option",{value:"",text:"No voice file"}),
      id&&!item?h("option",{value:id,text:"(no longer in the Library)",selected:true}):null,
      ...lib.map(m=>h("option",{value:m.id,text:plain(m.label),selected:m.id===id||null})));
    pick.addEventListener("change",async()=>{ await setVoice(D,vo,lang,pick.value); save(); redraw(); });
    const rec=canRecord()?recordButton({ name:"scene "+nn(s.n), maxSecs:VOICE_SECS, before:pause, make:makeTake, use:async take=>{
      const name=takeName(s.n,lang,spokenText(vo.line[lang])), it=await uploadVoice(new File([take.blob],"recording.wav",{type:"audio/wav"}),name); if (!it) return false;
      await setVoice(D,vo,lang,it.id); if (!vo.secs[lang]) vo.secs[lang]=Math.round(take.secs*100)/100;
      save(); redraw(); toast("Your recording is on scene "+nn(s.n)+"."); } }):null;
    const own=hasOwnTiming(vo), box=h("div",{class:"vo-times"});
    const drawTimes=()=>box.replaceChildren(...VO_TIMING.map(([k,label,lo,hi,step,unit])=>{ const i=h("input",{type:"number",min:lo,max:hi,step,value:vo[k],placeholder:String(G[k]),"aria-label":label});
      i.addEventListener("input",()=>{ vo[k]=i.value===""?"":Math.max(lo,Math.min(hi,+i.value)); soft(); lengths(); }); return h("label",{class:"vo-time"},h("span",{text:label+" ("+unit.trim()+")"}),i); }));
    drawTimes();
    const row=h("div",{class:"mk-slide"},h("div",{class:"mk-slide-head"},h("span",{class:"mk-n mono",text:nn(s.n)}),h("b",{class:"grow",text:name}),long),
      line(vo,"line",lang,"Sentence",{ area:true, rows:2, group:"Video voiceover", onChange:()=>{ soft(); lengths(); } }),
      h("div",{class:"mk-row"},pick,rec&&rec.button,h("button",{class:"btn sm",type:"button",html:IC.up+(id?"Another file":"Add the voice"),onclick:()=>up.click()}),up,
        h("button",{class:"btn sm",type:"button",text:"Copy",title:"Copy this sentence",onclick:()=>{ const t=vo.line[lang].trim(); if (t) copyText(t); else toast("Write the sentence first."); }}),
        h("button",{class:"btn sm",type:"button",text:"▶ This scene",title:"Play only this scene, with its voice",onclick:()=>{ const p=part(timeline()); if (p) playScene(p.start,p.start+p.dur,s.obj); }})),rec&&rec.box,
      h("details",{class:"mk-fx vo-own",open:own||null},h("summary",{text:"Timing of this scene"+(own?" · its own":"")}),
        h("p",{class:"hint",style:"margin:0 0 8px",text:"Empty: the same as the whole video."}),box,
        h("button",{class:"btn sm",type:"button",text:"Back to automatic",onclick:()=>{ autoTiming(vo); drawTimes(); soft(); lengths(); }})));
    list.append(row);
  });
  if (!scenes.length) list.append(h("p",{class:"hint",text:"Add a slide first."}));
  lengths();

  const times=h("div",{class:"fields"}); const drawAll=()=>times.replaceChildren(...VO_TIMING.map(([k,label,lo,hi,step,unit,hint])=>slider(G,k,label,{ min:lo, max:hi, step, unit, hint, onChange:()=>{ soft(); lengths(); } })),
    h("div",{class:"field wide"},h("button",{class:"btn sm",type:"button",text:"Back to automatic",title:"The usual timing for the whole video",onclick:()=>{ autoTiming(G,true); drawAll(); soft(); lengths(); }})));
  drawAll();
  return card("Voiceover",head,on,tools,
    h("p",{class:"hint",style:"margin:0",text:"In "+LANG_NAME[lang]+": the other language keeps its own sentences and voices. To add many files at once, start each name with its scene number (01, 02…)."}),more,msg,list,
    h("details",{class:"mk-fx",open:VO_TIMING.some(([k])=>G[k]!==VOICE_DEFAULTS[k])||null},h("summary",{text:"Timing and speed of every scene"}),times),
    h("details",{class:"mk-fx"},h("summary",{text:"Sound and the sentence on screen"}),h("div",{class:"fields"},
      slider(G,"volume","Voice volume",{ min:0, max:1.5, step:.05, fmt:x=>Math.round(x*100)+"%", onChange:refresh }),
      slider(G,"duck","Music while the voice speaks",{ min:0, max:1, step:.05, fmt:x=>Math.round(x*100)+"%", hint:"Of the music's own volume. 100% = it doesn't go down.", onChange:refresh }),
      h("div",{class:"field"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:G.caption||null,onchange:e=>{ G.caption=e.target.checked; save(); redraw(); }}),"Show the sentence on screen")),
      ...(G.caption?[choice(G,"reveal","How the sentence arrives",VO_REVEAL,{onChange:refresh}),choice(G,"at","Where it sits",VO_PLACES,{onChange:refresh}),
        choice(G,"look","Its look",VO_LOOKS,{onChange:refresh}),choice(G,"size","Its size",VO_SIZES,{onChange:refresh})]:[]))));
}

/**
 * A service's own voice (Services and categories → a service → Voice for videos): one sentence and one recording in each
 * language, used by every video about it. onChange: after anything is kept.
 */
export function serviceVoiceBox(c,{ langs=["en","ar"], onChange=()=>{} }={}){
  const box=h("div",{class:"vo-svc"});
  const draw=()=>{ const D=Store.draft, vo=voiceOf(c), keep=()=>{ setServiceVoice(c,vo); touch(); onChange(); };
    box.replaceChildren(h("p",{class:"hint",style:"margin:0",text:"One sentence about it, said once. Every video that shows this service uses it. Empty: a video says its short description, and waits for you to record it."}),
      ...langs.map(lang=>{ const id=vo.file[lang], item=id?mediaItem(D,id):null, msg=h("p",{class:"hint vo-msg",role:"status"});
        const put=async(it,secs=0)=>{ await setVoice(D,vo,lang,it.id); if (!vo.secs[lang]) vo.secs[lang]=Math.round(secs*100)/100; keep(); draw(); toast("Kept as the "+LANG_NAME[lang]+" voice of "+plain(c.label)+"."); };
        const text=h("textarea",{rows:2,"aria-label":"Sentence to say, "+LANG_NAME[lang],placeholder:plain(c.text&&c.text[lang]||"")||"One short sentence",dir:lang==="ar"?"rtl":null,lang:lang==="ar"?"ar":null}); text.value=vo.line[lang]; text.addEventListener("input",()=>{ vo.line[lang]=text.value; keep(); });
        const rec=canRecord()?recordButton({ name:LANG_NAME[lang], maxSecs:VOICE_SECS, make:makeTake, use:async take=>{ const it=await uploadVoice(new File([take.blob],"recording.wav",{type:"audio/wav"}),plain(c.label)+" · voice "+lang.toUpperCase()); if (!it) return false; await put(it,take.secs); } }):null;
        const up=filePick({ onFiles:async f=>{ msg.textContent="Uploading "+f[0].name+"…"; try { const it=await uploadVoice(f[0]); if (it) await put(it); else msg.textContent=""; } catch(e){ msg.textContent="Upload failed: "+(e&&e.message||"try again"); } } });
        return h("div",{class:"vo-svc-lang"},h("b",{text:LANG_NAME[lang]}),text,
          item?h("audio",{controls:true,preload:"none",class:"mk-audio",src:mediaUrl(item)}):id?h("p",{class:"q-warn",text:"Its recording is no longer in the Library."}):null,
          h("div",{class:"mk-row"},rec&&rec.button,h("button",{class:"btn sm",type:"button",html:IC.up+(id?"Another file":"Add a voice file"),onclick:()=>up.click()}),up,
            id?h("button",{class:"btn sm",type:"button",text:"Take it off",title:"The file stays in the Library",onclick:()=>{ vo.file[lang]=""; vo.secs[lang]=0; keep(); draw(); }}):null),rec&&rec.box,msg); })); };
  draw(); return box;
}
