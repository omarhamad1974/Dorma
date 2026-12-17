import { defineConfig } from 'vite';

/* Which studio this build is. On GitHub it is the commit, so the scheduled rebuilds of the same code keep it;
   the studio compares it with version.json on the server and offers a reload when a newer one is out (studiofresh.js). */
const BUILD_ID = (process.env.GITHUB_SHA || '').slice(0, 12) || 'dev';

// Relative base so the build works on GitHub Pages under any repository name, or on any static host.
export default defineConfig({
  base: './',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [{
    name: 'dorma-version-json',
    apply: 'build',
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD_ID, at: new Date().toISOString() }) }); },
  }],
  test: { environment: 'node' },
} as never);
