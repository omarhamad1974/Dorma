/* Breadcrumbs, the page banner and name labels: on the site (computer, phone, Arabic) and in the studio.
   Run: npx vite-node c28cfg.mjs, then node c28.cjs (ONLY=desk,phone-ar,studio to take some). */
const {start,open,DB}=require('./mock.cjs');
const fs=require('fs');
const OUT=process.env.OUT||'shots';
fs.mkdirSync(OUT,{recursive:true});
const c=JSON.parse(fs.readFileSync(process.env.CFG||'crumbs-demo.json','utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at});
const T=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
const top=async(p,name,h=560)=>{ await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(1600); const vp=p.viewportSize(); await p.screenshot({path:`${OUT}/${name}.png`,clip:{x:0,y:0,width:vp.width,height:Math.min(h,vp.height)}}); console.log('shot',name); };
const go=async(p,hash)=>{ await p.evaluate(h=>{location.hash=h},hash); await p.waitForTimeout(2200); };
const openModal=async(p)=>{ // the first button on the page that opens a modal
  const ok=await p.evaluate(()=>{ const b=[...document.querySelectorAll('#main button,#main a')].find(x=>/modal|More|Explore|See/i.test(x.textContent)&&x.offsetParent); if (b){ b.click(); return b.textContent; } return ''; });
  await p.waitForTimeout(2200); return ok; };
(async()=>{
 const errs=[]; const only=process.env.ONLY||'';
 for (const [lang,vp,tag] of [['en',{width:1280,height:860},'desk'],['ar',{width:390,height:844},'phone-ar'],['ar',{width:1280,height:860},'desk-ar']]){
  if (only && !only.split(',').includes(tag)) continue;
  const r=await start({viewport:vp,dsf:2,hash:'#printing-finishing'}); const p=r.p; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text()); });
  await p.evaluate(l=>{localStorage.setItem('dorma.lang',l); localStorage.removeItem('dorma.nameLabels');},lang); await p.reload(); await p.waitForTimeout(2800);
  await T(tag+' crumbs',()=>top(p,`200-${tag}-crumbs-hero`,tag==='phone-ar'?520:420));
  await T(tag+' banner pic',async()=>{ await go(p,'agency'); await top(p,`201-${tag}-banner-picture`,tag==='phone-ar'?640:560); });
  await T(tag+' banner colour',async()=>{ await go(p,'packaging'); await top(p,`202-${tag}-banner-colour`,tag==='phone-ar'?520:420); });
  await T(tag+' modal',async()=>{ await go(p,'print'); const t=await openModal(p); console.log('opened via',t.trim().slice(0,30)); await p.screenshot({path:`${OUT}/203-${tag}-modal-crumbs.png`}); console.log('shot modal'); await p.keyboard.press('Escape'); await p.waitForTimeout(900); });
  if (tag==='desk'){
    await T('labels',async()=>{ await p.evaluate(()=>localStorage.setItem('dorma.nameLabels','1')); await go(p,'agency'); await p.reload(); await p.waitForTimeout(2800);
      await p.screenshot({path:`${OUT}/204-desk-labels.png`}); console.log('shot labels');
      await p.evaluate(()=>scrollTo(0,700)); await p.waitForTimeout(1200); await p.screenshot({path:`${OUT}/205-desk-labels-more.png`}); console.log('shot labels more');
      const t=await openModal(p); console.log('modal via',t.trim().slice(0,30)); await p.screenshot({path:`${OUT}/206-desk-labels-modal.png`}); console.log('shot labels modal'); await p.keyboard.press('Escape'); await p.waitForTimeout(900);
      await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(600);
      const tags=await p.locator('.nm-tag').allTextContents(); console.log('tags',tags.length,tags.slice(0,8));
      await p.locator('#main .nm-tag:not(.nm-flow):not(.nm-block)').nth(2).click(); await p.waitForTimeout(3500);
      console.log('after click hash',await p.evaluate(()=>location.hash), 'panel', await p.evaluate(()=>document.querySelector('#admSub .tabs .on')?.textContent));
      await p.screenshot({path:`${OUT}/207-desk-label-opened.png`}); console.log('shot opened'); });
    await T('visitor',async()=>{ const r2=await start({viewport:vp,hash:'#agency',noAuth:true}); await r2.p.evaluate(()=>localStorage.setItem('dorma.nameLabels','1')); await r2.p.reload(); await r2.p.waitForTimeout(2500);
      console.log('visitor tags',await r2.p.locator('.nm-tag,.nm-bar').count()); await r2.b.close(); });
  }
  await r.b.close();
 }
 if (!only || only.includes('studio')){
  const r=await start({viewport:{width:1440,height:960},dsf:2}); const p=r.p; p.on('pageerror',e=>errs.push(e.message));
  await T('studio crumbs',async()=>{ await open(p,'design','Site and titles'); const cd=p.locator('.card-a',{hasText:'Breadcrumbs'}).first(); await cd.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await cd.screenshot({path:`${OUT}/208-studio-crumbs.png`}); console.log('shot studio crumbs');
    const nl=p.locator('.card-a',{hasText:'Name labels'}).first(); await nl.scrollIntoViewIfNeeded(); await nl.screenshot({path:`${OUT}/209-studio-labels.png`}); console.log('shot studio labels'); });
  await T('studio top',async()=>{ await open(p,'content','Pages'); await p.evaluate(()=>{ const b=[...document.querySelectorAll('.adm-body .li,.adm-body button')].find(x=>/Packaging/.test(x.textContent)); b&&b.click(); }); await p.waitForTimeout(1200);
    const cd=p.locator('.card-a').filter({has:p.locator('text=Top of the page')}).first(); await cd.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await cd.screenshot({path:`${OUT}/210-studio-top-of-page.png`}); console.log('shot top of page');
    const sec=p.locator('.sub-item').first(); await sec.scrollIntoViewIfNeeded(); await sec.click({position:{x:40,y:16}}).catch(()=>{}); await p.waitForTimeout(800); await sec.screenshot({path:`${OUT}/211-studio-banner-section.png`}); console.log('shot banner section'); });
  await T('studio health',async()=>{ await open(p,'care','Health check'); const nl=p.locator('.card-a',{hasText:'Name labels'}).first(); await nl.scrollIntoViewIfNeeded(); await nl.screenshot({path:`${OUT}/212-studio-health-labels.png`}); console.log('shot health labels'); });
  await r.b.close();
 }
 console.log('page errors:',errs.length?errs:'none');
})();
