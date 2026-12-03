/* More templates, studio side: the ＋ gallery with topic chips (Offers and packages), the New modal menu with
   Ready-made modal, the ready-made modals gallery and the new modal's sections. Run: CFG=templates-demo.json node c25.cjs */
const {snap,base,open,top,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs'); const fs=require('fs');
{ const c=JSON.parse(fs.readFileSync(process.env.CFG||'templates-demo.json','utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at}); }
const clean=p=>p.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 await T('gallery topics',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(800);
  const gap=p.locator('#admBody .qa-gap').first(); await top(p,gap,300); await gap.hover(); await gap.locator('.qa-plus').click(); await p.waitForTimeout(700);
  await snap(p,'180-gallery-topics',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.qa-topics',n:1,pos:'l'}]});
  await p.locator('.qa-topics .qa-chip',{hasText:'Offers and packages'}).click(); await p.waitForTimeout(500);
  await snap(p,'181-gallery-offers',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.qa-topics .qa-chip',{hasText:'Intros and headers'}).click(); await p.waitForTimeout(500);
  await snap(p,'182-gallery-intros',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.qa-topics .qa-chip',{hasText:'Every topic'}).click(); await p.fill('.qa-q','arabic printing'); await p.waitForTimeout(400);
  await p.fill('.qa-q','questions'); await p.waitForTimeout(400);
  await snap(p,'183-gallery-questions',{clip:{x:0,y:0,width:1280,height:900}});
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
 });
 await T('ready-made modals',async()=>{ await open(p,'blocks','Modals'); await p.waitForTimeout(800);
  await p.locator('.tp-btn[aria-label="Make a new modal"]').first().click(); await p.waitForTimeout(500);
  await snap(p,'184-new-modal-menu',{main:true,y0:60,h:840,marks:[{t:'Ready-made modal (service, gallery, video, quote…)…',exact:false,tag:'span,div,button',n:1,pos:'l'}]});
  await p.locator('.tp-pop [role=option], .tp-pop button',{hasText:'Ready-made modal'}).first().click(); await p.waitForTimeout(700);
  console.log('modal tiles:', await p.locator('.qa-tile.k-modal').count());
  await snap(p,'185-ready-modals',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.qa-tile.k-modal',{hasText:'Service detail pop-up'}).click(); await p.waitForTimeout(1000); await clean(p);
  console.log('sections:',(await p.locator('#admBody .qa-list > .sub-item .sub-head .k').allInnerTexts()).join(' | '));
  const card=p.locator('#admBody .card-a',{hasText:'Sections inside this modal'}).first(); await top(p,card,160);
  await snap(p,'186-modal-made',{main:true,y0:60,h:840});
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
