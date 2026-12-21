/* How long a Publish takes, and how big the site data is (Site basics → Google and sharing → "How long Publish takes").
   Pure helpers, no DOM: the timings are taken in store.ts publishDraft and shown by seopanel.js and the Published message. */

/** "850 ms", "2.4 s", "1 min 5 s" */
export function secs(ms) {
  const n = Math.max(0, Math.round(+ms || 0));
  if (n < 1000) return n + ' ms';
  if (n < 60000) return (Math.round(n / 100) / 10) + ' s';
  return Math.floor(n / 60000) + ' min ' + Math.round((n % 60000) / 1000) + ' s';
}
/** "420 KB", "1.3 MB" */
export function size(bytes) {
  const b = Math.max(0, +bytes || 0);
  return b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (Math.round(b / 104857.6) / 10) + ' MB';
}
/** The size of the site data as it would be stored (UTF-8). */
export function dataBytes(cfg) {
  try { const s = JSON.stringify(cfg); return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : s.length; } catch { return 0; }
}
/** One record: { at, bytes, checkMs, saveMs, liveMs, totalMs, rebuildMs? }. Keeps the newest `keep`. */
export function addRecord(list, rec, keep = 10) { return [...(Array.isArray(list) ? list : []), rec].slice(-keep); }
/** The line for the toast after Publish. */
export function doneLine(rec) { return rec ? 'Went live in ' + secs(rec.totalMs) + '.' : ''; }
/** Lines for the studio: what the last Publish did, and a hint when the data is large or Publish is often slow. */
export function summary(list) {
  const L = (Array.isArray(list) ? list : []).filter((r) => r && r.totalMs >= 0);
  if (!L.length) return { lines: [], advice: '' };
  const r = L[L.length - 1], lines = [];
  lines.push('Last Publish: ' + secs(r.totalMs) + ' to go live (check ' + secs(r.checkMs) + ', save ' + secs(r.saveMs) + ', go live ' + secs(r.liveMs) + ')' + (r.rebuildMs != null ? '; asking for the site rebuild ' + secs(r.rebuildMs) : '') + '. Site data: ' + size(r.bytes) + '.');
  if (L.length > 1) lines.push('Last ' + L.length + ' Publishes: ' + secs(L.reduce((a, x) => a + x.totalMs, 0) / L.length) + ' on average, slowest ' + secs(Math.max(...L.map((x) => x.totalMs))) + '.');
  const big = r.bytes > 1.5 * 1048576, slow = L.length >= 3 && L.filter((x) => x.totalMs > 15000).length >= Math.ceil(L.length / 2);
  const advice = big ? 'The site data is over 1.5 MB. Splitting it into smaller files would now help.' : slow ? 'Publishing is often slow although the data is not large, so the wait is most likely the connection or the Supabase plan, not the file size.' : 'The data is small and Publish is quick, so splitting the file would not help.';
  return { lines, advice };
}
