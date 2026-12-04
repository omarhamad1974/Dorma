/* Section tools: section menu (copy and paste look, earlier versions), Select several, recipes in the ＋ gallery, Undo and Redo. */
const {snap,base,open,top,T}=require('./shot.cjs');
const clean=p=>p.evaluate(()=>document.querySelectorAll('.toast').forEach(e=>e.remove()));
const kinds=p=>p.locator('#admBody .qa-list > .sub-item > .sub-head .t').allInnerTexts();
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 await T('menu',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(800);
  const c=p.locator('#admBody .qa-list > .sub-item').nth(1); await top(p,c,300);
  await c.locator('.sub-head .qa-move').click(); await p.waitForTimeout(400);
  await p.locator('.qa-menu button',{hasText:'Copy look'}).click(); await p.waitForTimeout(300); await clean(p);
  const c2=p.locator('#admBody .qa-list > .sub-item').nth(3); await c2.locator('.sub-head .qa-move').click(); await p.waitForTimeout(400);
  await snap(p,'97-section-menu',{main:true,marks:[{sel:'.qa-menu button:nth-of-type(5)',n:1,pos:'l'},{t:'Paste look from',exact:false,tag:'button',n:2,pos:'l'},{t:'Earlier versions…',tag:'button',n:3,pos:'l'}]});
  await p.locator('.qa-menu button',{hasText:'Paste look from'}).click(); await p.waitForTimeout(500); await clean(p);
 });
 await T('versions',async()=>{
  const c=p.locator('#admBody .qa-list > .sub-item').nth(2); await c.locator('.sub-head').first().click(); await p.waitForTimeout(500);
  const ti=await c.locator('.sub-body input[type=text]').evaluateAll(l=>l.findIndex(i=>/^Strategy/.test(i.value))); const inp=c.locator('.sub-body input[type=text]').nth(Math.max(0,ti)); const old=await inp.inputValue(); await inp.fill(old+' (new words)'); await p.waitForTimeout(1200);
  await c.locator('.sub-head .qa-move').click(); await p.waitForTimeout(300);
  await p.locator('.qa-menu button',{hasText:'Earlier versions'}).click(); await p.waitForTimeout(600);
  console.log('versions:', await p.locator('.qa-ver-row').count());
  await snap(p,'98-versions',{clip:{x:0,y:0,width:1280,height:640}});
  await p.locator('.qa-ver-row button').first().click(); await p.waitForTimeout(800); await clean(p);
  const c3=p.locator('#admBody .qa-list > .sub-item').nth(2); if (await c3.evaluate(e=>e.classList.contains('closed'))) await c3.locator('.sub-head').first().click();
  console.log('restored value same as before:', (await c3.locator('.sub-body input[type=text]').nth(Math.max(0,ti)).inputValue())===old);
 });
 await T('bulk',async()=>{
  await p.locator('#admBody button',{hasText:'Select several'}).click(); await p.waitForTimeout(400);
  const cards=p.locator('#admBody .qa-list > .sub-item');
  await cards.nth(2).locator('.sub-head').first().click(); await cards.nth(4).locator('.qa-pick').click(); await p.waitForTimeout(300);
  await top(p,p.locator('#admBody .qa-bulk'),560);
  await snap(p,'99-select-several',{main:true,marks:[{sel:'#admBody .qa-pick',n:1,pos:'l',nth:2},{sel:'#admBody .qa-bulk',n:2,pos:'l'}]});
  const before=(await kinds(p)).length;
  await p.locator('#admBody .qa-bulk button',{hasText:'Duplicate'}).click(); await p.waitForTimeout(500);
  console.log('after bulk duplicate', before,'->',(await kinds(p)).length);
  await p.locator('#admBody .qa-bulk button',{hasText:'Hide'}).click(); await p.waitForTimeout(400);
  console.log('hidden now:', await p.locator('#admBody .qa-list > .sub-item.is-hidden').count());
  await p.locator('#admBody .qa-bulk button',{hasText:'Done'}).click(); await p.waitForTimeout(400); await clean(p);
  // undo twice: hide then duplicate
  await p.locator('body').click({position:{x:5,y:5}}).catch(()=>{});
  await p.keyboard.press('Control+z'); await p.waitForTimeout(700); console.log('after undo hidden:', await p.locator('#admBody .qa-list > .sub-item.is-hidden').count());
  await p.locator('#admSub .qa-u').click(); await p.waitForTimeout(700); console.log('after 2nd undo count:', (await kinds(p)).length);
  await p.locator('#admSub .qa-r').click(); await p.waitForTimeout(700); console.log('after redo count:', (await kinds(p)).length);
  await top(p,p.locator('#admSub'),10);
  await snap(p,'100-undo',{el:'#admSub .qa-undo',pad:44,marks:[{sel:'#admSub .qa-u',n:1,pos:'b'},{sel:'#admSub .qa-r',n:2,pos:'b'}]});
  await clean(p);
 });
 await T('recipes',async()=>{
  const before=(await kinds(p)).length;
  await p.locator('#admBody .qa-end button.btn').click(); await p.waitForTimeout(600);
  await p.locator('.qa-chip',{hasText:'Recipes'}).click(); await p.waitForTimeout(400);
  await snap(p,'101-recipes',{clip:{x:0,y:0,width:1280,height:760}});
  await p.locator('.qa-tile',{hasText:'Quote run'}).click(); await p.waitForTimeout(700);
  console.log('recipe added', before,'->',(await kinds(p)).length);
 });
 await T('pagelook',async()=>{ const b=p.locator('#admBody button',{hasText:'Copy page look'}); await top(p,b,300); await b.click(); await p.waitForTimeout(400); await clean(p);
  await snap(p,'102-page-look',{main:true,marks:[{t:'Copy page look',tag:'button',n:1,pos:'l'},{t:'Paste page look',exact:false,tag:'button',n:2,pos:'tr'}]}); });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
