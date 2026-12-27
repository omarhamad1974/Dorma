/* ================= PRINT ORDER FORMS (pure) =================
   One form per print product (business cards, brochures, envelopes…): tick boxes for size, sides, paper and finishing, a
   quantity, and an instant estimate when the product has rates. Edited in Pages and content → Print order forms.

   cfg.shop.print = { note, products:[{ id, title, text, media, icon, service, hidden, instant, groups, qtys, otherQty }] }
     group  = { id, label, help, kind:'one'|'many'|'number'|'text', required, hidden, options:[{ id, label, hidden }] }
   A pick on a form = { product, qty, other, picks:{ [group id]: [option ids] | number | text }, own }; '_ask' = "Not sure, advise me", '_own' = own[group id].
   What goes with what (pages per binding, choices that clash, a size of their own) and links to a job: printrules.js.

   RATES ARE PRIVATE: they are never part of the site settings (those are public). They live in the table print_rates
   (0028_print_forms.sql), one row per product:
     { by:[up to 2 group ids], table:{ 'opt|opt': { '500': 1200 } }, add:{ gid:{ oid:{ each, flat } } }, num:{ gid:{ each } } }
   The price of a job = the table's total for its rows and quantity + what each other choice adds (each × quantity + flat).
   Anything without a rate gives no price ("We'll send you a price"). jobPrice() here is the studio's and the offline copy's;
   visitors get theirs from print_quote() in the database, which must follow the same rules (supabase/tests/printforms.sql). */

export const ASK = '_ask';
/** The pick of a visitor who sets their own size (printrules.js); the size is job.own[question id]. It never has a rate. */
export const OWN = '_own';
export const KINDS = [['one', 'Pick one'], ['many', 'Tick several'], ['number', 'A number (such as pages)'], ['text', 'A short answer']];
export const MAX_BY = 2;
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, n = 300) => String(v ?? '').trim().slice(0, n);
const T2 = (en, ar) => ({ en, ar });
const rid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
/** A rate from a studio box: a number of 0 or more, or null when the box is empty. */
export const rate = (v) => (v === '' || v == null || typeof v === 'boolean' || !Number.isFinite(+v) || +v < 0 ? null : +v);

/** Quantities as whole numbers, smallest first, without repeats. Takes a list or typed text ("100, 250, 1,000"). */
export function cleanQtys(v) {
  const list = Array.isArray(v) ? v : String(v ?? '').replace(/(?<!\d)(\d),(?=\d{3}(?!\d))|,(?=000(?!\d))/g, '$1').split(/[^\d]+/);
  return [...new Set(list.map((x) => Math.round(+x)).filter((n) => n > 0 && n <= 10000000))].sort((a, b) => a - b).slice(0, 20);
}

export const OPTION_BLANK = () => ({ id: rid('o'), label: T2('', ''), hidden: false });
export const GROUP_BLANK = () => ({ id: rid('g'), label: T2('New question', 'سؤال جديد'), help: '', kind: 'one', required: false, hidden: false, options: [OPTION_BLANK()] });
export const PRINT_BLANK = () => ({ id: rid('pf'), title: T2('New print product', 'منتج مطبوع جديد'), text: '', media: '', icon: '', service: '', hidden: false, instant: false, v3: {}, groups: [], qtys: [100, 250, 500, 1000], otherQty: true });

/** Fills gaps in older saves. Changes cfg.shop in place. */
const SWITCHES = { share: false, look: '', tryLogo: true, inks: true, scale: true, tryTitle: '' };
export function normalizePrint(cfg) {
  (Array.isArray(cfg.pages) ? cfg.pages : []).forEach((q) => (Array.isArray(q && q.sections) ? q.sections : []).forEach((s) => { if (s && s.type === 'printForms') Object.keys(SWITCHES).forEach((k) => { if (s[k] === undefined) s[k] = SWITCHES[k]; }); })); // sections saved before the 3D look
  if (!isObj(cfg.shop)) cfg.shop = {};
  const p = isObj(cfg.shop.print) ? cfg.shop.print : {};
  cfg.shop.print = p;
  if (p.note === undefined) p.note = '';
  p.products = (Array.isArray(p.products) ? p.products : []).filter((x) => isObj(x) && typeof x.id === 'string');
  p.products.forEach((x) => {
    const d = PRINT_BLANK(); Object.keys(d).forEach((k) => { if (x[k] === undefined) x[k] = d[k]; });
    x.qtys = cleanQtys(x.qtys);
    x.groups = (Array.isArray(x.groups) ? x.groups : []).filter((g) => isObj(g) && typeof g.id === 'string');
    x.groups.forEach((g) => { if (!KINDS.some((k) => k[0] === g.kind)) g.kind = 'one'; g.options = (Array.isArray(g.options) ? g.options : []).filter((o) => isObj(o) && typeof o.id === 'string'); });
  });
  return cfg;
}

export const printProducts = (cfg) => (((cfg && cfg.shop) || {}).print || {}).products || [];
/** A standard product in the page's language, like the rest of the settings (core.js localize). */
const inLang = (v, l) => (!l ? v : Array.isArray(v) ? v.map((x) => inLang(x, l)) : isObj(v) ? ('en' in v && 'ar' in v ? v[l] || v.en : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, inLang(x, l)]))) : v);
const standardOne = (cfg, id) => inLang(STANDARD().find((p) => p.id === id), cfg && cfg.__lang);
/** What visitors see: products not hidden (only = one product's id), with their shown questions and choices. */
export function shownProducts(cfg, only = '') {
  const all = printProducts(cfg), ready = only && !all.some((p) => p && p.id === only) ? [standardOne(cfg, only)].filter(Boolean) : []; // a ready 3D section shows its standard product before it is on the list
  return [...all, ...ready].filter((p) => p && !p.hidden && (!only || p.id === only)).map((p) => ({ ...p, groups: shownGroups(p) }));
}
export const shownGroups = (p) => (p.groups || []).filter((g) => g && !g.hidden).map((g) => ({ ...g, options: (g.options || []).filter((o) => o && !o.hidden) }))
  .filter((g) => (g.kind !== 'one' && g.kind !== 'many') || g.options.length);

export const answered = (v) => (Array.isArray(v) ? v.length > 0 : str(v) !== '');
/** The next picks of a group when a chip is tapped. "Not sure" stands alone; "Pick one" keeps one. */
export function tapOption(kind, now, id) {
  const cur = Array.isArray(now) ? now : [];
  if (cur.includes(id)) return cur.filter((x) => x !== id);
  return kind === 'one' || id === ASK ? [id] : [...cur.filter((x) => x !== ASK), id];
}
/** Questions still open: required groups without an answer, and '_qty'. */
export function missingOnJob(p, job) {
  const no = (g) => { const v = (job.picks || {})[g.id]; return (g.required && !answered(v)) || (Array.isArray(v) && v.includes(OWN) && !str((job.own || {})[g.id])); };
  const out = shownGroups(p).filter(no).map((g) => g.id);
  if (!(+job.qty > 0) && !str(job.other)) out.push('_qty');
  return out;
}

/* ---------- prices ---------- */
/** Rates with only what the price needs. */
export function cleanRates(r) {
  const o = isObj(r) ? r : {}, out = { by: (Array.isArray(o.by) ? o.by : []).filter((x) => typeof x === 'string').slice(0, MAX_BY), table: {}, add: {}, num: {} };
  Object.entries(isObj(o.table) ? o.table : {}).forEach(([k, row]) => Object.entries(isObj(row) ? row : {}).forEach(([q, v]) => { if (rate(v) != null) (out.table[k] = out.table[k] || {})[q] = rate(v); }));
  Object.entries(isObj(o.add) ? o.add : {}).forEach(([g, opts]) => Object.entries(isObj(opts) ? opts : {}).forEach(([id, a]) => {
    const each = rate(a && a.each), flat = rate(a && a.flat); if (each == null && flat == null) return;
    (out.add[g] = out.add[g] || {})[id] = { ...(each != null ? { each } : {}), ...(flat != null ? { flat } : {}) }; }));
  Object.entries(isObj(o.num) ? o.num : {}).forEach(([g, a]) => { const each = rate(a && a.each); if (each != null) out.num[g] = { each }; });
  return out;
}
/** The price of one job, or null when something in it has no rate. */
export function jobPrice(product, rates, job) {
  const R = cleanRates(rates), q = Math.round(+job.qty), picks = job.picks || {};
  if (!R.by.length || !(q > 0) || str(job.other)) return null;
  const groups = shownGroups(product), key = [];
  if (!groups.length || missingOnJob(product, job).length) return null;
  for (const id of R.by) { const v = picks[id]; if (!Array.isArray(v) || v.length !== 1 || v[0] === ASK || !groups.some((g) => g.id === id)) return null; key.push(v[0]); }
  let sum = (R.table[key.join('|')] || {})[String(q)];
  if (sum == null) return null;
  for (const g of groups) {
    const v = picks[g.id]; if (R.by.includes(g.id) || !answered(v)) continue;
    if (g.kind === 'text') return null;
    if (g.kind === 'number') { const n = +v, r = R.num[g.id]; if (!(n >= 0) || !r) return null; sum += r.each * n * q; continue; }
    for (const o of v) { const a = (R.add[g.id] || {})[o]; if (!a) return null; sum += (a.each || 0) * q + (a.flat || 0); }
  }
  return Math.round(sum * 100) / 100;
}
/** The rows of the price table: every combination of the groups it goes by. → [{ key, labels }] */
export function rateRows(product, by) {
  const gs = by.map((id) => shownGroups(product).find((g) => g.id === id)).filter(Boolean);
  if (!gs.length) return [];
  return gs.reduce((rows, g) => rows.flatMap((r) => g.options.map((o) => ({ key: r.key ? r.key + '|' + o.id : o.id, labels: [...r.labels, o.label] }))), [{ key: '', labels: [] }]);
}
/** What stops an instant price, in plain words for the studio. → [] when every choice has a rate. name(x) = the text of a label. */
export function rateGaps(product, rates, name = (x) => String(x || '')) {
  const R = cleanRates(rates), out = [], groups = shownGroups(product);
  if (!R.by.length || !R.by.every((id) => groups.some((g) => g.id === id))) return ['Choose what the price depends on.'];
  const rows = rateRows(product, R.by), empty = rows.length * product.qtys.length - rows.reduce((n, r) => n + product.qtys.filter((q) => (R.table[r.key] || {})[String(q)] != null).length, 0);
  if (!product.qtys.length) out.push('Add at least one quantity.');
  if (empty) out.push(empty + (empty === 1 ? ' box' : ' boxes') + ' in the price table still empty.');
  groups.filter((g) => g.kind === 'one' && isObj(g.own) && g.own.on).forEach((g) => out.push('“' + name(g.label) + '”: a size the visitor sets is always priced by hand.'));
  groups.filter((g) => !R.by.includes(g.id)).forEach((g) => {
    if (g.kind === 'text') { out.push('“' + name(g.label) + '” is a typed answer, so a job that fills it in is always priced by hand.'); return; }
    if (g.kind === 'number') { if (!R.num[g.id]) out.push('“' + name(g.label) + '” has no price.'); return; }
    const no = g.options.filter((o) => !(R.add[g.id] || {})[o.id]); if (no.length) out.push(name(g.label) + ': no price for ' + no.map((o) => name(o.label)).join(', ') + '.');
  });
  return out;
}

/* ---------- what is sent ---------- */
/** One job in words: [{ q, a }]. Labels are already in the visitor's language; W = the site's built-in words. */
export function jobLines(product, job, W = (s) => s) {
  const out = [];
  shownGroups(product).forEach((g) => {
    const v = (job.picks || {})[g.id]; if (!answered(v)) return;
    out.push({ q: str(g.label), a: Array.isArray(v) ? v.map((id) => (id === ASK ? W('Not sure, advise me') : id === OWN ? W('Your own size') + ' ' + str((job.own || {})[g.id], 60) : str((g.options.find((o) => o.id === id) || {}).label))).filter(Boolean).join(', ') : str(v) + (g.kind === 'number' && g.count ? ' (' + W(g.count === 'in' ? 'cover included' : 'without the cover') + ')' : '') });
  });
  return out;
}
/** The visitor's own sizes that are really chosen. */
export const ownOf = (job) => Object.fromEntries(Object.entries(job.own || {}).filter(([g, v]) => str(v) && Array.isArray((job.picks || {})[g]) && job.picks[g].includes(OWN)));
export const jobQty = (job) => str(job.other, 60) || (+job.qty > 0 ? (+job.qty).toLocaleString('en-US') : '');
/** The Inbox message: kind 'brief', readable text, and the jobs as JSON so the database can add the price it worked out. */
export function printPayload(cfg, jobs, state, { words = (s) => s, lang = '', page = '' } = {}) {
  const W = words, c = state.contact || {}, find = (id) => printProducts(cfg).find((p) => p.id === id) || standardOne(cfg, id);
  const list = (jobs || []).map((j) => ({ j, p: find(j.product) })).filter((x) => x.p), lines = [], answers = [];
  list.forEach(({ j, p }, i) => {
    if (i) lines.push('');
    lines.push((list.length > 1 ? i + 1 + '. ' : '') + str(p.title) + ' · ' + W('Quantity') + ': ' + jobQty(j));
    jobLines(p, j, W).forEach((x) => { lines.push(x.q + ': ' + x.a); answers.push({ id: p.id, q: str(p.title) + ' · ' + x.q, a: x.a }); });
  });
  const extra = [[W('When do you need it?'), str(state.date, 40)], [W('Is your design ready?'), str(state.design, 80)]].filter((x) => x[1]);
  if (extra.length) lines.push('', ...extra.map(([q, a]) => q + ': ' + a));
  if (str(state.notes)) lines.push('', str(state.notes, 2000));
  const names = list.map((x) => str(x.p.title));
  return {
    kind: 'brief', name: str(c.name, 200), email: str(c.email, 200), phone: str(c.phone, 60), company: str(c.company, 200),
    service: names.join(', ').slice(0, 300), quantity: list.map((x) => jobQty(x.j)).join(', ').slice(0, 100), deadline: str(state.date, 40),
    message: lines.join('\n').slice(0, 4500), lang, page,
    brief: { v: 1, services: [...new Set(list.map((x) => x.p.service).filter(Boolean))].map((id) => ({ id })), answers: answers.slice(0, 60), notes: str(state.notes, 2000),
      print: list.slice(0, 10).map(({ j, p }) => ({ product: p.id, title: str(p.title, 120), qty: +j.qty > 0 && !str(j.other) ? Math.round(+j.qty) : null, picks: j.picks || {}, ...(Object.keys(ownOf(j)).length ? { own: ownOf(j) } : {}) })) },
  };
}

/* ---------- the standard products (general print-trade options, no prices; Omar edits them) ---------- */
const SIZE = { a3: ['A3 (29.7 × 42 cm)', 'A3 (29.7 × 42 سم)'], a4: ['A4 (21 × 29.7 cm)', 'A4 (21 × 29.7 سم)'], a5: ['A5 (14.8 × 21 cm)', 'A5 (14.8 × 21 سم)'], a6: ['A6 (10.5 × 14.8 cm)', 'A6 (10.5 × 14.8 سم)'],
  a2: ['A2 (42 × 59.4 cm)', 'A2 (42 × 59.4 سم)'], a1: ['A1 (59.4 × 84.1 cm)', 'A1 (59.4 × 84.1 سم)'] };
const PAPER = { gloss: ['Gloss coated', 'كوشيه لامع'], matte: ['Matte coated', 'كوشيه مط'], offset: ['Offset', 'ورق طبع (أوفست)'], ivory: ['Bristol / ivory', 'بريستول / آيفوري'], kraft: ['Kraft', 'كرافت'], sticker: ['Sticker paper', 'ورق استيكر'], vinyl: ['Sticker vinyl', 'فينيل لاصق'], banner: ['Banner', 'بانر'], mesh: ['Mesh banner', 'بانر شبكي'], canvas: ['Canvas', 'كانفاس'], foam: ['Foam board', 'فوم بورد'] };
const FIN = { mlam: ['Matte lamination', 'سلوفان مط'], glam: ['Gloss lamination', 'سلوفان لامع'], round: ['Rounded corners', 'زوايا دائرية'], uv: ['Spot UV', 'سبوت يو في'], foil: ['Foil', 'بصمة فويل'], emboss: ['Embossing', 'طباعة بارزة'], eyelets: ['Metal eyelets', 'عيون معدنية'] };
const SIDES = [['s1', 'One side', 'وجه واحد'], ['s2', 'Two sides', 'وجهان']];
const BIND = [['staple', 'Stapled', 'تدبيس'], ['glue', 'Glued spine', 'تجليد بالغراء']]; // only what Dorma confirmed (27 Dec 2026): no wire, no hard cover
/* a stapled sheet is four pages, a glued leaf is two */
const bind = () => { const g = group('bind', 'Binding', 'التجليد', BIND, 'one', true); g.options.forEach((o) => { o.pages = { step: o.id === 'staple' ? 4 : 2, min: '', max: '' }; }); return g; };
const own = (g) => ({ ...g, own: { on: true, min: '', max: '' } });
const from = (map, ids) => ids.map((id) => [id, ...map[id]]);
const group = (id, en, ar, opts, kind = 'one', required = false) => ({ id, label: T2(en, ar), help: '', kind, required, hidden: false, options: opts.map(([o, a, b]) => ({ id: o, label: T2(a, b), hidden: false })) });
const size = (ids) => group('size', 'Size', 'المقاس', Array.isArray(ids[0]) ? ids : from(SIZE, ids), 'one', true);
const sides = () => group('sides', 'Printed sides', 'أوجه الطباعة', SIDES, 'one', true);
const paper = (ids, id = 'paper', en = 'Paper', ar = 'الورق') => group(id, en, ar, from(PAPER, ids), 'one', true);
const finish = (ids, en = 'Finishing', ar = 'التشطيب') => group('finish', en, ar, from(FIN, ids), 'many');
const LOOK = [['colour', 'Full colour', 'ألوان كاملة'], ['bw', 'Black and white', 'أبيض وأسود']];
export const STANDARD = () => [
  ['cards', 'Business cards', 'بطاقات العمل', 'Cards for your team, printed on thick card.', 'بطاقات لفريقك على كرتون سميك.', [100, 250, 500, 1000],
    [size([['9x5', '9 × 5 cm', '9 × 5 سم'], ['85x55', '8.5 × 5.5 cm', '8.5 × 5.5 سم']]), sides(), paper(['ivory', 'matte', 'kraft']), finish(['mlam', 'glam', 'round', 'uv', 'foil', 'emboss'])]],
  ['flyers', 'Flyers and leaflets', 'الفلايرات والمنشورات', 'Single sheets to hand out or post.', 'أوراق مفردة للتوزيع أو الإرسال.', [500, 1000, 2500, 5000, 10000],
    [own(size(['a4', 'a5', 'a6'])), sides(), paper(['gloss', 'matte', 'offset']), finish(['mlam', 'glam'])]],
  ['brochures', 'Folded brochures', 'البروشورات المطوية', 'One sheet, folded into panels.', 'ورقة واحدة مطوية إلى أجزاء.', [250, 500, 1000, 2500, 5000],
    [own(group('size', 'Open size', 'المقاس مفتوحاً', from(SIZE, ['a4', 'a3']), 'one', true)), group('fold', 'Fold', 'الطي', [['half', 'Folded once', 'طية واحدة'], ['tri', 'Folded in three', 'ثلاثة أجزاء'], ['z', 'Z fold', 'طية Z']], 'one', true), paper(['gloss', 'matte']), finish(['mlam', 'glam', 'uv'])]],
  ['booklets', 'Booklets and catalogues', 'الكتيبات والكتالوجات', 'Several pages, bound together.', 'صفحات متعددة مجلدة معاً.', [50, 100, 250, 500, 1000],
    [own(size([['a4', ...SIZE.a4], ['a5', ...SIZE.a5], ['sq21', 'Square (21 × 21 cm)', 'مربع (21 × 21 سم)']])), { ...group('pages', 'Pages, cover included', 'عدد الصفحات مع الغلاف', [8, 12, 16, 20, 24, 32, 48].map((n) => ['p' + n, String(n), String(n)]).concat([['more', 'More than 48', 'أكثر من 48']]), 'one', true), count: 'in' },
      paper(['gloss', 'matte', 'offset'], 'paper', 'Inside paper', 'ورق الصفحات الداخلية'), group('cover', 'Cover', 'الغلاف', [['same', 'Same paper as inside', 'نفس ورق الداخل'], ['thick', 'Thicker cover', 'غلاف أسمك']], 'one', true), bind(), finish(['mlam', 'glam', 'uv', 'foil'], 'Cover finishing', 'تشطيب الغلاف')]],
  ['reports', 'Reports', 'التقارير', 'Company reports and documents, bound and ready to share.', 'تقارير ومستندات الشركات، مجلدة وجاهزة للتوزيع.', [10, 25, 50, 100, 250],
    [size(['a4']), { ...group('pages', 'Number of pages', 'عدد الصفحات', [], 'number', true), count: 'in' }, group('colour', 'Printing', 'الطباعة', LOOK, 'one', true), paper(['offset', 'matte'], 'paper', 'Inside paper', 'ورق الصفحات الداخلية'), paper(['ivory', 'matte'], 'cover', 'Cover', 'الغلاف'),
      bind(), finish(['mlam', 'glam'], 'Cover finishing', 'تشطيب الغلاف')]],
  ['folders', 'Presentation folders', 'ملفات العروض', 'Folders that hold your papers together.', 'ملفات تجمع أوراقك معاً.', [100, 250, 500, 1000],
    [size([['holds-a4', 'Holds A4', 'يتسع لورق A4']]), group('pockets', 'Pockets', 'الجيوب', [['one', 'One pocket', 'جيب واحد'], ['two', 'Two pockets', 'جيبان']], 'one', true), group('slot', 'Extras', 'إضافات', [['card', 'Business card slot', 'فتحة لبطاقة العمل']], 'many'), paper(['ivory', 'matte']), finish(['mlam', 'glam', 'uv', 'foil', 'emboss'])]],
  ['letterheads', 'Letterheads', 'الأوراق الرسمية', 'Your letter paper, with your logo and details.', 'ورق خطاباتك بشعارك وبياناتك.', [500, 1000, 2500, 5000],
    [size(['a4']), sides(), paper(['offset']), group('finish', 'Supplied as', 'التسليم', [['loose', 'Loose sheets', 'أوراق منفصلة'], ['pads', 'Glued pads', 'دفاتر ملصقة']], 'one', true)]],
  ['envelopes', 'Envelopes', 'الأظرف', 'Printed envelopes that match your letterhead.', 'أظرف مطبوعة تناسب أوراقك الرسمية.', [500, 1000, 2500, 5000],
    [size([['dl', 'DL (11 × 22 cm)', 'DL (11 × 22 سم)'], ['c5', 'C5 (16.2 × 22.9 cm)', 'C5 (16.2 × 22.9 سم)'], ['c4', 'C4 (22.9 × 32.4 cm)', 'C4 (22.9 × 32.4 سم)']]), group('window', 'Window', 'النافذة', [['no', 'Without window', 'بدون نافذة'], ['yes', 'With window', 'بنافذة']], 'one', true), paper(['offset', 'kraft']), group('finish', 'Closing', 'الإغلاق', [['peel', 'Peel and seal', 'شريط لاصق'], ['gum', 'Gummed flap', 'لسان مصمغ']], 'one', true)]],
  ['posters', 'Posters', 'البوسترات', 'Printed on one side, for walls and windows.', 'مطبوعة على وجه واحد، للحوائط والواجهات.', [10, 25, 50, 100, 500],
    [size(['a3', 'a2', 'a1']), paper(['gloss', 'matte']), finish(['mlam', 'glam'])]],
  ['stickers', 'Stickers and labels', 'الاستيكرات والملصقات', 'Any shape, on sheets, on rolls or cut one by one.', 'أي شكل، على أفرخ أو رولات أو مقصوصة قطعة قطعة.', [100, 250, 500, 1000, 5000],
    [{ ...group('size', 'Size (width × height in cm)', 'المقاس (العرض × الارتفاع بالسم)', [], 'text', true) }, group('shape', 'Shape', 'الشكل', [['round', 'Round', 'دائري'], ['square', 'Square', 'مربع'], ['rect', 'Rectangle', 'مستطيل'], ['cut', 'Cut to shape', 'قص حسب الشكل']], 'one', true), paper(['sticker', 'vinyl'], 'paper', 'Material', 'الخامة'),
      group('supply', 'Supplied as', 'التسليم', [['sheets', 'On sheets', 'على أفرخ'], ['rolls', 'On rolls', 'على رولات'], ['single', 'Cut one by one', 'قطعة قطعة']], 'one', true), finish(['mlam', 'glam'])]],
  ['large', 'Banners and large prints', 'البانرات والمطبوعات الكبيرة', 'Made to your size, for walls, events and shop fronts.', 'بالمقاس الذي تحتاجه، للحوائط والفعاليات والواجهات.', [1, 2, 5, 10, 20],
    [{ ...group('size', 'Size (width × height in cm)', 'المقاس (العرض × الارتفاع بالسم)', [], 'text', true) }, paper(['banner', 'mesh', 'canvas', 'vinyl', 'foam'], 'paper', 'Material', 'الخامة'), finish(['eyelets', 'mlam', 'glam'])]],
].map(([id, en, ar, ten, tar, qtys, groups]) => ({ ...PRINT_BLANK(), id: 'pf-' + id, title: T2(en, ar), text: T2(ten, tar), qtys, groups }));

/** Which service of the tree a standard product belongs to (the first that exists on this site). */
const SERVICE = { stickers: ['print-cut'], booklets: ['offset-printing'], reports: ['digital-printing'], posters: ['large-format-printing'], large: ['large-format-printing'] };
/** Adds the standard products the site doesn't have yet (ids = only these). → how many were added */
export function addStandard(cfg, ids = null) {
  normalizePrint(cfg);
  const list = cfg.shop.print.products, cats = new Set((cfg.categories || []).map((c) => c && c.id)); let n = 0;
  STANDARD().forEach((p) => {
    if ((ids && !ids.includes(p.id)) || list.some((x) => x.id === p.id)) return;
    p.service = [...(SERVICE[p.id.slice(3)] || []), 'print', 'offset-printing', 'digital-printing'].find((id) => cats.has(id)) || '';
    list.push(p); n++;
  });
  return n;
}
