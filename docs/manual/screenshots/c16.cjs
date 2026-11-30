/* Faster page building: the ＋ between sections and its gallery, the Move menu, Edit on page from the live preview. */
const {snap,base,open,top,T}=require('./shot.cjs');
const clean=p=>p.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));
(async()=>{
 const r=await base(); const p=r.p;  p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 await T('gaps',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(800);
  await p.locator('#admBody button',{hasText:'Fold all'}).first().click().catch(()=>{});
  const gap=p.locator('#admBody .qa-gap').nth(2); await top(p,gap,300); await gap.hover(); await p.waitForTimeout(400);
  await snap(p,'90-plus-line',{main:true,marks:[{sel:'#admBody .qa-gap:hover .qa-plus',n:1,pos:'l'},{sel:'#admBody .sub-item .qa-move',n:2,nth:2,pos:'tr'},{sel:'#admBody .sub-item .handle',n:3,nth:2,pos:'l'}]});
  await gap.locator('.qa-plus').click(); await p.waitForTimeout(700);
  await snap(p,'91-gallery',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.qa-q',n:1,pos:'l'},{sel:'.qa-chips',n:2,pos:'l'},{sel:'.qa-where',n:3,pos:'l'}]});
  await p.fill('.qa-q','questions'); await p.waitForTimeout(400);
  await snap(p,'92-gallery-search',{clip:{x:0,y:0,width:1280,height:700}});
  const before=await p.locator('#admBody .qa-list > .sub-item').count();
  await p.locator('.qa-tile',{hasText:'Questions and answers'}).first().click(); await p.waitForTimeout(900);
  const after=await p.locator('#admBody .qa-list > .sub-item').count();
  const third=await p.locator('#admBody .qa-list > .sub-item').nth(2).locator('.sub-head .k').innerText();
  console.log('sections',before,'->',after,'; new #3 kind:',third);
  await clean(p);
  const card=p.locator('#admBody .qa-list > .sub-item').nth(2);
  await card.locator('.sub-head').first().click(); await p.waitForTimeout(300);
  await card.locator('.sub-head .qa-move').first().click(); await p.waitForTimeout(400);
  await snap(p,'93-move-menu',{main:true});
  await p.locator('.qa-menu button',{hasText:'Move up'}).click(); await p.waitForTimeout(600);
  const k2=await p.locator('#admBody .qa-list > .sub-item').nth(1).locator('.sub-head .k').innerText(); console.log('after move up, #2 kind:',k2);
  // keyboard move
  await p.locator('#admBody .qa-list > .sub-item').nth(1).locator('.handle').focus(); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(400);
  const k3=await p.locator('#admBody .qa-list > .sub-item').nth(2).locator('.sub-head .k').innerText(); console.log('after arrow down, #3 kind:',k3);
  await clean(p);
 });
 await T('edit-on-page',async()=>{
  await p.locator('.adm-top button',{hasText:'Live preview'}).first().click().catch(async()=>{ await p.evaluate(()=>{}); });
  await p.waitForTimeout(2500);
  await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(800);
  const fr=p.frameLocator('.lp-frame');
  const h=fr.locator('main h2, #app h2').first(); const txt=await h.innerText(); console.log('tap heading:',txt.slice(0,60));
  await h.click(); await p.waitForTimeout(900);
  const val=await p.locator('.pe .pe-field.picked input, .pe .pe-field.picked textarea').first().inputValue().catch(()=>'(none)'); console.log('panel picked value:',val.slice(0,60));
  await snap(p,'94-edit-on-page',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.lp .lp-b.pick',n:1,pos:'l'},{sel:'.pe .pe-field.picked',n:2,pos:'l'},{sel:'.pe .pe-more summary',n:3,pos:'l'},{sel:'.pe .pe-foot',n:4,pos:'l'}]});
  const inp=p.locator('.pe .pe-field.picked input').first();
  if (await inp.count()){ await inp.fill(txt+' (edited)'); await p.waitForTimeout(1600); const now=await fr.locator('main h2, #app h2').first().innerText().catch(()=>'' ); console.log('preview after typing:',now.slice(0,70)); }
  await p.locator('.pe .pe-x').click(); await p.waitForTimeout(500);
  console.log('panel closed:', await p.locator('.pe').count()===0, 'picking off:', !(await p.locator('.lp.is-picking').count()));
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
