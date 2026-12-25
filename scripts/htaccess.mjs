/* Adds the server settings (.htaccess) to a built site for its own hosting.
   Used by .github/workflows/deliver.yml:  npx vite-node scripts/htaccess.mjs <site address> <dist folder>
   Rules: src/studio/htaccess.js */
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rootHtaccess, assetsHtaccess } from '../src/studio/htaccess.js';

const [url, dir = 'dist'] = process.argv.slice(2);
writeFileSync(join(dir, '.htaccess'), rootHtaccess(url));
if (existsSync(join(dir, 'assets'))) writeFileSync(join(dir, 'assets', '.htaccess'), assetsHtaccess());
console.log('Server settings (.htaccess) added for ' + url);
