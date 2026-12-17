/**
 * Supabase connection. The publishable key is public by design: row level
 * security in supabase/migrations decides who may read and change what.
 * Dorma's project is the default; environment variables override it.
 */
const env = import.meta.env;

/** Set VITE_OFFLINE=1 to build the browser-storage-only version. */
const offline = env.VITE_OFFLINE === '1';

export const SUPABASE_URL: string = offline ? '' : env.VITE_SUPABASE_URL || 'https://uhytsroauemdkuanwdoh.supabase.co';
export const SUPABASE_ANON_KEY: string = offline ? '' : env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_16UMrxNPt2ZofQxJ0Z-zvw_7pdzdwWs';

export const online = (): boolean => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

/** Storage bucket for uploaded images and videos (created in 0001_site_config.sql). */
export const MEDIA_BUCKET = 'media';

/**
 * The built-in Dorma logos (dorma-logo.png, dorma-logo-white.png). They live in Supabase Storage, media/brand/, like
 * every other picture; the Supabase workflow uploads public/brand/ there on merge. The copies in public/brand/ stay
 * as a quiet fallback: if Supabase can't be reached (paused, offline build), the picture switches to them.
 */
export const BRAND_FALLBACK: string = `${env.BASE_URL}brand/`;
export const BRAND_BASE: string = SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/brand/` : BRAND_FALLBACK;
/** The GitHub copy of a built-in logo address in Supabase, or "" for any other address. */
export const brandFallback = (url: string): string =>
  BRAND_BASE !== BRAND_FALLBACK && typeof url === 'string' && url.startsWith(BRAND_BASE) ? BRAND_FALLBACK + url.slice(BRAND_BASE.length) : '';

/**
 * Where library files live. For now they are committed to public/library/ in the GitHub repo and
 * served with the site. To move them (for example to a CDN or Supabase Storage), copy the files with
 * the same folder layout and set VITE_LIBRARY_BASE to the new address; saved settings keep working
 * because they store paths relative to this base.
 */
export const LIBRARY_BASE: string = (env.VITE_LIBRARY_BASE || `${env.BASE_URL}library/`).replace(/\/?$/, '/');

/** The GitHub repository that holds the library folder, for the studio's "Add files on GitHub" links. */
export const REPO_URL = 'https://github.com/omarhamad1974/Dorma';
export const REPO_BRANCH = 'main';

/**
 * Which site this page shows. Dorma is the default (no ?site=); every other site made in the studio
 * (Sites and hosting → Other sites) opens at the same address with ?site=<id>, and its studio at ?site=<id>#admin.
 */
export function siteParam(): string {
  try {
    // A site's own address (<Dorma address>/site/<id>/, made by scripts/sites.mjs) names it in its index.html.
    const own = (globalThis as { __DORMA_SITE__?: unknown }).__DORMA_SITE__;
    const v = (typeof own === 'string' && own) || new URLSearchParams(location.search).get('site') || '';
    return /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(v) && !['dorma', 'live', 'draft', 'admin'].includes(v) ? v : '';
  } catch { return ''; }
}

/** True on a site's own address (<Dorma address>/site/<id>/), false at the Dorma address (with or without ?site=)
 *  and on a client's own domain (Client hosting with a chosen site), where the site sits at the root. */
export const ownAddress = (): boolean => {
  const own = (globalThis as { __DORMA_SITE__?: unknown }).__DORMA_SITE__;
  try { return typeof own === 'string' && !!own && location.pathname.includes('/site/' + own + '/'); } catch { return false; }
};
/** The Dorma address (the root of the GitHub Pages site), from here. */
export function rootUrl(): string {
  try {
    const u = new URL(ownAddress() ? '../../' : './', location.href); u.search = ''; u.hash = ''; return u.href;
  } catch { return './'; }
}
