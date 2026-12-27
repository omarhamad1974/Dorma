/* ================= ONE-CLICK ARABIC (plain helpers) =================
   Pages → a page → "Arabic for this page", and Modals → a modal → "Arabic for this modal".
   These helpers find every visitor-facing text box of one page or modal, decide which ones need Arabic, protect
   links and picture tokens, split the work into small batches for the free Gemini allowance, check what came
   back and write the Arabic in. No DOM and no network here, so tests/translate.test.ts can check them.
   The window and the calls are in translatepanel.js; Gemini is reached through the ai-write edge function. */
import { editSlots } from './pagetools';
import { glossaryForRequest, checkGlossary } from '../../supabase/functions/ai-write/glossary';
import { aiOrder } from './aitext';
import { boxWords } from './ailengths.js';

const isTx = v => !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every(k => k === "en" || k === "ar");
const str = v => v == null ? "" : String(v);

/** Boxes that are never translated: addresses, labels for buttons to travel to, studio names, codes. */
export const SKIP_KEYS = new Set(["siteUrl","id","slug","name","path","url","target","code","homePage","logo","logoLight","image","anchor","quoteEmail","section","num","value","suffix","decimals","since","icon","headIcon","blockId","flowId","media"]);

/** The modal's own boxes (the same as Modals → a modal → Content). */
export function modalFields(md){
  const f = [["kicker","text","Small label"],["title","text","Title"],["text","area","Short paragraph"]];
  if (md && md.type !== 5) f.push(["caption","strings","Captions"]);
  if (md && md.type === 4) f.push(["services","list","Services",{ title:"title", fields:[["title","text","Title"],["text","area","Brief"],["subs","list","Services under it",{ title:"title", fields:[["title","text","Title"]] }],["link","button","Link"]] }]);
  f.push(["more","button","More button"]);
  return f;
}

/* ---------- reading a box ----------
   A box holds plain English ("Hello"), a list (["a","b"]), both languages ({en,ar}) or, for some lists made from
   the portfolio, one {en,ar} per line. */
export function readBox(v, kind){
  const lines = x => Array.isArray(x) ? x.map(str).map(s => s.trim()).filter(Boolean) : str(x).split("\n").map(s => s.trim()).filter(Boolean);
  if (kind === "strings"){
    if (Array.isArray(v) && v.some(isTx)) return { en: v.map(x => isTx(x) ? str(x.en) : str(x)).filter(Boolean).join("\n"), ar: v.map(x => isTx(x) ? str(x.ar) : "").filter(Boolean).join("\n"), perLine: true };
    if (isTx(v)) return { en: lines(v.en).join("\n"), ar: lines(v.ar).join("\n") };
    return { en: lines(v).join("\n"), ar: "" };
  }
  if (isTx(v)) return { en: str(v.en), ar: str(v.ar) };
  if (Array.isArray(v)) return { en: "", ar: "" };
  return { en: str(v), ar: "" };
}

/** Writes Arabic into a box, keeping its English exactly as it is. */
export function writeArabic(obj, key, kind, ar){
  const v = obj[key];
  if (kind === "strings"){
    const lines = str(ar).split("\n").map(s => s.trim()).filter(Boolean);
    if (Array.isArray(v) && v.some(isTx)){
      const en = v.map(x => isTx(x) ? str(x.en) : str(x));
      if (lines.length === en.length){ obj[key] = en.map((e, i) => ({ en: e, ar: lines[i] })); return; }
      obj[key] = { en: en.filter(Boolean), ar: lines }; return;
    }
    const en = isTx(v) ? (Array.isArray(v.en) ? v.en : str(v.en).split("\n")) : Array.isArray(v) ? v : str(v).split("\n");
    obj[key] = { en: en.map(str).map(s => s.trim()).filter(Boolean), ar: lines }; return;
  }
  obj[key] = { en: isTx(v) ? str(v.en) : str(v), ar: str(ar) };
}

/** Text worth translating has letters in it (not only a number, a code or a symbol). */
export const hasWords = s => /[A-Za-z]{2,}/.test(str(s));

/* ---------- finding the boxes ----------
   Each box: { id, obj, key, kind, label, where, en, ar }. Linked saved sections are shared with other pages, so they are
   counted and left alone (translate them under Saved sections). */
function sectionSlots(sec, types){
  const T = types[sec.type]; if (!T) return [];
  const out = editSlots(sec, T.fields, [T.label || sec.type]);
  const cta = sec.ctaBlock && typeof sec.ctaBlock === "object" ? sec.ctaBlock : null;
  if (cta){
    if (cta.text) out.push({ obj: cta, key: "text", kind: "area", label: "Call to action text", path: [T.label || sec.type, "Call to action"] });
    if (cta.button && typeof cta.button === "object") out.push({ obj: cta.button, key: "label", kind: "text", label: "Call to action button", path: [T.label || sec.type, "Call to action"] });
  }
  return out;
}

/** @param {"page"|"modal"|"section"} what  @param {any} host the page, modal or one section  @param {Record<string,any>} types SECTION_TYPES
 * Each box also says whether it is hidden from visitors (its section or card is hidden) and which section it is in. */
export function findBoxes(what, host, types){
  const raw = [];
  let linked = 0;
  const addSec = sec => {
    if (!sec || typeof sec !== "object") return;
    if (sec.type === "block"){ linked++; return; }
    sectionSlots(sec, types).forEach(s => raw.push({ ...s, sec, hidden: !!(s.hidden || sec.hidden) }));
  };
  if (what === "section") addSec(host);
  else {
    if (what === "page") raw.push({ obj: host, key: "title", kind: "text", label: "Page title", path: ["Page"] });
    else raw.push(...editSlots(host, modalFields(host), ["Pop-up"]));
    (Array.isArray(host.sections) ? host.sections : []).forEach(addSec);
  }
  const boxes = [], seen = new WeakMap(); // the same box can be reached twice: count it once
  raw.forEach(s => {
    if (!s || !s.obj || SKIP_KEYS.has(s.key) || s.media) return;
    const keys = seen.get(s.obj) || new Set(); if (keys.has(s.key)) return; keys.add(s.key); seen.set(s.obj, keys);
    const r = readBox(s.obj[s.key], s.kind);
    boxes.push({ id: "b" + boxes.length, obj: s.obj, key: s.key, kind: s.kind, label: s.label, where: (s.path || []).slice(0, -1).join(" › ") || s.label, en: r.en, ar: r.ar,
      hidden: !!s.hidden, sec: s.sec || null, parent: s.parent || null });
  });
  return { boxes, linked };
}

/** Which boxes get Arabic: filled English with words in it; existing Arabic only when overwrite is on. */
export function planArabic(boxes, { overwrite = false } = {}){
  const todo = [], kept = [], empty = [];
  boxes.forEach(b => {
    if (!b.en.trim() || !hasWords(b.en)) { empty.push(b); return; }
    if (b.ar.trim() && !overwrite) { kept.push(b); return; }
    todo.push(b);
  });
  return { todo, kept, empty };
}

/* ---------- protecting what must not change ----------
   Links, web and email addresses and [[picture]] tokens are swapped for ⟦1⟧ markers before sending and put back after. */
const PROTECT = /\[\[[^\]]*\]\]|\]\([^)]*\)|https?:\/\/[^\s)\]]+|www\.[^\s)\]]+|[\w.+-]+@[\w-]+\.[\w.-]+/g;
export function protect(text){
  const keep = [];
  const out = str(text).replace(PROTECT, m => { keep.push(m); return "⟦" + keep.length + "⟧"; });
  return { text: out, keep };
}
/** Puts the protected parts back. null when a marker went missing or was repeated (the box is then left alone). */
export function restore(text, keep){
  let s = str(text);
  for (let i = 0; i < keep.length; i++){
    const m = "⟦" + (i + 1) + "⟧";
    if (s.split(m).length !== 2) return null;
    s = s.replace(m, () => keep[i]);
  }
  return /⟦\d+⟧/.test(s) ? null : s;
}

/** Numbers in the English that the Arabic lost (Arabic-Indic digits count as the same number). */
export function lostNumbers(en, ar){
  const western = s => str(s).replace(/[٠-٩]/g, d => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g, d => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const nums = s => (western(s).match(/\d+(?:[.,]\d+)*/g) || []).map(n => n.replace(/,/g, ""));
  const have = nums(ar), out = [];
  nums(en).forEach(n => { const i = have.indexOf(n); if (i < 0) out.push(n); else have.splice(i, 1); });
  return out;
}

/** Small batches for the free allowance: at most `items` boxes and about `chars` characters each. */
export function batches(todo, { items = 20, chars = 6000 } = {}){
  const out = []; let cur = [], n = 0;
  todo.forEach(b => {
    const len = b.en.length;
    if (cur.length && (cur.length >= items || n + len > chars)) { out.push(cur); cur = []; n = 0; }
    cur.push(b); n += len;
  });
  if (cur.length) out.push(cur);
  return out;
}

/** The request body for one batch (the ai-write edge function, action translateBatch).
 * @param {any[]} batch
 * @param {{context?:string, ai?:Record<string,any>, glossary?:any, cfg?:any}} [o] */
export function batchRequest(batch, { context = "", ai = {}, glossary = null, cfg = null } = {}){
  const keeps = {};
  const items = batch.map(b => { const p = protect(b.en.slice(0, 4000)); keeps[b.id] = p.keep;
    /** @type {{id:any, kind:any, label:any, text:string, words?:number[]}} */
    const it = { id: b.id, kind: b.kind, label: b.label, text: p.text };
    /* Writing help → AI writer → Lengths and style: the Arabic range of a service description or a carousel slide title/paragraph */
    const box = b.row && b.row.box ? b.row.box : b, w = b.words || (cfg && boxWords(cfg, box.obj, box.key)); if (w && w.ar) it.words = w.ar;
    return it; });
  return { body: { action: "translateBatch", items, context: str(context).slice(0, 300), brand: ai.brand || "", arabic: ai.arabic || "", avoid: ai.avoid || "", model: ai.model === "lite" ? "lite" : "flash", order: aiOrder(ai),
    glossary: glossaryForRequest(glossary, batch.map(b => b.en).join("\n")) }, keeps };
}

/**
 * Checks Gemini's Arabic for a batch and writes it in.
 * @param {any} [glossary] Writing help → Approved wording (Store.draft.glossary)
 * @returns {{ filled: any[], failed: {box:any, why:string}[], check: {box:any, numbers:string[]}[], words: {box:any, notes:any[]}[] }}
 */
export function applyBatch(batch, items, keeps, glossary = null){
  const filled = [], failed = [], check = [], words = [];
  batch.forEach(b => {
    const got = items && items[b.id];
    if (!got || !str(got).trim()) { failed.push({ box: b, why: "No Arabic came back" }); return; }
    const ar = restore(got, keeps[b.id] || []);
    if (ar == null) { failed.push({ box: b, why: "A link or picture would have changed" }); return; }
    if (!/[؀-ۿ]/.test(ar)) { failed.push({ box: b, why: "The answer wasn't Arabic" }); return; }
    if (b.kind === "strings" && ar.split("\n").filter(s => s.trim()).length !== b.en.split("\n").filter(s => s.trim()).length) { failed.push({ box: b, why: "The list came back with a different number of lines" }); return; }
    /* Writing help → Approved wording: approved names and never-use words (fixed where it is safe, listed otherwise) */
    const g = checkGlossary(glossary, { ar }, { en: b.en });
    const fixed = g.text.ar || ar;
    if (g.notes.length) words.push({ box: b, notes: g.notes });
    writeArabic(b.obj, b.key, b.kind, fixed);
    b.ar = fixed; filled.push(b);
    const lost = lostNumbers(b.en, fixed); if (lost.length) check.push({ box: b, numbers: lost });
  });
  return { filled, failed, check, words };
}

/** Plain words for the summary, e.g. "12 boxes filled, 3 already in Arabic kept". */
export function summaryLine({ filled = 0, kept = 0, failed = 0, linked = 0 }){
  const p = (n, one, many) => n + " " + (n === 1 ? one : many);
  const out = [p(filled, "box filled", "boxes filled")];
  if (kept) out.push(p(kept, "box already in Arabic kept", "boxes already in Arabic kept"));
  if (failed) out.push(p(failed, "box left for you", "boxes left for you"));
  if (linked) out.push(p(linked, "linked saved section skipped (translate it under Saved sections)", "linked saved sections skipped (translate them under Saved sections)"));
  return out.join(", ");
}
