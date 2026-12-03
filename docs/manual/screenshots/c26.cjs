/* News slider (Home), News page layout and an article page with related posts: computer, phone, Arabic. */
const {start,DB}=require('./mock.cjs');
const fs=require('fs');
const OUT=process.env.OUT||'shots';
const c=JSON.parse(fs.readFileSync(process.env.CFG||'news-demo.json','utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at});
const T=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
const settle=async(p)=>{ for(let y=0;y<9000;y+=500){ await p.evaluate(y=>scrollTo(0,y),y); await p.waitForTimeout(120);} await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(600); };
const shot=async(p,sel,name,wait=1800)=>{ const l=p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(wait); await l.screenshot({path:`${OUT}/${name}.png`}); console.log('shot',name); };
(async()=>{
 const errs=[];
 const only=process.env.ONLY||'';
 for (const [lang,vp,tag] of [['en',{width:1280,height:900},'desk'],['ar',{width:390,height:844},'phone-ar'],['en',{width:390,height:844},'phone'],['ar',{width:1280,height:900},'desk-ar']]){
  if (only && !only.split(',').includes(tag)) continue;
  const r=await start({viewport:vp,dsf:2,hash:'#home',noAuth:false}); const p=r.p; p.on('pageerror',e=>errs.push(e.message));
  await p.evaluate(l=>{localStorage.setItem('dorma.lang',l)},lang); await p.reload(); await p.waitForTimeout(2500);
  await T(tag+' slider',async()=>{ await shot(p,'.nw-slider',`160-${tag}-slider`,2600);
    if(tag==='desk'){ await p.locator('.nw-arrow.next').click(); await p.waitForTimeout(500); await p.locator('.nw-slider').screenshot({path:`${OUT}/160-${tag}-slider-mid.png`}); await p.waitForTimeout(2200); await p.locator('.nw-slider').screenshot({path:`${OUT}/160-${tag}-slider-2.png`}); console.log('shot slider 2'); } });
  await T(tag+' news',async()=>{ await p.evaluate(()=>{location.hash='news'}); await p.waitForTimeout(2200); await settle(p);
    await shot(p,'.nw-mag',`161-${tag}-newspage`,1200);
    if(tag==='desk'){ await shot(p,'.nw-top',`161-${tag}-newspage-top`,600); await shot(p,'.nw-groups',`161-${tag}-newspage-rows`,600); } });
  await T(tag+' article',async()=>{ await p.evaluate(()=>{location.hash='post/print-finishing'}); await p.waitForTimeout(2200); await settle(p);
    const l=p.locator('.article'); await l.scrollIntoViewIfNeeded(); const box=await l.boundingBox();
    await p.locator('.more-posts').scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
    const sec=p.locator('section:has(.article)'); await sec.screenshot({path:`${OUT}/162-${tag}-article-end.png`,clip:undefined}).catch(()=>{});
    await shot(p,'.nw-pn',`162-${tag}-article-pn`,600);
    const g=await p.locator('.more-posts').boundingBox(); const pn=await p.locator('.nw-pn').boundingBox(); const sy=await p.evaluate(()=>scrollY);
    await p.evaluate(y=>scrollTo(0,y),g.y+sy-40); await p.waitForTimeout(900); await p.screenshot({path:`${OUT}/162-${tag}-article-related.png`}); console.log('shot related'); });
  await r.b.close();
 }
 console.log('page errors:',errs.length?errs:'none');
})();
