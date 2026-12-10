/* Video looks, Surprise me, new scene changes and text effects, aimed zoom, split screen and picture in picture.
   Run with vite on 5174: node c49.cjs (needs public/library/_vtsample/s1..s11.jpg, not committed). Shots 330-3xx. */
const {snap,base,open,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
const U='_vtsample/';
const cats=[{id:'agency',label:{en:'Agency',ar:'الوكالة'}},{id:'brand',label:{en:'Brand & Identity',ar:'الهوية والعلامة'},parent:'agency'},{id:'events',label:{en:'Events & Activations',ar:'الفعاليات'},parent:'agency'},
 {id:'print-production',label:{en:'Printing & Production',ar:'الطباعة والإنتاج'}},{id:'print',label:{en:'Print & Packaging',ar:'الطباعة والتغليف'},parent:'print-production'},{id:'signage',label:{en:'Signage & Fabrication',ar:'اللافتات والتصنيع'},parent:'print-production'}];
const media=[]; ['brand','brand','brand','events','events','print','print','print','signage','signage'].forEach((c,i)=>media.push({id:'m'+i,kind:'image',category:c,path:U+'s'+(i+1)+'.jpg',label:'m'+i,added:'2026-12-01'}));
DB.site_config=[{id:'draft',config:{site:{languages:'both'},categories:cats,media}},{id:'live',config:{site:{languages:'both'},categories:cats,media}}];
const seek=async(p,t)=>{ await p.evaluate(t=>{ const i=document.querySelector('.mk-transport input[type=range]'); i.value=String(t); i.dispatchEvent(new Event('input')); },t); await p.waitForTimeout(500); };
(async()=>{
 const r=await base({dsf:1}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); }); p.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await T('vt',async()=>{ await open(p,'social','Video templates'); await p.waitForTimeout(3500);
  await p.locator('.mk-looks').first().scrollIntoViewIfNeeded(); await snap(p,'330-vt-looks',{el:'section.card-a:visible:has(.mk-looks)',pad:6});
  await p.locator('.mk-looks:visible .chip',{hasText:'Energetic'}).click(); await p.waitForTimeout(1500);
  console.log('anim after look:',await p.locator('section.card-a:visible:has(.mk-looks) select').evaluateAll(s=>s.map(x=>x.value).join(',')));
  await p.locator('.mk-looks:visible button',{hasText:'Surprise me'}).click(); await p.waitForTimeout(1500);
  const fx=await p.locator('.vt-slide select[aria-label="Scene change into this slide"]').evaluateAll(s=>s.map(x=>x.value)); console.log('slide changes:',fx.join(','));
  await snap(p,'331-vt-surprise',{el:'section.card-a:visible:has(.mk-looks)',pad:6});
  await p.locator('.mk-looks:visible button',{hasText:'Undo'}).click(); await p.waitForTimeout(800);
  console.log('after undo:',(await p.locator('.vt-slide select[aria-label="Scene change into this slide"]').evaluateAll(s=>s.map(x=>x.value))).join(','));
  await p.evaluate(()=>scrollTo(0,0)); await snap(p,'332a-vt-templates',{el:'section.card-a:visible:has(.vt-tpls)',pad:6});
  await p.locator('.vt-tpls .mk-tpl',{hasText:'Logo only'}).click(); await p.waitForTimeout(2500);
  for (const t of [3.4,3.8,4.1]){ await seek(p,t); await snap(p,'332l-logoonly-'+t,{el:'.mk-right:visible',pad:4}); }
  await seek(p,3.2); await snap(p,'332-vt-preview',{el:'.mk-right:visible',pad:4});
  const aim=p.locator('.mk-aim-pic').first(); await aim.scrollIntoViewIfNeeded(); const bb=await aim.boundingBox(); await p.mouse.click(bb.x+bb.width*.2,bb.y+bb.height*.25); await p.waitForTimeout(800);
  await snap(p,'333-vt-aim',{el:'.vt-slide:has(.mk-aim)',pad:6}); });
 await T('maker',async()=>{ await open(p,'social','Video maker'); await p.waitForTimeout(3000);
  const add=p.locator('button',{hasText:'Add services'}); if (await add.count()){ await add.click(); await p.waitForTimeout(500); const boxes=p.locator('.mk-src-row input'); const n=Math.min(3,await boxes.count()); for(let i=0;i<n;i++) await boxes.nth(i).check(); await p.locator('.mk-add-bar button',{hasText:'Done'}).click(); await p.waitForTimeout(1500); }
  console.log('slides:',await p.locator('.mk-slide').count());
  await p.selectOption('select:near(label:text("Slide layout"))',{label:'Split screen: two pictures side by side'}).catch(e=>console.log('layout sel',e.message.split('\n')[0]));
  await p.waitForTimeout(2500); await p.locator('.mk-looks:visible').first().scrollIntoViewIfNeeded(); await snap(p,'334-mk-look',{el:'section.card-a:visible:has(.mk-looks)',pad:6});
  await p.evaluate(()=>scrollTo(0,0)); await seek(p,4); await snap(p,'335-mk-duo',{el:'.mk-right:visible',pad:4});
  const det=p.locator('.mk-fx:visible').first(); await det.scrollIntoViewIfNeeded(); await det.locator('summary').click(); await p.waitForTimeout(400); await det.scrollIntoViewIfNeeded(); await snap(p,'336-mk-slide-fx',{el:'.mk-slide:visible >> nth=0',pad:6}); });
 await T('phone',async()=>{ await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(1200); await p.locator('.mk-looks').first().scrollIntoViewIfNeeded(); await snap(p,'337-phone-looks',{}); });
 await r.b?.close?.(); process.exit(0);
})();
