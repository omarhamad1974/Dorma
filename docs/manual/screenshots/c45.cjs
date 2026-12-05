/* Sites and kits: the list of sites, the New site wizard (kit, brand, pictures, check), the new site's studio with its
   Live preview, the Publish reminder about [placeholder] words, and the new site on a computer and a phone (Arabic).
   Run: npx vite-node c45cfg.mjs, then node c45.cjs. Shots 290-299. */
const {snap,base,open,T}=require('./shot.cjs');
const {DB,RPC}=require('./mock.cjs');
const fs=require('fs');
const c=JSON.parse(fs.readFileSync(process.env.CFG||'sites-demo.json','utf8')); const at=new Date().toISOString();
DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:c,updated_at:at});
DB.sites=[]; DB.site_kits=[{id:'kit-dorma-layout-ab12',name:'Dorma agency layout',kind:'company',note:'Dorma\'s pages and pop-ups, without its posts.',created_at:at,config:{}}];
RPC.site_live=(b)=>{ const s=DB.sites.find(x=>x.id===b.p_id); return s?{config:s.live||s.draft,updated_at:at}:null; };
RPC.publish_site=at;
const W='http://localhost:5174/';
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 await T('list',async()=>{ await open(p,'care','Sites and kits'); await p.waitForTimeout(900);
  await snap(p,'290-sites-list',{main:true,marks:[{sel:'.sk-switch select',n:1,pos:'r'},{t:'New site',n:2,pos:'r'},{sel:'.sk-kits',n:3,pos:'tl'}]}); });
 await T('wizard kit',async()=>{ await p.locator('button',{hasText:'New site'}).first().click(); await p.waitForTimeout(600);
  await snap(p,'291-wizard-kit',{main:true,h:760}); });
 await T('wizard brand',async()=>{ await p.locator('.sk-kit',{hasText:'Clinic or practice'}).click(); await p.waitForTimeout(500);
  const f=(l,v)=>p.locator('.field',{has:p.locator('label',{hasText:l})}).first().locator('input,textarea').first().fill(v);
  await f('Name (English)','Al Noor Clinic'); await f('Name (Arabic)','عيادة النور'); await f('Short line (English)','Family doctors and dental care in Sharjah');
  await f('About the business','Family clinic since 2012: general practice, dental care and children\'s health. Open every day.');
  await f('Phone','+971 6 000 0000'); await f('Email','hello@example.com'); await f('Address','Sample street, Sharjah');
  await p.locator('.field',{has:p.locator('label',{hasText:'Main colour'})}).locator('input.sk-plain').fill('#1a9e8f'); await p.locator('.field',{has:p.locator('label',{hasText:'Main colour'})}).locator('input.sk-plain').dispatchEvent('change');
  await snap(p,'292-wizard-brand',{el:'.card-a',pad:6,maxH:1500}); });
 await T('wizard pictures',async()=>{ await p.locator('.skw-nav button',{hasText:'Next'}).click(); await p.waitForTimeout(600);
  const sel=p.locator('.sk-slot select'); await sel.nth(0).selectOption('content'); await sel.nth(1).selectOption('brand'); await sel.nth(2).selectOption('events'); await p.waitForTimeout(700);
  await snap(p,'293-wizard-pictures',{el:'.card-a',pad:6,maxH:1500,marks:[{sel:'.sk-slot select',nth:0,n:1,pos:'l'},{sel:'.sk-strip',nth:0,n:2,pos:'l'}]}); });
 await T('wizard check',async()=>{ await p.locator('.skw-nav button',{hasText:'Next'}).click(); await p.waitForTimeout(500);
  await snap(p,'294-wizard-check',{el:'.card-a',pad:6,maxH:1500});
  await p.locator('.skw-nav button',{hasText:'Create the site'}).click(); await p.waitForTimeout(1200);
  await snap(p,'295-wizard-made',{el:'.card-a',pad:6}); console.log('sites in DB',DB.sites.length, DB.sites[0]&&DB.sites[0].id); });
 await T('new studio',async()=>{ await p.goto(W+'?site=al-noor-clinic#admin'); await p.waitForTimeout(2500);
  await p.locator('.lp-toggle').click(); await p.waitForTimeout(3500);
  await snap(p,'296-new-site-studio',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'.sk-switch select',n:1,pos:'r'},{sel:'.sk-tag',n:2,pos:'b'}]}); });
 await T('publish warning',async()=>{ await p.locator('.lp-toggle').click(); await p.waitForTimeout(400); await open(p,'care','Sites and kits'); await p.waitForTimeout(900);
  await snap(p,'297-words-to-replace',{el:'.card-a',pad:6,maxH:900});
  const pb=p.locator('#admTop button',{hasText:'Publish'}); await pb.click(); await p.waitForTimeout(600);
  await snap(p,'298-publish-warning',{el:'.cdlg',pad:10}); await p.keyboard.press('Escape'); });
 await r.b.close();
 // the new site, as visitors see it once published (the sample answers with the draft)
 const {start}=require('./mock.cjs');
 const v=await start({viewport:{width:1280,height:900},dsf:2,hash:'#home',noAuth:false});
 await T('site computer',async()=>{ await v.p.goto(W+'?site=al-noor-clinic#home'); await v.p.waitForTimeout(4500); await snap(v.p,'299-new-site-home',{clip:{x:0,y:0,width:1280,height:900}});
  await v.p.evaluate(()=>scrollTo(0,innerHeight*1.05)); await v.p.waitForTimeout(2500); await snap(v.p,'299b-new-site-scroll',{clip:{x:0,y:0,width:1280,height:900}}); });
 await v.b.close();
 const ph=await start({viewport:{width:390,height:844},dsf:3,hash:'#home'});
 await T('site phone ar',async()=>{ await ph.p.evaluate(()=>localStorage.setItem('dorma.lang','ar')); await ph.p.goto(W+'?site=al-noor-clinic#home'); await ph.p.waitForTimeout(4500); await snap(ph.p,'299c-new-site-phone-ar',{clip:{x:0,y:0,width:390,height:844}}); });
 await ph.b.close();
})();
