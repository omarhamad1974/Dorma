/* Picture and text widths, Image sizes, Video (YouTube) and Services sections: site (computer, phone, Arabic) and studio. */
const {start,DB}=require('./mock.cjs');
const fs=require('fs');
const OUT=process.env.OUT||'shots';
const cfgFile=process.env.CFG; // a settings file with a "media-demo" page (made by the feature script)
if (cfgFile){ const c=JSON.parse(fs.readFileSync(cfgFile,'utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at}); }
const T=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
const settle=async(p)=>{ for(let y=0;y<12000;y+=500){ await p.evaluate(y=>scrollTo(0,y),y); await p.waitForTimeout(120);} await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(600); };
const secShot=async(p,sel,name)=>{ const l=p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(900); await l.screenshot({path:`${OUT}/${name}.png`}); console.log('shot',name); };
(async()=>{
 const errs=[];
 for (const [lang,vp,tag] of [['en',{width:1280,height:900},'desk'],['ar',{width:390,height:844},'phone-ar'],['en',{width:390,height:844},'phone']]){
  const r=await start({viewport:vp,dsf:2,hash:'#media-demo'}); const p=r.p; p.on('pageerror',e=>errs.push(e.message));
  await p.evaluate(l=>{localStorage.setItem('dorma.lang',l)},lang); await p.reload(); await p.waitForTimeout(2500); await settle(p);
  await T(tag,async()=>{
   await secShot(p,'.sv-sec >> nth=0',`140-${tag}-services-columns`);
   await secShot(p,'.it-sec >> nth=0',`141-${tag}-image-third`);
   if(tag==='desk') await secShot(p,'.it-sec >> nth=1',`141b-${tag}-image-half`);
   await secShot(p,'.photo-sec',`142-${tag}-image-medium`);
   await secShot(p,'.vid-sec',`143-${tag}-video`);
   await secShot(p,'.sv-sec >> nth=1',`144-${tag}-services-cards`);
   await secShot(p,'.sv-sec >> nth=2',`145-${tag}-services-tiles`);
   await secShot(p,'.division',`146-${tag}-division-third`);
   if(tag==='desk'){ await p.locator('.vid-play').click(); await p.waitForTimeout(800); console.log('iframe src:',await p.locator('.vid-frame iframe').getAttribute('src')); }
  });
  await r.b.close();
 }
 // studio
 const r=await start({viewport:{width:1280,height:900},dsf:2}); const p=r.p; p.on('pageerror',e=>errs.push(e.message));
 await T('studio',async()=>{
  await p.click('.adm-side button[data-g="pages"]').catch(()=>{}); await p.waitForTimeout(900);
  console.log('side groups:',(await p.locator('.adm-side button').allInnerTexts()).join(' | ').slice(0,300));
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
