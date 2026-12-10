/* Design tabs, one per topic (Styles … Motion), with "places use their own · Show" (overrides.js). */
const {snap,base,T}=require('./shot.cjs');
const TABS=[['style','Styles'],['theme','Colours'],['text','Text'],['iconLook','Icons'],['buttons','Buttons and flows'],['pictures','Pictures'],['layout','Spacing and layout'],['headerMenu','Header and menu'],['motion','Motion']];
(async()=>{
 const r=await base({viewport:{width:1280,height:1000}}); const p=r.p; p.setDefaultTimeout(9000);
 const errs=[]; p.on('pageerror',e=>errs.push(e.stack));
 await p.evaluate(async()=>{
  const {Store}=await import('/src/studio/store.ts'); const B=await import('/src/studio/blocks.js'); const D=Store.draft;
  const home=D.pages.find(x=>x.id===(D.site.homePage||'home'))||D.pages[0];
  const sec={...B.sectionFromTemplate('services-columns'),id:'s-svc-demo',itemIconColor:'#ed0677'}; home.sections.splice(1,0,sec);
  const ids=new Set(); sec.groups.forEach(g=>g.items.forEach(it=>{ const t=it.action&&it.action.target; if(t) ids.add(String(t).split('/')[0]); }));
  ids.forEach(id=>{ let pg=D.pages.find(x=>x.id===id); if(!pg){ pg={id,title:{en:id},sections:[],nav:false}; D.pages.push(pg); } pg.service={on:true,icon:'i-pen',color:''}; });
  D.pages.find(x=>x.service).service.color='#16b673'; D.theme.iconColor='#ffcb08';
 });
 for (const [k,l] of TABS) await T(k,async()=>{
  await p.evaluate(async(k)=>{ const A=await import('/src/studio/admin.js'); A.openPanel(k); },k); await p.waitForTimeout(900);
  const n=await p.locator('#admBody .card-a, #admBody .card').count();
  const tab=await p.locator('#admSub .tabs button.on, #admSub .tabs [aria-selected="true"]').first().innerText().catch(()=>'?');
  console.log(k,'cards:',n,'tab:',tab.trim(),'hints:',await p.locator('#admBody .ov-hint').count());
  await snap(p,'310-design-'+k,{main:true,y0:0,h:1000});
 });
 await T('show',async()=>{ await p.evaluate(async()=>{ const A=await import('/src/studio/admin.js'); A.openPanel('iconLook'); }); await p.waitForTimeout(800);
  await p.locator('#admBody .ov-hint summary').first().click(); await p.waitForTimeout(300);
  await snap(p,'311-icons-places',{main:true,y0:0,h:1000});
  await p.locator('#admBody .ov-hint .ov-list button').nth(1).click(); await p.waitForTimeout(900);
  console.log('Go there ->', await p.locator('#admSub .tabs button.on').first().innerText().catch(()=>'?'));
 });
 console.log('page errors:',errs.length?errs:'none');
 await r.b.close();
})();
