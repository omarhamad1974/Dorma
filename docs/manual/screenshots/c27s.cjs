/* Studio side of c27: Content → Shop (where products show, a product, types, prices, wish list settings),
   a Shop section's settings, the ＋ gallery's Shop templates, and Clients → Wish lists with a sample list. */
const {snap,base,open}=require('./shot.cjs');
const {DB,RPC}=require('./mock.cjs'); const fs=require('fs');
const c=JSON.parse(fs.readFileSync(process.env.CFG||'shop-demo.json','utf8'));
const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:JSON.parse(JSON.stringify(c)),updated_at:at});
const P=(i)=>{ const p=c.products[i]; return {id:p.id,qty:[100,60,25][i%3],moq:+p.moq||1,title:p.title,type:p.type,unit:p.unit,sku:p.sku,priceFrom:p.priceFrom,priceTo:p.priceTo,media:p.media[0]}; };
DB.wishlists=[{id:'w1',created_at:at,updated_at:at,sent_at:at,status:'new',client_id:null,account_id:null,name:'Sample visitor',email:'sample@example.com',phone:'',company:'Example Co.',note:'We need these before the end of the month.',items:[P(0),P(1),P(3)],lang:'en',page:'shop',staff_note:''},
 {id:'w2',created_at:at,updated_at:at,sent_at:null,status:'draft',client_id:null,account_id:'a1',name:'Second sample',email:'',phone:'',company:'',note:'',items:[P(5)],lang:'ar',page:'',staff_note:''}];
RPC.studio_badges={unread:0,new_opens:0,wishes:1};
const top=async(p,l,off=200)=>{ await l.scrollIntoViewIfNeeded(); const b=await l.boundingBox(); await p.evaluate(([y,o])=>scrollBy(0,y-o),[b.y,off]); await p.waitForTimeout(300); };
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const T=async(n,f)=>{try{await f()}catch(e){console.log('FAIL',n,e.message.split('\n')[0])}};
 await T('shop tab',async()=>{ await open(p,'content','Shop'); await p.waitForTimeout(900);
  await snap(p,'200-shop-tab',{main:true,y0:60,h:840,marks:[{t:'New product',n:1,pos:'l',exact:false,tag:'button'},{t:'Add 4 sample products',n:2,pos:'r',exact:false,tag:'button'}]});
  const pc=p.locator('h2',{hasText:'Price and minimum order'}).first(); await top(p,pc,120);
  await snap(p,'201-shop-product-price',{main:true,y0:60,h:840});
  const ph=p.locator('h2',{hasText:'Photos and videos'}).first(); await top(p,ph,120);
  await snap(p,'202-shop-product-media',{main:true,y0:60,h:600});
  const ty=p.locator('h2',{hasText:'Product types'}).first(); await top(p,ty,120);
  await snap(p,'203-shop-types-prices',{main:true,y0:60,h:840});
  const wl=p.locator('h2',{hasText:/^Wish list$/}).first(); await top(p,wl,120);
  await snap(p,'204-shop-wish-settings',{main:true,y0:60,h:640}); });
 await T('section',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(700);
  await p.locator('#admBody .md-head').first().click(); await p.waitForTimeout(300); await p.locator('#admBody .md-find').first().fill('Shop'); await p.waitForTimeout(400); await p.locator('#admBody .md-rows .li').first().click(); await p.waitForTimeout(900);
  const card=p.locator('#admBody .qa-list > .sub-item').filter({has:p.locator('.sub-head .k',{hasText:'Shop'})}).first();
  await card.locator('.sub-head').first().click(); await p.waitForTimeout(700);
  await p.locator('#admBody details.adv').evaluateAll(ds=>ds.forEach(d=>d.open=true));
  const st=card.locator('label',{hasText:/^Products$/i}).first(); await top(p,st,260);
  await snap(p,'205-shop-section',{main:true,y0:60,h:840}); });
 await T('gallery',async()=>{ const plus=p.locator('#admBody .qa-plus, #admBody button:has-text("＋")').first(); await plus.click(); await p.waitForTimeout(900);
  const chip=p.locator('.qa-topics button',{hasText:'Shop and products'}).first(); if (await chip.count()){ await chip.click(); await p.waitForTimeout(700); }
  const dlg=p.locator('.qa-dlg, .quickadd, [role=dialog]').first(); await snap(p,'206-shop-gallery',{el:'.qa-dlg, .quickadd, [role=dialog] >> nth=0',maxH:1000}).catch(async()=>{ await p.screenshot({path:'shots/206-shop-gallery.png'}); });
  await p.keyboard.press('Escape'); await p.waitForTimeout(500); });
 await T('wishlists',async()=>{ await open(p,'clients','Wish lists'); await p.waitForTimeout(1200);
  await snap(p,'207-wishlists',{main:true,y0:60,h:840,marks:[{t:'Make a lead from this',n:1,pos:'l',exact:false,tag:'button'},{t:'Print',n:2,pos:'l',tag:'button'},{t:'Export CSV',n:3,pos:'r',tag:'button'}]}); });
 console.log('page errors:',errs.length?errs:'none'); await r.b.close();
})();
