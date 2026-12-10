/* Social › Video templates: the four steps, a template thumbnail, the preview wide and portrait, Arabic, phone.
   Run with vite on 5174: node c47.cjs. Shots 310-3xx. */
const {snap,base,open,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
/* sample pictures and one clip (public/library/_vtsample, not committed) in the starter's service categories */
const U='_vtsample/';
const cats=[{id:'agency',label:{en:'Agency',ar:'الوكالة'}},{id:'brand',label:{en:'Brand & Identity',ar:'الهوية والعلامة'},parent:'agency'},{id:'events',label:{en:'Events & Activations',ar:'الفعاليات'},parent:'agency'},
 {id:'print-production',label:{en:'Printing & Production',ar:'الطباعة والإنتاج'}},{id:'print',label:{en:'Print & Packaging',ar:'الطباعة والتغليف'},parent:'print-production'},{id:'signage',label:{en:'Signage & Fabrication',ar:'اللافتات والتصنيع'},parent:'print-production'},
 {id:'backgrounds',label:'Backgrounds & Textures'},{id:'news',label:{en:'Projects & News',ar:'المشاريع والأخبار'}}];
const media=[]; const put=(id,cat,file,kind='image')=>media.push({id,kind,category:cat,path:U+file,label:id,added:'2026-12-0'+(media.length%9+1)});
['brand','brand','brand','events','events','print','print','print','signage','signage','backgrounds'].forEach((c,i)=>put('m'+i,c,'s'+(i+1)+'.jpg'));
put('clip1','events','clip.mp4','video');
DB.site_config=[{id:'draft',config:{site:{languages:'both'},categories:cats,media}},{id:'live',config:{site:{languages:'both'},categories:cats,media}}];
(async()=>{
 const r=await base({dsf:1}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); });
 await T('open',async()=>{ await open(p,'social','Video templates'); await p.waitForTimeout(3500);
  console.log('status:',await p.locator('.mk-status').innerText());
  console.log('names:',await p.locator('.vt-names').innerText().catch(()=>'-'));
  await snap(p,'310-vt-page',{full:true}); await p.locator('.vt-tpls .mk-tpl',{hasText:'Quick tour'}).hover(); await p.waitForTimeout(900); await snap(p,'310b-vt-templates',{el:'section.card-a:has(.vt-tpls)',pad:6}); await p.mouse.move(5,5); });
 await T('wide',async()=>{ await p.locator('.mk-right .chip',{hasText:'Wide 16:9'}).click(); await p.waitForTimeout(2500); await p.evaluate(()=>{ const i=document.querySelector('.mk-transport input[type=range]'); i.value='4'; i.dispatchEvent(new Event('input')); }); await p.waitForTimeout(500);
  await snap(p,'311-vt-wide',{el:'.mk-right',pad:4}); console.log('status:',await p.locator('.mk-status').innerText()); });
 await T('offer',async()=>{ await p.locator('.vt-tpls .mk-tpl',{hasText:'Offer'}).click(); await p.waitForTimeout(2500); await p.evaluate(()=>{ const i=document.querySelector('.mk-transport input[type=range]'); i.value='6'; i.dispatchEvent(new Event('input')); }); await p.waitForTimeout(500);
  await snap(p,'312-vt-offer',{el:'.mk-right',pad:4}); });
 await T('one',async()=>{ await p.locator('.chip',{hasText:'One service'}).click(); await p.waitForTimeout(600);
  const opts=await p.locator('select[aria-label="Which service"] option').allInnerTexts(); console.log('services:',opts.join(' | '));
  await p.selectOption('select[aria-label="Which service"]',{index:1}); await p.waitForTimeout(2500);
  console.log('status:',await p.locator('.mk-status').innerText());
  await snap(p,'313-vt-one',{el:'section.card-a:has(select[aria-label="Which service"])',pad:6}); });
 await T('timing',async()=>{ await snap(p,'314-vt-timing',{el:'section.card-a:has(.mk-sum)',pad:6}); });
 await T('clip',async()=>{ const n=await p.locator('.mk-clipstart').count(); console.log('clip fields',n); if(n){ await p.locator('.mk-clipstart').first().scrollIntoViewIfNeeded(); await p.locator('.mk-clipstart input[type=range]').first().evaluate(e=>{ e.value='3'; e.dispatchEvent(new Event('input')); }); await p.waitForTimeout(800); await snap(p,'315-vt-clip',{el:'.vt-slide:has(.mk-clipstart)',pad:6}); } });
 await T('make',async()=>{ await snap(p,'315b-vt-make',{el:'section.card-a:has(.vt-out)',pad:6}); });
 await T('record',async()=>{ await p.locator('.chip',{hasText:'General: all services'}).click(); await p.waitForTimeout(800);
   await p.locator('input[type=range]').filter({has:p.locator('xpath=.')}).first(); 
   await p.locator('section.card-a:has(.vt-out) label.toggle input').uncheck();
   const go=p.locator('section.card-a:has(.vt-out) button.btn.primary'); console.log('button:',await go.innerText()); await go.click();
   await p.waitForSelector('.vt-res >> nth=1',{timeout:120000}); await p.waitForTimeout(500);
   console.log('results:',await p.locator('.vt-res').allInnerTexts()); await snap(p,'318-vt-results',{el:'section.card-a:has(.vt-out)',pad:6}); });
 await T('arabic',async()=>{ const ar=p.locator('.chip',{hasText:'العربية'}); if(await ar.count()){ await ar.first().click(); await p.waitForTimeout(2500); await p.evaluate(()=>{ const i=document.querySelector('.mk-transport input[type=range]'); i.value='4'; i.dispatchEvent(new Event('input')); }); await p.waitForTimeout(500); await snap(p,'316-vt-ar',{el:'.mk-right',pad:4}); } else console.log('no arabic chip'); });
 await T('phone',async()=>{ await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(1500); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(400); await snap(p,'317-vt-phone',{full:true}); });
 await r.b.close();
})();
