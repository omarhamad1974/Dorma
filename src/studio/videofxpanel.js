/* ================= STUDIO: ONE-TAP LOOKS, MIX THE EFFECTS, AIMED ZOOM =================
   Shared by Social › Video maker (makerpanel.js) and Social › Video templates (vtpanel.js).
   The looks and the mix live in videofx.js (pure); this file only draws the controls. */
import { h, mediaItem, mediaUrl } from './core';
import { LOW_ROOM } from './maker';
import { lookGroups, videoLook, wearVideoLook } from './videolooks';
import { VIDEO_LOOKS, applyLook, surpriseMix, snapshotMix, restoreMix } from './videofx';

/** One-tap looks, Mix the effects and Undo for a video's settings v. onChange runs after each change (save and redraw). */
/* the effects before the last look or Mix the effects, per video (kept when the panel redraws) */
const UNDO = new WeakMap();
function looksField(v,{ onChange=()=>{}, hint="" }={}){
  const setUndo=x=>{ if (x) UNDO.set(v,x); else UNDO.delete(v); };
  const box=h("div",{class:"field wide mk-looks"});
  const draw=()=>{
    box.textContent="";
    const chips=h("div",{class:"chips"});
    VIDEO_LOOKS.forEach(L=>chips.append(h("button",{type:"button",class:"chip"+(v.look===L.id?" on":""),text:L.name,title:L.hint,"aria-pressed":v.look===L.id?"true":"false",
      onclick:()=>{ setUndo(snapshotMix(v)); applyLook(v,L.id); onChange(); draw(); }})));
    const surprise=h("button",{type:"button",class:"btn sm",text:"✨ Mix the effects",title:"Gives every slide its own scene change, text effect and picture movement that go well together",
      onclick:()=>{ setUndo(snapshotMix(v)); surpriseMix(v,Math.random().toString(36).slice(2,10)); onChange(); draw(); }});
    const back=UNDO.get(v)?h("button",{type:"button",class:"btn sm",text:"↶ Undo",title:"Puts back the effects from before",onclick:()=>{ restoreMix(v,UNDO.get(v)); setUndo(null); onChange(); draw(); }}):null;
    const cur=VIDEO_LOOKS.find(L=>L.id===v.look);
    box.append(h("label",{text:"One-tap look"}),chips,h("div",{class:"mk-row"},surprise,back),
      h("span",{class:"hint",text:(cur?cur.hint+" ":"")+(hint||"Sets the scene change, the words' effect, how pictures move and the pace together. Change any of them after.")}));
  };
  draw();
  return box;
}

/** The one list of video looks (videolooks.js), the same in Video maker, Make a post, Video templates and Da Vinci.
    value: the look now; own: the words of the first line; onPick(look or null). */
function lookSelect(D,{ value="", own="Your own choices", label="Video look", hint="", onPick }){
  const s=h("select",{"aria-label":label},h("option",{value:"",text:own}),...lookGroups(D).map(G=>h("optgroup",{label:G.group},...G.list.map(([id,name])=>h("option",{value:id,text:name,selected:id===value||null})))));
  const say=h("span",{class:"hint",text:""}), tell=()=>{ const L=videoLook(D,s.value); say.textContent=L?L.hint:hint; }; tell();
  s.addEventListener("change",()=>{ tell(); onPick(videoLook(D,s.value)); });
  return h("div",{class:"field wide"},h("label",{},h("span",{text:label}),s),say);
}
/** The same list on a video in the maker: the whole look goes on at once (slide layout, changes, movement, colours); undo takes it back. */
const videoLookField=(D,v,pics,onChange)=>lookSelect(D,{ value:String(v.ad&&v.ad.template||"").replace(/^vl:/,""), hint:"Sets the slide layout, the changes, the movement and the colours together. Your words, pictures and music stay. Looks you keep in Design → Da Vinci show here too.",
  onPick:L=>{ if (L) wearVideoLook(v,L,{ pics }); else if (v.ad&&/^vl:/.test(v.ad.template)) v.ad.template=""; onChange(); } });

/** "Zoom ends here": tap the slide's picture where the zoom should end. Sets slide.aim {x,y} and the slide's picture
    movement to "Zoom to a spot". Pictures only (a video clip or a generated scene can't be tapped here). */
function aimField(D,s,imageId,onChange=()=>{}){
  const m=imageId?mediaItem(D,imageId):null;
  if (!m||m.kind!=="image") return null;
  const dot=h("span",{class:"mk-aim-dot",hidden:!s.aim});
  const img=h("img",{src:mediaUrl(m),alt:"",draggable:"false"});
  const place=()=>{ if (!s.aim){ dot.hidden=true; return; } dot.hidden=false; dot.style.left=(s.aim.x*100)+"%"; dot.style.top=(s.aim.y*100)+"%"; };
  const pad=h("div",{class:"mk-aim-pic",role:"button",tabindex:"0","aria-label":"Tap where the zoom should end"},img,dot);
  pad.addEventListener("click",e=>{ const r=img.getBoundingClientRect(); if (!r.width||!r.height) return;
    s.aim={ x:Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*1000)/1000, y:Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*1000)/1000 };
    s.motion="aim"; place(); clear.hidden=false; onChange(); });
  const clear=h("button",{type:"button",class:"btn sm",text:"No aimed zoom",hidden:!s.aim,onclick:()=>{ s.aim=null; if (s.motion==="aim") s.motion=""; place(); clear.hidden=true; onChange(); }});
  place();
  return h("div",{class:"field wide mk-aim"},h("label",{text:"Zoom ends here (optional)"}),pad,
    h("div",{class:"mk-row"},clear,h("span",{class:"hint",text:s.aim?"The picture zooms in slowly towards the dot.":"Tap the picture where the zoom should end, for example on a logo or a detail."})));
}

/** The switch for a tall video: nothing written where Shorts, Reels and TikTok lay their own words and buttons. o.lowFree. */
function lowField(o,changed,{ guide=true }={}){
  return h("div",{class:"field wide"},h("label",{class:"toggle"},h("input",{type:"checkbox",checked:o.lowFree!==false,onchange:e=>{ o.lowFree=e.target.checked; changed(); }}),"Keep the bottom free for Shorts and Reels"),
    h("span",{class:"hint",text:"Words, logo, stickers, buttons and subtitles stay above the lowest third of a 9:16 video, where the apps put the account name, the caption and their buttons. Words that are part of a photo or a clip can't be moved: check those yourself."}),
    guide&&o.lowFree!==false?h("label",{class:"toggle"},h("input",{type:"checkbox",checked:guideOn(),onchange:e=>{ try { localStorage.setItem(GUIDE,e.target.checked?"":"off"); } catch { /* not kept */ } dispatchEvent(new CustomEvent("dorma:lowguide")); }}),"Show the free part on the preview (never in the video)"):null);
}
const GUIDE="dorma.lowGuide", guideOn=()=>{ try { return localStorage.getItem(GUIDE)!=="off"; } catch { return true; } };
const lowShade=()=>h("span",{class:"low-guide","aria-hidden":"true",style:"height:"+LOW_ROOM*100+"%"},h("i",{text:"Kept free"}));
/** Shades the free part over a preview canvas, for the editor only. on(): is this preview a tall video that keeps it free? Returns the function that draws it again. */
function lowGuide(cv,on){
  const g=lowShade(), box=h("span",{class:"low-box"}); cv.replaceWith(box); box.append(cv,g);
  const draw=()=>{ g.hidden=!(guideOn()&&on()); }; const hear=()=>{ if (box.isConnected) draw(); else removeEventListener("dorma:lowguide",hear); }; addEventListener("dorma:lowguide",hear); draw(); return draw;
}

export { lowField, lowGuide, lowShade, guideOn, looksField, aimField, lookSelect, videoLookField };
