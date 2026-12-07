/* ================= SOCIAL MAKER: DRAWING =================
   Draws video frames and post pictures on a canvas: the layouts (full picture, colour band, split, framed, big words,
   quote), the logo and its opening animations, the slide changes, and records the video with its music.
   Everything runs in the browser: the picture is drawn with canvas, the video recorded with MediaRecorder and the
   music mixed with Web Audio. Settings and timing come from maker.js. */
import { mediaItem, mediaUrl, mediaNode, overlayFor, logoVersionUrl, versionUrl, hexRgb } from './core';
import { CMYK, partAt, musicLevel } from './maker';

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
    i.onload=()=>res(i); i.onerror=()=>res(null); i.src=url; });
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
  for (let k=0;k<14;k++){ g.font=fontOf(weight,s,fam); lines=wrapLines(g,text,maxW); if (lines.length<=maxLines||s<=min) break; s=Math.max(min,s*.9); }
  if (lines.length>maxLines){ lines=lines.slice(0,maxLines); let l=lines[maxLines-1]; while (l.length>1&&g.measureText(l+"…").width>maxW) l=l.slice(0,-1); lines[maxLines-1]=l.replace(/\s+$/,"")+"…"; }
  return { size:s, lines, weight, fam };
}

/* ---------- pictures, colours and overlays ---------- */
function fillBg(g,W,H,L){
  const gr=g.createLinearGradient(0,0,W,H); gr.addColorStop(0,L.bg); gr.addColorStop(1,L.bg2||L.bg);
  g.fillStyle=gr; g.fillRect(0,0,W,H);
}
/** Draws a picture to cover a box, zoomed around its focus point. */
function cover(g,img,x,y,w,h,{scale=1,fx=.5,fy=.5,dx=0,dy=0,alpha=1}={}){
  if (!img) return;
  const s=sizeOf(img), k=Math.max(w/s.w,h/s.h)*scale, sw=w/k, sh=h/k;
  const sx=Math.max(0,Math.min(s.w-sw,(s.w-sw)*fx)), sy=Math.max(0,Math.min(s.h-sh,(s.h-sh)*fy));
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
function scrim(g,x,y,w,h,from=.25,amount=.82){
  const gr=g.createLinearGradient(0,y,0,y+h); gr.addColorStop(0,"rgba(3,7,18,0)"); gr.addColorStop(from,"rgba(3,7,18,0)"); gr.addColorStop(1,`rgba(3,7,18,${amount})`);
  g.fillStyle=gr; g.fillRect(x,y,w,h);
}
function roundRect(g,x,y,w,h,r){ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); }
/** Three CMYK bands across the frame along a diagonal: p 0→1 moves them from left to right. */
function stripes(g,W,H,p,{width=.16,gap=.0,angle=.35}={}){
  const span=W+H*angle, bw=W*width;
  CMYK.forEach((c,i)=>{ const x=-bw*3+(span+bw*3)*p+i*(bw+gap*W);
    g.save(); g.fillStyle=c; g.beginPath(); g.moveTo(x,0); g.lineTo(x+bw,0); g.lineTo(x+bw-H*angle,H); g.lineTo(x-H*angle,H); g.closePath(); g.fill(); g.restore(); });
}

/* ---------- words ---------- */
/** Measures and draws eyebrow, title, text and call to action in a box. anchor: top | middle | bottom. align: start | center. */
function words(g,box,c,L,a,{color,accent,align="start",anchor="bottom",big=1,dim=.82,draw=true}={}){
  const m=Math.min(box.W,box.H), rtl=!!c.rtl, fam=rtl?L.arabic:L.display, famB=rtl?L.arabic:L.body;
  const maxW=box.w, parts=[];
  const gap=m*.022;
  if (c.eyebrow) parts.push({ k:"eyebrow", ...fitText(g,c.eyebrow.toUpperCase?(rtl?c.eyebrow:c.eyebrow.toUpperCase()):c.eyebrow,{maxW,size:m*.03,min:m*.022,lines:1,weight:600,fam:famB}), lh:1.3, color:accent, alpha:a.title });
  if (c.title) parts.push({ k:"title", ...fitText(g,c.title,{maxW,size:m*.083*big,min:m*.045,lines:c.quote?2:3,weight:700,fam}), lh:1.12, color, alpha:a.title, dy:a.titleDy||0 });
  if (c.text) parts.push({ k:"text", ...fitText(g,c.text,{maxW,size:m*(c.quote?.058:.04)*Math.min(1.2,big),min:m*.028,lines:c.quote?6:4,weight:c.quote?500:400,fam:famB}), lh:1.38, color, alpha:a.text*(c.quote?1:dim), dy:a.textDy||0 });
  if (c.cta) parts.push({ k:"cta", ...fitText(g,c.cta,{maxW:maxW*.9,size:m*.034,min:m*.024,lines:1,weight:600,fam:famB}), lh:1, color:accent, alpha:a.cta, pill:true });
  const bar=c.bar!==false&&parts.some(p=>p.k==="title")?m*.008:0;
  const heightOf=p=>p.pill?p.size*2.1:p.lines.length*p.size*p.lh;
  const total=parts.reduce((s,p,i)=>s+heightOf(p)+(i?gap*(p.k==="cta"?1.6:1):0),0)+(bar?bar+gap*1.6:0);
  if (!draw) return total;
  let y=anchor==="bottom"?box.y+box.h-total:anchor==="middle"?box.y+(box.h-total)/2:box.y;
  const xStart=align==="center"?box.x+box.w/2:rtl?box.x+box.w:box.x;
  g.save(); g.textBaseline="top"; g.direction=rtl?"rtl":"ltr"; g.textAlign=align==="center"?"center":rtl?"right":"left";
  if (bar){ const bw=m*.11*clamp01(a.panel??1); g.fillStyle=accent; const bx=align==="center"?xStart-bw/2:rtl?xStart-bw:xStart; g.fillRect(bx,y,bw,bar); y+=bar+gap*1.6; }
  parts.forEach((p,i)=>{
    if (i) y+=gap*(p.k==="cta"?1.6:1);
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
  if (layout==="full") return "photo";
  if (layout==="bold"||layout==="quote"||layout==="frame"||layout==="steps") return "panel";
  if (layout==="stripe") return spot[0]==="t"?"photo":"panel";
  if (layout==="poster") return spot[0]==="t"?"panel":"photo";
  const top=spot[0]==="t";
  if (layout==="band") return top?"photo":"panel";
  if (layout==="split"){ if (W>H*1.1){ const side=spot[1]; return side==="c"?"photo":(side==="l")!==rtl?"photo":"panel"; } return top?"photo":"panel"; }
  return "panel";
}
function drawLogo(g,W,H,L,spot,{alpha=1,layout="full",rtl=false,hasImg=true,scale=1}={}){
  if (!spot||spot==="none") return;
  const onLight=behind(layout,spot,W,H,rtl,hasImg)==="panel"&&L.light;
  const lg=logoFor(L,onLight); if (!lg||!lg.img) return;
  const m=Math.min(W,H), k=(L.logoSize||1)*scale, maxW=m*.26*k, maxH=m*.1*k;
  let w=maxW, h=w/lg.ratio; if (h>maxH){ h=maxH; w=h*lg.ratio; }
  const pad=m*.055, col=spot[1], row=spot[0];
  const x=col==="l"?pad:col==="r"?W-pad-w:(W-w)/2, y=row==="t"?pad:H-pad-h;
  g.save(); g.globalAlpha=clamp01(alpha); try { g.drawImage(lg.img,x,y,w,h); } catch { /* not ready */ } g.restore();
}

/* ---------- the layouts ----------
   c: { layout, img, fx, fy, overlay, eyebrow, title, text, cta, rtl, logoSpot }
   a: animation state, 1 = finished: { img (scale), imgDx, imgAlpha, panel, title, text, cta, logo } */
const DONE = { img:1, imgDx:0, imgAlpha:1, panel:1, title:1, text:1, cta:1, logo:1 };
function drawCard(g,W,H,c,L,a=DONE){
  a={...DONE,...a};
  const m=Math.min(W,H), M=m*.075, rtl=!!c.rtl, img=c.img, wide=W>H*1.1;
  const pic=(x,y,w,h)=>{ cover(g,img,x,y,w,h,{scale:a.img,fx:c.fx,fy:c.fy,dx:a.imgDx*w,alpha:a.imgAlpha}); if (c.overlay) drawOverlay(g,c.overlay,x,y,w,h,rtl); };
  const logoTop=(c.logoSpot||"").startsWith("t"), logoBottom=(c.logoSpot||"").startsWith("b"), logoRoom=m*.15;
  let layout=c.layout||"full";
  if (!img&&["full","band","split","frame","poster","stripe"].includes(layout)) layout="bold";
  g.save();
  if (layout==="full"){
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H); scrim(g,0,0,W,H,.3,.86);
    words(g,{x:M,y:M+(logoTop?logoRoom:0),w:W-2*M,h:H-2*M-(logoTop?logoRoom:0)-(logoBottom?logoRoom:0),W,H},c,L,a,{color:"#ffffff",accent:L.accent,anchor:"bottom",dim:.9});
  }
  else if (layout==="band"){
    const tw=W-2*M, need=words(g,{x:M,y:0,w:tw,h:H,W,H},c,L,a,{draw:false})+2*M+(logoBottom?logoRoom*.8:0);
    const bh=Math.max(H*.3,Math.min(H*.62,need)), off=(1-E.out(a.panel))*bh;
    fillBg(g,W,H,L); pic(0,0,W,H-bh+off+2);
    g.fillStyle=L.bg; g.fillRect(0,H-bh+off,W,bh);
    g.fillStyle=L.accent; const sw=W*E.out(a.panel); g.fillRect(rtl?W-sw:0,H-bh+off-m*.012,sw,m*.012);
    words(g,{x:M,y:H-bh+off+M,w:tw,h:bh-2*M-(logoBottom?logoRoom*.8:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle",bar:false});
  }
  else if (layout==="split"){
    fillBg(g,W,H,L);
    if (wide){ const iw=W*.5, ix=rtl?W-iw:0, tx=rtl?0:iw; pic(ix,0,iw,H);
      const pw=(W-iw)*E.out(a.panel); g.fillStyle=L.bg; g.fillRect(rtl?tx+(W-iw)-pw:tx,0,pw,H);
      words(g,{x:tx+M,y:M+(logoTop?logoRoom:0),w:W-iw-2*M,h:H-2*M-(logoTop?logoRoom:0)-(logoBottom?logoRoom:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
    else { const ih=H*.52; pic(0,0,W,ih); const ph=(H-ih)*E.out(a.panel); g.fillStyle=L.bg; g.fillRect(0,ih,W,ph);
      g.fillStyle=L.accent; g.fillRect(rtl?W-W*E.out(a.panel)*.3:0,ih,W*E.out(a.panel)*.3,m*.012);
      words(g,{x:M,y:ih+M,w:W-2*M,h:H-ih-2*M-(logoBottom?logoRoom*.8:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
  }
  else if (layout==="frame"){
    fillBg(g,W,H,L);
    const r=m*.03;
    if (wide){ const iw=W*.5, ix=rtl?M:W-M-iw, iy=M, ih=H-2*M;
      g.save(); g.globalAlpha=E.out(a.panel); roundRect(g,ix,iy,iw,ih,r); g.clip(); pic(ix,iy,iw,ih); g.restore();
      words(g,{x:rtl?ix+iw+M:M,y:M+(logoTop?logoRoom:0),w:W-iw-3*M,h:H-2*M-(logoTop?logoRoom:0)-(logoBottom?logoRoom:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
    else { const iy=M+(logoTop?logoRoom:0), ih=H*.5-(logoTop?logoRoom*.5:0), iw=W-2*M;
      g.save(); g.globalAlpha=E.out(a.panel); roundRect(g,M,iy,iw,ih,r); g.clip(); pic(M,iy,iw,ih); g.restore();
      words(g,{x:M,y:iy+ih+M*.9,w:iw,h:H-iy-ih-M*1.9-(logoBottom?logoRoom*.8:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
  }
  else if (layout==="bold"){
    fillBg(g,W,H,L);
    /* three CMYK bands across the far corner */
    g.save(); const e=E.out(a.panel), bw=m*.05; g.translate(rtl?0:W,H); g.rotate(rtl?Math.PI/4:-Math.PI/4); g.translate(0,(1-e)*m*.5);
    CMYK.forEach((col,i)=>{ g.fillStyle=col; g.fillRect(-W*2,-m*.27+i*bw*1.35,W*4,bw); }); g.restore();
    words(g,{x:M,y:M+(logoTop?logoRoom:0),w:W-2*M,h:H-2*M-(logoTop?logoRoom:0)-(logoBottom?logoRoom:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle",big:1.3});
  }
  else if (layout==="quote"){
    fillBg(g,W,H,L);
    g.save(); g.fillStyle=L.accent; g.globalAlpha=.9*E.out(a.panel); g.font=fontOf(700,m*.42,"Georgia"); g.textBaseline="top"; g.textAlign=rtl?"right":"left";
    g.fillText(rtl?"”":"“",rtl?W-M*.8:M*.8,M*.2+(logoTop?logoRoom*.6:0)); g.restore();
    const q={...c,quote:true,title:"",text:c.text||c.title,bar:false};
    const nameLine=c.text&&c.title?c.title:"";
    const box={x:M,y:M+m*.25+(logoTop?logoRoom*.4:0),w:W-2*M,h:H-2*M-m*.25-(logoTop?logoRoom*.4:0)-(logoBottom?logoRoom:0)-(nameLine?m*.09:0),W,H};
    words(g,box,{...q,cta:""},L,a,{color:L.text,accent:L.accent,anchor:"middle"});
    if (nameLine||c.cta) words(g,{x:M,y:box.y+box.h,w:W-2*M,h:m*.09+(c.cta?m*.08:0),W,H},{rtl,eyebrow:"",title:"",text:"",cta:c.cta,bar:false,eyebrowLine:nameLine,...(nameLine?{eyebrow:"— "+nameLine}:{})},L,a,{color:L.text,accent:L.accent,anchor:"top"});
  }
  else if (layout==="poster"){
    /* big title on the colour at the top, the picture in a rounded box below, CMYK stripes along its top edge */
    fillBg(g,W,H,L);
    const top=M+(logoTop?logoRoom:0), px=M, pw=W-2*M, r=m*.03, bot=logoBottom?logoRoom:M*.6;
    const need=words(g,{x:M,y:top,w:W-2*M,h:H,W,H},c,L,a,{draw:false,big:1.15});
    const py=Math.max(H*(wide?.45:.4),Math.min(H*.66,top+need+m*.08)), ph=H-py-bot;
    const e=E.out(a.panel);
    g.save(); g.globalAlpha=e; roundRect(g,px,py+(1-e)*m*.05,pw,ph,r); g.clip(); pic(px,py+(1-e)*m*.05,pw,ph); g.restore();
    const sw=pw*.36*e, sh=m*.014, ins=m*.035; CMYK.forEach((col,i)=>{ const w2=sw*(1-i*.18); g.fillStyle=col; g.fillRect(rtl?px+pw-ins-w2:px+ins,py+ins+i*sh*1.6,w2,sh); });
    words(g,{x:M,y:top,w:W-2*M,h:py-top-m*.05,W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle",big:1.15});
  }
  else if (layout==="stripe"){
    /* the picture fills it; a slanted colour panel comes in from the bottom (or the side on wide pictures) with three CMYK stripes on its edge */
    g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H);
    const e=E.out(a.panel), k=m*.22;
    g.save(); if (rtl){ g.translate(W,0); g.scale(-1,1); }
    if (wide){ const pw=W*.55*e, x0=W-pw;
      g.fillStyle=L.bg; g.beginPath(); g.moveTo(x0+k,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(x0-k*.2,H); g.closePath(); g.fill();
      CMYK.forEach((col,i)=>{ const o=m*(.02+i*.024); g.fillStyle=col; g.beginPath(); g.moveTo(x0+k-o,0); g.lineTo(x0+k-o+m*.016,0); g.lineTo(x0-k*.2-o+m*.016,H); g.lineTo(x0-k*.2-o,H); g.closePath(); g.fill(); }); }
    else { const ph=H*.46*e, y0=H-ph;
      g.fillStyle=L.bg; g.beginPath(); g.moveTo(0,y0+k*.5); g.lineTo(W,y0-k*.2); g.lineTo(W,H); g.lineTo(0,H); g.closePath(); g.fill();
      CMYK.forEach((col,i)=>{ const o=m*(.02+i*.024); g.fillStyle=col; g.beginPath(); g.moveTo(0,y0+k*.5-o); g.lineTo(W,y0-k*.2-o); g.lineTo(W,y0-k*.2-o+m*.016); g.lineTo(0,y0+k*.5-o+m*.016); g.closePath(); g.fill(); }); }
    g.restore();
    if (wide){ const x0=rtl?M:W*.48; words(g,{x:x0,y:M+(logoTop?logoRoom:0),w:W*.52-2*M,h:H-2*M-(logoTop?logoRoom:0)-(logoBottom?logoRoom:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
    else { const y0=H-H*.46+m*.12; words(g,{x:M,y:y0,w:W-2*M,h:H-y0-M-(logoBottom?logoRoom*.8:0),W,H},c,L,a,{color:L.text,accent:L.accent,anchor:"middle"}); }
  }
  else if (layout==="steps"){
    /* every step's title in a list; done ones dim with a tick, this one lit in the accent, the next ones faint */
    if (img){ g.fillStyle="#05070d"; g.fillRect(0,0,W,H); pic(0,0,W,H); g.fillStyle="rgba(3,7,18,.72)"; g.fillRect(0,0,W,H); } else fillBg(g,W,H,L);
    const onPhoto=!!img, col=onPhoto?"#ffffff":L.text, fam=rtl?L.arabic:L.display, famB=rtl?L.arabic:L.body;
    const steps=c.steps||[], cur=Math.max(0,Math.min(steps.length-1,c.cur||0)), win=7, first=Math.max(0,Math.min(cur-3,steps.length-win)), shown=steps.slice(first,first+win);
    let y=M+(logoTop?logoRoom:0);
    g.save(); g.textBaseline="top"; g.direction=rtl?"rtl":"ltr"; g.textAlign=rtl?"right":"left";
    if (c.stepsTitle){ const ft=fitText(g,c.stepsTitle,{maxW:W-2*M,size:m*.06,min:m*.04,lines:2,weight:700,fam}); g.font=fontOf(700,ft.size,fam); g.fillStyle=col;
      ft.lines.forEach((ln,j)=>g.fillText(ln,rtl?W-M:M,y+j*ft.size*1.15)); y+=ft.lines.length*ft.size*1.15+m*.02;
      g.fillStyle=L.accent; g.fillRect(rtl?W-M-m*.11:M,y,m*.11,m*.008); y+=m*.05; }
    const listW=wide?W*.46:W-2*M, bottom=H-M-(logoBottom?logoRoom:0), room=(c.text&&!wide?(bottom-y)*.62:bottom-y);
    const rowH=Math.min(m*(wide?.1:.15),room/Math.max(1,shown.length)), num=rowH*.62;
    if (!c.text||wide) y+=Math.max(0,(room-rowH*shown.length)/2);
    shown.forEach((st,j)=>{ const i=first+j, state=i<cur?"done":i===cur?"now":"next", ry=y+j*rowH, cx=rtl?W-M-num/2:M+num/2;
      g.globalAlpha=state==="next"?.35:state==="done"?.6:1;
      if (state==="now"){ const q=clamp01(a.title); g.fillStyle=rgba(L.accent,.18*q); roundRect(g,rtl?W-M-listW:M-num*.2,ry-rowH*.08,listW+num*.2,rowH*.96,rowH*.3); g.fill(); }
      g.beginPath(); g.arc(cx,ry+rowH*.4,num/2,0,Math.PI*2); g.fillStyle=state==="next"?"rgba(255,255,255,0)":L.accent; g.fill(); g.lineWidth=Math.max(1,m*.003); g.strokeStyle=L.accent; g.stroke();
      g.fillStyle=state==="next"?col:L.onAccent; g.textAlign="center"; g.font=fontOf(700,num*.5,famB); g.fillText(state==="done"?"✓":String(i+1),cx,ry+rowH*.4-num*.27);
      g.textAlign=rtl?"right":"left"; const tx0=rtl?W-M-num*1.35:M+num*1.35;
      const ft=fitText(g,st.title||"",{maxW:listW-num*1.5,size:rowH*.42,min:rowH*.28,lines:1,weight:state==="now"?700:500,fam}); g.font=fontOf(ft.weight,ft.size,fam);
      g.fillStyle=state==="now"?(onPhoto||!L.light?"#ffffff":L.text):col; g.fillText(ft.lines[0]||"",tx0,ry+rowH*.4-ft.size*.6); });
    g.globalAlpha=1; g.restore();
    if (c.text){ const tb=wide?{x:rtl?M:W*.54,y:M+(logoTop?logoRoom:0),w:W*.46-2*M+M,h:H-2*M-(logoTop?logoRoom:0)-(logoBottom?logoRoom:0),W,H}
        :{x:M,y:y+shown.length*rowH+m*.04,w:W-2*M,h:H-(y+shown.length*rowH+m*.04)-M-(logoBottom?logoRoom:0),W,H};
      words(g,tb,{rtl,eyebrow:"",title:"",text:c.text,cta:"",bar:false},L,a,{color:col,accent:L.accent,anchor:wide?"middle":"top",dim:.92,big:1.15}); }
  }
  g.restore();
  if (c.logoSpot&&c.logoSpot!=="none") drawLogo(g,W,H,L,c.logoSpot,{alpha:a.logo,layout,rtl,hasImg:!!img});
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
  if (lg&&lg.img){
    g.save();
    if (kind==="grow"){ const k=.82+.18*E.back(p); g.globalAlpha=E.out(p); g.translate(W/2,y+h/2); g.scale(k,k); g.drawImage(lg.img,-w/2,-h/2,w,h); }
    else if (kind==="wipe"){ const q=E.inOut(p); g.beginPath(); if (rtl) g.rect(x+w*(1-q),y-2,w*q+2,h+4); else g.rect(x-2,y-2,w*q+2,h+4); g.clip(); g.drawImage(lg.img,x,y,w,h);
      g.restore(); g.save(); if (q<1){ g.fillStyle=L.accent; const lx=rtl?x+w*(1-q):x+w*q; g.fillRect(lx-m*.004,y-h*.1,m*.008,h*1.2); } }
    else if (kind==="stripes"){ const q=step(local,A*.55,A*.45); g.globalAlpha=E.out(q); const k=.94+.06*E.out(q); g.translate(W/2,y+h/2); g.scale(k,k); g.drawImage(lg.img,-w/2,-h/2,w,h); }
    else if (kind==="drop"){ const q=E.bounce(p); g.globalAlpha=clamp01(p*4); g.drawImage(lg.img,x,y-(1-q)*H*.45,w,h); }
    else if (kind==="draw"&&lg.frames&&lg.frames.length){ const f=lg.frames, i=Math.min(f.length-1,Math.floor(p*(f.length-1)+.0001)); g.drawImage(f[i]||lg.img,x,y,w,h); }
    else g.drawImage(lg.img,x,y,w,h);
    g.restore();
  }
  if (line){ const q=step(local,Math.min(dur*.55,A*.75),.6); g.save(); g.globalAlpha=E.out(q); g.fillStyle=L.text; g.textAlign="center"; g.textBaseline="top"; g.direction=rtl?"rtl":"ltr";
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
  const tH=words(g,{x:m*.08,y:0,w:W-m*.16,h:H,W,H},card,L,DONE,{draw:false,align:"center",big:1.05});
  const block=lh+(lh?m*.07:0)+tH, y0=(H-block)/2;
  if (lg&&lg.img){ const q=E.out(step(local,0,.7)); g.save(); g.globalAlpha=q; g.drawImage(lg.img,(W-lw)/2,y0+(1-q)*m*.03,lw,lh); g.restore(); }
  const a={ panel:E.out(step(local,.3,.8)), title:E.out(step(local,.35,.7)), text:E.out(step(local,.65,.7)), cta:E.out(step(local,.9,.6)) };
  words(g,{x:m*.08,y:y0+lh+(lh?m*.07:0),w:W-m*.16,h:tH,W,H},card,L,{...DONE,...a},{color,accent:L.accent,align:"center",anchor:"top",big:1.05,dim:.92});
}

/* ---------- one video frame ---------- */
function slideAnim(kind,local,dur){
  const p=local/Math.max(.1,dur);
  return { img:kind==="zoom"?1+.12*p:1.02+.05*p, imgDx:kind==="slide"?-.03*p:0, imgAlpha:1,
    panel:E.out(step(local,.05,.8)), title:E.out(step(local,.25,.7)), text:E.out(step(local,.55,.7)), cta:E.out(step(local,.8,.6)), logo:1 };
}
function drawPart(g,W,H,R,part,local){
  if (part.type==="intro") return drawIntro(g,W,H,R,local,part.dur);
  if (part.type==="outro") return drawOutro(g,W,H,R,local,part.dur);
  const c=R.cards[part.index]; if (!c){ fillBg(g,W,H,R.look); return; }
  drawCard(g,W,H,c,R.look,slideAnim(R.anim,local,part.dur));
}
/** Draws the frame at time t (seconds), with the change from the part before during the first moments of each part. */
function drawFrame(g,R,t){
  const W=R.w, H=R.h, { part, prev, local }=partAt(R.tl,t), TR=Math.min(.7,part.dur*.35);
  g.save(); g.setTransform(1,0,0,1,0,0); g.globalAlpha=1; g.globalCompositeOperation="source-over";
  if (!prev||local>=TR){ drawPart(g,W,H,R,part,local); g.restore(); return; }
  const q=local/TR, kind=part.type==="slide"?R.anim:(part.type==="outro"?"fade":R.anim);
  drawPart(g,W,H,R,prev,prev.dur);           // the part before, as it ended
  g.save();
  if (kind==="slide"){ const e=E.expo(q); g.translate((1-e)*W*(R.rtl?-1:1),0); drawPart(g,W,H,R,part,local); }
  else if (kind==="rise"){ const e=E.out(q); g.globalAlpha=e; g.translate(0,(1-e)*H*.18); drawPart(g,W,H,R,part,local); }
  else if (kind==="stripes"){ const e=E.inOut(q), span=W+H*.35, x=-H*.35+span*e*1.25;
    g.beginPath(); if (R.rtl){ g.moveTo(W-x,0); g.lineTo(W,0); g.lineTo(W,H); g.lineTo(W-x-H*.35,H); } else { g.moveTo(0,0); g.lineTo(x,0); g.lineTo(x-H*.35,H); g.lineTo(0,H); }
    g.closePath(); g.clip(); drawPart(g,W,H,R,part,local); g.restore(); g.save();
    if (R.rtl){ g.translate(W,0); g.scale(-1,1); } stripes(g,W,H,e*1.25-.05,{width:.07,angle:.35}); }
  else { g.globalAlpha=kind==="zoom"?E.out(q):E.inOut(q); drawPart(g,W,H,R,part,local); }
  g.restore(); g.restore();
}

/* ---------- loading what a video or picture needs ---------- */
/** A drawable for a Library item: its picture, or a generated scene. Null for videos, documents or a picture that won't load. */
async function drawableFor(cfg,id,W,H){
  const m=id?mediaItem(cfg,id):null; if (!m) return null;
  if (m.kind==="scene") return mediaNode(cfg,id,{w:Math.min(W,1600),hh:Math.min(H,1600)});
  if (m.kind==="image") return loadImg(mediaUrl(m));
  return null;
}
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
/** Logo pictures for a look: the chosen version, or the white and colour logos for "auto". */
async function loadLogos(cfg,choice,{frames=false,accent="#ffcb08"}={}){
  const L=(cfg.site&&cfg.site.logos)||{}, versions=L.versions||[];
  const one=async id=>{ const v=versions.find(x=>x&&x.id===(id==="white"?L.white:id==="colour"?L.colour:id));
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
function lookFrom(colors,logos,logoSize){
  return { ...colors, onAccent:colors.accent&&isLightHex(colors.accent)?"#0b1630":"#ffffff", logoSize,
    logoFixed:logos.fixed||null, logoWhite:logos.white||null, logoColour:logos.colour||null };
}
const isLightHex = hex => { const c=hexRgb(hex); return !!c && (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255>.6; };
/** The Library overlay for a picture, when overlays are on. */
const overlayOf = (cfg,id,on) => on&&id ? overlayFor(cfg,id) : null;

/* ---------- playing and recording ---------- */
/** Plays a video on a canvas (with its music) for the preview. Returns { play, pause, seek, playing, time, destroy }. */
function player(canvas,R,{ audio=null, volume=.8, musicStart=0, fadeOut=true, onTime=()=>{} }={}){
  const g=canvas.getContext("2d"); let t=0, raf=0, t0=0, on=false, ac=null, src=null, gain=null;
  const draw=()=>{ drawFrame(g,R,Math.min(t,R.tl.total-.001)); onTime(t); };
  const stopAudio=()=>{ try { src&&src.stop(); } catch { /* already stopped */ } src=null; };
  const startAudio=()=>{ if (!audio) return; try {
    ac=ac||new AudioContext(); if (ac.state==="suspended") ac.resume();
    src=ac.createBufferSource(); src.buffer=audio; src.loop=true; gain=ac.createGain(); src.connect(gain).connect(ac.destination);
    const now=ac.currentTime; for (let s=0;s<=R.tl.total-t;s+=.1) gain.gain.setValueAtTime(musicLevel(t+s,R.tl.total,volume,fadeOut),now+s);
    src.start(now,(musicStart+t)%Math.max(.1,audio.duration)); } catch { /* sound can't play here */ } };
  const loop=now=>{ if (!on) return; t=(now-t0)/1000; if (t>=R.tl.total){ t=R.tl.total; draw(); pause(); return; } draw(); raf=requestAnimationFrame(loop); };
  function play(){ if (on) return; if (t>=R.tl.total-.05) t=0; on=true; t0=performance.now()-t*1000; startAudio(); raf=requestAnimationFrame(loop); }
  function pause(){ on=false; cancelAnimationFrame(raf); stopAudio(); onTime(t); }
  function seek(x){ const was=on; if (was) pause(); t=Math.max(0,Math.min(R.tl.total,x)); draw(); if (was) play(); }
  draw();
  return { play, pause, seek, playing:()=>on, time:()=>t, destroy(){ pause(); if (ac) ac.close().catch(()=>{}); } };
}
/** Records the video in real time. Returns { blob, type, ext }. onProgress(seconds). signal.aborted stops it. */
async function recordVideo(R,{ audio=null, volume=.8, musicStart=0, fadeOut=true, type, bitrate, onProgress=()=>{}, signal={aborted:false} }){
  const c=document.createElement("canvas"); c.width=R.w; c.height=R.h; const g=c.getContext("2d");
  drawFrame(g,R,0);
  const stream=c.captureStream(30);
  let ac=null, src=null;
  if (audio){
    ac=new AudioContext(); if (ac.state==="suspended") await ac.resume();
    src=ac.createBufferSource(); src.buffer=audio; src.loop=true;
    const gain=ac.createGain(), dest=ac.createMediaStreamDestination(); src.connect(gain).connect(dest);
    dest.stream.getAudioTracks().forEach(tr=>stream.addTrack(tr));
    const now=ac.currentTime+.05; for (let s=0;s<=R.tl.total+.2;s+=.1) gain.gain.setValueAtTime(musicLevel(s,R.tl.total,volume,fadeOut),now+s);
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
      drawFrame(g,R,Math.min(t,R.tl.total-.001)); onProgress(Math.min(t,R.tl.total)); };
    const iv=setInterval(tick,1000/30); const frame=()=>{ tick(); raf=requestAnimationFrame(frame); }; raf=requestAnimationFrame(frame);
  });
  rec.stop(); await done;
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

export { E, wrapLines, fitText, fillBg, cover, drawOverlay, stripes, words, drawLogo, drawCard, drawIntro, drawOutro, drawFrame, DONE,
  drawableFor, focusOf, loadLogos, loadFontsFor, lookFrom, overlayOf, player, recordVideo, loadAudio, canvasBlob, svgRatio };
