/* ================= MAGIC WORD · MODEL =================
   Say your magic word ("Da Vinci" unless you choose another) while the live preview is open, and the part you
   are on gets a new design at once: the studio makes three designs, picks one of them, swaps it in and shows Undo.
   Free: no AI. The designs are the same ones the Da Vinci button on the page offers (magicstyles.js: modern designs, the
   seven site styles, moving and 3D parts, templates and saved sections), and Page themes (pagethemes.js).

   How far it goes (say the magic word, then the level; nothing after it means the section):
     section   the section you tapped, or the one in view            (modern designs, site styles, moving and 3D parts, templates, saved sections)
     block     a linked saved section: changes it on every page        (same designs as a section)
     carousel  the hero carousel you are on, else the page's first one
     flow      the flow you tapped, else the section's flow, else the page's first flow
     pop-up    the pop-up open in the preview
     page      another site style or page theme AND a new design for the sections on the page
     title     the section's heading style and how it comes in
     cards     the section's card surface, corners and hover
     buttons   the section's button look
   Not possible on their own: one card or item inside a section (cards share their section's design), one word,
   one picture (Photo looks do that, under Library or the section), and the whole site (Design → Whole look → Styles).

   Settings: draft ai.voice.magic (words, comma separated) and ai.voice.magicListen (listen while Edit on page is on).
   Pure: no DOM. Tested in tests/magicword.test.ts. */

export const MAGIC_DEFAULT = 'da vinci, دافنشي';
/** The word before Da Vinci: retired, so it is left out wherever a draft still has it. */
const RETIRED = new Set(['bingo', 'بينغو']);
const norm = (s) => String(s || '').toLowerCase().replace(/[.,!?؟،"'“”«»_-]/g, ' ').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();

/** The magic words from the setting ("da vinci, hoppa"): cleaned, longest first, never empty. */
export function magicWords(v) {
  const raw = v && typeof v === 'object' ? v.magic : v;
  const read = (s) => String(s).split(/[,،\n]/).map(norm).filter((w) => w && !RETIRED.has(w));
  const list = read(raw == null ? '' : raw);
  return [...new Set(list.length ? list : read(MAGIC_DEFAULT))].sort((a, b) => b.length - a.length);
}
/** The setting as it is shown in its box: without the retired word, today's words when nothing else is left. */
export function tidyMagic(v) {
  const parts = String(v == null ? '' : v).split(/[,،\n]/).map((s) => s.trim()).filter(Boolean), keep = parts.filter((s) => !RETIRED.has(norm(s)));
  return keep.length === parts.length && keep.length ? String(v) : keep.length ? keep.join(', ') : MAGIC_DEFAULT;
}

/* How browsers tend to write a word they don't expect. */
const HEARD = { davinci: ['davinchi', 'davincci', 'davince', 'davincy', 'davenci', 'davenchi', 'thevinci', 'devinci', 'devinchi', 'davidvinci', 'leonardodavinci'], دافنشي: ['دافينشي', 'دافنتشي', 'دافينتشي', 'دفنشي', 'دافينسي', 'دافنسي', 'ليوناردودافنشي'] };
/** A word as it sounds: no spaces, a long "daviiinciii" the same as a short one. */
const sound = (s) => String(s).replace(/ /g, '').replace(/(.)\1+/g, '$1');
const LISTS = new Map(Object.entries(HEARD).map(([k, v]) => [k, new Set([k, ...v].map(sound))]));
/** Where the word is said in a list of spoken words: [first, last + 1], or null. */
function findWord(said, w) {
  const want = LISTS.get(sound(w)) || new Set([sound(w)]), most = w.split(' ').length + 2;
  for (let n = most; n > 0; n--) for (let i = 0; i + n <= said.length; i++) if (want.has(sound(said.slice(i, i + n).join('')))) return [i, i + n];
  return null;
}

/** The levels, in the order they are tried, with the words that name them (English and Arabic). */
export const MAGIC_LEVELS = [
  ['new', 'Something new', /\bnew (one|carousel|slider|flow|ones|section|sections|design|designs|style|styles|page|template)\b|\b(create|invent)\b|\bnew$|جديد|ابتكر|اخترع/],
  ['page', 'The whole page', /\b(whole page|full page|page|all sections|every section)\b|صفحه|الصفحه/],
  ['popup', 'The pop-up', /\b(pop ?up|popup|modal|window)\b|نافذه|النافذه|بوب ?اب/],
  ['carousel', 'The carousel', /\b(carousel|slider|slides|hero)\b|كاروسيل|سلايدر|الشرائح/],
  ['flow', 'The flow', /\b(flow|flows|steps)\b|فلو|التدفق|تدفق|الخطوات/],
  ['title', 'The title', /\b(title|titles|heading|headings|headline)\b|عنوان|العنوان|العناوين/],
  ['cards', 'The cards', /\b(cards?|tiles?|boxes)\b|بطاقات|البطاقات|كروت|الكروت/],
  ['buttons', 'The buttons', /\b(buttons?)\b|ازرار|الازرار|زر|الزر/],
  ['block', 'The saved section', /\b(block|blocks)\b|بلوك|البلوك|كتله/],
  ['section', 'The section', /\b(section|part|this)\b|قسم|القسم|هذا/],
];
const AGAIN = /\b(again|another|more|one more)\b|مره اخري|كمان|ثاني|غيره/;
export const levelName = (k) => (MAGIC_LEVELS.find((l) => l[0] === k) || [k, 'The section'])[1];

/**
 * Is this the magic word? "Da Vinci", "da vinci page", "da vinci the title", "page da vinci", «دافنشي العنوان».
 * Returns { do: 'magic', level, again, word } or null. Long sentences that only mention the word don't count.
 */
export function magicCommand(said, words = magicWords(MAGIC_DEFAULT)) {
  const t = norm(said); if (!t) return null;
  for (const w of words) {
    if (!w) continue;
    const list = t.split(' '), at = findWord(list, w); if (!at) continue;
    const rest = [...list.slice(0, at[0]), ...list.slice(at[1])].join(' ').replace(/\b(the|a|an|this one|please|now|do|on|for|to)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (rest.split(' ').filter(Boolean).length > 4) return null;
    const lv = MAGIC_LEVELS.find(([, , re]) => re.test(rest));
    if (lv && lv[0] === 'new') return { do: 'magic', level: 'new', kind: newKind(rest), again: false, word: w };
    return { do: 'magic', level: lv ? lv[0] : '', again: AGAIN.test(rest), word: w };
  }
  return null;
}

/** What "make a new …" should make in Design → Da Vinci. */
function newKind(rest) {
  if (/\bstyles?\b|ستايل|نمط/.test(rest)) return 'style';
  if (/\bcarousels?\b|\bsliders?\b|كاروسيل|سلايدر/.test(rest)) return 'carousel';
  if (/\bflows?\b|خطوات/.test(rest)) return 'flow';
  return /\bpages?\b|صفحه|الصفحه/.test(rest) ? 'page' : 'section';
}

/* ---------- picking one of three ---------- */
/** One of the list at random (rng: () => 0..1 so tests can fix it). */
export const pickOne = (list, rng = Math.random) => (list && list.length ? list[Math.floor(rng() * list.length) % list.length] : null);

/** The part-level looks: which section keys change, and the option lists (data.js OPT) they come from. */
export const PART_LOOKS = {
  title: [['headStyle', 'headStyles'], ['headIn', 'headIn']],
  cards: [['cardLook', 'cardLook'], ['cardRound', 'cardRound'], ['cardHover', 'cardHover']],
  buttons: [['btnLook', 'btnLook']],
};
const words = (opts, v) => { const o = (opts || []).find((x) => x[0] === v); return o ? String(o[1]).replace(/\s*\(.*\)$/, '') : String(v); };
const sigOf = (set) => JSON.stringify(Object.keys(set).sort().map((k) => [k, set[k]]));

/**
 * Up to n looks for one part of a section (title, cards or buttons), each different from now and from each other.
 * opt: data.js OPT. seen: signatures already used ("again" brings new ones first).
 * Returns [{ label, set, sig }]: apply with Object.assign on the section (applyPartLook).
 */
export function partDesigns(sec, part, opt, { n = 3, rng = Math.random, seen = new Set() } = {}) {
  const keys = PART_LOOKS[part]; if (!keys || !sec) return [];
  const cur = sigOf(Object.fromEntries(keys.map(([k]) => [k, sec[k] || ''])));
  const pools = keys.map(([k, o]) => [k, ((opt && opt[o]) || []).map((x) => x[0]).filter((v) => v !== '' && v !== 'none' || k === 'headIn'), (opt && opt[o]) || []]);
  const out = new Map(), tries = n * 60; // few looks to pick from: keep trying, or the unused ones are missed by chance
  for (let i = 0; i < tries && out.size < n * 3; i++) {
    const set = {};
    pools.forEach(([k, vals], j) => { set[k] = j === 0 || rng() < 0.7 ? pickOne(vals, rng) ?? '' : sec[k] || ''; });
    const sig = sigOf(set); if (sig === cur || out.has(sig)) continue;
    const label = pools.map(([k, , o]) => set[k] ? words(o, set[k]) : '').filter(Boolean).join(', ');
    out.set(sig, { label, set, sig });
  }
  const all = [...out.values()], fresh = all.filter((x) => !seen.has(x.sig));
  return (fresh.length >= n ? fresh : [...fresh, ...all.filter((x) => seen.has(x.sig))]).slice(0, n);
}
/** Puts a part look on the section (empty values leave the key off, so the page and site settings show through). */
export function applyPartLook(sec, set) {
  Object.entries(set || {}).forEach(([k, v]) => { if (v === '' || v == null) delete sec[k]; else sec[k] = v; });
  return sec;
}

/* ---------- finding the part to change ---------- */
const CAROUSELS = new Set(['heroCarousel', 'slider3d']);
/** The carousel to change: the section itself when it is one, else the first carousel among the sections. */
export function carouselIn(sections, sec) {
  if (sec && CAROUSELS.has(sec.type)) return sec;
  return (sections || []).find((s) => s && CAROUSELS.has(s.type) && !s.hidden) || null;
}
/** The flow to change: the section's own (or its first slide's), else the first one any section on the page uses. */
export function flowIn(cfg, sections, sec) {
  const flows = (cfg && cfg.flows) || [];
  const of = (s) => { if (!s) return ''; if (s.flowId) return s.flowId; const sl = (s.slides || []).find((x) => x && x.flowId); return sl ? sl.flowId : ''; };
  const id = of(sec) || ((sections || []).map(of).find(Boolean)) || '';
  return flows.find((f) => f.id === id) || null;
}
/** What happens for each level, in plain words (the help in the Voice panel and the Voice control card). */
export const MAGIC_HELP = [
  ['new', 'Make a new one (or a new carousel, flow, page or page style)', 'Opens Design → Da Vinci and shows three new designs, to use or keep in your templates.'],
  ['section', 'Section (or say nothing after the word)', 'The section you tapped, or the one in view: a modern design, a site style, a moving or 3D part, or an older template.'],
  ['block', 'Saved section', 'A linked saved section: the new design shows on every page that has it.'],
  ['carousel', 'Carousel', 'The hero carousel you are on, or the page\'s first carousel.'],
  ['flow', 'Flow', 'The flow you tapped, or the section\'s flow: its size, marks, layout and animation. The buttons stay.'],
  ['popup', 'Pop-up', 'The pop-up open in the preview: its panel look and how it opens.'],
  ['page', 'Page', 'Another site style (On press, On the street…) or page theme, and a new design for its sections, as one Undo.'],
  ['title', 'Title', 'The section\'s heading style and how it comes in.'],
  ['cards', 'Cards', 'The section\'s card surface, corners and hover.'],
  ['buttons', 'Buttons', 'The section\'s button look.'],
];
