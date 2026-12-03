/* More templates: the new ready-made sections on the site (computer in English, phone in Arabic) and a ready-made modal.
   Run after c25cfg.mjs: CFG=templates-demo.json node c25s.cjs */
const {start,DB}=require('./mock.cjs');
const fs=require('fs');
const OUT=process.env.OUT||'shots';
const cfgFile=process.env.CFG||'templates-demo.json';
{ const c=JSON.parse(fs.readFileSync(cfgFile,'utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at}); }
const T=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
const settle=async(p)=>{ for(let y=0;y<16000;y+=500){ await p.evaluate(y=>scrollTo(0,y),y); await p.waitForTimeout(110);} await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(600); };
const sec=async(p,id,name)=>{ const l=p.locator('#sec-s-'+id).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(1100); await l.screenshot({path:`${OUT}/${name}.png`}); console.log('shot',name); };
(async()=>{
 const errs=[];
 for (const [lang,vp,tag] of [['en',{width:1280,height:900},'desk'],['ar',{width:390,height:844},'phone-ar']]){
  const r=await start({viewport:vp,dsf:2,hash:'#templates-demo'}); const p=r.p; p.on('pageerror',e=>errs.push(e.message));
  await p.evaluate(l=>{localStorage.setItem('dorma.lang',l)},lang); await p.reload(); await p.waitForTimeout(2500); await settle(p);
  await T(tag,async()=>{
   for (const id of ['hero-page','about-statement','service-detail','service-features','steps-print','before-after','packages-3','offer-band','story','team-round','quotes-3','stats-since','faq-print','cta-quote'])
     await sec(p,id,`160-${tag}-${id}`);
   await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(500);
   await p.locator('#sec-s-hero-page a, #sec-s-hero-page button').filter({hasText:/pop-up|نافذة/}).first().click(); await p.waitForTimeout(2600);
   await p.screenshot({path:`${OUT}/161-${tag}-modal-service.png`}); console.log('shot modal');
   await p.locator('#modalRoot .panel').evaluate(e=>e.scrollTop=e.scrollHeight*0.45).catch(()=>{}); await p.waitForTimeout(1200);
   await p.screenshot({path:`${OUT}/161-${tag}-modal-service-2.png`});
  });
  await r.b.close();
 }
 console.log('page errors:',errs.length?errs:'none');
})();
