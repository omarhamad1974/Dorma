/* Makes the settings file for c25.cjs / c25s.cjs: the starter site plus a "templates-demo" page made of the new templates
   and a ready-made Service detail modal. Run: npx vite-node c25cfg.mjs, then CFG=templates-demo.json node c25s.cjs */
import { STARTER, normalize, SECTION_BLANK } from '../../../src/studio/data.js';
import { TEMPLATES, modalTemplateSections } from '../../../src/studio/blocks.js';
import { writeFileSync } from 'node:fs';
const c = normalize(STARTER);
const T = (id, extra={}) => { const t = TEMPLATES.find(x=>x.id===id); return { id:'s-'+id, type:t.type, ...SECTION_BLANK[t.type](), ...t.make(), ...extra }; };
c.site.languages = 'both';
const pics = ['m-ridges','m-ocean','m-nebula','m-city'];
/* two sample pictures for Before and after (made for the manual; put them in public/library/zz-shots/ while shooting) */
c.media.push({ id:'m-shot-before', kind:'image', label:'Before', path:'zz-shots/before.jpg', category:'content', tags:[], alt:'' }, { id:'m-shot-after', kind:'image', label:'After', path:'zz-shots/after.jpg', category:'content', tags:[], alt:'' });
const withPics = (s) => ({ ...s, items: s.items.map((it,i)=>({ ...it, media: ['m-shot-before','m-shot-after'][i] || pics[i%pics.length] })) });
c.pages.push({ id:'templates-demo', title:{en:'Templates demo',ar:'عرض القوالب'}, nav:false, layout:(c.pages[0]||{}).layout, sections:[
  T('hero-page', { media:'m-city', button:{label:{en:'Open the service pop-up',ar:'افتح نافذة الخدمة'},action:{type:'modal',target:'md-tpl-service'}} }),
  T('about-statement'),
  T('service-detail', { media:'m-ridges' }),
  T('service-features'),
  T('steps-print'),
  withPics(T('before-after')),
  T('packages-3'),
  T('offer-band'),
  T('story'),
  T('team-round'),
  T('quotes-3'),
  T('stats-since'),
  T('faq-print'),
  T('cta-quote'),
]});
c.modals.push({ id:'md-tpl-service', name:'Service detail (modal)', type:5, kicker:'', title:'', text:'', media:[], caption:[], flowId:'', more:{label:'',action:{type:'none',target:''}},
  sections: modalTemplateSections('mt-service').map((s,i)=>i===0?{...s,media:'m-ocean'}:s) });
writeFileSync(process.env.CFG || 'templates-demo.json', JSON.stringify(c));
console.log('ok', c.pages.length, c.modals.length);
