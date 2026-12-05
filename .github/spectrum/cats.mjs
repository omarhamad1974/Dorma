// One-off: Spectrum's product category pages (name, link, parent) into cats.json
import { writeFileSync } from 'node:fs';
const r = await fetch('https://spectrum-sys.uk/wp-json/wp/v2/product_cat?per_page=100', { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TheWayOutTel-catalogue/1.0)' } });
const d = await r.json();
writeFileSync('.github/spectrum/cats.json', JSON.stringify(d.map((c) => ({ id: c.id, name: c.name, slug: c.slug, parent: c.parent, count: c.count, link: c.link })), null, 1));
console.log('cats', d.length);
