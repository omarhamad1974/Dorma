/* Company facts (Pages and content → Site basics → Company facts): founding year, team, clients and projects typed once.
   A figure in a Numbers section that names a fact (`item.fact`) takes its value from here. Pure: no page, no store.
   An empty or unreadable fact changes nothing, so a number typed by hand is never wiped or invented. */
export const FACTS = [
  ['founded', 'Year founded', '2000'],
  ['employees', 'Team members', '150+'],
  ['clients', 'Clients', '100+'],
  ['projects', 'Projects', ''],
];
export const FACT_OPTIONS = [['', 'Typed here'], ...FACTS.map(([k, label]) => [k, 'Company facts: ' + label])];
export const factBlanks = () => Object.fromEntries(FACTS.map(([k]) => [k, '']));

/** "100+" → { value: 100, suffix: '+' }; Arabic digits and thousands commas are read too. Unreadable → null. */
export function parseFact(text) {
  const raw = text && typeof text === 'object' ? text.en || text.ar : text;
  const s = String(raw == null ? '' : raw).trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[,٬]/g, '').replace(/٫/g, '.');
  const m = /^(\d+(?:\.\d+)?)\s*(\D{0,12})$/.exec(s);
  if (!m) return null;
  return { value: Number(m[1]), suffix: m[2], decimals: (m[1].split('.')[1] || '').length };
}

/* The starter label "Clients (put the real number)" loses its note once a real number is in. */
const NOTES = { en: ' (put the real number)', ar: ' (ضع الرقم الحقيقي)' };
function tidyLabel(item) {
  const l = item.label;
  if (!l || typeof l !== 'object') return;
  for (const [lang, note] of Object.entries(NOTES)) if (typeof l[lang] === 'string' && l[lang].endsWith(note)) l[lang] = l[lang].slice(0, -note.length);
}

/** Every Numbers figure linked to a fact, wherever its section sits (pages, pop-ups, saved sections, Free layout). */
export function linkedFigures(cfg) {
  const out = [];
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (o.type === 'stats' && Array.isArray(o.items)) o.items.forEach((i) => { if (i && i.fact) out.push(i); });
    Object.values(o).forEach(walk);
  };
  walk(cfg);
  return out;
}

/** Writes the facts into the linked figures (in place). Returns how many changed. */
export function syncFacts(cfg) {
  const facts = (cfg && cfg.site && cfg.site.facts) || {};
  if (!Object.values(facts).some(Boolean)) return 0;
  let changed = 0;
  for (const item of linkedFigures(cfg)) {
    const f = parseFact(facts[item.fact]);
    if (!f) continue;
    const next = { value: f.value, suffix: item.fact === 'founded' ? '' : f.suffix, decimals: f.decimals, year: item.fact === 'founded' };
    const same = Object.entries(next).every(([k, v]) => (item[k] ?? (k === 'year' ? false : '')) === v);
    tidyLabel(item);
    if (same) continue;
    Object.assign(item, next);
    changed++;
  }
  return changed;
}
