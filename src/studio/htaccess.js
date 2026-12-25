/* Server settings for a site on its own Apache hosting (cPanel and the like): the .htaccess files that
   .github/workflows/deliver.yml adds to the Client hosting ZIP (scripts/htaccess.mjs writes them).
   Pure, so tests/htaccess.test.ts can check them.
   - https only, and one address: www.<host> and <host> go to the address typed in Client hosting.
     Only those two names are touched, so other domains in sub-folders of the same hosting keep working,
     and /.well-known/ stays open on http for the hosting's free SSL (AutoSSL / Let's Encrypt).
   - Browsers always ask for a fresh index.html, static pages and site-data.json, so a new upload shows at once.
   - The build's own files in assets/ have a new name on every change, so they are kept for a year.
   Every rule sits inside <IfModule>, so a hosting without that module ignores it instead of failing. */

/** "https://www.acme.com/shop/" → { host: 'www.acme.com', bare: 'acme.com', www: 'www.acme.com' } or null. */
export function hostsFor(url) {
  let u;
  try { u = new URL(String(url || '')); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return null;
  const host = u.hostname.toLowerCase();
  const bare = host.replace(/^www\./, '');
  return { host, bare, www: 'www.' + bare };
}

const rx = s => s.replace(/[.]/g, '\\.');

/** The .htaccess for the site's own folder, for the address it was built for. */
export function rootHtaccess(url) {
  const h = hostsFor(url);
  if (!h) throw new Error('Not a web address: ' + url);
  const other = h.host === h.www ? h.bare : h.www;
  return [
    '# Made by the Dorma studio (Site care → Client hosting) for ' + 'https://' + h.host + '/',
    '# A new build replaces this file. Safe to remove: the site works without it.',
    '',
    'DirectoryIndex index.html',
    '',
    '<IfModule mod_rewrite.c>',
    '  RewriteEngine On',
    '  # The hosting\'s free SSL checks this folder over http.',
    '  RewriteRule ^\\.well-known/ - [L]',
    '  # ' + other + ' → ' + h.host,
    '  RewriteCond %{HTTP_HOST} ^' + rx(other) + '$ [NC]',
    '  RewriteRule ^ https://' + h.host + '%{REQUEST_URI} [L,R=301]',
    '  # http → https',
    '  RewriteCond %{HTTP_HOST} ^' + rx(h.host) + '$ [NC]',
    '  RewriteCond %{HTTPS} !=on',
    '  RewriteCond %{HTTP:X-Forwarded-Proto} !=https',
    '  RewriteRule ^ https://' + h.host + '%{REQUEST_URI} [L,R=301]',
    '</IfModule>',
    '',
    '<IfModule mod_headers.c>',
    '  # Pages and content: always ask for the newest copy.',
    '  <FilesMatch "\\.(html|json|xml|txt)$">',
    '    Header set Cache-Control "no-cache"',
    '  </FilesMatch>',
    '  # Pictures, fonts and other files kept with the site: one day.',
    '  <FilesMatch "\\.(png|jpe?g|webp|avif|gif|svg|ico|woff2?|mp4|webm|mp3|pdf)$">',
    '    Header set Cache-Control "public, max-age=86400"',
    '  </FilesMatch>',
    '  Header always set X-Content-Type-Options "nosniff"',
    '  Header always set Referrer-Policy "strict-origin-when-cross-origin"',
    '</IfModule>',
    '',
    '<IfModule mod_deflate.c>',
    '  AddOutputFilterByType DEFLATE text/html text/css text/plain text/xml application/javascript application/json application/xml image/svg+xml',
    '</IfModule>',
    ''
  ].join('\n');
}

/** The .htaccess for assets/: the build's own files change name when they change, so keep them a year. */
export function assetsHtaccess() {
  return [
    '# Made by the Dorma studio: these files get a new name on every change.',
    '<IfModule mod_headers.c>',
    '  Header set Cache-Control "public, max-age=31536000, immutable"',
    '</IfModule>',
    ''
  ].join('\n');
}
