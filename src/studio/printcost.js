/* ================= PRINT PRICE CALCULATOR (pure) =================
   Works out what a print job costs and what to charge, from the cost lists the owner types once.
   Three kinds of job: 'sheet' (cards, flyers, folded brochures: one piece cut from a press sheet), 'booklet' (pages and a
   cover, bound) and 'large' (banners, stickers, boards: by the square metre of the material).
   COSTS ARE PRIVATE: they live in the table print_costs (0034_print_costs.sql), one row per list, never in the site
   settings. Nothing is guessed: a cost that is needed and empty gives no price and says which one (gaps).
   All sizes are in cm, all costs before the margin and before VAT. */

export const LISTS = {
  papers: { title: 'Papers', item: 'paper', say: 'One row for each paper, weight and sheet size you buy. The sheet size is the full sheet from the supplier; the calculator works out how to cut it for the press.',
    cols: [['name', 'Paper', 'text'], ['gsm', 'Weight (gsm)', 'num'], ['w', 'Sheet width', 'num'], ['h', 'Sheet height', 'num'], ['cost', 'Cost per sheet', 'num']] },
  digital: { title: 'Digital presses', item: 'digital press', say: 'A click is one printed side of one press sheet. If colour clicks are priced by sheet size, add one row for each size.',
    cols: [['name', 'Press', 'text'], ['w', 'Largest sheet width', 'num'], ['h', 'Largest sheet height', 'num'], ['edge', 'Edge it can\'t print (each side)', 'num'], ['colour', 'Colour click', 'num'], ['black', 'Black click', 'num'], ['setup', 'Set-up per job', 'num'], ['spare', 'Spare sheets per job', 'num']] },
  offset: { title: 'Offset presses', item: 'offset press', say: 'A pull is one sheet going through the press once.',
    cols: [['name', 'Press', 'text'], ['w', 'Largest sheet width', 'num'], ['h', 'Largest sheet height', 'num'], ['edge', 'Edge it can\'t print (each side)', 'num'], ['units', 'Colours in one pass', 'num'], ['plate', 'Cost of one plate', 'num'], ['setup', 'Set-up per job', 'num'], ['run', 'Cost per 1,000 pulls', 'num'], ['whole', 'Count whole thousands only (yes / no)', 'yes'], ['spare', 'Spare sheets for each form', 'num'], ['waste', 'Extra waste (%)', 'num']] },
  finishing: { title: 'Finishing for sheets and covers', item: 'finishing', per: ['piece', 'sheet', 'm2', 'job'], say: 'Set-up is paid once per job, such as a die or a foil block. Smallest charge is the least you pay, even for a small job.',
    cols: [['name', 'Finishing', 'text'], ['per', 'Counted per', 'per'], ['each', 'Cost for each', 'num'], ['setup', 'Set-up', 'num'], ['min', 'Smallest charge', 'num']] },
  binding: { title: 'Binding for booklets', item: 'binding', per: ['piece', 'job'], say: 'What it costs to put one booklet together.',
    cols: [['name', 'Binding', 'text'], ['per', 'Counted per', 'per'], ['each', 'Cost for each', 'num'], ['setup', 'Set-up', 'num'], ['min', 'Smallest charge', 'num']] },
  materials: { title: 'Large print materials', item: 'material', say: 'For rolls, write every width you stock, such as 100, 127, 152. For boards, write the board size and the cost of one board.',
    cols: [['name', 'Material', 'text'], ['form', 'Roll or board', 'form'], ['rolls', 'Roll widths', 'nums'], ['w', 'Board width', 'num'], ['h', 'Board height', 'num'], ['m2', 'Material cost per m²', 'num'], ['board', 'Cost per board', 'num'], ['print', 'Printing cost per m² (ink and machine)', 'num']] },
  large: { title: 'Finishing for large prints', item: 'finishing', per: ['piece', 'm2', 'metre', 'eyelet', 'job'], say: 'A metre is a metre of edge, all around the print.',
    cols: [['name', 'Finishing', 'text'], ['per', 'Counted per', 'per'], ['each', 'Cost for each', 'num'], ['setup', 'Set-up', 'num'], ['min', 'Smallest charge', 'num']] },
};
export const LIST_KEYS = Object.keys(LISTS);
export const PER = { piece: 'Piece', sheet: 'Press sheet', m2: 'Square metre', metre: 'Metre of edge', eyelet: 'Eyelet', job: 'Job' };
export const JOB_KINDS = [['sheet', 'Cards, flyers, brochures'], ['booklet', 'Booklets'], ['large', 'Large prints']];
/** The general questions: [key, words, kind]. */
export const RULES = [ // the margin, VAT, discounts and rounding are the owner's own dials: the file to fill in does not ask for them
['date', 'Date of these costs (day/month/year)', 'date'], ['currency', 'Currency', 'text'], ['margin', 'Normal margin added to the cost (%)', 'num'], ['mSheet', 'Margin for offset and digital jobs, if different (%)', 'num'], ['mBooklet', 'Margin for booklets, if different (%)', 'num'], ['mLarge', 'Margin for large prints, if different (%)', 'num'],
  ['min', 'Smallest order value (before VAT)', 'num'], ['round', 'Round prices up to the nearest (for example 5, 10 or 50)', 'num'], ['vat', 'VAT (%)', 'num'], ['bleed', 'Bleed on each side of a piece (cm)', 'num'], ['file', 'Extra time cost added to every job, such as preparing files (per job)', 'num'], ['eyelet', 'Distance between eyelets (cm)', 'num']];
export const OFF_FOR = [['sheet', 'Offset and digital'], ['booklet', 'Booklets'], ['large', 'Large prints']];
export const PARTS = [...LIST_KEYS, 'rules'];
const MARGIN = { sheet: 'mSheet', booklet: 'mBooklet', large: 'mLarge' };
/** Names to start from; their costs stay empty. */
const STARTS = { papers: ['Gloss coated', 'Matte coated', 'Offset', 'Bristol / ivory', 'Duplex', 'Kraft', 'Sticker paper'], digital: ['Digital press 1'], offset: ['Offset press 1'],
  finishing: [['Matte lamination, one side', 'm2'], ['Gloss lamination, one side', 'm2'], ['Spot UV', 'sheet'], ['Foil', 'piece'], ['Embossing', 'piece'], ['Rounded corners', 'piece'], ['Die cutting', 'sheet'], ['Folding, one fold', 'piece'], ['Folding, two folds', 'piece'], ['Cutting to size', 'job']],
  binding: [['Stapled', 'piece'], ['Glued spine', 'piece'], ['Wire', 'piece'], ['Hard cover', 'piece']],
  materials: [['Banner', 'roll'], ['Mesh banner', 'roll'], ['Sticker vinyl', 'roll'], ['Canvas', 'roll'], ['Backlit film', 'roll'], ['Foam board', 'board']],
  large: [['Lamination', 'm2'], ['Hemming', 'metre'], ['Metal eyelets', 'eyelet'], ['Cutting to shape', 'm2'], ['Installation', 'm2']] };

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
/** Western digits, a dot for decimals and no thousands marks, from what people type in English or Arabic. */
const latin = (v) => String(v ?? '').replace(/[٠-٩]/g, (c) => String(AR.indexOf(c))).replace(/[۰-۹]/g, (c) => String(FA.indexOf(c))).replace(/٫/g, '.').replace(/٬/g, ',');
/** A number of 0 or more, or null when empty or not a number ("1,250.5 EGP" → 1250.5). */
export function num(v) {
  if (v === '' || v == null || typeof v === 'boolean') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : null;
  const s = latin(v).trim(); if (/^[-−]/.test(s)) return null;
  const m = /\d[\d,]*(?:\.\d+)?|\.\d+/.exec(s); if (!m) return null;
  const t = m[0]; const n = +(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.').replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
}
/** Several numbers from one box: "100, 127, 152". */
export const nums = (v) => (Array.isArray(v) ? v : latin(v).split(/[^\d.]+/)).map((x) => (x === '' ? NaN : +x)).filter((n) => n > 0).slice(0, 20);
const yes = (v) => v === true || /^(y|yes|true|1|نعم|ايوه|أيوه)/i.test(String(v ?? '').trim());
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** A date people type (26/12/2026, 2026-12-26, 26 Dec 2026) as 2026-12-26, or '' when it isn't one. Day before month. */
export function readDate(v) {
  const s = latin(v).trim().toLowerCase(); let y, m, d, x;
  if ((x = /^(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})/.exec(s))) [, y, m, d] = x;
  else if ((x = /^(\d{1,2})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{4}|\d{2})$/.exec(s))) [, d, m, y] = x;
  else if ((x = /^(\d{1,2})\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})$/.exec(s))) { d = x[1]; m = MONTHS.indexOf(x[2]) + 1; y = x[3]; }
  else return '';
  y = +y < 100 ? 2000 + +y : +y; m = +m; d = +d;
  const t = new Date(Date.UTC(y, m - 1, d)); if (y < 2000 || y > 2100 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return '';
  return t.toISOString().slice(0, 10);
}
/** 2026-12-26 → "26 Dec 2026". */
export const sayDate = (iso) => { const t = readDate(iso); return t ? +t.slice(8) + ' ' + cap(MONTHS[+t.slice(5, 7) - 1]) + ' ' + t.slice(0, 4) : ''; };
const rid = () => 'c' + Math.random().toString(36).slice(2, 9);
const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
export const fmt = (n, d = 2) => (n == null ? '' : (+n).toLocaleString('en-US', { maximumFractionDigits: d }));

/** One row of a list with every column filled ('' = not known).
    @returns {any} */
export function cleanRow(list, row) {
  const L = LISTS[list], o = isObj(row) ? row : {}, out = { id: typeof o.id === 'string' && o.id ? o.id.slice(0, 40) : rid() };
  L.cols.forEach(([k, , kind]) => {
    const v = o[k];
    out[k] = kind === 'text' ? String(v ?? '').trim().slice(0, 120) : kind === 'num' ? num(v) ?? '' : kind === 'nums' ? nums(v ?? '') : kind === 'yes' ? yes(v)
      : kind === 'form' ? (/board|لوح/i.test(String(v)) ? 'board' : 'roll') : perOf(v, L.per);
  });
  if (o.hidden) out.hidden = true;
  if (readDate(o.at)) out.at = readDate(o.at); // when one of its costs last changed
  return out;
}
function perOf(v, allowed) {
  const s = String(v ?? '').trim().toLowerCase();
  const k = /^m2|m²|square|متر مربع/.test(s) ? 'm2' : /eyelet|عين|عيون/.test(s) ? 'eyelet' : /met(re|er)|edge|متر/.test(s) ? 'metre' : /sheet|فرخ/.test(s) ? 'sheet' : /job|order|once|شغل|طلب/.test(s) ? 'job' : 'piece';
  return allowed.includes(k) ? k : allowed[0];
}
/** All the lists, with every gap filled; anything unknown is dropped.
    @returns {any} */
export function cleanCosts(c) {
  const o = isObj(c) ? c : {}, out = {};
  LIST_KEYS.forEach((k) => { out[k] = (Array.isArray(o[k]) ? o[k] : []).filter(isObj).slice(0, 200).map((r) => cleanRow(k, r)); });
  const R = isObj(o.rules) ? o.rules : {}, rules = {};
  RULES.forEach(([k, , kind]) => { rules[k] = kind === 'date' ? readDate(R[k]) : kind === 'text' ? String(R[k] ?? '').trim().slice(0, 12) : num(R[k]) ?? ''; });
  if (R.bleed === undefined) rules.bleed = 0.3; // the usual 3 mm; a size, not a cost
  rules.turn = R.turn !== false; // both sides with one set of plates when the sheet allows it
  rules.showVat = !!R.showVat; // read prices with VAT
  rules.offs = (Array.isArray(R.offs) ? R.offs : []).filter(isObj).slice(0, 60).map((x) => ({ for: OFF_FOR.some((f) => f[0] === x.for) ? x.for : 'sheet', from: num(x.from) ?? '', pct: num(x.pct) ?? '' }));
  rules.notes = String(R.notes ?? '').slice(0, 12000);
  out.rules = rules;
  return out;
}
/** The usual rows of a list with their costs empty. */
export const startRows = (list) => STARTS[list].map((s) => cleanRow(list, Array.isArray(s) ? { name: s[0], per: s[1], form: s[1] } : { name: s }));
export const shownRows = (rows) => (rows || []).filter((r) => r && !r.hidden && r.name);
export const paperName = (p) => [p.name, p.gsm !== '' ? fmt(p.gsm) + ' gsm' : '', p.w && p.h ? fmt(p.w) + ' × ' + fmt(p.h) : ''].filter(Boolean).join(' · ');

/* ---------- jobs ---------- */
export const JOB_BLANK = (kind = 'sheet') => ({ kind, w: kind === 'large' ? 200 : 21, h: kind === 'large' ? 100 : 29.7, qty: kind === 'large' ? 1 : 1000, paper: '', press: '', front: 4, back: 0, finish: {},
  pages: 16, inside: 4, coverPaper: '', coverOut: 4, coverIn: 4, bind: '', material: '', margin: '' });
/** Usual jobs, to fill in the size with one press. */
export const JOB_STARTS = [['Business card', { kind: 'sheet', w: 9, h: 5, front: 4, back: 4, qty: 500 }], ['Flyer A5', { kind: 'sheet', w: 14.8, h: 21, front: 4, back: 0, qty: 1000 }], ['Flyer A4', { kind: 'sheet', w: 21, h: 29.7, front: 4, back: 0, qty: 1000 }],
  ['Brochure, A4 open', { kind: 'sheet', w: 29.7, h: 21, front: 4, back: 4, qty: 1000 }], ['Letterhead', { kind: 'sheet', w: 21, h: 29.7, front: 1, back: 0, qty: 1000 }], ['Poster A3', { kind: 'sheet', w: 29.7, h: 42, front: 4, back: 0, qty: 100 }],
  ['Booklet A4', { kind: 'booklet', w: 21, h: 29.7, pages: 16, qty: 500 }], ['Booklet A5', { kind: 'booklet', w: 14.8, h: 21, pages: 16, qty: 500 }], ['Banner', { kind: 'large', w: 300, h: 100, qty: 1 }], ['Roll-up', { kind: 'large', w: 85, h: 200, qty: 1 }]];
/** A job nobody typed anything into yet (the paper, press and material are filled in by the screen). */
export const isBlankJob = (j) => { const a = cleanJob(j), b = cleanJob(JOB_BLANK(a.kind)); ['paper', 'coverPaper', 'press', 'bind', 'material'].forEach((k) => { a[k] = b[k]; }); return JSON.stringify(a) === JSON.stringify(b); };
export function cleanJob(j) {
  const o = isObj(j) ? j : {}, kind = JOB_KINDS.some((k) => k[0] === o.kind) ? o.kind : 'sheet', b = JOB_BLANK(kind), out = { ...b, ...o, kind };
  ['w', 'h', 'qty', 'pages'].forEach((k) => { out[k] = num(out[k]) ?? ''; });
  ['front', 'back', 'inside', 'coverOut', 'coverIn'].forEach((k) => { out[k] = Math.min(8, Math.round(num(out[k]) ?? b[k])); });
  out.margin = num(out.margin) ?? ''; // for this job only; empty = the usual margin
  if (out.qty !== '') out.qty = Math.min(1e7, Math.round(out.qty));
  if (out.pages !== '') out.pages = Math.min(2000, Math.round(out.pages));
  out.finish = Object.fromEntries(Object.entries(isObj(out.finish) ? out.finish : {}).filter(([, n]) => +n > 0).map(([k, n]) => [k, +n === 2 ? 2 : 1]));
  return out;
}

/* ---------- fitting ---------- */
/** How many pieces of w × h fit on a sheet, all turned the same way. */
export function fit(W, H, w, h) {
  const one = (a, b) => { const x = Math.floor((W + 1e-6) / a), y = Math.floor((H + 1e-6) / b); return { n: x * y, x, y }; };
  const A = one(w, h), B = one(h, w);
  return B.n > A.n ? { ...B, turned: true } : { ...A, turned: false };
}
/** The ways to cut a bought sheet into equal press sheets that go through the press. */
export function pressSheets(paper, press) {
  const out = [], W = +paper.w, H = +paper.h, a = +press.w, b = +press.h; if (!(W > 0 && H > 0 && a > 0 && b > 0)) return out;
  for (let i = 1; i <= 8; i++) for (let j = 1; j <= 8; j++) { const w = W / i, h = H / j; if ((w <= a + 1e-6 && h <= b + 1e-6) || (w <= b + 1e-6 && h <= a + 1e-6)) out.push({ w, h, cut: i * j }); }
  return out;
}

/* ---------- adding up ---------- */
function sheet0() { return { lines: [], gaps: [], notes: [] }; }
/** A cost that must be known. where = [list, row id] so the studio can open the box. */
const need = (S, v, words, where) => { if (v === '' || v == null) { if (!S.gaps.some((g) => g.words === words)) S.gaps.push({ words, where }); return 0; } return +v; };
/** A cost that may be empty: counted as 0, and said so. */
const maybe = (S, v, words) => { if (v === '' || v == null) { if (!S.notes.includes(words)) S.notes.push(words); return 0; } return +v; };
const line = (S, label, detail, amount) => { S.lines.push({ label, detail, amount: r2(amount) }); };
const sum = (S) => r2(S.lines.reduce((n, l) => n + l.amount, 0));

/** Digital: clicks, paper and set-up. spreads = different pieces in one copy (1 for a card, pages / 4 for a booklet). */
function runDigital(press, paper, cut, ups, run) {
  const S = sheet0(), nm = press.name, good = Math.ceil((run.spreads * run.qty) / ups.n - 1e-9), all = good + maybe(S, press.spare, nm + ': spare sheets are empty, counted as 0');
  const side = (c) => (c <= 0 ? 0 : c === 1 ? need(S, press.black, nm + ': black click', ['digital', press.id]) : need(S, press.colour, nm + ': colour click', ['digital', press.id]));
  const clicks = side(run.front) + side(run.back), sides = (run.front > 0) + (run.back > 0);
  paperLine(S, paper, cut, all, run.label);
  if (sides) line(S, run.label + 'printing', fmt(all) + ' sheets × ' + sides + (sides === 1 ? ' side' : ' sides') + ' on ' + nm, all * clicks);
  const set = maybe(S, press.setup, nm + ': set-up is empty, counted as 0'); if (set) line(S, run.label + 'set-up', nm, set);
  return { ...S, sheets: all, cut, ups, plates: 0 };
}
/** Offset: plates, pulls, paper and set-up. Every form (one set of plates) prints as many different spreads as fit. */
function runOffset(press, paper, cut, ups, run, turnOk) {
  const S = sheet0(), nm = press.name, units = Math.max(1, Math.round(num(press.units) || 0) || 1), forms = [];
  if (!num(press.units)) need(S, '', nm + ': colours in one pass', ['offset', press.id]);
  let left = run.spreads; while (left > 0) { const d = Math.min(ups.n, left); const same = forms.find((f) => f.d === d); if (same) same.times++; else forms.push({ d, times: 1 }); left -= d; }
  const spare = maybe(S, press.spare, nm + ': spare sheets are empty, counted as 0'), waste = num(press.waste) || 0, colours = [run.front, run.back].filter((c) => c > 0);
  let sheets = 0, plates = 0, pulls = 0, charged = 0, turned = false;
  forms.forEach((f) => {
    const k = Math.floor(ups.n / f.d), good = Math.ceil(run.qty / k), all = good + spare + Math.ceil(good * waste / 100 - 1e-9);
    const turn = turnOk && run.back > 0 && run.front === run.back && k % 2 === 0 && (ups.x % 2 === 0 || ups.y % 2 === 0); if (turn) turned = true;
    sheets += all * f.times; plates += (turn ? run.front : run.front + run.back) * f.times;
    colours.forEach((c) => { const passes = Math.ceil(c / units); pulls += all * passes * f.times; charged += (press.whole ? Math.ceil(all / 1000) : all / 1000) * passes * f.times; });
  });
  paperLine(S, paper, cut, sheets, run.label);
  if (plates) line(S, run.label + 'plates', plates + (plates === 1 ? ' plate' : ' plates') + (turned ? ', same plates for both sides' : ''), plates * need(S, press.plate, nm + ': cost of one plate', ['offset', press.id]));
  if (pulls) line(S, run.label + 'printing', fmt(pulls) + ' pulls on ' + nm + (press.whole ? ', charged as ' + fmt(charged) + ' thousand' : ''), charged * need(S, press.run, nm + ': cost per 1,000 pulls', ['offset', press.id]));
  const set = maybe(S, press.setup, nm + ': set-up is empty, counted as 0'); if (set) line(S, run.label + 'set-up', nm, set);
  return { ...S, sheets, cut, ups, plates };
}
function paperLine(S, paper, cut, sheets, label) {
  const full = Math.ceil(sheets / cut.cut - 1e-9), each = need(S, paper.cost, paperName(paper) + ': cost per sheet', ['papers', paper.id]);
  line(S, label + 'paper', fmt(full) + ' full sheets of ' + paperName(paper) + (cut.cut > 1 ? ', each cut in ' + cut.cut : ''), full * each);
}
const better = (a, b) => (!b || a.gaps.length < b.gaps.length || (a.gaps.length === b.gaps.length && (sum(a) < sum(b) - 1e-9 || (Math.abs(sum(a) - sum(b)) < 1e-9 && a.sheets < b.sheets))));
/** The best way to print one run on each press that can take it. → [{ press, type, … }] cheapest first. */
export function printRuns(costs, paper, run, only = '') {
  const b = num(costs.rules.bleed) || 0, pw = run.w + 2 * b, ph = run.h + 2 * b, out = [];
  [['digital', runDigital], ['offset', runOffset]].forEach(([type, fn]) => shownRows(costs[type]).forEach((press) => {
    if (only && only !== press.id && only !== type) return;
    const e = num(press.edge) || 0; let best = null;
    pressSheets(paper, press).forEach((cut) => { const ups = fit(cut.w - 2 * e, cut.h - 2 * e, pw, ph); if (!ups.n) return; const r = fn(press, paper, cut, ups, run, costs.rules.turn); if (better(r, best)) best = r; });
    if (best) out.push({ ...best, press, type, cost: sum(best) });
  }));
  return out.sort((a, c) => a.gaps.length - c.gaps.length || a.cost - c.cost);
}
/** One finishing row on a job. count = { piece, sheet, m2, metre, eyelet } */
function addFinish(S, list, row, times, count) {
  const isJob = row.per === 'job', n = isJob ? 1 : (count[row.per] || 0) * times;
  const each = isJob && row.setup !== '' ? +row.each || 0 : need(S, row.each, row.name + ': cost', [list, row.id]);
  const total = Math.max(num(row.min) || 0, (num(row.setup) || 0) + each * n);
  line(S, row.name, isJob ? 'once for the job' : fmt(n) + ' ' + ({ piece: 'pieces', sheet: 'press sheets', m2: 'm²', metre: 'm of edge', eyelet: 'eyelets' })[row.per] + (num(row.min) && total === num(row.min) ? ', smallest charge' : ''), total);
}
const join = (S, r) => { S.lines.push(...r.lines); r.gaps.forEach((g) => { if (!S.gaps.some((x) => x.words === g.words)) S.gaps.push(g); }); r.notes.forEach((n) => { if (!S.notes.includes(n)) S.notes.push(n); }); };
const stop = (words, where = null) => ({ ok: false, lines: [], gaps: [{ words, where }], notes: [], options: [] });
const m2of = (r) => r.sheets * r.cut.w * r.cut.h / 1e4;

/** What a job costs. → { ok, lines, gaps, notes, options: [{ id, name, type, cost, ok }], used } */
function jobCost(C, j) {
  if (!(j.w > 0 && j.h > 0)) return stop('Type the width and height.');
  if (!(j.qty > 0)) return stop('Type the quantity.');
  if (j.kind === 'large') return largeCost(C, j);
  const S = { ...sheet0(), options: [] }, find = (list, id) => shownRows(C[list]).find((r) => r.id === id);
  const paper = find('papers', j.paper); if (!paper) return stop(shownRows(C.papers).length ? 'Choose the paper.' : 'Add a paper to your costs.', ['papers']);
  if (!paper.w || !paper.h) return stop(paperName(paper) + ': sheet size', ['papers', paper.id]);
  if (!shownRows(C.digital).length && !shownRows(C.offset).length) return stop('Add a press to your costs.', ['digital']);
  const press = j.press || '';
  const no = (p) => { const list = [...shownRows(C.digital).map((x) => ['digital', x]), ...shownRows(C.offset).map((x) => ['offset', x])], bare = list.find(([, x]) => !x.w || !x.h);
    return bare ? stop(bare[1].name + ': largest sheet', [bare[0], bare[1].id]) : stop('This size does not fit on ' + paperName(p) + (press ? ' with the press you chose.' : ' with any press.')); };
  const count = { piece: j.qty };
  let ran = null;
  if (j.kind === 'sheet') {
    if (!j.front && !j.back) return stop('Choose the printing.');
    const runs = printRuns(C, paper, { w: j.w, h: j.h, spreads: 1, qty: j.qty, front: j.front || j.back, back: j.front ? j.back : 0, label: '' }, press);
    if (!runs.length) return no(paper);
    ran = runs[0]; join(S, ran); S.options = runs.map((r) => ({ id: r.press.id, name: r.press.name, type: r.type, cost: r.cost, ok: !r.gaps.length }));
    S.used = [ran.press.name + ': ' + fmt(ran.sheets) + ' sheets of ' + fmt(ran.cut.w, 1) + ' × ' + fmt(ran.cut.h, 1) + ' cm, ' + ran.ups.n + ' on each'];
    count.sheet = ran.sheets; count.m2 = m2of(ran);
  } else {
    if (!(j.pages >= 4)) return stop('Type the number of pages, 4 or more.');
    const pages = Math.ceil(j.pages / 4) * 4; if (pages !== j.pages) S.notes.push('Pages go in fours: worked out as ' + pages + ' pages.');
    const own = j.coverPaper ? find('papers', j.coverPaper) : null, inner = own ? pages - 4 : pages;
    if (own && (!own.w || !own.h)) return stop(paperName(own) + ': sheet size', ['papers', own.id]);
    const spread = { w: j.w * 2, h: j.h, qty: j.qty }; S.used = [];
    const say = (what, r) => S.used.push(what + ': ' + r.press.name + ', ' + fmt(r.sheets) + ' sheets, ' + r.ups.n * 2 + ' pages on each side');
    if (inner > 0) { const runs = printRuns(C, paper, { ...spread, spreads: inner / 4, front: j.inside || 4, back: j.inside || 4, label: 'inside ' }, press); if (!runs.length) return no(paper); ran = runs[0]; join(S, ran); say('Inside', ran); S.options = runs.map((r) => ({ id: r.press.id, name: r.press.name, type: r.type, cost: r.cost, ok: !r.gaps.length })); }
    if (own) { const runs = printRuns(C, own, { ...spread, spreads: 1, front: j.coverOut || 4, back: j.coverIn, label: 'cover ' }, press); if (!runs.length) return no(own); const r = runs[0]; join(S, r); say('Cover', r); count.sheet = r.sheets; count.m2 = m2of(r); }
    else { const perCopy = ran.ups.n, sheets = Math.ceil(j.qty / perCopy); count.sheet = sheets; count.m2 = sheets * ran.cut.w * ran.cut.h / 1e4; } // the cover is one spread of the same paper
    const bind = find('binding', j.bind); if (bind) addFinish(S, 'binding', bind, 1, { piece: j.qty }); else S.gaps.push({ words: shownRows(C.binding).length ? 'Choose the binding.' : 'Add a binding to your costs.', where: ['binding'] });
  }
  S.lines.forEach((l) => { l.label = cap(l.label); });
  shownRows(C.finishing).filter((f) => j.finish[f.id]).forEach((f) => addFinish(S, 'finishing', f, f.per === 'job' ? 1 : j.finish[f.id], count));
  return finishCost(C, S);
}
function largeCost(C, j) {
  const S = { ...sheet0(), options: [], used: [] }, m = shownRows(C.materials).find((r) => r.id === j.material);
  if (!m) return stop(shownRows(C.materials).length ? 'Choose the material.' : 'Add a material to your costs.', ['materials']);
  const one = j.w * j.h / 1e4, area = one * j.qty;
  if (m.form === 'board') {
    const W = need(S, m.w || '', m.name + ': board width', ['materials', m.id]), H = need(S, m.h || '', m.name + ': board height', ['materials', m.id]); if (!W || !H) return { ...S, ok: false };
    const f = fit(W, H, j.w, j.h); let boards;
    if (f.n) boards = Math.ceil(j.qty / f.n); else { const t = (a, b) => Math.ceil(a / W - 1e-9) * Math.ceil(b / H - 1e-9); boards = Math.min(t(j.w, j.h), t(j.h, j.w)) * j.qty; S.notes.push('Larger than one board, so it is joined from ' + boards / j.qty + ' boards.'); }
    line(S, m.name, fmt(boards) + (boards === 1 ? ' board' : ' boards') + ' of ' + fmt(W) + ' × ' + fmt(H) + ' cm', boards * need(S, m.board, m.name + ': cost per board', ['materials', m.id]));
    S.used.push(fmt(boards) + (boards === 1 ? ' board' : ' boards'));
  } else {
    let used = area, how = '';
    if (m.rolls.length) {
      let best = null;
      m.rolls.forEach((roll) => [[j.w, j.h], [j.h, j.w]].forEach(([a, b]) => {
        const across = Math.floor((roll + 1e-6) / a), strips = across ? 1 : Math.ceil(a / roll - 1e-9), len = across ? Math.ceil(j.qty / across) * b : strips * b * j.qty, m2 = roll * len / 1e4;
        if (!best || strips < best.strips || (strips === best.strips && m2 < best.m2 - 1e-9)) best = { roll, len, strips, m2 }; // whole pieces before joined ones
      }));
      used = best.m2; how = ' (' + fmt(best.len / 100) + ' m of the ' + fmt(best.roll) + ' cm roll)'; if (best.strips > 1) S.notes.push('Wider than the roll, so it is joined from ' + best.strips + ' strips.');
      S.used.push(fmt(best.len / 100) + ' m of the ' + fmt(best.roll) + ' cm roll');
    }
    line(S, m.name, fmt(used) + ' m²' + how, used * need(S, m.m2, m.name + ': material cost per m²', ['materials', m.id]));
  }
  line(S, 'Printing', fmt(area) + ' m²', area * need(S, m.print, m.name + ': printing cost per m²', ['materials', m.id]));
  const edge = 2 * (j.w + j.h), gap = num(C.rules.eyelet), rows = shownRows(C.large).filter((f) => j.finish[f.id]);
  if (rows.some((f) => f.per === 'eyelet') && !gap) S.gaps.push({ words: 'Distance between eyelets', where: ['rules'] });
  const count = { piece: j.qty, m2: area, metre: edge / 100 * j.qty, eyelet: gap ? Math.max(4, Math.ceil(edge / gap - 1e-9)) * j.qty : 0 };
  rows.forEach((f) => addFinish(S, 'large', f, 1, count));
  S.m2 = area; return finishCost(C, S);
}
function finishCost(C, S) {
  const file = num(C.rules.file); if (file) line(S, 'Preparing files', 'once for the job', file);
  return { ...S, ok: !S.gaps.length };
}

/** The margin a kind of job gets when it has none of its own; null when none is set. */
export const usualMargin = (costs, kind) => { const R = cleanCosts(costs).rules; return num(R[MARGIN[kind]]) ?? num(R.margin); };
/** The price of a job. costOk = every cost is known, ok = the margin (and VAT, when shown) too. price is before VAT; total = what is shown (with VAT when rules.showVat). */
export function priceJob(costs, job) {
  const C = cleanCosts(costs), j = cleanJob(job), S = jobCost(C, j), R = C.rules;
  const pct = num(j.margin) ?? usualMargin(C, j.kind), gaps = [...S.gaps], costOk = S.ok;
  if (pct == null && S.lines.length) gaps.push({ words: 'Your margin', where: ['rules'] });
  const vat = num(R.vat); if (R.showVat && vat == null && S.lines.length) gaps.push({ words: 'VAT (%)', where: ['rules'] });
  const base = { ...S, gaps, costOk, ok: !gaps.length, job: j, currency: R.currency || '', cost: r2(S.lines.reduce((n, l) => n + l.amount, 0)) };
  if (!base.ok) return { ...base, price: null, total: null };
  const amount = j.kind === 'large' ? S.m2 : j.qty, off = R.offs.filter((o) => o.for === j.kind && o.from !== '' && o.pct !== '' && amount >= o.from).sort((a, b) => b.from - a.from)[0];
  const margin = base.cost * pct / 100, before = base.cost + margin, less = off ? before * Math.min(100, off.pct) / 100 : 0;
  let price = before - less, small = false; const notes = [...S.notes], min = num(R.min), step = num(R.round);
  if (min && price < min) { price = min; small = true; }
  if (step) price = Math.ceil(price / step - 1e-9) * step;
  price = r2(price); if (price < base.cost) notes.push('This price is below the cost, because of the discount.');
  const tax = vat != null ? r2(price * vat / 100) : null, total = r2(price + (R.showVat ? tax : 0));
  return { ...base, notes, pct, margin: r2(margin), off: off ? { pct: off.pct, less: r2(less) } : null, small, price, vat: tax, vatPct: vat, withVat: !!R.showVat, total, each: total / j.qty, m2: S.m2 || null };
}
/** The same job in several quantities. → [{ qty, total, each, press }] */
export function priceTable(costs, job, qtys) {
  return qtys.map((qty) => { const p = priceJob(costs, { ...job, qty }); return { qty, ok: p.ok, total: p.total, each: p.each, by: (p.options[0] || {}).name || '', type: (p.options[0] || {}).type || '' }; });
}
export const TABLE_QTYS = { sheet: [100, 250, 500, 1000, 2500, 5000, 10000], booklet: [50, 100, 250, 500, 1000, 2500], large: [1, 2, 5, 10, 25, 50] };
/** The job in words for a client: no cost, no margin, no press. */
export function jobWords(costs, res, lang = 'en') {
  const C = cleanCosts(costs), j = res.job, ar = lang === 'ar', f = (l, id) => (C[l].find((r) => r.id === id) || {}).name || '', out = [];
  out.push((ar ? 'المقاس: ' : 'Size: ') + fmt(j.w) + ' × ' + fmt(j.h) + (ar ? ' سم' : ' cm'));
  if (j.kind === 'booklet') out.push((ar ? 'عدد الصفحات: ' : 'Pages: ') + Math.ceil(j.pages / 4) * 4);
  const p = C.papers.find((r) => r.id === j.paper), stock = j.kind === 'large' ? f('materials', j.material) : p ? [p.name, p.gsm !== '' ? fmt(p.gsm) + (ar ? ' جم' : ' gsm') : ''].filter(Boolean).join(' ') : '';
  if (stock) out.push((ar ? (j.kind === 'large' ? 'الخامة: ' : 'الورق: ') : j.kind === 'large' ? 'Material: ' : 'Paper: ') + stock);
  const extra = [j.kind === 'booklet' ? f('binding', j.bind) : '', ...C[j.kind === 'large' ? 'large' : 'finishing'].filter((r) => j.finish[r.id] && !r.hidden).map((r) => r.name)].filter(Boolean);
  if (extra.length) out.push((ar ? 'التشطيب: ' : 'Finishing: ') + extra.join(ar ? '، ' : ', '));
  out.push((ar ? 'الكمية: ' : 'Quantity: ') + fmt(j.qty));
  if (res.ok) out.push((ar ? 'السعر: ' : 'Price: ') + fmt(res.total) + (res.currency ? ' ' + res.currency : '') + (res.withVat ? (ar ? ' شامل ضريبة القيمة المضافة' : ', VAT included') : ar ? ' غير شامل ضريبة القيمة المضافة' : ', before VAT'));
  return out.join('\n');
}

/* ---------- the file to fill in (Markdown) ---------- */
/** The general questions the file asks. Margin, VAT, discounts and rounding stay in the studio (Omar, 26 Dec). */
const FILE_RULES = ['date', 'currency', 'file', 'bleed', 'eyelet'];
const cell = (v) => (v === true ? 'yes' : v === false ? 'no' : Array.isArray(v) ? v.join(', ') : String(v ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim());
const row = (cells) => '| ' + cells.map((c) => (c === '' ? '' : c)).join(' | ') + ' |';
const QUESTIONS = ['Do you ever print one small job together with others on the same sheet? If so, how do you share the cost?', 'For work printed on both sides in offset, do you turn the same sheet with the same plates when it fits?', 'From what quantity do you normally move a job from digital to offset?', 'Do you order extra copies for binding? How many?', 'Is there anything else you add to a job\'s cost that is missing here?'];
/** The costs as a file people can fill in, send and read back. Empty lists get the usual names. */
export function writeCosts(costs) {
  const C = cleanCosts(costs), out = ['# Print costs', '', '- Write only what each thing costs **you**. Margin, VAT, discounts and rounding are set in the studio.', '- Leave a cell empty when you don\'t know it. Write `0` when something really costs nothing.', '- Delete the rows you don\'t use and add as many as you like. Keep the headings and the column titles as they are.', '- Sizes are in centimetres.', '',
    '## 1. General', '', row(['Question', 'Your answer']), row(['---', '---']), ...FILE_RULES.map((k) => row([RULES.find((r) => r[0] === k)[1], k === 'date' ? sayDate(C.rules[k]) : cell(C.rules[k])]))];
  LIST_KEYS.forEach((k, i) => {
    const L = LISTS[k], rows = C[k].length ? C[k] : startRows(k);
    out.push('', '## ' + (i + 2) + '. ' + L.title, '', L.say, '');
    if (L.per) out.push('**Counted per** is one of these: ' + L.per.map((p) => '`' + p + '`').join(', ') + '.', '');
    out.push(row(L.cols.map((c) => c[1])), row(L.cols.map(() => '---')), ...rows.map((r) => row(L.cols.map(([key]) => cell(key === 'whole' && !C[k].length ? '' : r[key])))));
  });
  out.push('', '## ' + (LIST_KEYS.length + 2) + '. How you work (optional)', '', C.rules.notes || QUESTIONS.map((q, i) => (i + 1) + '. ' + q).join('\n'), '');
  return out.join('\n');
}
const words = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff%]+/g, ' ').trim();
/** A filled file read back. → { costs: only what was found, counts, unknown: [heading] }
    @param {string} text @returns {{ costs: any, counts: any, unknown: string[] }} */
export function readCosts(text) {
  const costs = /** @type {any} */ ({ rules: {} }), counts = {}, unknown = []; let at = '', head = null, notes = null;
  const sections = LIST_KEYS.map((k) => [words(LISTS[k].title), k]);
  String(text || '').replace(/\r/g, '').split('\n').forEach((ln) => {
    const H = /^\s*#{2,4}\s*(?:\d+\s*[.)]\s*)?(.+?)\s*#*\s*$/.exec(ln);
    if (H) { const t = words(H[1]); head = null; const hit = sections.find(([w]) => w === t) || (/^general/.test(t) ? ['', 'general'] : /^how you work/.test(t) ? ['', 'notes'] : null); at = hit ? hit[1] : ''; if (at === 'notes') notes = []; if (!hit) unknown.push(H[1]); return; }
    if (at === 'notes') { notes.push(ln); return; }
    if (!at || !/^\s*\|/.test(ln)) return;
    const cells = ln.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.replace(/[*`]/g, '').trim());
    if (cells.every((c) => /^:?-*:?$/.test(c)) && cells.some((c) => /--/.test(c))) return;
    if (!head) { head = cells.map(words); return; }
    if (at === 'general') { const r = RULES.find(([, w]) => words(w) === words(cells[0])); if (r && cells[1]) costs.rules[r[0]] = r[2] === 'num' ? num(cells[1]) ?? '' : r[2] === 'date' ? readDate(cells[1]) : cells[1]; return; }
    const L = LISTS[at], o = {}; L.cols.forEach(([key, title], i) => { const n = head.indexOf(words(title)); o[key] = cells[n >= 0 ? n : i] ?? ''; });
    if (!o.name) return;
    (costs[at] = costs[at] || []).push(cleanRow(at, o));
  });
  if (notes) { const t = notes.join('\n').trim().replace(/^Answer in your own words\.\s*/, ''); if (t && t !== QUESTIONS.map((q, i) => (i + 1) + '. ' + q).join('\n')) costs.rules.notes = t; }
  LIST_KEYS.forEach((k) => { if (costs[k]) counts[k] = { rows: costs[k].length, empty: costs[k].filter((r) => !costed(k, r)).length }; });
  return { costs, counts, unknown };
}
/** True when a row has the costs a price needs. */
export function costed(list, r) {
  const has = (...k) => k.every((x) => r[x] !== '' && r[x] != null);
  return list === 'papers' ? has('w', 'h', 'cost') : list === 'digital' ? has('w', 'h') && (has('colour') || has('black')) : list === 'offset' ? has('w', 'h', 'units', 'plate', 'run')
    : list === 'materials' ? has('print') && (r.form === 'board' ? has('w', 'h', 'board') : has('m2')) : has('each') || (r.per === 'job' && has('setup'));
}
/** The costs of a row, without its name and sizes. */
export const costOf = (list, r) => ({ papers: ['cost'], digital: ['colour', 'black', 'setup'], offset: ['plate', 'setup', 'run'], materials: ['m2', 'board', 'print'] }[list] || ['each', 'setup', 'min']).map((k) => r[k]);
/** What a file would change, before it is read in. → { add, change: [{ list, name, from, to }], same } */
export function costChanges(now, file) {
  const A = cleanCosts(now), B = mergeCosts(A, file, '2000-01-01'), out = { add: 0, change: [], same: 0 };
  LIST_KEYS.forEach((k) => B[k].forEach((r) => { const old = A[k].find((x) => x.id === r.id), nm = k === 'papers' ? paperName(r) : r.name;
    if (!old) out.add++; else { const a = costOf(k, old), b = costOf(k, r); if (JSON.stringify(a) === JSON.stringify(b)) out.same++; else { const i = a.findIndex((v, n) => v !== b[n]); out.change.push({ list: k, name: nm, from: a[i], to: b[i] }); } } }));
  return out;
}
/** The earlier lists, newest first, with this one added (the last 12 are kept). */
export const addHistory = (list, costs, at) => { const c = cleanCosts(costs); return LIST_KEYS.some((k) => c[k].some((r) => costed(k, r))) ? [{ at, date: c.rules.date, costs: c }, ...(Array.isArray(list) ? list : [])].slice(0, 12) : Array.isArray(list) ? list : []; };
/** Puts what a file holds into the costs. A row that is already there (same name, weight and size) is updated and keeps
    its id and whatever the file left empty; new rows are added; nothing is removed. today = the date when the file has none.
    @returns {any} */
export function mergeCosts(now, file, today = '') {
  const at = readDate((file.rules || {}).date) || today, C = cleanCosts(now), key = (k, r) => words(r.name) + (k === 'papers' ? '|' + r.gsm + '|' + r.w + 'x' + r.h : '');
  LIST_KEYS.forEach((k) => (file[k] || []).forEach((r) => {
    const empty = k === 'papers' ? C[k].find((x) => words(x.name) === words(r.name) && !costed(k, x) && x.gsm === '' && x.w === '') : null, old = C[k].find((x) => key(k, x) === key(k, r)) || empty;
    if (!old) { C[k].push({ ...r, at }); return; }
    const was = JSON.stringify(costOf(k, old));
    LISTS[k].cols.forEach(([c]) => { const v = r[c]; if (v !== '' && !(Array.isArray(v) && !v.length)) old[c] = v; });
    if (JSON.stringify(costOf(k, old)) !== was) old.at = at;
  }));
  if (at) C.rules.date = at;
  Object.entries(file.rules || {}).forEach(([k, v]) => { if (v !== '') C.rules[k] = v; });
  return cleanCosts(C);
}
