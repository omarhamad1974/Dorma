/* Moods, palette from a photo or logo, card and button looks (moods.js, photopalette.js). Run: node c62.cjs (dev server on 5174) */
const {base,open}=require('./shot.cjs');
const el=async(p,sel,name,o={})=>{ const l=p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await l.screenshot({path:`shots/${name}.png`,...o}); console.log('shot',name); };
(async()=>{
 const r=await base({dsf:1,viewport:{width:1500,height:1000}}); const p=r.p; p.setDefaultTimeout(10000);
 const errs=[]; p.on('pageerror',e=>{ errs.push(e.message); console.log('PAGEERROR',e.message); }); p.on('console',m=>{ if(m.type()==='error') console.log('CONSOLE',m.text().slice(0,200)); });
 await open(p,'design','Styles'); await p.waitForTimeout(1000);
 console.log('mood tiles',await p.locator('.md-tile').count());
 await el(p,'.card-a:has(.md-grid)','360-moods',{});
 await p.locator('.md-tile',{hasText:'Bold print'}).locator('.btn',{hasText:'Use this mood'}).click(); await p.waitForTimeout(1200);
 console.log('undo bar',await p.locator('.pq-undo').count(), 'display font', await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--display')));
 await el(p,'.pq-undo','361-mood-undo');
 await open(p,'design','Colours'); await p.waitForTimeout(1000);
 await p.locator('.pp-card summary').click(); await p.locator('.pp-card .btn',{hasText:'Use the site logo'}).click(); await p.waitForTimeout(2500);
 console.log('photo colours',await p.locator('.pp-colours li').count(),'photo palettes',await p.locator('.pp-card .pq-tile').count());
 console.log(await p.locator('.pp-colours').innerText().catch(()=>'none'));
 await el(p,'.pp-card','362-photo-palette');
 await open(p,'design','Buttons and flows'); await p.waitForTimeout(800);
 await el(p,'.card-a:has(select)','363-button-look');
 console.log('ERRORS',errs.length);
 await r.b.close();
})();
