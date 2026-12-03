/* Makes the settings file for c22.cjs / c22s.cjs: the starter site plus a "media-demo" page. Run: npx vite-node c22cfg.mjs, then CFG=media-demo.json node c22.cjs */
import { STARTER, normalize, SECTION_BLANK } from '../../../src/studio/data.js';
import { TEMPLATES } from '../../../src/studio/blocks.js';
import { writeFileSync } from 'node:fs';
const c = normalize(STARTER);
const T = (id, extra={}) => { const t = TEMPLATES.find(x=>x.id===id); return { id:'s-'+id, type:t.type, ...SECTION_BLANK[t.type](), ...t.make(), ...extra }; };
c.site.languages = 'both';
const cover = c.media.find(m=>m.kind!=='video')?.id;
c.pages.push({ id:'media-demo', title:{en:'Media demo',ar:'عرض'}, nav:false, layout:(c.pages[0]||{}).layout, sections:[
  T('services-columns'),
  T('image-third', { title:{en:'Picture one third, text two thirds',ar:'الصورة الثلث والنص الثلثان'}, text:{en:'The new "Picture and text widths" setting: here the picture takes 1/3 of the row.',ar:'إعداد جديد لعرض الصورة والنص: الصورة هنا تأخذ ثلث الصف.'}, media:'m-ridges' }),
  T('image-left', { split:'50', title:'Half and half', media:'m-ocean' }),
  T('photo-medium', { media:'m-nebula', caption:['Image section · Medium (half the page)'] }),
  T('video-head', { url:'https://www.youtube.com/watch?v=aqz-KE-bpKQ', cover:'m-city', caption:['Video section · page width · plays from youtube-nocookie.com'] }),
  T('services-cards'),
  T('services-tiles', { groups: T('services-tiles').groups.map((g,i)=>({...g, media:i?'m-ocean':'m-nebula'})) }),
  { id:'s-div', type:'division', ...SECTION_BLANK.division(), title:'Division with picture 1/3', text:'Division sections get the same setting.', split:'33', items:[{title:'Linked item',text:'',action:{type:'none',target:''}}] },
]});
writeFileSync('process.env.CFG || 'media-demo.json'', JSON.stringify(c));
console.log(c.pages.map(p=>p.id).join(','), c.media.slice(0,8).map(m=>m.id).join(','));
