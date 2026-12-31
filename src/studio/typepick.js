import { edgeLine, stripePaths } from './edges';
import { featherStyleProps } from './feather';
/* ================= VISUAL TYPE PICKERS =================
   Every "choose a type" dropdown in the studio (section types, modal types, flows, flow items, background effects,
   picture reveals and shapes, section/modal/menu animation, menu styles, page layouts…) gets a picker that shows a
   small drawing or a looping mini animation of each choice next to its name.
   The original <select> stays in the page (hidden) and keeps its value: picking a tile sets select.value and fires
   "change", so whatever the studio did with the dropdown before happens exactly the same way.
   Previews are drawn from code (inline SVG and CSS), so there are no image files to load. */

/* ---------- colours of the little drawings (dark stage, like the site) ---------- */
const C={ fg:"#eef2fb", mu:"rgba(238,242,251,.42)", fa:"rgba(238,242,251,.16)", ac:"#ffcb08", bl:"#2a8fe0", mg:"#ed0677", cy:"#00aeef", pic:"#1b5da6", pic2:"#0d3f7a" };
const r=(x,y,w,hh,fill,rx=1.5)=>`<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${rx}" fill="${fill}"/>`;
const L=(x,y,w,c=C.mu)=>r(x,y,w,2.6,c,1.3);
const T=(x,y,w,s=5)=>r(x,y,w,s,C.fg,1.5);
const B=(x,y,w=22,c=C.ac)=>r(x,y,w,6.5,c,3.2);
const O=(x,y,w,hh,rx=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${rx}" fill="none" stroke="${C.mu}" stroke-width="1.2"/>`;
const cir=(x,y,rr,fill)=>`<circle cx="${x}" cy="${y}" r="${rr}" fill="${fill}"/>`;
const dots3=(x,y,c=C.mu)=>cir(x,y,.9,c)+cir(x+3,y,.9,c)+cir(x+6,y,.9,c);
/** A picture: blue sky, a sun and a hill. */
const P=(x,y,w,hh,rx=2)=>`<g><rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="${rx}" fill="${C.pic}"/>`+
  `<circle cx="${x+w*.72}" cy="${y+hh*.32}" r="${Math.max(1.5,Math.min(w,hh)*.12)}" fill="${C.ac}" opacity=".9"/>`+
  `<path d="M${x} ${y+hh} L${x} ${y+hh*.72} Q${x+w*.3} ${y+hh*.42} ${x+w*.58} ${y+hh*.74} T${x+w} ${y+hh*.66} L${x+w} ${y+hh} Z" fill="${C.pic2}"/></g>`;
const svg=body=>`<svg viewBox="0 0 120 80" aria-hidden="true" focusable="false">${body}</svg>`;
const nav=(y=5)=>r(8,y,14,3,C.fg)+L(70,y+.2,9)+L(83,y+.2,9)+L(96,y+.2,9)+r(108,y-.5,5,4,C.ac,1);
const dim=`<rect width="120" height="80" fill="rgba(4,9,21,.6)"/>`;
const pageBack=svg(nav()+T(10,18,52,6)+L(10,30,70)+L(10,35,60)+P(10,44,46,28)+P(62,44,48,28));

/* ---------- static drawings ---------- */
const SECTION={
  heroCarousel:svg(P(0,0,120,80,0)+dim+T(12,28,62,7)+L(12,40,48)+B(12,48)+`<path d="M5 37 l-3 3 3 3M115 37 l3 3 -3 3" stroke="${C.fg}" stroke-width="1.3" fill="none"/>`+cir(52,72,1.6,C.fg)+cir(58,72,1.6,C.mu)+cir(64,72,1.6,C.mu)+cir(70,72,1.6,C.mu)),
  hero:svg(P(0,0,120,80,0)+dim+nav()+T(12,30,74,8)+L(12,44,56)+L(12,49,44)+B(12,58,26)),
  chapters:svg(`<text x="10" y="22" font-size="9" fill="${C.ac}" font-family="monospace">01</text>`+T(26,15,40,5)+L(26,24,44)+`<text x="10" y="44" font-size="9" fill="${C.mu}" font-family="monospace">02</text>`+L(26,38,36,C.fg)+`<text x="10" y="64" font-size="9" fill="${C.mu}" font-family="monospace">03</text>`+L(26,58,30,C.fg)+P(78,12,34,56)),
  stats:svg(T(10,10,40,4)+[10,46,82].map(x=>`<text x="${x}" y="48" font-size="17" font-weight="600" fill="${C.fg}" font-family="sans-serif">${x===10?"24":x===46?"9k":"3+"}</text>`+L(x,56,24)).join("")+r(10,64,100,1,C.fa,0)),
  about:svg(P(8,12,46,56)+T(62,16,44,5)+L(62,28,48)+L(62,33,44)+L(62,38,46)+L(62,43,30)+B(62,54)),
  clients:svg(T(10,9,44,4)+[0,1,2,3].map(c=>[0,1].map(rw=>O(10+c*26,24+rw*24,22,16)+L(15+c*26,31+rw*24,12,C.fa)).join("")).join("")),
  grid:svg(T(10,8,40,4)+[0,1,2].map(i=>P(10+i*35,18,30,26)+L(10+i*35,49,26,C.fg)+L(10+i*35,55,22)+L(10+i*35,60,18)).join("")),
  accordion:svg(T(10,8,44,4)+[0,1,2,3].map(i=>{ const y=19+i*14+(i>0?10:0); return r(10,y,100,i===0?20:10,C.fa,2)+L(14,y+3.8,46,C.fg)+`<text x="104" y="${y+7.5}" font-size="8" fill="${C.ac}" font-family="sans-serif">${i===0?"−":"+"}</text>`+(i===0?L(14,y+11,70)+L(14,y+15,52):""); }).join("")),
  timeline:svg(T(10,10,44,4)+r(10,42,100,1.4,C.mu,0)+[14,40,66,92].map((x,i)=>cir(x,42.7,3,i===0?C.ac:C.fg)+L(x-8,52,18,C.fg)+L(x-8,57,14)+`<text x="${x-6}" y="34" font-size="6" fill="${C.mu}" font-family="monospace">'0${i+1}</text>`).join("")),
  flowStrip:svg(T(10,14,50,4)+[0,1,2].map(i=>B(10+i*36,38,24,i===0?C.ac:"rgba(238,242,251,.22)")+(i<2?dots3(38+i*36,41.3):"")).join("")+L(10,56,80)),
  pageBanner:svg(P(0,0,120,40,0)+`<rect width="120" height="40" fill="rgba(4,9,21,.4)"/>`+nav()+T(12,18,54,6)+L(12,28,40)+B(84,24,24)+L(10,52,90,C.fa)+L(10,58,70,C.fa)+L(10,64,80,C.fa)),
  banner:svg(r(0,0,120,80,"none",0)+P(0,20,120,40,0)+`<rect y="20" width="120" height="40" fill="rgba(4,9,21,.45)"/>`+T(12,32,60,6)+L(12,43,40)+B(86,36,24)),
  division:svg(P(8,10,44,40)+T(58,12,46,5)+L(58,22,48)+L(58,27,40)+B(58,36)+[0,1,2,3].map(i=>O(8+i*26.5,58,22.5,14)+L(12+i*26.5,63.5,14)).join("")),
  cta:svg(r(14,14,92,52,"rgba(42,143,224,.18)",6)+T(30,26,60,6)+L(36,38,48)+B(44,48,32)),
  features:svg(T(10,8,44,4)+[0,1,2].map(c=>[0,1].map(rw=>cir(15+c*35,28+rw*24,4,rw+c===0?C.ac:C.bl)+L(22+c*35,25+rw*24,20,C.fg)+L(22+c*35,30+rw*24,16)).join("")).join("")),
  quotes:svg(`<text x="10" y="36" font-size="32" fill="${C.ac}" font-family="serif">“</text>`+T(30,22,74,4.4)+L(30,32,70)+L(30,37,60)+cir(35,56,6,C.bl)+L(45,52,30,C.fg)+L(45,58,20)),
  quote:svg(T(10,8,50,4)+O(10,20,48,10)+O(62,20,48,10)+O(10,35,100,10)+O(10,50,100,14)+B(10,69,28)),
  contact:svg(T(10,8,50,4)+O(10,20,48,10)+O(62,20,48,10)+O(10,35,100,22)+B(10,64,28)),
  catalog:svg([0,1,2,3].map(i=>r(10+i*22,8,18,6,i===0?C.ac:C.fa,3)).join("")+[0,1,2].map(c=>[0,1].map(rw=>P(10+c*35,20+rw*30,30,18)+L(10+c*35,41+rw*30,20,C.fg)).join("")).join("")),
  blog:svg(T(10,8,36,4)+[0,1,2].map(i=>P(10+i*35,18,30,24)+`<text x="${10+i*35}" y="50" font-size="4.5" fill="${C.mu}" font-family="monospace">12 NOV</text>`+L(10+i*35,54,28,C.fg)+L(10+i*35,60,22)).join("")),
  photo:svg(`<defs><clipPath id="tpPhA"><path d="M20 70 V34 A40 30 0 0 1 100 34 V70Z"/></clipPath></defs><g clip-path="url(#tpPhA)" opacity=".75">`+P(20,4,80,66,0)+`</g>`+`<path d="M20 70 V34 A40 30 0 0 1 100 34 V70Z" fill="none" stroke="${C.ac}" stroke-width="1" stroke-dasharray="2 2"/>`),
  logo:svg(`<g transform="translate(36 26)"><path d="M0 0h14c11 0 18 7 18 14s-7 14-18 14H0Z" fill="${C.bl}"/><path d="M5 5h9c6 0 10 4 10 9s-4 9-10 9H5Z" fill="#0b1528"/><path d="M5 9 L14 9 M5 14 L18 14 M5 19 L14 19" stroke="${C.mg}" stroke-width="1.6"/>`+`<text x="36" y="20" font-size="11" font-weight="700" fill="${C.fg}" font-family="sans-serif">DORMA</text></g>`+L(46,62,28)),
  article:svg(T(22,10,62,6)+L(22,20,30,C.ac)+[28,33,38,43,51,56,61,66].map((y,i)=>L(22,y,i%4===3?50:76)).join("")),
  video:svg(P(14,10,92,52)+`<rect x="14" y="10" width="92" height="52" rx="2" fill="rgba(4,9,21,.35)"/>`+cir(60,36,10,"#ed1c24")+`<path d="M56.5 30.5 L66 36 L56.5 41.5Z" fill="#fff"/>`+L(14,68,50)),
  picks:svg(O(8,14,104,52,5)+[0,1,2].map(c=>P(15+c*25,24,20,20)+L(15+c*25,49,14,C.fg)).join("")+r(90,30,16,8,C.ac,4)+r(90,42,16,8,C.fa,4)),
  shop:svg(r(10,6,22,5,C.ac,2.5)+r(35,6,18,5,C.fa,2.5)+[0,1,2].map(c=>[0,1].map(rw=>P(10+c*34,16+rw*31,30,17)+L(10+c*34,35+rw*31,20,C.fg)+r(32+c*34,34+rw*31,8,4,C.ac,2)).join("")).join("")),
  services:svg(T(10,7,40,4)+[0,1].map(c=>T(10+c*52,18,30,4.4)+[0,1,2,3].map(rw=>r(10+c*52,27+rw*11,48,.8,C.fa,0)+cir(13+c*52,32+rw*11,1.6,c?C.mg:C.ac)+L(18+c*52,31+rw*11,26,C.fg)+`<path d="M${53+c*52} ${30+rw*11} l3 2 -3 2" stroke="${C.mu}" stroke-width="1" fill="none"/>`).join("")+B(10+c*52,72,18)).join("")),
  /* tabs, before / after, moving strip, tile grid (moresections.js) */
  tabs:svg(T(10,8,40,4)+[0,1,2].map(i=>L(12+i*30,22,22,i===0?C.fg:C.mu)).join("")+r(10,27,26,1.6,C.ac,0)+r(10,28,100,.6,C.fa,0)+L(10,38,42,C.fg)+L(10,44,46)+L(10,49,38)+B(10,58,22)+P(62,36,48,34)),
  infiniteCanvas:svg(`<rect x="8" y="8" width="104" height="64" rx="3" fill="#faf8f4"/><rect x="16" y="16" width="38" height="26" rx="3" fill="${C.pic2}"/><rect x="68" y="12" width="30" height="18" rx="3" fill="${C.ac}"/><rect x="62" y="38" width="40" height="28" rx="3" fill="${C.pic2}"/><rect x="22" y="52" width="32" height="18" rx="3" fill="${C.ac}"/>`),
  bigType:svg(`<rect x="8" y="8" width="104" height="64" rx="3" fill="#fff"/><text x="60" y="38" text-anchor="middle" font-size="25" font-weight="900" fill="${C.ac}">IDEAS</text><text x="60" y="68" text-anchor="middle" font-size="32" font-weight="900" fill="${C.pic2}">REAL</text>`),
  tunnel:svg(`<rect x="8" y="8" width="104" height="64" rx="3" fill="#05060a"/><path d="M12 12 34 22V58L12 70zM40 26 50 30V50L40 54z" fill="#4fe6ee"/><path d="M108 12 86 22V58l22 12zM80 26 70 30V50l10 4z" fill="#ff8a75"/><path d="M44 16h32M50 24h20M55 31h10" stroke="#fff" stroke-width="2"/>`),
  glassNav:svg(`<rect x="8" y="8" width="104" height="64" rx="3" fill="#d9c2f2"/><circle cx="84" cy="42" r="21" fill="#ffc46b"/><rect x="16" y="15" width="46" height="15" rx="3" fill="rgba(255,255,255,.75)"/><rect x="16" y="33" width="46" height="15" rx="3" fill="rgba(255,255,255,.75)"/><rect x="16" y="51" width="46" height="15" rx="3" fill="rgba(255,255,255,.75)"/>`),
  hotspots:svg(P(8,8,104,64)+[[36,26],[78,34],[56,54]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="6" fill="${i===1?C.ac:"rgba(8,14,28,.7)"}" stroke="#fff" stroke-width="1.4"/><path d="M${x-2.6} ${y}h5.2M${x} ${y-2.6}v5.2" stroke="${i===1?"#0b1630":"#fff"}" stroke-width="1.2"/>`).join("")+r(66,43,34,8,"#fff",4)+r(71,46.2,24,1.8,"#0b1630",1)),
  scratch:svg(P(8,8,104,64)+`<path d="M8 8H112V72H8Z M22 52 L44 26 L58 40 L84 18 L100 34 L74 60 L56 50 L38 64Z" fill="#c3c8ce" fill-rule="evenodd"/><circle cx="92" cy="46" r="10" fill="#d9aa4e" stroke="#7d5614" stroke-width="1.5"/>`),
  magnifier:svg(P(8,8,104,64)+`<circle cx="72" cy="36" r="19" fill="${C.pic2}"/><path d="M55 44 Q66 28 74 38 T90 34" stroke="${C.ac}" stroke-width="5" fill="none"/><circle cx="72" cy="36" r="19" fill="none" stroke="#d5d9e0" stroke-width="3"/><path d="M86 50 L100 65" stroke="#d5d9e0" stroke-width="5" stroke-linecap="round"/>`),
  beforeAfter:svg(`<defs><clipPath id="tpBA"><rect x="12" y="10" width="48" height="60"/></clipPath></defs>`+P(12,10,96,60)+`<g clip-path="url(#tpBA)"><rect x="12" y="10" width="96" height="60" fill="#5b6273"/><path d="M12 70 L12 52 Q40 34 70 52 L108 46 L108 70Z" fill="#3a3f4b"/></g>`+r(59,10,2,60,"#fff",0)+cir(60,40,7,"rgba(5,6,10,.7)")+`<circle cx="60" cy="40" r="7" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M57 37.5 l-2.5 2.5 2.5 2.5 M63 37.5 l2.5 2.5 -2.5 2.5" stroke="#fff" stroke-width="1" fill="none"/>`),
  marquee:svg(T(38,10,44,4)+`<g transform="rotate(-4 60 44)">`+r(-4,30,128,26,"rgba(42,143,224,.25)",0)+[0,1,2,3,4].map(i=>r(4+i*26,38,18,10,i%2?C.fg:"rgba(238,242,251,.45)",2)).join("")+`</g>`+`<path d="M96 66 h14 m-4 -3 l4 3 -4 3" stroke="${C.ac}" stroke-width="1.2" fill="none"/>`),
  bento:svg(P(10,8,48,44)+r(62,8,22,20,C.fa,2)+r(88,8,22,44,"rgba(237,6,119,.35)",2)+P(62,32,22,20)+r(10,56,22,18,"rgba(255,203,8,.35)",2)+P(36,56,74,18)),
  /* 3D slider, Lottie animation, 3D hero (slider3d.js, lottiesite.js, hero3d.js) */
  slider3d:svg(T(38,6,44,4)+`<g opacity=".55"><path d="M10 22 L34 28 L34 62 L10 68Z" fill="${C.pic2}"/><path d="M110 22 L86 28 L86 62 L110 68Z" fill="${C.pic2}"/></g>`+P(36,18,48,52)+cir(54,76,1.6,C.mu)+cir(60,76,1.8,C.ac)+cir(66,76,1.6,C.mu)),
  lottie:svg(`<circle cx="60" cy="36" r="22" fill="rgba(42,143,224,.18)"/><path d="M44 40 q8 -18 16 0 t16 0" stroke="${C.ac}" stroke-width="3" fill="none" stroke-linecap="round"/>`+cir(52,28,3,C.mg)+cir(70,26,2.4,C.cy)+L(40,66,40,C.fg)+L(46,72,28)),
  hero3d:svg(`<defs><linearGradient id="tpH3" x1="0" x2="1"><stop offset="0" stop-color="${C.pic2}"/><stop offset=".5" stop-color="${C.pic}"/><stop offset="1" stop-color="${C.pic2}"/></linearGradient></defs><path d="M0 8 Q30 0 60 8 T120 8 V80 H0Z" fill="url(#tpH3)"/>`+`<path d="M0 60 Q30 50 60 60 T120 58 V80 H0Z" fill="${C.pic2}"/>`+dim+nav(12)+T(12,34,70,8)+L(12,48,52)+B(12,58,26)),
  /* 3D object on scroll (turn3dsite.js) */
  turn3d:svg(`<path d="M66 24 l22 -8 20 8 v32 l-20 9 -22 -9z" fill="${C.pic2}"/><path d="M66 24 l22 9 v32 l-22 -9z" fill="${C.ac}"/><path d="M88 33 l20 -9 v32 l-20 9z" fill="${C.pic}"/><path d="M70 72 q18 6 36 -1 m-5 -3 l5 3 -3 5" stroke="${C.ac}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`+T(10,26,40,5)+L(10,37,40)+L(10,43,34)+B(10,53,22)),
  /* sections with 3D models (modelsite.js) */
  modelHero:svg(`<g transform="rotate(16 86 40)" opacity=".85">`+r(66,-10,11,100,C.bl)+r(80,-10,11,100,C.mg)+r(94,-10,11,100,C.ac)+`</g>`+`<g transform="translate(66 18) scale(1.1)"><path d="M0 6 l18 -6 18 6 v28 l-18 7 -18 -7z" fill="${C.pic2}"/><path d="M0 6 l18 7 v28 l-18 -7z" fill="${C.ac}"/><path d="M18 13 l18 -7 v28 l-18 7z" fill="${C.pic}"/></g>`+T(10,24,42,7)+T(10,34,30,7)+L(10,47,38)+B(10,56,24)),
  modelGallery:svg(r(8,8,66,44,C.fa,3)+`<g transform="translate(26 12) scale(0.86)"><path d="M0 6 l18 -6 18 6 v28 l-18 7 -18 -7z" fill="${C.pic2}"/><path d="M0 6 l18 7 v28 l-18 -7z" fill="${C.ac}"/><path d="M18 13 l18 -7 v28 l-18 7z" fill="${C.pic}"/></g>`+T(80,16,30,5)+L(80,26,30)+L(80,31,22)+[0,1,2,3,4].map(i=>O(8+i*21,58,18,15,2)+`<path d="M${13+i*21} 63 h8 v6 h-8z" fill="${i?C.mu:C.ac}"/>`).join("")),
  modelTour:svg(r(8,10,68,60,C.fa,3)+`<g transform="translate(22 18) scale(1.05)"><path d="M0 6 l18 -6 18 6 v28 l-18 7 -18 -7z" fill="${C.pic2}"/><path d="M0 6 l18 7 v28 l-18 -7z" fill="${C.ac}"/><path d="M18 13 l18 -7 v28 l-18 7z" fill="${C.pic}"/></g>`+cir(34,32,4,C.fg)+cir(52,44,4,C.mg)+cir(44,22,4,C.fg)+[0,1,2].map(i=>cir(86,22+i*14,3.4,i===1?C.mg:C.mu)+L(93,20.6+i*14,20,i===1?C.fg:C.mu)).join("")+L(82,62,30)),
  modelMenu:svg([0,1,2,3].map(i=>T(10,12+i*15,i===1?50:40-i*3,i===1?8:6)).join("")+`<rect x="8" y="9" width="58" height="16" fill="rgba(4,9,21,.45)"/><rect x="8" y="40" width="58" height="34" fill="rgba(4,9,21,.45)"/>`+`<g transform="translate(76 20) scale(1.0)"><path d="M0 6 l18 -6 18 6 v28 l-18 7 -18 -7z" fill="${C.pic2}"/><path d="M0 6 l18 7 v28 l-18 -7z" fill="${C.ac}"/><path d="M18 13 l18 -7 v28 l-18 7z" fill="${C.pic}"/></g>`),
  /* free layout (freelayoutsite.js): boxes placed on a grid, overlapping */
  freeLayout:svg([0,1,2,3,4,5].map(i=>r(8+i*17.5,6,.6,68,C.fa,0)).join("")+P(10,14,58,46)+r(50,26,56,34,"rgba(238,242,251,.14)",3)+T(56,32,40,5)+L(56,42,34)+B(56,50,20)+`<circle cx="100" cy="66" r="8" fill="none" stroke="${C.mg}" stroke-width="1.6"/>`),
  /* project brief form, what are you planning (briefsite.js) */
  brief:svg(T(10,6,44,4)+[0,1,2,3].map(i=>cir(16+i*16,20,4,i<2?C.ac:C.fa)).join("")+r(16,19.4,48,1.2,C.fa,0)+[0,1,2].map(i=>r(10+i*34,32,30,10,i===1?"rgba(255,203,8,.3)":"rgba(238,242,251,.1)",5)).join("")+L(10,50,60)+O(10,55,100,10,3)+B(88,69,22)),
  printForms:svg(T(10,6,44,4)+[0,1,2,3].map(i=>O(10+i*18,18,6,6,1.5)+L(18+i*18,20,8)).join("")+[0,1,2].map(i=>O(10+i*24,32,6,6,1.5)+L(18+i*24,34,13)).join("")+O(10,46,100,12,3)+T(16,50,30,4)+B(88,69,22)),
  /* On press (presssite.js) and On the street (streetsite.js) */
  pressHero:svg(r(0,0,120,80,"#fff",0)+`<g style="mix-blend-mode:multiply"><rect x="14" y="10" width="74" height="46" fill="#19b5e8"/><rect x="24" y="15" width="74" height="46" fill="#ee2a8a" style="mix-blend-mode:multiply"/><rect x="34" y="20" width="74" height="46" fill="#ffd21f" style="mix-blend-mode:multiply"/></g>`+r(8,58,56,8,"#0b1528")+r(8,69,34,5,"#0b1528")),
  pressIntro:svg(r(0,0,120,80,"#fff",0)+r(8,10,86,9,"#0b1528")+r(8,22,66,9,"#0b1528")+r(8,36,24,6,"#0b1528",3)+P(0,48,120,32,0)),
  pressState:svg(r(0,0,120,80,"#fff",0)+[[8,14,40],[52,14,46],[8,30,58],[70,30,34],[8,46,30],[42,46,52],[8,62,44]].map(([x,y,w],i)=>`<rect x="${x}" y="${y}" width="${w}" height="9" fill="#0b1528" opacity="${i<3?1:i===3?.55:.16}"/>`).join("")),
  pressFan:svg(r(0,0,120,80,C.ac,0)+r(8,8,40,6,"#0b1528")+r(72,8,34,3,"#0b1528")+[-3,-2,-1,1,2,3,0].map(i=>`<g transform="rotate(${i*13} 60 104) translate(0 ${i===0?-5:0})"><rect x="49" y="30" width="22" height="54" fill="#fff" stroke="rgba(11,21,40,.25)" stroke-width=".6"/><rect x="51" y="32" width="18" height="26" fill="${i%2?C.pic:C.bl}"/></g>`).join("")),
  pressSheets:svg(r(0,0,120,80,"#fff",0)+[[-5,6],[4,12],[-2,20]].map(([a,y])=>`<g transform="rotate(${a} 60 ${y+26})">`+r(18,y,84,52,"#fff",1)+`<rect x="18" y="${y}" width="84" height="52" fill="none" stroke="rgba(11,21,40,.35)" stroke-width=".7"/>`+P(21,y+3,78,46,0)+`</g>`).join("")),
  pressCards:svg(r(0,0,120,80,C.ac,0)+[[8,-4],[44,3],[80,6]].map(([x,a])=>`<g transform="rotate(${a} ${x+16} 40)">`+r(x,14,33,52,"#fff",0)+P(x+2.5,16.5,28,22,0)+r(x+3,43,20,4,"#0b1528")+r(x+3,51,26,2,"rgba(11,21,40,.5)")+r(x+3,56,22,2,"rgba(11,21,40,.5)")+`</g>`).join("")),
  pressFollow:svg(r(0,0,120,80,"#fff",0)+P(0,0,56,80,0)+r(64,10,46,6,"#0b1528")+r(64,20,38,2.4,"rgba(11,21,40,.5)")+r(64,42,36,5,"#0b1528")+r(64,51,44,2.4,"rgba(11,21,40,.5)")+r(64,58,20,6,"#0b1528",3)),
  pressContact:svg(r(0,0,120,80,"#0b2a52",0)+r(10,10,100,60,"#fff",0)+[0,1,2,3,4].map(i=>cir(10,16+i*12,3,"#0b2a52")+cir(110,16+i*12,3,"#0b2a52")).join("")+r(20,18,60,6,"#0b1528")+r(20,34,36,14,C.ac)+`<rect x="62" y="34" width="36" height="14" fill="none" stroke="#0b1528"/><rect x="20" y="53" width="78" height="10" fill="none" stroke="#0b1528"/>`),
  streetGate:svg(r(0,0,120,80,C.ac,0)+`<text x="60" y="52" text-anchor="middle" font-size="36" font-weight="900" textLength="100" lengthAdjust="spacingAndGlyphs" fill="${C.pic}" font-family="sans-serif">NAME</text>`+r(10,64,34,3,"#0b1528")),
  streetHero:svg(P(0,0,120,80,0)+dim+r(8,34,92,13,C.fg)+r(8,50,58,13,C.fg)+r(8,68,26,6,C.ac)),
  streetRoad:svg(r(0,0,120,80,C.ac,0)+r(6,28,20,8,"#0b1528")+r(6,39,16,8,"#0b1528")+P(34,20,28,44,0)+P(68,10,34,34,0)+P(108,24,28,40,0)+`<path d="M100 72h12m-4-4 4 4-4 4" stroke="#0b1528" stroke-width="1.6" fill="none"/>`),
  streetList:svg([[8,72],[23,92],[38,60],[53,84],[68,50]].map(([y,w],i)=>r(8,y,w,10,i===1?C.ac:C.fg)).join("")+`<g transform="rotate(5 90 36)">`+P(72,22,36,27,0)+`</g>`),
  streetFull:svg(P(0,0,120,48,0)+`<rect width="120" height="48" fill="rgba(4,9,21,.45)"/>`+r(8,24,60,9,C.fg)+L(8,38,46)+P(0,50,120,30,0)+`<rect y="50" width="120" height="30" fill="rgba(4,9,21,.55)"/>`+r(8,62,44,9,C.fg)),
  streetPanels:svg(P(0,0,18,80,0)+P(20,0,58,80,0)+P(80,0,18,80,0)+P(100,0,20,80,0)+r(26,52,38,7,C.fg)+L(26,63,42,C.fg)+r(26,69,18,5,C.ac)),
  /* On screen, On show, On the wall, On the cover (screensite.js, showsite.js, wallsite.js, coversite.js) and their carousel (slidesite.js) */
  screenOpen:svg(r(0,0,120,80,"#121413",0)+T(8,24,40,7)+T(8,35,30,7)+B(8,50)+`<g transform="translate(66 14)"><path d="M0 12 l20 -10 20 10 -20 10z" fill="#4e8fd0"/><path d="M0 12 l20 10 v28 l-20 -10z" fill="${C.ac}"/><path d="M20 22 l20 -10 v28 l-20 10z" fill="${C.pic}"/></g>`),
  screenIntro:svg(r(0,0,120,80,"#121413",0)+P(38,16,44,48,3)+`<rect x="22" y="8" width="76" height="64" rx="3" fill="none" stroke="${C.mu}" stroke-dasharray="3 3"/>`+T(26,34,68,10)),
  screenServices:svg(r(0,0,120,80,"#121413",0)+[[6,6,53,32],[61,6,53,32],[6,41,34,33],[43,41,34,33],[80,41,34,33]].map(([x,y,w,hh],i)=>P(x,y,w,hh,1)+T(x+4,y+hh-8,w*.4,3)+cir(x+w-6,y+hh-6,2.6,i===1?C.ac:"rgba(255,255,255,.4)")).join("")),
  screenDetail:svg(P(0,0,120,80,0)+dim+T(8,46,58,10)+L(8,60,46)+r(114,20,2,40,C.fa,1)+r(114,30,2,12,C.ac,1)),
  screenWork:svg(r(0,0,120,80,"#f3efe6",0)+P(6,6,64,32,0)+P(74,6,40,32,0)+P(6,42,40,32,0)+P(50,42,64,32,0)),
  screenCards:svg(r(0,0,120,80,"#121413",0)+[6,44,82].map((x,i)=>`<rect x="${x}" y="14" width="33" height="52" rx="2" fill="${i===1?"rgba(255,203,8,.28)":"rgba(255,255,255,.06)"}" stroke="${C.fa}"/>`+T(x+4,42,20,4)+L(x+4,50,24)+L(x+4,55,18)).join("")),
  screenContact:svg(r(0,0,120,80,"#121413",0)+T(8,14,44,8)+[34,46,58].map(y=>r(8,y,46,1,C.fa,0)+L(8,y+5,24,C.fg)).join("")+O(64,10,48,60,3)+[18,30].map(y=>r(69,y,38,8,C.fa)).join("")+r(69,42,38,12,C.fa)+B(69,59,38)),
  showOpen:svg(r(0,0,120,80,"#f5f6f8",0)+r(8,14,104,22,"#101828",3)+`<g transform="translate(40 24)"><path d="M0 4 h40 v32 h-40z" fill="#fff" stroke="rgba(16,24,40,.2)"/><path d="M24 4 h16 v32 h-28z" fill="${C.ac}"/><path d="M14 36 h26 v-10z" fill="${C.mg}"/></g>`+`<ellipse cx="60" cy="64" rx="28" ry="4" fill="rgba(16,24,40,.18)"/>`),
  showIntro:svg(r(0,0,120,80,"#f5f6f8",0)+r(6,10,108,60,"#dfeaf5",10)+r(16,26,40,7,"#101828")+r(16,36,30,7,"#101828")+r(16,52,22,7,C.ac,3.5)+r(70,20,30,38,"#fff",2)+r(70,44,30,14,C.bl,2)),
  showServices:svg(r(0,0,120,80,"#f5f6f8",0)+[14,28,42,56].map((y,i)=>r(8,y,[42,50,36,44][i],7,i===1?"#101828":"rgba(16,24,40,.3)")).join("")+r(68,10,44,60,"#fff",9)+r(80,22,20,34,C.bl,1)+`<ellipse cx="90" cy="60" rx="15" ry="3" fill="rgba(16,24,40,.15)"/>`),
  showDetail:svg(r(0,0,120,80,"#f5f6f8",0)+[[6],[44],[82]].map(([x],i)=>r(x,10,33,60,"#fff",6)+r(x+10,18,13,20,[C.bl,C.ac,C.mg][i],1)+r(x+5,48,18,3.4,"#101828")+r(x+5,55,23,2.4,"rgba(16,24,40,.35)")).join("")),
  showWork:svg(r(0,0,120,80,"#f5f6f8",0)+P(12,8,20,24,1)+P(38,14,28,18,1)+P(72,6,18,26,1)+r(6,32,108,3,"#fff",0)+r(6,35,108,1,"rgba(16,24,40,.2)",0)+P(18,48,30,20,1)+P(56,42,20,26,1)+P(82,50,24,18,1)+r(6,68,108,3,"#fff",0)+r(6,71,108,1,"rgba(16,24,40,.2)",0)),
  showCards:svg(r(0,0,120,80,"#f5f6f8",0)+[["#101828",C.fg],[C.ac,"#101828"],[C.bl,"#fff"]].map(([a,b],i)=>r(6+i*38,12,33,56,a,8)+r(12+i*38,20,20,5,b)+r(12+i*38,52,22,2.4,b)+r(12+i*38,57,16,2.4,b)).join("")),
  showContact:svg(r(0,0,120,80,"#f5f6f8",0)+r(6,10,108,60,"#101828",12)+T(16,28,34,7)+T(16,39,26,7)+[20,34,48].map(y=>r(64,y,42,10,"rgba(255,255,255,.18)",5)+L(69,y+3.8,18,C.fg)).join("")),
  wallOpen:svg([["#0072bc",0,0],[C.ac,41,0],[C.mg,82,0],["#14171c",0,41],["#0072bc",41,41],[C.ac,82,41]].map(([c,x,y],i)=>`<g transform="rotate(${[-3,2,4,3,-2,-4][i]} ${x+19} ${y+19})">`+r(x+1,y+1,37,37,c,0)+cir(x+27,y+13,8,i%2?"#14171c":"#fff")+r(x+5,y+30,18,4,i===1||i===5?"#14171c":"#fff")+`</g>`).join("")),
  wallIntro:svg(r(0,0,78,52,"#0072bc",0)+T(8,24,52,9)+T(8,36,38,9)+P(78,0,42,52,0)+r(0,52,58,28,C.ac,0)+r(8,62,30,3,"#14171c")+r(58,52,31,28,"#14171c",0)+`<path d="M58 80a28 28 0 0 1 28-28h3v28z" fill="${C.mg}"/>`+r(89,52,31,28,C.mg,0)+cir(104.5,66,9,"#fff")),
  wallServices:svg(r(0,0,120,80,C.ac,0)+[["#0072bc",10,54,44,-3],[C.mg,58,52,50,3],["#14171c",20,34,38,4],["#0072bc",62,31,42,-4],[C.mg,34,12,48,8]].map(([c,x,y,w,a])=>`<g transform="rotate(${a} ${x+w/2} ${y+8})">`+r(x,y,w,17,c,0)+r(x+5,y+6,w*.6,5,"#fff")+`</g>`).join("")),
  wallDetail:svg(P(0,0,30,40,0)+r(30,0,30,40,"#0072bc",0)+P(60,0,30,40,0)+r(90,0,30,40,C.mg,0)+r(0,40,30,40,C.ac,0)+P(30,40,30,40,0)+r(60,40,30,40,"#14171c",0)+P(90,40,30,40,0)+T(34,26,18,4)+T(94,26,18,4)+r(4,66,18,4,"#14171c")+T(64,66,18,4)),
  wallWork:svg(r(0,0,120,80,"#14171c",0)+[0,1,2,3].map(c=>[-14,24,62].map(y=>P(4+c*29,y+(c%2?12:0),25,34,0)).join("")).join("")),
  wallCards:svg(r(0,0,120,80,"#fff",0)+[["#0072bc",C.ac],[C.mg,"#fff"],[C.ac,"#14171c"]].map(([a,b],i)=>r(6+i*38,8,33,64,a,0)+cir(22.5+i*38,26,11,b)+r(11+i*38,48,20,5,i===2?"#14171c":"#fff")+r(11+i*38,58,22,2.4,i===2?"#14171c":"#fff")).join("")),
  wallContact:svg(r(0,0,120,80,"#fff",0)+r(6,8,70,9,"#14171c")+[["#0072bc"],[C.mg],["#14171c"]].map(([a],i)=>r(6+i*38,28,33,44,a,0)+T(11+i*38,34,22,5)+L(11+i*38,62,18,C.fg)).join("")),
  coverOpen:svg(r(0,0,120,80,"#f7f2e8",0)+P(5,5,110,70,0)+`<rect x="5" y="5" width="110" height="70" fill="rgba(20,14,8,.35)"/><text x="60" y="25" text-anchor="middle" font-size="22" textLength="98" lengthAdjust="spacingAndGlyphs" fill="#fff" font-family="serif">Name</text>`+r(11,54,46,6,"#fff")+r(11,63,32,6,"#fff")+[50,58,66].map(y=>r(84,y,25,.8,"#fff",0)+r(84,y+2.6,18,2.4,"#fff")).join("")),
  coverIntro:svg(r(0,0,120,80,"#f7f2e8",0)+r(8,8,104,.8,"#211c17",0)+r(8,14,78,9,"#211c17")+r(8,26,54,9,"#211c17")+[42,46,50].map(y=>r(52,y,27,1.8,"rgba(33,28,23,.5)")+r(84,y,27,1.8,"rgba(33,28,23,.5)")).join("")+P(8,58,104,22,0)),
  coverServices:svg(r(0,0,120,80,"#f7f2e8",0)+P(8,12,34,56,0)+[14,27,40,53,66].map((y,i)=>r(52,y,[30,22,34,26,20][i],4,"#211c17")+`<path d="M${86} ${y+3.4}h22" stroke="#211c17" stroke-width="1" stroke-dasharray="1 2"/>`).join("")),
  coverDetail:svg(r(0,0,120,80,"#f7f2e8",0)+P(6,6,62,31,0)+r(76,12,32,6,"#211c17")+[23,27,31].map(y=>r(76,y,34,1.8,"rgba(33,28,23,.5)")).join("")+P(52,43,62,31,0)+r(6,49,32,6,"#211c17")+[60,64,68].map(y=>r(6,y,36,1.8,"rgba(33,28,23,.5)")).join("")),
  coverWork:svg(r(0,0,120,80,"#f7f2e8",0)+P(6,6,58,34,0)+P(80,4,30,38,0)+P(6,48,30,26,0)+P(44,46,68,30,0)),
  coverCards:svg(r(0,0,120,80,"#211c17",0)+[8,46,84].map((x,i)=>(i?r(x-6,14,.8,52,C.mu,0):"")+r(x,16,24,6,"#f7f2e8")+[32,37,42,47].map(y=>L(x,y,28)).join("")).join("")),
  coverContact:svg(r(0,0,120,80,"#f7f2e8",0)+`<g transform="rotate(-2 60 40)">`+r(10,12,100,56,"#fffdf8",0)+r(60,18,.8,44,"rgba(33,28,23,.4)",0)+r(17,24,32,6,"#211c17")+r(17,34,24,6,"#211c17")+r(93,17,11,14,C.bl,0)+[38,48,58].map(y=>r(67,y,36,.8,"rgba(33,28,23,.5)",0)).join("")+`</g>`),
  styleDots:svg([[0,0,1],[0,1,1],[0,2,1],[0,3,1],[0,4,1],[1,0,1],[1,4,1],[2,0,1],[2,4,1],[3,1,1],[3,2,1],[3,3,1],[6,0,1],[7,0,1],[8,0,1],[6,1,1],[6,2,1],[7,2,1],[8,2,1],[6,3,1],[6,4,1],[7,4,1],[8,4,1],[11,0,1],[11,1,1],[11,2,1],[11,3,1],[11,4,1],[12,4,1],[13,4,1]].map(([x,y],i)=>r(18+x*6,14+y*6,3,3,i%6?C.fg:C.ac,0)).join("")+[[8,8],[108,12],[102,40],[12,44],[60,8],[96,24]].map(([x,y])=>r(x,y,2,2,C.mu,0)).join("")+T(18,56,46,5)+B(18,66,24)),
  styleScreens:svg(r(16,14,72,48,"#15171c",3)+P(19,17,66,40,1)+r(10,62,84,4,C.fg,2)+r(74,34,22,32,"#15171c",3)+P(76,36,18,28,1)+r(96,44,12,22,"#15171c",3)+P(97.4,46,9.2,18,1)),
  stylePhoneVideo:svg(T(10,24,40,7)+T(10,35,28,7)+L(10,48,36)+B(10,56,22)+`<g transform="rotate(6 86 40)">`+r(70,5,34,70,"#15171c",7)+P(73,11,28,54,2)+r(81,7.4,12,2.2,"#3a3d45")+cir(87,38,7,"rgba(255,255,255,.92)")+`<path d="M85 34.6v6.8l5.4-3.4z" fill="#15171c"/></g>`),
  styleDotsVideo:svg([[0,0],[0,1],[0,2],[0,3],[1,0],[1,3],[2,0],[2,3],[3,1],[3,2]].map(([x,y],i)=>r(12+x*6,28+y*6,3.4,3.4,i%4?C.fg:C.ac,0)).join("")+[[42,24],[48,34],[46,46],[54,40],[52,56],[56,20]].map(([x,y])=>r(x,y,2.4,2.4,C.mu,0)).join("")+[0,1,2,3,4,5,6,7,8].flatMap(y=>[0,1].map(x=>r(64+x*5,11+y*6.6,3.6,3.6,(x+y)%3?C.fg:C.ac,0))).join("")+P(74,10,32,60,3)+cir(90,40,7,"rgba(255,255,255,.92)")+`<path d="M88 36.6v6.8l5.4-3.4z" fill="#15171c"/>`),
  cmykReveal:svg(r(14,10,24,60,"#00a4e4")+r(38,10,24,60,"#ed0677")+r(62,10,22,60,"#ffd400")+r(84,10,22,60,"#1b1c20")+`<circle cx="60" cy="40" r="15" fill="#fff" opacity=".85"/>`),
  cutReveal:svg(r(26,6,68,68,"#fff",2)+`<circle cx="60" cy="40" r="25" fill="#ed0677"/><circle cx="60" cy="40" r="25" fill="none" stroke="#1b1c20" stroke-width="2" stroke-dasharray="5 4"/><path d="M94 74V46L66 74Z" fill="#c9ccd2"/>`),
  bindReveal:svg(`<path d="M60 16C46 8 28 8 14 12V64C28 60 46 60 60 68Z" fill="#fff"/><path d="M60 16C74 8 92 8 106 12V64C92 60 74 60 60 68Z" fill="#e7e9ee"/>`+r(59,24,2,8,"#3a3a3c")+r(59,50,2,8,"#3a3a3c")),
  sceneFactory:svg(P(46,3,28,20,2)+r(28,18,64,18,"#2b2d33",5)+cir(44,27,4,"#ffcb08")+cir(60,27,4,"#e7e9ee")+cir(76,27,4,"#ed0677")+P(8,44,40,28,2)+P(53,44,16,30,2)+P(74,44,38,18,2)+r(74,65,38,9,C.ac,2)),
  sceneHub:svg([52,40,28].map((y,i)=>`<path d="M40 ${y-14}L72 ${y}L40 ${y+14}L8 ${y}Z" fill="${["#0b2a52",C.ac,"#fff"][i]}" opacity=".92"/>`).join("")+[28,40,52].map(y=>r(76,y-1,8,1.6,C.mu,0)+T(87,y-2,24,4)).join("")),
  sceneEcosystem:svg(`<ellipse cx="60" cy="40" rx="42" ry="28" fill="none" stroke="${C.ac}" stroke-width="1.6"/>`+cir(60,40,12,C.ac)+[[60,12],[96,26],[96,54],[60,68],[24,54],[24,26]].map(([x,y])=>cir(x,y,6.5,"#fff")).join("")),
  scenePhysical:svg(P(8,18,48,40,2)+r(40,42,20,20,"#fff",2)+r(43,45,5,5,"#15171c",0)+r(52,45,5,5,"#15171c",0)+r(43,54,5,5,"#15171c",0)+r(53,55,4,4,"#15171c",0)+r(76,6,34,66,"#15171c",6)+P(79,10,28,30,2)+r(79,40,28,28,"#fff",0)+r(82,44,18,4,"#15171c",1)+r(82,58,22,6,C.ac,3)),
  sceneUpdate:svg(r(24,6,72,20,"#fff",3)+r(30,11,28,3,"#a9aeb9",1)+r(30,17,40,5,C.ac,1)+cir(94,8,6,"#1f8a4c")+[[10,34,56,36],[72,34,26,36]].map(([x,y,w,h])=>r(x,y,w,h,"#fff",2)+r(x+4,y+13,w*.6,5,C.ac,1)+r(x+4,y+24,w-10,2.4,"#a9aeb9",1)).join("")),
  printReveal:svg(r(12,8,96,14,"#2b2d33",3)+r(18,11,70,6,"#0d0f12",2)+r(44,10,12,8,"#e7e9ee",1)+`<path d="M18 22h84v38q-42 14-84 0z" fill="#fff"/>`+T(26,30,44,6,"#1b1c20")+r(18,48,21,3,"#0072bc")+r(39,48,21,3,"#ed0677")+r(60,48,21,3,"#ffcb08")+r(81,48,21,3,"#3a3a3c")),
  styleReveal:svg(P(8,14,32,52,2)+r(44,14,32,52,C.ac,2)+[0,1,2,3,4].flatMap(x=>[0,1,2,3].map(y=>cir(48+x*6,38+y*7,2.2,C.pic))).join("")+r(80,14,32,52,"#0b2a52",2)+T(84,54,20,4)),
  styleSlides:svg(P(-22,16,34,44,3)+P(18,8,84,60,3)+P(108,16,34,44,3)+`<rect x="-22" y="16" width="34" height="44" fill="rgba(4,9,21,.5)"/><rect x="108" y="16" width="34" height="44" fill="rgba(4,9,21,.5)"/>`+T(26,54,40,5)+r(18,74,84,1.4,C.fa,0)+r(18,73.6,24,2.2,C.ac,0)),
  streetContact:svg(r(0,0,120,80,C.ac,0)+r(8,8,84,10,"#0b1528")+[28,44,60].map((y,i)=>r(8,y,104,1.6,"#0b1528",0)+r(8,y+4.5,[52,34,70][i],7,"#0b1528")+(i<2?r(84,y+6,28,3,"#0b1528"):"")).join("")),
  /* On the table look (tablesite.js) */
  tableAsk:svg(T(8,14,40,7)+r(8,25,50,7,C.ac)+[0,1,2,3].map(i=>r(8+(i%2)*27,40+(i>>1)*10,24,7,i===0?C.ac:C.fg,3.5)).join("")+`<g transform="rotate(4 90 26)">`+P(68,10,44,30,6)+`</g>`+cir(76,56,12,C.pic)+`<g transform="rotate(-5 100 60)">`+P(86,48,28,20,5)+`</g>`),
  tableDoors:svg(r(0,0,62,80,C.ac,0)+r(62,0,58,80,C.fg,0)+r(8,14,36,7,"#0b1528")+r(70,14,32,7,"#0b1528")+[0,1,2,3].map(i=>r(8+(i%2)*24,46+(i>>1)*13,21,9,"#0b1528",4.5)).join("")+[0,1].map(i=>r(70,46+i*13,30,9,"#0b1528",4.5)).join("")),
  tableDesk:svg(T(8,6,44,4)+B(90,5,22)+[[10,20,-7],[44,16,5],[80,22,-4],[24,46,6],[62,46,-6]].map(([x,y,a])=>`<g transform="rotate(${a} ${x+15} ${y+12})">`+r(x-1.5,y-1.5,33,27,C.fg,1)+P(x,y,30,20,0)+`</g>`).join("")),
  tableTalk:svg(r(8,8,62,16,C.fg,7)+r(40,29,72,18,C.ac,7)+r(8,52,54,16,C.fg,7)+r(14,14,40,4,"#0b1528")+r(48,35,54,3,"#0b1528")+r(48,41,38,3,"#0b1528")+r(14,58,34,4,"#0b1528")),
  tableStack:svg(r(8,6,104,60,C.ac,8)+r(8,14,104,60,C.bl,8)+r(8,22,104,54,C.fg,8)+r(16,34,34,6,"#0b1528")+r(16,45,28,3,"#0b1528")+r(16,56,20,8,C.ac,4)+P(62,22,50,54,8)),
  tableHero:svg(T(10,20,44,7)+T(10,31,34,7)+L(10,46,42)+B(10,56,26)+`<path d="M88 12c18 0 24 14 22 30s-12 28-28 26-22-14-20-30 10-26 26-26Z" fill="${C.pic}"/>`+cir(96,28,5,C.ac)),
  tableContact:svg(r(0,0,120,80,"rgba(255,203,8,.25)",0)+r(8,8,66,18,C.fg,8)+r(15,14,46,5,"#0b1528")+r(62,32,50,13,C.bl,6)+r(72,48,40,13,"#0b1528",6)+r(56,64,56,12,C.fg,6)),
  tableTry:svg(P(12,8,96,50,6)+`<g transform="rotate(-3 60 44)">`+r(34,36,52,14,C.fg,4)+`<text x="60" y="46.5" text-anchor="middle" font-size="9" font-weight="700" fill="#0b1528" font-family="sans-serif">Name</text></g>`+O(12,64,60,10,5)),
  tablePick:svg(P(12,6,96,46,6)+[0,1,2].map(i=>r(12+i*30,58,26,10,i===1?C.ac:C.fa,5)).join("")),
  tableLine:svg([0,1,2].map(i=>P(8+i*36,12+(i%2)*8,32,26,6)+L(8+i*36,44+(i%2)*8,24,C.fg)+L(8+i*36,50+(i%2)*8,28)).join("")),
  branches:svg(T(36,6,48,4)+[0,1,2].map(i=>O(10+i*34.5,16,31,56)+r(13+i*34.5,21,18,3,C.fg)+L(13+i*34.5,28,24)+L(13+i*34.5,33,20)+r(10.6+i*34.5,42,29.8,29.4,"rgba(42,143,224,.28)",1.5)+cir(25.5+i*34.5,55,3.4,C.ac)).join("")),
  finder:svg(T(36,6,48,4)+r(34,15,25,8,C.ac,4)+r(61,15,25,8,C.fa,4)+[0,1,2,3].map(i=>P(10+i*25.5,28,22.5,18)+r(10+i*25.5,46,22.5,24,"rgba(238,242,251,.1)",2)+L(13+i*25.5,51,15,C.fg)+L(13+i*25.5,57,12)+L(13+i*25.5,62,12)).join("")),
  checklist:svg(P(8,8,50,64)+T(64,10,44,5)+[0,1,2,3].map(i=>O(64,20+i*11,46,9,2)+r(67,22+i*11,5,5,i<3?C.ac:C.fa,1)+L(76,23.6+i*11,20,C.fg)).join("")+B(64,66,46)),
  planner:svg(T(10,6,52,4)+[0,1,2,3].map(i=>r(10+i*25.5,15,22.5,22,i===1?"rgba(255,203,8,.3)":"rgba(238,242,251,.1)",3)+L(13+i*25.5,31,14,i===1?C.fg:C.mu)).join("")+O(10,42,100,32,3)+[0,1].map(i=>cir(18+i*48,52,3,C.ac)+L(24+i*48,51,30,C.fg)).join("")+B(14,63,30)),
  /* you may also like, materials explorer (relatedsite.js) */
  related:svg(T(10,6,44,4)+[0,1,2].map(i=>r(10+i*34,16,30,22,i===0?"rgba(255,203,8,.3)":"rgba(238,242,251,.1)",3)+L(12+i*34,44,14,C.ac)+L(12+i*34,50,24,C.fg)+L(12+i*34,55,20,C.mu)).join("")),
  spotCover:svg(P(0,0,120,80,0)+dim+r(44,20,32,7,C.fg,2)+T(34,35,52,6)+L(42,46,36)+B(46,55,28)),
  paperSizes:svg(T(10,6,40,4)+[[60,44],[42,31],[30,22],[21,15.5]].map(([hh,w],i)=>`<rect x="10" y="${74-hh}" width="${w}" height="${hh}" rx="1" fill="${i===2?"rgba(255,203,8,.3)":"none"}" stroke="${i===2?C.ac:C.mu}" stroke-width="1.1"/>`).join("")+T(70,30,30,6)+L(70,42,40,C.fg)+L(70,49,34)+B(70,58)),
  materials:svg(T(10,6,48,4)+[0,1,2].map(i=>r(10+i*20,14,17,6,i===0?C.ac:"rgba(238,242,251,.1)",3)).join("")+[0,1,2,3].map(i=>r(10+i*25.5,25,22.5,22,i===2?"rgba(255,203,8,.3)":"rgba(238,242,251,.1)",3)).join("")+O(10,52,100,22,3)+L(16,58,30,C.fg)+L(16,64,50,C.mu)),
  specs:svg(T(10,6,48,4)+[0,1,2,3,4].map(i=>L(10,18+i*11,34,C.mu)+L(66,18+i*11,44,C.fg)+r(10,23.4+i*11,100,.6,C.fa,.3)).join("")),
  bundles:svg(T(10,6,48,4)+[0,1,2].map(i=>r(10+i*34.5,16,31,22,"rgba(238,242,251,.1)",3)+L(13+i*34.5,43,22,C.fg)+L(13+i*34.5,49,18)+L(13+i*34.5,54,24)+L(13+i*34.5,59,16)+r(13+i*34.5,65,16,5,C.ac,2.5)).join("")),
  siteSearch:svg(T(10,6,40,4)+r(10,14,100,10,"rgba(238,242,251,.1)",5)+cir(18,19,2.2,C.mu)+L(24,18,40,C.fg)+[0,1,2].map(i=>r(10+i*34.5,30,31,40,"rgba(238,242,251,.1)",3)+L(13+i*34.5,56,24,C.fg)+L(13+i*34.5,62,18)).join("")),
  /* reusable block types (blocksite.js) */
  gallery:svg([0,1,2].map(i=>r(10+i*20,8,17,5,i===0?C.ac:C.fa,2.5)).join("")+[0,1,2,3].map(c=>[0,1].map(rw=>P(10+c*25.5,18+rw*28,22.5,25)).join("")).join("")),
  cards:svg(T(10,8,40,4)+[0,1,2].map(i=>r(10+i*35,18,31,56,"rgba(238,242,251,.07)",3)+P(12+i*35,20,27,20)+L(13+i*35,45,22,C.fg)+L(13+i*35,51,24)+L(13+i*35,56,18)+B(13+i*35,63,16)).join("")),
  imageText:svg(P(8,12,50,56)+T(66,18,40,5)+L(66,29,44)+L(66,34,40)+cir(68,43,1.4,C.ac)+L(72,42,30)+cir(68,49,1.4,C.ac)+L(72,48,26)+B(66,57)),
  faq:svg(T(10,8,50,4)+[0,1,2,3].map(i=>{ const y=18+i*14+(i>0?8:0); return r(10,y+(i===0?20:10),100,.8,C.fa,0)+`<text x="12" y="${y+7}" font-size="7" fill="${C.ac}" font-family="sans-serif" font-weight="700">?</text>`+L(20,y+3,i===0?60:50,C.fg)+cir(105,y+4.5,3.2,"none")+`<text x="102.6" y="${y+7}" font-size="7" fill="${i===0?C.ac:C.mu}" font-family="sans-serif">${i===0?"×":"+"}</text>`+(i===0?L(20,y+11,70)+L(20,y+15,50):""); }).join("")),
  team:svg(T(10,8,36,4)+[0,1,2,3].map(i=>P(10+i*26,18,22,28)+L(10+i*26,51,18,C.fg)+L(10+i*26,57,14,C.ac)).join("")),
  logoWall:svg(T(36,10,48,4)+[0,1,2,3,4].map(i=>[0,1].map(rw=>r(10+i*21,28+rw*22,16,9,"rgba(238,242,251,.3)",2)).join("")).join("")),
  steps:svg(T(10,10,44,4)+r(18,36,84,1,C.fa,0)+[0,1,2,3].map(i=>cir(18+i*28,36.5,6,"#0b1528")+`<circle cx="${18+i*28}" cy="36.5" r="6" fill="none" stroke="${C.ac}" stroke-width="1.2"/><text x="${15.6+i*28}" y="39" font-size="6" fill="${C.ac}" font-family="monospace">${i+1}</text>`+L(10+i*28,50,18,C.fg)+L(10+i*28,56,14)).join("")),
  block:svg(`<path d="M30 28 l30 -14 l30 14 l-30 14 z" fill="rgba(255,203,8,.25)" stroke="${C.ac}" stroke-width="1.2"/><path d="M30 40 l30 14 l30 -14 M30 52 l30 14 l30 -14" fill="none" stroke="${C.mu}" stroke-width="1.2"/>`),
};
/* Modern designs of the ordinary sections (fresh.js), by design; the ready sections that use one show the same drawing. */
const DK="#0b1528", COL=[C.ac,"#0072bc",C.mg], onCol=i=>i?"#fff":DK;
const FRESHART={
  split:svg(r(78,0,42,80,C.ac,0)+P(56,10,56,60,6)+T(8,24,40,7)+T(8,34,30,7)+L(8,46,34)+B(8,55,24)),
  frame:svg(P(4,4,112,72,8)+`<rect x="4" y="4" width="112" height="72" rx="8" fill="rgba(4,9,21,.35)"/>`+r(12,36,92,11,C.fg)+r(12,50,64,11,C.fg)+L(12,67,34)+B(82,64,24)),
  giant:svg(T(8,12,40,9)+r(51,11,26,11,C.ac,2)+T(80,12,30,9)+T(8,27,58,9)+r(69,26,43,11,"#0072bc",2)+T(8,42,46,9)+P(8,57,104,17,4)),
  panel:svg(r(6,8,108,64,"#0072bc",7)+P(6,8,50,64,7)+T(64,18,40,7)+[36,47,58].map(y=>r(64,y-4,44,.8,"rgba(255,255,255,.4)",0)+r(64,y,30,4,"#fff",2)).join("")),
  bold:svg([0,1].map(i=>r(6+i*56,8,52,64,COL[i],7)+r(12+i*56,16,34,8,onCol(i),2)+[36,46,56].map(y=>r(12+i*56,y-4,40,.7,onCol(i),0)+r(12+i*56,y,24,3.4,onCol(i),1.7)).join("")).join("")),
  layer:svg(P(6,8,76,64,7)+r(56,20,58,42,"#0072bc",7)+r(63,28,38,6,"#fff",2)+r(63,39,40,2.4,"rgba(255,255,255,.7)")+r(63,44,32,2.4,"rgba(255,255,255,.7)")+r(63,51,18,6,"#fff",3)),
  blocks:svg([0,1,2,3,4,5].map(i=>{ const c=i%2?null:(i/2)%3, x=6+(i%3)*37, y=8+(i>2?33:0); return r(x,y,34,30,c==null?"rgba(238,242,251,.12)":COL[c],5)+`<circle cx="${x+9}" cy="${y+9}" r="4" fill="none" stroke="${c==null?C.ac:onCol(c)}" stroke-width="1.5"/>`+r(x+5,y+21,20,3.6,c==null?C.fg:onCol(c),1.8); }).join("")),
  solid:svg([0,1,2].map(i=>r(6+i*37,8,34,64,COL[i],6)+P(9+i*37,11,28,28,4)+r(10+i*37,48,22,5,onCol(i),2)+r(10+i*37,58,24,2.4,onCol(i))).join("")),
  icons:svg([0,1,2,3].map(i=>r(5+i*28,12,26,56,"rgba(238,242,251,.12)",5)+cir(18+i*28,29,8.5,COL[i%3])+L(9+i*28,49,18,C.fg)+L(9+i*28,56,15)).join("")),
  posters:svg([0,1,2].map(i=>P(6+i*37,i===1?14:6,34,60,5)+r(10+i*37,i===1?58:50,24,7,"#fff",2)).join("")),
  podium:svg([0,1,2].map(i=>r(6+i*37,i===1?6:15,34,i===1?68:50,i===1?C.ac:"rgba(238,242,251,.12)",6)+r(12+i*37,i===1?26:28,22,6,i===1?DK:C.fg,2)+r(12+i*37,40,22,2.4,i===1?DK:C.mu)+r(13+i*37,52,20,6,i===1?DK:C.mu,3)).join("")),
  tags:svg([0,1,2].map(i=>`<path d="M${6+i*37} 20l10-12h14l10 12v52h-34z" fill="${COL[i]}"/>`+cir(23+i*37,16,2.6,onCol(i))+P(10+i*37,26,26,20,2)+r(10+i*37,52,20,5,onCol(i),2)+r(10+i*37,62,16,2.4,onCol(i))).join("")),
  stagger:svg([0,1,2].map(c=>[0,1].map(k=>P(6+c*37,(c===1?14:4)+k*33,34,30,4)).join("")).join("")),
  wall:svg(r(0,0,120,80,"#040915",0)+[[6,6,34,40],[43,6,34,24],[80,6,34,34],[6,49,34,25],[43,33,34,41],[80,43,34,31]].map(([x,y,w,k])=>P(x,y,w,k,3)).join("")),
  lead:svg(P(6,6,108,42,5)+[0,1,2,3].map(i=>P(6+i*27.6,52,25.2,22,4)).join("")),
  bignum:svg([0,1,2,3].map(i=>r(6+i*28,14,24,1.4,C.fg,0)+`<text x="${5+i*28}" y="44" font-size="24" font-weight="800" textLength="24" lengthAdjust="spacingAndGlyphs" fill="${C.ac}" font-family="sans-serif">0${i+1}</text>`+L(6+i*28,54,18,C.fg)+L(6+i*28,61,20)).join("")),
  stairs:svg([0,1,2].map(i=>r(6+i*36,38-i*14,36,34+i*14,COL[i],0)+cir(14+i*36,47-i*14,4,onCol(i))+r(11+i*36,62,20,5,onCol(i),2)).join("")),
  years:svg(r(8,20,104,1.6,C.fg,0)+[0,1,2].map(i=>cir(11+i*36,20.8,4,COL[i])+`<text x="${7+i*36}" y="46" font-size="15" font-weight="700" fill="${C.fg}" font-family="sans-serif">${["2000","20··","now"][i]}</text>`+L(7+i*36,54,26)+L(7+i*36,60,20)).join("")),
  tall:svg([0,1,2,3].map(i=>P(5+i*28,8,26,64,5)+cir(18+i*28,30,7,"rgba(255,255,255,.35)")+r(9+i*28,58,16,4,"#fff",2)+r(9+i*28,65,11,2.4,"rgba(255,255,255,.7)")).join("")),
  voice:svg(`<text x="6" y="38" font-size="42" fill="${C.ac}" font-family="serif">“</text>`+T(8,32,100,8)+T(8,44,78,8)+L(8,62,26,C.fg)+L(8,68,18)),
  tiles:svg([0,1,2,3,4,5,6,7].map(i=>r(6+(i%4)*27.6,14+(i>3?28:0),25,24,"#fff",4)+r(12+(i%4)*27.6,23+(i>3?28:0),13,6,["#0072bc",C.mg,"#3a3a3c",C.ac][i%4],2)).join("")),
  block:svg(`<svg x="5" y="12" width="110" height="56" viewBox="0 0 110 56"><rect width="110" height="56" rx="8" fill="#0072bc"/><clipPath id="frb"><rect width="110" height="56" rx="8"/></clipPath><g clip-path="url(#frb)"><circle cx="92" cy="50" r="28" fill="${C.ac}"/><circle cx="66" cy="2" r="10" fill="${C.mg}"/></g></svg>`+T(13,28,44,7)+T(13,39,30,7)+r(84,48,22,8,"#fff",4)),
  ticket:svg(`<path d="M4 16h112v18a7 7 0 0 0 0 14v18H4V48a7 7 0 0 0 0-14z" fill="${C.ac}"/><rect x="15" y="20" width="90" height="42" fill="none" stroke="${DK}" stroke-dasharray="3 2.4"/>`+r(32,29,56,8,DK,2)+r(45,46,30,9,DK,4.5)),
  line:svg(r(6,10,108,1.6,C.fg,0)+T(8,22,70,11)+r(8,36,70,3,C.ac,0)+T(8,43,92,11)+r(8,57,92,3,C.ac,0)+L(88,68,22,C.fg)),
  burst:svg(`<svg x="5" y="10" width="110" height="60" viewBox="-55 -30 110 60"><rect x="-55" y="-30" width="110" height="60" rx="8" fill="${C.mg}"/><g fill="rgba(255,255,255,.16)">`+[0,1,2,3,4,5,6,7,8,9,10,11].map(i=>`<path d="M0 0L-7 -28L7 -28z" transform="rotate(${i*30}) scale(1.05)"/>`).join("")+`</g></svg>`+r(28,28,64,8,"#fff",2)+r(46,46,28,9,"#fff",4.5)),
  poster:svg(P(4,4,112,72,8)+`<rect x="4" y="4" width="112" height="72" rx="8" fill="rgba(4,9,21,.38)"/>`+r(12,30,88,11,C.fg)+r(12,44,56,11,C.fg)+B(12,62,24)+[0,1,2].map(i=>cir(96+i*6,65,1.8,i?C.mu:C.ac)).join("")),
  open:svg(r(6,6,108,34,C.ac,6)+r(12,12,62,6,DK,2)+r(12,24,80,2.6,DK)+r(12,30,64,2.6,DK)+[48,60,72].map((y,i)=>T(8,y-3,[66,54,60][i],6)+`<path d="M106 ${y-3}v6M103 ${y}h6" stroke="${C.fg}" stroke-width="1.6"/>`+(i<2?r(8,y+5.4,104,.8,C.fa,0):"")).join("")),
  pads:svg([0,1,2,3].map(i=>{ const x=6+(i%2)*55, y=7+(i>1?34:0), k=i%3; return r(x,y,52,31,COL[k],6)+r(x+6,y+7,30,5,onCol(k),2)+r(x+6,y+17,22,2.4,onCol(k))+`<path d="M${x+43} ${y+20}v7M${x+39.5} ${y+23.5}h7" stroke="${onCol(k)}" stroke-width="1.6"/>`; }).join("")),
  stage:svg([0,1,2].map(i=>r(6+i*37,6,34,10,i?"rgba(238,242,251,.12)":C.ac,5)+r(13+i*37,9.6,20,3,i?C.fg:DK)).join("")+r(6,21,108,53,C.ac,7)+r(13,31,36,8,DK,2)+r(13,45,34,2.4,DK)+r(13,50,28,2.4,DK)+r(13,59,18,7,DK,3.5)+P(58,26,51,43,5)),
  doors:svg([0,1,2].map(i=>r(6,10+i*22,[42,34,38][i],9,i?C.mu:C.fg,2)+r(6,25+i*22,46,.8,C.fa,0)).join("")+r(58,6,56,68,"#0072bc",7)+P(62,10,48,30,5)+r(64,47,32,6,"#fff",2)+r(64,58,40,2.4,"rgba(255,255,255,.75)")+r(64,64,30,2.4,"rgba(255,255,255,.75)")),
  front:svg(P(6,6,66,68,6)+`<rect x="6" y="6" width="66" height="68" rx="6" fill="rgba(4,9,21,.28)"/>`+r(12,46,50,8,"#fff",2)+r(12,58,36,8,"#fff",2)+[0,1,2].map(i=>P(77,6+i*23.5,37,13,3)+T(77,21.5+i*23.5,28,3.4)).join("")),
  desk:svg(r(4,6,112,68,"#0072bc",8)+r(11,16,34,8,"#fff",2)+r(11,28,26,8,"#fff",2)+r(11,44,30,2.4,"rgba(255,255,255,.7)")+r(55,12,55,56,"#fff",6)+[0,1,2].map(i=>r(60,19+i*11,45,1.2,"rgba(11,22,48,.35)",0)+r(60,14.6+i*11,16,2.2,"rgba(11,22,48,.55)")).join("")+r(60,53,24,9,C.ac,4.5)),
  ideas:svg([0,1,2,3].map(i=>{ const x=6+(i%2)*55, y=6+(i>1?35:0), k=i%3; return r(x,y,52,32,COL[k],6)+cir(x+10,y+10,5,onCol(k))+r(x+6,y+21,32,6,onCol(k),2); }).join("")),
  next:svg([0,1,2].map(i=>r(6+i*37,10,34,60,COL[i],6)+P(6+i*37,10,34,28,6)+r(11+i*37,46,24,6,onCol(i),2)+r(11+i*37,57,18,2.4,onCol(i))).join("")),
  samples:svg([0,1,2].map(i=>`<g transform="rotate(${[-4,0,4][i]} ${23+i*37} 34)">`+r(7+i*37,8,32,46,["#f7f6f1","#b98a57","#dfe9f3"][i],2)+`</g>`+T(8+i*37,63,24,5)+L(8+i*37,72,18)).join("")),
  read:svg(T(6,8,70,10)+T(6,22,48,10)+r(46,42,5,8,C.ac,1)+T(55,43,34,5)+L(55,54,58)+L(55,60,52)+r(46,68,5,8,C.mg,1)+T(55,69,28,5)),
};
/* Block templates (blocks.js): a few get their own drawing; the rest use their section type's. */
const man3=x=>`<g fill="#6d7788"><circle cx="${x+5}" cy="27" r="3.6"/><path d="M${x} 33 q5 -3 10 0 v14 h-2 v18 h-2.4 v-16 h-1.2 v16 h-2.4 v-18 h-2z"/></g>`; // a person, for scale
const TEMPLATE={
  /* print in 3D (printstage.js): the object on a light table, with its questions beside it */
  ...Object.fromEntries(Object.entries({
    "print-3d":`<path d="M18 26 l24 -8 v38 l-24 8z" fill="${C.pic}"/><path d="M42 18 l24 8 v38 l-24 -8z" fill="#fff"/><path d="M46 28 l15 5 M46 34 l15 5 M46 40 l15 5" stroke="#8b93a3" stroke-width="1.4"/>`,
    "print-3d-booklet":`<path d="M14 24 q14 -8 28 0 v38 q-14 -8 -28 0z" fill="${C.pic}"/><path d="M42 24 q14 -8 28 0 v38 q-14 -8 -28 0z" fill="#fff"/><path d="M47 30 q9 -4 18 0 M47 36 q9 -4 18 0 M47 42 q9 -4 18 0" stroke="#8b93a3" stroke-width="1.4" fill="none"/>`,
    "print-3d-brochure":`<path d="M10 28 l20 -8 v36 l-20 8z" fill="${C.pic}"/><path d="M30 20 l20 8 v36 l-20 -8z" fill="#fff"/><path d="M50 28 l20 -8 v36 l-20 8z" fill="${C.ac}"/>`,
    "print-3d-cards":`<path d="M14 40 l40 -12 14 22 -40 13z" fill="#fff"/><path d="M12 32 l40 -12 14 22 -40 13z" fill="${C.pic}"/>`+cir(54,38,4,C.ac),
    "print-3d-folder":`<path d="M10 22 l30 -5 v44 l-30 5z" fill="${C.pic2}"/><path d="M40 17 l30 5 v44 l-30 -5z" fill="#eef2f8"/><path d="M40 45 l30 5 v16 l-30 -5z" fill="${C.pic}"/>`,
    "print-3d-stickers":cir(28,40,18,"#f0e2b4")+cir(28,40,8,"#cdd3dc")+cir(58,32,9,C.mg)+cir(60,54,9,C.pic),
    "print-3d-poster":man3(16)+`<rect x="42" y="18" width="24" height="34" fill="${C.pic}"/>`+cir(54,40,6,C.ac),
    "print-3d-large":man3(10)+`<rect x="28" y="22" width="44" height="26" fill="${C.pic}"/>`+cir(60,35,7,C.ac),
  }).map(([id,art])=>[id,svg(r(6,8,70,64,"#cfd6df",4)+art+T(82,14,30,5)+[0,1,2].map(i=>r(82,26+i*13,30,10,i===1?"rgba(255,203,8,.3)":"rgba(238,242,251,.12)",3)).join("")+B(82,66,18))])),
  "paper-sizes-3d":svg(r(6,8,70,64,"#cfd6df",4)+`<rect x="24" y="14" width="38" height="52" fill="none" stroke="${C.pic}" stroke-width="1"/><rect x="24" y="29" width="27" height="37" fill="${C.pic}"/><path d="M15 30 v32" stroke="#14233f" stroke-width="3" stroke-linecap="round"/>`+[0,1,2].map(i=>r(82+(i%2)*16,14+(i>>1)*11,13,8,i===1?C.ac:C.fa,4)).join("")+T(82,42,22,8)+L(82,56,30)+B(82,64,20)),
  "print-sizes-3d":svg(r(6,8,70,64,"#cfd6df",4)+man3(10)+`<rect x="28" y="18" width="44" height="30" fill="${C.pic}"/><path d="M28 53 h44 M28 51 v4 M72 51 v4" stroke="#14233f" stroke-width="1.2"/>`+[0,1,2].map(i=>r(82,14+i*11,i===1?30:24,8,i===1?C.ac:C.fa,4)).join("")+T(82,50,26,6)+B(82,62,20)),
  ...Object.fromEntries([["paper-types-3d",["#f7f6f2","#bd9160","#fffdf6","#d9d4c7"],"#bd9160"],["finishes-3d",["#ffcb3a","#e6ebf2","#14233f","#e8e4db"],"#14233f"],["large-materials-3d",["#ffffff","#f4f4f4","#f5f1e6","#a9dbe0"],"#ffffff"]].map(([id,cs,big],n)=>[id,svg(r(6,8,70,64,"#cfd6df",4)+`<path d="M26 20 l30 -5 6 46 -32 5z" fill="${big}"/>`+(n===1?`<path d="M34 30 l16 -3 2 14 -16 3z" fill="#ffcb3a"/>`:`<path d="M46 17 l6 -1 6 45 -6 1z" fill="#fff" opacity=".45"/>`)+cs.map((c,i)=>r(82+(i%2)*16,14+(i>>1)*17,13,14,c,2)).join("")+L(82,54,30,C.fg)+L(82,60,24)+B(82,66,18))])),
  "news-slider":svg(P(8,6,104,58)+r(8,6,104,58,"rgba(5,6,10,.45)",3)+r(8,6,46,1.4,C.ac,0)+r(16,30,22,4,C.ac,2)+T(16,38,60,5)+L(16,47,44)+B(16,52,22)+[0,1,2,3].map(i=>r(8+i*26,66,24,6,i?C.fa:"rgba(255,203,8,.35)",1)).join("")),
  "news-page":svg(T(10,6,40,4)+P(10,14,64,40)+T(14,42,40,4)+[0,1,2,3].map(i=>P(78,14+i*10,10,8)+L(91,17+i*10,20,C.fg)).join("")+[0,1,2].map(i=>P(10+i*34,60,31,14)).join("")),
  "gallery-masonry":svg([0,1,2].map(c=>[[0,30],[34,18],[56,20]].map(([y,hh],k)=>P(10+c*34,6+((y+c*9)%60),30,Math.min(hh+((c+k)%2)*8,74-((y+c*9)%60)))).join("")).join("")),
  "gallery-mosaic":svg(P(10,8,48,64)+[0,1].map(c=>[0,1].map(rw=>P(62+c*25,8+rw*33,22,31)).join("")).join("")),
  "cards-4-icons":svg(T(40,8,40,4)+[0,1,2,3].map(i=>`<rect x="${10+i*26}" y="18" width="22" height="54" rx="3" fill="none" stroke="${C.mu}" stroke-width="1"/>`+cir(21+i*26,30,5,i===0?C.ac:C.bl)+L(13+i*26,42,16,C.fg)+L(13+i*26,48,16)+L(15+i*26,53,12)).join("")),
  "cards-overlay":svg(T(10,8,30,4)+[0,1,2].map(i=>P(10+i*35,16,31,58)+`<rect x="${10+i*35}" y="52" width="31" height="22" fill="rgba(4,9,21,.6)"/>`+L(13+i*35,58,20,C.fg)+L(13+i*35,64,14)).join("")),
  "cards-filter":svg([0,1,2].map(i=>r(10+i*20,8,17,5,i===0?C.ac:C.fa,2.5)).join("")+[0,1,2].map(i=>P(10+i*35,20,31,24)+L(10+i*35,49,24,C.fg)+L(10+i*35,55,20)).join("")),
  "image-right":svg(P(62,12,50,56)+T(8,18,40,5)+L(8,29,44)+L(8,34,40)+L(8,39,36)+B(8,50)),
  "image-big":svg(P(8,10,68,60)+T(82,22,30,5)+L(82,33,30)+L(82,38,26)+B(82,48,22)),
  "faq-2col":svg(T(10,6,44,4)+r(10,14,46,6,C.fa,3)+[0,1].map(c=>[0,1,2,3].map(rw=>r(10+c*52,26+rw*13,48,.8,C.fa,0)+L(10+c*52,30+rw*13,32,C.fg)+`<text x="${54+c*52}" y="${33+rw*13}" font-size="6" fill="${C.mu}">+</text>`).join("")).join("")),
  "logo-marquee":svg(T(40,14,40,4)+[0,1,2,3,4,5].map(i=>r(4+i*21,36,16,9,"rgba(238,242,251,.3)",2)).join("")+`<path d="M50 58h20 l-4 -3 M70 58 l-4 3" stroke="${C.ac}" stroke-width="1.2" fill="none"/>`),
  "steps-cards":svg(T(10,8,44,4)+[0,1,2].map(i=>r(10+i*35,18,31,54,"rgba(238,242,251,.07)",3)+`<circle cx="${20+i*35}" cy="29" r="6" fill="none" stroke="${C.ac}" stroke-width="1.2"/><text x="${17.6+i*35}" y="31.5" font-size="6" fill="${C.ac}" font-family="monospace">${i+1}</text>`+L(14+i*35,42,22,C.fg)+L(14+i*35,48,22)+L(14+i*35,53,16)).join("")),
  /* added with the bigger template set (Dec 2026) */
  "before-after":svg(T(40,6,40,4)+P(10,16,48,40)+P(62,16,48,40)+`<rect x="10" y="16" width="48" height="40" rx="2" fill="rgba(80,80,80,.55)"/>`+r(13,19,16,5,C.mu,2.5)+r(65,19,14,5,C.ac,2.5)+L(22,62,24,C.fg)+L(74,62,24,C.fg)),
  "packages-3":svg(T(42,6,36,4)+[0,1,2].map(i=>`<rect x="${10+i*35}" y="${i===1?13:16}" width="31" height="${i===1?60:56}" rx="3" fill="rgba(238,242,251,.07)" stroke="${i===1?C.ac:"none"}" stroke-width="1"/>`+L(15+i*35,22,20,C.ac)+T(15+i*35,29,21,4)+L(15+i*35,38,22)+L(15+i*35,43,18)+L(15+i*35,48,20)+B(15+i*35,60,21)).join("")),
  "offer-cards":svg(T(10,6,40,4)+[0,1,2].map(i=>r(10+i*20,13,17,5,i===0?C.ac:C.fa,2.5)).join("")+[0,1,2].map(i=>r(10+i*35,22,31,52,"rgba(238,242,251,.07)",3)+P(10+i*35,22,31,20)+L(13+i*35,47,22,C.fg)+L(13+i*35,53,24)+B(13+i*35,63,18)).join("")),
  "logo-strip":svg(L(34,26,52,C.mu)+[0,1,2,3,4,5].map(i=>r(8+i*18,38,14,7,"rgba(238,242,251,.3)",2)).join("")),
  "offer-band":svg(r(4,16,112,48,"rgba(255,203,8,.1)",4)+T(24,26,72,5)+L(34,36,52)+`<rect x="44" y="45" width="32" height="10" rx="5" fill="none" stroke="${C.ac}" stroke-width="1.4"/>`+r(47,48,26,4,C.ac,2)),
  "shop-grid":svg(r(10,6,22,5,C.ac,2.5)+r(35,6,18,5,C.fa,2.5)+r(56,6,18,5,C.fa,2.5)+[0,1,2].map(c=>[0,1].map(rw=>P(10+c*34,16+rw*31,30,17)+L(10+c*34,35+rw*31,20,C.fg)+r(32+c*34,34+rw*31,8,4,C.ac,2)).join("")).join("")),
  "shop-side":svg(O(8,6,26,66)+[0,1,2,3].map(i=>r(11,10+i*8,18,4,i?C.fa:C.ac,2)).join("")+[0,1,2].map(rw=>P(40,6+rw*23,24,18)+T(68,8+rw*23,32,4)+L(68,16+rw*23,40)+r(68,21+rw*23,12,4,C.ac,2)).join("")),
  "shop-cards":svg([0,1].map(c=>O(10+c*52,8,48,64,3)+P(13+c*52,11,42,34)+T(13+c*52,50,30,4.4)+L(13+c*52,58,36)+r(13+c*52,63,16,5,C.ac,2.5)).join("")),
  "shop-compact":svg(r(10,6,22,5,C.ac,2.5)+r(35,6,18,5,C.fa,2.5)+[0,1,2,3,4].map(rw=>r(10,16+rw*12,100,.8,C.fa,0)+P(10,18+rw*12,9,8)+L(23,21+rw*12,34,C.fg)+L(66,21+rw*12,14)+r(90,19+rw*12,20,5,C.ac,2.5)).join("")),
  "shop-strip":svg(T(10,8,40,5)+[0,1,2,3].map(c=>P(10+c*29,20,26,30)+L(10+c*29,54,18,C.fg)+r(10+c*29,60,10,4,C.ac,2)).join("")+r(10,70,100,1.2,C.fa,0)+r(10,70,40,1.2,C.ac,0)),
  "cta-quote":svg(T(28,22,64,6)+L(36,34,48)+B(38,46,44)),
  "cta-talk":svg(T(10,26,62,5)+L(10,37,52)+L(10,50,26,C.ac)+`<path d="M39 51.3h7 l-2.5 -2.2 M46 51.3 l-2.5 2.2" stroke="${C.ac}" stroke-width="1.2" fill="none"/>`),
  "story":svg(T(10,8,40,4)+r(14,36,92,1,C.fa,0)+[0,1,2].map(i=>cir(20+i*40,36.5,4,i===0?C.ac:C.bl)+`<text x="${12+i*40}" y="27" font-size="6.5" fill="${C.fg}" font-family="monospace">${["2000","····","TODAY"][i]}</text>`+L(10+i*40,48,24)+L(10+i*40,54,18)).join("")),
  "team-round":svg(T(42,8,36,4)+[0,1,2].map(i=>cir(26+i*34,32,10,C.pic)+L(16+i*34,48,20,C.fg)+L(18+i*34,54,16,C.ac)+L(14+i*34,61,24)).join("")),
  "quotes-3":svg([0,1,2].map(i=>r(8+i*36,14,32,52,"rgba(238,242,251,.07)",3)+`<text x="${11+i*36}" y="30" font-size="16" fill="${C.ac}" font-family="serif">“</text>`+L(12+i*36,34,24)+L(12+i*36,39,22)+L(12+i*36,44,18)+cir(16+i*36,56,4,C.bl)+L(22+i*36,54,14,C.fg)).join("")),
  "steps-print":svg(T(10,10,52,4)+r(14,36,92,1,C.fa,0)+[0,1,2,3,4].map(i=>cir(14+i*23,36.5,5,"#0b1528")+`<circle cx="${14+i*23}" cy="36.5" r="5" fill="none" stroke="${C.ac}" stroke-width="1.1"/><text x="${12+i*23}" y="38.6" font-size="5.5" fill="${C.ac}" font-family="monospace">${i+1}</text>`+L(7+i*23,48,15,C.fg)+L(7+i*23,54,12)).join("")),
  "steps-agency":svg(T(10,8,44,4)+[0,1,2,3].map(i=>r(10+i*26,18,23,54,"rgba(238,242,251,.07)",3)+`<text x="${14+i*26}" y="31" font-size="7" fill="${C.ac}" font-family="monospace">0${i+1}</text>`+L(14+i*26,40,15,C.fg)+L(14+i*26,46,16)+L(14+i*26,51,12)).join("")),
  "service-detail":svg(P(8,12,50,56)+L(66,14,18,C.ac)+T(66,20,40,5)+L(66,30,44)+[0,1,2].map(i=>cir(68,40+i*6,1.4,C.ac)+L(72,39+i*6,30)).join("")+B(66,60,30)),
  "service-features":svg(T(10,8,44,4)+[0,1,2].map(c=>[0,1].map(rw=>`<rect x="${11+c*35}" y="${23+rw*24}" width="9" height="9" rx="2" fill="none" stroke="${C.ac}" stroke-width="1.1"/>`+L(24+c*35,25+rw*24,18,C.fg)+L(24+c*35,30+rw*24,14)).join("")).join("")),
  "faq-print":svg(T(10,6,40,4)+[0,1,2,3,4].map(i=>r(10,16+i*12,100,.8,C.fa,0)+`<text x="12" y="${24+i*12}" font-size="6" fill="${C.ac}" font-family="sans-serif" font-weight="700">?</text>`+L(19,20+i*12,40+((i*13)%30),C.fg)+`<text x="104" y="${24+i*12}" font-size="6" fill="${C.mu}">+</text>`).join("")),
  "hero-page":svg(P(0,0,120,54,0)+`<rect x="0" y="0" width="120" height="54" fill="rgba(4,9,21,.5)"/>`+L(12,16,24,C.ac)+T(12,23,64,6)+L(12,34,50)+B(12,41,24)+L(10,62,80)+L(10,68,60)),
  "about-statement":svg(L(10,16,22,C.ac)+T(10,26,90,5)+r(10,35,40,5,C.ac,1.5)+T(53,35,50,5)+T(10,44,70,5)+L(10,58,26,C.fg)),
  "division-intro":svg(P(8,10,50,60)+L(66,12,18,C.ac)+T(66,18,40,5)+L(66,28,44)+L(66,33,38)+[0,1,2].map(i=>r(66,40+i*8,46,6,C.fa,2)+cir(70,43+i*8,1.6,C.ac)+L(74,41.8+i*8,26,C.fg)).join("")),
  "gallery-latest":svg(T(10,6,40,4)+[0,1,2].map(c=>[0,1].map(rw=>P(10+c*34,16+rw*28,30,24)).join("")).join("")),
  "news-latest":svg(T(10,6,40,4)+[0,1,2].map(i=>P(10+i*35,16,31,24)+L(10+i*35,45,14,C.ac)+L(10+i*35,51,28,C.fg)+L(10+i*35,57,24)+L(10+i*35,62,20)).join("")),
};
const FRESH_OF={"hero-page":"split", "hero-full":"frame", "about-statement":"giant", "division-intro":"panel", "gallery-latest":"stagger", "gallery-masonry":"wall", "gallery-mosaic":"lead", "services-columns":"bold", "services-cards":"bold", "services-tiles":"bold", "service-detail":"layer", "service-features":"blocks", "cards-3":"solid", "cards-4-icons":"icons", "cards-overlay":"posters", "features":"blocks", "image-left":"layer", "image-right":"layer", "team":"tall", "logo-wall":"tiles", "quotes":"voice", "steps":"bignum", "steps-cards":"stairs", "story":"years", "packages-3":"podium", "offer-band":"burst", "offer-cards":"tags", "cta":"block", "cta-quote":"ticket", "cta-talk":"line", "steps-print":"stairs", "steps-agency":"bignum", "project-steps":"bignum", "pricing-how":"stairs", "cta-whatsapp":"ticket", "cta-call":"block", "cta-whatsapp-offer":"burst", "cta-similar":"line", "cta-three":"solid", "cards-filter":"solid", "case-overview":"layer", "case-story":"blocks", "case-gallery":"lead", "case-quote":"voice", "pricing-included":"blocks", "gallery-filter":"wall", "faq":"open", "faq-print":"open", "faq-agency":"open", "faq-pricing":"open", "faq-2col":"pads", "tabs-services":"stage", "tabs-pills":"stage", "tabs-cards":"doors", "tabs-side":"doors", "news-slider":"poster", "news-page":"front", "news-cards":"front", "hero-classic":"poster", "contact":"desk", "related-auto":"next", "planner-tiles":"ideas", "materials-soft":"samples", "article":"read", "service-article":"read", "case-results":"read"};
Object.entries(FRESH_OF).forEach(([id,design])=>{ TEMPLATE[id]=FRESHART[design]; });
let TPL_TYPES={};
/** Tells the pickers which section type each block template makes (blocks.js TEMPLATE_TYPES). */
function registerTemplates(map){ TPL_TYPES=map||{}; }
const MODAL={
  1:svg(pageBack+dim+r(14,8,92,64,"#0d1830",3)+P(18,12,54,56)+T(77,16,24,4)+L(77,24,24)+L(77,29,20)+B(77,56,20)),
  2:svg(pageBack+dim+r(10,10,100,60,"#0d1830",3)+T(16,15,36,4)+P(16,24,28,30)+P(46,24,28,30)+P(76,24,28,30)+L(16,59,40)),
  3:svg(pageBack+dim+r(10,10,100,60,"#0d1830",3)+T(16,15,40,4)+[0,1,2].map(i=>`<text x="${17+i*31}" y="34" font-size="6" fill="${i===0?C.ac:C.mu}" font-family="monospace">0${i+1}</text>`+L(17+i*31,38,22,C.fg)+L(17+i*31,43,18)+(i<2?dots3(40+i*31,36):"")).join("")+B(16,58,22)),
  4:svg(pageBack+dim+r(10,8,100,64,"#0d1830",3)+T(16,13,40,4)+[0,1,2,3].map(i=>r(16,22+i*12,88,9,C.fa,2)+cir(21,26.5+i*12,2,C.ac)+L(26,25+i*12,40,C.fg)+`<path d="M98 ${24.5+i*12} l2 2 -2 2" stroke="${C.mu}" fill="none"/>`).join("")),
  /* a ready-made modal: a full pop-up of parts (picture and text, icons, a button) with a star */
  ready:svg(pageBack+dim+r(10,6,100,68,"#0d1830",3)+P(16,12,34,24)+T(56,14,36,4)+L(56,22,42)+cir(57,29,1.3,C.ac)+L(60,28.4,30)+cir(57,34,1.3,C.ac)+L(60,33.4,26)+[0,1,2].map(i=>cir(26+i*34,48,4,i===1?C.ac:C.bl)+L(18+i*34,56,16)).join("")+B(46,63,28)+`<path d="M100 8 l1.6 3.4 3.6.4-2.7 2.5.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.5 3.6-.4z" fill="${C.ac}"/>`),
  /* a modal built from blocks: a picture-and-text part, a row of cards and a ＋ */
  gallery:svg(pageBack+dim+r(10,6,100,68,"#0d1830",3)+P(16,12,30,22)+T(52,14,40,4)+L(52,22,46)+L(52,27,38)+[0,1,2].map(i=>r(16+i*30,40,26,20,C.fa,2)+L(19+i*30,52,18,C.fg)).join("")+cir(60,66,4,C.ac)+`<path d="M58 66h4M60 64v4" stroke="#0d1830" stroke-width="1.2"/>`),
  5:svg(pageBack+dim+r(10,6,100,68,"#0d1830",3)+[0,1,2].map(i=>`<text x="16" y="${16+i*21}" font-size="4.5" fill="${C.ac}" font-family="monospace">#PART-${i+1}</text>`+T(16,19+i*21,40,3.6)+L(16,25+i*21,70)+(i<2?r(16,30+i*21,88,.8,C.fa,0):"")).join("")+r(104,10,2,22,C.mu,1)),
};
const LAYOUT={
  cinematic:svg(P(0,0,120,46,0)+dim.replace('height="80"','height="46"')+nav()+T(12,24,56,6)+L(12,34,40)+T(10,54,40,4)+L(10,62,90)+L(10,67,70)),
  index:svg(r(8,6,14,3,C.fg)+[0,1,2,3,4].map(i=>r(10,18+i*11,i===1?70:44+((i*13)%26),6,i===1?C.ac:C.fg,1.5)+`<text x="104" y="${23+i*11}" font-size="5" fill="${C.mu}" font-family="monospace">0${i+1}</text>`).join("")),
  console:svg(r(0,0,30,80,"rgba(238,242,251,.07)",0)+r(6,8,16,3,C.fg)+[0,1,2,3,4].map(i=>L(6,22+i*8,i===0?18:14,i===0?C.ac:C.mu)).join("")+T(38,10,48,5)+L(38,20,70)+P(38,30,74,40)),
};
const PAGE={
  blank:svg(P(0,0,120,52,0)+dim.replace('height="80"','height="52"')+nav()+T(12,26,60,6)+L(12,37,40)+L(10,62,90)+L(10,68,70)),
  service:svg(P(0,0,120,30,0)+nav()+T(12,15,44,5)+[0,1,2].map(i=>r(10,36+i*8,64,6,C.fa,2)+cir(14,39+i*8,1.6,C.ac)).join("")+O(80,36,30,8)+O(80,47,30,8)+B(80,58,30)),
  catalog:svg(P(0,0,120,30,0)+nav()+T(12,15,44,5)+[0,1,2].map(i=>r(10+i*16,35,13,4,i===0?C.ac:C.fa,2)).join("")+[0,1,2,3].map(c=>P(10+c*19,43,16,14,1.5)).join("")+O(88,35,24,8)+O(88,46,24,8)+B(88,58,24)),
  article:svg(P(0,0,120,30,0)+nav()+T(12,15,50,5)+[38,43,48,53,61,66,71].map((y,i)=>L(24,y,i%3===2?44:72)).join("")),
  portfolio:svg(P(0,0,120,26,0)+nav()+T(12,13,40,5)+[0,1,2].map(i=>r(10+i*16,31,13,4,i===0?C.ac:C.fa,2)).join("")+[0,1,2,3].map(c=>[0,1].map(rw=>P(10+c*25.5,39+rw*19,22.5,16,1.5)).join("")).join("")),
  about:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+P(10,30,40,22)+L(56,32,50,C.fg)+L(56,38,44)+L(56,43,48)+[0,1,2,3].map(i=>P(10+i*26,58,22,16,1.5)).join("")),
  services2:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+[0,1,2].map(i=>r(10+i*35,30,31,20,"rgba(238,242,251,.08)",2)+L(13+i*35,34,20,C.fg)).join("")+r(10,58,100,.8,C.fa,0)+L(10,62,60,C.fg)+r(10,68,100,.8,C.fa,0)+L(10,72,50,C.fg)),
  faqpage:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+[0,1].map(c=>[0,1,2].map(rw=>r(10+c*52,32+rw*10,48,.8,C.fa,0)+L(10+c*52,35+rw*10,32,C.fg)).join("")).join("")+O(10,64,48,10)+B(62,66,26)),
  landing:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+P(10,30,34,18)+L(50,33,50,C.fg)+L(50,39,40)+L(10,56,50,C.fg)+L(10,62,40)+P(76,53,34,18)),
  eventpage:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+P(10,29,64,20)+L(80,32,30,C.fg)+L(80,38,26)+[0,1,2].map(i=>r(10+i*34,53,30,8,"rgba(238,242,251,.08)",2)).join("")+P(10,64,40,14,1.5)+P(53,64,18,6.5,1.5)+P(53,71.5,18,6.5,1.5)+B(84,67,26)),
  contactpage:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+L(10,32,50,C.fg)+L(10,38,40)+P(70,29,40,20)+[0,1].map(rw=>r(10,55+rw*7,48,.8,C.fa,0)+L(10,57+rw*7,32,C.fg)).join("")+O(64,54,46,8)+O(64,65,46,8)+B(88,74,22)),
  newspage:svg(P(0,0,120,22,0)+nav()+T(12,11,36,5)+P(10,27,62,30)+T(14,48,34,4)+[0,1,2].map(i=>P(76,27+i*10,10,8)+L(89,30+i*10,22,C.fg)).join("")+[0,1,2].map(i=>P(10+i*34,61,31,12)).join("")+B(88,74,22)),
  shoppage:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+r(10,28,18,4,C.ac,2)+r(31,28,14,4,C.fa,2)+[0,1,2].map(c=>P(10+c*34,36,30,16)+L(10+c*34,55,20,C.fg)).join("")+r(10,64,100,8,C.fa,2)+B(44,74,32)),
  casestudy:svg(P(0,0,120,22,0)+nav()+T(12,11,40,5)+P(10,26,40,20)+[0,1,2,3].map(i=>cir(58,29+i*5,1.2,C.ac)+L(62,28.4+i*5,30)).join("")+[0,1,2].map(i=>r(10+i*34,50,30,10,"rgba(238,242,251,.08)",2)+L(13+i*34,54,16,C.fg)).join("")+P(10,63,36,14,1.5)+P(48,63,16,6.5,1.5)+P(48,70.5,16,6.5,1.5)+`<text x="70" y="70" font-size="10" fill="${C.ac}" font-family="serif">“</text>`+L(77,66,20)+B(84,72,26)),
  pricing:svg(P(0,0,120,22,0)+nav()+T(12,11,40,5)+[0,1,2].map(i=>`<rect x="${10+i*35}" y="${i===1?25:27}" width="31" height="${i===1?28:26}" rx="3" fill="rgba(238,242,251,.07)" stroke="${i===1?C.ac:"none"}" stroke-width="1"/>`+L(15+i*35,32,14,C.ac)+T(15+i*35,37,20,4)+L(15+i*35,44,20)+B(15+i*35,48,21)).join("")+[0,1,2,3].map(i=>cir(14+i*26,61,2,C.ac)+L(18+i*26,60,16,C.fg)).join("")+[0,1].map(rw=>r(10,67+rw*6,100,.8,C.fa,0)+L(10,69+rw*6,36,C.fg)).join("")),
  teampage:svg(P(0,0,120,24,0)+nav()+T(12,12,40,5)+[0,1,2,3].map(i=>cir(22+i*25,38,7,C.pic)+L(14+i*25,49,16,C.fg)).join("")+[0,1,2].map(i=>T(14+i*34,58,16,6)).join("")+L(10,70,60,C.mu)),
};
/* Page starters added with the hero templates (blocks.js): drawn from the nearest existing drawing */
Object.assign(PAGE,{papersizespage:PAGE.catalog,papertypespage:PAGE.catalog,glancepage:PAGE.service,materialspage:PAGE.catalog,projectpage:PAGE.eventpage,campaignpage:PAGE.landing,offerpage:PAGE.landing,thankspage:PAGE.contactpage,soonpage:PAGE.blank,eventpage2:PAGE.eventpage,tablehome:SECTION.tableAsk,tableabout:SECTION.tableTalk,tableservice:SECTION.tableHero,presshome:SECTION.pressHero,pressabout:SECTION.pressCards,pressservice:SECTION.pressFollow,streethome:SECTION.streetGate,streetabout:SECTION.streetFull,streetservice:SECTION.streetHero,...Object.fromEntries(["screen","show","wall","cover"].flatMap(k=>[[k+"home",SECTION[k+"Open"]],[k+"about",SECTION[k+"Cards"]],[k+"service",SECTION[k+"Detail"]]]))});
/* The rebuilt page starters: their opening above two of their parts. */
const inner=(x)=>x.slice(x.indexOf(">")+1,x.lastIndexOf("</svg>")), mini=(art,x,y,w,hh)=>`<svg x="${x}" y="${y}" width="${w}" height="${hh}" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice">${inner(art)}</svg>`;
Object.entries({ portfolio:["frame",SECTION.styleSlides,"stagger"], about:["split","giant","years"], services2:["split","bold","bignum"], faqpage:["split",SECTION.faq,SECTION.quote||SECTION.faq], landing:["frame","giant","posters"], eventpage:["frame","stairs","lead"],
  print3dpage:["split",TEMPLATE["print-3d"],TEMPLATE["paper-types-3d"]], largepage:["split",TEMPLATE["print-sizes-3d"],TEMPLATE["print-3d-large"]],
  contactpage:["split",SECTION.contact||SECTION.faq,"layer"], newspage:["split",TEMPLATE["news-page"],"line"], shoppage:["split","burst",TEMPLATE["shop-grid"]], teampage:["split","tall","voice"],
  printhome:["frame",SECTION.styleReveal,"wall"], agencyhome:[SECTION.styleDots,"bold",SECTION.styleScreens], exhibitionpage:[SECTION.modelHero,SECTION.modelTour,"stairs"], productpage:[SECTION.modelHero,SECTION.modelGallery,"podium"], campaignbold:["frame","burst","posters"] })
  .forEach(([id,parts])=>{ const [a,b,c]=parts.map(x=>FRESHART[x]||x); PAGE[id]=svg(mini(a,0,0,120,42)+mini(b,0,44,59,36)+mini(c,61,44,59,36)); });
const FLOWDISP={
  row:svg(T(10,14,44,4)+[0,1,2].map(i=>B(10+i*36,36,24,i===0?C.ac:"rgba(238,242,251,.22)")+(i<2?dots3(38+i*36,39.3):"")).join("")+`<path d="M22 46 v10 h12" stroke="${C.ac}" fill="none" stroke-width="1.1"/>`+O(36,52,30,12)+L(40,57,18)),
  reveal:svg(T(10,10,44,4)+[0,1,2].map(i=>r(10+i*36,22,26,6,i===1?C.ac:"rgba(238,242,251,.22)",3)+(i<2?dots3(40+i*36,25):"")).join("")+r(10,38,30,30,C.fa,2)+P(45,38,30,30)+r(80,38,30,30,C.fa,2)),
  tabs:svg(T(10,10,44,4)+[0,1,2].map(i=>L(12+i*30,26,22,i===0?C.fg:C.mu)).join("")+r(10,31,24,1.4,C.ac,0)+r(10,32,100,.6,C.fa,0)+r(10,38,100,32,C.fa,3)+P(14,42,38,24)+L(58,46,44,C.fg)+L(58,52,38)+L(58,57,30)),
};
const FLOWDESIGN={
  gears:svg(`<path d="M41.1 37.8L45.7 38.7L45.7 41.3L41.1 42.2L40.3 45.1L43.8 48.2L42.5 50.4L38.1 49.0L36.0 51.1L37.4 55.5L35.2 56.8L32.1 53.3L29.2 54.1L28.3 58.7L25.7 58.7L24.8 54.1L21.9 53.3L18.8 56.8L16.6 55.5L18.0 51.1L15.9 49.0L11.5 50.4L10.2 48.2L13.7 45.1L12.9 42.2L8.3 41.3L8.3 38.7L12.9 37.8L13.7 34.9L10.2 31.8L11.5 29.6L15.9 31.0L18.0 28.9L16.6 24.5L18.8 23.2L21.9 26.7L24.8 25.9L25.7 21.3L28.3 21.3L29.2 25.9L32.1 26.7L35.2 23.2L37.4 24.5L36.0 28.9L38.1 31.0L42.5 29.6L43.8 31.8L40.3 34.9Z" fill="#aab4c6"/><path d="M80.7 41.5L85.7 43.6L85.1 46.1L79.7 45.9L78.4 48.6L82.0 52.7L80.4 54.7L75.6 52.1L73.3 54.0L74.7 59.2L72.4 60.3L69.2 56.0L66.3 56.6L65.3 62.0L62.7 62.0L61.7 56.6L58.8 56.0L55.6 60.3L53.3 59.2L54.7 54.0L52.4 52.1L47.6 54.7L46.0 52.7L49.6 48.6L48.3 45.9L42.9 46.1L42.3 43.6L47.3 41.5L47.3 38.5L42.3 36.4L42.9 33.9L48.3 34.1L49.6 31.4L46.0 27.3L47.6 25.3L52.4 27.9L54.7 26.0L53.3 20.8L55.6 19.7L58.8 24.0L61.7 23.4L62.7 18.0L65.3 18.0L66.3 23.4L69.2 24.0L72.4 19.7L74.7 20.8L73.3 26.0L75.6 27.9L80.4 25.3L82.0 27.3L78.4 31.4L79.7 34.1L85.1 33.9L85.7 36.4L80.7 38.5Z" fill="${C.ac}"/><path d="M109.6 39.8L113.3 40.7L113.3 43.3L109.6 44.2L108.6 47.0L111.2 50.0L109.7 52.0L106.1 50.6L103.7 52.3L103.9 56.2L101.5 57.0L99.5 53.7L96.5 53.7L94.5 57.0L92.1 56.2L92.3 52.3L89.9 50.6L86.3 52.0L84.8 50.0L87.4 47.0L86.4 44.2L82.7 43.3L82.7 40.7L86.4 39.8L87.4 37.0L84.8 34.0L86.3 32.0L89.9 33.4L92.3 31.7L92.1 27.8L94.5 27.0L96.5 30.3L99.5 30.3L101.5 27.0L103.9 27.8L103.7 31.7L106.1 33.4L109.7 32.0L111.2 34.0L108.6 37.0Z" fill="#aab4c6"/>`+[[27,40,8],[64,40,10],[98,42,6]].map(([x,y,q])=>`<circle cx="${x}" cy="${y}" r="${q}" fill="#0b1528" opacity=".55"/>`).join("")+r(20,70,80,1.4,C.fa,1)+r(20,70,44,1.4,C.ac,1)),
  comb:svg([[60,40,1],[39,28],[81,28],[39,52],[81,52],[60,16],[60,64]].map(([x,y,m])=>`<path d="M${x-13} ${y} l6.5 -11 h13 l6.5 11 l-6.5 11 h-13Z" fill="${m?C.ac:C.pic}" stroke="#0b1528" stroke-width="1.6"/>`).join("")),
  row:svg([0,1,2].map(i=>B(14+i*34,36,24,i===0?C.ac:"rgba(238,242,251,.22)")+(i<2?dots3(42+i*34,39.3):"")).join("")),
  orbit:svg(`<circle cx="60" cy="40" r="26" fill="none" stroke="${C.mu}" stroke-width="1"/>`+[0,1,2,3,4].map(i=>{ const a=i/5*Math.PI*2-Math.PI/2; return r(60+26*Math.cos(a)-9,40+26*Math.sin(a)-3.5,18,7,i===0?C.ac:"rgba(238,242,251,.35)",3.5); }).join("")+L(50,38,20,C.fg)+L(53,43,14)),
  timeline:svg(r(22,8,2,64,C.fa,1)+r(22,8,2,40,C.ac,1)+[0,1,2].map(i=>cir(23,14+i*24,3.4,i<2?C.ac:"#0b1528")+`<circle cx="23" cy="${14+i*24}" r="3.4" fill="none" stroke="${C.ac}" stroke-width="1"/>`+B(32,11+i*24,26,i===0?C.ac:"rgba(238,242,251,.22)")+L(62,13+i*24,40)).join("")),
  path:svg([0,1,2,3].map(i=>cir(16+i*29,i%2?50:30,5,i<2?C.ac:"#0b1528")+`<circle cx="${16+i*29}" cy="${i%2?50:30}" r="5" fill="none" stroke="${C.ac}" stroke-width="1"/>`+L(9+i*29,(i%2?50:30)+10,14,C.fg)).join("")+`<path d="M21 30 C 30 30, 36 50, 40 50 M50 50 C 58 50, 64 30, 69 30 M79 30 C 88 30, 94 50, 98 50" stroke="${C.mu}" stroke-width="1.2" fill="none" stroke-dasharray="2 2"/>`),
};
const TABSTYLE={
  line:svg([0,1,2].map(i=>L(14+i*32,26,24,i===0?C.fg:C.mu)).join("")+r(14,32,24,1.8,C.ac,0)+r(10,33.5,100,.6,C.fa,0)+r(10,42,100,28,C.fa,3)),
  pills:svg(O(12,20,96,16,8)+r(14,22,30,12,"rgba(255,203,8,.3)",6)+[0,1,2].map(i=>L(19+i*31,27,20,i===0?C.fg:C.mu)).join("")+r(10,44,100,26,C.fa,3)),
  cards:svg([0,1,2].map(i=>(i===0?r(10+i*34,12,30,26,"rgba(255,203,8,.18)",3):"")+O(10+i*34,12,30,26,3)+cir(17+i*34,20,3,C.ac)+L(14+i*34,29,20,i===0?C.fg:C.mu)).join("")+r(10,44,100,28,C.fa,3)),
  side:svg(r(12,10,1,60,C.fa,0)+[0,1,2,3].map(i=>(i===0?r(12,12,2,10,C.ac,0):"")+L(18,16+i*14,24,i===0?C.fg:C.mu)).join("")+r(50,10,60,60,C.fa,3)+P(54,14,52,30)+L(54,50,40,C.fg)+L(54,56,34)),
};
const ITEMKIND={
  button:svg(B(30,34,60)+L(44,36.4,32,"#1b1300")),
  text:svg(cir(36,40,4,C.ac)+L(44,38.7,44,C.fg)),
  icon:svg(`<circle cx="60" cy="40" r="13" fill="none" stroke="${C.ac}" stroke-width="1.6"/><path d="M54 40 l4 4 8 -8" stroke="${C.ac}" stroke-width="2" fill="none"/>`),
  note:svg(`<path d="M30 46 c6 -10 10 6 16 -2 s8 -8 12 0 s8 6 14 -3 s8 2 14 -1" stroke="${C.ac}" stroke-width="1.6" fill="none" stroke-linecap="round" class="tp-draw"/>`+`<path d="M22 30 l4 6 -6 2z" fill="${C.mg}"/>`),
  svg:svg(`<text x="38" y="48" font-size="22" fill="${C.cy}" font-family="monospace">&lt;/&gt;</text>`),
};
const MENUMODE={
  auto:svg(r(6,10,66,44,C.fa,3)+r(10,15,12,3,C.fg)+L(38,15.3,8)+L(49,15.3,8)+L(60,15.3,8)+P(10,23,58,26)+r(82,10,30,56,C.fa,4)+r(85,14,10,2.5,C.fg)+[0,1,2].map(i=>r(104,14+i*2.2,5,1,C.fg,.5)).join("")+P(85,22,24,30)),
  overlay:svg(r(6,10,66,44,C.fa,3)+r(10,15,12,3,C.fg)+[0,1,2].map(i=>r(60,14.5+i*2.4,8,1.2,C.ac,.6)).join("")+P(10,23,58,26)+r(82,10,30,56,C.fa,4)+r(85,14,10,2.5,C.fg)+[0,1,2].map(i=>r(104,14+i*2.2,5,1,C.ac,.5)).join("")+P(85,22,24,30)),
};
const LINKSTYLE=(()=>{ const base=(mark)=>svg(L(14,38,22)+L(49,38,22,C.fg)+L(84,38,22)+mark); return {
  underline:base(r(49,44,22,1.4,C.ac,0)), overline:base(r(49,32,22,1.4,C.ac,0)), dot:base(cir(60,46,1.8,C.ac)),
  pill:base(`<rect x="44" y="33" width="32" height="13" rx="6.5" fill="none" stroke="${C.ac}" stroke-width="1.3"/>`),
  bracket:base(`<text x="42" y="43" font-size="9" fill="${C.ac}" font-family="monospace">[</text><text x="73" y="43" font-size="9" fill="${C.ac}" font-family="monospace">]</text>`),
  glow:base(`<rect x="46" y="34" width="28" height="11" rx="5" fill="${C.ac}" opacity=".22"/>`), none:base("") }; })();
const SHAPE={ none:"", rounded:"inset(6% round 14%)", pill:"inset(14% 6% round 999px)", arch:"inset(6% 22% 6% 22% round 999px 999px 0 0)", circle:"ellipse(34% 44% at 50% 50%)",
  hexagon:"polygon(28% 8%,72% 8%,92% 50%,72% 92%,28% 92%,8% 50%)", diamond:"polygon(50% 4%,90% 50%,50% 96%,10% 50%)", slant:"polygon(8% 8%,92% 8%,92% 74%,8% 92%)",
  notch:"polygon(8% 8%,80% 8%,92% 26%,92% 92%,20% 92%,8% 74%)", leaf:"inset(8% 18% round 0 50% 0 50%)", blob:"inset(8% 14% round 42% 58% 63% 37% / 45% 38% 62% 55%)" };
const COLORMODE={
  auto:svg(`<path d="M0 0H60V80H0Z" fill="#0b1528"/><path d="M60 0H120V80H60Z" fill="#f4f6fb"/>`+T(14,30,34,5)+L(14,40,28)+r(72,30,34,5,"#151a26")+r(72,40,28,2.6,"rgba(21,26,38,.45)")),
  dark:svg(T(20,30,60,6)+L(20,42,50)+L(20,48,40)),
  light:svg(`<rect width="120" height="80" fill="#f4f6fb"/>`+r(20,30,60,6,"#151a26")+r(20,42,50,2.6,"rgba(21,26,38,.45)")+r(20,48,40,2.6,"rgba(21,26,38,.45)")),
};
const PALETTE={ single:svg(cir(60,40,14,C.ac)), two:svg(cir(50,40,14,C.ac)+cir(70,40,14,C.bl)), brand:svg(cir(36,40,10,C.cy)+cir(52,40,10,C.mg)+cir(68,40,10,C.ac)+cir(84,40,10,"#0072bc")) };
const arrow=(rot)=>svg(`<g transform="rotate(${rot} 60 40)"><path d="M36 40 H82 M72 30 L84 40 72 50" stroke="${C.ac}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`);
const DIR={ right:arrow(0), left:arrow(180), up:arrow(-90), down:arrow(90), diag:arrow(-35), diag2:arrow(35) };
const DIR4={ left:arrow(0), right:arrow(180), up:arrow(-90), down:arrow(90) }; // "opens from" a side: the arrow shows the way it travels
const POS={ left:svg(cir(30,40,16,"rgba(255,203,8,.5)")+L(70,38,30)), center:svg(cir(60,40,16,"rgba(255,203,8,.5)")), right:svg(cir(90,40,16,"rgba(255,203,8,.5)")+L(20,38,30)) };
const SOFTEN={
  side:svg(`<defs><linearGradient id="tpsv" x1="0" x2="1"><stop offset="0" stop-color="#0b1528"/><stop offset=".7" stop-color="#0b1528" stop-opacity="0"/></linearGradient></defs>`+[0,1,2,3,4,5].map(i=>`<path d="M0 ${12+i*11} Q60 ${2+i*11} 120 ${14+i*11}" stroke="${C.cy}" fill="none" opacity=".7"/>`).join("")+`<rect width="120" height="80" fill="url(#tpsv)"/>`+T(10,32,40,5)+L(10,42,30)),
  even:svg([0,1,2,3,4,5].map(i=>`<path d="M0 ${12+i*11} Q60 ${2+i*11} 120 ${14+i*11}" stroke="${C.cy}" fill="none" opacity=".7"/>`).join("")+`<rect width="120" height="80" fill="#0b1528" opacity=".55"/>`+T(10,32,40,5)+L(10,42,30)),
  none:svg([0,1,2,3,4,5].map(i=>`<path d="M0 ${12+i*11} Q60 ${2+i*11} 120 ${14+i*11}" stroke="${C.cy}" fill="none"/>`).join("")+T(10,32,40,5)+L(10,42,30)),
};
/** Background effects: a small drawing per family; the highlighted tile plays the real effect. */
const FXGROUP={
  Lines:svg([0,1,2,3,4].map(i=>`<path d="M-4 ${18+i*11} C30 ${4+i*11} 70 ${34+i*11} 124 ${14+i*11}" stroke="${C.cy}" stroke-width="1.2" fill="none" opacity="${.4+i*.12}"/>`).join("")),
  Masks:svg(`<circle cx="60" cy="40" r="24" fill="none" stroke="${C.ac}" stroke-width="1.4"/>`+[0,1,2,3,4,5,6,7].map(i=>r(i*15+2,0,.6,80,C.fa,0)+r(0,i*11+2,120,.6,C.fa,0)).join("")),
  Colour:svg(`<circle cx="44" cy="38" r="20" fill="${C.mg}" opacity=".55"/><circle cx="72" cy="46" r="20" fill="${C.cy}" opacity=".55"/><circle cx="62" cy="28" r="14" fill="${C.ac}" opacity=".5"/>`),
  Print:svg([C.cy,C.mg,C.ac,"#0072bc"].map((c,i)=>`<path d="M${18+i*22} 0 L${38+i*22} 0 L${18+i*22} 80 L${-2+i*22} 80Z" fill="${c}" opacity=".75"/>`).join("")),
  Type:svg(`<text x="16" y="54" font-size="34" font-weight="700" fill="none" stroke="${C.ac}" stroke-width="1" font-family="sans-serif">Aa</text>`),
  Points:svg([[20,20],[44,34],[70,18],[96,30],[30,58],[62,54],[90,62]].map(([x,y],i,a)=>cir(x,y,1.8,C.fg)+(i?`<path d="M${a[i-1][0]} ${a[i-1][1]} L${x} ${y}" stroke="${C.mu}" stroke-width=".6"/>`:"")).join("")),
  Shapes:svg(`<circle cx="34" cy="32" r="9" fill="none" stroke="${C.cy}" stroke-width="1.4"/><rect x="58" y="22" width="16" height="16" fill="none" stroke="${C.ac}" stroke-width="1.4" transform="rotate(15 66 30)"/><path d="M84 58 l10 -16 10 16z" fill="none" stroke="${C.mg}" stroke-width="1.4"/>`),
};
const GLOBAL=svg(`<circle cx="60" cy="36" r="14" fill="none" stroke="${C.mu}" stroke-width="1.4"/><path d="M46 36 H74 M60 22 C52 30 52 42 60 50 C68 42 68 30 60 22" stroke="${C.mu}" stroke-width="1.2" fill="none"/>`+`<text x="60" y="66" text-anchor="middle" font-size="7" fill="${C.mu}" font-family="sans-serif">GLOBAL</text>`);
const NONE=svg(`<circle cx="60" cy="40" r="14" fill="none" stroke="${C.mu}" stroke-width="1.4"/><path d="M50 50 L70 30" stroke="${C.mu}" stroke-width="1.4"/>`);
const MATCH=svg(`<path d="M38 34 h40 l-6 -6 M82 46 h-40 l6 6" stroke="${C.ac}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);

/* ---------- animated previews ----------
   Each animation is a pair of states: hidden (H) and shown (S). "in" plays H → S, "out" plays S → H,
   "loop" goes S → H → S (hover effects). Keyframes are made once, the first time a preview needs them. */
const full="inset(0% 0% 0% 0%)";
const PRIM={
  fade:["opacity:0","opacity:1"],
  scale:["opacity:0;transform:scale(.55)","opacity:1;transform:scale(1)"],
  shrink:["opacity:0;transform:scale(.6)","opacity:1;transform:scale(1)"],
  rise:["opacity:0;transform:translateY(30%)","opacity:1;transform:translateY(0)"],
  slideUp:["opacity:0;transform:translateY(60%)","opacity:1;transform:translateY(0)"],
  dropTop:["transform:translateY(-110%)","transform:translateY(0)"],
  slideLeft:["opacity:0;transform:translateX(-45%)","opacity:1;transform:translateX(0)"],
  slideRight:["opacity:0;transform:translateX(45%)","opacity:1;transform:translateX(0)"],
  fromSide:["transform:translateX(105%)","transform:translateX(0)"],
  slideAway:["opacity:0;transform:translateY(-55%)","opacity:1;transform:translateY(0)"],
  irisClick:["clip-path:circle(0% at 82% 82%)","clip-path:circle(140% at 82% 82%)"],
  irisTop:["clip-path:circle(0% at 92% 4%)","clip-path:circle(150% at 92% 4%)"],
  iris:["clip-path:circle(0% at 50% 50%)","clip-path:circle(75% at 50% 50%)"],
  spot:["clip-path:circle(0% at 50% 50%);filter:blur(4px)","clip-path:circle(75% at 50% 50%);filter:blur(0)"],
  zoomClick:["opacity:0;transform:scale(.08);transform-origin:82% 82%","opacity:1;transform:scale(1);transform-origin:82% 82%"],
  zoomIn:["opacity:0;transform:scale(1.35)","opacity:1;transform:scale(1)"],
  wipe:["clip-path:inset(0% 100% 0% 0%)","clip-path:"+full],
  wipeUp:["clip-path:inset(100% 0% 0% 0%)","clip-path:"+full],
  wipeDown:["clip-path:inset(0% 0% 100% 0%)","clip-path:"+full],
  curtain:["clip-path:inset(0% 50% 0% 50%)","clip-path:"+full],
  collapse:["clip-path:inset(50% 0% 50% 0%)","clip-path:"+full],
  diagonal:["clip-path:polygon(0% 0%,0% 0%,0% 0%)","clip-path:polygon(0% 0%,200% 0%,0% 200%)"],
  diamond:["clip-path:polygon(50% 50%,50% 50%,50% 50%,50% 50%)","clip-path:polygon(50% -50%,150% 50%,50% 150%,-50% 50%)"],
  flip:["opacity:0;transform:perspective(160px) rotateX(-75deg);transform-origin:50% 0","opacity:1;transform:perspective(160px) rotateX(0deg);transform-origin:50% 0"],
  flipItem:["opacity:0;transform:perspective(120px) rotateY(-90deg)","opacity:1;transform:perspective(120px) rotateY(0deg)"],
  fold:["opacity:.3;transform:perspective(160px) rotateX(45deg);transform-origin:50% 0","opacity:1;transform:perspective(160px) rotateX(0deg);transform-origin:50% 0"],
  tilt:["opacity:0;transform:perspective(160px) rotateX(35deg) translateY(20%)","opacity:1;transform:perspective(160px) rotateX(0deg) translateY(0)"],
  skew:["opacity:0;transform:skewY(8deg) translateY(25%)","opacity:1;transform:skewY(0deg) translateY(0)"],
  blur:["opacity:0;filter:blur(5px)","opacity:1;filter:blur(0px)"],
  dim:["filter:brightness(.25)","filter:brightness(1)"],
  parallax:["transform:translateY(-22%)","transform:translateY(0)"],
  zoomFrame:["transform:scale(1.45)","transform:scale(1)"],
  coverY:["transform:scaleY(1)","transform:scaleY(0)"],
  coverX:["transform:scaleX(1)","transform:scaleX(0)"],
  coverS:["transform:scale(1)","transform:scale(0)"],
  coverL:["transform:translateX(0)","transform:translateX(-101%)"],
  coverR:["transform:translateX(0)","transform:translateX(101%)"],
  sweep:["transform:scaleX(1);transform-origin:100% 50%","transform:scaleX(0);transform-origin:100% 50%"],
  late:["opacity:0","opacity:1"],
  grow:["transform:scaleX(0)","transform:scaleX(1)"],
  /* hover (loop): S is at rest, H is while the pointer is over it */
  hZoom:["transform:scale(1.18)","transform:scale(1)"],
  hTilt:["transform:perspective(160px) rotateY(14deg) rotateX(-6deg)","transform:perspective(160px) rotateY(0deg) rotateX(0deg)"],
  hColor:["filter:grayscale(0)","filter:grayscale(1)"],
  hLift:["transform:translateY(-8%);box-shadow:0 8px 18px rgba(255,203,8,.35)","transform:translateY(0);box-shadow:0 0 0 rgba(255,203,8,0)"],
  hSpot:["transform:translate(60%,10%)","transform:translate(-60%,-10%)"],
  hBright:["opacity:1","opacity:.45"],
  hLine:["transform:scaleX(1)","transform:scaleX(0)"],
  hRaise:["transform:translateY(-35%)","transform:translateY(0)"],
  hGlow:["box-shadow:0 0 10px 2px rgba(255,203,8,.6)","box-shadow:0 0 0 0 rgba(255,203,8,0)"],
  /* easing: the dot travels with each curve */
  ease:["left:10%","left:80%"],
};
/* moves that need more than two states */
const CUSTOM={
  unfold:"0%,12%{clip-path:inset(50% 50% 50% 50%)}32%{clip-path:inset(49% 0% 49% 0%)}56%,86%{clip-path:inset(0% 0% 0% 0%);opacity:1}100%{clip-path:inset(0% 0% 0% 0%);opacity:0}",
  drop:"0%,12%{transform:translateY(-120%)}40%{transform:translateY(7%)}47%{transform:translateY(-4%)}54%,86%{transform:translateY(0);opacity:1}100%{opacity:0}",
  pop:"0%,12%{opacity:0;transform:scale(.3)}38%{opacity:1;transform:scale(1.18)}50%,86%{opacity:1;transform:scale(1)}100%{opacity:0}",
  zoomThrough:"0%,14%{opacity:0;transform:scale(.7)}50%,86%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.25)}",
  elastic:"0%,10%{left:10%}30%{left:88%}38%{left:74%}46%{left:83%}54%,86%{left:80%;opacity:1}100%{left:80%;opacity:0}",
  scan:"0%,10%{transform:translateY(0);opacity:0}14%{opacity:1}46%{transform:translateY(calc(var(--tp-h,54px)));opacity:1}52%,100%{opacity:0;transform:translateY(calc(var(--tp-h,54px)))}",
  midIn:"0%,40%{opacity:0}52%,86%{opacity:1}100%{opacity:0}",
  midOut:"0%{opacity:0}10%,40%{opacity:1}52%,100%{opacity:0}",
  barIn:"0%,8%{transform:translateX(-102%)}38%,46%{transform:translateX(0)}78%,100%{transform:translateX(102%)}",
  draw:"0%,10%{stroke-dashoffset:120}60%,86%{stroke-dashoffset:0;opacity:1}100%{opacity:0}",
};
const EASES={ expo:"cubic-bezier(.16,1,.3,1)", power3:"cubic-bezier(.215,.61,.355,1)", sine:"cubic-bezier(.37,0,.63,1)", back:"cubic-bezier(.34,1.56,.64,1)" };
const KF=new Set();
function kf(name){
  if (KF.has(name) || typeof document==="undefined") return; KF.add(name);
  let body="";
  if (CUSTOM[name.replace(/^tpk-/,"")]) body=CUSTOM[name.replace(/^tpk-/,"")];
  else { const [,p,mode]=name.match(/^tpk-(\w+)-(in|out|loop)$/)||[]; const st=PRIM[p]; if (!st) return; const H="opacity:1;"+st[0], S="opacity:1;"+st[1]; /* opacity in every step, so the fade at the end of a loop doesn't spread over the whole loop */
    body=mode==="in"?`0%,14%{${H}}52%,86%{${S}}100%{${S};opacity:0}`:mode==="out"?`0%{${S};opacity:0}10%,34%{${S}}72%,100%{${H}}`:`0%,18%{${S}}45%,68%{${H}}95%,100%{${S}}`; }
  let st=document.getElementById("tp-kf"); if (!st){ st=document.createElement("style"); st.id="tp-kf"; document.head.append(st); }
  st.append(document.createTextNode(`@keyframes ${name}{${body}}\n`));
}
/** The CSS animation for one moving part: prim plus mode ("in", "out", "loop") or a custom name. */
const anim=(p,mode="in",extra="")=>{ const name=CUSTOM[p]?"tpk-"+p:`tpk-${p}-${mode}`; kf(name); return `animation-name:${name};--tp-d:${mode==="out"?"-.5s":"-1.7s"};${extra}`; };
const part=(cls,style="",inner="")=>`<i class="${cls}" style="${style}">${inner}</i>`;

/* scenes: little stages the moving part lives in */
const sPage=`<div class="tp-pg"><b></b><i></i><i></i><i class="s"></i></div>`;
const sPic=(style="",cls="")=>part("tp-pic "+cls,style);
const sBox=(inner)=>`<div class="tp-box-in"><b></b><i></i><i class="s"></i></div>`+(inner||"");
const BRANDC=["#00aeef","#ed0677","#ffcb08","#0072bc"];
/** Covers over a picture (blinds, shutters, tiles, curtain, CMYK) that move away. */
function covers(kind){
  if (kind==="slatsH") return [0,1,2,3,4].map(i=>part("tp-cv",`top:${i*20}%;height:20.5%;left:0;right:0;transform-origin:50% 0;--i:${i};`+anim("coverY"))).join("");
  if (kind==="slatsV") return [0,1,2,3,4].map(i=>part("tp-cv",`left:${i*20}%;width:20.5%;top:0;bottom:0;transform-origin:0 50%;--i:${i};`+anim("coverX"))).join("");
  if (kind==="tiles"){ let s=""; for (let rr=0;rr<3;rr++) for (let k=0;k<4;k++) s+=part("tp-cv",`left:${k*25}%;top:${rr*33.34}%;width:25.5%;height:33.8%;--i:${(k*3+rr*5)%7*.5};`+anim("coverS")); return s; }
  if (kind==="halves") return part("tp-cv","left:0;top:0;bottom:0;width:50.5%;"+anim("coverL"))+part("tp-cv","right:0;top:0;bottom:0;width:50.5%;"+anim("coverR"));
  if (kind==="cmyk") return [...BRANDC.map((c,i)=>part("tp-cv",`inset:0;background:${c};z-index:${6-i};--i:${i};`+anim("sweep"))),part("tp-cv",`inset:0;z-index:7;--i:-1;`+anim("sweep"))].join("");
  if (kind==="bars") return BRANDC.map((c,i)=>part("tp-cv",`top:0;bottom:0;left:${i*25}%;width:25.5%;background:${c};z-index:6;--i:${i*.4};`+anim("barIn"))).join("");
  if (kind==="cmykBands") return BRANDC.map((c,i)=>part("tp-cv",`left:0;right:0;top:${i*25}%;height:25.5%;background:${c};z-index:6;--i:${i*.4};`+anim("barIn"))).join("");
  return "";
}
const thumb=(inner,cls="")=>`<div class="tp-sc ${cls}">${inner}</div>`;
/** Modal opening/closing: the box over a dimmed page. */
function modalScene(p,mode,cov){ return thumb(sPage+`<i class="tp-dimmer"></i>`+part("tp-t tp-box",anim(p,mode),sBox())+(cov?covers(cov):"")); }
const MODAL_OPEN={ line:"scan", fade:"fade", scale:"scale", slide:"slideUp", iris:"irisClick", zoom:"zoomClick", wipe:"wipe", curtain:"curtain", unfold:"unfold", diagonal:"diagonal", flip:"flip", drop:"drop", blur:"blur", blinds:"#bars", cmyk:"#cmykBands" };
const MODAL_CLOSE={ fade:"fade", shrink:"shrink", slideDown:"slideUp", iris:"irisClick", zoomOut:"zoomClick", wipe:"wipe", curtain:"curtain", collapse:"collapse", flip:"flip", blur:"blur", blinds:"#bars" };
function modalAnim(v,mode){ const p=(mode==="in"?MODAL_OPEN:MODAL_CLOSE)[v]; if (!p) return null;
  if (p==="scan") return thumb(sPage+`<i class="tp-dimmer"></i>`+part("tp-t tp-box",anim("unfold"),sBox())+part("tp-scan",anim("scan")));
  if (p[0]==="#") return modalScene(mode==="in"?"midIn":"midOut",mode,p.slice(1));
  return modalScene(p,mode); }
const SEC_IN={ rise:"rise", fade:"fade", scale:"scale", zoom:"zoomIn", blur:"blur", slideLeft:"slideLeft", slideRight:"slideRight", tilt:"tilt", skew:"skew", wipe:"wipeUp", iris:"iris", curtain:"curtain" };
const SEC_OUT={ fade:"fade", shrink:"shrink", blur:"blur", parallax:"parallax", dim:"dim", fold:"fold", slide:"slideAway" };
function sectionAnim(v,mode){
  if (mode==="in" && v==="stagger") return thumb(`<div class="tp-pg tp-pgs">${[0,1,2,3].map(i=>part(i?"":"b",`--i:${i*1.5};`+anim("rise"))).join("")}</div>`,"tp-light");
  const p=(mode==="in"?SEC_IN:SEC_OUT)[v]; if (!p) return null;
  return thumb(part("tp-t tp-secb",anim(p,mode),`<b></b><i></i><i></i><i class="s"></i>`),"tp-light"); }
const IMG_REVEAL={ wipe:"wipe", iris:"iris", diamond:"diamond", diagonal:"diagonal", split:"curtain", bars:"unfold", curtain:"#halves", blinds:"#slatsH", shutters:"#slatsV", tiles:"#tiles", cmyk:"#cmyk", spot:"spot", zoom:"zoomFrame", blur:"blur" };
function imageReveal(v){ const p=IMG_REVEAL[v]; if (!p) return v==="none"?thumb(sPic()):null;
  if (p[0]==="#") return thumb(sPic()+covers(p.slice(1)));
  return thumb(sPic(anim(p))); }
const IMG_HOVER={ zoom:"hZoom", tilt:"hTilt", color:"hColor", lift:"hLift" };
function imageHover(v){ if (v==="none") return thumb(sPic());
  if (v==="spot") return thumb(sPic("","tp-pic-dark")+part("tp-glow",anim("hSpot","loop"))+cursor());
  const p=IMG_HOVER[v]; return p?thumb(`<div class="tp-clip">${sPic(anim(p,"loop"))}</div>`+cursor()):null; }
const cursor=()=>`<svg class="tp-cur" viewBox="0 0 10 14" style="${anim("hBright","loop")}"><path d="M1 1 L1 12 L4 9 L6 13 L8 12 L6 8 L10 8Z" fill="#fff" stroke="#000" stroke-width=".6"/></svg>`;
function imageShape(v){ const s=SHAPE[v]; if (s==null) return null; return thumb(sPic(s?`clip-path:${s};inset:0`:"inset:10% 8%")); }
const PRESET={ rise:"rise", fade:"fade", scale:"scale", blur:"blur", slideLeft:"slideLeft", slideRight:"slideRight", flip:"flipItem", pop:"pop" };
function presetAnim(v){ const p=PRESET[v]; const items=[0,1,2].map(i=>part("tp-it"+(i===0?" a":""),p?`--i:${i*2};`+anim(p):"")).join(`<i class="tp-d3"></i>`); return (p||v==="none")?thumb(`<div class="tp-row">${items}</div>`):null; }
const MENU_OPEN={ fade:"fade", slide:"fromSide", drop:"dropTop", circle:"irisTop", curtain:"curtain", wipe:"wipeDown", cmyk:"#cmyk" };
const menuPanel=(style)=>part("tp-t tp-menu",style,[0,1,2,3].map(()=>"<i></i>").join(""));
const burger=`<i class="tp-burger"><i></i><i></i><i></i></i>`;
function menuOpen(v){ const p=MENU_OPEN[v]; if (!p) return null;
  if (p[0]==="#") return thumb(sPage+burger+menuPanel(anim("midIn"))+covers("cmyk"));
  return thumb(sPage+burger+menuPanel(anim(p))); }
const MENU_ITEMS={ rise:"rise", fade:"fade", slide:"slideRight", scale:"scale", blur:"blur" };
function menuItems(v){ const p=MENU_ITEMS[v]; if (!p&&v!=="none") return null;
  return thumb(part("tp-menu tp-menu-on","",[0,1,2,3].map(i=>part("",p?`--i:${i*1.5};`+anim(p):anim("fade"))).join(""))); }
function menuHover(v){ const p={fade:"hBright",line:"hLine",lift:"hRaise",glow:"hGlow"}[v]; if (!p) return null;
  const mid=v==="line"?`<i class="tp-lk on"><i class="tp-ul" style="${anim(p,"loop")}"></i></i>`:part("tp-lk on",anim(p,"loop"));
  return thumb(`<div class="tp-links"><i class="tp-lk"></i>${mid}<i class="tp-lk"></i></div>`+cursor()); }
const DOT_MASK="radial-gradient(circle,#000 42%,transparent 46%) 0 0/9px 9px";
function transition(v){
  if (v==="dots") return thumb(sPic("inset:0")+["#00a0dc","#ed0677","#ffcb08"].map((c,i)=>part("tp-t",`inset:0;background:${c};mix-blend-mode:multiply;--i:${i};-webkit-mask:${DOT_MASK};mask:${DOT_MASK};mask-position:${i*3}px ${i*2}px;-webkit-mask-position:${i*3}px ${i*2}px;`+anim("zoomThrough"))).join(""));
  if (v==="walk") return thumb(part("","inset:0;position:absolute;background:#0b1630")+sPic("inset:26% 56% 26% 8%;transform:perspective(60px) rotateY(18deg);")+sPic("inset:14% 6% 14% 46%;"+anim("zoomThrough"),"tp-pic-b"));
  const p={wipe:"wipe",fade:"fade",slide:"fromSide",zoom:"zoomThrough"}[v]; if (!p) return null;
  return thumb(sPic("inset:0")+sPic("inset:0;"+anim(p),"tp-pic-b")+(v==="wipe"?part("tp-wline",anim("fromSide")):"")); }
function titleReveal(v){
  if (v==="chars") return thumb(`<div class="tp-title">${[...Array(8)].map((_,i)=>part("c",`--i:${i*.6};`+anim("rise"))).join("")}</div>`,"tp-light");
  if (v==="words") return thumb(`<div class="tp-title">${[0,1,2].map(i=>part("w",`--i:${i*1.6};`+anim("rise"))).join("")}</div>`,"tp-light");
  if (v==="lines") return thumb(`<div class="tp-title" style="flex-direction:column;align-items:flex-start;gap:4px">${[0,1].map(i=>part("w",`--i:${i*2};`+anim("rise")+(i?"width:60%;":""))).join("")}</div>`,"tp-light");
  if (v==="fade"||v==="blur") return thumb(`<div class="tp-title" style="${anim(v==="fade"?"rise":"blur")}">${[0,1,2].map(()=>part("w")).join("")}</div>`,"tp-light");
  return null; }
function scrollReveal(v){ if (v==="none") return thumb(sPage,"tp-light"); const p={rise:"rise",fade:"fade"}[v]; return p?thumb(part("tp-t tp-secb",anim(p),`<b></b><i></i><i></i><i class="s"></i>`),"tp-light"):null; }
function easeAnim(v){ const fn=EASES[v]; if (!fn&&v!=="elastic") return null;
  return thumb(`<i class="tp-track"></i>`+part("tp-dot",v==="elastic"?anim("elastic"):anim("ease","in",`animation-timing-function:${fn};`))); }
let FXG={}; // background effect → its family (Lines, Colour…), given by registerLists
function fxGlyph(v){ const g=FXG[v]; return g&&FXGROUP[g]?thumb(FXGROUP[g],"tp-fx"):null; }

/* ---------- section extras: icons by titles, logo and button blocks, heading styles, card hover, photo masks ---------- */
PRIM.spinIn=["opacity:0;transform:rotate(-180deg) scale(.4)","opacity:1;transform:rotate(0deg) scale(1)"];
PRIM.drop=["opacity:0;transform:translateY(-70%)","opacity:1;transform:translateY(0)"];
PRIM.flipX=["opacity:0;transform:perspective(120px) rotateX(-80deg)","opacity:1;transform:perspective(120px) rotateX(0deg)"];
PRIM.lFloat=["transform:translateY(-14%)","transform:translateY(0)"];
PRIM.lPulse=["transform:scale(1.14)","transform:scale(1)"];
PRIM.lGlow=["filter:drop-shadow(0 0 5px #ffcb08)","filter:drop-shadow(0 0 0 transparent)"];
PRIM.lSwing=["transform:rotate(14deg)","transform:rotate(-10deg)"];
CUSTOM.nudge="0%,60%,100%{transform:translateX(0)}66%{transform:translateX(-12%)}72%{transform:translateX(12%)}78%{transform:translateX(-6%)}84%{transform:translateX(0)}";
CUSTOM.shineRun="0%,20%{transform:translateX(-120%)}70%,100%{transform:translateX(120%)}";
CUSTOM.typeOn="0%,8%{clip-path:inset(0 100% 0 0)}60%,86%{clip-path:inset(0 0% 0 0)}100%{clip-path:inset(0 0% 0 0);opacity:0}";
const ICON_G=`<svg viewBox="0 0 24 24" width="100%" height="100%"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" fill="none" stroke="${C.ac}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
const icoPart=(style="",x=46,y=24,s=28)=>part("tp-ico",`left:${x/1.2}%;top:${y/.8}%;width:${s/1.2}%;height:${s/.8}%;${style}`,ICON_G);
const ICONPOS={ before:svg(`<g transform="translate(12 28) scale(1)">${ICON_G.replace('width="100%" height="100%"','width="22" height="22"')}</g>`+T(40,34,64,9)+L(40,52,48)),
  after:svg(T(12,34,64,9)+`<g transform="translate(82 28)">${ICON_G.replace('width="100%" height="100%"','width="22" height="22"')}</g>`+L(12,52,48)),
  above:svg(`<g transform="translate(12 10)">${ICON_G.replace('width="100%" height="100%"','width="22" height="22"')}</g>`+T(12,40,70,9)+L(12,58,50)),
  below:svg(T(12,14,70,9)+`<g transform="translate(12 30)">${ICON_G.replace('width="100%" height="100%"','width="22" height="22"')}</g>`+L(12,64,50)) };
const ICONANIM={ pop:"pop", spin:"spinIn", rise:"rise", float:"~lFloat", pulse:"~lPulse", glow:"~lGlow", swing:"~lSwing" };
function iconAnim(v){ if (v==="draw") return thumb(part("tp-ico tp-ico-draw","left:38%;top:24%;width:24%;height:40%",ICON_G.replace('stroke-width="1.8"',`stroke-width="1.8" stroke-dasharray="120" style="${anim("draw")}"`)));
  const p=ICONANIM[v]; if (!p) return null; return thumb(part("tp-ico","left:38%;top:24%;width:24%;height:40%;"+(p[0]==="~"?anim(p.slice(1),"loop"):anim(p)),ICON_G)); }
const BLOCKIN={ fade:"fade", rise:"rise", pop:"pop", blur:"blur", spin:"spinIn", drop:"drop", wipe:"wipe", flip:"flipX" };
const logoGlyph=(style)=>part("tp-lg",style,`<b></b><i></i>`);
function blockIn(v){ const p=BLOCKIN[v]; return p?thumb(logoGlyph(anim(p))):null; }
const BLOCKLOOP={ float:"lFloat", pulse:"lPulse", glow:"lGlow", breathe:"lPulse" };
function blockLoop(v){ if (v==="shine") return thumb(`<div class="tp-lgwrap">${logoGlyph("")}${part("tp-shine",anim("shineRun"))}</div>`);
  if (v==="nudge") return thumb(part("tp-cb",anim("nudge")));
  const p=BLOCKLOOP[v]; return p?thumb(logoGlyph(anim(p,"loop",v==="breathe"?"animation-duration:5s;":""))):null; }
const HEADST={
  gradient:`<defs><linearGradient id="tpHg" x1="0" x2="1"><stop offset="0" stop-color="${C.fg}"/><stop offset="1" stop-color="${C.ac}"/></linearGradient></defs>`+r(12,30,96,14,"url(#tpHg)",3),
  shimmer:`<defs><linearGradient id="tpHs" x1="0" x2="1"><stop offset="0" stop-color="${C.fg}"/><stop offset=".5" stop-color="${C.ac}"/><stop offset="1" stop-color="${C.fg}"/></linearGradient></defs>`+r(12,30,96,14,"url(#tpHs)",3),
  glow:`<defs><filter id="tpHgl" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="3"/></filter></defs>`+r(12,30,96,14,C.ac,3).replace("/>",' filter="url(#tpHgl)" opacity=".7"/>')+r(12,30,96,14,C.fg,3),
  outline:`<rect x="12" y="30" width="96" height="14" rx="3" fill="none" stroke="${C.fg}" stroke-width="1.4"/>`,
  marker:r(10,36,100,11,"rgba(255,203,8,.55)",1)+r(12,30,96,12,C.fg,3),
  underline:r(12,28,96,13,C.fg,3)+r(12,47,96,2.4,C.ac,1),
  cmyk:r(10,29,96,14,"rgba(0,174,239,.8)",3)+r(14,31,96,14,"rgba(237,6,119,.75)",3)+r(12,30,96,14,C.fg,3),
};
function headStyle(v){ if (v==="none") return thumb(svg(r(12,30,96,14,C.fg,3)+L(12,54,70))); const b=HEADST[v]; return b?thumb(svg(b+L(12,56,70))):null; }
function headIn(v){ if (v===""||v==="keep") return scrollReveal("rise"); if (v==="type") return thumb(`<div class="tp-title" style="${anim("typeOn")}">${[0,1,2].map(()=>part("w")).join("")}</div>`,"tp-light"); return titleReveal(v); }
const CARDHOVER={ lift:"hLift", glow:"hGlow", zoom:"hZoom", border:"hGlow" };
function cardHoverPrev(v){ if (v==="tilt") return imageHover("tilt"); if (v==="shine") return thumb(`<div class="tp-clip">${sPic()}${part("tp-shine",anim("shineRun"))}</div>`+cursor());
  if (v==="zoom") return imageHover("zoom"); const p=CARDHOVER[v]; return p?thumb(`<div class="tp-clip">${sPic(anim(p,"loop")+(v==="border"?";outline:2px solid #ffcb08;outline-offset:-2px":""))}</div>`+cursor()):null; }
const FADE_MASK={ fadeBottom:"linear-gradient(#000 40%,transparent)", fadeTop:"linear-gradient(transparent,#000 60%)", fadeSides:"linear-gradient(90deg,transparent,#000 22%,#000 78%,transparent)",
  soft:"radial-gradient(ellipse 60% 60% at 50% 50%,#000 40%,transparent 100%)", stripes:"repeating-linear-gradient(115deg,#000 0 6px,transparent 6px 9px)", halftone:"radial-gradient(circle,#000 55%,transparent 60%) 0 0/6px 6px",
  wave:`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0H100V80C84 96 68 70 50 84S16 98 0 80Z"/></svg>')}") 0 0/100% 100% no-repeat` };
function photoMask(v){ if (v==="word") return thumb(`<div class="tp-word">DOR</div>`);
  if (v==="frame") return thumb(sPic("inset:10% 8%;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,0 0,10% 14%,10% 86%,90% 86%,90% 14%,10% 14%)"));
  if (FADE_MASK[v]) return thumb(sPic(`-webkit-mask:${FADE_MASK[v]};mask:${FADE_MASK[v]}`));
  return imageShape(v); }
const CTA_ST={ site:B(34,34,52,"rgba(255,203,8,.25)")+`<rect x="34" y="34" width="52" height="12" rx="6" fill="none" stroke="${C.ac}" stroke-width=".8"/>`, solid:r(34,34,52,12,C.ac,6), outline:`<rect x="34" y="34" width="52" height="12" rx="6" fill="none" stroke="${C.ac}" stroke-width="1.4"/>`,
  ring:`<rect x="30" y="30" width="60" height="20" rx="10" fill="none" stroke="rgba(255,203,8,.35)" stroke-width="2"/><rect x="34" y="34" width="52" height="12" rx="6" fill="none" stroke="${C.ac}" stroke-width="1"/>`,
  link:L(34,39,40,C.fg)+`<path d="M78 40.3h8 l-3 -3 M86 40.3 l-3 3" stroke="${C.ac}" stroke-width="1.3" fill="none"/>` };
const ctaStyle=v=>CTA_ST[v]?thumb(svg(CTA_ST[v]+(v==="link"?"":L(42,39.2,28,C.fg)))):null;

/* Picture soft edges (feather.js): the sample picture with the mask on */
function featherThumb(v){
  if (v==="none") return thumb(sPic("inset:12% 10%"));
  const P=featherStyleProps(v,45); if (!P.maskImage) return null;
  const css=`inset:6% 5%;-webkit-mask-image:${P.webkitMaskImage};mask-image:${P.maskImage};-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;`+(P.maskComposite?`-webkit-mask-composite:${P.webkitMaskComposite};mask-composite:${P.maskComposite};`:"");
  return thumb(sPic(css.replace(/"/g,"&quot;")));
}
/* Section edge shapes (edges.js): a section in blue cut along the shape, the next section below it */
function edgeShapeThumb(v){
  if (v==="none") return thumb(svg(r(10,8,100,40,C.pic,0)+r(10,48,100,24,C.fa,0)+L(22,22,60,C.fg)+L(22,30,40)));
  const pts=edgeLine(v); if (!pts||pts.length<2) return null;
  const X=x=>(10+x/12).toFixed(1), Y=y=>(34+y*.22).toFixed(1);
  const d="M10,8H110V"+Y(pts[pts.length-1][1])+pts.slice().reverse().map(([x,y])=>"L"+X(x)+","+Y(y)).join("")+"Z";
  const bands=v==="cmyk"?stripePaths(v).map((p,i)=>`<path fill="${[C.cy,C.mg,C.ac][i]}" d="${p.replace(/(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/g,(m,x,y)=>X(+x)+","+Y(+y))}"/>`).join(""):"";
  return thumb(svg(r(10,8,100,64,C.fa,0)+`<path d="${d}" fill="${C.pic}"/>`+bands+L(22,18,60,C.fg)+L(22,26,40)));
}
/* ---------- cards and buttons in the site's own colours, title font, first card title and picture (trypanel.css .tk-…) ---------- */
let TILE={ title:"Card title", pic:"" };
/** The site's own words and picture for these drawings (trypanel.js tileLook). */
function setTileLook(t){ TILE={ title:"Card title", pic:"", ...(t||{}) }; }
const escT=s=>String(s||"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const tkPic=()=>TILE.pic?` style="--tk-pic:url('${escT(encodeURI(TILE.pic).replace(/'/g,"%27"))}')"`:"";
const tk=(cls,body)=>`<span class="tp-sc tk ${cls}"${tkPic()}>${body}</span>`;
const tkCard=(cls="")=>tk(cls,`<span class="tk-card"><span class="tk-pic"></span><span class="tk-in"><span class="tk-title">${escT(TILE.title)}</span><span class="tk-line"></span><span class="tk-line s"></span></span></span>`);
const oneOf=(list,f)=>v=>list.includes(v)?f(v):null;
const cardLookT=oneOf(["","flat","outline","solid","glass","shadow","accent","line","lifted","print"],v=>tkCard(v?"tk-"+(v==="line"?"line-look":v):""));
const cardRoundT=oneOf(["","sharp","soft","round","pill"],v=>tkCard(v?"tk-"+v:""));
const cardSpaceT=oneOf(["","tight","compact","normal","roomy"],v=>tkCard(v?"tk-"+v:""));
const cardSpacePhoneT=oneOf(["","tight","compact","normal","roomy"],v=>tkCard("tk-phone"+(v?" tk-"+v:"")));
const cardDescT=oneOf(["","show","hide"],v=>tkCard(v==="hide"?"tk-nodesc":""));
const btnLookT=oneOf(["","solid","outline","glass","lifted","print","pill"],v=>tk(v?"tk-b-"+v:"",`<span class="tk-btn">Button</span>`));
const photoT=(css="",wrap="")=>tk("",`<span class="tk-photo" style="${css}">${wrap}</span>`);
const FRAME_T={ "":"border-radius:6px", square:"border-radius:0", pill:"width:36%;border-radius:999px", arch:"width:46%;border-radius:999px 999px 5px 5px", circle:"width:auto;aspect-ratio:1;border-radius:50%", blob:"width:52%;border-radius:58% 42% 38% 62%/48% 58% 42% 52%", leaf:"width:54%;border-radius:46% 5px 46% 5px" };
const TONE_T={ none:"", bw:"filter:grayscale(1)", duotone:"filter:grayscale(1) sepia(1) hue-rotate(170deg) saturate(3)", sepia:"filter:sepia(.75)", muted:"filter:saturate(.5) contrast(.9)", vivid:"filter:saturate(1.7) contrast(1.1)" };
const mixT=v=>`<span style="position:absolute;inset:0;background:var(--dk-accent);mix-blend-mode:${v}"></span>`;
const GLOW_T={ none:["",""], inside:["",`<span style="position:absolute;inset:0;background:radial-gradient(circle at 20% 20%,var(--dk-accent),transparent 60%);opacity:.7"></span>`], around:["box-shadow:0 0 18px 2px var(--dk-accent)",""] };
const GLASS_T={ none:"", thin:"outline:4px solid rgba(255,255,255,.22)", thick:"outline:9px solid rgba(255,255,255,.2)" };
const at=(m,k)=>Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;
const RHYTHM_T={ "":[0,0,0], calm:[0,1,0], bold:[0,2,0], editorial:[0,1,0] };
const rhythmT=v=>{ const a=at(RHYTHM_T,v); if (!a) return null; return thumb(svg(a.map((t,i)=>{ const y=4+i*25, big=v==="bold", side=v==="editorial"; return (t?r(0,y,120,24,t===2?"rgba(255,203,8,.4)":"rgba(238,242,251,.12)",0):"")+(side?T(i%2?82:10,y+6,28,5)+L(i%2?10:48,y+7,62)+L(i%2?10:48,y+13,50):T(10,y+4,big?70:44,big?7:4)+L(10,y+14,90)); }).join(""))); };
/* ---------- which preview goes with which list ---------- */
const st=(map)=>v=>map[v]?thumb(map[v]):null;
const KINDS={
  flowDesign:st(FLOWDESIGN), tabStyle:st(TABSTYLE),
  section:st(SECTION), modalType:st(MODAL), layout:st(LAYOUT), pageTemplate:st(PAGE), flowDisplay:st(FLOWDISP), itemKind:st(ITEMKIND),
  menuMode:st(MENUMODE), linkStyle:st(LINKSTYLE), colorMode:st(COLORMODE), palette:st(PALETTE), fxDir:st(DIR), dir4:st(DIR4), fxPos:st(POS), fxSoften:st(SOFTEN),
  modalOpen:v=>modalAnim(v,"in"), modalClose:v=>v==="auto"?thumb(MATCH):modalAnim(v,"out"),
  sectionIn:v=>sectionAnim(v,"in"), sectionOut:v=>sectionAnim(v,"out"),
  iconPos:st(ICONPOS), iconAnim, blockIn, blockLoop, headStyle, headIn, cardHover:cardHoverPrev, photoMask, ctaStyle,
  imageReveal, imageShape, imageHover, edgeShape:edgeShapeThumb, featherStyle:featherThumb, preset:presetAnim, menuOpen, menuItems, menuHover, transition, titleReveal, scrollReveal, ease:easeAnim, bgfx:fxGlyph,
  cardLook:cardLookT, cardRound:cardRoundT, cardSpace:cardSpaceT, cardSpacePhone:cardSpacePhoneT, cardDesc:cardDescT, btnLook:btnLookT, rhythm:rhythmT,
  frame:v=>at(FRAME_T,v)==null?null:photoT(FRAME_T[v]), photoTone:v=>at(TONE_T,v)==null?null:photoT(TONE_T[v]),
  photoBlend:v=>["none","multiply","screen","soft-light","overlay","luminosity","color"].includes(v)?photoT("",v==="none"?"":mixT(v)):null,
  photoGlow:v=>at(GLOW_T,v)?photoT(...GLOW_T[v]):null, photoGlass:v=>at(GLASS_T,v)==null?null:photoT(GLASS_T[v]),
  /* the studio's "New" menu: page templates, modal types and flows in one list */
  create:v=>{ const [k,x]=String(v).split(":"); return k==="page"?KINDS.pageTemplate(x):k==="modal"?KINDS.modalType(x):k==="flow"?(FLOWDESIGN[x]&&x!=="row"?KINDS.flowDesign(x):KINDS.flowDisplay(x)):k==="block"?KINDS.template(x):null; },
  /* block templates (Saved sections, Pages → Add from a template) */
  fresh:v=>FRESHART[v]?thumb(FRESHART[v]):null,
  template:v=>TEMPLATE[v]?thumb(TEMPLATE[v]):TPL_TYPES[v]&&SECTION[TPL_TYPES[v]]?thumb(SECTION[TPL_TYPES[v]]):null,
};
/* In these lists the empty choice is a look of its own ("As designed"), unless its words say it follows the site. */
const EMPTY_IS_LOOK=new Set(["cardLook","cardRound","cardSpace","cardSpacePhone","cardDesc","btnLook","frame","rhythm"]);
/** The preview for one choice, as HTML (empty string when that choice has none). label = the choice's words. */
function previewHtml(kind,value,label=""){
  const v=value==null?"":String(value);
  if (v===""&&EMPTY_IS_LOOK.has(kind)&&!/^(site default|follow|same as the)/i.test(label)) return KINDS[kind]("");
  if (v===""||v==="default") return thumb(GLOBAL);
  const f=KINDS[kind]; const out=f?f(v):null;
  if (out) return out;
  if (v==="none") return thumb(NONE);
  return "";
}
/** Lists in OPT (data.js) that get a visual picker, found by the options' own entries, so a list with
    "Global" or "Effect default" added in front is recognised too. */
const LISTS=new WeakMap();
function registerLists(OPT,{fxGroups=null,...extra}={}){
  if (fxGroups) FXG=fxGroups;
  const map={ modalTypes:"modalType", layouts:"layout", flowDisplays:"flowDisplay", kinds:"itemKind", presets:"preset", imageReveal:"imageReveal", imageShape:"imageShape", imageHover:"imageHover",
    sectionIn:"sectionIn", sectionOut:"sectionOut", modalOpen:"modalOpen", modalClose:"modalClose", menuModes:"menuMode", menuLinkStyles:"linkStyle", menuHover:"menuHover",
    menuOpen:"menuOpen", menuItems:"menuItems", transition:"transition", titleReveal:"titleReveal", scrollReveal:"scrollReveal", ease:"ease", colorModes:"colorMode",
    fxPalettes:"palette", fxDirs:"fxDir", dirs4:"dir4", fxPos:"fxPos", fxSoften:"fxSoften", bgfx:"bgfx",
    iconPos:"iconPos", iconAnim:"iconAnim", blockIn:"blockIn", blockLoop:"blockLoop", headStyles:"headStyle", headIn:"headIn", cardHover:"cardHover", photoMasks:"photoMask", ctaStyles:"ctaStyle", cardLook:"cardLook", cardRound:"cardRound", cardSpace:"cardSpace", cardSpacePhone:"cardSpacePhone", cardDesc:"cardDesc", btnLook:"btnLook", flowDesigns:"flowDesign", tabStyles:"tabStyle", edgeShapes:"edgeShape", featherStyles:"featherStyle", ...extra };
  Object.entries(map).forEach(([k,kind])=>{ const list=OPT[k]; if (Array.isArray(list)) list.forEach(o=>{ if (o&&typeof o==="object") LISTS.set(o,kind); }); });
}
/** Marks one list kept outside OPT (picture frames, photo looks, page rhythm). */
function registerList(list,kind){ (list||[]).forEach(o=>{ if (o&&typeof o==="object") LISTS.set(o,kind); }); }
/** Which preview kind fits these options (or "" for an ordinary dropdown). */
function kindOf(options){
  const n={}; let best="", hi=0;
  (options||[]).forEach(o=>{ const k=o&&typeof o==="object"?LISTS.get(o):null; if (k){ n[k]=(n[k]||0)+1; if (n[k]>hi){ hi=n[k]; best=k; } } });
  return hi>=2?best:"";
}

/* ================= THE PICKER ================= */
let OPEN=null;
/**
 * Turns a <select> into a visual picker. The select stays in the DOM (hidden) and is the source of truth.
 * opts.kind: which previews; opts.fx(box,type): plays a live background effect in a tile (returns a stop function);
 * opts.live: shows the choice under the pointer in the floating preview (trypanel.js), and a click holds it there until "Use this";
 * opts.draw(value): the drawing of a choice, for lists built on the spot (palettes);
 * opts.action: a menu that runs an action and goes back to its placeholder (the "New" menu).
 */
function typePicker(sel,{kind,fx=null,action=false,live=null,draw=null}={}){
  const pvOf=(v,label)=>draw?draw(v):previewHtml(kind,v,label);
  const wrap=document.createElement("div"); wrap.className="tp"+(action?" tp-action":"");
  const btn=document.createElement("button"); btn.type="button"; btn.className="tp-btn"+(sel.className?" "+sel.className:"");
  btn.setAttribute("aria-haspopup","listbox"); btn.setAttribute("aria-expanded","false");
  if (sel.id){ btn.id=sel.id; sel.removeAttribute("id"); }
  const al=sel.getAttribute("aria-label"); if (al) btn.setAttribute("aria-label",al);
  if (sel.title) btn.title=sel.title;
  sel.tabIndex=-1; sel.setAttribute("aria-hidden","true"); sel.classList.add("tp-native");
  const items=()=>{ const out=[]; [...sel.children].forEach(c=>{ if (c.tagName==="OPTGROUP") [...c.children].forEach(o=>out.push({o,group:c.label})); else out.push({o:c,group:""}); }); return out; };
  const sync=()=>{ const o=sel.options[sel.selectedIndex]; const v=o?o.value:"";
    const pv=action&&v===""?"":pvOf(v,o?o.text:"");
    btn.innerHTML=(pv?`<span class="tp-mini">${pv}</span>`:"")+`<span class="tp-name"></span><svg class="tp-chev" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>`;
    btn.querySelector(".tp-name").textContent=o?o.text:""; };
  sel._tpSync=sync; sync();
  btn.addEventListener("click",()=>{ OPEN&&OPEN.wrap===wrap?close():open(); });
  btn.addEventListener("keydown",e=>{ if (e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); open(); } });
  wrap.append(btn,sel);

  let pop=null, stopFx=null, ctl=null, dwell=0;
  function close(focus=true){ if (!pop) return; if (stopFx){ stopFx(); stopFx=null; } clearTimeout(dwell); if (ctl){ ctl.close(); ctl=null; } pop.remove(); pop=null; OPEN=null; btn.setAttribute("aria-expanded","false");
    document.removeEventListener("pointerdown",outside,true); window.removeEventListener("resize",onResize); document.removeEventListener("scroll",onScroll,true); if (focus) btn.focus(); }
  const outside=e=>{ if (pop&&!pop.contains(e.target)&&!btn.contains(e.target)&&!(ctl&&ctl.el.contains(e.target))) close(false); };
  const onResize=()=>place();
  const onScroll=e=>{ if (!(pop&&e.target!==document&&pop.contains(e.target))) place(); }; // scrolling inside the list itself never moves it
  function pick(value){ const changed=sel.value!==value; sel.value=value; if (changed||action) sel.dispatchEvent(new Event("change",{bubbles:true})); sync(); close(); }
  function place(){ if (!pop) return; const vw=window.innerWidth, vh=window.innerHeight, rc=btn.getBoundingClientRect();
    if (vw<(live?900:640)){ const g=pop.querySelector(".tp-grid"), y=g?g.scrollTop:0; Object.assign(pop.style,{left:"0px",right:"0px",top:"auto",bottom:"0px",width:"auto",maxHeight:Math.round(vh*.8)+"px"}); pop.classList.add("sheet");
      if (ctl){ ctl.place(); const top=ctl.topHeight(); if (top){ pop.style.maxHeight="none"; pop.style.top=(top+8)+"px"; } if (g&&g.scrollTop!==y) g.scrollTop=y; } return; } // the list stays where it was scrolled to
    pop.classList.remove("sheet"); const w=Math.min(action?560:live?380:640,vw-24), below=vh-rc.bottom-12, above=rc.top-12, up=below<320&&above>below;
    Object.assign(pop.style,{width:w+"px",left:Math.max(12,Math.min(rc.left,vw-w-12))+"px",right:"auto",maxHeight:Math.max(220,Math.min(520,up?above:below))+"px"});
    if (up){ pop.style.top="auto"; pop.style.bottom=(vh-rc.top+6)+"px"; } else { pop.style.bottom="auto"; pop.style.top=(rc.bottom+6)+"px"; } if (ctl) ctl.place(); }
  function open(){
    if (OPEN) OPEN.close(false);
    const list=items().filter(x=>!(action&&x.o.value===""));
    pop=document.createElement("div"); pop.className="tp-pop"; pop.setAttribute("role","dialog"); pop.setAttribute("aria-label",(al||btn.closest(".field")?.querySelector("label")?.textContent||"Choose")+" — choose");
    const lid="tp"+Math.random().toString(36).slice(2,8);
    const head=document.createElement("div"); head.className="tp-head";
    const q=document.createElement("input"); q.type="search"; q.placeholder="Search "+list.length+" choices"; q.className="tp-q"; q.setAttribute("aria-controls",lid); q.setAttribute("aria-label","Search the choices");
    const x=document.createElement("button"); x.type="button"; x.className="tp-x"; x.setAttribute("aria-label","Close"); x.innerHTML="&times;"; x.onclick=()=>close();
    head.append(q,x);
    const grid=document.createElement("div"); grid.className="tp-grid"; grid.id=lid; grid.setAttribute("role","listbox"); grid.tabIndex=-1;
    const empty=document.createElement("p"); empty.className="tp-empty"; empty.textContent="Nothing matches. Try another word."; empty.hidden=true;
    let lastGroup=null; const tiles=[];
    list.forEach(({o,group},i)=>{
      if (group&&group!==lastGroup){ const g=document.createElement("div"); g.className="tp-group"; g.textContent=group; g.dataset.group=group; grid.append(g); lastGroup=group; }
      const t=document.createElement("div"); t.className="tp-tile"; t.id=lid+"-"+i; t.setAttribute("role","option"); t.dataset.value=o.value; t.dataset.group=group;
      const on=!action&&o.value===sel.value; t.setAttribute("aria-selected",on?"true":"false");
      const pv=pvOf(o.value,o.text);
      t.innerHTML=`<span class="tp-th">${pv||`<span class="tp-sc tp-plain"><b>${(o.text||"?").trim().charAt(0)}</b></span>`}</span><span class="tp-lab"></span>`;
      t.querySelector(".tp-lab").textContent=o.text;
      t.addEventListener("click",()=>{ if (live) hold(t); else pick(o.value); });
      if (live) t.addEventListener("dblclick",()=>pick(o.value));
      t.addEventListener("pointerenter",e=>{ if (!live||e.pointerType==="mouse"||!e.pointerType) setActive(t,false,true); });
      grid.append(t); tiles.push(t);
    });
    pop.append(head,grid,empty);
    let held=null;
    const now=sel.value, showTry=(t,ms)=>{ clearTimeout(dwell); if (!ctl||!t) return; dwell=setTimeout(()=>{ if (ctl) ctl.show(t.dataset.value,t.querySelector(".tp-lab").textContent,{held:t===held,now:t.dataset.value===now}); },ms); };
    const hold=t=>{ if (held) held.classList.remove("held"); held=t; t.classList.add("held"); setActive(t,false); showTry(t,0); };
    if (live) grid.addEventListener("pointerleave",()=>{ if (held&&active!==held) setActive(held,false); }); // back to the one that was clicked
    if (list.length<=6) head.classList.add("tp-head-min");
    (wrap.closest(".adm")||document.body).append(pop); OPEN={wrap,close}; btn.setAttribute("aria-expanded","true");
    if (live){ pop.classList.add("has-try"); ctl=live.start({...live,where:live.where(),beside:()=>pop?pop.getBoundingClientRect():null,onUse:v=>pick(v),onCancel:()=>close()}); }
    place(); document.addEventListener("pointerdown",outside,true); window.addEventListener("resize",onResize); document.addEventListener("scroll",onScroll,true);
    let active=null;
    function setActive(t,scroll=true,pointer=false){ if (active===t) return; if (active) active.classList.remove("on"); active=t; if (stopFx){ stopFx(); stopFx=null; }
      if (!t){ q.removeAttribute("aria-activedescendant"); return; }
      t.classList.add("on"); q.setAttribute("aria-activedescendant",t.id); showTry(t,pointer?130:0); if (scroll) t.scrollIntoView({block:"nearest"});
      if (fx&&kind==="bgfx"){ const v=t.dataset.value; if (v&&v!=="none"&&v!=="default"){ const box=t.querySelector(".tp-sc"); if (box){ box.classList.add("tp-live"); const s=fx(box,v); stopFx=()=>{ try { s&&s(); } catch(e){} box.classList.remove("tp-live"); }; } } } }
    const shown=()=>tiles.filter(t=>!t.hidden);
    const filter=()=>{ const s=q.value.trim().toLowerCase(); tiles.forEach(t=>{ t.hidden=!!s&&!(t.textContent.toLowerCase().includes(s)||(t.dataset.group||"").toLowerCase().includes(s)); });
      grid.querySelectorAll(".tp-group").forEach(g=>{ g.hidden=!tiles.some(t=>!t.hidden&&t.dataset.group===g.dataset.group); });
      const vis=shown(); empty.hidden=!!vis.length; if (!vis.includes(active)) setActive(vis[0]||null); };
    q.addEventListener("input",filter);
    const cols=()=>{ const vis=shown(); if (vis.length<2) return 1; const top=vis[0].offsetTop; let n=0; for (const t of vis){ if (t.offsetTop!==top) break; n++; } return Math.max(1,n); };
    q.addEventListener("keydown",e=>{ const vis=shown(); let i=vis.indexOf(active);
      const mv=d=>{ e.preventDefault(); if (!vis.length) return; i=i<0?0:Math.max(0,Math.min(vis.length-1,i+d)); setActive(vis[i]); };
      if (e.key==="ArrowRight") { if (!q.value||q.selectionStart===q.value.length) mv(1); }
      else if (e.key==="ArrowLeft") { if (!q.value||q.selectionStart===0) mv(-1); }
      else if (e.key==="ArrowDown") mv(cols());
      else if (e.key==="ArrowUp") mv(-cols());
      else if (e.key==="Home"&&!q.value) mv(-vis.length);
      else if (e.key==="End"&&!q.value) mv(vis.length);
      else if (e.key==="Enter"){ e.preventDefault(); if (active) pick(active.dataset.value); }
      else if (e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key==="Tab"){ if (ctl){ e.preventDefault(); if (active) hold(active); ctl.useBtn.focus({preventScroll:true}); } else close(false); } });
    pop.addEventListener("keydown",e=>{ if (e.key==="Escape"&&e.target!==q){ e.preventDefault(); close(); } });
    setActive(tiles.find(t=>t.getAttribute("aria-selected")==="true")||tiles[0]||null);
    /* on a phone the keyboard would cover the sheet: only put the cursor in the search box on bigger screens */
    if (window.innerWidth>=640) q.focus({preventScroll:true}); else grid.focus({preventScroll:true});
    grid.addEventListener("keydown",e=>{ if (e.target===grid&&e.key.length===1){ q.focus(); } else if (e.target===grid&&/^Arrow|Enter|Escape|Home|End/.test(e.key)){ q.dispatchEvent(new KeyboardEvent("keydown",{key:e.key,bubbles:false})); e.preventDefault(); } });
  }
  return wrap;
}

/** The drawing of a section type, as markup ('' when there is none). */
export const sectionDrawing=(type)=>SECTION[type]||'';
/** The drawing of a ready page (page starter). */
export const starterDrawing=(id)=>PAGE[id]||'';
export { typePicker, previewHtml, kindOf, registerLists, registerList, setTileLook, registerTemplates, KINDS };
