/* Add and delete while previewing: level chips, the bar on the picked part, "+ Add section here", Undo. */
const {snap,base,top,T}=require('./shot.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 const fr=p.frameLocator('.lp-frame');
 const secCount=()=>p.evaluate(()=>{ const a=window.__dormaStore; return null; });
 await T('pick card',async()=>{
  await p.locator('.adm-top button',{hasText:'Live preview'}).first().click(); await p.waitForTimeout(2500);
  // make the window big for clear pictures
  await p.locator('.lp .lp-b.dock').click().catch(()=>{}); await p.waitForTimeout(800);
  await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(900);
  const n0=await fr.locator('[id^="sec-"]').count(); console.log('sections in preview',n0);
  const gaps=await fr.locator('.dp-gap').count(); console.log('gap buttons visible',gaps);
  const h3=fr.locator('main [id^="sec-"] :is(h3,h4,b,strong,span,p)',{hasText:/^Photography, Video & Music$/}).first(); await h3.scrollIntoViewIfNeeded(); const t=await h3.innerText(); console.log('tap h3:',t.slice(0,50));
  await h3.click(); await p.waitForTimeout(1200);
  console.log('chips:',(await p.locator('.pe .pe-chip').allInnerTexts()).join(' | '),' on:',await p.locator('.pe .pe-chip.on').innerText().catch(()=>'-'));
  console.log('acts:',(await p.locator('.pe .pe-acts .btn').allInnerTexts()).join(' | '));
  console.log('frame bar:',(await fr.locator('.dp-bar').innerText().catch(()=>'(none)')).replace(/\n/g,' | '));
  await snap(p,'130-preview-parts',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.pe .pe-lv',n:1,pos:'l'},{sel:'.pe .pe-acts',n:2,pos:'l'}]});
  // duplicate from the frame bar
  const items0=await fr.locator('.dp-sel').count(); console.log('outlined',items0);
  await fr.locator('.dp-bar .dp-bar-b',{hasText:'Duplicate'}).click(); await p.waitForTimeout(1500);
  console.log('toast:',await p.locator('.pe-undo').innerText().catch(()=>'(none)'));
  // delete the card: the "Delete or keep?" pop-up asks first
  const del=p.locator('.pe .pe-acts .btn.danger'); await del.click(); await p.waitForTimeout(300); console.log('asks:',(await p.locator('.cdlg-m').innerText()).replace(/\n/g,' / ')); await p.locator('.cdlg .btn.danger').click(); await p.waitForTimeout(1200);
  console.log('after delete chips:',(await p.locator('.pe .pe-chip').allInnerTexts()).join(' | '));
  await p.locator('.pe-undo button').click(); await p.waitForTimeout(1500);
  console.log('after undo: picking',await p.locator('.lp.is-picking').count());
 });
 await T('section delete + undo',async()=>{
  const s=fr.locator('main [id^="sec-"] h2').nth(1); await s.scrollIntoViewIfNeeded(); await s.click(); await p.waitForTimeout(1000);
  await p.locator('.pe .pe-chip',{hasText:'Section'}).click(); await p.waitForTimeout(500);
  const n1=await fr.locator('main [id^="sec-"]').count();
  await fr.locator('.dp-bar .dp-bar-b.danger').click(); await p.waitForTimeout(400);
  await snap(p,'131-preview-delete',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.cdlg .btn.danger').click(); await p.waitForTimeout(1800);
  const n2=await fr.locator('main [id^="sec-"]').count(); console.log('sections',n1,'->',n2,'panel:',await p.locator('.pe .pe-gone').innerText().catch(()=>'-'));
  await snap(p,'132-preview-undo',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.pe-undo button',n:1,pos:'l'}]});
  await p.locator('.pe-undo button').click(); await p.waitForTimeout(1800);
  console.log('after undo sections',await fr.locator('main [id^="sec-"]').count());
 });
 await T('add here',async()=>{
  await p.waitForTimeout(500);
  const g=fr.locator('.dp-gap').first(); console.log('gaps',await fr.locator('.dp-gap').count());
  await snap(p,'133-add-here',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.lp-frame',n:1,pos:'l'}]});
  await g.click(); await p.waitForTimeout(800);
  console.log('gallery where:',await p.locator('.qa-where').innerText().catch(()=>'-'));
  const n1=await fr.locator('main [id^="sec-"]').count();
  await p.locator('.qa-tile',{hasText:'Questions and answers'}).first().click(); await p.waitForTimeout(1800);
  console.log('sections',n1,'->',await fr.locator('main [id^="sec-"]').count(),'panel title:',await p.locator('.pe .pe-ttl b').innerText().catch(()=>'-'));
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
