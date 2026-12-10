/* Library: type chips (Images, Videos, Music, Documents) and type badges on thumbnails; the picker's type chips; phone.
   Needs public/library/_ltsample (not committed). Run with vite on 5174: node c49.cjs. */
const {snap,base,open,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
const U='_ltsample/';
const cats=[{id:'brand',label:'Brand & Identity'},{id:'events',label:'Events'},{id:'social-media',label:'Social media'}];
const media=[]; const put=(id,label,cat,file,kind='image',x={})=>media.push({id,kind,category:cat,path:file?U+file:undefined,label,added:'2026-12-'+String(10-media.length%9).padStart(2,'0'),...x});
put('p1','Shop front sign','brand','p1.jpg'); put('v1','Event opening film','events','clip.webm','video');
put('p2','Logo on van','brand','p2.jpg'); put('a1','Upbeat background music','social-media','song.mp3','audio');
put('p3','Stand at the expo','events','p3.jpg'); put('y1','Showreel on YouTube','events',null,'video',{embed:{provider:'youtube',id:'aqz-KE-bpKQ'}});
put('p4','Packaging set','brand','p4.jpg'); put('a2','Short jingle','social-media','jingle.mp3','audio');
put('d1','Company profile','brand',null,'pdf',{url:'https://example.com/profile.pdf',pages:14}); put('p5','Roll-up banner','events','p5.jpg'); put('p6','Window graphics','brand','p6.jpg');
DB.site_config=[{id:'draft',config:{site:{languages:'both'},categories:cats,media}},{id:'live',config:{site:{languages:'both'},categories:cats,media}}];
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); });
 await T('all',async()=>{ await p.evaluate(async()=>{ const A=await import('/src/studio/admin.js'); A.openPanel('media'); }); await p.waitForTimeout(4000); await p.addStyleTag({content:'.vc-fab,.lp-fab,[class*=voice-btn]{display:none!important}'}); await p.evaluate(()=>document.querySelectorAll('button').forEach(b=>{ if(['Voice','Preview'].includes(b.innerText.trim())) b.style.visibility='hidden'; }));
  console.log('chips:',(await p.locator('.lib-kinds .type-chip').allInnerTexts()).join(' | '));
  console.log('badges:',(await p.locator('.lib-card .kind-badge').allInnerTexts()).map(s=>s||'·').join(' | '));
  await p.locator('.lib-kinds').scrollIntoViewIfNeeded(); await p.locator('.lib-grid').evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-200)); await p.waitForTimeout(400); await p.screenshot({path:'shots/320-lib-types.png',clip:{x:233,y:150,width:1047,height:740}}); await snap(p,'320a-lib-chips',{el:'.lib-filters',pad:6}); });
 await T('videos',async()=>{ await p.locator('.lib-kinds .type-chip',{hasText:'Videos'}).click(); await p.waitForTimeout(800); console.log('videos shown:',await p.locator('.lib-card').count());
  await snap(p,'321-lib-videos',{el:'#admBody',pad:0,maxH:900}); });
 await T('music',async()=>{ await p.locator('.lib-kinds .type-chip',{hasText:'Music'}).click(); await p.waitForTimeout(800); console.log('music shown:',await p.locator('.lib-card').count());
  await snap(p,'322-lib-music',{el:'.lib-grid',pad:6}); await p.locator('.lib-kinds .type-chip',{hasText:'All'}).click(); });
 await T('picker',async()=>{ let found='';
  for (const k of ['pictures','site','pages','carousels','logo']){ await p.evaluate(async(k)=>{ const A=await import('/src/studio/admin.js'); A.openPanel(k); },k); await p.waitForTimeout(1000); if (await p.locator('#admBody button.mp-pv').count()){ found=k; break; } }
  console.log('picker found in',found); const plus=p.locator('#admBody button.mp-pv').first(); await plus.scrollIntoViewIfNeeded(); await plus.click(); await p.waitForTimeout(1000);
  await p.locator('.media-pick-use button',{hasText:'All images'}).first().click(); await p.waitForTimeout(600);
  console.log('picker chips:',(await p.locator('.media-pick-types .type-chip').allInnerTexts()).join(' | '));
  await snap(p,'323-picker-types',{el:'.media-pick-wrap',pad:6,maxH:700});
  await p.locator('.media-pick-types .type-chip',{hasText:'Videos'}).click(); await p.waitForTimeout(500); console.log('picker videos:',await p.locator('.media-pick button[aria-pressed]').count()); });
 await T('phone',async()=>{ await p.setViewportSize({width:390,height:844}); await p.evaluate(async()=>{ const A=await import('/src/studio/admin.js'); A.openPanel('media'); }); await p.waitForTimeout(2000);
  await p.locator('.lib-kinds').first().evaluate(e=>scrollTo(0,e.getBoundingClientRect().top+scrollY-330)); await p.waitForTimeout(500); await p.evaluate(()=>document.querySelectorAll('button').forEach(b=>{ if(['Voice','Preview'].includes(b.innerText.trim())) b.style.visibility='hidden'; }));
  await p.screenshot({path:'shots/324-lib-phone.png'}); console.log('shot 324-lib-phone'); });
 await r.b.close();
})();
