// One-off: reads Spectrum Systems' public product list (WordPress REST + each page's gallery) into products.json
import { writeFileSync } from 'node:fs';
const UA = 'Mozilla/5.0 (compatible; TheWayOutTel-catalogue/1.0)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url, json) { for (let i = 0; i < 3; i++) { try { const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (r.ok) return json ? await r.json() : await r.text(); if (r.status === 400 || r.status === 404) return null; } catch {} await sleep(1500); } return null; }
const dec = (s) => String(s || '').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16))).replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const text = (h) => dec(String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|tr|h\d|div)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').replace(/\n{2,}/g, '\n').trim();
const all = [];
for (let p = 1; p < 6; p++) { const d = await get(`https://spectrum-sys.uk/wp-json/wp/v2/product?per_page=100&page=${p}&_embed=1`, true); if (!d || !d.length) break; all.push(...d); }
console.log('rest products', all.length);
const out = [];
for (const p of all) {
  const terms = ((p._embedded && p._embedded['wp:term']) || []).flat().filter((t) => t && t.taxonomy === 'product_cat').map((t) => ({ id: t.id, name: dec(t.name), slug: t.slug }));
  const featured = ((p._embedded && p._embedded['wp:featuredmedia']) || []).map((m) => m && m.source_url).filter(Boolean);
  const content = p.content ? p.content.rendered : '';
  const part = text((content.match(/Part Number:([\s\S]*?)<\/h\d>/i) || [])[1]);
  let gallery = [];
  const h = await get(p.link); await sleep(300);
  if (h) { const i = h.indexOf('class="product-gallery"'); if (i > 0) { const seg = h.slice(i, i + 12000); gallery = [...new Set([...seg.matchAll(/data-full="([^"]+)"/g)].map((m) => dec(m[1])))]; if (!gallery.length) gallery = [...new Set([...seg.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => dec(m[1])))]; } }
  const inContent = [...new Set([...content.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => dec(m[1])))];
  out.push({ id: p.id, title: dec(p.title.rendered), url: p.link, slug: p.slug, cats: terms, part, featured, gallery, inContent, text: text(content).slice(0, 2500) });
}
writeFileSync('.github/spectrum/products.json', JSON.stringify(out, null, 1));
console.log('products', out.length, 'with pictures', out.filter((p) => p.gallery.length || p.featured.length).length);
