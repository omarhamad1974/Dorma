/* AI glossary (Content → AI glossary) and its notes in the AI window. Run: node c30.cjs */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:2}); const p=r.p; p.setDefaultTimeout(8000);
 /* the AI answers with words the glossary changes: another spelling of a service name and a never-use word */
 await r.ctx.route('**/functions/v1/ai-write',async(route)=>{ let b={}; try{b=JSON.parse(route.request().postData()||'{}')}catch{}
   const body=b.action==='status'?{ok:true,ready:true,used:4,limit:150}:{ok:true,used:5,limit:150,refs:[],notes:[],text:{en:'World-class stand building, from design to setup.',ar:'بناء الأجنحة من التصميم حتى التركيب.'}};
   await route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:JSON.stringify(body)}); });
 await open(p,'content','AI glossary'); await p.waitForTimeout(700);
 /* sample entries for the pictures (not saved anywhere) */
 await T('terms',async()=>{
  await p.click('text=Add a term'); await p.waitForTimeout(300);
  const t=p.locator('.gl-term[open]'); await t.locator('select').first().selectOption('avoid'); await p.waitForTimeout(250);
  const f=t.locator('input[type=text]'); await f.nth(0).fill('world-class'); await f.nth(2).fill('dependable'); await p.waitForTimeout(200);
  await t.locator('summary').click(); await p.waitForTimeout(200);
  const bp=p.locator('.gl-term',{hasText:'Booth Production'}); await bp.locator('summary').click(); await p.waitForTimeout(250);
  await bp.locator('input[type=text]').nth(2).fill('Stand Building'); await bp.locator('input[type=text]').nth(3).fill('بناء الأجنحة'); await p.waitForTimeout(250);
  await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(200);
  await snap(p,'230-glossary-terms',{el:'.card-a:has(.gl-list)',pad:6,maxH:1250,marks:[{sel:'.gl-bar input[type=search]',n:1,pos:'l'},{t:'Add a term',n:2,pos:'tr'},{sel:'.gl-term[open] select',n:3,pos:'l'},{sel:'.gl-term[open] input[type=text]',nth:2,n:4,pos:'l'}]}); });
 await T('site names',async()=>{ await p.click('text=Find names on the site'); await p.waitForTimeout(400); await snap(p,'231-glossary-site',{el:'.card-a:has(.gl-pick)',pad:6,maxH:700}); });
 await T('closings',async()=>{ const ab=p.locator('button',{hasText:'Add a closing line'}); await ab.scrollIntoViewIfNeeded(); await ab.click(); await p.waitForTimeout(300);
  const c=p.locator('.gl-closing').first(); await c.locator('textarea').nth(0).fill('Talk to us about your next project.'); await c.locator('textarea').nth(1).fill('تواصلوا معنا بخصوص مشروعكم القادم.'); await c.locator('select').selectOption('social');
  await p.locator('.card-a:has(.gl-closings) textarea').first().scrollIntoViewIfNeeded(); await p.waitForTimeout(300);
  await snap(p,'232-glossary-closings',{el:'.card-a:has(.gl-closings)',pad:6}); });
 await T('check',async()=>{ const card=p.locator('.card-a',{hasText:'Check a text'}); await card.scrollIntoViewIfNeeded();
  await card.locator('textarea').nth(0).fill('World-class stand building for your next exhibition.'); await card.locator('textarea').nth(1).fill('نقدم بناء الأجنحة لمعرضكم القادم.');
  await card.locator('button',{hasText:'Check'}).click(); await p.waitForTimeout(300); await snap(p,'233-glossary-check',{el:'.card-a:has(.gl-try)',pad:6}); });
 await T('ai window',async()=>{ await open(p,'content','Pages'); await p.waitForTimeout(700);
  const sec=p.locator('.sub-item[data-sec]').nth(1); await sec.locator('.sub-head .t').click(); await p.waitForTimeout(600);
  const tf=sec.locator('.field',{hasText:/^Title|Heading/}).locator('.ai-btn'); await ((await tf.count())?tf.first():sec.locator('.ai-btn').nth(2)).click(); await p.waitForTimeout(600);
  const w=p.locator('.ai-acts button',{hasText:'Write'}); if (await w.count()) await w.first().click(); await p.waitForTimeout(200);
  const br=p.locator('.ai-brief'); if (await br.count()) await br.fill('A line about building exhibition booths');
  await p.locator('.ai-go .btn.primary').click(); await p.waitForTimeout(900); await p.locator('.ai-gloss summary').click(); await p.waitForTimeout(200);
  await snap(p,'234-glossary-ai-window',{el:'.ai-dlg',pad:4,marks:[{sel:'.ai-gloss summary',n:1,pos:'l'}]}); });
 await r.b.close();
})();
