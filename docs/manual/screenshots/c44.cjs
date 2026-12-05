/* "Delete or keep?" pop-up: a section's Remove (computer and phone) and a category in use. Run: node c44.cjs (shots 280-282) */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 await open(p,'content','Pages'); await p.waitForTimeout(800);
 await T('section',async()=>{ await p.locator('.sub-item[data-sec] .sub-head button[aria-label="Remove"]').nth(3).click(); await p.waitForTimeout(400);
   await snap(p,'280-confirm-section'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
   if (await p.locator('.cdlg').count()) throw new Error('Esc did not close'); });
 await T('phone',async()=>{ await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(600);
   await p.locator('.sub-item[data-sec] .sub-head button[aria-label="Remove"]').nth(2).evaluate(e=>e.click()); await p.waitForTimeout(400);
   await snap(p,'281-confirm-phone'); await p.locator('.cdlg .btn',{hasText:'Keep'}).click(); await p.setViewportSize({width:1280,height:900}); });
 await T('category',async()=>{ await open(p,'content','Categories'); await p.waitForTimeout(800);
   const btn=p.locator(".cat-ed-row .btn.danger",{hasText:"Remove"}).last(); await btn.click(); await p.waitForTimeout(400);
   await snap(p,'282-confirm-category'); await p.keyboard.press('Escape'); });
 await r.b.close();
})();
