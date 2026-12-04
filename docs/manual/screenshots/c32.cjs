/* "How your site looks" (style preview in the live preview). Run: node c32.cjs */
const {snap,base,open,T}=require('./shot.cjs');
(async()=>{
 const r=await base({dsf:1,viewport:{width:1600,height:1000}}); const p=r.p; p.setDefaultTimeout(8000);
 await open(p,'design','Global style'); await p.waitForTimeout(600);
 await T('card',async()=>{ await snap(p,'200-look-card',{el:'.look-card',pad:8}); });
 await T('open',async()=>{ await p.click('.look-card .btn'); await p.waitForTimeout(3500);
   const fr=p.frameLocator('.lp-frame'); 
   await snap(p,'201-look-preview',{});
   const f=p.frames().find(x=>x.url().includes('dpreview'));
   console.log('hash', await f.evaluate(()=>location.hash), 'labels', await f.evaluate(()=>[...document.querySelectorAll('.sg-t')].map(e=>e.textContent).join(' | ')));
   console.log('sections', await f.evaluate(()=>[...document.querySelectorAll('main > section, main > div')].map(e=>(e.dataset.type||e.className.split(' ')[0])).join(',')));
 });
 await r.b.close();
})();
