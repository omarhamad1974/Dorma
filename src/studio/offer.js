/* ================= PRICE OFFERS (pure logic) =================
   A price offer (quotation) is a table of items inside a presentation: each item has one or more pictures from the
   Library, a description, a quantity and a unit price before tax. Totals are worked out here: each line, the total
   before VAT, the VAT (14% by default, editable) and the total including VAT. The offer has a date (the
   presentation's date), a validity (days, giving the "valid until" date), payment terms and notes.
   Amounts are added up in whole cents so totals never drift (0.1 + 0.2 stays 0.30). No DOM here: tested in
   tests/offer.test.ts and used by the studio, the client's site and the printable PDF. */

const T = (en = "", ar = "") => ({ en, ar });
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const txOf = v => isObj(v) ? { en: String(v.en ?? ""), ar: String(v.ar ?? "") } : T(typeof v === "string" ? v : "", "");
const num = (v, dflt = 0) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/,/g, "")); return Number.isFinite(n) ? n : dflt; };
const lineId = () => "ln-" + Math.random().toString(36).slice(2, 8);

/* Words the client sees on the offer (each one can be changed per presentation under Words). */
const OFFER_WORDS = {
  price: T("Price offer", "عرض سعر"),
  item: T("#", "#"),
  pictures: T("Picture", "الصورة"),
  desc: T("Description", "الوصف"),
  qty: T("Qty", "الكمية"),
  unit: T("Unit price", "سعر الوحدة"),
  lineTotal: T("Total", "الإجمالي"),
  subtotal: T("Total before VAT", "الإجمالي قبل الضريبة"),
  vat: T("VAT", "ضريبة القيمة المضافة"),
  grand: T("Total including VAT", "الإجمالي شامل الضريبة"),
  total: T("Total", "الإجمالي"),
  offerDate: T("Date", "التاريخ"),
  validUntil: T("Valid until", "صالح حتى"),
  validFor: T("Valid for", "صالح لمدة"),
  days: T("days", "يوماً"),
  terms: T("Payment terms", "شروط الدفع"),
  notes: T("Notes", "ملاحظات"),
  number: T("Offer no.", "رقم العرض"),
  pricesIn: T("Prices in", "الأسعار بـ")
};

const DEFAULT_VAT = 14;
const DEFAULT_DAYS = 30;

/** A new, empty line: one item, quantity 1, no price yet (prices are never made up). */
const newLine = () => ({ id: lineId(), media: [], desc: T(), qty: 1, unit: 0 });

function offerDefaults() {
  return {
    on: false,          // show the price table on this presentation
    title: T(),         // heading above the table; empty = "Price offer"
    intro: T(),         // optional short line under the heading
    number: "",         // optional offer number (e.g. Q-2026-014), shown next to the date
    lines: [],          // [{ id, media:[library ids], desc:{en,ar}, qty, unit }]
    currency: T("EGP", "ج.م"),
    vatOn: true,
    vat: DEFAULT_VAT,   // percent
    validDays: DEFAULT_DAYS, // 0 = no validity shown
    stopLink: false,    // also switch the link off after the validity date
    terms: T(),         // payment terms
    notes: T()
  };
}

function normalizeLine(l) {
  const s = isObj(l) ? l : {};
  return { id: typeof s.id === "string" && s.id ? s.id : lineId(),
    media: Array.isArray(s.media) ? [...new Set(s.media.filter(x => typeof x === "string" && x))] : [],
    desc: txOf(s.desc), qty: Math.max(0, num(s.qty, 1)), unit: Math.max(0, num(s.unit, 0)) };
}

/** Fills in anything missing so older or hand-made offers always render. */
function normalizeOffer(o) {
  const base = offerDefaults(), s = isObj(o) ? o : {};
  const vat = num(s.vat, DEFAULT_VAT), days = Math.round(num(s.validDays, DEFAULT_DAYS));
  return {
    on: s.on === true,
    title: txOf(s.title), intro: txOf(s.intro),
    number: typeof s.number === "string" ? s.number.slice(0, 40) : "",
    lines: (Array.isArray(s.lines) ? s.lines : []).filter(isObj).map(normalizeLine),
    currency: s.currency == null ? base.currency : txOf(s.currency),
    vatOn: s.vatOn !== false,
    vat: Math.min(100, Math.max(0, vat)),
    validDays: Math.min(3650, Math.max(0, days)),
    stopLink: s.stopLink === true,
    terms: txOf(s.terms), notes: txOf(s.notes)
  };
}

/* ---------- money ---------- */
const cents = n => Math.round(+(num(n) * 100).toPrecision(12));
/** One line's total in cents: quantity × unit price, rounded to the cent. */
const lineCents = l => Math.round(+(Math.max(0, num(l.qty)) * Math.max(0, num(l.unit)) * 100).toPrecision(12)); // toPrecision: 10000.335 × 100 is 1000033.4999… in floating point

/** Every line's total, the total before VAT, the VAT and the total including VAT (all in money units, 2 decimals). */
function offerTotals(o) {
  const x = normalizeOffer(o);
  const lines = x.lines.map(l => ({ ...l, total: lineCents(l) / 100 }));
  const sub = x.lines.reduce((a, l) => a + lineCents(l), 0);
  const vat = x.vatOn ? Math.round(+(sub * x.vat / 100).toPrecision(12)) : 0;
  return { lines, subtotal: sub / 100, vat: vat / 100, total: (sub + vat) / 100, rate: x.vatOn ? x.vat : 0, vatOn: x.vatOn };
}

/** 12500 → "12,500.00" (Western digits in both languages, so amounts read the same in English and Arabic). */
function fmtMoney(n) {
  const c = cents(n), neg = c < 0, a = Math.abs(c), whole = Math.floor(a / 100), dec = String(a % 100).padStart(2, "0");
  return (neg ? "-" : "") + String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "." + dec;
}
/** A quantity as typed: 3 → "3", 2.5 → "2.5", 1000 → "1,000". */
function fmtQty(n) {
  const v = num(n); const [w, d] = String(Math.round(v * 1000) / 1000).split(".");
  return w.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (d ? "." + d : "");
}
/** "14" / "12.5" for the VAT label. */
const fmtRate = r => String(Math.round(num(r) * 100) / 100);

/* ---------- dates ---------- */
/** The date the offer is valid until: the offer date plus the validity days ("" when no validity or no date). */
function validUntil(date, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(date || "")); const n = Math.round(num(days));
  if (!m || !(n > 0)) return "";
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3] + n));
  return d.toISOString().slice(0, 10);
}
/** Whether the validity date has passed (on that day the offer is still valid). */
const offerExpired = (date, days, today) => { const u = validUntil(date, days); return !!(u && today && today > u); };

/* ---------- presets (saved payment terms and notes) ----------
   Kept in the studio settings next to the brief templates: proposalKit.offer = { currency, vat, validDays,
   terms:[{id,name,body}], notes:[{id,name,body}], defaultTerms, defaultNotes }. Nothing is made up: the lists start
   empty and the admin saves their own wording from an offer with "Save as a preset". */
function offerKitDefaults() {
  return { currency: T("EGP", "ج.م"), vat: DEFAULT_VAT, validDays: DEFAULT_DAYS, terms: [], notes: [], defaultTerms: "", defaultNotes: "", next: 1, prefix: "" };
}
const presetList = v => (Array.isArray(v) ? v : []).filter(p => isObj(p) && typeof p.id === "string" && p.id)
  .map(p => ({ id: p.id, name: typeof p.name === "string" ? p.name : "", body: txOf(p.body) }));
function normalizeOfferKit(k) {
  const b = offerKitDefaults(), s = isObj(k) ? k : {};
  const terms = presetList(s.terms), notes = presetList(s.notes);
  return {
    currency: s.currency == null ? b.currency : txOf(s.currency),
    vat: Math.min(100, Math.max(0, num(s.vat, b.vat))),
    validDays: Math.min(3650, Math.max(0, Math.round(num(s.validDays, b.validDays)))),
    terms, notes,
    defaultTerms: terms.some(p => p.id === s.defaultTerms) ? s.defaultTerms : "",
    defaultNotes: notes.some(p => p.id === s.defaultNotes) ? s.defaultNotes : "",
    next: Math.max(1, Math.round(num(s.next, 1))),
    prefix: typeof s.prefix === "string" ? s.prefix.slice(0, 20) : ""
  };
}
/** A new offer from the saved defaults: currency, VAT, validity, default terms and notes, one empty line. */
function offerFromKit(rawKit) {
  const k = normalizeOfferKit(rawKit), o = offerDefaults();
  const t = k.terms.find(p => p.id === k.defaultTerms), n = k.notes.find(p => p.id === k.defaultNotes);
  return { ...o, on: true, currency: { ...k.currency }, vat: k.vat, validDays: k.validDays,
    terms: t ? { ...t.body } : T(), notes: n ? { ...n.body } : T(), lines: [newLine()] };
}
/** The next offer number when a prefix is set ("Q-" + 2026 + "-" + 014), else "". */
function nextNumber(rawKit, year = new Date().getFullYear()) {
  const k = normalizeOfferKit(rawKit); if (!k.prefix) return "";
  return k.prefix + year + "-" + String(k.next).padStart(3, "0");
}

/* ---------- what the client sees ---------- */
const inLang = (v, lang) => { if (!isObj(v)) return typeof v === "string" ? v : ""; const a = v[lang], b = v[lang === "ar" ? "en" : "ar"]; return String((a != null && a !== "") ? a : (b ?? "")); };
const ow = (words, k) => { const w = words && words[k]; return w && (w.en || w.ar) ? w : OFFER_WORDS[k]; };

/**
 * The offer in one language, ready to draw on the site or in the PDF: heading, date and validity lines, the rows
 * (number, pictures, description, quantity, unit price, total, all formatted) and the totals rows. null when the
 * presentation has no price table switched on.
 */
function offerView(rawOffer, { date = "", words = {}, lang = "en", longDate = d => d } = {}) {
  const o = normalizeOffer(rawOffer); if (!o.on) return null;
  const L = v => inLang(v, lang), W = k => L(ow(words, k)), cur = L(o.currency);
  const t = offerTotals(o), until = validUntil(date, o.validDays);
  const money = n => fmtMoney(n) + (cur ? " " + cur : "");
  const totals = t.vatOn
    ? [{ key: "subtotal", label: W("subtotal"), value: money(t.subtotal) },
       { key: "vat", label: W("vat") + " " + fmtRate(t.rate) + "%", value: money(t.vat) },
       { key: "grand", label: W("grand"), value: money(t.total), big: true }]
    : [{ key: "grand", label: W("total"), value: money(t.total), big: true }];
  return {
    lang, dir: lang === "ar" ? "rtl" : "ltr",
    title: L(o.title) || W("price"), intro: L(o.intro),
    meta: [
      o.number ? { key: "number", label: W("number"), value: o.number } : null,
      date ? { key: "date", label: W("offerDate"), value: longDate(date, lang) } : null,
      until ? { key: "valid", label: W("validUntil"), value: longDate(until, lang) + " (" + W("validFor") + " " + o.validDays + " " + W("days") + ")" } : null
    ].filter(Boolean),
    head: { n: W("item"), pic: W("pictures"), desc: W("desc"), qty: W("qty"), unit: W("unit"), total: W("lineTotal") },
    currency: cur, pricesIn: cur ? W("pricesIn") + " " + cur : "",
    hasPics: o.lines.some(l => l.media.length),
    rows: t.lines.map((l, i) => ({ n: i + 1, id: l.id, media: l.media, desc: L(l.desc), qty: fmtQty(l.qty), unit: fmtMoney(l.unit), total: fmtMoney(l.total) })),
    totals, terms: L(o.terms), notes: L(o.notes), termsTitle: W("terms"), notesTitle: W("notes"),
    validUntil: until
  };
}

/** Library ids the offer's lines show (for small copies kept with the presentation). */
const offerMedia = o => [...new Set(normalizeOffer(o).lines.flatMap(l => l.media))];

export { OFFER_WORDS, DEFAULT_VAT, DEFAULT_DAYS, newLine, offerDefaults, normalizeLine, normalizeOffer, lineCents, offerTotals, fmtMoney, fmtQty, fmtRate,
  validUntil, offerExpired, offerKitDefaults, normalizeOfferKit, offerFromKit, nextNumber, offerView, offerMedia };
