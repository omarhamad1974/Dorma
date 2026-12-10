/* Edit on page: tap a service icon on the home page, its colour and "Where this colour comes from" (iconsource.js). */
const {snap,base,T}=require('./shot.cjs');
(async()=>{
 const r=await base({viewport:{width:1280,height:1400}}); const p=r.p; p.setDefaultTimeout(9000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 await p.evaluate(async()=>{
  const {Store}=await import('/src/studio/store.ts'); const B=await import('/src/studio/blocks.js'); const D=Store.draft;
  const home=D.pages.find(x=>x.id===(D.site.homePage||'home'))||D.pages[0];
  const sec={...B.sectionFromTemplate('services-columns'),id:'s-svc-demo'}; home.sections.splice(1,0,sec);
  const ids=new Set(); sec.groups.forEach(g=>g.items.forEach(it=>{ const t=it.action&&it.action.target; if(t) ids.add(String(t).split('/')[0]); }));
  ids.forEach(id=>{ let pg=D.pages.find(x=>x.id===id); if(!pg){ pg={id,title:{en:id},sections:[],nav:false}; D.pages.push(pg); } pg.service={on:true,icon:'',color:''}; });
  sec.groups.forEach(g=>g.items.forEach(it=>{ const t=it.action&&it.action.target; const pg=t&&D.pages.find(x=>x.id===String(t).split('/')[0]); if(pg&&!pg.service.icon) pg.service.icon=it.icon||'i-pen'; }));
  const first=D.pages.find(x=>x.service); first.service.color='#16b673';
  D.theme.iconColor='#ffcb08'; try{localStorage.setItem('dorma.siteMode','dark')}catch(e){}
  const A=await import('/src/studio/admin.js'); A.touch({theme:true});
 });
 await T('icon',async()=>{
  await p.locator('.adm-top button',{hasText:'Live preview'}).first().click(); await p.waitForTimeout(2500);
  await p.locator('.lp .lp-b.pick').click(); await p.waitForTimeout(800);
  const fr=p.frameLocator('.lp-frame');
  const ic=fr.locator('#sec-s-svc-demo .sv-ic').nth(1); await ic.scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await ic.click(); await p.waitForTimeout(1200);
  console.log('icon box:', await p.locator('.pe .pe-icon').count());
  await p.evaluate(()=>{ const d=document.querySelector('.pe .pe-ic-from'); if(d) d.open=true; }); await p.waitForTimeout(300);
  await snap(p,'300-icon-service',{clip:{x:0,y:0,width:1280,height:1400}});
  const col=await fr.locator('#sec-s-svc-demo .sv-ic').nth(1).evaluate(e=>getComputedStyle(e).color); console.log('icon colour in preview:',col);
  console.log((await p.locator('.pe .pe-icon').innerText()).replace(/\n+/g,' | ')); await p.evaluate(()=>{ const b=document.querySelector('.pe .pe-body'), i=document.querySelector('.pe .pe-icon'); if(b&&i) b.scrollTop=i.offsetTop-b.offsetTop-8; }); await p.waitForTimeout(300); await p.evaluate(()=>{ const e=document.querySelector('.pe'); e.style.height='auto'; e.style.maxHeight='none'; e.style.top='10px'; const b=e.querySelector('.pe-body'); b.style.maxHeight='none'; b.style.overflow='visible'; e.querySelector('.pe-parts')&&(e.querySelector('.pe-parts').style.display='none'); }); await p.waitForTimeout(200); await snap(p,'301-icon-panel',{el:'.pe .pe-icon',maxH:1400});
  const sw=p.locator('.pe .pe-icon .cp-swatch').first(); console.log('swatches', await p.locator('.pe .pe-icon .cp-swatch').count());
 });
 await T('pick-colour',async()=>{ await p.locator('.pe .pe-icon .my-sw button').first().click(); await p.waitForTimeout(1800); const fr=p.frameLocator('.lp-frame'); console.log('after picking service colour:', await fr.locator('#sec-s-svc-demo .sv-ic').nth(1).evaluate(e=>getComputedStyle(e).color), 'other row:', await fr.locator('#sec-s-svc-demo .sv-ic').nth(2).evaluate(e=>getComputedStyle(e).color)); });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
