/* ================= FILL MISSING CONTENT (plain helpers) =================
   One button on a page, a section or a pop-up fills what is missing there:
   1. English: an empty English box is written by AI from the words already on the page (and the style the editor
      picked), or, when only its Arabic is filled, put into English from that Arabic.
   2. Arabic: every box that has English but no Arabic (also the ones just written) is translated, with the same
      batches and checks as "Fill the Arabic from the English" (translate.js).
   Nothing is written into the page until the editor ticks what to keep: each row works on its own scratch copy of
   the box ({ v }), and keepRows copies the ticked ones in.
   No DOM and no network here, so tests/fillmissing.test.ts can check them. The window is in fillpanel.js;
   the AI is reached through the ai-write edge function (actions writeBatch and translateBatch). */
import { readBox, planArabic, hasWords, SKIP_KEYS } from './translate';
import { glossaryForRequest } from '../../supabase/functions/ai-write/glossary';
import { GAP } from '../../supabase/functions/ai-write/prompt';
import { aiOrder } from './aitext';
import { boxWords } from './ailengths.js';

const str = v => v == null ? "" : String(v);
const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
const lines = s => str(s).split("\n").map(x => x.trim()).filter(Boolean);

/** Boxes that hold facts only Dorma knows (numbers, names, quotes, prices, codes, settings): never written by AI.
 * If only their Arabic is filled, the English is still put in from it. */
export const FACT_KEYS = new Set(["num","suffix","sector","since","work","code","tag","tags","maskWord","url","quote","role","service","filters",
  "itemType","packageType","price","onlyTag","sub","value","phone","email","address","author","company","client"]);
/** Boxes that can stay empty on purpose (an empty button label hides the button, an empty eyebrow shows none):
 * offered, but not ticked unless the editor asks for them. */
export const OPTIONAL_KEYS = new Set(["eyebrow","kicker","caption","label","linkLabel","playLabel","hint","allLabel","subtitle","bullets","button","button2","more","ctaLabel"]);

/** "main" (filled by default), "optional" (offered, not ticked) or "fact" (never written new). */
export function boxRole(b){
  if (FACT_KEYS.has(b.key) || SKIP_KEYS.has(b.key)) return "fact";
  if (b.parent || OPTIONAL_KEYS.has(b.key) || /optional|empty label hides|empty uses/i.test(String(b.label || ""))) return "optional"; // b.parent: the words of a button
  return "main";
}

/**
 * The rows the window lists, in page order.
 * step "write": English written new · "fromAr": English from the Arabic · "ar": Arabic from the English.
 * on: ticked to start with. Boxes in hidden sections or cards are left out unless hidden is on.
 * @param {any[]} boxes from translate.js findBoxes
 * @param {{ english?:boolean, arabic?:boolean, optional?:boolean, hidden?:boolean }} [o]
 */
export function fillPlan(boxes, { english = true, arabic = true, optional = false, hidden = false } = {}){
  const rows = [], facts = [];
  let hiddenLeft = 0;
  boxes.forEach(b => {
    if (b.hidden && !hidden){ if (!str(b.en).trim() || (arabic && !str(b.ar).trim())) hiddenLeft++; return; }
    const en = str(b.en).trim(), ar = str(b.ar).trim();
    if (!en){
      if (!english) return;
      if (ar){ rows.push(row(b, "fromAr", true)); return; }
      const role = boxRole(b);
      if (role === "fact"){ facts.push(b); return; }
      rows.push(row(b, "write", role === "main" || optional, role));
      return;
    }
    if (arabic && !ar && hasWords(en)) rows.push(row(b, "ar", true));
  });
  rows.forEach(r => { if (r.step !== "ar") r.near = nearText(r.box, boxes); });
  return { rows, facts, hiddenLeft };
}
const row = (box, step, on, role = "main") => ({ id: box.id, box, step, on, role, near: "", tmp: { v: copy(box.obj[box.key]) }, en: "", ar: "", why: "", gap: false });
const copy = v => v == null ? v : JSON.parse(JSON.stringify(v));

/** Clears a row before a (new) run: a fresh scratch copy of the box and no answers yet. */
export function resetRow(r){ r.en = ""; r.ar = ""; r.why = ""; r.arWhy = ""; r.gap = false; r.tmp = { v: copy(r.box.obj[r.box.key]) }; return r; }

/** Words for the window: what will happen to each row. */
export const STEP_WORDS = { write: "Write the English", fromAr: "English from the Arabic", ar: "Arabic from the English" };

/** Counts for the summary line before the run. */
export function planCounts(rows){
  const on = rows.filter(r => r.on);
  return { write: on.filter(r => r.step === "write").length, fromAr: on.filter(r => r.step === "fromAr").length, ar: on.filter(r => r.step === "ar").length, total: on.length };
}

/* ---------- step 1: English ---------- */

/** Writes English into a box, keeping its Arabic as it is (a list stays a list). */
export function writeEnglish(obj, key, kind, en){
  const v = obj[key], r = readBox(v, kind);
  if (kind === "strings"){
    const l = lines(en);
    obj[key] = r.ar.trim() ? { en: l, ar: lines(r.ar) } : l;
    return;
  }
  obj[key] = isObj(v) || r.ar.trim() ? { ...(isObj(v) ? v : {}), en: str(en), ar: r.ar } : str(en);
}

/** The filled English words right around a box: the same card, slide or button, then its section's title. */
export function nearText(b, boxes, max = 600){
  const out = [];
  const add = x => { if (x !== b && str(x.en).trim()) out.push(x.label + ": " + str(x.en).replace(/\s+/g, " ").trim()); };
  boxes.filter(x => x.obj === b.obj || (b.parent && x.obj === b.parent)).forEach(add);
  if (b.sec) boxes.filter(x => x.obj === b.sec && x.obj !== b.obj && ["title","lede","eyebrow"].includes(x.key)).forEach(add);
  const s = [...new Set(out)].join(" · ");
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

/** Everything already written on the page in English (for facts and tone), place by place. */
export function pageContext(boxes, extra = [], max = 4500){
  const out = extra.map(str).filter(x => x.trim());
  boxes.forEach(b => { const en = str(b.en).replace(/\s+/g, " ").trim(); if (en && hasWords(en)) out.push(b.where + " › " + b.label + ": " + en.slice(0, 400)); });
  let s = out.join("\n");
  if (s.length > max) s = s.slice(0, max - 1) + "…";
  return s;
}

/** Small batches for writing: at most `items` boxes and about `chars` characters of nearby words. */
export function writeBatches(rows, { items = 12, chars = 5000 } = {}){
  const out = []; let cur = [], n = 0;
  rows.forEach(r => {
    const len = str(r.near).length + str(r.box.ar).length + 80;
    if (cur.length && (cur.length >= items || n + len > chars)){ out.push(cur); cur = []; n = 0; }
    cur.push(r); n += len;
  });
  if (cur.length) out.push(cur);
  return out;
}

/** The request body for one writing batch (ai-write, action writeBatch). cfg: the draft, for the set lengths (ailengths.js).
 * @param {any[]} batch
 * @param {{context?:string, brief?:string, tune?:any, general?:boolean, ai?:Record<string,any>, glossary?:any, svc?:any, cfg?:any}} [o] */
export function writeRequest(batch, { context = "", brief = "", tune = {}, general = false, ai = {}, glossary = null, svc = null, cfg = null } = {}){
  const items = batch.map(r => {
    /** @type {any} */
    const it = { id: r.id, kind: r.box.kind, label: r.box.label, where: r.box.where, near: str(r.near), ar: r.step === "fromAr" ? str(r.box.ar).slice(0, 4000) : "" };
    /* Writing help → AI writer → Lengths and style: a service description or a carousel slide title/paragraph */
    const w = r.box.words || (cfg && boxWords(cfg, r.box.obj, r.box.key)); if (w && w.en) it.words = w.en;
    return it;
  });
  return { action: "writeBatch", items, context: str(context).slice(0, 5000), brief: str(brief).slice(0, 1500), tune: tune || {}, general: !!general,
    brand: ai.brand || "", arabic: ai.arabic || "", avoid: ai.avoid || "", model: ai.model === "lite" ? "lite" : "flash", order: aiOrder(ai),
    glossary: glossaryForRequest(glossary, [context, ...items.map(i => i.near + "\n" + i.ar)].join("\n")),
    /* Writing help → Service facts for AI: the reference of the service this place is about, and its links (3 pages at most) */
    ...(svc && svc.text ? { svcRef: svc.text, refs: (svc.urls || []).slice(0, 3) } : {}) };
}

/** Puts one batch's English into the rows' scratch copies. Rows without an answer get a reason. */
export function applyEnglish(batch, items){
  const done = [], failed = [];
  batch.forEach(r => {
    const got = str(items && items[r.id]).trim();
    if (!got){ r.why = "No English came back"; failed.push(r); return; }
    if (r.box.kind === "strings" && !lines(got).length){ r.why = "The list came back empty"; failed.push(r); return; }
    r.en = got; r.gap = got.includes(GAP);
    writeEnglish(r.tmp, "v", r.box.kind, got);
    done.push(r);
  });
  return { done, failed };
}

/* ---------- step 2: Arabic ---------- */

/** The rows that need Arabic after step 1, as boxes translate.js can batch (they point at the rows' scratch copies). */
export function arabicBoxes(rows){
  const out = [];
  rows.forEach(r => {
    if (r.why) return;
    if (r.step === "ar") out.push(scratchBox(r, str(r.box.en)));
    else if (r.en && !str(r.box.ar).trim()) out.push(scratchBox(r, r.en));
  });
  return planArabic(out).todo;
}
const scratchBox = (r, en) => ({ id: r.id, row: r, obj: r.tmp, key: "v", kind: r.box.kind, label: r.box.label, where: r.box.where, en, ar: "" });

/* ---------- keeping what the editor ticked ---------- */

/** A row is ready to keep when it has something new in it. */
export const rowReady = r => !r.why && (r.step === "ar" ? !!r.ar : !!r.en);

/** Copies the ticked, ready rows into the page. Returns how many boxes changed. */
export function keepRows(rows){
  let n = 0;
  rows.forEach(r => { if (!r.on || !rowReady(r)) return; r.box.obj[r.box.key] = copy(r.tmp.v); n++; });
  return n;
}

/** One line before the run, e.g. "4 English boxes written, 2 put into English from the Arabic, 9 Arabic boxes filled". */
export function planLine(c){
  const p = (n, one, many) => n + " " + (n === 1 ? one : many);
  const out = [];
  if (c.write) out.push(p(c.write, "empty English box written", "empty English boxes written"));
  if (c.fromAr) out.push(p(c.fromAr, "box put into English from its Arabic", "boxes put into English from their Arabic"));
  if (c.ar) out.push(p(c.ar, "box given Arabic from its English", "boxes given Arabic from their English"));
  return out.join(", ");
}

/** How many AI requests a run uses (writing batches, then translation batches of about 20 boxes).
 * @param {any[]} rows  @param {{ arabic?: boolean, translateItems?: number, by?: ((r: any) => string) | null }} [o] */
export function requestsNeeded(rows, { arabic = true, translateItems = 20, by = null } = {}){
  const on = rows.filter(r => r.on);
  /* by: a place for each row (the whole site writes one place at a time, so batches don't mix places) */
  const groups = by ? [...new Set(on.map(by))].map(k => on.filter(r => by(r) === k)) : [on];
  const w = groups.reduce((n, g) => n + writeBatches(g.filter(r => r.step !== "ar")).length, 0);
  const arN = arabic ? on.filter(r => r.step === "ar" || !str(r.box.ar).trim()).length : 0;
  return w + Math.ceil(arN / translateItems);
}
