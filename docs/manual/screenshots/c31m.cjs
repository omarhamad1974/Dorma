/* Show 3 other designs for a modal */
const {snap,base,T}=require('./shot.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 const fr=p.frameLocator('.lp-frame');
 await T('modal',async()=>{
  await p.locator('.adm-top button',{hasText:'Live preview'}).first().click(); await p.waitForTimeout(2500);
  await p.locator('.lp .lp-b.dock').click().catch(()=>{}); await p.waitForTimeout(800);
  await p.evaluate(()=>{ const f=document.querySelector('.lp-frame'); f.contentWindow.postMessage({type:'dorma:preview',go:{modal:'md-quote'}},location.origin); }); await p.waitForTimeout(2500);
  console.log('modals open:',await fr.locator('#modalRoot [data-modal]').count(), await fr.locator('#modalRoot').innerText().then(t=>t.slice(0,80)).catch(()=>'-'));
  await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(900);
  const t=fr.locator('#modalRoot [data-modal] h2, #modalRoot [data-modal] h3').first(); console.log('tap',await t.innerText()); await t.click(); await p.waitForTimeout(1200);
  console.log('panel:',(await p.locator('.pe .pe-ttl').innerText().catch(()=>'(no panel)')).replace(/\n/g,' / '));
  await p.locator('.pe .pe-des .btn',{hasText:'Show 3 other designs'}).click(); await p.waitForTimeout(1500);
  console.log('opts:',(await p.locator('.pe .pe-des-o .pe-des-t span').allInnerTexts()).join(' | '));
  await p.locator('.pe .pe-des-o .btn',{hasText:'Preview'}).first().click(); await p.waitForTimeout(2000);
  await snap(p,'196-modal-designs',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.pe .pe-des-o .btn',{hasText:'Use this design'}).first().click(); await p.waitForTimeout(1500);
  console.log('toast:',await p.locator('.pe-undo').innerText().catch(()=>'(none)'));
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
