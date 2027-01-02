/* ================= SOCIAL MAKER: DRAWING =================
   Draws video frames and post pictures on a canvas: the layouts (full picture, colour band, split, framed, big words,
   quote), the logo and its opening animations, the slide changes, and records the video with its music.
   Everything runs in the browser: the picture is drawn with canvas, the video recorded with MediaRecorder and the
   music mixed with Web Audio. Settings and timing come from maker.js. */
import { cueAt, cueText, SUB_SCALE } from './subtitles';
import { BUILTIN_LOGO_COLOUR, lightLogoUrl, plain, mediaItem, mediaUrl, mediaNode, overlayFor, logoVersionUrl, versionUrl, hexRgb } from './core';
import { CMYK, partAt, musicLevel, edgeMargins, lowRoom, topIsLight } from './maker';
import { shownLetters } from './voiceover';
import { brandFallback } from '../config';
import { countText } from './videofx';
import { greeting, hasHero } from './greetingart';
import { countAt } from './occasions';

/* ---------- small helpers ---------- */
const clamp01 = x => Math.max(0,Math.min(1,x));
const E = {
  out:x=>1-Math.pow(1-clamp01(x),3),
  expo:x=>{ x=clamp01(x); return x===1?1:1-Math.pow(2,-10*x); },
  inOut:x=>{ x=clamp01(x); return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2; },
  back:x=>{ x=clamp01(x); const c1=1.70158,c3=c1+1; return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2); },
  bounce:x=>{ x=clamp01(x); const n=7.5625,d=2.75; if (x<1/d) return n*x*x; if (x<2/d) return n*(x-=1.5/d)*x+.75; if (x<2.5/d) return n*(x-=2.25/d)*x+.9375; return n*(x-=2.625/d)*x+.984375; }
};
const step = (t,delay,dur) => clamp01((t-delay)/dur);
const rgba = (hex,a) => { const c=hexRgb(hex)||[0,0,0]; return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
const fontOf = (weight,size,fam) => `${weight} ${Math.max(6,Math.round(size))}px "${fam}", "Segoe UI", system-ui, sans-serif`;
const BLEND = { normal:"source-over", multiply:"multiply", screen:"screen", overlay:"overlay", "soft-light":"soft-light", "hard-light":"hard-light", color:"color",
  luminosity:"luminosity", "color-burn":"color-burn", "color-dodge":"color-dodge", darken:"darken", lighten:"lighten", hue:"hue", saturation:"saturation" };

function loadImg(url){
  return new Promise(res=>{ if (!url){ res(null); return; } const i=new Image(); i.crossOrigin="anonymous"; i.decoding="async";
    i.onload=()=>res(i); i.onerror=()=>{ const fb=brandFallback(i.src); if (fb) i.src=fb; else res(null); }; i.src=url; });
}
const sizeOf = img => img ? { w:img.naturalWidth||img.videoWidth||img.width||1, h:img.naturalHeight||img.videoHeight||img.height||1 } : { w:1, h:1 };

/** Breaks text into lines that fit maxW. Explicit line breaks are kept. */
function wrapLines(g,text,maxW){
  const out=[];
  String(text||"").split(/\n/).forEach(par=>{
    const words=par.split(/\s+/).filter(Boolean); let line="";
    words.forEach(w=>{ const tryL=line?line+" "+w:w;
      if (g.measureText(tryL).width<=maxW||!line) line=tryL; else { out.push(line); line=w; }
      while (g.measureText(line).width>maxW && line.length>1){ // a single very long word: cut it
        let k=line.length-1; while (k>1&&g.measureText(line.slice(0,k)).width>maxW) k--; out.push(line.slice(0,k)); line=line.slice(k); } });
    if (line) out.push(line);
  });
  return out;
}
/** The biggest size (from size down to min) at which text fits in maxLines lines. */
function fitText(g,text,{maxW,size,min,lines:maxLines,weight=600,fam}){
  let s=size, lines=[];
  for (let k=0;k<14;k++){ g.font=fontOf(weight,s,fam); lines=wrapLines(g,text,maxW); if (s<=min) break; if (lines.length<=maxLines&&!String(text||"").split(/\s+/).some(w=>g.measureText(w).width>maxW)) break; /* never cut a word when a smaller size fits it */ s=Math.max(min,s*.9); }
  if (lines.length>maxLines){ lines=lines.slice(0,maxLines); let l=lines[maxLines-1]; while (l.length>1&&g.measureText(l+"…").width>maxW) l=l.slice(0,-1); lines[maxLines-1]=l.replace(/\s+$/,"")+"…"; }
  return { size:s, lines, weight, fam };
}

/** The same words in as many lines, but lines of about the same length, so no word is left alone at the end. */
function evenLines(g,text,p,maxW){
  if (p.lines.length<2||p.lines[p.lines.length-1].endsWith("…")) return p; g.font=fontOf(p.weight,p.size,p.fam);
  for (let w=maxW*.96;w>maxW*.5;w*=.96){ const l=wrapLines(g,text,w); if (l.length>p.lines.length||l.some(x=>g.measureText(x).width>w)) break; p.lines=l; }
  return p;
}

/* ---------- pictures, colours and overlays ---------- */
function fillBg(g,W,H,L){
  const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,L.bg); gr.addColorStop(1,L.bg2||L.bg);
  g.fillStyle=gr; g.fillRect(0,0,W,H);
}
/** Draws a picture to cover a box, zoomed around its focus point. */
function cover(g,img,x,y,w,h,{scale=1,fx=.5,fy=.5,dx=0,dy=0,alpha=1,to=null}={}){
  if (!img) return;
  const s=sizeOf(img), k=Math.max(w/s.w,h/s.h)*scale, sw=w/k, sh=h/k;
  let sx=Math.max(0,Math.min(s.w-sw,(s.w-sw)*fx)), sy=Math.max(0,Math.min(s.h-sh,(s.h-sh)*fy));
  if (to&&to.q>0){ /* aimed zoom: the view's centre travels to the tapped spot (x, y: 0 to 1 across and down the picture) */
    const tx=Math.max(0,Math.min(s.w-sw,to.x*s.w-sw/2)), ty=Math.max(0,Math.min(s.h-sh,to.y*s.h-sh/2)); sx+=(tx-sx)*to.q; sy+=(ty-sy)*to.q; }
  g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.globalAlpha*=alpha;
  try { g.drawImage(img,sx,sy,sw,sh,x+dx,y+dy,w,h); } catch { /* picture not ready */ }
  g.restore();
}
/** The Library's colour overlay for a picture (solid, linear or radial), with its blend mode. */
function drawOverlay(g,o,x,y,w,h,rtl){
  if (!o) return;
  const c1=rgba(o.c1||"#000000",clamp01(o.a1??1)), c2=rgba(o.c2||o.c1||"#000000",clamp01(o.a2??0));
  let fill;
  if (o.mode==="solid") fill=c1;
  else if (o.mode==="radial"){ fill=g.createRadialGradient(x+w/2,y+h/2,0,x+w/2,y+h/2,Math.hypot(w,h)/2); fill.addColorStop(0,c1); fill.addColorStop(1,c2); }
  else { let a=((+o.angle||0)%360+360)%360; if (rtl) a=(360-a)%360; const r=(a-90)*Math.PI/180, cx=x+w/2, cy=y+h/2, len=(Math.abs(w*Math.cos(r))+Math.abs(h*Math.sin(r)))/2;
    fill=g.createLinearGradient(cx-Math.cos(r)*len,cy-Math.sin(r)*len,cx+Math.cos(r)*len,cy+Math.sin(r)*len); fill.addColorStop(0,c1); fill.addColorStop(1,c2); }
  g.save(); g.globalCompositeOperation=BLEND[o.blend]||"source-over"; g.fillStyle=fill; g.fillRect(x,y,w,h); g.restore();
}
/** Darkens the bottom of a picture so white words read on it. */
/* up = how much higher the words sit (part of the height): the shade is full by then, so they stay easy to read */
function scrim(g,x,y,w,h,from=.25,amount=.82,up=0){
  from=Math.max(.05,from-up*1.4);
  const gr=g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,"rgba(3,7,18,0)"); gr.addColorStop(from,"rgba(3,7,18,0)"); if (up) gr.addColorStop(1-up*1.3,`rgba(3,7,18,${amount})`); gr.addColorStop(1,`rgba(3,7,18,${amount})`);
  g.fillStyle=gr; g.fillRect(x,y,w,h);
}
/** Is the top of a picture, as it is cropped here, light? Then the words and logo on it are dark. Kept per picture and crop; a picture that can't be read counts as dark. */
const TOPS = new WeakMap();
function lightTop(img,W,H,fx=.5,fy=.5){
  if (!img||typeof img!=="object") return false;
  const key=[(W/H).toFixed(2),fx,fy].join(), had=TOPS.get(img)||{}; if (key in had) return had[key];
  let light=false;
  try { const c=document.createElement("canvas"); c.width=24; c.height=Math.max(8,Math.round(24*H/W)); const x=c.getContext("2d"); cover(x,img,0,0,c.width,c.height,{fx,fy});
    light=topIsLight(x.getImageData(0,0,24,Math.max(2,Math.round(c.height*.34))).data); } catch { /* another host's picture */ }
  if (!img.videoWidth) TOPS.set(img,{ ...had,[key]:light }); return light;
}
/** A band of light sweeping across a box (like light on a printed sample): q 0→1. */
function shine(g,x,y,w,h,q,rtl){
  const bw=Math.max(w,h)*.35, pos=-bw+(w+h+bw*2)*E.inOut(q);
  g.save(); g.beginPath(); g.rect(x,y,w,h); g.clip(); g.translate(x,y); if (rtl){ g.translate(w,0); g.scale(-1,1); }
  g.translate(pos,0); g.rotate(-.35);
  const gr=g.createLinearGradient(-bw/2,0,bw/2,0); gr.addColorStop(0,"rgba(255,255,255,0)"); gr.addColorStop(.5,"rgba(255,255,255,.38)"); gr.addColorStop(1,"rgba(255,255,255,0)");
  g.globalCompositeOperation="screen"; g.fillStyle=gr; g.fillRect(-bw/2,-h*2,bw,h*5); g.restore();
}
function roundRect(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
/** Three CMYK bands across the frame along a diagonal: p 0→1 moves them from left to right. */
function stripes(g,W,H,p,{width=.16,gap=.0,angle=.35}={}){
  const span=W+H*angle, bw=W*width;
  CMYK.forEach((c,i)=>{ const x=-bw*3+(span+bw*3)*p+i*(bw+gap*W);
    g.save(); g.fillStyle=c; g.beginPath(); g.moveTo(x,0); g.lineTo(x+bw,0); g.lineTo(x+bw-H*angle,H); g.lineTo(x-H*angle,H); g.closePath(); g.fill(); g.restore(); });
}

/* ---------- words ---------- */
const TYPE_CPS=.045, POP_GAP=.11, CASCADE_CHAR=.035, CASCADE_WORD=.1, COUNT_DUR=1.4, LINE_GAP=.16;
/** The text effect the short text under a title gets: the title's own, or a gentle rise for effects made for titles. */
const TEXT_PART = { pop:"pop", type:"type", mask:"mask", highlight:"mask", underline:"mask", cascade:"mask", count:"mask", flip3d:"mask", outline:"mask", depth:"mask" };
/** Seconds the title's effect takes before the text under it starts. */
function titleTime(ta,lines){
  const all=lines.join(" "), n=lines.length;
  if (ta==="flip3d"||ta==="outline"||ta==="depth") return n*.18+.6;
  if (ta==="type") return all.length*TYPE_CPS+.2;
  if (ta==="pop") return all.split(/\s+/).filter(Boolean).length*POP_GAP+.15;
  if (ta==="highlight"||ta==="underline") return .3+n*LINE_GAP+.45;
  if (ta==="mask") return n*LINE_GAP+.5;
  if (ta==="cascade") return all.replace(/\s+/g,"").length*CASCADE_CHAR+.3;
  if (ta==="count") return COUNT_DUR*.6;
  return .3;
}
/** Draws a title or text block with a text animation. t: seconds since this block started.
    pop: word by word (each grows in); type: letters appear one by one with a caret; kinetic: lines slide in from
    alternate sides. Arabic is drawn in reading order (right to left) for all three. */
function animLines(g,p,{x,y,align,rtl,ta,t,W,base=1,accent="#ffcb08"}){
  const lh=p.size*p.lh, top=j=>y+j*lh+(p.lh-1)*p.size/2, ink=g.fillStyle;
  const edge=ln=>{ const lw=g.measureText(ln).width; return { lw, lx:align==="center"?x-lw/2:rtl?x-lw:x }; };   // a line's width and left edge
  const tAlign=align==="center"?"center":rtl?"right":"left";
  g.save(); g.textBaseline="top"; g.direction=rtl?"rtl":"ltr";
  if (ta==="type"){
    let left=Math.max(0,Math.floor(t/TYPE_CPS)), caret=null;
    p.lines.forEach((ln,j)=>{ if (left<=0&&caret) return; const part=ln.slice(0,left); left-=ln.length+1;
      const full=g.measureText(ln).width, start=align==="center"?(rtl?x+full/2:x-full/2):x;
      g.textAlign=rtl?"right":"left"; g.globalAlpha=base; if (part) g.fillText(part,start,top(j));
      const pw=g.measureText(part).width; caret={ x:rtl?start-pw:start+pw, y:top(j) }; });
    if (caret&&t<(p.lines.join(" ").length)*TYPE_CPS+.5){ g.globalAlpha=base; g.fillRect(caret.x+(rtl?-p.size*.12:p.size*.06),caret.y,Math.max(2,p.size*.06),p.size); }
  }
  else if (ta==="pop"){
    let n=0;
    p.lines.forEach((ln,j)=>{ const ws=ln.split(" ").filter(Boolean), sp=g.measureText(" ").width, wd=ws.map(w=>g.measureText(w).width), tot=wd.reduce((s2,v)=>s2+v,0)+sp*Math.max(0,ws.length-1);
      let cur=align==="center"?x-tot/2:rtl?x-tot:x;                    // the line's left edge
      const order=ws.map((w,i)=>i); if (rtl) order.reverse();           // Arabic: the first word is on the right
      const pos=[]; order.forEach(i=>{ pos[i]=cur; cur+=wd[i]+sp; });
      ws.forEach((w,i)=>{ const q=E.back(step(t,(n+i)*POP_GAP,.38)), al=clamp01(step(t,(n+i)*POP_GAP,.2));
        if (al<=0) return; const cx=pos[i]+wd[i]/2, cy=top(j)+p.size/2, k=.45+.55*q;
        g.save(); g.globalAlpha=al*base; g.translate(cx,cy); g.scale(k,k); g.textAlign="center"; g.textBaseline="middle"; g.fillText(w,0,0); g.restore(); });
      n+=ws.length; });
  }
  else if (ta==="highlight"||ta==="underline"){
    /* the line fades in, then a marker (or an underline) in the accent colour sweeps along it in reading order */
    p.lines.forEach((ln,j)=>{ const { lw, lx }=edge(ln), ty=top(j), al=clamp01(step(t,j*.1,.3)), q=E.inOut(step(t,.3+j*LINE_GAP,.5));
      if (al<=0) return;
      g.save();
      if (q>0){ g.fillStyle=accent; const pad=ta==="highlight"?p.size*.12:0, ww=(lw+pad*2)*q, bx=rtl?lx+lw+pad-ww:lx-pad;
        if (ta==="highlight"){ g.globalAlpha=base*al*.5; g.fillRect(bx,ty+p.size*.1,ww,p.size*.9); }
        else { g.globalAlpha=base*al; g.fillRect(bx,ty+p.size*1.04,ww,Math.max(2,p.size*.075)); } }
      g.globalAlpha=base*al; g.fillStyle=ink; g.textAlign=tAlign; g.fillText(ln,x,ty); g.restore(); });
  }
  else if (ta==="flip3d"||ta==="outline"||ta==="depth"){
    p.lines.forEach((ln,j)=>{ const q=E.out(step(t,j*.18,.7)), ty=top(j); if (q<=0) return;
      g.save(); g.textAlign=tAlign; g.fillStyle=ink; g.globalAlpha=base*clamp01(q*1.5);
      if (ta==="flip3d"){ const cy=ty+p.size/2; g.translate(x,cy); g.transform(1,0,(1-q)*(rtl?-.6:.6),Math.max(.02,q),0,0); g.translate(-x,-cy); g.fillText(ln,x,ty); }
      else if (ta==="outline"){ g.strokeStyle=ink; g.lineWidth=Math.max(1,p.size*.03); g.strokeText(ln,x,ty); g.globalAlpha=base*E.inOut(step(t,.4+j*.18,.5)); g.fillText(ln,x,ty); }
      else { const d=p.size*.012*q; g.fillStyle=accent; for (let i=6;i>0;i--) g.fillText(ln,x+i*d*(rtl?-1:1),ty+i*d); g.fillStyle=ink; g.fillText(ln,x,ty); }
      g.restore(); });
  }
  else if (ta==="mask"){
    /* each line rises out of a hidden line under it, one after another */
    g.textAlign=tAlign;
    p.lines.forEach((ln,j)=>{ const q=E.expo(step(t,j*LINE_GAP,.75)); if (q<=0) return; const ty=top(j);
      g.save(); g.beginPath(); g.rect(-W,ty-p.size*.3,W*3,p.size*1.6); g.clip(); g.globalAlpha=base*clamp01(q*2); g.fillText(ln,x,ty+(1-q)*p.size*1.4); g.restore(); });
  }
  else if (ta==="cascade"){
    /* letters drop in one by one with a small bounce. Arabic letters join, so Arabic drops whole words (right to left) */
    let n=0;
    const unit=(txt,ux,uy,al0)=>{ const d=n*(rtl?CASCADE_WORD:CASCADE_CHAR), q=E.back(step(t,d,.45)), al=clamp01(step(t,d,.22)); n++;
      if (al<=0) return; g.save(); g.globalAlpha=base*al*al0; g.fillText(txt,ux,uy-(1-q)*p.size*.8); g.restore(); };
    p.lines.forEach((ln,j)=>{ const { lw, lx }=edge(ln), ty=top(j);
      if (rtl){ g.textAlign="right"; const sp=g.measureText(" ").width; let cur=lx+lw;
        ln.split(" ").filter(Boolean).forEach(w=>{ unit(w,cur,ty,1); cur-=g.measureText(w).width+sp; }); }
      else { g.textAlign="left"; let pre="";
        [...ln].forEach(ch=>{ const ux=lx+g.measureText(pre).width; pre+=ch; if (ch.trim()) unit(ch,ux,ty,1); }); }
    });
  }
  else if (ta==="count"){
    /* every number in the title counts up from zero (a year from 100 years before) while the words fade in */
    const q=E.out(step(t,0,COUNT_DUR)), al=clamp01(step(t,0,.3));
    g.textAlign=tAlign; g.globalAlpha=base*al;
    p.lines.forEach((ln,j)=>g.fillText(countText(ln,q),x,top(j)));
  }
  else { /* kinetic */
    g.textAlign=align==="center"?"center":rtl?"right":"left";
    p.lines.forEach((ln,j)=>{ const q=E.expo(step(t,j*.16,.65)), side=(j%2?-1:1)*(rtl?-1:1);
      g.save(); g.globalAlpha=clamp01(q*1.6)*base; g.translate((1-q)*W*.7*side,0); g.fillText(ln,x,top(j)); g.restore();
      if (q>.02&&q<1){ g.save(); g.globalAlpha=.6*(1-q); g.fillStyle=CMYK[j%3]; const lw=g.measureText(ln).width, lx=align==="center"?x-lw/2:rtl?x-lw:x; g.fillRect(lx+(1-q)*W*.7*side-side*W*.15,top(j)+p.size*.35,W*.15*q,p.size*.3); g.restore(); } });
  }
  g.restore();
}
/** Measures and draws eyebrow, title, text and call to action in a box. anchor: top | middle | bottom. align: start | center. */
function words(g,box,c,L,a,{color,accent,align="start",anchor="bottom",big=1,dim=.82,draw=true,fit=1}={}){
  if (L.textX&&L.textX!=="auto") align=L.textX;
  if (L.textY&&L.textY!=="auto") anchor=L.textY;
  if (a.ta==="none") a={ ...a, title:1, text:1, cta:1, titleDy:0, textDy:0, wordsDx:0, local:99 };
  const m=Math.min(box.W,box.H)*fit, rtl=!!c.rtl, fam=rtl?L.arabic:L.display, famB=rtl?L.arabic:L.body;
  const maxW=box.w, parts=[];
  const gap=m*.022;
  if (c.eyebrow) parts.push({ k:"eyebrow", ...fitText(g,c.eyebrow.toUpperCase?(rtl?c.eyebrow:c.eyebrow.toUpperCase()):c.eyebrow,{maxW,size:m*.03,min:m*.022,lines:1,weight:600,fam:famB}), lh:1.3, color:accent, alpha:a.title });
  const ta=a.ta||"fade", kin=ta==="kinetic"&&!c.quote;
  if (c.title) parts.push({ k:"title", ...fitText(g,kin?(rtl?c.title:c.title.toUpperCase()):c.title,{maxW,size:m*.083*big*(kin?1.22:1),min:m*.045,lines:c.quote?2:kin?4:3,weight:kin?800:700,fam}), lh:kin?1.04:1.12, color, alpha:a.title, dy:a.titleDy||0 });
  if (c.text) parts.push({ k:"text", ...fitText(g,c.text,{maxW,size:m*(c.quote?.058:.04)*Math.min(1.2,big),min:m*.028,lines:c.quote?6:4,weight:c.quote?500:400,fam:famB}), lh:1.38, color, alpha:a.text*(c.quote?1:dim), dy:a.textDy||0 });
  if (c.cta) parts.push({ k:"cta", ...fitText(g,c.cta,{maxW:maxW*.9,size:m*.034,min:m*.024,lines:1,weight:600,fam:famB}), lh:1, color:accent, alpha:a.cta, pill:true });
  if (c.even) parts.forEach(p=>{ if (p.k==="text"||p.k==="title") evenLines(g,c[p.k],p,maxW); });
  const bar=c.bar!==false&&parts.some(p=>p.k==="title")?m*.008:0;
  const heightOf=p=>p.pill?p.size*2.1:p.lines.length*p.size*p.lh;
  const total=parts.reduce((s,p,i)=>s+heightOf(p)+(i?gap*(p.k==="cta"?1.6:1):0),0)+(bar?bar+gap*1.6:0);
  if (!draw) return total;
  /* more words than the box holds: everything a little smaller, so nothing runs into the margins or over the logo */
  if (total>box.h+1&&fit>.55) return words(g,box,c,L,a,{color,accent,align,anchor,big,dim,fit:fit*.94});
  let y=anchor==="bottom"?box.y+box.h-total:anchor==="middle"?box.y+(box.h-total)/2:box.y;
  const xStart=align==="center"?box.x+box.w/2:rtl?box.x+box.w:box.x;
  g.save(); g.textBaseline="top"; g.direction=rtl?"rtl":"ltr"; g.textAlign=align==="center"?"center":rtl?"right":"left";
  if (a.wordsDx) g.translate(a.wordsDx*box.W,0);                     // parallax: the words drift against the picture
  if (bar){ const bw=m*.11*clamp01(a.panel??1); g.fillStyle=accent; const bx=align==="center"?xStart-bw/2:rtl?xStart-bw:xStart; g.fillRect(bx,y,bw,bar); y+=bar+gap*1.6; }
  /* when each animated part starts (seconds into the slide): the title, then the text after it */
  const local=a.local??99, tLines=(parts.find(p=>p.k==="title")||{lines:[]}).lines, t0={ title:.25 };
  t0.text=ta==="fade"||ta==="kinetic"?.55:t0.title+(tLines.length?titleTime(ta,tLines):0);
  parts.forEach((p,i)=>{
    if (i) y+=gap*(p.k==="cta"?1.6:1);
    const pa=p.k==="title"?(ta==="fade"?null:ta):p.k==="text"?TEXT_PART[ta]||null:null;
    if (pa&&local<90){
      g.globalAlpha=1; g.fillStyle=p.color; g.font=fontOf(p.weight,p.size,p.fam);
      animLines(g,p,{ x:xStart, y:y+(p.dy||0), align, rtl, ta:pa, t:local-t0[p.k], W:box.W, accent, base:p.k==="text"?(p.alpha??1)/Math.max(.01,a.text):1 });
      y+=heightOf(p); return;
    }
    g.globalAlpha=clamp01(p.alpha??1); g.font=fontOf(p.weight,p.size,p.fam);
    const dy=(1-clamp01(p.alpha??1))*m*.04+(p.dy||0);
    if (p.pill){ const tw=g.measureText(p.lines[0]).width, ph=p.size*2.1, pw=tw+p.size*2;
      const px=align==="center"?xStart-pw/2:rtl?xStart-pw:xStart;
      g.fillStyle=accent; roundRect(g,px,y+dy,pw,ph,ph/2); g.fill();
      g.fillStyle=L.onAccent; g.textBaseline="middle"; g.fillText(p.lines[0],align==="center"?xStart:rtl?xStart-p.size:xStart+p.size,y+dy+ph/2); g.textBaseline="top"; }
    else { g.fillStyle=p.color; p.lines.forEach((ln,j)=>g.fillText(ln,xStart,y+dy+j*p.size*p.lh+(p.lh-1)*p.size/2)); }
    y+=heightOf(p);
  });
  g.restore();
  return total;
}

/* ---------- logo ---------- */
/** Which logo goes on what's behind it: the one picked, or white on dark and the colour logo on light. */
const logoFor = (L,onLight) => L.logoFixed || (onLight?L.logoColour:L.logoWhite) || L.logoWhite || L.logoColour;
/** Is a spot over the picture or over the colour panel? Decides white or colour logo. */
function behind(layout,spot,W,H,rtl,hasImg){
  if (!hasImg) return "panel";
  if (layout==="full"||layout==="top"||layout==="greeting"||layout==="duo"||layout==="pip") return "photo";
  if (onFrame(layout,spot,W,H,rtl,hasImg)) return "photo";
  if (layout==="poster"||layout==="bold"||layout==="quote"||layout==="frame"||layout==="steps"||layout==="spotlight") return "panel";
  if (layout==="reveal"||layout==="offer") return "photo";
  if (layout==="stripe") return spot[0]==="t"?"photo":"panel";
  const top=spot[0]==="t";
  if (layout==="band") return top?"photo":"panel";
  if (layout==="split"){ if (W>H*1.1){ const side=spot[1]; return side==="c"?"photo":(side==="l")!==rtl?"photo":"panel"; } return top?"photo":"panel"; }
  return "panel";
}
/** Which logo goes in the corner and its size. */
function logoBox(W,H,L,spot,{layout="full",rtl=false,hasImg=true,scale=1,light=false}={}){
  if (!spot||spot==="none") return { w:0, h:0 };
  const onLight=behind(layout,spot,W,H,rtl,hasImg)==="panel"?L.light:light;
  const lg=logoFor(L,onLight); if (!lg||!lg.img) return { w:0, h:0 };
  const m=Math.min(W,H), k=(L.logoSize||1)*scale, maxW=m*.26*k, maxH=m*.1*k;
  let w=maxW, h=w/lg.ratio; if (h>maxH){ h=maxH; w=h*lg.ratio; }
  return { img:lg.img, w, h };
}
/** In the wide frame design the corner on the picture's side lies on the picture itself. */
const onFrame = (layout,spot,W,H,rtl,hasImg) => layout==="frame"&&hasImg&&W>H*1.1&&spot[1]===(rtl?"l":"r");
function drawLogo(g,W,H,L,spot,{alpha=1,layout="full",rtl=false,hasImg=true,scale=1,light=false}={}){
  const { img, w, h }=logoBox(W,H,L,spot,{layout,rtl,hasImg,scale,light}); if (!img) return;
  const e=edgeMargins(W,H,L.edgeSpace), inset=onFrame(layout,spot,W,H,rtl,hasImg)?Math.min(W,H)*.04:0, px=e.x+inset, py=e.y+inset, low=spot[0]==="b"?Math.max(py,lowRoom(W,H,L.lowFree)):py;
  const x=spot[1]==="l"?px:spot[1]==="r"?W-px-w:(W-w)/2, y=spot[0]==="t"?py:H-low-h;
  g.save(); g.globalAlpha=clamp01(alpha); try { g.drawImage(img,x,y,w,h); } catch { /* not ready */ } g.restore();
}

/* ---------- the layouts ----------
   c: { layout, img, fx, fy, overlay, eyebrow, title, text, cta, rtl, logoSpot }
   a: animation state, 1 = finished: { img (scale), imgDx, imgAlpha, panel, title, text, cta, logo } */
const DONE = { img:1, imgDx:0, imgAlpha:1, panel:1, title:1, text:1, cta:1, logo:1, prog:1 };
function drawCard(g,W,H,c,L,a=DONE){
  a={...DONE,...a};
  const m=Math.min(W,H), M=m*.075, { x:X, y:Y }=edgeMargins(W,H,L.edgeSpace), rtl=!!c.rtl, img=c.img, wide=W>H*1.1;
  const to=a.aimQ>0?{ x:c.aim?c.aim.x:(c.fx??.5), y:c.aim?c.aim.y:(c.fy??.5), q:a.aimQ }:null;
  const pic=(x,y,w,h)=>{ cover(g,img,x,y,w,h,{scale:a.img,fx:clamp01((c.fx??.5)+(a.fxd||0)),fy:clamp01((c.fy??.5)+(a.fyd||0)),dx:a.imgDx*w,dy:(a.imgDy||0)*h,alpha:a.imgAlpha,to}); if (c.overlay) drawOverlay(g,c.overlay,x,y,w,h,rtl);
    if (a.shine>0&&a.shine<1) shine(g,x,y,w,h,a.shine,rtl); };
  const logoTop=(c.logoSpot||"").startsWith("t"), logoBottom=(c.logoSpot||"").startsWith("b"), logoRoom=Math.max(m*.15,logoBox(W,H,L,c.logoSpot,{layout:c.layout,rtl,hasImg:!!img}).h+m*.05);
  const head=Y+(logoTop?logoRoom:0), low=Math.max(Y,lowRoom(W,H,L.lowFree)), foot=low+Math.max(logoBottom?logoRoom:0,c.foot||0), more=(low-Y)/H;   // where words may start and must stop
  let layout=c.layout||"full";
  if (!img&&["full","top","band","split","frame","poster","stripe","plain","reveal","duo","pip"].includes(layout)) layout="bold";
  g.save();
  if (layout==="plain"){ fillBg(g,W,H,L); pic(0,0,W,H); }
  else if (layout==="full"){
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H); scrim(g,0,0,W,H,.3,.86,more);
    words(g,{x:X,y:head,w:W-2*X,h:H-head-foot,W,H},c,L,a,{color:"#ffffff",accent:L.accent,anchor:"bottom",dim:.9});
  }
  else if (layout==="top"){
    /* the whole picture, the title big over its top: white letters over a soft shade, dark ones when that part is light; the text and button, when there are any, at the bottom */
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H);
    const light=lightTop(img,W,H,c.fx,c.fy), LT={ ...L, textY:"auto" }, rest=!!(c.text||c.cta), says=!!(c.title||c.eyebrow);
    if (says&&!light){ const gr=g.createLinearGradient(0,0,0,H*.5); gr.addColorStop(0,"rgba(3,7,18,.6)"); gr.addColorStop(.45,"rgba(3,7,18,.34)"); gr.addColorStop(1,"rgba(3,7,18,0)"); g.fillStyle=gr; g.fillRect(0,0,W,H*.5); }
    if (rest) scrim(g,0,0,W,H,.62,.8,more);
    if (says) words(g,{x:X,y:head,w:W-2*X,h:H*(rest?.36:.44)-(logoTop?logoRoom*.3:0),W,H},{ ...c,text:"",cta:"",bar:false },LT,a,{color:light?"#10131a":"#ffffff",accent:light?"#10131a":L.accent,anchor:"top",big:wide?1.2:1.45});
    if (rest) words(g,{x:X,y:H*.6,w:W-2*X,h:H*.4-foot,W,H},{ ...c,eyebrow:"",title:"",bar:false },LT,a,{color:"#ffffff",accent:L.accent,anchor:"bottom",dim:.92});
  }
  else if (layout==="band"){
    const tw=W-2*X, need=words(g,{x:X,y:0,w:tw,h:H,W,H},c,L,a,{draw:false})+M+foot;
    const bh=Math.max(H*.3,Math.min(H*(.62+more*.6),need)), off=(1-E.out(a.panel))*bh;
    fillBg(g,W,H,L); pic(0,0,W,H-bh+off+2);
    g.fillStyle=L.bg; g.fillRect(0,H-bh+off,W,bh);
    g.fillStyle=L.accent; const sw=W*E.out(a.panel); g.fillRect(rtl?W-sw:0,H-bh+off-m*.012,sw,m*.012);
    words(g,{x:X,y:H-bh+off+M,w:tw,h:bh-M-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle",bar:false});
  }
  else if (layout==="split"){
    fillBg(g,W,H,L);
    if (wide){ const iw=W*.5, ix=rtl?W-iw:0, tx=rtl?0:iw; pic(ix,0,iw,H);
      const pw=(W-iw)*E.out(a.panel); g.fillStyle=L.bg; g.fillRect(rtl?tx+(W-iw)-pw:tx,0,pw,H);
      words(g,{x:rtl?X:tx+M,y:head,w:W-iw-M-X,h:H-head-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
    else { const need=words(g,{x:X,y:0,w:W-2*X,h:H,W,H},c,L,a,{draw:false})+M+foot, ih=H-Math.max(H*.48,Math.min(H*(.64+more*.5),need)); pic(0,0,W,ih); const ph=(H-ih)*E.out(a.panel); g.fillStyle=L.bg; g.fillRect(0,ih,W,ph);
      g.fillStyle=L.accent; g.fillRect(rtl?W-W*E.out(a.panel)*.3:0,ih,W*E.out(a.panel)*.3,m*.012);
      words(g,{x:X,y:ih+M,w:W-2*X,h:H-ih-M-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
  }
  else if (layout==="greeting"){
    /* an occasion: the decoration and the big number (greetingart.js), the words centred under or beside it */
    if (img){ g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H); g.fillStyle="rgba(3,7,18,.66)"; g.fillRect(0,0,W,H); } else fillBg(g,W,H,L);
    const G=img?{...L,bg:"#05070d",text:"#ffffff",light:false}:L, card={...c,bar:false,even:true}, opt={color:G.text,accent:L.accent,align:"center",big:!hasHero({art:c.art||"confetti",big:c.big})?1.75:wide?1.5:1.08,dim:.92}, still=(a.local??99)>=90;
    const lb=logoBox(W,H,L,c.logoSpot,{layout,rtl,hasImg:!!img}), s2=c.logoSpot||"", lx=s2[1]==="l"?X:s2[1]==="r"?W-X-lb.w:(W-lb.w)/2, ly=logoTop?Y:H-low-lb.h;
    const b=greeting(g,W,H,{logo:lb.w?{x:lx,y:ly,w:lb.w,h:lb.h}:null,art:c.art||"confetti",big:c.big||"",count:c.count,line:c.countLine||"",lineFont:s=>fontOf(600,s,rtl?L.arabic:L.display),t:still?null:a.local,x:X,y:head,w:W-2*X,h:H-head-foot,L:G,rtl,font:s=>fontOf(800,s,L.display),need:bx=>words(g,{...bx,W,H},card,L,a,{...opt,draw:false})});
    /* a number that counts up: the words wait until it lands */
    const land=still||!c.big?null:countAt(c.count,c.big,a.local), l=land?a.local-land.land:0; 
    if (l>=0) words(g,{...b,W,H},card,L,land?{ ...a, title:E.out(step(l,.25,.7)), text:E.out(step(l,.55,.7)), cta:E.out(step(l,.8,.6)), local:l }:a,{...opt,anchor:b.top?"top":"middle"});
  }
  else if (layout==="frame"){
    fillBg(g,W,H,L);
    const r=m*.03;
    if (wide){ const iw=W*.5, ix=rtl?X:W-X-iw, iy=Y, ih=H-2*Y;
      g.save(); g.globalAlpha=E.out(a.panel); roundRect(g,ix,iy,iw,ih,r); g.clip(); pic(ix,iy,iw,ih); g.restore();
      words(g,{x:rtl?ix+iw+M:X,y:head,w:W-iw-2*X-M,h:H-head-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
    else { const iy=head, iw=W-2*X, need=words(g,{x:X,y:0,w:iw,h:H,W,H},c,L,a,{draw:false}), ih=Math.max(H*.24,Math.min(H*.5-(logoTop?logoRoom*.5:0),H-iy-M*.7-foot-need));
      g.save(); g.globalAlpha=E.out(a.panel); roundRect(g,X,iy,iw,ih,r); g.clip(); pic(X,iy,iw,ih); g.restore();
      words(g,{x:X,y:iy+ih+M*.7,w:iw,h:H-iy-ih-M*.7-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
  }
  else if (layout==="bold"){
    fillBg(g,W,H,L);
    /* three CMYK bands across the far corner */
    g.save(); const e=E.out(a.panel), bw=m*.05; g.translate(rtl?0:W,H); g.rotate(rtl?Math.PI/4:-Math.PI/4); g.translate(0,(1-e)*m*.5);
    CMYK.forEach((col,i)=>{ g.fillStyle=col; g.fillRect(-W*2,-m*.27+i*bw*1.35,W*4,bw); }); g.restore();
    words(g,{x:X,y:head,w:W-2*X,h:H-head-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle",big:1.3});
  }
  else if (layout==="quote"){
    fillBg(g,W,H,L);
    g.save(); g.fillStyle=L.accent; g.globalAlpha=.9*E.out(a.panel); g.font=fontOf(700,m*.42,"Georgia"); g.textBaseline="top"; g.textAlign=rtl?"right":"left";
    g.fillText(rtl?"”":"“",rtl?W-X:X,Y*.5+(logoTop?logoRoom*.6:0)); g.restore();
    const q={...c,quote:true,title:"",text:c.text||c.title,bar:false};
    const nameLine=c.text&&c.title?c.title:"";
    const quoteTop=Y+m*.23+(logoTop?logoRoom*.4:0), box={x:X,y:quoteTop,w:W-2*X,h:H-quoteTop-foot-(nameLine||c.cta?m*.09+(c.cta?m*.08:0):0),W,H};
    words(g,box,{...q,cta:""},L,a,{color:L.text,accent:L.accent,anchor:"middle"});
    if (nameLine||c.cta) words(g,{x:X,y:box.y+box.h,w:W-2*X,h:m*.09+(c.cta?m*.08:0),W,H},{rtl,eyebrow:"",title:"",text:"",cta:c.cta,bar:false,eyebrowLine:nameLine,...(nameLine?{eyebrow:"— "+nameLine}:{})},L,a,{color:L.text,accent:L.accent,anchor:"top"});
  }
  else if (layout==="poster"){
    /* big title on the colour at the top, the picture in a rounded box below, CMYK stripes along its top edge */
    fillBg(g,W,H,L);
    const top=head, px=X, pw=W-2*X, r=m*.03, bot=foot;
    const need=words(g,{x:X,y:top,w:W-2*X,h:H,W,H},c,L,a,{draw:false,big:1.15});
    const py=Math.max(H*(wide?.45:.4),Math.min(H*.66,H-bot-H*.24,top+need+m*.08)), ph=H-py-bot;
    const e=E.out(a.panel);
    g.save(); g.globalAlpha=e; roundRect(g,px,py+(1-e)*m*.05,pw,ph,r); g.clip(); pic(px,py+(1-e)*m*.05,pw,ph); g.restore();
    const sw=pw*.36*e, sh=m*.014, ins=m*.035; CMYK.forEach((col,i)=>{ const w2=sw*(1-i*.18); g.fillStyle=col; g.fillRect(rtl?px+pw-ins-w2:px+ins,py+ins+i*sh*1.6,w2,sh); });
    words(g,{x:X,y:top,w:W-2*X,h:py-top-m*.05,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle",big:1.15});
  }
  else if (layout==="stripe"){
    /* the picture fills it; a slanted colour panel comes in from the bottom (or the side on wide pictures) with three CMYK stripes on its edge */
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H);
    const e=E.out(a.panel), k=m*.22, tall=wide?0:Math.max(H*.46,Math.min(H*(.64+more*.5),words(g,{x:X,y:0,w:W-2*X,h:H,W,H},c,L,a,{draw:false})+m*.12+foot));
    g.save(); if (rtl){ g.translate(W,0); g.scale(-1,1); }
    if (wide){ const pw=W*.55*e, x0=W-pw;
      g.fillStyle=L.bg; g.beginPath(); g.moveTo(x0+k,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(x0-k*.2,H); g.closePath(); g.fill();
      CMYK.forEach((col,i)=>{ const o=m*(.02+i*.024); g.fillStyle=col; g.beginPath(); g.moveTo(x0+k-o,0); g.lineTo(x0+k-o+m*.016,0); g.lineTo(x0-k*.2-o+m*.016,H); g.lineTo(x0-k*.2-o,H); g.closePath(); g.fill(); }); }
    else { const ph=tall*e, y0=H-ph;
      g.fillStyle=L.bg; g.beginPath(); g.moveTo(0,y0+k*.5); g.lineTo(W,y0-k*.2); g.lineTo(W,H); g.lineTo(0,H); g.closePath(); g.fill();
      CMYK.forEach((col,i)=>{ const o=m*(.02+i*.024); g.fillStyle=col; g.beginPath(); g.moveTo(0,y0+k*.5-o); g.lineTo(W,y0-k*.2-o); g.lineTo(W,y0-k*.2-o+m*.016); g.lineTo(0,y0+k*.5-o+m*.016); g.closePath(); g.fill(); }); }
    g.restore();
    if (wide){ const inner=W*.45+m*.27; words(g,{x:rtl?X:inner,y:head,w:W-inner-X,h:H-head-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
    else { const y0=H-tall+m*.12; words(g,{x:X,y:y0,w:W-2*X,h:H-y0-foot,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
  }
  else if (layout==="steps"){
    /* every step's title in a list; done ones dim with a tick, this one lit in the accent, the next ones faint */
    if (img){ g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H); g.fillStyle="rgba(3,7,18,.72)"; g.fillRect(0,0,W,H); } else fillBg(g,W,H,L);
    const onPhoto=!!img, col=onPhoto?"#ffffff":L.text, fam=rtl?L.arabic:L.display, famB=rtl?L.arabic:L.body;
    const steps=c.steps||[], cur=Math.max(0,Math.min(steps.length-1,c.cur||0)), win=7, first=Math.max(0,Math.min(cur-3,steps.length-win)), shown=steps.slice(first,first+win);
    let y=head;
    g.save(); g.textBaseline="top"; g.direction=rtl?"rtl":"ltr"; g.textAlign=rtl?"right":"left";
    if (c.stepsTitle){ const ft=fitText(g,c.stepsTitle,{maxW:W-2*X,size:m*.06,min:m*.04,lines:2,weight:700,fam}); g.font=fontOf(700,ft.size,fam); g.fillStyle=col;
      ft.lines.forEach((ln,j)=>g.fillText(ln,rtl?W-X:X,y+j*ft.size*1.15)); y+=ft.lines.length*ft.size*1.15+m*.02;
      g.fillStyle=L.accent; g.fillRect(rtl?W-X-m*.11:X,y,m*.11,m*.008); y+=m*.05; }
    const listW=wide?W*.5-X:W-2*X, bottom=H-foot, room=(c.text&&!wide?(bottom-y)*.62:bottom-y);
    const rowH=Math.min(m*(wide?.1:.15),room/Math.max(1,shown.length)), num=rowH*.62;
    if (!c.text||wide) y+=Math.max(0,(room-rowH*shown.length)/2);
    if (c.stepLine!==false&&shown.length>1){
      /* a line joins the numbers: done steps are joined in the accent, the line to this step draws in as it lights up */
      const lx=rtl?W-X-num/2:X+num/2, cyOf=j=>y+j*rowH+rowH*.4;
      g.save(); g.lineWidth=Math.max(2,m*.005); g.lineCap="round";
      for (let j=0;j<shown.length-1;j++){ const i=first+j+1, y1=cyOf(j)+num/2+m*.006, y2=cyOf(j+1)-num/2-m*.006; if (y2<=y1) continue;
        g.globalAlpha=.28; g.strokeStyle=onPhoto?"#ffffff":L.text; g.beginPath(); g.moveTo(lx,y1); g.lineTo(lx,y2); g.stroke();
        const q=i<cur?1:i===cur?E.inOut(a.panel):0;
        if (q>0){ g.globalAlpha=1; g.strokeStyle=L.accent; g.beginPath(); g.moveTo(lx,y1); g.lineTo(lx,y1+(y2-y1)*q); g.stroke(); } }
      g.restore(); }
    shown.forEach((st,j)=>{ const i=first+j, state=i<cur?"done":i===cur?"now":"next", ry=y+j*rowH, cx=rtl?W-X-num/2:X+num/2;
      g.globalAlpha=state==="next"?.35:state==="done"?.6:1;
      if (state==="now"){ const q=clamp01(a.title); g.fillStyle=rgba(L.accent,.18*q); roundRect(g,rtl?W-X-listW:X-num*.2,ry-rowH*.08,listW+num*.2,rowH*.96,rowH*.3); g.fill(); }
      g.beginPath(); g.arc(cx,ry+rowH*.4,num/2,0,Math.PI*2); g.fillStyle=state==="next"?"rgba(255,255,255,0)":L.accent; g.fill(); g.lineWidth=Math.max(1,m*.003); g.strokeStyle=L.accent; g.stroke();
      g.fillStyle=state==="next"?col:L.onAccent; g.textAlign="center"; g.font=fontOf(700,num*.5,famB); g.fillText(state==="done"?"✓":String(i+1),cx,ry+rowH*.4-num*.27);
      g.textAlign=rtl?"right":"left"; const tx0=rtl?W-X-num*1.35:X+num*1.35;
      const ft=fitText(g,st.title||"",{maxW:listW-num*1.5,size:rowH*.42,min:rowH*.28,lines:1,weight:state==="now"?700:500,fam}); g.font=fontOf(ft.weight,ft.size,fam);
      g.fillStyle=state==="now"?(onPhoto||!L.light?"#ffffff":L.text):col; g.fillText(ft.lines[0]||"",tx0,ry+rowH*.4-ft.size*.6); });
    g.globalAlpha=1; g.restore();
    if (c.text){ const tb=wide?{x:rtl?X:W*.54,y:head,w:W*.46-X,h:H-head-foot,W,H}
        :{x:X,y:y+shown.length*rowH+m*.04,w:W-2*X,h:H-(y+shown.length*rowH+m*.04)-foot,W,H};
      words(g,tb,{rtl,eyebrow:"",title:"",text:c.text,cta:"",bar:false},L,a,{color:col,accent:L.accent,anchor:wide?"middle":"top",dim:.92,big:1.15}); }
  }
  else if (layout==="spotlight"){
    /* a soft glow in the accent, the picture in a rounded frame growing in, CMYK stripes on its corner, words below */
    fillBg(g,W,H,L);
    const e=E.out(a.panel), top=head, bot=foot, r=m*.035;
    const need=words(g,{x:X,y:0,w:wide?W*.42:W-2*X,h:H,W,H},c,L,a,{draw:false,big:1.05});
    const box=wide?{x:rtl?W-X-W*.5:X,y:top,w:W*.5,h:H-top-bot}:{x:X,y:top,w:W-2*X,h:Math.max(H*.24,H-top-bot-need-m*.08)};
    const cx=box.x+box.w/2, cy=box.y+box.h/2;
    const glow=g.createRadialGradient(cx,cy,0,cx,cy,Math.max(box.w,box.h)*.75); glow.addColorStop(0,rgba(L.accent,.35*e)); glow.addColorStop(1,rgba(L.accent,0));
    g.fillStyle=glow; g.fillRect(0,0,W,H);
    const k=.86+.14*E.back(a.panel);
    g.save(); g.translate(cx,cy); g.scale(k,k); g.translate(-cx,-cy); g.globalAlpha=clamp01(e*1.4);
    g.shadowColor="rgba(0,0,0,.35)"; g.shadowBlur=m*.05; g.shadowOffsetY=m*.015; roundRect(g,box.x,box.y,box.w,box.h,r); g.fillStyle=L.bg2||L.bg; g.fill(); g.shadowColor="transparent";
    roundRect(g,box.x,box.y,box.w,box.h,r); g.clip(); pic(box.x,box.y,box.w,box.h);
    const sw=box.w*.34, sh=m*.014, ins=m*.035; CMYK.forEach((col,i)=>{ const w2=sw*(1-i*.18); g.fillStyle=col; g.fillRect(rtl?box.x+ins:box.x+box.w-ins-w2,box.y+box.h-ins-(3-i)*sh*1.6,w2,sh); });
    g.restore();
    const wb=wide?{x:rtl?X:box.x+box.w+M,y:top,w:W-box.w-2*X-M,h:H-top-bot}:{x:X,y:box.y+box.h+m*.05,w:W-2*X,h:H-box.y-box.h-m*.05-bot};
    words(g,{...wb,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:wide?"middle":"top",big:1.05});
  }
  else if (layout==="reveal"){
    /* the "after" picture fills it; the "before" picture covers it and a line wipes across between them */
    const after=c.after||img, q=c.after?E.inOut(step(a.prog,.22,.5)):0;
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H);
    cover(g,after,0,0,W,H,{scale:a.img,fx:c.afx??.5,fy:c.afy??.5}); if (c.afterOverlay) drawOverlay(g,c.afterOverlay,0,0,W,H,rtl);
    const xd=rtl?W*q:W*(1-q);                                   // the line: the before picture is on the reading-start side
    if (q<1){ g.save(); g.beginPath(); if (rtl) g.rect(xd,0,W-xd,H); else g.rect(0,0,xd,H); g.clip(); pic(0,0,W,H); g.restore(); }
    if (c.after&&q>0&&q<1){ g.save(); g.fillStyle="#ffffff"; g.fillRect(xd-m*.004,0,m*.008,H);
      const hy=H*.42, hr=m*.045; g.beginPath(); g.arc(xd,hy,hr,0,Math.PI*2); g.fillStyle=L.accent; g.fill();
      g.fillStyle=L.onAccent; g.font=fontOf(700,hr*.9,L.body); g.textAlign="center"; g.textBaseline="middle"; g.fillText("‹ ›",xd,hy); g.restore(); }
    scrim(g,0,0,W,H,.45,.85,more);
    /* labels: before (fading out as it goes) and after (fading in) */
    const lab=(text,side,alpha)=>{ if (!text||alpha<=0) return; g.save(); g.globalAlpha=clamp01(alpha); g.font=fontOf(700,m*.032,rtl?L.arabic:L.body); g.textBaseline="middle"; g.direction=rtl?"rtl":"ltr";
      const tw=g.measureText(text).width, ph=m*.065, pw=tw+m*.06, y=head, x=side==="start"?(rtl?W-X-pw:X):(rtl?X:W-X-pw);
      g.fillStyle=side==="start"?"rgba(3,7,18,.7)":L.accent; roundRect(g,x,y,pw,ph,ph/2); g.fill(); g.fillStyle=side==="start"?"#ffffff":L.onAccent; g.textAlign="center"; g.fillText(text,x+pw/2,y+ph/2); g.restore(); };
    if (c.after){ lab(c.beforeLabel,"start",a.title*(1-step(q,.6,.4))); lab(c.afterLabel,"end",step(q,.1,.4)); }
    words(g,{x:X,y:head+m*.1,w:W-2*X,h:H-head-m*.1-foot,W,H},c,L,a,{color:"#ffffff",accent:L.accent,anchor:"bottom",dim:.9});
  }
  else if (layout==="offer"){
    /* the picture behind (or the colour), CMYK bands across a corner, the badge over a big title, the end date in a
       turning stamp, and the button */
    if (img){ g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H); g.fillStyle="rgba(3,7,18,.55)"; g.fillRect(0,0,W,H); scrim(g,0,0,W,H,.2,.7,more); } else fillBg(g,W,H,L);
    const e=E.out(a.panel), bw=m*.045, col=img||!L.light?"#ffffff":L.text;
    g.save(); g.translate(rtl?W:0,0); g.rotate(rtl?Math.PI/4:-Math.PI/4); g.translate(0,-(1-e)*m*.4);
    CMYK.forEach((cc,i)=>{ g.fillStyle=cc; g.fillRect(-W*2,m*.2+i*bw*1.35,W*4,bw); }); g.restore();
    const sr=m*.13, logoSide=(c.logoSpot||"")[1], stampRight=rtl?logoSide==="r":logoSide!=="r";
    let stampY=Y+(logoTop&&((c.logoSpot||"")[1]==="c")?logoRoom:0);
    if (c.ends){ const sx=stampRight?W-X-sr:X+sr, sy=stampY+sr, k=E.back(step(a.panel,.15,.9));
      g.save(); g.translate(sx,sy); g.scale(k,k); g.rotate((rtl?1:-1)*.12);
      g.beginPath(); g.arc(0,0,sr,0,Math.PI*2); g.fillStyle=L.accent; g.fill();
      g.lineWidth=m*.006; g.strokeStyle=L.onAccent; g.setLineDash([m*.012,m*.01]); g.lineDashOffset=-(a.prog||0)*m*.3; g.beginPath(); g.arc(0,0,sr*.86,0,Math.PI*2); g.stroke(); g.setLineDash([]);
      g.fillStyle=L.onAccent; g.textAlign="center"; g.textBaseline="middle"; g.direction=rtl?"rtl":"ltr";
      const f1=fitText(g,c.endsLabel||"",{maxW:sr*1.4,size:sr*.26,min:sr*.16,lines:1,weight:600,fam:rtl?L.arabic:L.body}); g.font=fontOf(600,f1.size,f1.fam); if (c.endsLabel) g.fillText(f1.lines[0]||"",0,-sr*.3);
      const f2=fitText(g,c.ends,{maxW:sr*1.5,size:sr*.42,min:sr*.2,lines:1,weight:800,fam:rtl?L.arabic:L.display}); g.font=fontOf(800,f2.size,f2.fam); g.fillText(f2.lines[0]||"",0,sr*.12);
      g.restore(); }
    const top=Math.max(head,c.ends?stampY+sr*2+m*.04:0);
    const card={...c,eyebrow:"",bar:false};
    const h0=words(g,{x:X,y:top,w:W-2*X,h:H,W,H},card,L,a,{draw:false,big:1.3}), badgeH=c.badge?m*.075:0;
    const bottom=H-foot, y0=Math.max(top+badgeH,bottom-h0-(wide?0:m*.06));
    if (c.badge){ const pulse=1+.035*Math.sin((a.prog||0)*Math.PI*6); g.save(); g.globalAlpha=clamp01(a.title*1.5); g.font=fontOf(800,m*.034,rtl?L.arabic:L.body); g.direction=rtl?"rtl":"ltr";
      const lbl=rtl?c.badge:c.badge.toUpperCase(), tw=g.measureText(lbl).width, ph=m*.064, pw=tw+m*.06, bx=rtl?W-X-pw:X, by=y0-badgeH;
      g.translate(bx+pw/2,by+ph/2); g.scale(pulse,pulse); g.rotate((rtl?1:-1)*.03); g.fillStyle="#ffffff"; roundRect(g,-pw/2,-ph/2,pw,ph,m*.01); g.fill();
      g.fillStyle="#0b1630"; g.textAlign="center"; g.textBaseline="middle"; g.fillText(lbl,0,0); g.restore(); }
    words(g,{x:X,y:y0,w:W-2*X,h:bottom-y0,W,H},card,L,a,{color:col,accent:L.accent,anchor:"top",big:1.3,dim:.92});
  }
  else if (layout==="duo"){
    /* split screen: two pictures side by side (stacked on tall videos); the second slides in and a line grows between them */
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H);
    const two=c.after||img, e=E.out(a.panel), gap=m*.012, two2=(x,y,w,h)=>{ cover(g,two,x,y,w,h,{scale:1.04+.06*(a.prog||0),fx:c.after?c.afx??.5:c.fx??.5,fy:c.after?c.afy??.5:c.fy??.5,alpha:clamp01(e*1.6)}); if (c.after&&c.afterOverlay) drawOverlay(g,c.afterOverlay,x,y,w,h,rtl); };
    if (wide){ const hw=(W-gap)/2, first=rtl?W-hw:0, second=rtl?0:W-hw, off=(1-e)*hw*(rtl?-1:1);
      pic(first,0,hw,H); two2(second+off,0,hw,H);
      g.fillStyle=L.accent; g.fillRect(W/2-gap/2,H*(1-e)/2,gap,H*e); }
    else { const hh=(H-gap)/2; pic(0,0,W,hh); two2(0,H-hh+(1-e)*hh,W,hh);
      g.fillStyle=L.accent; const lw=W*e; g.fillRect(rtl?W-lw:0,H/2-gap/2,lw,gap); }
    scrim(g,0,0,W,H,.4,.88,more);
    words(g,{x:X,y:head,w:W-2*X,h:H-head-foot,W,H},c,L,a,{color:"#ffffff",accent:L.accent,anchor:"bottom",dim:.9});
  }
  else if (layout==="pip"){
    /* picture in picture: the big picture fills it; the small one pops in, framed, in a top corner away from the logo */
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H); scrim(g,0,0,W,H,.3,.86,more);
    let wordsTop=head;
    if (c.after){
      const pw=wide?W*.3:W*.46, ph=Math.min(pw*(wide?.68:1.15),H*.36), ls=(c.logoSpot||"")[1], side=ls==="r"?"l":ls==="l"?"r":(rtl?"l":"r");
      const px=side==="r"?W-X-pw:X, py=Y+(logoTop&&ls==="c"?logoRoom:0), k=.55+.45*E.back(a.panel), bd=m*.008, r=m*.022;
      g.save(); g.globalAlpha=clamp01(a.panel*1.8); g.translate(px+pw/2,py+ph/2); g.scale(k,k); g.rotate((1-E.out(a.panel))*(side==="r"?.1:-.1)); g.translate(-pw/2,-ph/2);
      g.shadowColor="rgba(0,0,0,.45)"; g.shadowBlur=m*.04; g.shadowOffsetY=m*.012; g.fillStyle="#ffffff"; roundRect(g,-bd,-bd,pw+bd*2,ph+bd*2,r+bd); g.fill(); g.shadowColor="transparent";
      roundRect(g,0,0,pw,ph,r); g.clip(); cover(g,c.after,0,0,pw,ph,{scale:1.03+.05*(a.prog||0),fx:c.afx??.5,fy:c.afy??.5}); if (c.afterOverlay) drawOverlay(g,c.afterOverlay,0,0,pw,ph,rtl);
      g.restore();
      if (!wide) wordsTop=Math.max(wordsTop,py+ph+M*.8);
    }
    words(g,{x:X,y:wordsTop,w:W-2*X,h:H-wordsTop-foot,W,H},c,L,a,{color:"#ffffff",accent:L.accent,anchor:"bottom",dim:.9});
  }
  g.restore();
  if (c.sticker&&c.sticker.on&&c.sticker.text) drawSticker(g,W,H,c.sticker,L,a,rtl);
  if (c.logoSpot&&c.logoSpot!=="none") drawLogo(g,W,H,L,c.logoSpot,{alpha:a.logo,layout,rtl,hasImg:!!img,light:layout==="top"&&c.logoSpot[0]==="t"&&lightTop(img,W,H,c.fx,c.fy)});
}

/* ---------- offer stickers ---------- */
const STICKER_FILL = { yellow:"#ffcb08", magenta:"#ed0677", cyan:"#00aeef", white:"#ffffff" };
/** A sticker (New, Offer, -20%…) that pops onto the slide after half a second and wobbles gently. */
function drawSticker(g,W,H,st,L,a,rtl){
  const m=Math.min(W,H), { x:X, y:Y }=edgeMargins(W,H,L.edgeSpace), r=m*.11*(st.size||1), spot=st.spot||"tr", fill=STICKER_FILL[st.colour]||L.accent, ink=isLightHex(fill)?"#0b1630":"#ffffff";
  const local=a.local??99, k=E.back(step(local,.5,.55)); if (k<=0) return;
  const wob=st.spin===false?0:Math.sin(local*2.4)*.07, fam=rtl?L.arabic:L.display;
  const right=spot[1]==="r", row=spot[0];
  g.save();
  if (st.shape==="ribbon"&&row!=="m"&&!(row==="b"&&lowRoom(W,H,L.lowFree))){   // a band across a bottom corner would sit where a tall video stays free: a round sticker above it instead
    /* a band across the corner */
    const bw=m*.62, bh=m*.085*(st.size||1);
    g.translate(right?W:0,row==="t"?0:H); g.rotate((right?1:-1)*(row==="t"?1:-1)*Math.PI/4); g.scale(1,k);
    const cy=(row==="t"?1:-1)*m*.16; g.fillStyle=fill; g.shadowColor="rgba(0,0,0,.3)"; g.shadowBlur=m*.02; g.fillRect(-bw/2,cy-bh/2,bw,bh); g.shadowColor="transparent";
    g.fillStyle=ink; g.textAlign="center"; g.textBaseline="middle"; g.direction=rtl?"rtl":"ltr";
    const ft=fitText(g,rtl?st.text:st.text.toUpperCase(),{maxW:bw*.5,size:bh*.55,min:bh*.3,lines:1,weight:800,fam}); g.font=fontOf(800,ft.size,fam); g.fillText(ft.lines[0]||"",0,cy+bh*.03);
    g.restore(); return;
  }
  const x=right?W-X-r:X+r, y=row==="t"?Y+r+m*.02:row==="m"?H*.42:H-Math.max(Y+m*.14,lowRoom(W,H,L.lowFree))-r;
  g.translate(x,y); g.rotate((right?.18:-.18)+wob); g.scale(k,k);
  g.shadowColor="rgba(0,0,0,.32)"; g.shadowBlur=m*.025; g.shadowOffsetY=m*.008; g.fillStyle=fill;
  if (st.shape==="burst"){ const n=16; g.beginPath(); for (let i=0;i<n*2;i++){ const rr=i%2?r*.8:r, an=i*Math.PI/n; g.lineTo(Math.cos(an)*rr,Math.sin(an)*rr); } g.closePath(); g.fill(); }
  else if (st.shape==="tag"){ const w=r*2.3, h=r*1.15; g.beginPath(); g.moveTo(-w/2+h*.35,-h/2); g.lineTo(w/2,-h/2); g.lineTo(w/2,h/2); g.lineTo(-w/2+h*.35,h/2); g.lineTo(-w/2,0); g.closePath(); g.fill();
    g.shadowColor="transparent"; g.fillStyle=ink; g.globalAlpha=.85; g.beginPath(); g.arc(-w/2+h*.32,0,h*.09,0,Math.PI*2); g.fill(); g.globalAlpha=1; g.translate(h*.12,0); }
  else { g.beginPath(); g.arc(0,0,r,0,Math.PI*2); g.fill(); g.shadowColor="transparent"; g.strokeStyle=ink; g.globalAlpha=.6; g.lineWidth=m*.004; g.setLineDash([m*.01,m*.008]); g.beginPath(); g.arc(0,0,r*.84,0,Math.PI*2); g.stroke(); g.setLineDash([]); g.globalAlpha=1; }
  g.shadowColor="transparent"; g.fillStyle=ink; g.textAlign="center"; g.textBaseline="middle"; g.direction=rtl?"rtl":"ltr";
  const maxW=st.shape==="tag"?r*1.6:r*1.3, ft=fitText(g,st.text,{maxW,size:r*.5,min:r*.2,lines:2,weight:800,fam});
  g.font=fontOf(800,ft.size,fam); ft.lines.forEach((ln,j)=>g.fillText(ln,0,(j-(ft.lines.length-1)/2)*ft.size*1.05+ft.size*.04));
  g.restore();
}

/* ---------- logo opening animations ---------- */
function drawIntro(g,W,H,R,local,dur){
  const L=R.look, m=Math.min(W,H), rtl=R.rtl;
  fillBg(g,W,H,L);
  const lg=logoFor(L,L.light); const kind=R.logoAnim, A=Math.min(1.8,dur*.7), p=step(local,.1,A);
  const maxW=(W>H?m*.62:m*.7)*Math.min(1.4,L.logoSize||1), maxH=m*.34;
  let w=maxW, h=lg?w/lg.ratio:0; if (h>maxH){ h=maxH; w=h*(lg?lg.ratio:1); }
  const line=R.intro&&R.intro.line, lineH=line?m*.05:0;
  const x=(W-w)/2, y=(H-h)/2-lineH*.6;
  if (kind==="stripes"){ g.save(); stripes(g,W,H,E.inOut(step(local,0,A*.75)),{width:.22}); g.restore(); }
  /* count down: the numbers first (about 0.6 s each, in the first 60% of the opening), then the logo grows in */
  const n=Math.max(1,Math.min(9,Math.round(R.count||3))), cd=kind==="countdown"?Math.min(n*.6,dur*.6):0;
  if (kind==="countdown"&&local<cd){
    const per=cd/n, i=Math.min(n-1,Math.floor(local/per)), q=(local-i*per)/per, num=String(n-i);
    g.save(); g.translate(W/2,H/2);
    g.lineWidth=m*.018; g.strokeStyle=rgba(L.text,.18); g.beginPath(); g.arc(0,0,m*.3,0,Math.PI*2); g.stroke();
    g.strokeStyle=L.accent; g.lineCap="round"; g.beginPath(); g.arc(0,0,m*.3,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-q)*(rtl?-1:1),rtl); g.stroke();
    const k=1.25-.25*E.out(Math.min(1,q*3)); g.scale(k,k); g.globalAlpha=1-step(q,.75,.25);
    g.fillStyle=L.text; g.font=fontOf(800,m*.34,L.display); g.textAlign="center"; g.textBaseline="middle"; g.fillText(num,0,m*.01);
    g.restore(); return;
  }
  if (lg&&lg.img){
    g.save();
    if (kind==="countdown"){ const q=step(local,cd,Math.min(1,Math.max(.3,dur-cd))); const k=.82+.18*E.back(q); g.globalAlpha=E.out(q); g.translate(W/2,y+h/2); g.scale(k,k); g.drawImage(lg.img,-w/2,-h/2,w,h); }
    else if (kind==="grow"){ const k=.82+.18*E.back(p); g.globalAlpha=E.out(p); g.translate(W/2,y+h/2); g.scale(k,k); g.drawImage(lg.img,-w/2,-h/2,w,h); }
    else if (kind==="wipe"){ const q=E.inOut(p); g.beginPath(); if (rtl) g.rect(x+w*(1-q),y-2,w*q+2,h+4); else g.rect(x-2,y-2,w*q+2,h+4); g.clip(); g.drawImage(lg.img,x,y,w,h);
      g.restore(); g.save(); if (q<1){ g.fillStyle=L.accent; const lx=rtl?x+w*(1-q):x+w*q; g.fillRect(lx-m*.004,y-h*.1,m*.008,h*1.2); } }
    else if (kind==="stripes"){ const q=step(local,A*.55,A*.45); g.globalAlpha=E.out(q); const k=.94+.06*E.out(q); g.translate(W/2,y+h/2); g.scale(k,k); g.drawImage(lg.img,-w/2,-h/2,w,h); }
    else if (kind==="drop"){ const q=E.bounce(p); g.globalAlpha=clamp01(p*4); g.drawImage(lg.img,x,y-(1-q)*H*.45,w,h); }
    else if (kind==="draw"&&lg.frames&&lg.frames.length){ const f=lg.frames, i=Math.min(f.length-1,Math.floor(p*(f.length-1)+.0001)); g.drawImage(f[i]||lg.img,x,y,w,h); }
    else g.drawImage(lg.img,x,y,w,h);
    g.restore();
  }
  if (line){ const q=step(local,cd+Math.min((dur-cd)*.55,A*.75),.6); g.save(); g.globalAlpha=E.out(q); g.fillStyle=L.text; g.textAlign="center"; g.textBaseline="top"; g.direction=rtl?"rtl":"ltr";
    const ft=fitText(g,line,{maxW:W*.8,size:m*.036,min:m*.024,lines:2,weight:500,fam:rtl?L.arabic:L.body}); g.font=fontOf(ft.weight,ft.size,ft.fam);
    ft.lines.forEach((ln,j)=>g.fillText(ln,W/2,y+h+m*.05+(1-E.out(q))*m*.02+j*ft.size*1.3)); g.restore(); }
}
function drawOutro(g,W,H,R,local,dur){
  const L=R.look, m=Math.min(W,H), o=R.outro, rtl=R.rtl;
  if (o.img){ g.fillStyle="#05070d"; g.fillRect(0,0,W,H); cover(g,o.img,0,0,W,H,{scale:1.04+.04*(local/dur),fx:o.fx,fy:o.fy}); g.fillStyle="rgba(3,7,18,.62)"; g.fillRect(0,0,W,H); }
  else fillBg(g,W,H,L);
  const onPhoto=!!o.img, color=onPhoto?"#ffffff":L.text;
  const lg=o.showLogo?logoFor(L,!onPhoto&&L.light):null;
  let lw=0, lh=0; if (lg&&lg.img){ lw=Math.min(W*.5,m*.5)*Math.min(1.4,L.logoSize||1); lh=lw/lg.ratio; if (lh>m*.2){ lh=m*.2; lw=lh*lg.ratio; } }
  const card={ rtl, title:o.title, text:o.line, eyebrow:"", cta:o.cta||"", bar:true };
  const tH=words(g,{x:edgeMargins(W,H,L.edgeSpace).x,y:0,w:W-2*edgeMargins(W,H,L.edgeSpace).x,h:H,W,H},card,L,DONE,{draw:false,align:"center",big:1.05});
  /* contact lines under the message: phone, WhatsApp, website (numbers always read left to right) */
  const C=o.contact||{}, LBL=rtl?{ phone:"اتصل", whatsapp:"واتساب", web:"" }:{ phone:"Call", whatsapp:"WhatsApp", web:"" };
  const rows=["phone","whatsapp","web"].filter(k=>(C[k]||"").trim()).map(k=>({ k, label:LBL[k], value:C[k].trim() }));
  const rowH=m*.058, cH=rows.length?m*.06+rows.length*rowH:0;
  const block=lh+(lh?m*.07:0)+tH+cH, y0=Math.max(m*.06,Math.min((H-block)/2,H-lowRoom(W,H,L.lowFree)-block));
  if (lg&&lg.img){ const q=E.out(step(local,0,.7)); g.save(); g.globalAlpha=q; g.drawImage(lg.img,(W-lw)/2,y0+(1-q)*m*.03,lw,lh); g.restore(); }
  const a={ panel:E.out(step(local,.3,.8)), title:E.out(step(local,.35,.7)), text:E.out(step(local,.65,.7)), cta:E.out(step(local,.9,.6)) };
  words(g,{x:edgeMargins(W,H,L.edgeSpace).x,y:y0+lh+(lh?m*.07:0),w:W-2*edgeMargins(W,H,L.edgeSpace).x,h:tH,W,H},card,L,{...DONE,...a,ta:R.ta||"fade",local:local-.1},{color,accent:L.accent,align:"center",anchor:"top",big:1.05,dim:.92});
  rows.forEach((row,j)=>{ const q=E.out(step(local,1.1+j*.2,.6)); if (q<=0) return;
    const y=y0+lh+(lh?m*.07:0)+tH+m*.06+j*rowH+(1-q)*m*.02, fs=m*.036;
    g.save(); g.globalAlpha=q; g.textBaseline="middle";
    g.font=fontOf(700,fs,rtl?L.arabic:L.body); g.direction=rtl?"rtl":"ltr"; const lw=row.label?g.measureText(row.label).width+fs*.6:0;
    g.font=fontOf(500,fs,L.body); g.direction="ltr"; const vw=g.measureText(row.value).width, dot=fs*.5, tot=dot+fs*.5+lw+vw;
    let x=W/2-tot/2; const order=rtl?["value","label","dot"]:["dot","label","value"];
    order.forEach(part=>{
      if (part==="dot"){ g.fillStyle=row.k==="whatsapp"?"#25d366":L.accent; g.beginPath(); g.arc(x+dot/2,y+rowH*.4,dot/2,0,Math.PI*2); g.fill(); x+=dot+fs*.5; }
      else if (part==="label"){ if (!row.label) return; g.font=fontOf(700,fs,rtl?L.arabic:L.body); g.direction=rtl?"rtl":"ltr"; g.textAlign="left"; g.fillStyle=L.accent; g.fillText(row.label,x,y+rowH*.4); x+=lw; }
      else { g.font=fontOf(500,fs,L.body); g.direction="ltr"; g.textAlign="left"; g.fillStyle=color; g.fillText(row.value,x,y+rowH*.4); x+=vw+fs*.5; } });
    g.restore(); });
}

/* ---------- one video frame ---------- */
const KB_DIRS=[[1,1],[-1,1],[1,-1],[-1,-1]];
/** The animation state of a slide at local seconds: how it arrives (kind), how the picture moves (motion: see
    maker PIC_MOTIONS) and the text animation (ta). index varies the Ken Burns direction from slide to slide. */
function slideAnim(kind,local,dur,{motion="auto",ta="fade",index=0}={}){
  const p=clamp01(local/Math.max(.1,dur)), a={ imgDx:0, imgAlpha:1,
    panel:E.out(step(local,.05,.8)), title:E.out(step(local,.25,.7)), text:E.out(step(local,.55,.7)), cta:E.out(step(local,.8,.6)), logo:1, prog:p, local, ta };
  if (motion==="kenburns"){ const d=KB_DIRS[index%4]; a.img=1.08+.12*p; a.fxd=d[0]*.3*(p-.5); a.fyd=d[1]*.3*(p-.5); }
  else if (motion==="zoomout"){ a.img=1.2-.16*p; }
  else if (motion==="pan"){ a.img=1.16; a.fxd=(index%2?-1:1)*.7*(p-.5); }
  else if (motion==="parallax"){ a.img=1.14; a.fxd=.5*(p-.5); a.wordsDx=-.05*(p-.5); }
  else if (motion==="shine"){ a.img=1.02+.03*p; a.shine=step(local,.6,Math.min(1.6,dur*.5)); }
  else if (motion==="still"){ a.img=1; }
  else if (motion==="aim"){ const q=E.inOut(p); a.img=1+.45*q; a.aimQ=q; }
  else { a.img=kind==="zoom"?1+.12*p:1.02+.05*p; a.imgDx=kind==="slide"?-.03*p:0; }
  return a;
}
const cardAnim = (R,c,part,local) => slideAnim(c.anim||R.anim,local,part.dur,{ motion:c.motion||R.motion||"auto", ta:c.ta||R.ta||"fade", index:part.index||0 });
function drawPart(g,W,H,R,part,local){
  if (part.type==="intro"){ drawIntro(g,W,H,R,local,part.dur); drawVoiceLine(g,W,H,R,R.intro&&R.intro.vo,local); return; }
  if (part.type==="outro"){ drawOutro(g,W,H,R,local,part.dur); drawVoiceLine(g,W,H,R,R.outro&&R.outro.vo,local); return; }
  const c=R.cards[part.index]; if (!c){ fillBg(g,W,H,R.look); return; }
  drawCard(g,W,H,c,R.look,cardAnim(R,c,part,local));
  if (c.subs&&isVideoEl(c.img)) drawSubs(g,W,H,c,R.look,c.img.currentTime||0);
  drawVoiceLine(g,W,H,R,c.vo,local,!!c.foot);
}
/** How much higher words over the slide's title sit when the bottom of a tall video is kept free. */
const lowShift = (W,H,L) => Math.max(0,lowRoom(W,H,L.lowFree)-edgeMargins(W,H,L.edgeSpace).y);
/** The voiceover's sentence (R.voice = where, look, size, how it arrives; vo = voOf the scene; under = below words that stand in the middle, just above the free part). The lines keep their place while the words arrive. */
function drawVoiceLine(g,W,H,R,vo,local,under=false){
  const V=R.voice; if (!V||!vo||!vo.line) return;
  let left=shownLetters(vo,local,V.reveal); if (!left) return;
  const L=R.look, m=Math.min(W,H), ar=/[\u0600-\u06FF]/.test(vo.line), fam=ar?L.arabic:L.body, M=edgeMargins(W,H,L.edgeSpace);
  const f=fitText(g,vo.line,{maxW:Math.min(W-2*M.x,m*1.35),size:m*(SUB_SCALE[V.size]||SUB_SCALE.m)*1.25,min:m*.03,lines:4,weight:600,fam});
  g.save(); g.font=fontOf(600,f.size,fam); g.textBaseline="middle"; g.direction=ar?"rtl":"ltr"; g.textAlign=ar?"right":"left";
  g.globalAlpha*=clamp01((local-Math.max(0,vo.delay+vo.show))/.25);
  const lh=f.size*(ar?1.6:1.4), pad=f.size*.45, bh=f.lines.length*lh, y0=V.at==="top"?Math.max(M.y*1.9,H*.12):V.at==="middle"?(H-bh)/2:under?H-lowRoom(W,H,L.lowFree)-m*.05-bh:H*(W>H?.63:.74)-lowShift(W,H,L)-bh;   // the lower part stays above the slide title
  f.lines.forEach((ln,i)=>{ if (left<=0) return;
    const now=ln.slice(0,left).trimEnd(); left-=ln.length+1;
    const full=g.measureText(ln).width, w=g.measureText(now).width, x=ar?W/2+full/2:W/2-full/2, y=y0+i*lh+lh/2;
    if (V.look!=="shadow"){ g.fillStyle=V.look==="accent"?(L.accent||"#ffcb08"):"rgba(0,0,0,.72)"; roundRect(g,(ar?x-w:x)-pad,y-lh/2,w+pad*2,lh+.5,f.size*.22); g.fill(); }
    else { g.shadowColor="rgba(0,0,0,.95)"; g.shadowBlur=f.size*.35; g.shadowOffsetY=f.size*.06; }
    g.fillStyle=V.look==="accent"?(L.onAccent||"#0b1630"):"#ffffff"; g.fillText(now,x,y); g.shadowColor="transparent"; });
  g.restore();
}
/** The sentence of a voice over several slides (R.lines: { x, start, end }): drawn once over the whole frame, so it stays still while the pictures change under it. */
function groupLine(g,W,H,R,t){
  const l=(R.lines||[]).find(x=>t>=x.start&&t<x.end); if (!l) return;
  g.save(); g.globalAlpha=clamp01((l.end-t)/.25); drawVoiceLine(g,W,H,R,l.x,t-l.start,l.low); g.restore();
}
/** Spoken-word subtitles of a slide clip (Library → the video → Subtitles from speech), at the clip's own time. */
function drawSubs(g,W,H,c,L,t){
  const S=c.subs, cue=cueAt(S.cues,t), text=cueText(cue,c.rtl?"ar":"en",S.spoken); if (!text) return;
  const m=Math.min(W,H), ar=/[\u0600-\u06FF]/.test(text), fam=ar?L.arabic:L.body, maxW=W*.86;
  const f=fitText(g,text,{maxW,size:m*(SUB_SCALE[S.size]||SUB_SCALE.m)*1.15,min:m*.03,lines:3,weight:600,fam});
  g.save(); g.font=fontOf(600,f.size,fam); g.textAlign="center"; g.textBaseline="middle"; g.direction=ar?"rtl":"ltr";
  const lh=f.size*(ar?1.55:1.32), pad=f.size*.45, bh=f.lines.length*lh, y0=S.at==="top"?H*.1:S.at==="middle"?(H-bh)/2:H*.74-lowShift(W,H,L)-bh; // bottom stays above the slide title
  f.lines.forEach((ln,i)=>{ const y=y0+i*lh+lh/2, w=g.measureText(ln).width;
    if (S.look!=="shadow"){ g.fillStyle=S.look==="accent"?(L.accent||"#ffcb08"):"rgba(0,0,0,.72)"; roundRect(g,W/2-w/2-pad,y-lh/2,w+pad*2,lh,f.size*.25); g.fill(); }
    if (S.look==="shadow"){ g.shadowColor="rgba(0,0,0,.95)"; g.shadowBlur=f.size*.35; g.shadowOffsetY=f.size*.06; }
    g.fillStyle=S.look==="accent"?(L.onAccent||"#0b1630"):"#ffffff"; g.fillText(ln,W/2,y); g.shadowColor="transparent"; });
  g.restore();
}
/* ---------- scene changes ---------- */
/** Scene changes that also lead into the closing message (the others fade into it). */
const OUTRO_CHANGES = new Set(["wipe","stripes","logowipe","logoonly","circle","diagonal","blinds","doors","glitch","leak","burn","whip","page","cube","flip","push","depth"]);
/** How long each scene change takes (seconds), never more than a third of the slide. */
const CHANGE_TIME = { cube:.9, flip:.9, push:.7, depth:.9, logoonly:1.1, wipe:.9, zoomthrough:.9, logowipe:1.1, page:.9, doors:.8, leak:1, burn:1, whip:.5, glitch:.55, blinds:.8, circle:.8, diagonal:.75 };
/** A number from 0 to 1 that is always the same for the same n (so a glitch looks the same in every recording). */
const noise = n => { const x=Math.sin(n*12.9898+78.233)*43758.5453; return x-Math.floor(x); };
const SNAPS = new WeakMap();
/** Draws a part on a spare canvas the size of the video (one per R and slot), for changes that move whole frames. */
function snapPart(R,slot,part,local){
  let box=SNAPS.get(R); if (!box){ box={}; SNAPS.set(R,box); }
  let c=box[slot]; if (!c){ c=typeof document!=="undefined"?document.createElement("canvas"):new OffscreenCanvas(R.w,R.h); c.width=R.w; c.height=R.h; box[slot]=c; }
  const g=c.getContext("2d"); g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.globalCompositeOperation="source-over"; g.filter="none"; g.clearRect(0,0,R.w,R.h);
  drawPart(g,R.w,R.h,R,part,local); return c;
}
/** The logo flash in the middle of the logo wipe: white logo, fading in and out around the moment the stripes cover the screen. */
function logoFlash(g,W,H,L,q){
  const al=1-Math.abs(q-.5)/.14; if (al<=0) return; const lg=L.logoWhite||L.logoFixed||L.logoColour; if (!lg||!lg.img) return;
  const m=Math.min(W,H); let w=m*.42*Math.min(1.4,L.logoSize||1), h=w/lg.ratio; if (h>m*.2){ h=m*.2; w=h*lg.ratio; }
  const k=.92+.08*clamp01(al); g.save(); g.globalAlpha=clamp01(al); g.translate(W/2,H/2); g.scale(k,k); try { g.drawImage(lg.img,-w/2,-h/2,w,h); } catch { /* not ready */ } g.restore();
}
/** Draws the new part over the old one, q 0→1 through the change. The old part is already on the canvas. */
function drawChange(g,W,H,R,kind,prev,part,local,q){
  const m=Math.min(W,H), rtl=R.rtl, L=R.look, mir=x=>rtl?W-x:x, now=()=>drawPart(g,W,H,R,part,local);
  if (kind==="circle"){
    const e=E.inOut(q), r=Math.max(.5,Math.hypot(W,H)/2*e);
    g.save(); g.beginPath(); g.arc(W/2,H/2,r,0,Math.PI*2); g.clip(); now(); g.restore();
    if (e<1){ g.lineWidth=m*.012; g.strokeStyle=L.accent; g.beginPath(); g.arc(W/2,H/2,r,0,Math.PI*2); g.stroke(); }
  }
  else if (kind==="diagonal"){
    /* a straight edge sweeps from the top corner on the reading-start side to the far bottom corner */
    const d=E.inOut(q)*(W+H);
    g.save(); g.beginPath(); g.moveTo(mir(0),0); g.lineTo(mir(d),0); g.lineTo(mir(0),d); g.closePath(); g.clip(); now(); g.restore();
    if (q<1){ g.lineWidth=m*.012; g.strokeStyle=L.accent; g.beginPath(); g.moveTo(mir(d),0); g.lineTo(mir(0),d); g.stroke(); }
  }
  else if (kind==="blinds"){
    /* slats open one after another in reading order */
    const n=W>H?10:7, sw=W/n, e=E.inOut(q);
    g.save(); g.beginPath();
    for (let i=0;i<n;i++){ const w=sw*clamp01(e*1.7-i/n*.7); if (w>0) g.rect(mir(i*sw)-(rtl?w:0),0,w+.5,H); }
    g.clip(); now(); g.restore();
  }
  else if (kind==="doors"){
    /* the old slide splits down the middle and both halves swing open over the new one */
    const old=snapPart(R,"a",prev,prev.dur), off=E.inOut(q)*W/2;
    now();
    g.save(); g.shadowColor="rgba(0,0,0,.5)"; g.shadowBlur=m*.05;
    g.drawImage(old,0,0,W/2,H,-off,0,W/2,H); g.drawImage(old,W/2,0,W/2,H,W/2+off,0,W/2,H); g.restore();
  }
  else if (kind==="logowipe"){
    /* the D's three CMYK stripes grow across until they fill the screen (the logo flashes there), then slide away to show the new slide */
    const k=H*.28, cover=E.inOut(clamp01(q/.5)), open=E.inOut(clamp01((q-.5)/.5));
    if (q>=.5) now();
    g.save(); if (rtl){ g.translate(W,0); g.scale(-1,1); }
    /* three slanted bands, side by side when the screen is covered: each slides in from the start side, then on out */
    const bw=(W+2*k)/3;
    CMYK.forEach((col,i)=>{
      const home=-k+i*bw, x=q<.5?home-(1-clamp01(cover*1.5-(2-i)*.25))*(home+bw+k*2):home+clamp01(open*1.5-(2-i)*.25)*(W+k*2-home);
      if (x>=W+k||x+bw<=-k) return;
      g.fillStyle=col; g.beginPath(); g.moveTo(x+k,0); g.lineTo(x+bw+k+1,0); g.lineTo(x+bw+1,H); g.lineTo(x,H); g.closePath(); g.fill(); });
    g.restore();
    logoFlash(g,W,H,L,q);
  }
  else if (kind==="logoonly"){
    /* clean brand change: the slide fades to your background colour, the logo grows in the middle, then it fades onto the new slide */
    const close=E.inOut(clamp01(q/.45)), open=E.inOut(clamp01((q-.55)/.45));
    if (q>=.5) now();
    const k=q<.5?close:1-open;
    if (k>0){ g.save(); g.globalAlpha=k; const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,L.bg); gr.addColorStop(1,L.bg2||L.bg); g.fillStyle=gr; g.fillRect(0,0,W,H); g.restore(); }
    const lg=logoFor(L,L.light);
    if (lg&&lg.img){ const al=q<.5?E.out(clamp01((q-.2)/.3)):1-E.out(clamp01((q-.62)/.25)); if (al>0){
      let w=m*.5*Math.min(1.4,L.logoSize||1), hh=w/lg.ratio; if (hh>m*.22){ hh=m*.22; w=hh*lg.ratio; }
      const sc=q<.5?.85+.15*E.back(clamp01((q-.2)/.3)):1+.08*clamp01((q-.5)/.25);
      g.save(); g.globalAlpha=clamp01(al); g.translate(W/2,H/2); g.scale(sc,sc); try { g.drawImage(lg.img,-w/2,-hh/2,w,hh); } catch { /* not ready */ } g.restore(); } }
  }
  else if (kind==="glitch"){
    /* bands of the picture jump sideways with cyan and magenta flashes; the old slide breaks up, the new one settles */
    const src=q<.5?snapPart(R,"a",prev,prev.dur):snapPart(R,"b",part,local), amt=1-Math.abs(q*2-1), fr=Math.floor(q*16);
    g.drawImage(src,(noise(fr)-.5)*W*.03*amt,0);
    for (let i=0;i<9;i++){ if (noise(fr*31+i)<.35) continue;
      const y=noise(fr*17+i*7)*H, bh=H*(.015+noise(fr*13+i*3)*.07), dx=(noise(fr*7+i*11)-.5)*W*.22*amt;
      try { g.drawImage(src,0,y,W,Math.min(bh,H-y),dx,y,W,Math.min(bh,H-y)); } catch { /* outside */ } }
    g.save(); g.globalCompositeOperation="screen";
    for (let i=0;i<3;i++){ g.globalAlpha=.45*amt*noise(fr*5+i); g.fillStyle=i%2?"#ed0677":"#00aeef"; g.fillRect(0,noise(fr*3+i*19)*H,W,H*.012+noise(fr+i)*H*.03); }
    g.restore();
  }
  else if (kind==="leak"){
    /* the new slide fades in while warm light washes across */
    g.save(); g.globalAlpha=E.inOut(q); now(); g.restore();
    const k=Math.sin(Math.PI*q);
    g.save(); g.globalCompositeOperation="screen";
    [["255,140,40",-.25+1.4*q,.3,.75],["255,60,120",1.2-1.35*q,.78,.6],["255,214,90",.5,-.2+1.4*q,.5]].forEach(([c,x,y,r])=>{
      const cx=mir(x*W), cy=y*H, rr=r*m*1.5, gr=g.createRadialGradient(cx,cy,0,cx,cy,rr);
      gr.addColorStop(0,`rgba(${c},${(.85*k).toFixed(3)})`); gr.addColorStop(1,`rgba(${c},0)`); g.fillStyle=gr; g.fillRect(0,0,W,H); });
    g.restore();
  }
  else if (kind==="burn"){
    /* film burn: hot light blooms from a corner, almost white at its peak, and the new slide shows as it cools */
    g.save(); g.globalAlpha=E.inOut(step(q,.35,.4)); now(); g.restore();
    const k=q<.5?E.out(q/.5):1-E.inOut((q-.5)/.5);
    g.save(); g.globalCompositeOperation="lighter";
    [[.08,.12,0],[.85,.9,.15]].forEach(([x,y,d])=>{ const p2=clamp01((q-d)/(1-d)), cx=mir(x*W), cy=y*H, r=m*(.15+1.7*E.out(p2)), gr=g.createRadialGradient(cx,cy,0,cx,cy,r);
      gr.addColorStop(0,`rgba(255,250,225,${k.toFixed(3)})`); gr.addColorStop(.35,`rgba(255,170,60,${(.9*k).toFixed(3)})`); gr.addColorStop(.7,`rgba(215,60,20,${(.55*k).toFixed(3)})`); gr.addColorStop(1,"rgba(120,20,0,0)");
      g.fillStyle=gr; g.fillRect(0,0,W,H); });
    g.restore();
  }
  else if (kind==="whip"){
    /* a fast pan: both slides move as one strip, smeared while they move */
    const A=snapPart(R,"a",prev,prev.dur), B=snapPart(R,"b",part,local), dir=rtl?1:-1, e=E.inOut(q), off=e*W, blur=Math.sin(Math.PI*q);
    g.fillStyle="#000"; g.fillRect(0,0,W,H);
    const both=dx=>{ g.drawImage(A,dir*off+dx,0); g.drawImage(B,dir*(off-W)+dx,0); };
    both(0);
    g.save(); for (let i=1;i<=4;i++){ g.globalAlpha=.2*blur; both(-dir*i*W*.035*blur); both(dir*i*W*.02*blur); } g.restore();
  }
  else if (kind==="cube"||kind==="flip"){
    /* 3D without a 3D engine: the frame is drawn in thin upright strips, each a little shorter the further back it is */
    const A=snapPart(R,"a",prev,prev.dur), B=snapPart(R,"b",part,local), e=E.inOut(q);
    const face=(img,x0,w,h0,h1,shade)=>{ if (w<1) return; const n=48, sw=img.width/n;
      for (let i=0;i<n;i++){ const k=h0+(h1-h0)*(i+.5)/n, dx=rtl?W-x0-(i+1)*w/n:x0+i*w/n; g.drawImage(img,(rtl?n-1-i:i)*sw,0,sw,img.height,dx,H*(1-k)/2,w/n+1,H*k); }
      if (shade>0){ g.fillStyle="rgba(0,0,0,"+shade.toFixed(3)+")"; g.fillRect(rtl?W-x0-w:x0,0,w,H); } };
    g.fillStyle="#000"; g.fillRect(0,0,W,H);
    if (kind==="cube"){ face(A,0,W*(1-e),1-.25*e,1,.55*e); face(B,W*(1-e),W*e,1,.75+.25*e,.55*(1-e)); }
    else { const first=e<.5, k=first?e*2:(1-e)*2, w=Math.max(1,W*(1-k)); face(first?A:B,(W-w)/2,w,1-.18*k,1-.04*k,.5*k); }
  }
  else if (kind==="push"){
    const A=snapPart(R,"a",prev,prev.dur), B=snapPart(R,"b",part,local), x=E.inOut(q)*W*(rtl?1:-1);
    g.drawImage(A,x,0); g.drawImage(B,x+(rtl?-W:W),0);
  }
  else if (kind==="depth"){
    const A=snapPart(R,"a",prev,prev.dur), B=snapPart(R,"b",part,local), e=E.inOut(q), k=1-.3*e;
    g.fillStyle="#000"; g.fillRect(0,0,W,H);
    g.globalAlpha=1-.6*e; g.drawImage(A,W*(1-k)/2,H*(1-k)/2,W*k,H*k); g.globalAlpha=1;
    g.shadowColor="rgba(0,0,0,.5)"; g.shadowBlur=m*.05; g.drawImage(B,0,H*(1-e)); g.shadowColor="transparent";
  }
  else if (kind==="page"){
    /* a page turn: the old slide folds back from the far edge, showing the new one underneath */
    const old=snapPart(R,"a",prev,prev.dur), e=E.inOut(q), xf=W*(1-e), tw=W-xf, fw=Math.min(tw*.5,xf);
    now();
    const span=(x0,x1)=>rtl?[W-x1,W-x0]:[x0,x1];
    /* shadow on the new slide by the fold */
    const [s0,s1]=span(xf,Math.min(W,xf+m*.12)), sg=g.createLinearGradient(rtl?s1:s0,0,rtl?s0:s1,0); sg.addColorStop(0,"rgba(0,0,0,.4)"); sg.addColorStop(1,"rgba(0,0,0,0)");
    g.fillStyle=sg; g.fillRect(s0,0,s1-s0,H);
    const [o0,o1]=span(0,xf); g.save(); g.beginPath(); g.rect(o0,0,o1-o0,H); g.clip(); g.drawImage(old,0,0); g.restore();
    if (fw>0){ const [f0,f1]=span(xf-fw,xf), fg=g.createLinearGradient(rtl?f1:f0,0,rtl?f0:f1,0);
      fg.addColorStop(0,"#d9dce3"); fg.addColorStop(.7,"#ffffff"); fg.addColorStop(1,"#c3c7d0");
      g.save(); g.shadowColor="rgba(0,0,0,.35)"; g.shadowBlur=m*.03; g.fillStyle=fg; g.fillRect(f0,0,f1-f0,H); g.restore(); }
  }
  else if (kind==="slide"){ const e=E.expo(q); g.translate((1-e)*W*(rtl?-1:1),0); now(); }
  else if (kind==="rise"){ const e=E.out(q); g.globalAlpha=e; g.translate(0,(1-e)*H*.18); now(); }
  else if (kind==="stripes"){ const e=E.inOut(q), span=W+H*.35, x=-H*.35+span*e*1.25;
    g.save(); g.beginPath(); if (rtl){ g.moveTo(W-x,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(W-x-H*.35,H); } else { g.moveTo(0,0); g.lineTo(x,0); g.lineTo(x-H*.35,H); g.lineTo(0,H); }
    g.closePath(); g.clip(); now(); g.restore(); g.save();
    if (rtl){ g.translate(W,0); g.scale(-1,1); } stripes(g,W,H,e*1.25-.05,{width:.07,angle:.35}); g.restore(); }
  else if (kind==="wipe"){
    /* a brand colour panel (accent, with a thin second colour edge) sweeps across, covering the old slide, then uncovers the new one */
    const e=E.inOut(q), pw=W*1.1, dir=rtl?-1:1;
    if (e>.5) now();
    g.save(); if (dir<0){ g.translate(W,0); g.scale(-1,1); }
    const panelX=e<=.5?-pw+(e/.5)*pw:((e-.5)/.5)*pw;                            // covers [panelX, panelX+pw]: in, then out
    g.fillStyle=L.accent; g.fillRect(panelX,0,pw,H); g.fillStyle=L.bg2||L.bg; g.fillRect(panelX+pw-W*.035,0,W*.035,H); g.fillRect(panelX,0,W*.035,H);
    g.restore(); }
  else if (kind==="zoomthrough"){
    /* the old slide grows and fades as if we fly into it; the new one settles from slightly big */
    const e=E.inOut(q);
    g.save(); g.globalAlpha=1-e; g.translate(W/2,H/2); g.scale(1+e*.6,1+e*.6); g.translate(-W/2,-H/2); drawPart(g,W,H,R,prev,prev.dur); g.restore();
    g.globalAlpha=e; g.translate(W/2,H/2); const k=1.25-.25*E.out(q); g.scale(k,k); g.translate(-W/2,-H/2); now(); }
  else if (kind==="blur"){
    /* the old slide blurs out while the new one comes into focus (browsers without canvas blur get a soft fade) */
    const e=E.inOut(q), b=Math.round(m*.03*(1-Math.abs(e*2-1)));
    g.save(); g.filter="blur("+b+"px)"; g.globalAlpha=1; drawPart(g,W,H,R,prev,prev.dur); g.restore();
    g.filter="blur("+b+"px)"; g.globalAlpha=e; now(); g.filter="none"; }
  else { g.globalAlpha=kind==="zoom"?E.out(q):E.inOut(q); now(); }
}
/** Draws the frame at time t (seconds), with the change from the part before during the first moments of each part. */
function drawFrame(g,R,t){
  const W=R.w, H=R.h, { part, prev, local }=partAt(R.tl,t), own=part.type==="slide"&&R.cards[part.index]&&R.cards[part.index].anim;
  const kind=part.type==="slide"?(own||R.anim):(part.type==="outro"?(OUTRO_CHANGES.has(R.anim)?R.anim:"fade"):R.anim);
  const TR=Math.min(CHANGE_TIME[kind]||.7,part.dur*.35);
  g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.globalCompositeOperation="source-over";
  if (!prev||local>=TR){ drawPart(g,W,H,R,part,local); groupLine(g,W,H,R,t); g.restore(); return; }
  drawPart(g,W,H,R,prev,prev.dur);           // the part before, as it ended
  g.save(); drawChange(g,W,H,R,kind,prev,part,local,local/TR); g.restore();
  groupLine(g,W,H,R,t); g.restore();
}

/* ---------- loading what a video or picture needs ---------- */
/** A drawable for a Library item: its picture, or a generated scene. Null for videos, documents or a picture that won't load. */
async function drawableFor(cfg,id,W,H){
  const m=id?mediaItem(cfg,id):null; if (!m) return null;
  if (m.kind==="scene") return mediaNode(cfg,id,{w:Math.min(W,1600),hh:Math.min(H,1600)});
  if (m.kind==="image") return loadImg(mediaUrl(m));
  if (m.kind==="video"&&!m.embed) return loadVideo(mediaUrl(m));   // an uploaded clip: plays on the canvas (YouTube/Vimeo embeds can't be drawn)
  return null;
}
/** A muted, looping <video> ready to be drawn on a canvas (first frame decoded). Null if it won't load or can't be read by the canvas. */
function loadVideo(url){
  return new Promise(res=>{
    if (!url||typeof document==="undefined"){ res(null); return; }
    const v=document.createElement("video"); v.crossOrigin="anonymous"; v.muted=true; v.defaultMuted=true; v.loop=true; v.playsInline=true; v.preload="auto";
    v.setAttribute("muted",""); v.setAttribute("playsinline","");
    let done=false; const fin=r=>{ if (done) return; done=true; clearTimeout(to); v.onloadeddata=v.onerror=v.onseeked=null; res(r); };
    const to=setTimeout(()=>fin(v.readyState>=2?v:null),20000);
    v.onerror=()=>fin(null);
    v.onloadeddata=()=>{ v.__dormaVideo=true; if (v.duration>.2){ v.onseeked=()=>fin(v); try { v.currentTime=0.05; } catch { fin(v); } } else fin(v); };
    v.src=url; try { v.load(); } catch { /* load() not needed */ }
  });
}
const isVideoEl = x => !!x&&x.__dormaVideo===true;
/** Every video element a recorded/previewed video draws: slide pictures, "after" pictures and the closing picture. */
function videosOf(R){
  const set=new Set(); (R.cards||[]).forEach(c=>{ if (isVideoEl(c.img)) set.add(c.img); if (isVideoEl(c.after)) set.add(c.after); });
  if (R.outro&&isVideoEl(R.outro.img)) set.add(R.outro.img); return [...set];
}
/** Where each clip should be at time t: Map(element → { target, on }). Clips on screen play from the start of their slide
    (from their start time, looping if the slide is longer); the others (on:false) wait at their first frame. */
function clipTargets(R,t){
  const all=videosOf(R), res=new Map(); if (!all.length) return res;
  const { part, prev, local }=partAt(R.tl,t), want=new Map();
  const add=(pt,at)=>{ if (!pt) return; const c=pt.type==="slide"?R.cards[pt.index]:null;
    const els=pt.type==="slide"?(c?[c.img,c.after]:[]):pt.type==="outro"&&R.outro?[R.outro.img]:[];
    els.forEach(e=>{ if (isVideoEl(e)&&!want.has(e)) want.set(e,{ at, from:c&&e===c.img?+c.clipStart||0:0 }); }); };
  add(part,local); if (prev&&local<1) add(prev,prev.dur);
  all.forEach(el=>{
    const dur=el.duration>0&&isFinite(el.duration)?el.duration:0;
    if (!want.has(el)){ res.set(el,{ target:parkAt(R,el,dur), on:false, dur }); return; }
    const { at, from }=want.get(el), st=dur?Math.min(Math.max(0,from),Math.max(0,dur-.3)):0, span=dur?Math.max(.3,dur-st):0;
    res.set(el,{ target:dur?Math.max(0.05,st+at%span):0.05, on:true, dur });
  });
  return res;
}
/** Keeps each clip in step with the timeline while playing or recording live. playing=false (scrubbing, paused) only seeks.
    redraw: called when a seek finishes. */
function syncVideos(R,t,playing,redraw){
  clipTargets(R,t).forEach(({ target, on, dur },el)=>{
    if (!on){ if (!el.paused) el.pause(); if (Math.abs(el.currentTime-target)>.06){ try { el.currentTime=target; } catch { /* not seekable yet */ } } return; }
    let diff=Math.abs(el.currentTime-target); if (dur) diff=Math.min(diff,dur-diff);
    if (playing){
      if (el.paused){ try { el.currentTime=target; } catch { /* not seekable yet */ } const p=el.play(); if (p&&p.catch) p.catch(()=>{}); }
      else if (diff>.5){ try { el.currentTime=target; } catch { /* not seekable yet */ } }
    } else {
      if (!el.paused) el.pause();
      if (diff>.03){ if (redraw) el.addEventListener("seeked",redraw,{once:true}); try { el.currentTime=target; } catch { /* not seekable yet */ } }
    }
  });
}
/** Frame by frame: puts every clip on exactly the frame for time t and waits until each has got there. */
async function seekClipsExact(R,t){
  const waits=[];
  clipTargets(R,t).forEach(({ target },el)=>{
    if (!el.paused) el.pause();
    if (Math.abs(el.currentTime-target)<.0005&&!el.seeking) return;
    waits.push(new Promise(res=>{ let done=false; const fin=()=>{ if (done) return; done=true; clearTimeout(to); el.removeEventListener("seeked",fin); res(); };
      const to=setTimeout(fin,4000); el.addEventListener("seeked",fin);
      try { el.currentTime=target; } catch { fin(); } }));
  });
  if (waits.length) await Promise.all(waits);
}
/** Where a clip waits before its slide: its slide's start time (the first slide that shows it). */
function parkAt(R,el,dur){ const c=(R.cards||[]).find(x=>x&&x.img===el), st=c?+c.clipStart||0:0; return dur&&st>0?Math.min(st,Math.max(0,dur-.3)):0.05; }
const stopVideos = R => videosOf(R).forEach(el=>{ try { el.pause(); } catch { /* ignore */ } });
const focusOf = (cfg,id) => { const m=id?mediaItem(cfg,id):null; return { fx:m&&m.fx!=null?+m.fx:.5, fy:m&&m.fy!=null?+m.fy:.5 }; };
const svgRatio = svg => { const m=/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(svg||""); if (m&&+m[1]&&+m[2]) return +m[1]/+m[2];
  const w=/\swidth\s*=\s*["']([\d.]+)/i.exec(svg||""), h=/\sheight\s*=\s*["']([\d.]+)/i.exec(svg||""); return w&&h&&+h[1]?+w[1]/+h[1]:0; };
/** Gives an SVG a large fixed size so it draws sharp on the canvas in every browser. */
function sizedSvg(svg,ratio,w=1600){
  try { const doc=new DOMParser().parseFromString(svg,"image/svg+xml"), r=doc.documentElement; if (r.nodeName.toLowerCase()!=="svg") return svg;
    if (!r.getAttribute("viewBox")){ const ow=parseFloat(r.getAttribute("width"))||w, oh=parseFloat(r.getAttribute("height"))||w/ratio; r.setAttribute("viewBox",`0 0 ${ow} ${oh}`); }
    r.setAttribute("width",String(w)); r.setAttribute("height",String(Math.round(w/ratio))); return new XMLSerializer().serializeToString(r); } catch { return svg; }
}
const svgUrl = svg => "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
/** Frames of the SVG logo drawing itself: the outlines draw first, then the colour fills in. */
async function drawFrames(svg,ratio,color,n=28){
  let doc; try { doc=new DOMParser().parseFromString(sizedSvg(svg,ratio),"image/svg+xml"); } catch { return []; }
  const root=doc.documentElement; if (!root||root.nodeName.toLowerCase()!=="svg") return [];
  const vb=(root.getAttribute("viewBox")||"").split(/[\s,]+/).map(Number), vw=vb.length===4&&vb[2]?vb[2]:1600;
  const shapes=[...root.querySelectorAll("path,rect,circle,ellipse,line,polyline,polygon")];
  if (!shapes.length) return [];
  const base=shapes.map(s=>{ const st=s.getAttribute("style")||"", f=s.getAttribute("fill")||(/fill\s*:\s*([^;]+)/.exec(st)||[])[1]||""; return { f:f&&f!=="none"&&!/^url/.test(f)?f.trim():color, st }; });
  const out=[];
  for (let k=0;k<n;k++){
    const q=k/(n-1), line=E.inOut(Math.min(1,q/.7)), fill=E.out(Math.max(0,(q-.55)/.45));
    shapes.forEach((s,i)=>{ s.setAttribute("pathLength","1");
      s.setAttribute("style",base[i].st+`;stroke:${base[i].f};stroke-width:${(vw/260).toFixed(2)};stroke-dasharray:1 1;stroke-dashoffset:${(1-line).toFixed(3)};fill-opacity:${fill.toFixed(3)};stroke-opacity:${(1-fill*.85).toFixed(3)}`); });
    out.push(loadImg(svgUrl(new XMLSerializer().serializeToString(root))));
  }
  return (await Promise.all(out)).filter(Boolean);
}
/** A company with no logo file shows its name instead, in the site's title font. */
async function nameLogo(cfg,color){
  const name=String(plain((cfg.site||{}).brand)||"").trim(); if (!name||typeof document==="undefined") return null;
  const f=fontOf(700,120,(cfg.theme&&cfg.theme.type&&cfg.theme.type.display)||"Sora"); try { await document.fonts.load(f,name); } catch { /* the next font draws it */ }
  const c=document.createElement("canvas"), g=c.getContext("2d"); g.font=f; c.width=Math.ceil(g.measureText(name).width)+24; c.height=170;
  g.font=f; g.fillStyle=color; g.textBaseline="middle"; g.textAlign="center"; g.fillText(name,c.width/2,88); return { img:c, ratio:c.width/c.height, svg:"" };
}
/** Logo pictures for a look: the chosen version, or the white and colour logos for "auto". */
async function loadLogos(cfg,choice,{frames=false,accent="#ffcb08"}={}){
  const L=(cfg.site&&cfg.site.logos)||{}, versions=L.versions||[];
  const bare=(cfg.site||{}).logoMode==="text"&&lightLogoUrl(cfg)===BUILTIN_LOGO_COLOUR; // no logo of its own: never another company's
  const one=async id=>{ if (bare&&!versions.some(x=>x&&x.id===id)) return nameLogo(cfg,id==="colour"?((cfg.theme||{}).light||{}).heading||"#0b1630":"#ffffff");
    const v=versions.find(x=>x&&x.id===(id==="white"?L.white:id==="colour"?L.colour:id));
    const svg=v&&typeof v.svg==="string"&&v.svg.trim().startsWith("<")?v.svg:"";
    let url=logoVersionUrl(cfg,id), ratio=svg?svgRatio(svg):0;
    if (svg){ ratio=ratio||3; url=svgUrl(sizedSvg(svg,ratio)); } else if (v&&!svg) url=versionUrl(cfg,v)||url;
    const img=await loadImg(url); if (!img) return null;
    const s=sizeOf(img); ratio=ratio||(s.w/s.h)||3;
    const r={ img, ratio, svg };
    if (frames&&svg) r.frames=await drawFrames(svg,ratio,accent);
    return r; };
  if (choice&&choice!=="auto") return { fixed:await one(choice) };
  const [white,colour]=await Promise.all([one("white"),one("colour")]);
  return { white, colour };
}
/** Waits for the fonts the drawing uses (Google fonts are already linked by the site). */
async function loadFontsFor(look){
  if (typeof document==="undefined"||!document.fonts) return;
  const fams=[...new Set([look.display,look.body,look.arabic].filter(Boolean))];
  await Promise.all(fams.flatMap(f=>[400,500,600,700].map(w=>document.fonts.load(fontOf(w,40,f),"Aa أب").catch(()=>null))));
}
/** The look for drawing: colours, fonts, logos. */
function lookFrom(colors,logos,logoSize,edgeSpace=1,lowFree=false){
  return { ...colors, onAccent:colors.accent&&isLightHex(colors.accent)?"#0b1630":"#ffffff", logoSize, edgeSpace, lowFree,
    logoFixed:logos.fixed||null, logoWhite:logos.white||null, logoColour:logos.colour||null };
}
const isLightHex = hex => { const c=hexRgb(hex); return !!c && (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255>.6; };
/** The Library overlay for a picture, when overlays are on. */
const overlayOf = (cfg,id,on) => on&&id ? overlayFor(cfg,id) : null;

/* ---------- playing and recording ---------- */
/** Plays a video on a canvas (with its music) for the preview. Returns { play, pause, seek, playing, time, destroy }. */
function player(canvas,R,{ audio=null, volume=.8, musicStart=0, fadeOut=true, mixed=false, onTime=()=>{} }={}){
  const g=canvas.getContext("2d"); let t=0, raf=0, t0=0, on=false, ac=null, src=null, gain=null;
  const draw=()=>{ const tt=Math.min(t,R.tl.total-.001); syncVideos(R,tt,on,()=>drawFrame(g,R,Math.min(t,R.tl.total-.001))); drawFrame(g,R,tt); onTime(t); };
  const stopAudio=()=>{ try { src&&src.stop(); } catch { /* already stopped */ } src=null; };
  const startAudio=()=>{ if (!audio) return; try {
    ac=ac||new AudioContext(); if (ac.state==="suspended") ac.resume();
    src=ac.createBufferSource(); src.buffer=audio; src.loop=!mixed; gain=ac.createGain(); src.connect(gain).connect(ac.destination);
    const now=ac.currentTime; for (let s=0;s<=R.tl.total-t;s+=.1) gain.gain.setValueAtTime(mixed?1:musicLevel(t+s,R.tl.total,volume,fadeOut),now+s);
    src.start(now,(musicStart+t)%Math.max(.1,audio.duration)); } catch { /* sound can't play here */ } };
  const loop=now=>{ if (!on) return; t=(now-t0)/1000; if (t>=R.tl.total){ t=R.tl.total; draw(); pause(); return; } draw(); raf=requestAnimationFrame(loop); };
  function play(){ if (on) return; if (t>=R.tl.total-.05) t=0; on=true; t0=performance.now()-t*1000; startAudio(); raf=requestAnimationFrame(loop); }
  function pause(){ on=false; cancelAnimationFrame(raf); stopAudio(); stopVideos(R); onTime(t); }
  function seek(x){ const was=on; if (was) pause(); t=Math.max(0,Math.min(R.tl.total,x)); draw(); if (was) play(); }
  draw();
  return { play, pause, seek, playing:()=>on, time:()=>t, destroy(){ pause(); if (ac) ac.close().catch(()=>{}); } };
}
/** True when this browser can make a smooth (frame by frame) video: it has a video encoder (WebCodecs). */
const smoothOk = () => typeof window!=="undefined" && typeof window.VideoEncoder==="function" && typeof window.VideoFrame==="function"
  && typeof (window.OfflineAudioContext||window.webkitOfflineAudioContext)==="function";
/** Makes the video. mode "smooth" draws it frame by frame (smoothvideo.js, loaded only then); if that can't run here or fails,
    it is recorded live instead and onNote(message) says so. mode "live" (default) records it in real time with MediaRecorder.
    Returns { blob, type, ext, mode } or null when stopped. onProgress(seconds). signal.aborted stops it. */
async function recordVideo(R,opts){
  const { mode="live", onNote=()=>{}, signal={aborted:false} }=opts;
  if (mode==="smooth"){
    try {
      const { renderSmooth }=await import('./smoothvideo');
      const r=await renderSmooth(R,{ ...opts, drawAt:async(g,t)=>{ await seekClipsExact(R,t); drawFrame(g,R,t); } });
      stopVideos(R);
      return r?{ ...r, mode:"smooth" }:null;
    } catch(e){
      stopVideos(R); if (signal.aborted) return null;
      onNote("Smooth didn't work in this browser ("+(e&&e.message||"unknown problem")+"), so it is recording live instead.");
      if (!opts.type) throw e;
    }
  }
  const r=await recordLive(R,opts);
  return r?{ ...r, mode:"live" }:null;
}
/** Records the video in real time. Returns { blob, type, ext }. */
async function recordLive(R,{ audio=null, volume=.8, musicStart=0, fadeOut=true, mixed=false, type, bitrate, onProgress=()=>{}, signal={aborted:false} }){
  const c=document.createElement("canvas"); c.width=R.w; c.height=R.h; const g=c.getContext("2d");
  syncVideos(R,0,false); await new Promise(r=>setTimeout(r,150));   // clips parked on their first frame before the first picture is drawn
  drawFrame(g,R,0);
  const stream=c.captureStream(30);
  let ac=null, src=null;
  if (audio){
    ac=new AudioContext(); if (ac.state==="suspended") await ac.resume();
    src=ac.createBufferSource(); src.buffer=audio; src.loop=!mixed;   // mixed: the whole video's sound, already at its levels (voicesound.js)
    const gain=ac.createGain(), dest=ac.createMediaStreamDestination(); src.connect(gain).connect(dest);
    dest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr));
    const now=ac.currentTime+.05; for (let s=0;s<=R.tl.total+.2;s+=.1) gain.gain.setValueAtTime(mixed?1:musicLevel(s,R.tl.total,volume,fadeOut),now+s);
    src.start(now,musicStart%Math.max(.1,audio.duration));
  }
  const rec=new MediaRecorder(stream,{ mimeType:type.type, videoBitsPerSecond:bitrate, audioBitsPerSecond:audio?128000:undefined });
  const chunks=[]; rec.ondataavailable=e=>{ if (e.data&&e.data.size) chunks.push(e.data); };
  const done=new Promise(res=>{ rec.onstop=res; });
  rec.start(250);
  const t0=performance.now();
  await new Promise(res=>{
    /* a timer as well as animation frames, so a tab in the background still moves on (frames slow down there) */
    let raf=0; const tick=()=>{ const t=(performance.now()-t0)/1000;
      if (signal.aborted||t>=R.tl.total+.15){ clearInterval(iv); cancelAnimationFrame(raf); res(); return; }
      const tt=Math.min(t,R.tl.total-.001); syncVideos(R,tt,true); drawFrame(g,R,tt); onProgress(Math.min(t,R.tl.total)); };
    const iv=setInterval(tick,1000/30); const frame=()=>{ tick(); raf=requestAnimationFrame(frame); }; raf=requestAnimationFrame(frame);
  });
  rec.stop(); await done; stopVideos(R);
  stream.getTracks().forEach(tr=>tr.stop());
  try { src&&src.stop(); } catch { /* stopped */ } if (ac) ac.close().catch(()=>{});
  if (signal.aborted) return null;
  return { blob:new Blob(chunks,{type:type.type.split(";")[0]}), type:type.type, ext:type.ext };
}
/** Decodes a Library music file for mixing. */
async function loadAudio(url){
  const r=await fetch(url,{mode:"cors"}); if (!r.ok) throw new Error("The music file didn't load ("+r.status+")");
  const buf=await r.arrayBuffer(), ac=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(2,44100,44100);
  return await ac.decodeAudioData(buf);
}
/** A still picture as a file: JPG (smaller) or PNG (sharpest text). */
function canvasBlob(c,type="image/jpeg",q=.92){ return new Promise(res=>c.toBlob(b=>res(b),type,q)); }

export { E, wrapLines, fitText, fillBg, cover, drawOverlay, stripes, words, drawLogo, drawCard, drawIntro, drawOutro, drawFrame, drawVoiceLine, DONE,
  drawableFor, focusOf, loadLogos, loadFontsFor, lookFrom, overlayOf, player, recordVideo, smoothOk, loadAudio, canvasBlob, svgRatio };
