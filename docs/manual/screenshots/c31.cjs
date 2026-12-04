/* Edit on page → Show 3 other designs: three looks stacked under the section, Use this design, 3 more, Undo; a flow's looks. */
const {snap,base,T}=require('./shot.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack)); p.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
 const fr=p.frameLocator('.lp-frame');
 const tap=process.env.TAP||'';
 await T('open',async()=>{
  await p.locator('.adm-top button',{hasText:'Live preview'}).first().click(); await p.waitForTimeout(2500);
  await p.locator('.lp .lp-b.dock').click().catch(()=>{}); await p.waitForTimeout(800);
  await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(900);
  const types=await p.evaluate(()=>0);
  const heads=await fr.locator('main [id^="sec-"] h2').allInnerTexts(); console.log('h2s:',heads.slice(0,14).join(' | '));
 });
 await T('section designs',async()=>{
  const h=fr.locator('main [id^="sec-"] h2').nth(+(process.env.NTH||1));
  await h.scrollIntoViewIfNeeded(); await h.click(); await p.waitForTimeout(1200);
  console.log('panel:',await p.locator('.pe .pe-ttl').innerText());
  await p.locator('.pe .pe-des .btn',{hasText:'Show 3 other designs'}).click(); await p.waitForTimeout(2000);
  console.log('options:',(await p.locator('.pe .pe-des-o').allInnerTexts()).map(x=>x.replace(/\n/g,' / ')).join(' || '));
  console.log('note:',await p.locator('.pe .pe-des .pe-note').innerText().catch(()=>'-'));
  console.log('stacked in preview:',await fr.locator('.dp-opt').count(),'labels:',(await fr.locator('.dp-optl').allInnerTexts()).join(' | '));
  await snap(p,'190-designs',{clip:{x:0,y:0,width:1280,height:900}});
  await fr.locator('.dp-opt').nth(1).evaluate(e=>e.scrollIntoView({block:'start'})); await p.waitForTimeout(700);
  await snap(p,'191-designs-scrolled',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.pe .pe-i').click(); await p.waitForTimeout(300);
  await snap(p,'192-designs-help',{el:'.pe',pad:6});
  await p.locator('.pe .pe-i').click();
  await p.locator('.pe .pe-des .btn',{hasText:'3 more designs'}).click(); await p.waitForTimeout(1500);
  console.log('3 more:',(await p.locator('.pe .pe-des-o .pe-des-t span').allInnerTexts()).join(' | '));
  await fr.locator('.dp-opt').first().evaluate(e=>e.scrollIntoView({block:'start'})); await p.waitForTimeout(700);
  const lbl=await fr.locator('.dp-optl').first().innerText().catch(()=>'');
  console.log('use from frame:',lbl.replace(/\n/g,' '));
  await fr.locator('.dp-optl .dp-optl-b').first().click(); await p.waitForTimeout(1800);
  console.log('toast:',await p.locator('.pe-undo').innerText().catch(()=>'(none)'));
  console.log('after use stacked:',await fr.locator('.dp-opt').count());
  await snap(p,'193-design-used',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.pe-undo button').click(); await p.waitForTimeout(1800);
  console.log('after undo ok');
 });
 await T('flow designs',async()=>{
  await p.locator('.lp .lp-b.pick').click().catch(()=>{}); await p.waitForTimeout(400);
  if(!(await p.locator('.lp.is-picking').count())) { await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(600); }
  await fr.locator('body').evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(500);
  const fi=fr.locator('.fi').first(); await fi.scrollIntoViewIfNeeded(); await fi.click(); await p.waitForTimeout(1200);
  console.log('panel:',await p.locator('.pe .pe-ttl').innerText());
  await p.locator('.pe .pe-des .btn',{hasText:'Show 3 other designs'}).click(); await p.waitForTimeout(1500);
  console.log('flow options:',(await p.locator('.pe .pe-des-o .pe-des-t span').allInnerTexts()).join(' | '));
  await p.locator('.pe .pe-des-o .btn',{hasText:'Preview'}).first().click(); await p.waitForTimeout(1200);
  await snap(p,'194-flow-designs',{clip:{x:0,y:0,width:1280,height:900}});
 });
 await T('setting',async()=>{
  await p.locator('.pe .pe-x').click().catch(()=>{}); await p.waitForTimeout(500);
  await p.evaluate(()=>{ location.hash='#admin'; }); 
  const b=p.locator('.adm-side button',{hasText:'Design'}); await b.click(); await p.waitForTimeout(600);
  await p.locator('button',{hasText:'Site and titles'}).first().click(); await p.waitForTimeout(900);
  console.log('subtabs:',(await p.locator('#admSub button').allInnerTexts()).join('|'));
  const c=p.locator('.card-a',{hasText:'Show 3 other designs'}).first(); await c.scrollIntoViewIfNeeded();
  await snap(p,'195-designs-setting',{el:'.card-a:has-text("Show 3 other designs")',pad:8});
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
