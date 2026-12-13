/* Design → Colours → Palettes (palettespanel.js). Run: node c54.cjs (dev server on 5174) */
const {base,open,T}=require('./shot.cjs');
const el=async(p,sel,name,o={})=>{ const l=p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await l.screenshot({path:`shots/${name}.png`,...o}); console.log('shot',name); };
(async()=>{
 const r=await base({dsf:2,viewport:{width:1500,height:1000}}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await open(p,'design','Colours'); await p.waitForTimeout(800);
 await T('tiles',async()=>{ await el(p,'.pq-tile >> nth=0','350-palette-dorma'); await el(p,'.pq-tile >> nth=4','350b-palette-blue-orange'); });
 await T('words',async()=>{ await p.locator('.pq-tile').nth(4).locator('summary').click(); await el(p,'.pq-tile >> nth=4','351-palette-words'); });
 await T('apply',async()=>{ await p.locator('.pq-tile').nth(4).locator('.btn',{hasText:'Use this palette'}).click(); await p.waitForTimeout(1000); await el(p,'.pq-undo','352-palette-undo'); });
 await T('tune',async()=>{ await el(p,'.card-a:has(.pt-wrap)','353-fine-tune'); });
 await T('match',async()=>{ await el(p,'.card-a:has(.pm-list)','354-matching'); });
 await r.b.close();
 const q=await base({dsf:3,viewport:{width:390,height:844}}); const pp=q.p; pp.setDefaultTimeout(8000);
 await pp.evaluate(()=>{ location.hash='#admin'; }); await pp.waitForTimeout(500);
 await T('phone',async()=>{ await pp.evaluate(async()=>{ const A=await import('/src/studio/admin.js'); A.openPanel('theme'); }); await pp.waitForTimeout(800);
   await pp.locator('.pq-tile').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-120)); await pp.waitForTimeout(400); await pp.screenshot({path:'shots/355-palettes-phone.png'}); console.log('shot phone'); });
 await q.b.close();
})();
