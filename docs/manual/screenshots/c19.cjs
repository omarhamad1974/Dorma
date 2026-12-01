/* Titles and title icons, captions: the Global style cards, a Library item's own caption choice, a section's icon below its title,
   a carousel's own title, and the site with captions hidden. */
const {snap,base,open,top,T}=require('./shot.cjs');
const clean=p=>p.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));
/* labels are shown in capitals, so find them by their source text and tag them for the marks */
const tag=(p,list)=>p.evaluate(list=>{ document.querySelectorAll('[data-mk]').forEach(e=>e.removeAttribute('data-mk'));
  list.forEach(([t,k])=>{ const el=[...document.querySelectorAll('#admBody label')].filter(e=>e.getBoundingClientRect().width>0).find(e=>e.textContent.trim().startsWith(t)); if (el) el.setAttribute('data-mk',k); }); },list);
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 const draft=fn=>p.evaluate(async src=>{ const {Store}=await import('/src/studio/store.ts'); for (let i=0;i<50&&!Store.draft;i++) await new Promise(r=>setTimeout(r,200)); const {touch}=await import('/src/studio/admin.js'); (0,eval)('('+src+')')(Store.draft); touch({theme:true}); },fn.toString());
 // sample choices so the pictures show something: an icon by a section title, below it
 await draft(D=>{ const home=D.pages.find(x=>x.id===D.site.homePage)||D.pages[0]; const s=(home.sections||[]).find(x=>x&&x.title&&x.type!=='heroCarousel'&&!x.hidden);
   const ic=(D.icons||[])[0]; if (s&&ic){ s.headIcon=ic.id; } window.__sec=s&&s.id; });
 await T('titles card',async()=>{ await open(p,'design','Global style'); await p.waitForTimeout(900);
  const card=p.locator('#admBody .card-a',{hasText:'Titles and title icons'}).first();
  const sel=(label,v)=>card.locator('.field',{has:p.locator('label',{hasText:label})}).locator('select').first().selectOption(v);
  await sel('Weight (also cards and modals)','600');
  await card.locator('.field',{has:p.locator('label',{hasText:'Position'})}).locator('select').selectOption('below').catch(async()=>{ await draft(D=>{ D.motion.deco.iconPos='below'; }); });
  await top(p,card,260); await clean(p);
  await snap(p,'110-titles-card',{el:'#admBody .card-a:has-text("Titles and title icons")',maxH:1500,marks:[{t:'Carousel and hero titles',n:1,pos:'l'},{t:'Section titles',n:2,pos:'l'},{t:'Icon by a title',n:3,pos:'l'}]});
 });
 await T('captions card',async()=>{ const card=p.locator('#admBody .card-a',{hasText:'Captions with pictures and videos'}).first();
  await card.locator('select').first().selectOption('hide'); await p.waitForTimeout(300); await top(p,card,260); await clean(p);
  await tag(p,[['Captions with pictures','a']]); await snap(p,'111-captions-card',{el:'#admBody .card-a:has-text("Captions with pictures and videos")',marks:[{sel:'[data-mk="a"]',n:1,pos:'l'}]});
 });
 await T('library caption',async()=>{ await open(p,'media','Library'); await p.waitForTimeout(1200);
  await p.locator('#admBody .lib-grid > *').first().click(); await p.waitForTimeout(1200);
  const f=p.locator('#admBody .field',{has:p.locator('label',{hasText:'Caption on the site'})}).first();
  await f.locator('select').selectOption('show'); await top(p,f,420); await clean(p);
  await tag(p,[['Caption on the site','a']]); await snap(p,'112-library-caption',{main:true,marks:[{sel:'[data-mk="a"]',n:1,pos:'l'}]});
 });
 await T('section icon',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(900);
  const id=await p.evaluate(()=>window.__sec); console.log('section with icon:',id);
  const it=p.locator('#admBody .sub-item',{hasText:'An agency'}).first(); await top(p,it,200); await it.locator('.sub-head').first().click(); await p.waitForTimeout(700);
  const box=it.locator('details.sec-deco').first(); await box.evaluate(e=>e.open=true); await p.waitForTimeout(400);
  const pos=box.locator('.field',{has:p.locator('label',{hasText:'Position'})}).first(); await top(p,pos,330);
  await tag(p,[['Position','a'],['Size compared','b']]); await snap(p,'113-section-icon',{main:true,marks:[{sel:'[data-mk="a"]',n:1,pos:'l'},{sel:'[data-mk="b"]',n:2,pos:'tl'}]});
 });
 await T('carousel title',async()=>{ await open(p,'content','Carousels'); await p.waitForTimeout(900);
  const f=p.locator('#admBody .field',{has:p.locator('label',{hasText:'Colours, title and filter for this carousel'})}).first();
  await top(p,f,160); const sw=f.locator('button,input[type=radio]',{hasText:'Custom'}).first(); if (await sw.count()) { await sw.click(); await p.waitForTimeout(400); }
  await top(p,f.locator('label',{hasText:'Title font'}),330);
  await tag(p,[['Title font','a'],['Title weight','b']]); await snap(p,'114-carousel-title',{main:true,marks:[{sel:'[data-mk="a"]',n:1,pos:'l'},{sel:'[data-mk="b"]',n:2,pos:'tl'}]});
 });
 await T('site',async()=>{ await p.evaluate(async()=>{ const {previewDraft}=await import('/src/studio/admin.js'); previewDraft(); }); await p.waitForTimeout(3500);
  await snap(p,'115-site-hero',{clip:{x:0,y:0,width:1280,height:900}});
  const n=await p.evaluate(()=>{ const s=document.querySelector('.hi.hi-below'); if (s) s.scrollIntoView({block:'center'}); return !!s; }); console.log('icon below found:',n); await p.waitForTimeout(1800);
  await snap(p,'116-site-icon-below',{clip:{x:0,y:0,width:1280,height:900}});
  const count=()=>p.evaluate(()=>document.querySelectorAll('figure > figcaption.cap, .bk-cap').length);
  console.log('captions with Hide:', await count());
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
