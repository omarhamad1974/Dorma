const {mark,snap,base,open,top,T}=require('./shot.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 await open(p,'clients','Presentations');
 await p.locator('#admBody button',{hasText:'New presentation'}).click(); await p.waitForTimeout(1200);
 const card=n=>p.locator('section.card-a',{has:p.locator('h2',{hasText:n})}).first();
 await T('fill',async()=>{
  const cl=card('Client'); await cl.locator('input').nth(0).fill('Example Client'); await cl.locator('input').nth(1).fill('عميل تجريبي');
  const sv=card('Services'); await sv.locator('label',{hasText:'Packaging'}).first().click(); await sv.locator('label',{hasText:'Signage & Displays'}).first().click();
  await card('Link and status').locator('select').first().selectOption({index:0}).catch(()=>{});
  await p.waitForTimeout(1500);
 });
 await T('shots',async()=>{
  await top(p,card('Link and status'),330); await snap(p,'36-prop-link',{main:true,marks:[{t:'Copy link',n:1,tag:'button',exact:false},{t:'PDF (English)',n:2,tag:'a,button',exact:false},{sel:'section.card-a select',n:3}]});
  await top(p,card('Brief'),150); await snap(p,'37-prop-brief',{main:true,marks:[{t:'Use template',n:1,tag:'button'},{t:'[client name]',n:2,tag:'button'}]});
  await top(p,card('Services'),150); await snap(p,'38-prop-services',{main:true});
  await top(p,card('Signature'),150); await snap(p,'39-prop-signature',{main:true});
  await top(p,card('References'),330); await snap(p,'38b-prop-refs',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'section.card-a select',n:1,within:'#admBody'},{t:'Add group',n:2,tag:'button',exact:false},{t:'Empty group',n:3,tag:'button',exact:false}]});
  await top(p,card('Financial proposal'),330); await snap(p,'38c-prop-financial',{clip:{x:0,y:0,width:1280,height:900},marks:[{t:'Upload PDF',n:1,tag:'button',exact:false}]});
  await top(p,p.locator('#admBody button',{hasText:'New presentation'}),190);
  await p.locator('#admBody button',{hasText:'Templates and signature'}).click(); await p.waitForTimeout(1000);
  await snap(p,'40-prop-templates',{main:true});
  await p.locator('#admBody button',{hasText:'Reference groups'}).click(); await p.waitForTimeout(800);
  await p.locator('#admBody button',{hasText:'New reference group'}).click(); await p.waitForTimeout(1000);
  const gi=p.locator('#admBody .cols input[type=text]'); await gi.nth(0).fill('Digital Printing References'); await gi.nth(1).fill('Digital Printing References').catch(()=>{}); await p.waitForTimeout(600);
  await p.evaluate(()=>scrollTo(0,0)); await snap(p,'40b-ref-groups',{clip:{x:0,y:0,width:1280,height:900},marks:[{t:'New reference group',n:1,tag:'button',exact:false},{t:'Add from',n:2,tag:'button',exact:false},{t:'Add video link',n:3,tag:'button',exact:false}]});
 });
 const slug=await p.evaluate(()=>{const i=[...document.querySelectorAll('input')].find(x=>/client/i.test(x.value)&&x.value.includes('-')); return i?i.value:null});
 console.log('slug',slug);
 const DB=require('./mock.cjs').DB; console.log('props',DB.proposals.length, DB.proposals[0]&&DB.proposals[0].slug, DB.proposals[0]&&DB.proposals[0].status);
 const s=DB.proposals[0]&&DB.proposals[0].slug;
 if(s){ const q=await r.ctx.newPage(); await q.setViewportSize({width:1280,height:900});
   await q.goto('http://localhost:5174/#for/'+s); await q.waitForTimeout(4000); await q.screenshot({path:'shots/41-prop-site.png'});
   await q.goto('http://localhost:5174/#for/'+s+'/pdf/en'); await q.waitForTimeout(3500); await q.screenshot({path:'shots/42-prop-pdf.png'}); }
 await r.b.close();
})();
