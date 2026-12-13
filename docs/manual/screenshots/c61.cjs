/* Library › a video › Subtitles from speech (free, in the browser), the subtitles on the site, and in a Social video.
   Run with vite on 5174: node c61.cjs (needs public/library/_subsample/talk.webm with a sound track, not committed).
   The speech model is replaced by a small fake at the CDN address, so this checks the studio flow, not Whisper itself. */
const {snap,base,open}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
const FAKE=`export const env={};
export async function pipeline(task,model,o){ const cb=o&&o.progress_callback; if(cb){ cb({status:'progress',file:'m',loaded:40,total:100}); cb({status:'done',file:'m'}); }
 window.__subsCalls=(window.__subsCalls||[]).concat([task+' '+model+' '+o.dtype]);
 if(task==='automatic-speech-recognition') return async (audio,opts)=>{ window.__subsAudio=audio.length; window.__subsOpts=opts; return {text:'Hello',chunks:[{timestamp:[0.4,2.6],text:' Hello and welcome to Dorma.'},{timestamp:[3,5.8],text:' We print, we design and we build your stand.'}]}; };
 return async (t)=>[{translation_text:t.startsWith('>>ara<< ')?'ترجمة تجريبية '+t.length:'sample'}]; }`;
const cats=[{id:'videos',label:{en:'Videos',ar:'فيديو'}}];
const media=[{id:'vid',kind:'video',category:'videos',path:'_subsample/talk.webm',label:'Interview'}];
const page={id:'home',title:{en:'Home',ar:'الرئيسية'},sections:[{id:'s1',type:'imageText',title:{en:'In their words',ar:'بكلماتهم'},text:'',media:'vid'}]};
DB.site_config=[{id:'draft',config:{site:{languages:'both'},categories:cats,media,pages:[page]}},{id:'live',config:{site:{languages:'both'},categories:cats,media,pages:[page]}}];
const T=async(n,f)=>{ try{ await f(); }catch(e){ console.log('FAIL',n,e.message.split('\n')[0]); } };
(async()=>{
 const r=await base({dsf:1}); const p=r.p; p.setDefaultTimeout(8000);
 await r.ctx.route('https://cdn.jsdelivr.net/**',rt=>rt.fulfill({status:200,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:FAKE}));
 p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); });
 await T('open',async()=>{ await open(p,'media','All files'); await p.waitForTimeout(1500);
  await p.locator('#admBody .lib-grid > *').first().click(); await p.waitForTimeout(1200);
  const c=p.locator('section.card-a',{hasText:'Subtitles from speech'}); console.log('card:',await c.count());
  await c.scrollIntoViewIfNeeded(); await snap(p,'360-subs-empty',{el:'section.card-a:has-text("Subtitles from speech")',pad:6,maxH:900}); });
 await T('make',async()=>{ const c=p.locator('section.card-a',{hasText:'Subtitles from speech'});
  await c.locator('select[aria-label="Spoken language"]').selectOption('en');
  await c.locator('button',{hasText:'Make subtitles'}).click();
  await p.waitForFunction(()=>document.querySelectorAll('.subs-line').length>0,null,{timeout:20000});
  console.log('calls:',JSON.stringify(await p.evaluate(()=>window.__subsCalls)),'samples:',await p.evaluate(()=>window.__subsAudio),'opts:',JSON.stringify(await p.evaluate(()=>window.__subsOpts)));
  console.log('lines:',await p.locator('.subs-line').count(),'| ar1:',await p.locator('.subs-line textarea[lang=ar]').first().inputValue());
  const saved=await p.evaluate(async()=>{ const S=await import('/src/studio/store.ts'); const m=S.Store.draft.media.find(x=>x.id==='vid'); return m.subs; });
  console.log('saved:',JSON.stringify(saved).slice(0,300));
  await p.locator('.subs-prev video').evaluate(v=>{ v.currentTime=1.2; }); await p.waitForTimeout(600);
  console.log('overlay:',await p.locator('.subs-prev .vsubs.on').innerText().catch(()=>'(none)'));
  await p.locator('section.card-a:has-text("Subtitles from speech")').screenshot({path:'shots/361-subs-made.png'}); console.log('shot 361-subs-made'); });
 await T('edit',async()=>{ const ta=p.locator('.subs-line textarea[lang=en]').first(); await ta.fill('Hello, and welcome to Dorma.'); await ta.dispatchEvent('change');
  await p.locator('.subs-prev video').evaluate(v=>{ v.currentTime=1.3; }); await p.waitForTimeout(500);
  console.log('edited overlay:',await p.locator('.subs-prev .vsubs').innerText());
  await p.locator('.chip',{hasText:'Preview in العربية'}).click(); await p.waitForTimeout(300);
  await p.locator('.subs-prev video').evaluate(v=>{ v.currentTime=4; }); await p.waitForTimeout(500);
  console.log('ar overlay:',await p.locator('.subs-prev .vsubs').innerText());
  await snap(p,'362-subs-arabic',{el:'.subs-prev',pad:4}); });
 await T('srt',async()=>{ const [d]=await Promise.all([p.waitForEvent('download'),p.locator('button',{hasText:'Download Arabic .srt'}).click()]); const fs=require('fs'); const f=await d.path(); console.log('srt:',JSON.stringify(fs.readFileSync(f,'utf8').slice(0,120))); });
 await T('maker',async()=>{ const out=await p.evaluate(async()=>{ const S=await import('/src/studio/store.ts'), MP=await import('/src/studio/makerpanel.js'), M=await import('/src/studio/maker.js'), A=await import('/src/studio/makerart.js');
   const v=M.normalizeVideo({size:'vertical',intro:{on:false},outro:{on:false},slides:[{key:'k',image:'vid',title:{en:'Our client',ar:'عميلنا'},text:{en:'',ar:''},showText:false,seconds:6}],auto:false,subsAt:'middle'});
   const R=await MP.buildVideo(S.Store.draft,v,[]); const cv=document.createElement('canvas'); cv.width=R.w; cv.height=R.h; cv.id='mkt'; cv.style.cssText='position:fixed;left:0;top:0;z-index:99999;width:360px'; document.body.append(cv);
   const g=cv.getContext('2d'); const el=R.cards[0].img; el.currentTime=1.2; await new Promise(r=>el.addEventListener('seeked',r,{once:true}));
   A.drawFrame(g,R,1.0); return { subs:!!R.cards[0].subs, at:R.cards[0].subs&&R.cards[0].subs.at }; });
  console.log('maker card subs:',JSON.stringify(out)); await p.locator('#mkt').screenshot({path:'shots/365-subs-maker.png'}); console.log('shot 365-subs-maker'); });
 await T('site',async()=>{ const subs=await p.evaluate(async()=>{ const S=await import('/src/studio/store.ts'); return S.Store.draft.media.find(x=>x.id==='vid').subs; });
  const p2=await r.ctx.newPage(); await p2.goto('http://localhost:5174/#home'); await p2.waitForTimeout(3500);
  // the site's mountSubs on a Library video, as afterRender calls it (the mock's live page can't be swapped here)
  const put=async(lang,t)=>{ await p2.evaluate(async([subs,lang,t])=>{ const M=await import('/src/studio/subsite.js'); document.querySelectorAll('.t-sub').forEach(x=>x.remove());
    const fig=document.createElement('figure'); fig.className='t-sub'; fig.style.cssText='margin:24px auto;max-width:900px;aspect-ratio:16/9;overflow:hidden;border-radius:14px';
    const v=document.createElement('video'); v.src='/library/_subsample/talk.webm'; v.muted=true; v.dataset.mid='vid'; v.style.cssText='width:100%;height:100%;object-fit:cover;display:block'; fig.append(v);
    const main=document.querySelector('#main'); main.prepend(fig); scrollTo(0,0);
    await new Promise(r=>v.addEventListener('loadeddata',r,{once:true})); v.currentTime=t; await new Promise(r=>v.addEventListener('seeked',r,{once:true}));
    M.mountSubs({__lang:lang,media:[{id:'vid',kind:'video',path:'x',subs}]},main); },[subs,lang,t]); await p2.waitForTimeout(400); };
  await put('en',1.0); console.log('site overlay:',await p2.locator('.t-sub .vsubs.on').innerText().catch(()=>'(none)'));
  await snap(p2,'363-subs-site',{el:'.t-sub',pad:0});
  await p2.setViewportSize({width:390,height:844}); await put('ar',4.0);
  console.log('site ar overlay:',await p2.locator('.t-sub .vsubs.on').innerText().catch(()=>'(none)'));
  await snap(p2,'364-subs-site-ar-phone',{el:'.t-sub',pad:0});
  const off={...subs,show:false}; await p2.evaluate(async([subs])=>{ const M=await import('/src/studio/subsite.js'); const v=document.querySelector('.t-sub video'); v._subsOff&&v._subsOff(); M.mountSubs({__lang:'en',media:[{id:'vid',kind:'video',path:'x',subs}]},document); },[off]);
  console.log('switched off shows:',await p2.locator('.t-sub .vsubs').count()); });
 await r.b.close();
})();
