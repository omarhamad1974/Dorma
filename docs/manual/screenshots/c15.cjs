/* Reusable blocks: the Blocks tab, the template picker, one block, a linked place on a page, the ＋ gallery with saved blocks, logo position. */
const {mark,snap,base,open,top,T}=require('./shot.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 await T('blocks',async()=>{ await open(p,'blocks','Blocks'); await p.waitForTimeout(800);
  await p.locator('#admBody .tp-btn').first().click(); await p.waitForTimeout(700);
  await snap(p,'80-blocks-templates',{clip:{x:0,y:0,width:1280,height:900}});
  await p.locator('.tp-pop .tp-tile',{hasText:'Photo grid with filters'}).first().click(); await p.waitForTimeout(1200);
  await p.evaluate(()=>document.querySelectorAll('.toast,.adm-toast,[class*=toast]').forEach(e=>e.remove()));
  await top(p,p.locator('#admBody button',{hasText:'Show in Live preview'}),330);
  await snap(p,'81-block',{main:true,marks:[{t:'Show in Live preview',n:1,tag:'button',exact:false},{t:'Place linked',n:2,tag:'button',exact:false},{t:'Place a copy',n:3,tag:'button',exact:false}]});
 });
 await T('linked',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(800);
  const it=p.locator('#admBody .sub-list > .sub-item').nth(1);
  await it.locator('.sub-head').click(); await p.waitForTimeout(600); await top(p,it,250);
  await snap(p,'82-saveblock',{main:true,marks:[{t:'Save as block',n:1,tag:'button'},{t:'Save and link here',n:2,tag:'button',exact:false}]});
  await p.locator('button',{hasText:'Save and link here'}).first().click(); await p.waitForTimeout(900);
  const it2=p.locator('#admBody .sub-list > .sub-item').nth(1);
  if(await it2.evaluate(e=>e.classList.contains('closed'))) await it2.locator('.sub-head').click();
  await p.waitForTimeout(500); await top(p,it2,250); await p.evaluate(()=>document.querySelectorAll('.toast,.adm-toast').forEach(e=>e.remove()));
  await snap(p,'83-linked',{main:true,marks:[{t:'Edit the block',n:1,tag:'button',exact:false},{t:'Unlink: make it a copy here',n:2,tag:'button',exact:false}]});
  const add=p.locator('#admBody .qa-gap .qa-plus').nth(2); await top(p,p.locator('#admBody .qa-gap').nth(2),400); await p.locator('#admBody .qa-gap').nth(2).hover(); await add.click(); await p.waitForTimeout(700);
  await p.locator('.qa-chip',{hasText:'My saved blocks'}).click(); await p.waitForTimeout(400);
  await snap(p,'84-addrow',{clip:{x:0,y:0,width:1280,height:640},marks:[{sel:'.qa-chip.on',n:1,pos:'l'},{sel:'.qa-two .btn',n:2,pos:'l'},{sel:'.qa-two .btn',nth:1,n:3,pos:'tr'}]});
  await p.keyboard.press('Escape');
 });
 await r.b.close();
})();
