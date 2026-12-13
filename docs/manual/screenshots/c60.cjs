/* Fill missing content: the button, the style window, the list, the check step and the result (mock AI answers). */
const {open}=require('./mock.cjs');
const {base}=require('./shot.cjs');
const OUT=process.env.OUT||'/tmp/shots';
(async()=>{
  const {b,ctx,p}=await base({dsf:1});
  const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
  await ctx.route('**/functions/v1/ai-write',async route=>{
    const r=route.request(); if(r.method()==='OPTIONS') return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},body:'{}'});
    const bd=JSON.parse(r.postData()||'{}'); let out;
    if(bd.action==='status') out={ok:true,ready:true,providers:{gemini:true},used:3,limit:150};
    else if(bd.action==='writeBatch') out={ok:true,used:4,limit:150,items:Object.fromEntries(bd.items.map(it=>[it.id,it.ar?'Fabrication in our own workshop':it.kind==='text'?'Built for your next event':'We plan, design and build it with you, from the first sketch to setup on site. [To be supplied by Dorma]']))};
    else if(bd.action==='translateBatch') out={ok:true,used:5,limit:150,items:Object.fromEntries(bd.items.map(it=>[it.id,'نص عربي تجريبي لهذا المربع']))};
    else out={ok:false,code:'x'};
    route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(out)});
  });
  await open(p,'content','Pages'); await p.waitForTimeout(1200);
  const card=p.locator('.card-a:has(.fm-card)').first(); await card.scrollIntoViewIfNeeded(); await card.screenshot({path:OUT+'/fm-0-card.png'});
  await p.locator('.fm-card .fm-btn').click(); await p.waitForTimeout(800);
  await p.locator('.fm').screenshot({path:OUT+'/fm-1-style.png'});
  await p.getByText('Next: see what will be filled').click(); await p.waitForTimeout(700);
  await p.locator('.fm').screenshot({path:OUT+'/fm-2-list.png'});
  await p.locator('.fm .btn.primary').click(); await p.waitForTimeout(25000);
  await p.locator('.fm').screenshot({path:OUT+'/fm-3-check.png'});
  await p.locator('.fm .btn.primary').click(); await p.waitForTimeout(1500);
  await p.locator('.fm').screenshot({path:OUT+'/fm-4-done.png'});
  console.log('errors',errs); await b.close();
})();
