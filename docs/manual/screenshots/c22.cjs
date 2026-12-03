/* Dropdown lists and area colours: the Pages dropdown closed and open, Modals and Blocks in their colours, light studio, the switches, phone. */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 await T('pages closed',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(600);
  await snap(p,'140-list-dropdown',{clip:{x:0,y:0,width:1280,height:640},marks:[{sel:'.md-dd .md-head',n:1,pos:'l'},{sel:'.md-dd .md-step',n:2,pos:'tr',nth:1},{sel:'.adm-head',n:3,pos:'r',box:false}]}); });
 await T('pages open',async()=>{ await p.click('.md-dd .md-head'); await p.waitForTimeout(400); await p.keyboard.type('a'); await p.waitForTimeout(300);
  await snap(p,'141-list-open',{clip:{x:0,y:0,width:1280,height:760},marks:[{sel:'.md-drop .md-find',n:1,pos:'l'}]}); await p.keyboard.press('Escape'); });
 await T('modals',async()=>{ await open(p,'blocks','Modals'); await p.waitForTimeout(500); await snap(p,'142-area-blocks',{clip:{x:0,y:0,width:1280,height:640}}); });
 await T('library',async()=>{ await open(p,'media','Library'); await p.waitForTimeout(800); await snap(p,'143-area-library',{clip:{x:0,y:0,width:1280,height:520}}); });
 await T('switches',async()=>{ await open(p,'design','Colours and type'); await p.click('.adm-tools .tl-size'); await p.waitForTimeout(400);
  await snap(p,'144-look-switches',{el:'.adm-pop',pad:10}); await p.keyboard.press('Escape'); });
 await T('light',async()=>{ await p.click('#admMode'); await p.waitForTimeout(300); await open(p,'blocks','Flows'); await p.click('.md-dd .md-head'); await p.waitForTimeout(400);
  await snap(p,'145-light-flows',{clip:{x:0,y:0,width:1280,height:760}}); await p.keyboard.press('Escape'); await p.click('#admMode'); });
 await T('side',async()=>{ await p.evaluate(()=>localStorage.setItem('dorma.studioLists','"side"')); await p.reload(); await p.waitForTimeout(2500); await open(p,'content','Pages');
  await snap(p,'146-side-list',{clip:{x:0,y:0,width:1280,height:640}}); await p.evaluate(()=>localStorage.removeItem('dorma.studioLists')); });
 await r.b.close();
 const q=await base({viewport:{width:390,height:844},dsf:2}); const pp=q.p;
 await T('phone',async()=>{ await pp.locator('.wf-tabs button[data-g=content]').click().catch(()=>{}); await pp.waitForTimeout(800);
  await pp.evaluate(()=>{ const s=document.querySelector('.wf-sheet,.wf-start'); }); await pp.keyboard.press('Escape');
  await snap(pp,'147-phone-closed',{clip:{x:0,y:0,width:390,height:844}});
  await pp.click('.md-dd .md-head'); await pp.waitForTimeout(400); await snap(pp,'148-phone-open',{clip:{x:0,y:0,width:390,height:844}}); });
 await q.b.close();
})();
