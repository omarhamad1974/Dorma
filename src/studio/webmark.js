/* ================= "FOR THE WEBSITE" MARK (plain helpers) =================
   A Library picture or video can be marked `forSite: true`: "approved to appear on the website". Marking changes nothing
   by itself. Design → Pictures → "Pictures for the website" can make Auto pictures, service covers and service pop-ups pick
   only marked ones (cfg.motion.deco.picsMarked === "only"). With no marked picture in the group they use the whole group,
   so nothing goes blank. Pure: no DOM. Used by the Library (admin.js), smartfill.js, servicesfill.js and health.js. */
export const isMarked = (m) => !!m && m.forSite === true;
export const onlyMarkedOn = (cfg) => !!(cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.picsMarked === 'only');

/** Marks or unmarks several items. Returns how many changed. */
export function markMany(media, ids, on = true) {
  const set = new Set(ids); let n = 0;
  (media || []).forEach((m) => { if (m && set.has(m.id) && isMarked(m) !== on) { if (on) m.forSite = true; else delete m.forSite; n++; } });
  return n;
}

/** The items an automatic rule may use: only the marked ones when the site setting is on and at least one is marked; else all of them. */
export function preferMarked(cfg, list) {
  if (!onlyMarkedOn(cfg) || !Array.isArray(list)) return list;
  const yes = list.filter(isMarked);
  return yes.length ? yes : list;
}

/** Library filter: "" (all), "marked", "unmarked". */
export const markFilter = (m, f) => !f || (f === 'marked') === isMarked(m);

/** Pictures and videos the site uses (usage: Map from mediaUsage) that are not marked, when the person has started marking (at least one is marked). */
export function unmarkedInUse(cfg, usage) {
  const media = (cfg && cfg.media) || [];
  if (!media.some(isMarked)) return [];
  return media.filter((m) => m && m.id && !m.hidden && (m.kind === 'image' || m.kind === 'video') && !isMarked(m) && usage && usage.has(m.id));
}
