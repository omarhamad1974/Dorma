/* Studio side of c23: the ＋ gallery's new Image, Video and Services entries, the Video and Services settings, Picture and text widths, Outline, Live preview. */
const {snap,base,open,top,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs'); const fs=require('fs');
if (process.env.CFG){ const c=JSON.parse(fs.readFileSync(process.env.CFG,'utf8')); const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at}); }
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 await T('pages',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(800);
  await p.locator('#admBody .md-find').first().fill('Media demo').catch(async()=>{ await p.locator('#admBody .md-head').first().click(); await p.locator('#admBody .md-find').first().fill('Media demo'); });
  await p.waitForTimeout(400); await p.locator('#admBody .md-rows > *').first().click(); await p.waitForTimeout(900);
  await p.locator('#admBody button',{hasText:'Fold all'}).first().click().catch(()=>{});
  console.log('sections:',(await p.locator('#admBody .qa-list > .sub-item .sub-head .k').allInnerTexts()).join(' | '));
  const gap=p.locator('#admBody .qa-gap').first(); await top(p,gap,300); await gap.hover(); await gap.locator('.qa-plus').click(); await p.waitForTimeout(700);
  await p.fill('.qa-q','video'); await p.waitForTimeout(500);
  await snap(p,'150-gallery-video',{clip:{x:0,y:0,width:1280,height:900}});
  await p.fill('.qa-q','services'); await p.waitForTimeout(500);
  await snap(p,'151-gallery-services',{clip:{x:0,y:0,width:1280,height:900}});
  await p.fill('.qa-q','image'); await p.waitForTimeout(500);
  await snap(p,'152-gallery-image',{clip:{x:0,y:0,width:1280,height:900}});
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  const open1=async(kind,name,marks,focus)=>{ marks=undefined; const card=p.locator('#admBody .qa-list > .sub-item').filter({has:p.locator('.sub-head .k',{hasText:kind})}).first();
   await card.locator('.sub-head').first().click(); await p.waitForTimeout(700); const lab=card.locator('label',{hasText:focus||'zzzz'}); if (focus && await lab.count()) await top(p,lab,320); else await top(p,card,150); await snap(p,name,{main:true,y0:60,h:840,marks}); await card.locator('.sub-head').first().click(); await p.waitForTimeout(300); };
  await open1('Video','153-video-settings',[{t:'Size',n:1,pos:'l',tag:'label'},{t:'Shape',n:2,pos:'l',tag:'label'}]);
  await open1('Image and text','154-split-setting',[],'Picture and text widths');
  await open1('Services','155-services-settings',[{t:'Layout',n:1,pos:'l',tag:'label'}]);
  await open1('Image (one','156-image-size',[],'Full width on phones');
 });
 await T('preview',async()=>{ await p.locator('.adm-top button',{hasText:'Live preview'}).first().click(); await p.waitForTimeout(3000);
  await snap(p,'157-live-preview',{clip:{x:0,y:0,width:1280,height:900}}); });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
