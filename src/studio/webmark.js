/* ================= "FOR THE WEBSITE" MARK (plain helpers) =================
   A Library picture or video can be marked `forSite: true`: "approved to appear on the website". Marking changes nothing
   by itself. Design → Pictures → "Pictures for the website" can make Auto pictures, service covers and service pop-ups pick
   only marked ones: "only" = marked ones, but a group with none marked uses the whole group so nothing goes blank;
   "strict" = marked ones and nothing else, ever (a place with none marked stays empty). Pure: no DOM. Used by the Library (admin.js), smartfill.js, servicesfill.js and health.js. */
export const isMarked = (m) => !!m && m.forSite === true;
const markRule = (cfg) => String((cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.picsMarked) || '');
/** True when automatic pictures prefer (or strictly need) marked ones. */
export const onlyMarkedOn = (cfg) => markRule(cfg) === 'only' || markRule(cfg) === 'strict';
/** True when automatic pictures may use marked ones only, with no fallback. */
export const strictMarked = (cfg) => markRule(cfg) === 'strict';
/** May an automatic rule show this item? (Always, unless the rule is strict and the item is not marked.) */
export const markAllows = (cfg, m) => !strictMarked(cfg) || isMarked(m);

/** Marks or unmarks several items. Returns how many changed. */
export function markMany(media, ids, on = true) {
  const set = new Set(ids); let n = 0;
  (media || []).forEach((m) => { if (m && set.has(m.id) && isMarked(m) !== on) { if (on) m.forSite = true; else delete m.forSite; n++; } });
  return n;
}

/** The items an automatic rule may use: "only" = the marked ones when at least one is marked, else all of them;
    "strict" = the marked ones, even when that leaves none; off = all of them. */
export function preferMarked(cfg, list) {
  if (!onlyMarkedOn(cfg) || !Array.isArray(list)) return list;
  const yes = list.filter(isMarked);
  return yes.length || strictMarked(cfg) ? yes : list;
}

/** Library filter: "" (all), "marked", "unmarked". */
export const markFilter = (m, f) => !f || (f === 'marked') === isMarked(m);

/** Pictures and videos the site uses (usage: Map from mediaUsage) that are not marked, once the person has started marking
    (at least one is marked) or has asked automatic pictures to use marked ones. */
export function unmarkedInUse(cfg, usage) {
  const media = (cfg && cfg.media) || [];
  if (!media.some(isMarked) && !onlyMarkedOn(cfg)) return [];
  return media.filter((m) => m && m.id && !m.hidden && (m.kind === 'image' || m.kind === 'video') && !isMarked(m) && usage && usage.has(m.id));
}
