/* Ad video templates and video effects: the Ad templates card, each template's frames (EN and AR), a slide's
   Effects and sticker, the end card. Run with vite on 5174: node c46.cjs. Shots 300-3xx. */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:1}); const p=r.p; p.setDefaultTimeout(8000);
 const at=async(sec)=>{ await p.evaluate(s=>{ const i=document.querySelector('.mk-transport input[type=range]'); i.value=String(s); i.dispatchEvent(new Event('input')); },sec); await p.waitForTimeout(250); };
 const frames=async(name,times)=>{ for(const t of times){ await at(t); await snap(p,name+'-'+String(t).replace('.','_'),{el:'.mk-canvas',pad:0}); } };
 const pick=async(tpl)=>{ await p.locator('.mk-adtpls .mk-tpl',{hasText:tpl}).click(); await p.waitForTimeout(400);
   const row=p.locator('.mk-adtpls ~ div .mk-src-row').first(); if (await row.count()) { await row.click(); await p.waitForTimeout(300); const yes=p.locator('.cdlg button',{hasText:'Replace'}); if (await yes.count()) await yes.click(); }
   else { const mine=p.locator('button',{hasText:'Use my slides'}); if (await mine.count()) await mine.click(); }
   await p.waitForTimeout(2500); };
 await T('card',async()=>{ await open(p,'social','Video maker'); await p.waitForTimeout(1500);
  await snap(p,'300-ad-templates',{el:'section.card-a:has(.mk-adtpls)',pad:6}); });
 for (const [k,tpl] of [['countdown','Offer countdown'],['spotlight','Product spotlight'],['reveal','Before/after reveal'],['list','Service list'],['quote','Client quote']]){
  await T(k,async()=>{ await pick(tpl); const tot=await p.evaluate(()=>+document.querySelector('.mk-transport input[type=range]').max);
   if (k==='countdown'){ await p.fill('input[type=date]','2026-12-31'); await p.locator('input[type=date]').dispatchEvent('change'); await p.waitForTimeout(1500); }
   console.log(k,'total',tot, await p.locator('.mk-status').innerText());
   await frames('301-'+k,[0.8,2.2,4.6,5.6,Math.max(1,tot-1.2)]); });
 }
 await T('arabic',async()=>{ await pick('Offer countdown'); const ar=p.locator('.chip',{hasText:'العربية'}); if (await ar.count()) { await ar.first().click(); await p.waitForTimeout(2500); await frames('302-ar-countdown',[1,4.8,5.8]); } else console.log('no arabic chip'); });
 await T('sticker',async()=>{ const d=p.locator('.mk-fx').first(); await d.locator('summary').click(); await d.locator('label',{hasText:'Add a sticker'}).click(); await p.waitForTimeout(300);
  await d.locator('.chip').first().click(); await p.waitForTimeout(1500); await snap(p,'303-slide-effects',{el:'.mk-slide',pad:6,maxH:1400}); await frames('303-sticker',[5.5]); });
 await r.b.close();
})();
