/* Video templates: Arabic slide, a video clip with its start time, phone width. Shots 319-3xx. Uses c47.cjs sample data. */
const {snap,base,open,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
const U='_vtsample/';
const cats=[{id:'agency',label:{en:'Agency',ar:'الوكالة'}},{id:'brand',label:{en:'Brand & Identity',ar:'الهوية والعلامة'},parent:'agency'},{id:'events',label:{en:'Events & Activations',ar:'الفعاليات'},parent:'agency'},
 {id:'print',label:{en:'Print & Packaging',ar:'الطباعة والتغليف'}}];
const media=[]; const put=(id,cat,file,kind='image')=>media.push({id,kind,category:cat,path:U+file,label:id,added:'2026-12-0'+(media.length%9+1)});
['brand','brand','events','print','print'].forEach((c,i)=>put('m'+i,c,'s'+(i+1)+'.jpg')); put('clip1','events','clip.mp4','video');
DB.site_config=[{id:'draft',config:{site:{languages:'both'},categories:cats,media}},{id:'live',config:{site:{languages:'both'},categories:cats,media}}];
const at=async(p,s)=>{ await p.evaluate(s=>{ const i=document.querySelector('.mk-transport input[type=range]'); i.value=String(s); i.dispatchEvent(new Event('input')); },s); await p.waitForTimeout(700); };
(async()=>{
 const r=await base({dsf:1}); const p=r.p; p.setDefaultTimeout(8000);
 await T('open',async()=>{ await open(p,'social','Video templates'); await p.waitForTimeout(3000); await snap(p,'310b-vt-templates',{el:'section.card-a:has(.vt-tpls)',pad:6}); });
 await T('arabic',async()=>{ await p.locator('.chip',{hasText:'العربية'}).first().click(); await p.waitForTimeout(2500); await at(p,4); await snap(p,'319-vt-ar-portrait',{el:'.mk-canvas',pad:0});
   await p.locator('.mk-right .chip',{hasText:'Wide 16:9'}).click(); await p.waitForTimeout(2500); await at(p,7.5); await snap(p,'319b-vt-ar-wide',{el:'.mk-canvas',pad:0}); });
 await T('clip',async()=>{ await p.selectOption('select:near(:text("Use from the Library"))','video').catch(async()=>{ const s=p.locator('select').filter({has:p.locator('option[value="video"]')}).first(); await s.selectOption('video'); });
   await p.waitForTimeout(2500); console.log('status',await p.locator('.mk-status').innerText()); const n=await p.locator('.mk-clipstart').count(); console.log('clip fields',n);
   if(n){ await p.locator('.mk-clipstart input[type=range]').first().evaluate(e=>{ e.value='5'; e.dispatchEvent(new Event('input')); }); await p.waitForTimeout(1500); await p.locator('.mk-clipstart').first().scrollIntoViewIfNeeded();
     await snap(p,'315-vt-clip',{el:'.vt-slide:has(.mk-clipstart)',pad:6}); await at(p,3.5); await snap(p,'315b-vt-clip-frame',{el:'.mk-canvas',pad:0}); } });
 await T('phone',async()=>{ await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(1500); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(400); await snap(p,'317-vt-phone',{clip:{x:0,y:0,width:390,height:844}});
   await p.locator('section.card-a:has(.vt-tpls)').scrollIntoViewIfNeeded(); await snap(p,'317b-vt-phone-tpls',{clip:{x:0,y:0,width:390,height:844}}); });
 await r.b.close();
})();
