/* Sign-in page, the top bar and one Library picture open. */
const {mark,snap,base,open,top,T}=require('./shot.cjs');
(async()=>{
 const a=await base({noAuth:true}); const q=a.p;
 await T('signin',async()=>{ await q.waitForTimeout(800); const f=q.locator('form').first();
  await snap(q,'01-signin',{el:'form',pad:40,marks:[{sel:'form input[type=email]',n:1},{sel:'form input[type=password]',n:2},{sel:'form button[type=submit], form button',n:3}]}); });
 await a.b.close();
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 await T('topbar',async()=>{ await snap(p,'03-topbar',{clip:{x:233,y:40,width:1047,height:120},marks:[{t:'New…',n:1,tag:'button',exact:false},{t:'View site',n:2,tag:'button',exact:false},{t:'Outline',n:3,tag:'button',within:'#admTop'},{t:'Live preview',n:4,tag:'button',exact:false},{t:'Preview draft',n:5,tag:'button',exact:false},{t:'Publish',n:6,tag:'button',within:'#admTop'}]}); });
 await T('libitem',async()=>{ await open(p,'media','Library'); await p.waitForTimeout(800);
  await p.locator('#admBody .lib-grid > *').first().click(); await p.waitForTimeout(1200);
  await snap(p,'27-libitem',{clip:{x:0,y:0,width:1280,height:900}}); });
 await r.b.close();
})();
