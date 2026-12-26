/* ================= STUDIO: ONE-TAP LOOKS, MIX THE EFFECTS, AIMED ZOOM =================
   Shared by Social › Video maker (makerpanel.js) and Social › Video templates (vtpanel.js).
   The looks and the mix live in videofx.js (pure); this file only draws the controls. */
import { h, mediaItem, mediaUrl } from './core';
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

export { looksField, aimField };
