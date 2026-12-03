/* Shop on the site: the five layouts, filters, the product pop-up and the wish list (computer, phone, Arabic).
   Run: npx vite-node c27cfg.mjs, then node c27.cjs (ONLY=desk,phone-ar,… to take some). */
const {start,DB}=require('./mock.cjs');
const fs=require('fs');
const OUT=process.env.OUT||'shots';
fs.mkdirSync(OUT,{recursive:true});
const c=JSON.parse(fs.readFileSync(process.env.CFG||'shop-demo.json','utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at});
const T=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
const settle=async(p)=>{ for(let y=0;y<6000;y+=500){ await p.evaluate(y=>scrollTo(0,y),y); await p.waitForTimeout(100);} await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(500); };
const shot=async(p,sel,name,wait=1200)=>{ const l=p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(wait); await l.screenshot({path:`${OUT}/${name}.png`}); console.log('shot',name); };
const go=async(p,hash)=>{ await p.evaluate(h=>{location.hash=h},hash); await p.waitForTimeout(1800); await settle(p); };
(async()=>{
 const errs=[]; const only=process.env.ONLY||'';
 for (const [lang,vp,tag] of [['en',{width:1280,height:900},'desk'],['ar',{width:390,height:844},'phone-ar'],['en',{width:390,height:844},'phone'],['ar',{width:1280,height:900},'desk-ar']]){
  if (only && !only.split(',').includes(tag)) continue;
  const r=await start({viewport:vp,dsf:2,hash:'#shop',noAuth:false}); const p=r.p; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text()); });
  await p.evaluate(l=>{localStorage.setItem('dorma.lang',l); localStorage.removeItem('dorma.wish');},lang); await p.reload(); await p.waitForTimeout(2500); await settle(p);
  await T(tag+' grid',async()=>{ await shot(p,'#sec-s-grid',`190-${tag}-grid`); });
  await T(tag+' filter',async()=>{ const chip=p.locator('#sec-s-grid .sh-chip').nth(2); await chip.scrollIntoViewIfNeeded(); await chip.click(); await p.waitForTimeout(1200); await shot(p,'#sec-s-grid',`191-${tag}-filtered`,300);
    await p.locator('#sec-s-grid .sh-chip').first().click(); await p.waitForTimeout(900); });
  await T(tag+' add',async()=>{ const card=p.locator('#sec-s-grid .sh-card').nth(1); await card.scrollIntoViewIfNeeded(); await card.locator('.sh-add-btn').click(); await p.waitForTimeout(400);
    const c2=p.locator('#sec-s-grid .sh-card').nth(3); await c2.locator('.sh-step').last().click(); await c2.locator('.sh-add-btn').click(); await p.waitForTimeout(800);
    await shot(p,'#sec-s-grid .sh-card >> nth=1',`192-${tag}-card-added`,200); });
  await T(tag+' strip',async()=>{ await shot(p,'#sec-s-strip',`193-${tag}-strip`); });
  await T(tag+' modal',async()=>{ const card=p.locator('#sec-s-grid .sh-card').first(); await card.scrollIntoViewIfNeeded(); await card.locator('.sh-open').click(); await p.waitForTimeout(2000);
    await p.screenshot({path:`${OUT}/194-${tag}-product.png`}); console.log('shot product');
    const th=p.locator('.pd-thumb').nth(1); if (await th.count()){ await th.click(); await p.waitForTimeout(700); }
    await p.locator('.pd-info .sh-add-btn').click(); await p.waitForTimeout(600);
    await p.locator('.m-close').click(); await p.waitForTimeout(1200); });
  await T(tag+' drawer',async()=>{ await p.locator('.wish-fab').click(); await p.waitForTimeout(1200); await p.screenshot({path:`${OUT}/195-${tag}-wishlist.png`}); console.log('shot wishlist');
    if (tag==='desk'){ const f=p.locator('.wish-panel'); await f.locator('input[name=name]').fill('Sample visitor'); await f.locator('input[name=email]').fill('sample@example.com'); await p.waitForTimeout(2600);
      await f.locator('.wp-send').click(); await p.waitForTimeout(1200); await p.screenshot({path:`${OUT}/196-${tag}-sent.png`}); console.log('shot sent'); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(600); });
  for (const [h,sel,n] of [['shop-side','#sec-s-side','197'],['shop-cards','#sec-s-cards','198'],['shop-compact','#sec-s-compact','199']]){
    if (tag==='desk-ar' && n!=='197') continue;
    await T(tag+' '+h,async()=>{ await go(p,h); await shot(p,sel,`${n}-${tag}-${h}`); });
  }
  await r.b.close();
 }
 console.log('page errors:',errs.length?errs:'none');
})();
