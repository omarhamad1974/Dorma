/* The still picture (.webp, see-through) beside each agency 3D model, drawn by the site's own 3D code (turn3dgl.js).
   Run after scripts/agency-models.mjs. A folder name as argument makes a check sheet there instead: every model from six sides. */
import fs from 'fs';
import { createRequire } from 'module';
import { createServer } from 'vite';
const DIR = new URL('../public/library/3d-models/', import.meta.url).pathname, sheet = process.argv[2] || '';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await createServer({ server: { port: 5199 }, logLevel: 'error', appType: 'mpa' }); await server.listen();
const browser = await chromium.launch(), page = await browser.newPage();
page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await page.route('**/__stills', (r) => r.fulfill({ contentType: 'text/html', body: '<body></body>' }));
await page.goto(`${server.resolvedUrls.local[0]}__stills`);
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.glb') && (process.argv[3] ? process.argv[3].split(',').some((w) => x.includes(w)) : x.startsWith('agency-')))) {
  const url = 'data:model/gltf-binary;base64,' + fs.readFileSync(DIR + f).toString('base64');
  const out = await page.evaluate(async ({ url, angles, size }) => {
    const path = '/src/studio/', { scene3d } = await import(/* @vite-ignore */ path + 'turn3dgl.js'), { turn3dSettings } = await import(/* @vite-ignore */ path + 'turn3d.js');
    const sc = await scene3d({ S: turn3dSettings({ kind: 'model', shadow: false, stands: 'made' }), url }); sc.size(size, size);
    const all = document.createElement('canvas'); all.width = size * Math.min(3, angles.length); all.height = size * Math.ceil(angles.length / 3); const g = all.getContext('2d'); if (angles.length > 1) { g.fillStyle = '#e9e6df'; g.fillRect(0, 0, all.width, all.height); }
    angles.forEach((a, i) => { sc.draw({ turn: a, tilt: 10, x: 0, y: 0, k: sc.view().h * .43 }); g.drawImage(sc.canvas, (i % 3) * size, Math.floor(i / 3) * size, size, size); });
    return all.toDataURL('image/webp', .86).split(',')[1];
  }, { url, angles: sheet ? [-28, 0, 40, 90, 180, 220] : [-28], size: sheet ? 420 : 760 });
  fs.writeFileSync(sheet ? `${sheet}/${f}.webp` : DIR + f.replace('.glb', '.webp'), Buffer.from(out, 'base64'));
}
await browser.close(); await server.close();
