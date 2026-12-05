/* Language check (Content → Language check), its outlines in the live preview, and the large editor. Run: node c41.cjs */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 /* sample gaps for the pictures (the sample site has both languages everywhere): a few Arabic and one English emptied, not saved */
 await p.waitForFunction(async()=>{ const S=await import('/src/studio/store.ts'); return !!S.Store.draft; });
 await p.evaluate(async()=>{ const S=await import('/src/studio/store.ts'); const D=S.Store.draft; const home=D.pages.find(x=>x.id===D.site.homePage)||D.pages[0];
   let k=0; const w=(v,max)=>{ if(!v||typeof v!=='object'||k>=max) return; if(!Array.isArray(v)&&'en' in v&&'ar' in v){ if(typeof v.en==='string'&&v.en.length>3){ v.ar=''; k++; } return; } Object.values(v).forEach(x=>w(x,max)); };
   home.sections.slice(1,4).forEach(s=>{ k=0; w(s,3); });
   for (const pg of D.pages.filter(x=>x.nav)) { const s=pg.sections.find(x=>['cta','features','grid','cards','imageText','steps','faq','accordion'].includes(x.type)&&!x.hidden&&x.title&&typeof x.title==='object'); if (s){ s.title.ar=''; break; } }
   const sec=home.sections[4]; if (sec&&sec.title&&typeof sec.title==='object') sec.title.en=''; });
 await open(p,'content','Language check'); await p.waitForTimeout(900);
 await T('list',async()=>{ await snap(p,'240-langcheck',{main:true,y0:120,h:780,marks:[{sel:'.lib-kinds .chip',nth:1,n:1,pos:'l'},{sel:'.lc-row .lc-col textarea, .lc-row .lc-col input',n:2,pos:'l'},{t:'Show in preview',n:3,pos:'l'}]}); });
 await T('type',async()=>{ const b=p.locator('.lc-row .lc-col input').first(); await b.fill('منذ عام ٢٠٠٠'); await p.waitForTimeout(400); await snap(p,'241-langcheck-done',{el:'.lc-row.is-done',pad:6}); });
 await T('preview',async()=>{ await p.locator('button',{hasText:'Show in preview'}).first().click(); await p.waitForTimeout(3500);
   await p.locator('.lc-row button',{hasText:'On the page'}).last().click(); await p.waitForTimeout(6000);
   await snap(p,'242-langcheck-preview',{el:'.lp',pad:2}); });
 await T('editor',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(700);
   const sec=p.locator('.sub-item[data-sec]').nth(2); await sec.locator('.sub-head .t').click(); await p.waitForTimeout(600);
   const ta=sec.locator('.ta-box.is-rich').first(); await ta.locator('.ta-max').click(); await p.waitForTimeout(400);
   const t=p.locator('.ta-box.is-max textarea'); await t.fill('We plan, print and build.\n\nOur services\nOffset printing\nDigital printing\nLarge format\n\nEverything under one roof.');
   await t.evaluate(e=>{ const s=e.value.indexOf('Our services'); e.setSelectionRange(s,s+12); }); await p.click('.ta-box.is-max .rt-sub');
   await t.evaluate(e=>{ const s=e.value.indexOf('Offset'); const f=e.value.indexOf('Large format')+12; e.setSelectionRange(s,f); }); await p.click('.ta-box.is-max .rt-ul');
   await t.evaluate(e=>{ const s=e.value.indexOf('one roof'); e.setSelectionRange(s,s+8); }); await p.click('.ta-box.is-max .rt-bold'); await p.waitForTimeout(300);
   await snap(p,'243-large-editor',{marks:[{sel:'.ta-box.is-max .rt-bold',n:1,pos:'b'},{sel:'.ta-box.is-max .rt-title',n:2,pos:'b'},{sel:'.ta-box.is-max .rt-ul',n:3,pos:'b'},{sel:'.ta-box.is-max .rt-preview',n:4,pos:'tr'}]});
   await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(500); await snap(p,'244-large-editor-phone');
   await p.setViewportSize({width:1280,height:900}); await p.click('.ta-box.is-max .btn.primary'); await p.waitForTimeout(400); });
 await r.b.close();
})();
