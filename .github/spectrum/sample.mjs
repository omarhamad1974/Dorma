import { writeFileSync } from 'node:fs';
const UA = 'Mozilla/5.0 (compatible; TheWayOutTel-catalogue/1.0)';
const urls = ['https://spectrum-sys.uk/product/22u-interline-cabinet-600-x-600mm-with-1-pdu-8-outlet-brackets-and-2-fan-1-shelf/'];
const list = JSON.parse((await import('node:fs')).readFileSync('.github/spectrum/products.json', 'utf8')).map((p) => p.url);
urls.push(list.find((u) => /patch-cord|lc/i.test(u)) || list[50]);
let i = 0; for (const u of urls) { const r = await fetch(u, { headers: { 'User-Agent': UA } }); writeFileSync('.github/spectrum/sample-' + (i++) + '.html', await r.text()); }
for (const p of ['wp-json/wp/v2/product?per_page=3&_embed=1', 'wp-json/wc/v3/products?per_page=2', 'wp-json/']) { const r = await fetch('https://spectrum-sys.uk/' + p, { headers: { 'User-Agent': UA } }); writeFileSync('.github/spectrum/api-' + p.split('?')[0].replace(/\W+/g, '_') + '.txt', r.status + '\n' + (await r.text()).slice(0, 60000)); }
