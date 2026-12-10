/* Smooth (frame by frame) videos: the choice in Video templates, a smooth video with a clip, and music joined in. Run with vite on 5174. */
const {snap,base,open,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
/* sample pictures and one clip (public/library/_vtsample, not committed) in the starter's service categories */
const U='_vtsample/';
const cats=[{id:'agency',label:{en:'Agency',ar:'الوكالة'}},{id:'brand',label:{en:'Brand & Identity',ar:'الهوية والعلامة'},parent:'agency'},{id:'events',label:{en:'Events & Activations',ar:'الفعاليات'},parent:'agency'},
 {id:'print-production',label:{en:'Printing & Production',ar:'الطباعة والإنتاج'}},{id:'print',label:{en:'Print & Packaging',ar:'الطباعة والتغليف'},parent:'print-production'},{id:'signage',label:{en:'Signage & Fabrication',ar:'اللافتات والتصنيع'},parent:'print-production'},
 {id:'backgrounds',label:'Backgrounds & Textures'},{id:'news',label:{en:'Projects & News',ar:'المشاريع والأخبار'}}];
const media=[]; const put=(id,cat,file,kind='image')=>media.push({id,kind,category:cat,path:U+file,label:id,added:'2026-12-0'+(media.length%9+1)});
['brand','brand','brand','events','events','print','print','print','signage','signage','backgrounds'].forEach((c,i)=>put('m'+i,c,'s'+(i+1)+'.jpg'));
put('clip1','events','clip.webm','video');
DB.site_config=[{id:'draft',config:{site:{languages:'both'},categories:cats,media}},{id:'live',config:{site:{languages:'both'},categories:cats,media}}];
const fs=require('fs');
const save=async(p,url,file)=>{ const b64=await p.evaluate(async u=>{ const b=await (await fetch(u)).blob(); return await new Promise(r=>{ const f=new FileReader(); f.onload=()=>r(f.result.split(',')[1]); f.readAsDataURL(b); }); },url); fs.writeFileSync(file,Buffer.from(b64,'base64')); console.log('saved',file,fs.statSync(file).size); };
(async()=>{
 const r=await base({dsf:1}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); });
 await T('open',async()=>{ await open(p,'social','Video templates'); await p.waitForTimeout(3500); });
 await T('choice',async()=>{ const box=p.locator('section.card-a:has(.vt-out)');
   const sel=box.locator('.mk-mode select').first(); console.log('options:',(await sel.locator('option').allInnerTexts()).join(' | '));
   console.log('hint live:',await box.locator('p.hint[role=status]').innerText());
   await sel.selectOption('smooth'); await p.waitForTimeout(300);
   console.log('hint smooth:',await box.locator('p.hint[role=status]').innerText());
   await box.locator('.mk-mode details.adv summary').click(); await p.waitForTimeout(200);
   await snap(p,'320-smooth-choice',{el:'section.card-a:has(.vt-out)',pad:6}); });
 await T('record',async()=>{ const box=p.locator('section.card-a:has(.vt-out)');
   await box.locator('label.toggle input').uncheck();
   const t0=Date.now(); await box.locator('button.btn.primary').first().click();
   await p.waitForSelector('.vt-res >> nth=1',{timeout:300000}); console.log('took s',(Date.now()-t0)/1000);
   console.log('results:',(await p.locator('.vt-res').allInnerTexts()).join(' || '));
   const urls=await p.locator('.vt-res video').evaluateAll(v=>v.map(x=>x.src)); for (let i=0;i<urls.length;i++) await save(p,urls[i],'/tmp/smooth-vt-'+i+'.'+(await p.evaluate(u=>fetch(u).then(r=>r.blob()).then(b=>b.type.includes('mp4')?'mp4':'webm'),urls[i]))); });
 await T('clip',async()=>{ await p.locator('.chip',{hasText:'One service'}).click(); await p.waitForTimeout(600);
   const opts=await p.locator('select[aria-label="Which service"] option').allInnerTexts(); const i=opts.findIndex(o=>/Events/.test(o)); console.log('pick',opts[i]);
   await p.selectOption('select[aria-label="Which service"]',{index:i}); await p.waitForTimeout(2500);
   const box=p.locator('section.card-a:has(.vt-out)'); const wide=box.locator('.chip',{hasText:'Wide'}); if ((await wide.getAttribute('aria-pressed'))==='true') await wide.click();
   console.log('clip fields',await p.locator('.mk-clipstart').count());
   const t0=Date.now(); await box.locator('button.btn.primary').first().click(); await p.waitForTimeout(1500);
   await p.waitForFunction(()=>!document.querySelector('section.card-a:has(.vt-out) button.btn.primary').disabled,null,{timeout:300000}); console.log('clip took s',(Date.now()-t0)/1000, await box.locator('p.hint[role=status]').innerText());
   const u=await p.locator('.vt-res video').first().evaluate(v=>v.src); await save(p,u,'/tmp/smooth-clip.mp4'); });
 await T('music',async()=>{
   const res=await p.evaluate(async()=>{
     const { renderSmooth }=await import('/src/studio/smoothvideo.js');
     const buf=await (await fetch('/library/_vtsample/tone.mp3')).arrayBuffer(); const audio=await new OfflineAudioContext(2,44100,44100).decodeAudioData(buf);
     const R={ w:640, h:360, tl:{ total:3 } };
     const r=await renderSmooth(R,{ audio, volume:.8, musicStart:1, fadeOut:true, bitrate:2e6, drawAt:async(g,t)=>{ g.fillStyle='hsl('+(t*120)+',80%,50%)'; g.fillRect(0,0,640,360); g.fillStyle='#fff'; g.font='60px sans-serif'; g.fillText(t.toFixed(2),40,200); } });
     const b64=await new Promise(ok=>{ const f=new FileReader(); f.onload=()=>ok(f.result.split(',')[1]); f.readAsDataURL(r.blob); });
     return { ext:r.ext, type:r.type, b64 }; });
   fs.writeFileSync('/tmp/smooth-music.'+res.ext,Buffer.from(res.b64,'base64')); console.log('music file',res.type); });
 await r.b.close();
})();
