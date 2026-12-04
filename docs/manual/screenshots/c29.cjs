/* Info icons, text sizes, saved colour descriptions and renaming from a name label (studio). Run: node c29.cjs */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 await T('info field',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(600);
  await p.locator('#admBody .field label .it-i').first().click(); await p.waitForTimeout(400);
  await snap(p,'220-info-field',{clip:{x:233,y:250,width:900,height:470},marks:[{sel:'#admBody .field label .it-i',n:1,pos:'tr'},{sel:'.it-pop .it-scope',n:2,pos:'r',box:false}]}); await p.keyboard.press('Escape'); });
 await T('info inline',async()=>{ await p.locator('#admBody > .it-inline').first().click(); await p.waitForTimeout(400);
  await snap(p,'221-info-tab',{clip:{x:233,y:240,width:760,height:240}}); await p.keyboard.press('Escape'); });
 await T('info section',async()=>{ const sec=p.locator('.sub-item[data-sec]').nth(1); await sec.locator('.sub-head .t').click(); await p.waitForTimeout(600);
  const more=sec.locator('details.sec-more').last(); await more.locator(':scope > summary').click(); await p.waitForTimeout(300);
  const fx=more.locator('.field label .it-i').first(); await fx.scrollIntoViewIfNeeded(); await p.evaluate(()=>scrollBy(0,180)); await p.waitForTimeout(300); await fx.click(); await p.waitForTimeout(400);
  const bb=await fx.boundingBox(), pb=await p.locator('.it-pop').boundingBox(); const y0=Math.max(0,Math.min(bb.y,pb.y)-60); await snap(p,'222-info-section',{clip:{x:233,y:y0,width:1000,height:Math.max(bb.y+bb.height,pb.y+pb.height)-y0+30}}); await p.keyboard.press('Escape'); });
 await T('name field',async()=>{ await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300); const sec=p.locator('.sub-item[data-sec]').nth(1); const f=sec.locator('.field.sec-name'); await f.scrollIntoViewIfNeeded(); await p.evaluate(()=>scrollBy(0,-160)); await p.waitForTimeout(300);
  await f.locator('input').fill('Home · About Dorma'); await p.waitForTimeout(300);
  const bb=await sec.boundingBox(); await snap(p,'223-section-name',{clip:{x:bb.x-4,y:bb.y-4,width:bb.width+8,height:200},marks:[{sel:'.sub-item[data-sec] .field.sec-name input',n:1,pos:'l'}]}); });
 await T('aa',async()=>{ await p.click('.adm-tools .tl-size'); await p.waitForTimeout(400); await snap(p,'224-aa-descriptions',{el:'.adm-pop',pad:10}); await p.keyboard.press('Escape'); });
 await T('my colours',async()=>{ await open(p,'design','Colours and type'); await p.waitForTimeout(600);
  const notes=['Buttons, links and the Agency pages','Highlights and the Print pages','Small accents only (one per screen)'];
  const ins=p.locator('.my-colours input.my-note'); for (let i=0;i<3;i++) await ins.nth(i).fill(notes[i]); await p.waitForTimeout(300);
  await snap(p,'225-my-colours',{el:'.card-a:has(.my-colours)',pad:6}); });
 await T('colour panel',async()=>{ await open(p,'design','Global style'); await p.waitForTimeout(600);
  const row=p.locator('#admBody .color-row').first(); await row.scrollIntoViewIfNeeded(); await row.locator('.my-sw button').first().click(); await p.waitForTimeout(300);
  const fld=row.locator('xpath=..'); await snap(p,'226-colour-named',{el:'#admBody .color-row >> nth=0',pad:40});
  await row.locator('button').first().click(); await p.waitForTimeout(500);
  await snap(p,'227-colour-panel',{el:'.cpanel',pad:8}); await p.keyboard.press('Escape'); });
 await r.b.close();
})();
