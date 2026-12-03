/* Settings for c27.cjs and c27s.cjs (Shop and wish list): the starter site with eight products named "Sample product …"
   (placeholder scenes for pictures, sample prices only to show the price filter; never real products or prices),
   two sample types, and a Shop page holding all five layouts. Run: npx vite-node c27cfg.mjs, then node c27.cjs / c27s.cjs */
import { STARTER, normalize, SECTION_BLANK } from '../../../src/studio/data.js';
import { TEMPLATES } from '../../../src/studio/blocks.js';
import { PRODUCT_BLANK } from '../../../src/studio/shop.js';
import { writeFileSync } from 'node:fs';
const c = normalize(STARTER);
c.site.languages = 'both';
const T = (id, extra = {}) => { const t = TEMPLATES.find((x) => x.id === id); return { id: 's-' + id, type: t.type, ...SECTION_BLANK[t.type](), ...t.make(), ...extra }; };
c.shop.currency = 'AED';
c.shop.types = [{ id: 't-a', label: { en: 'Sample type A', ar: 'نوع تجريبي أ' } }, { id: 't-b', label: { en: 'Sample type B', ar: 'نوع تجريبي ب' } }, { id: 't-c', label: { en: 'Sample type C', ar: 'نوع تجريبي ج' } }];
const pics = ['m-city', 'm-ocean', 'm-nebula', 'm-ridges', 'm-city-2', 'm-ocean-2', 'm-nebula-2', 'm-ridges-2'];
const ar = ['منتج تجريبي ١', 'منتج تجريبي ٢', 'منتج تجريبي ٣', 'منتج تجريبي ٤', 'منتج تجريبي ٥', 'منتج تجريبي ٦', 'منتج تجريبي ٧', 'منتج تجريبي ٨'];
const price = [[5, 9], [12, 18], [25, ''], [40, 60], ['', ''], [90, 140], [8, 8], [200, 350]];
const moq = [100, 50, '', 25, '', 10, 500, 5];
c.products = pics.map((m, i) => ({ ...PRODUCT_BLANK(), id: 'p-s' + (i + 1),
  title: { en: 'Sample product ' + (i + 1), ar: ar[i] }, text: { en: 'One line about the product. Replace it with your own.', ar: 'سطر واحد عن المنتج. استبدله بما يناسبك.' },
  body: { en: 'Write the full description here: material, sizes, colours, printing options and delivery.\n\n## Options\n\n- First option\n- Second option\n- Third option', ar: 'اكتب الوصف الكامل هنا: الخامة والمقاسات والألوان وخيارات الطباعة والتسليم.\n\n## الخيارات\n\n- الخيار الأول\n- الخيار الثاني\n- الخيار الثالث' },
  type: ['t-a', 't-b', 't-c'][i % 3], priceFrom: price[i][0], priceTo: price[i][1], unit: { en: 'piece', ar: 'قطعة' }, priceNote: i === 4 ? { en: 'On request', ar: 'عند الطلب' } : '', moq: moq[i], sku: 'SMP-0' + (i + 1),
  media: [m, pics[(i + 3) % 8], pics[(i + 5) % 8]], videos: i === 0 ? ['https://www.youtube.com/watch?v=aqz-KE-bpKQ'] : [] }));
const hero = { id: 's-shop-hero', type: 'hero', ...SECTION_BLANK.hero(), eyebrow: { en: 'Shop', ar: 'المتجر' }, title: { en: 'Products', ar: 'المنتجات' }, lede: { en: 'Choose products and quantities, then send us your wish list.', ar: 'اختر المنتجات والكميات ثم أرسل لنا قائمة رغباتك.' }, height: 'compact', media: 'm-ridges' };
c.pages.push({ id: 'shop', title: { en: 'Shop', ar: 'المتجر' }, nav: true, layout: 'cinematic', sections: [hero, T('shop-grid', { id: 's-grid' }), T('shop-strip', { id: 's-strip' })] });
c.pages.push({ id: 'shop-side', title: 'Shop: side filters', nav: false, layout: 'cinematic', sections: [T('shop-side', { id: 's-side' })] });
c.pages.push({ id: 'shop-cards', title: 'Shop: large cards', nav: false, layout: 'cinematic', sections: [T('shop-cards', { id: 's-cards', source: 'pick', picks: ['p-s1', 'p-s4', 'p-s6', 'p-s8'] })] });
c.pages.push({ id: 'shop-compact', title: 'Shop: compact', nav: false, layout: 'cinematic', sections: [T('shop-compact', { id: 's-compact' })] });
writeFileSync(process.env.CFG || 'shop-demo.json', JSON.stringify(c));
console.log('products', c.products.length, 'pages', c.pages.filter((p) => p.id.startsWith('shop')).map((p) => p.id).join(','));
