/* Missing translations → Arabic for the whole site (sitearabicpanel.js). Run: node c52.cjs */
const {snap,base,open}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await p.waitForFunction(async()=>{ const S=await import('/src/studio/store.ts'); return !!S.Store.draft; });
 /* sample gaps: a few Arabic boxes emptied on Home (not saved) */
 await p.evaluate(async()=>{ const S=await import('/src/studio/store.ts'); const D=S.Store.draft; const home=D.pages.find(x=>x.id===D.site.homePage)||D.pages[0];
   let k=0; const w=(v)=>{ if(!v||typeof v!=='object'||k>=4) return; if(!Array.isArray(v)&&'en' in v&&'ar' in v){ if(typeof v.en==='string'&&v.en.length>3){ v.ar=''; k++; } return; } Object.values(v).forEach(x=>w(x)); };
   home.sections.slice(1,3).forEach(s=>{ k=0; w(s); }); });
 await open(p,'writing','Missing translations'); await p.waitForTimeout(1200);
 await snap(p,'330-site-arabic',{el:'.lc-whole .card-a',pad:6,marks:[{t:'Fill all missing Arabic from the English',exact:false,tag:'button',n:1,pos:'l'},{t:'I understand the Arabic already written will be replaced',exact:false,tag:'label',n:2,pos:'l'}]});
 await p.locator('button',{hasText:'Fill all missing Arabic from the English'}).click();
 await p.waitForTimeout(1500); await snap(p,'331-site-arabic-running',{el:'.lc-whole .card-a',pad:6});
 await p.waitForSelector('text=Missing Arabic filled',{timeout:60000}); await p.waitForTimeout(500);
 await p.evaluate(()=>{ const d=document.querySelector('.lc-whole details:last-of-type'); if(d) d.open=true; });
 await snap(p,'332-site-arabic-done',{el:'.lc-whole .card-a',pad:6,maxH:900});
 await p.locator('button',{hasText:'Done'}).first().click(); await p.waitForTimeout(400);
 await p.locator('.lc-whole input[type=checkbox]').check();
 await p.locator('button',{hasText:'Update all Arabic from the English'}).click(); await p.waitForTimeout(400);
 await snap(p,'333-site-arabic-confirm',{});
 await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(500); await snap(p,'334-site-arabic-phone',{});
 await r.b.close();
})();
