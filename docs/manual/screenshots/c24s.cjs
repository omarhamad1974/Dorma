/* Studio side of c24: Blog tab (news slider and News page buttons, Featured), the Blog posts section settings. */
const {snap,base,open,top}=require('./shot.cjs');
const {DB}=require('./mock.cjs'); const fs=require('fs');
const c=JSON.parse(fs.readFileSync(process.env.CFG||'news-demo.json','utf8'));
const home=c.pages.find(p=>p.id===c.site.homePage); home.sections=home.sections.filter(s=>s.type!=='blog'); // before: no slider yet
c.pages.find(p=>p.id==='news').sections.find(s=>s.type==='blog').style='grid';
const at=new Date().toISOString(); DB.site_config.push({id:'live',config:c,updated_at:at},{id:'draft',config:JSON.parse(JSON.stringify(c)),updated_at:at});
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 try{
  await open(p,'content','Blog'); await p.waitForTimeout(900);
  await snap(p,'163-blog-buttons',{main:true,y0:60,h:520,marks:[{t:'Add a news slider to Home',n:1,pos:'l',exact:false,tag:'button'},{t:'Use the News page layout on News',n:2,pos:'r',exact:false,tag:'button'}]});
  const pick=async(q)=>{ await p.locator('#admBody .md-head').first().click(); await p.waitForTimeout(300); await p.locator('#admBody .md-find').first().fill(q); await p.waitForTimeout(400); await p.locator('#admBody .md-rows .li').first().click(); await p.waitForTimeout(900); };
  await pick('Technical principles');
  const f=p.locator('label',{hasText:/^Featured$/}).first(); await top(p,f,300); await p.waitForTimeout(300);
  await snap(p,'164-post-featured',{main:true,y0:60,h:700,marks:[{t:'Featured',n:1,pos:'l',tag:'label'}]});
  await p.locator('#admBody button',{hasText:'Add a news slider to Home'}).first().click(); await p.waitForTimeout(800);
  await p.locator('#admBody button',{hasText:'Use the News page layout'}).first().click(); await p.waitForTimeout(800);
  await snap(p,'165-blog-after',{main:true,y0:60,h:420});
  await open(p,'content','Pages'); await p.waitForTimeout(800);
  await pick('News');
  const card=p.locator('#admBody .qa-list > .sub-item').filter({has:p.locator('.sub-head .k',{hasText:'Blog posts'})}).first();
  await card.locator('.sub-head').first().click(); await p.waitForTimeout(700);
  await p.locator('#admBody details.adv').evaluateAll(ds=>ds.forEach(d=>d.open=true));
  const st=card.locator('label',{hasText:'Style'}).first(); await top(p,st,380); await p.waitForTimeout(400);
  await snap(p,'166-slider-settings',{main:true,y0:60,h:840,marks:[{t:'Style',n:1,pos:'tl',tag:'label'},{t:'Slider: effect between stories',n:2,pos:'tl',tag:'label'},{t:'Slider: seconds on each story',n:3,pos:'tl',tag:'label'}]});
  const ad=card.locator('label',{hasText:'News page: stories in the Latest column'}).first(); await top(p,ad,380); await p.waitForTimeout(400);
  await snap(p,'167-newspage-settings',{main:true,y0:60,h:700});
 }catch(e){ console.log('FAIL',e.message.split('\n')[0]); }
 console.log('page errors:',errs.length?errs:'none'); await r.b.close();
})();
