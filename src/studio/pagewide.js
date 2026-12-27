/* ================= STUDIO › WHOLE PAGE OR MODAL: EYEBROWS AND ARABIC =================
   One card at the top of Pages → a page and Modals → a modal:
   - "Hide all eyebrows": one switch hides every eyebrow (and its number) on the page or modal, its slides' eyebrows
     and its cards' small labels. The words stay saved; switch it off to show them again. The site (also Live
     preview and the static pages built on Publish) reads it in site.js → buildSection / fillModal.
   - "Fill the Arabic from the English": every filled English box of this page or modal is translated by the free
     Gemini "Write with AI" service (edge function ai-write, action translateBatch), a few boxes per request.
     Arabic that is already there is kept unless "Also replace Arabic that is already filled" is ticked. A safety
     copy goes to Site care → Backups and versions first, and Undo puts the page or modal back exactly as it was.
   The plain helpers (which boxes, batches, checks) are in translate.js. */
import { h, esc, clone } from './core';
import { Store, callFunction, saveSnapshot } from './store';
import { askAi, isFatal, isStopped, pause, stopper } from "./aicall";
import { card, F, toast, touch } from './admin';
import { SECTION_TYPES } from './data';
import { PAGE_OPENS } from './servicesfill';
import { replaceInPlace } from './history';
import { checkAi, aiEnabled } from './ai';
import { STATUS_TEXT } from './aitext';
import { findBoxes, planArabic, batches, batchRequest, applyBatch, summaryLine } from './translate';
import { notesSummary } from '../../supabase/functions/ai-write/glossary';
import './pagewide.css';

const GAP_MS = 8000; // between batches: the AI service allows 8 requests a minute per editor
const LAST = new WeakMap(); // the last result per page or modal, shown again after the editor redraws
const plainName = v => v && typeof v === "object" ? (v.en || v.ar || "") : String(v || "");
const arabicOn = () => { const l = Store.draft && Store.draft.site && Store.draft.site.languages; return l === "both" || l === "ar"; };

/** How many eyebrows (and card small labels) this page or modal has, filled in. */
function eyebrowCount(what, host){
  const has = v => !!plainName(v).trim();
  let n = what === "modal" && has(host.kicker) ? 1 : 0;
  (host.sections || []).forEach(s => { if (!s) return; if (has(s.eyebrow)) n++;
    (s.slides || []).forEach(sl => { if (sl && has(sl.eyebrow)) n++; });
    (s.items || []).forEach(it => { if (it && has(it.kicker)) n++; }); });
  return n;
}

/** "Services here open": one choice for every Services section and carousel on this page or pop-up. */
export function pageOpensCard(what, host){
  const word = what === "page" ? "page" : "pop-up";
  return card("Services on this " + word,
    h("p", { class: "hint", style: "margin:0 0 8px", text: "Choose whether the service cards and carousel slides on this " + word + " open their page directly or a pop-up first. Empty lets each service decide (Services and categories), else the section's own setting. A section can ignore this by ignoring each service's choice." }),
    F(host, "svcOpens", "select", "Services here open", { options: PAGE_OPENS, aka: ["services open page or popup", "skip pop-up on this page", "open directly on this page"] }, () => { if (!host.svcOpens) delete host.svcOpens; touch(); }));
}

/** @param {"page"|"modal"} what  @param {any} host  @param {() => void} redraw  redraws the editor after Undo */
export function pageWideCard(what, host, redraw){
  const word = what === "page" ? "page" : "pop-up";
  const n = eyebrowCount(what, host);
  const eyeHint = h("p", { class: "hint pw-hint", text: n ? n + (n === 1 ? " small line is" : " small lines are") + " filled in on this " + word + ". Hiding keeps the words, so switching it off shows them again. One section or slide can still hide its own (Icon, text, logo and button)." : "No small lines are filled in on this " + word + " yet. The switch also covers any you add later." });
  const eye = F(host, "hideEyebrows", "toggle", "Hide all small lines above titles on this " + word, {}, () => { touch(); });
  const tr = h("div", { class: "pw-tr" });
  const last = LAST.get(host);
  if (last) results(tr, last); else drawTranslate(tr, what, host, redraw);
  return card(h("span", { class: "grow" }, "Small lines and Arabic for the whole " + word), h("div", { class: "pw" }, h("div", { class: "pw-eye" }, eye, eyeHint), tr));
}

function drawTranslate(box, what, host, redraw){
  const word = what === "page" ? "page" : "pop-up";
  box.textContent = "";
  box.append(h("b", { class: "pw-sub", text: "Arabic from the English" }));
  if (!arabicOn()){ box.append(h("p", { class: "hint pw-hint", text: "The site is English only, so there is no Arabic side to fill. Turn on Arabic under Pages and content → Site basics → Languages first." })); return; }
  if (!aiEnabled()){ box.append(h("p", { class: "hint pw-hint", text: "AI writing is switched off under Writing help → AI writer." })); return; }
  const over = h("input", { type: "checkbox" });
  const { boxes, linked } = findBoxes(what, host, SECTION_TYPES);
  const count = () => planArabic(boxes, { overwrite: over.checked });
  const info = h("p", { class: "hint pw-hint" });
  const showInfo = () => { const p = count(), parts = batches(p.todo);
    info.textContent = p.todo.length
      ? p.todo.length + (p.todo.length === 1 ? " English box" : " English boxes") + " will get Arabic" + (p.kept.length ? ", " + p.kept.length + " already in Arabic " + (p.kept.length === 1 ? "is" : "are") + " kept" : "") + ". This uses " + parts.length + " of today's AI requests" + (linked ? ". Linked saved sections are shared with other pages, so translate them under Saved sections." : ".")
      : (p.kept.length ? "Every filled English box already has Arabic. Turn on the switch below to write it again." : "There is no English text on this " + word + " to translate yet."); };
  over.addEventListener("change", showInfo); showInfo();
  const go = h("button", { class: "btn primary sm", type: "button", text: "Fill the Arabic from the English", onclick: () => run(box, what, host, redraw, over.checked) });
  box.append(h("p", { class: "hint pw-hint", text: "Translates every filled English box on this " + word + " (titles, paragraphs, buttons, cards, slides, lists) with Write with AI. Names, numbers, links and pictures stay as they are. You see what was filled, and Undo puts everything back." }),
    info, h("label", { class: "toggle pw-over" }, over, "Also replace Arabic that is already filled"), h("div", { class: "pw-acts" }, go));
}

async function run(box, what, host, redraw, overwrite){
  const word = what === "page" ? "page" : "pop-up", name = plainName(host.title) || plainName(host.name) || host.id;
  const { boxes, linked } = findBoxes(what, host, SECTION_TYPES);
  const plan = planArabic(boxes, { overwrite });
  if (!plan.todo.length){ toast("Nothing to translate on this " + word + "."); return; }
  const st = await checkAi();
  if (st.state !== "ready"){ toast(st.message || STATUS_TEXT[st.state] || STATUS_TEXT.error); return; }
  const parts = batches(plan.todo);
  box.textContent = "";
  const bar = h("div", { class: "pw-bar" }, h("i")), line = h("p", { class: "hint pw-hint", text: "Saving a safety copy first…" });
  const S = stopper(), stop = { get now(){ return S.stopped; } }, waitLine = h("p", { class: "hint pw-hint" });
  const stopBtn = h("button", { class: "btn sm", type: "button", text: "Stop", title: "Stops now. The Arabic already filled stays.", onclick: () => { S.stop(); stopBtn.disabled = true; } });
  box.append(h("b", { class: "pw-sub", text: "Filling the Arabic" }), bar, line, waitLine, h("div", { class: "pw-acts" }, stopBtn));
  const before = clone(host);
  /* the boxes below still show the old words until the editor redraws: keep them out of reach meanwhile */
  const cardEl = box.closest(".card-a"), others = cardEl && cardEl.parentNode ? [...cardEl.parentNode.children].filter(x => x !== cardEl) : [];
  others.forEach(x => { x.inert = true; x.classList.add("pw-wait"); });
  const safe = Store.mode === "db" ? await saveSnapshot("Before Arabic for the " + word + " " + String(name).slice(0, 60), "auto") : false;
  const all = { filled: [], failed: [], check: [], words: [] };
  let used = null, limit = null, error = "";
  for (let i = 0; i < parts.length; i++){
    if (stop.now) break;
    line.textContent = "Batch " + (i + 1) + " of " + parts.length + " · " + all.filled.length + " filled so far";
    bar.firstChild.style.width = Math.round(i / parts.length * 100) + "%";
    const { body, keeps } = batchRequest(parts[i], { context: (what === "page" ? "Website page: " : "Pop-up window: ") + name, ai: Store.draft.ai || {}, glossary: Store.draft.glossary, cfg: Store.draft });
    const r = await askAi((b, signal) => callFunction("ai-write", b, { signal }), body, { signal: S.signal, onWait: t => { waitLine.textContent = t; } });
    waitLine.textContent = "";
    if (isStopped(r)) break;
    if (!r.ok && isFatal(r)){ error = r.message || "The AI service didn't answer."; parts.slice(i).flat().forEach(b => all.failed.push({ box: b, why: "Not sent: " + error })); break; }
    if (!r.ok){ parts[i].forEach(b => all.failed.push({ box: b, why: "Not written: " + (r.message || "the AI didn't answer") })); error = "Some batches got no answer from the AI. Press the button again to fill the rest."; if (i < parts.length - 1) await pause(GAP_MS, S.signal); continue; }
    used = r.used ?? used; limit = r.limit ?? limit;
    const got = applyBatch(parts[i], r.items || {}, keeps, Store.draft.glossary);
    all.filled.push(...got.filled); all.failed.push(...got.failed); all.check.push(...got.check); all.words.push(...got.words);
    if (got.filled.length) touch();
    if (i < parts.length - 1) await pause(GAP_MS, S.signal);
  }
  if (stop.now){ const done = new Set([...all.filled, ...all.failed.map(f => f.box)]); plan.todo.filter(b => !done.has(b)).forEach(b => all.failed.push({ box: b, why: "Stopped before this one" })); }
  bar.firstChild.style.width = "100%";
  others.forEach(x => { x.inert = false; x.classList.remove("pw-wait"); });
  LAST.set(host, { what, host, redraw, before, safe, all, kept: plan.kept.length, linked, used, limit, error });
  redraw(); // the boxes now show the new Arabic, and the card shows what was filled
}

function results(box, { what, host, redraw, before, safe, all, kept, linked, used, limit, error }){
  const word = what === "page" ? "page" : "pop-up";
  box.textContent = "";
  const undone = { yes: false };
  const undo = h("button", { class: "btn sm", type: "button", text: "Undo: put the " + word + " back as it was", onclick: () => {
    if (undone.yes) return; undone.yes = true; LAST.delete(host); replaceInPlace(host, clone(before)); touch(); toast("The " + word + " is back as it was before the Arabic was filled."); redraw(); } });
  const again = h("button", { class: "btn sm", type: "button", text: "Done", onclick: () => { LAST.delete(host); redraw(); } });
  box.append(...[h("b", { class: "pw-sub", text: all.filled.length ? "Arabic filled" : "No Arabic was filled" }),
    h("p", { class: "pw-sum", text: summaryLine({ filled: all.filled.length, kept, failed: all.failed.length, linked }) + "." }),
    error ? h("p", { class: "hc-err", role: "alert", text: error }) : null,
    h("p", { class: "hint pw-hint", text: [safe ? "A safety copy is in Site care → Backups and versions." : "", used != null && limit ? "AI requests used today: " + used + " of " + limit + "." : "", "Read the Arabic before you publish."].filter(Boolean).join(" ") }),
    h("div", { class: "pw-acts" }, all.filled.length ? undo : null, again)].filter(Boolean));
  resultLists(box, all);
}

/** The lists under a result: numbers to check, AI glossary notes, boxes left as they were, what was filled.
 * Also used by "Arabic for the whole site" (sitearabicpanel.js). */
export function resultLists(box, all){
  if (all.check.length) box.append(h("details", { class: "pw-list", open: true }, h("summary", { text: "Check the numbers in " + all.check.length + (all.check.length === 1 ? " box" : " boxes") }),
    h("ul", {}, ...all.check.map(c => h("li", {}, h("span", { class: "pw-where", text: c.box.where + " › " + c.box.label }), h("span", { text: "The Arabic may be missing " + c.numbers.join(", ") + ". Fix it in that box." }))))));
  if (all.words.length){
    const notes = all.words.flatMap(w => w.notes.map(n => ({ box: w.box, n })));
    box.append(h("details", { class: "pw-list", open: notes.some(x => x.n.type === "check") }, h("summary", { text: "AI glossary: " + notesSummary(notes.map(x => x.n)) }),
      h("ul", {}, ...notes.map(({ box: b, n }) => h("li", {}, h("span", { class: "pw-where", text: b.where + " › " + b.label + (n.type === "fixed" ? " · fixed" : " · check") }), h("span", { text: n.message }))))));
  }
  if (all.failed.length) box.append(h("details", { class: "pw-list", open: all.failed.length <= 6 }, h("summary", { text: all.failed.length + (all.failed.length === 1 ? " box was" : " boxes were") + " left as they were" }),
    h("ul", {}, ...all.failed.map(f => h("li", {}, h("span", { class: "pw-where", text: f.box.where + " › " + f.box.label }), h("span", { text: f.why }))))));
  if (all.filled.length) box.append(h("details", { class: "pw-list" }, h("summary", { text: "What was filled (" + all.filled.length + ")" }),
    h("ul", {}, ...all.filled.map(b => h("li", {}, h("span", { class: "pw-where", text: b.where + " › " + b.label }),
      h("span", { class: "pw-pair" }, h("span", { class: "pw-en", text: b.en.slice(0, 220) }), h("span", { class: "pw-ar", dir: "rtl", lang: "ar", html: esc(b.ar.slice(0, 220)) })))))));
}
