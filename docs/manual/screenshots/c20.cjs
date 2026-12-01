/* Price offers: New price offer (who it's for), the Price offer card with items, totals, validity, terms and notes,
   Offer settings, and what the client sees: the online offer (computer, phone, Arabic) and the printable PDF.
   The client and all amounts are samples for the manual. */
const {snap,base,open,top,T}=require('./shot.cjs');
const {DB}=require('./mock.cjs');
DB.clients=[{id:'c-sample',kind:'client',status:'active',name:'Sample Trading Co.',data:{name:{ar:'شركة تجريبية للتجارة'},logo:{id:'',src:'',bg:'white'}},created_at:new Date().toISOString()}];
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const vp=(name,marks)=>snap(p,name,{marks,clip:{x:0,y:0,width:1280,height:900}});
 await T('quick',async()=>{
  await open(p,'clients','Presentations'); await p.waitForTimeout(900);
  await p.locator('#admBody button',{hasText:'New price offer'}).first().click(); await p.waitForTimeout(600);
  await p.selectOption('#of-client','c-sample'); await p.waitForTimeout(200);
  await vp('120-offer-new',[{t:'New price offer',n:1,tag:'button',exact:false},{t:'An existing client or lead',n:2,tag:'button'},{t:'A new client',n:3,tag:'button'},{t:'General (no client name)',n:4,tag:'button'},{t:'Create the offer',n:5,tag:'button',exact:false}]);
  await p.locator('#admBody button',{hasText:'Create the offer'}).click(); await p.waitForTimeout(1500);
 });
 await T('items',async()=>{
  const cardL=p.locator('#admBody section.card-a',{has:p.locator('h2',{hasText:'Price offer'})}).first();
  const fill=async(i,desc,qty,unit)=>{ const li=cardL.locator('.of-line').nth(i);
    await li.locator('textarea').first().fill(desc); 
    const nums=li.locator('input[type=number]'); await nums.nth(0).fill(String(qty)); await nums.nth(1).fill(String(unit)); };
  await fill(0,'Roll-up banner\n85 × 200 cm, printed on blockout, with bag',4,1850);
  await cardL.locator('button',{hasText:'Add item'}).click(); await p.waitForTimeout(400);
  await fill(1,'Shop sign\nBacklit acrylic letters, 3 m wide, fitted',1,42000);
  await cardL.locator('button',{hasText:'Add item'}).click(); await p.waitForTimeout(400);
  await fill(2,'Flyers A5\nDouble-sided, 170 g matt',2000,3.5);
  // pictures from the Library for the first two items
  for (const i of [0,1]) { const li=cardL.locator('.of-line').nth(i);
    await li.locator('button',{hasText:'Add pictures from the Library'}).click(); await p.waitForTimeout(700);
    const tiles=li.locator('.media-pick button'); const allBtn=li.locator('.media-pick-use button',{hasText:'All'}); if (await allBtn.count()) { await allBtn.first().click(); await p.waitForTimeout(300); }
    await tiles.nth(i*2).click(); if (i===0) await tiles.nth(1).click(); await li.locator('.mp-foot button',{hasText:'Add'}).click(); await p.waitForTimeout(500); }
  const terms=cardL.locator('.of-preset').nth(0).locator('textarea').first(); await terms.fill('50% with the order, 50% on delivery.');
  await cardL.locator('.of-preset').nth(0).locator('button',{hasText:'Save as a preset'}).click(); await p.waitForTimeout(300);
  await cardL.locator('.of-preset').nth(1).locator('textarea').first().fill('Prices include design and installation in Cairo.');
  await p.waitForTimeout(900);
  await top(p,cardL,150); await vp('121-offer-settings',[{t:'OFFER DATE',n:1,tag:'label'},{t:'VALID FOR (DAYS, 0 = NOT SHOWN)',n:2,tag:'label'},{t:'VAT RATE (%)',n:3,tag:'label'}]);
  await top(p,cardL.locator('.of-line').first(),150); await vp('122-offer-items',[{t:'Add pictures from the Library',n:1,tag:'button',exact:false},{t:'Upload pictures',n:2,tag:'button',exact:false},{sel:'.of-ltot',n:3,pos:'l'}]);
  await top(p,cardL.locator('.of-totals'),300); await vp('123-offer-totals',[{sel:'.of-totals',n:1,pos:'l'},{t:'Save as a preset',n:2,tag:'button'}]);
  await top(p,cardL.locator('.of-go'),500); await vp('124-offer-send',[{t:'Make it live and copy the link',n:1,tag:'button',exact:false},{t:'PDF (English)',n:2,tag:'a',exact:false}]);
  await cardL.locator('.of-go button').first().click(); await p.waitForTimeout(1500);
 });
 await T('kit',async()=>{
  await p.evaluate(()=>scrollTo(0,0)); await p.locator('#admBody .pr-view button',{hasText:'Offer settings'}).click(); await p.waitForTimeout(800);
  await vp('125-offer-kit',[{t:'OFFER NUMBERS START WITH (EMPTY = NO NUMBERS)',n:1,tag:'label'},{t:'New preset',n:2,tag:'button',exact:false}]);
 });
 const slug=DB.proposals[0]&&DB.proposals[0].slug; console.log('slug',slug,'status',DB.proposals[0]&&DB.proposals[0].status, 'lines', DB.proposals[0]&&DB.proposals[0].data.price.lines.length);
 const site=async(name,{vw=1280,vh=900,hash,scroll='.pr-price',full=false,lang}={})=>{
  const pg=await r.ctx.newPage(); pg.on('pageerror',e=>errs.push(name+': '+e.message)); await pg.setViewportSize({width:vw,height:vh});
  if (lang) await pg.addInitScript(l=>{try{localStorage.setItem('dorma.lang',l)}catch{}},lang);
  await pg.goto('http://localhost:5174/#'+hash); await pg.waitForTimeout(3500);
  if (scroll) { await pg.evaluate(s=>{ const e=document.querySelector(s); if(e) scrollTo(0,e.getBoundingClientRect().top+scrollY-70); },scroll); await pg.waitForTimeout(2200); }
  await pg.screenshot({path:'shots/'+name+'.png',fullPage:full}); console.log('shot',name); return pg; };
 await T('site',async()=>{
  await site('126-offer-site',{hash:'for/'+slug});
  await site('127-offer-phone',{hash:'for/'+slug,vw:390,vh:844});
  await site('128-offer-site-ar',{hash:'for/'+slug,lang:'ar'});
  const pdf=await site('129-offer-pdf',{hash:'for/'+slug+'/pdf/en',scroll:'',full:true});
  await pdf.emulateMedia({media:'print'}); await pdf.pdf({path:'shots/offer-en.pdf',format:'A4',printBackground:true}); console.log('pdf en');
  const pdfa=await site('130-offer-pdf-ar',{hash:'for/'+slug+'/pdf/ar',scroll:'',full:true});
  await pdfa.pdf({path:'shots/offer-ar.pdf',format:'A4',printBackground:true});
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
