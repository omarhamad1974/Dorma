/* Show 3 other designs on a phone */
const {snap,base,T}=require('./shot.cjs');
(async()=>{
 const r=await base({viewport:{width:390,height:844},dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 const fr=p.frameLocator('.lp-frame');
 await T('phone',async()=>{
  const fab=p.locator('.lp-fab'); if (await fab.count()) await fab.click().catch(()=>{});
  await p.waitForTimeout(2500);
  await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(900);
  const h=fr.locator('main [id^="sec-"] h2').last(); await h.scrollIntoViewIfNeeded(); await h.click(); await p.waitForTimeout(1200);
  await p.locator('.pe .pe-des .btn',{hasText:'Show 3 other designs'}).click(); await p.waitForTimeout(2000);
  await fr.locator('.dp-opt').first().evaluate(e=>e.scrollIntoView({block:'start'})); await p.waitForTimeout(800);
  await snap(p,'p-designs-phone',{clip:{x:0,y:0,width:390,height:844}});
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
