// One-off: reads Spectrum Systems' public product pages into .github/spectrum/products.json
import { writeFileSync } from 'node:fs';
const UA = 'Mozilla/5.0 (compatible; TheWayOutTel-catalogue/1.0)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) { for (let i = 0; i < 3; i++) { try { const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (r.ok) return await r.text(); if (r.status === 404) return null; } catch {} await sleep(1500); } return null; }
const dec = (s) => String(s || '').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const text = (h) => dec(String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|tr|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim();
const MAIN = ['cabinet', 'copper-networking-systems', 'fiber-optic-system', 'networking'];
const urls = new Set(), cats = new Set(MAIN.map((c) => 'https://spectrum-sys.uk/product-category/' + c + '/'));
const seenCat = new Set();
// crawl category pages (and their sub-category links and pages)
while ([...cats].some((c) => !seenCat.has(c))) {
  const c = [...cats].find((x) => !seenCat.has(x)); seenCat.add(c);
  for (let p = 1; p < 15; p++) {
    const u = p === 1 ? c : c + 'page/' + p + '/'; const h = await get(u); if (!h) break;
    let n = 0;
    for (const m of h.matchAll(/href="(https:\/\/spectrum-sys\.uk\/product\/[^"#?]+)"/g)) { const v = m[1].replace(/\/?$/, '/'); if (!urls.has(v)) n++; urls.add(v); }
    for (const m of h.matchAll(/href="(https:\/\/spectrum-sys\.uk\/product-category\/[^"#?]+)"/g)) { const v = m[1].replace(/\/page\/\d+\/?$/, '/').replace(/\/?$/, '/'); if (MAIN.some((x) => v.includes('/product-category/' + x + '/'))) cats.add(v); }
    if (!/class="next page-numbers"/.test(h)) break;
    await sleep(400);
  }
}
console.log('categories', seenCat.size, 'product urls', urls.size);
const out = [];
for (const url of urls) {
  const h = await get(url); await sleep(400); if (!h) { out.push({ url, error: 'no page' }); continue; }
  const title = text((h.match(/<h1[^>]*product_title[^>]*>([\s\S]*?)<\/h1>/) || [])[1]);
  const imgs = [...new Set([...h.matchAll(/data-large_image="([^"]+)"/g)].map((m) => dec(m[1])))];
  if (!imgs.length) { const og = h.match(/<meta property="og:image" content="([^"]+)"/); if (og) imgs.push(dec(og[1])); }
  const postedIn = (h.match(/<span class="posted_in">([\s\S]*?)<\/span>/) || [])[1] || '';
  const catLinks = [...postedIn.matchAll(/product-category\/([^"]+?)\/?"[^>]*>([^<]+)</g)].map((m) => ({ path: m[1], name: dec(m[2]) }));
  const crumbs = text((h.match(/<nav[^>]*woocommerce-breadcrumb[^>]*>([\s\S]*?)<\/nav>/) || [])[1]);
  const sku = text((h.match(/<span class="sku">([\s\S]*?)<\/span>/) || [])[1]);
  const short = text((h.match(/woocommerce-product-details__short-description">([\s\S]*?)<\/div>/) || [])[1]);
  const desc = text((h.match(/id="tab-description"[^>]*>([\s\S]*?)<\/div>/) || [])[1]).slice(0, 3000);
  const attrs = [...((h.match(/<table[^>]*shop_attributes[\s\S]*?<\/table>/) || [''])[0]).matchAll(/<th[^>]*>([\s\S]*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => [text(m[1]), text(m[2])]);
  out.push({ url, title, sku, crumbs, cats: catLinks, images: imgs, short, desc, attrs });
}
writeFileSync('.github/spectrum/products.json', JSON.stringify(out, null, 1));
console.log('products', out.length, 'with images', out.filter((p) => p.images && p.images.length).length, 'images', out.reduce((n, p) => n + ((p.images || []).length), 0));
