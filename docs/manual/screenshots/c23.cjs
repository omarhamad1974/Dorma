/* Eyebrows and Arabic for the whole page or modal: Hide all eyebrows, Fill the Arabic from the English, the result, Outline. */
const {snap,base,top,T}=require('./shot.cjs');
const {open,TRD,LOG}=require('./mock.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 await open(p,'content','Pages');
 const pickPage=async(t)=>{ await p.click('.md-dd .md-head'); await p.waitForTimeout(300); await p.keyboard.type(t); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(800); };
 await pickPage('Agency');
 await T('clear arabic',async()=>{
  const pairs=await p.evaluate(async()=>{ const {Store}=await import('/src/studio/store.ts'); const pg=Store.draft.pages.find(x=>x.id==='agency');
    const out={}; const walk=v=>{ if(Array.isArray(v)){ v.forEach(walk); return; } if(v&&typeof v==='object'){ const ks=Object.keys(v);
      if(ks.length&&ks.every(k=>k==='en'||k==='ar')){ const en=Array.isArray(v.en)?v.en.join('\n'):v.en, ar=Array.isArray(v.ar)?v.ar.join('\n'):v.ar; if(en&&ar){ out[en]=ar; v.ar=Array.isArray(v.ar)?[]:''; } return; }
      ks.forEach(k=>{ if(k!=='title'||v!==pg) walk(v[k]); }); } };
    walk(pg.sections); return out; });
  Object.assign(TRD,pairs); console.log('pairs',Object.keys(pairs).length);
  await p.evaluate(async()=>{ const {openPanel}=await import('/src/studio/admin.js'); openPanel('pages'); }); await p.waitForTimeout(900);
  console.log('page now:',(await p.locator('.md-dd .md-head').innerText()).split('\n')[0]);
 });
 const cardSel='.card-a:has(.pw)';
 await T('card',async()=>{
  await top(p,p.locator(cardSel),290);
  console.log('info:',await p.locator('.pw-tr .pw-hint').nth(1).innerText());
  await snap(p,'150-pagewide-card',{el:cardSel,pad:10,maxH:600,marks:[{sel:'.pw-eye .field',n:1,pos:'l'},{sel:'.pw-tr .btn.primary',n:2,pos:'l'},{sel:'.pw-over',n:3,pos:'l'}]});
 });
 await T('eyebrows hidden in preview',async()=>{
  await p.locator('.pw-eye label',{hasText:'Hide all eyebrows'}).first().click(); await p.waitForTimeout(500);
  await p.locator('.adm-top button',{hasText:'Live preview'}).first().click(); await p.waitForTimeout(3000);
  const fr=p.frameLocator('.lp-frame');
  console.log('eyebrows in preview:',await fr.locator('main .eyebrow').count());
  await snap(p,'151-eyebrows-preview',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.pw-eye label',{hasText:'Hide all eyebrows'}).first().click(); await p.waitForTimeout(2500);
  console.log('eyebrows after showing again:',await fr.locator('main .eyebrow').count());
  await p.locator('.lp .lp-b.close, .lp button[aria-label*="Close"]').first().click().catch(()=>console.log('no close'));
  await p.waitForTimeout(600);
 });
 await T('fill',async()=>{
  await top(p,p.locator(cardSel),290);
  await p.locator('.pw-tr .btn.primary').click();
  await p.waitForTimeout(1500);
  await p.waitForSelector('.pw-sum',{timeout:90000}); await p.waitForTimeout(800);
  console.log('sent boxes',LOG.length,'summary:',await p.locator('.pw-sum').innerText());
  await p.locator('.pw-list summary',{hasText:'What was filled'}).click(); await p.waitForTimeout(300);
  await top(p,p.locator(cardSel),290);
  await snap(p,'153-arabic-filled',{el:cardSel,pad:10,maxH:600,marks:[{sel:'.pw-acts .btn',n:1,pos:'l'}]});
  const arNow=await p.evaluate(()=>[...document.querySelectorAll('.bi-ar input, .bi-ar textarea')].filter(i=>i.value.trim()).length); console.log('arabic boxes filled in editor',arNow);
 });
 await T('outline',async()=>{
  await p.locator('.pw-eye label',{hasText:'Hide all eyebrows'}).first().click(); await p.waitForTimeout(400);
  await p.locator('.adm-side button',{hasText:'Outline'}).first().click(); await p.waitForTimeout(1500);
  const row=p.locator('.ol-page',{hasText:'Agency'}).first(); await top(p,row,300);
  await snap(p,'154-outline-eyebrows',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.ol-eyes[aria-pressed="true"]',n:1,pos:'b'}]});
 });
 await T('modal',async()=>{
  await open(p,'blocks','Modals'); await p.locator('.md-dd .md-step').nth(1).click(); await p.waitForTimeout(800);
  await top(p,p.locator(cardSel),290);
  await snap(p,'155-modal-card',{el:cardSel,pad:10,maxH:600});
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
