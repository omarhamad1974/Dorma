/* Tabs, Before and after, Moving strip, Tile grid sections and the Circle / Vertical timeline / Step path flow designs:
   site on a computer, a phone and in Arabic. Run: npx vite-node c42cfg.mjs, then CFG=new-sections.json node c42.cjs */
const {start,DB}=require('./mock.cjs');
const fs=require('fs');
const OUT=process.env.OUT||'shots';
const c=JSON.parse(fs.readFileSync(process.env.CFG||'new-sections.json','utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at});
const T=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
const settle=async(p)=>{ for(let y=0;y<16000;y+=500){ await p.evaluate(y=>scrollTo(0,y),y); await p.waitForTimeout(150);} await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(600); };
const shot=async(p,sel,name)=>{ const l=p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(1600); await l.screenshot({path:`${OUT}/${name}.png`}); console.log('shot',name); };
(async()=>{
 const errs=[];
 for (const [lang,vp,tag] of [['en',{width:1280,height:900},'desk'],['ar',{width:390,height:844},'phone-ar'],['en',{width:390,height:844},'phone']]){
  const r=await start({viewport:vp,dsf:tag==='desk'?1.5:2,hash:'#new-sections'}); const p=r.p; p.on('pageerror',e=>errs.push(e.message));
  await p.evaluate(l=>{localStorage.setItem('dorma.lang',l)},lang); await p.reload(); await p.waitForTimeout(2500); await settle(p);
  await T(tag,async()=>{
   await shot(p,'.tb-sec >> nth=0',`250-${tag}-tabs`);
   if(tag!=='phone'){ await p.locator('.tb-sec >> nth=0').locator('.tb-tab').nth(1).click(); await p.waitForTimeout(1200); await shot(p,'.tb-sec >> nth=0',`250b-${tag}-tabs-2`); }
   await shot(p,'.tb-sec >> nth=1',`251-${tag}-tabs-cards`);
   const f=p.locator('.ba-frame').first(); await f.scrollIntoViewIfNeeded(); await p.waitForTimeout(2600);
   const bb=await f.boundingBox(); await p.mouse.move(bb.x+bb.width*.5,bb.y+bb.height/2); await p.mouse.down(); await p.mouse.move(bb.x+bb.width*.3,bb.y+bb.height/2,{steps:6}); await p.mouse.up(); await p.waitForTimeout(300);
   await shot(p,'.ba-sec',`252-${tag}-before-after`);
   await shot(p,'.mq-sec >> nth=0',`253-${tag}-strip-words`);
   await shot(p,'.mq-sec >> nth=1',`254-${tag}-strip-logos`);
   await shot(p,'.bt-sec >> nth=0',`255-${tag}-bento-services`);
   await shot(p,'.bt-sec >> nth=1',`256-${tag}-bento-work`);
   await shot(p,'#sec-s-orbit, section:has(.fd-orbit)',`257-${tag}-flow-circle`);
   await p.locator('.fd-orbit .fi').nth(2).hover().catch(()=>{}); await p.waitForTimeout(400); await shot(p,'section:has(.fd-orbit)',`257b-${tag}-flow-circle-hover`);
   await shot(p,'section:has(.fd-timeline)',`258-${tag}-flow-timeline`);
   await shot(p,'section:has(.fd-path)',`259-${tag}-flow-path`);
   await shot(p,'.mq-sec >> nth=2',`260-${tag}-strip-band`);
   const x1=await p.locator('.mq-track').first().evaluate(e=>getComputedStyle(e).transform); await p.waitForTimeout(700); const x2=await p.locator('.mq-track').first().evaluate(e=>getComputedStyle(e).transform);
   console.log(tag,'strip moves:',x1!==x2, 'copies:',await p.locator('.mq-track').first().locator('.mq-set').count());
   console.log(tag,'horizontal overflow:',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
  });
  await r.b.close();
 }
 console.log('page errors:',errs.length?errs:'none');
})();
