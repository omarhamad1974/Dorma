/* Add and delete while previewing, on a phone. */
const {snap,base,T}=require('./shot.cjs');
(async()=>{
 const r=await base({viewport:{width:390,height:844},dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 const fr=p.frameLocator('.lp-frame');
 await T('phone',async()=>{
  await p.locator('.lp-fab').click(); await p.waitForTimeout(2500);
  await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(900);
  const t=fr.locator('main [id^="sec-"] :is(h3,h4,b,strong,span,p)',{hasText:/^Photography, Video & Music$/}).first(); await t.scrollIntoViewIfNeeded(); await t.click(); await p.waitForTimeout(1300);
  console.log('chips:',(await p.locator('.pe .pe-chip').allInnerTexts()).join(' | '));
  console.log('frame bar:',(await fr.locator('.dp-bar').innerText().catch(()=>'(none)')).replace(/\n/g,' | '));
  await snap(p,'p-preview-parts',{});
  const cnt=()=>fr.locator('main [id^="sec-"] :is(h3,h4,b,strong,span,p)',{hasText:/^(Photography, Video & Music|New item)$/}).count();
  console.log('before',await cnt());
  await fr.locator('.dp-bar .dp-bar-b',{hasText:'Add item'}).click(); await p.waitForTimeout(1500);
  console.log('after frame click',await cnt(), 'toast', await p.locator('.pe-undo').count());
  await p.locator('.pe .pe-acts .btn',{hasText:'Add item'}).click(); await p.waitForTimeout(1500);
  console.log('after panel click',await cnt(), 'toast', await p.locator('.pe-undo').count());
  console.log('panel picked:',await p.locator('.pe .pe-field.picked input').first().inputValue().catch(()=>'-'));
  console.log('undo toast:',await p.locator('.pe-undo').isVisible());
  await snap(p,'p-preview-added',{});
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
