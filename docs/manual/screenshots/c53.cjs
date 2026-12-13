/* Design → Colours → Where each colour goes (colourmapui.js). Run: node c53.cjs */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:2,viewport:{width:1500,height:960}}); const p=r.p; p.setDefaultTimeout(8000);
 p.on('pageerror',e=>console.log('PAGEERROR',e.message));
 p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text()); });
 await open(p,'design','Colours'); await p.waitForTimeout(800);
 await T('card',async()=>{ await snap(p,'340-colour-map-card',{el:'.look-card.cm-open',pad:8}); });
 await p.locator('.cm-open .btn',{hasText:'Show me'}).first().click(); await p.waitForTimeout(1200);
 await T('open',async()=>{ await snap(p,'341-colour-map',{}); });
 await T('accent',async()=>{ await p.hover('.cm-row[data-role="accent"]'); await p.waitForTimeout(400); await snap(p,'342-colour-map-accent',{}); });
 await T('panel',async()=>{ await p.hover('.cm-row[data-role="panel"]'); await p.waitForTimeout(400); await snap(p,'343-colour-map-panel',{}); });
 await T('tap part',async()=>{ await p.mouse.move(5,5); await p.locator('.cm-frame[data-mode="light"] .cm-h').click(); await p.waitForTimeout(500); await snap(p,'344-colour-map-tap',{}); });
 await T('wheel',async()=>{ await p.locator('.cm-row[data-role="accent"] [data-sw="accent:dark"]').click(); await p.waitForTimeout(500); await snap(p,'345-colour-map-wheel',{}); await p.keyboard.press('Escape'); await p.waitForTimeout(500); });
 await T('arabic',async()=>{ await p.locator('.cm-seg button',{hasText:'عربي'}).click(); await p.hover('.cm-row[data-role="heading"]'); await p.waitForTimeout(400); await snap(p,'346-colour-map-arabic',{}); });
 await r.b.close();
 /* phone */
 const q=await base({dsf:3,viewport:{width:390,height:844}}); const pp=q.p; pp.setDefaultTimeout(8000);
 pp.on('pageerror',e=>console.log('PAGEERROR',e.message));
 await pp.evaluate(()=>{ location.hash='#admin'; }); await pp.waitForTimeout(500);
 await T('phone',async()=>{
   await pp.evaluate(async()=>{ const A=await import('/src/studio/admin.js'); A.openPanel('theme'); }); await pp.waitForTimeout(800);
   await pp.locator('.cm-open .btn',{hasText:'Show me'}).first().click(); await pp.waitForTimeout(1000);
   await snap(pp,'347-colour-map-phone',{});
   await pp.locator('.cm-row[data-role="accent"]').click(); await pp.waitForTimeout(500);
   await snap(pp,'348-colour-map-phone-accent',{});
   await pp.locator('.cm-seg button',{hasText:'Light mode'}).click(); await pp.waitForTimeout(500);
   await snap(pp,'349-colour-map-phone-light',{});
 });
 await q.b.close();
})();
