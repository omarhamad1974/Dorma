/* One category list and auto pictures: Content → Categories, a section's "Category and auto pictures", the Auto switch
   on one picture, and the Print page on the site. Run: npx vite-node c40cfg.mjs, then node c40.cjs */
const {snap,base,open,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
const fs=require('fs');
const c=JSON.parse(fs.readFileSync(process.env.CFG||'cats-demo.json','utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at});
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 await T('categories tab',async()=>{ await open(p,'content','Categories'); await p.waitForTimeout(700);
  await snap(p,'240-categories-list',{el:'.card-a:has(.cat-ed)',pad:6,maxH:1500,marks:[{sel:'.cat-ed-row.is-sub',n:1,pos:'l'},{sel:'.cat-ed-more select',nth:0,n:2,pos:'l'},{sel:'.cat-ed-more select',nth:1,n:3,pos:'r'}]});
  const t=p.locator('.card-a:has(.cat-use)'); await t.scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  await snap(p,'241-categories-use',{el:'.card-a:has(.cat-use)',pad:6,maxH:1200}); });
 await T('section box',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(500);
  await p.click('.md-head'); await p.waitForTimeout(300); await p.locator('.md-rows button',{hasText:/^Print/}).first().click(); await p.waitForTimeout(800);
  const sec=p.locator('.sub-item[data-sec="s-auto-cards"]'); await sec.locator('.sub-head .t').click(); await p.waitForTimeout(600);
  const box=sec.locator('.smart-box'); await box.locator('summary').click(); await p.waitForTimeout(500); await box.scrollIntoViewIfNeeded();
  await snap(p,'242-section-auto',{el:'.sub-item[data-sec="s-auto-cards"] .smart-box',pad:8,marks:[{sel:'.smart-box[open] select',nth:0,n:1,pos:'l'},{sel:'.smart-box[open] .smart-thumbs',n:2,pos:'l'},{t:'Freeze these pictures',n:3,pos:'r'}]}); });
 await T('slot auto',async()=>{ const sec=p.locator('.sub-item[data-sec]').first(); await sec.locator('.sub-head .t').click(); await p.waitForTimeout(500);
  const b=sec.locator('button',{hasText:'Auto from category'}).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await p.waitForTimeout(500);
  await snap(p,'243-slot-auto',{el:'.mp:has(.mp-auto)',pad:8}); });
 await T('site',async()=>{ await p.goto('http://localhost:5174/#print'); await p.waitForTimeout(2500);
  const s=p.locator('#sec-s-auto-cards'); await s.scrollIntoViewIfNeeded(); await p.evaluate(()=>{ const e=document.querySelector('#sec-s-auto-cards'); scrollTo(0,e.getBoundingClientRect().top+scrollY-60); }); await p.waitForTimeout(2500);
  await snap(p,'244-site-auto',{clip:{x:0,y:0,width:1280,height:900}}); });
 await r.b.close();
})();
