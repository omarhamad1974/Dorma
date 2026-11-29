/* Phone navigation: one editor at a time with Done, the bottom bar, More, Start. */
const {mark,snap,base,T}=require('./shot.cjs');
(async()=>{
 const r=await base({viewport:{width:390,height:844},dsf:2,keepText:true,ctx:{isMobile:true,hasTouch:true}}); const p=r.p; p.setDefaultTimeout(8000);
 const vp=async(name,marks)=>snap(p,name,{marks,clip:{x:0,y:0,width:390,height:844}});
 // Start opens first on a phone
 await T('start',async()=>{ await p.waitForTimeout(800); await vp('66-phone-start',[]); await p.keyboard.press('Escape').catch(()=>{}); await p.locator('.wf-sheet .wf-x, .wf-x').first().click().catch(()=>{}); await p.waitForTimeout(600); });
 await T('editor',async()=>{
  await p.locator('.wf-tabs button',{hasText:'Content'}).click(); await p.waitForTimeout(900);
  const sec=p.locator('.sub-item.closed .sub-head, .sub-item .sub-head').nth(2); await sec.scrollIntoViewIfNeeded(); await sec.click(); await p.waitForTimeout(1200);
  await vp('67-phone-editor',[]);
 });
 await T('more',async()=>{ await p.locator('.wf-tabs button',{hasText:'More'}).click(); await p.waitForTimeout(900); await vp('68-phone-more',[]); });
 await r.b.close();
})();
