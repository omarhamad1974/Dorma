/* Studio side of c42: the ＋ gallery's new parts, Tabs / Tile grid settings, a flow's Design picker. CFG=new-sections.json node c42s.cjs */
const {snap,base,open,top,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs'); const fs=require('fs');
const c=JSON.parse(fs.readFileSync(process.env.CFG||'new-sections.json','utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at});
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 if (!process.env.ONLY_FLOWS)await T('pages',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(800);
  await p.locator('#admBody .md-find').first().fill('New sections').catch(async()=>{ await p.locator('#admBody .md-head').first().click(); await p.locator('#admBody .md-find').first().fill('New sections'); });
  await p.waitForTimeout(400); await p.locator('#admBody .md-rows > *').first().click(); await p.waitForTimeout(900);
  await p.locator('#admBody button',{hasText:'Fold all'}).first().click().catch(()=>{});
  console.log('sections:',(await p.locator('#admBody .qa-list > .sub-item .sub-head .k').allInnerTexts()).join(' | '));
  const gap=p.locator('#admBody .qa-gap').first(); await top(p,gap,300); await gap.hover(); await gap.locator('.qa-plus').click(); await p.waitForTimeout(700);
  for (const [q,n] of [['tabs','261-gallery-tabs'],['before','262-gallery-before-after'],['moving','263-gallery-strip'],['tile','264-gallery-tiles']]){ await p.fill('.qa-q',q); await p.waitForTimeout(500); console.log(q,':',(await p.locator('.qa-card, .qa-item').count())); await snap(p,n,{clip:{x:0,y:0,width:1280,height:900}}); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  const open1=async(kind,name,focus)=>{ const card=p.locator('#admBody .qa-list > .sub-item').filter({has:p.locator('.sub-head .k',{hasText:kind})}).first();
   await card.locator('.sub-head').first().click(); await p.waitForTimeout(700); const lab=card.locator('label',{hasText:focus||'zzzz'}); if (focus && await lab.count()) await top(p,lab,320); else await top(p,card,150); await snap(p,name,{main:true,y0:60,h:840}); await card.locator('.sub-head').first().click(); await p.waitForTimeout(300); };
  await open1('Tabs','265-tabs-settings','Tab style');
  await open1('Before and after','266-before-after-settings','Handle moves');
  await open1('Moving strip','267-strip-settings','Speed');
  await open1('Tile grid','268-tiles-settings','Columns');
 });
 await T('flows',async()=>{ await open(p,'blocks','Flows'); await p.waitForTimeout(800);
  await p.locator('#admBody .md-find').first().fill('Circle').catch(()=>{}); await p.waitForTimeout(400); await p.locator('#admBody .md-rows > *').first().click().catch(()=>{}); await p.waitForTimeout(1500);
  await snap(p,'269-flow-design',{main:true,y0:60,h:840});
  const lab=p.locator('#admBody label',{hasText:'Design'}).first(); await top(p,lab,300); await snap(p,'270-flow-design-field',{main:true,y0:60,h:840});
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
