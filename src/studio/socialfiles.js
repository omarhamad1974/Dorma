/* Social files: what Social makes (videos, post pictures, carousel pictures and PDFs) is saved in the Library,
   but it is not for the website. These files stay out of the main Library view, every picture picker and the
   automatic pictures, until the editor asks for them ("Show social files") or opens the social category on purpose.
   Nothing is moved or deleted: they still list under Social → Saved. Pure: no DOM, so tests can import it. */
import { catFamily } from './libcats';

/** The Library category Social saves into by default, and the label Social puts on every file it saves. */
export const SOCIAL_CAT = 'social-media';
export const SOCIAL_TAG = 'social';

/** Category ids that count as "the social category": social-media and everything under it. */
export function socialCats(cfg) {
  const has = (cfg && Array.isArray(cfg.categories) ? cfg.categories : []).some((c) => c && c.id === SOCIAL_CAT);
  return new Set(has ? catFamily(cfg, SOCIAL_CAT) : [SOCIAL_CAT]);
}

/** True for a file Social made: labelled "social" (music excepted: it is picked for videos and lives in Music),
    or kept in the social category. */
export function isSocialFile(m, fam) {
  if (!m || typeof m !== 'object') return false;
  const tagged = m.kind !== 'audio' && (Array.isArray(m.tags) ? m.tags : []).some((t) => String(t || '').trim().toLowerCase() === SOCIAL_TAG);
  return tagged || (!!m.category && !!fam && fam.has(m.category));
}

/** True when a category filter opens the social category (or one under it) on purpose. */
export function opensSocial(cfg, cat, fam = socialCats(cfg)) {
  if (!cat) return false;
  return (Array.isArray(cat) ? cat : [cat]).some((c) => c && fam.has(c));
}

/**
 * Leaves social files out of a list of Library items unless asked for.
 * @param {any} cfg the settings (for the category tree)
 * @param {any[]} list Library items
 * @param {{ show?: boolean, cat?: string|string[] }} [o] show: keep them; cat: the category being looked at
 */
export function withoutSocial(cfg, list, { show = false, cat = '' } = {}) {
  if (show) return list;
  const fam = socialCats(cfg);
  if (opensSocial(cfg, cat, fam)) return list;
  return (list || []).filter((m) => !isSocialFile(m, fam));
}

/** How many social files a list holds (for the "Show social files" switch). */
export function countSocial(cfg, list) {
  const fam = socialCats(cfg);
  return (list || []).filter((m) => isSocialFile(m, fam)).length;
}
