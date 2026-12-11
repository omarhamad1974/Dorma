/* Social › Video templates: total length, subtitle on every slide, "Another one" swap, picker on the slide's category.
   Run with vite on 5174: node c51.cjs (needs public/library/_vtsample/s1..s11.jpg, not committed). Shots 330-33x. */
const {snap,base,open}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
const U='_vtsample/';
const cats=[{id:'agency',label:{en:'Agency',ar:'الوكالة'}},{id:'brand',label:{en:'Brand & Identity',ar:'الهوية والعلامة'},parent:'agency'},{id:'events',label:{en:'Events & Activations',ar:'الفعاليات'},parent:'agency'},
 {id:'print',label:{en:'Print & Packaging',ar:'الطباعة والتغليف'}},{id:'backgrounds',label:'Backgrounds & Textures'}];
const media=[]; const put=(id,cat,file)=>media.push({id,kind:'image',category:cat,path:U+file,label:id,added:'2026-12-0'+(media.length%9+1)});
['brand','brand','brand','brand','events','events','events','print','print','print','backgrounds'].forEach((c,i)=>put('m'+i,c,'s'+(i+1)+'.jpg'));
DB.site_config=[{id:'draft',config:{site:{languages:'both'},categories:cats,media}},{id:'live',config:{site:{languages:'both'},categories:cats,media}}];
const T=async(n,f)=>{ try{ await f(); }catch(e){ console.log('FAIL',n,e.message.split('\n')[0]); } };
(async()=>{
 const r=await base({dsf:1}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); });
 await T('open',async()=>{ await open(p,'social','Video templates'); await p.waitForTimeout(3000);
  await p.locator('.chip',{hasText:'One service'}).click(); await p.waitForTimeout(500);
  await p.selectOption('select[aria-label="Which service"]','brand'); await p.waitForTimeout(1500);
  console.log('status:',await p.locator('.mk-status').innerText()); });
 await T('subtitle',async()=>{ console.log('subtitles:',await p.locator('.vt-slide textarea').count(),'sample hints:',await p.locator('.vt-sample').count());
  await p.locator('.vt-slide').first().scrollIntoViewIfNeeded(); await snap(p,'330-vt-subtitle',{el:'.vt-slide >> nth=0',pad:6}); });
 await T('total',async()=>{ await p.selectOption('section.card-a:has(.mk-sum) select >> nth=0','total'); await p.waitForTimeout(800);
  const sl=p.locator('section.card-a:has(.mk-sum) input[type=range]').first(); await sl.evaluate(e=>{ e.value='30'; e.dispatchEvent(new Event('input')); }); await p.waitForTimeout(800);
  console.log('length:',await p.locator('.mk-sum').innerText(),'| hint:',await sl.locator('xpath=..').locator('.hint').innerText());
  await snap(p,'331-vt-total',{el:'section.card-a:has(.mk-sum)',pad:6,maxH:420}); });
 await T('swap',async()=>{ const before=await p.locator('.vt-slide >> nth=0').locator('.mp-info b').innerText();
  await p.locator('.vt-slide >> nth=0').locator('button',{hasText:'Another one'}).click(); await p.waitForTimeout(800);
  const after=await p.locator('.vt-slide >> nth=0').locator('.mp-info b').innerText(); console.log('swap',before,'->',after);
  console.log('pick box:',await p.locator('.vt-pick').innerText());
  await p.locator('.vt-pick button',{hasText:'Pick other pictures'}).click(); await p.waitForTimeout(800);
  console.log('after refill slide1:',await p.locator('.vt-slide >> nth=0').locator('.mp-info b').innerText());
  await p.locator('.vt-slide').first().scrollIntoViewIfNeeded(); await snap(p,'332-vt-swap',{el:'.vt-slide >> nth=0',pad:6}); });
 await T('picker',async()=>{ await p.locator('.vt-slide >> nth=1').locator('button',{hasText:'Change from library'}).click(); await p.waitForTimeout(800);
  console.log('picker cat:',await p.locator('.vt-slide >> nth=1').locator('.mp-drawer select').first().evaluate(s=>s.options[s.selectedIndex]&&s.options[s.selectedIndex].text).catch(()=>'?'));
  await snap(p,'333-vt-picker',{el:'.vt-slide >> nth=1',pad:6,maxH:700}); });
 await T('arabic',async()=>{ await p.locator('.chip',{hasText:'العربية'}).first().click(); await p.waitForTimeout(1500); await p.locator('.vt-slide').first().scrollIntoViewIfNeeded(); await snap(p,'334-vt-ar',{el:'.vt-slide >> nth=0',pad:6}); });
 await T('phone',async()=>{ await p.setViewportSize({width:390,height:844}); await p.waitForTimeout(1200); await p.locator('.vt-slide').first().scrollIntoViewIfNeeded(); await snap(p,'335-vt-phone'); });
 await r.b.close();
})();
