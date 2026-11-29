/* New in the 29 Nov 2026 edition: Team, Clients, Video maker, Post pictures, news scheduling,
   Library categories, Main and Advanced, the you-are-here trail, Start and What changed. */
const {mark,snap,base,open,top,T}=require('./shot.cjs');
(async()=>{
 const r=await base(); const p=r.p; p.setDefaultTimeout(8000);
 const vp=async(name,marks)=>snap(p,name,{marks,clip:{x:0,y:0,width:1280,height:900}});
 // ---- Team
 await T('team',async()=>{
  await open(p,'team','People'); await p.waitForTimeout(800);
  await vp('50-team-people',[{sel:'#admBody select',n:1},{t:'New password',n:2,tag:'button',nth:1},{t:'Add a person',n:3,tag:'h2,h3,span,b',exact:false},{t:'Add to the team',n:4,tag:'button',exact:false}]);
  await open(p,'team','Roles'); await p.waitForTimeout(800);
  await snap(p,'51-team-roles',{clip:{x:233,y:240,width:1047,height:660},marks:[{t:'Content editor',n:1,tag:'button',exact:false},{t:'New role',n:2,tag:'button',exact:false},{sel:'.tm-ph',n:3,pos:'tl'}]});
  await open(p,'team','Change log'); await p.waitForTimeout(800);
  await vp('52-changelog',[{t:'Review and publish',n:1,tag:'button'},{t:'Undo',n:2,tag:'button'}]);
 });
 // ---- Clients
 await T('clients',async()=>{
  await open(p,'clients','Clients and leads'); await p.waitForTimeout(600);
  await p.locator('#admBody button',{hasText:'New client'}).first().click(); await p.waitForTimeout(1200);
  const ins=p.locator('#admBody .cols input[type=text]'); await ins.nth(0).fill('Example Trading'); await ins.nth(1).fill('مثال للتجارة').catch(()=>{});
  await p.waitForTimeout(800); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300);
  await vp('53-client',[{t:'New client',n:1,tag:'button',exact:false},{t:'New lead',n:2,tag:'button',exact:false},{t:'Clients (1)',n:3,tag:'button',exact:false}]);
  const signs=p.locator('section.card-a',{has:p.locator('h2',{hasText:'Sign-ins'})}).first();
  const pres=p.locator('section.card-a',{has:p.locator('h2',{hasText:'Presentations'})}).first();
  await top(p,pres,330); await vp('55-client-pres',[{t:'New presentation for them',n:1,tag:'button',exact:false},{t:'Add sign-in',n:2,tag:'button',exact:false},{t:'Another password',n:3,tag:'button',exact:false}]);
 });
 // ---- Video maker
 await T('video',async()=>{
  await open(p,'social','Video maker'); await p.waitForTimeout(800);
  await p.locator('#admBody button',{hasText:'Add services'}).click(); await p.waitForTimeout(500);
  const boxes=p.locator('.mk-src input[type=checkbox]'); for(let i=0;i<4;i++){ await boxes.nth(i).check(); await p.waitForTimeout(300); }
  await p.locator('.mk-add-bar button',{hasText:'Done'}).click(); await p.waitForTimeout(1500);
  await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300);
  await p.locator('.mk-right button',{hasText:'Play'}).first().click(); await p.waitForTimeout(3200); await p.locator('.mk-right button',{hasText:'Pause'}).first().click().catch(()=>{}); await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(500);
  await vp('56-video',[{t:'1. Services',n:1,tag:'span,h2',exact:false},{sel:'.mk-row button, .mk-slide button',n:2}]);
  const look=p.locator('section.card-a',{has:p.locator('h2',{hasText:'2. Look'})}).first();
  await top(p,look,330); await vp('57-video-look',[{t:'Vertical 9:16',n:1,tag:'button',exact:false},{sel:'#admBody select',n:2,nth:0},{sel:'#admBody select',n:3,nth:1}]);
  const mv=p.locator('section.card-a',{has:p.locator('h2',{hasText:'7. Make the video'})}).first();
  await top(p,mv,300); await vp('58-video-make',[{t:'Make the video',n:1,tag:'button',exact:false}]);
 });
 // ---- Post pictures
 await T('postpics',async()=>{
  await open(p,'social','Post pictures'); await p.waitForTimeout(800);
  await p.locator('#admBody button',{hasText:'Pick from the site'}).click(); await p.waitForTimeout(500);
  await p.locator('.mk-src button.mk-src-row').nth(2).click(); await p.waitForTimeout(2500);
  await p.evaluate(()=>scrollTo(0,0)); await p.waitForTimeout(300);
  await vp('59-postpics',[{t:'Pick something else',n:1,tag:'button'},{t:'LinkedIn',n:2,tag:'h2,span,b',nth:0},{sel:'select',n:3,within:'#admBody .mk-net, #admBody',nth:2},{t:'Save to the Library and archive',n:4,tag:'button',nth:0}]);
 });
 // ---- Blog scheduling
 await T('blog',async()=>{
  await open(p,'content','Blog'); await p.waitForTimeout(800);
  const w=p.locator('section.card-a',{has:p.locator('h2',{hasText:'When it shows'})}).first();
  await top(p,w,330); await vp('60-blog-when',[{sel:'#admBody input[type=datetime-local]',n:1,nth:0},{sel:'#admBody input[type=datetime-local]',n:2,nth:1},{t:'Plan a social post for that day',n:3,tag:'button',exact:false}]);
 });
 // ---- Library categories
 await T('libcats',async()=>{
  await open(p,'media','Library'); await p.waitForTimeout(900);
  await p.locator('button.cat-edit').first().click(); await p.waitForTimeout(900);
  const c=p.locator('section.card-a',{has:p.locator('h2',{hasText:'Edit categories'})}).first();
  await top(p,c,330); await snap(p,'61-lib-categories',{clip:{x:0,y:0,width:1280,height:900},marks:[{sel:'button.cat-edit',n:1},{t:'Add category',n:2,tag:'button',exact:false},{t:'Shown',n:3,tag:'button',exact:false,pos:'l'}]});
 });
 // ---- Main and Advanced
 await T('advanced',async()=>{
  await open(p,'design','Global style'); await p.waitForTimeout(900);
  const d=p.locator('details.adv, details[class*=adv]').first();
  await top(p,d,520); await d.locator('summary').first().click().catch(()=>{}); await p.waitForTimeout(500);
  await vp('62-advanced',[{sel:'details[class*=adv] > summary',n:1},{t:'Advanced',n:2,tag:'button'}]);
 });
 // ---- Trail, Start, What changed
 await T('trail',async()=>{
  await open(p,'content','Pages'); await p.waitForTimeout(800);
  const t=p.locator('#admBody input[type=text]').nth(1); const v=await t.inputValue(); await t.fill(v+' '); await p.waitForTimeout(1500);
  await p.evaluate(()=>scrollTo(0,0));
  await snap(p,'63-trail',{clip:{x:233,y:0,width:1047,height:150},marks:[{sel:'.wf-crumbs button',n:1,nth:0},{sel:'.wf-crumbs button',n:2,nth:2},{sel:'.wf-pin',n:3},{sel:'.wf-diff',n:4}]});
  await p.locator('.wf-diff').first().click(); await p.waitForTimeout(900);
  await vp('64-whatchanged',[]);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.locator('.wf-crumbs button').first().click(); await p.waitForTimeout(900);
  await vp('65-start',[]);
  await t.fill(v); await p.waitForTimeout(800);
 });
 await r.b.close();
})();
