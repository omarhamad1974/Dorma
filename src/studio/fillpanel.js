/* ================= STUDIO › FILL MISSING CONTENT =================
   A "Fill missing content" button on a page (Pages → a page), a pop-up (Modals → a modal) and each section.
   The window goes in four steps:
   1. Style: the AI style (default style, a saved preset or own choices), general knowledge on or off, an optional
      note on what the place is about, and what to fill. Remembered as the default for next time (cfg.ai.fill).
   2. The list: every box that will be filled and how (English written new, English from the Arabic, Arabic from the
      English), each with a tick. Boxes that need real facts (numbers, names, quotes, prices) are listed, never written.
   3. Writing: the AI fills the ticked boxes in a few requests (ai-write writeBatch, then translateBatch).
   4. Check: the new words side by side; untick any, then "Put the ticked ones in". A safety copy goes to
      Site care → Backups and versions first, and Undo puts the page, pop-up or section back as it was.
   Plain helpers are in fillmissing.js (planning, batches) and translate.js (finding boxes, Arabic checks). */
import { h, esc, clone } from './core';
import { Store, callFunction, saveSnapshot, scheduleSave } from './store';
import { toast, touch } from './admin';
import { SECTION_TYPES } from './data';
import { replaceInPlace } from './history';
import { checkAi, aiEnabled, tuneBlock } from './ai';
import { STATUS_TEXT } from './aitext';
import { findBoxes, batches, batchRequest, applyBatch } from './translate';
import { fillPlan, planCounts, planLine, STEP_WORDS, pageContext, writeBatches, writeRequest, applyEnglish, arabicBoxes, rowReady, resetRow, keepRows, requestsNeeded } from './fillmissing';
import { GAP } from '../../supabase/functions/ai-write/prompt';
import { svcFor } from './svcrefsui';
import { askAi, isFatal, isStopped, pause, stopper } from './aicall';
import './fillpanel.css';

const GAP_MS = 8000; // between requests: the AI service allows 8 a minute per editor
const SPARK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.8 4.9L19 9.7l-5.2 1.8L12 16.4l-1.8-4.9L5 9.7l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg>';
const plain = v => v && typeof v === "object" ? (v.en || v.ar || "") : String(v || "");
const WORD = { page: "page", modal: "pop-up", section: "section", site: "site" };
const arabicOn = () => { const l = Store.draft && Store.draft.site && Store.draft.site.languages; return l === "both" || l === "ar"; };

/** The button (used on the page and pop-up card and on each section). */
export function fillButton(what, host, redraw, { small = true } = {}){
  return h("button", { class: "btn" + (small ? " sm" : "") + " fm-btn", type: "button", html: SPARK + "<span>Fill missing content</span>",
    title: "Write the empty English with AI and fill the missing Arabic from the English, after you pick the style and check the list",
    onclick: () => openFill(what, host, redraw) });
}

/** The small card at the top of Pages → a page and Modals → a modal. */
export function fillCard(what, host, redraw, card){
  const word = WORD[what];
  return card(h("span", { class: "grow" }, "Fill missing content"),
    h("div", { class: "fm-card" },
      h("p", { class: "hint", style: "margin:0", text: "One press fills what is missing on this " + word + ": empty English is written with AI from the words already here, and missing Arabic is translated from the English. You pick the style first and see the list before anything changes. Each section also has its own button." }),
      h("div", {}, fillButton(what, host, redraw, { small: false }))));
}

function hostName(what, host){
  if (what === "site") return host.name || "";
  const n = plain(host.title) || plain(host.name) || host.id || "";
  if (what === "section"){ const T = SECTION_TYPES[host.type]; return (T ? T.label : "Section") + (n ? ": " + n : ""); }
  return n;
}

/** Words that tell the AI what the place is about: its name and, for a page, its category. */
function extraContext(what, host){
  const D = Store.draft, out = [];
  if (what === "site") return out;
  if (what === "page") out.push("Page: " + plain(host.title));
  else if (what === "modal") out.push("Pop-up window: " + plain(host.title || host.name));
  else {
    const page = (D.pages || []).find(p => (p.sections || []).includes(host)), md = !page && (D.modals || []).find(m => (m.sections || []).includes(host));
    if (page) out.push("Page: " + plain(page.title)); else if (md) out.push("Pop-up window: " + plain(md.title || md.name));
  }
  const cat = host.category && (D.categories || []).find(c => c && c.id === host.category);
  if (cat){ out.push("Topic: " + plain(cat.name || cat.label)); if (plain(cat.text)) out.push("About it: " + plain(cat.text)); }
  return out;
}

let open = null;
export function openFill(what, host, redraw){
  if (open) open.close();
  const D = Store.draft, word = WORD[what], name = hostName(what, host);
  if (!aiEnabled()){ toast("AI writing is switched off under Writing help → AI writer."); return; }
  D.ai.fill = D.ai.fill || {};
  const saved = D.ai.fill;
  const presetOf = id => (D.ai.presets || []).find(p => p.id === id);
  const st = { tune: clone(saved.style || (presetOf(saved.presetId) ? { ...D.ai.style, ...presetOf(saved.presetId).style } : D.ai.style) || {}), presetId: saved.presetId || "", refs: new Set(), extra: "", open: true };
  const opt = { general: saved.general == null ? D.ai.general === true : !!saved.general, english: true, arabic: arabicOn(), optional: !!saved.optional, hidden: !!saved.hidden, brief: "", remember: true };
  let plan = null, run = null;

  const back = h("div", { class: "ai-back" }), dlg = h("div", { class: "ai-dlg fm", role: "dialog", "aria-modal": "true", "aria-label": "Fill missing content" });
  const close = () => { if (run && run.busy && run.halt) run.halt(); removeEventListener("keydown", onKey); back.remove(); open = null; };
  const onKey = e => { if (e.key === "Escape" && !(run && run.busy)){ e.preventDefault(); close(); } };
  addEventListener("keydown", onKey); back.addEventListener("pointerdown", e => { if (e.target === back && !(run && run.busy)) close(); });
  open = { close };
  const stepTag = h("span", {});
  const head = h("div", { class: "ai-head" }, h("span", { class: "ai-mark", html: SPARK }), h("div", { class: "ai-ttl" }, h("b", { text: "Fill missing content" }), h("span", { text: "This " + word + (name ? ": " + name : "") })), stepTag,
    h("button", { type: "button", class: "ai-x", "aria-label": "Close", text: "×", onclick: () => close() }));
  const body = h("div", { class: "ai-body" });
  dlg.append(head, body); back.append(dlg); (document.querySelector(".adm") || document.body).append(back);
  const step = n => { stepTag.className = "fm-step"; stepTag.textContent = "Step " + n + " of 4"; };

  /* ---------- 1. style ---------- */
  function drawStyle(){
    step(1); body.textContent = "";
    const tick = (key, label, hint, disabled = false) => {
      const c = h("input", { type: "checkbox" }); c.checked = !!opt[key]; c.disabled = disabled; c.addEventListener("change", () => { opt[key] = c.checked; });
      return h("label", { class: "toggle fm-opt" }, c, h("span", {}, label, hint ? h("small", { text: hint }) : null));
    };
    const brief = h("textarea", { rows: 2, placeholder: "Optional. For example: this page is about our booth production for exhibitions in Dubai; mention design, build and setup." });
    brief.value = opt.brief; brief.addEventListener("input", () => { opt.brief = brief.value; });
    const tb = tuneBlock(st, opt.arabic ? ["en", "ar"] : ["en"], () => drawStyle(), { refs: false });
    tb.querySelector("summary b").textContent = "Style and tone";
    body.append(
      h("p", { class: "ai-note", text: "Pick how the new words should sound. The AI uses only what is already on this " + word + ", your note and the brand notes; any fact it doesn't have is written as " + GAP + " for you to fill in." }),
      tb,
      h("label", { class: "ai-f wide" }, h("span", { text: "What is this " + word + " about? (optional)" }), brief),
      h("div", { class: "fm-opts" },
        tick("english", "Write the missing English", "Empty English boxes are written new; a box with only Arabic gets English from it."),
        tick("arabic", "Fill the missing Arabic from the English", opt.arabic || arabicOn() ? "Also for the English written now." : "The site is English only (Pages and content → Site basics).", !arabicOn()),
        tick("general", "Use general industry knowledge", "Explain printing, materials or marketing in general terms. Facts about the company still only come from your site."),
        tick("optional", "Also fill boxes that can stay empty", "Small lines above titles, labels, captions, bullet lists and button words. They are listed either way, just not ticked."),
        tick("hidden", "Include hidden sections and cards"),
        tick("remember", "Remember this style as my default")),
      h("div", { class: "ai-foot" }, h("span", { class: "ai-note", text: "Next you see every box it will fill, before anything is written." }),
        h("div", { class: "ai-row" }, h("button", { class: "btn", type: "button", text: "Cancel", onclick: close }),
          h("button", { class: "btn primary", type: "button", text: "Next: see what will be filled", onclick: () => {
            if (!opt.english && !opt.arabic){ toast("Tick English, Arabic or both."); return; }
            if (opt.remember){ D.ai.fill = { presetId: st.presetId || "", style: clone(st.tune), general: opt.general, optional: opt.optional, hidden: opt.hidden }; scheduleSave(); }
            makePlan(); drawList(); } }))));
  }

  /* ---------- 2. the list ---------- */
  function makePlan(){
    const { boxes, linked } = what === "site" ? { boxes: host.boxes(opt.hidden), linked: 0 } : findBoxes(what, host, SECTION_TYPES);
    plan = { ...fillPlan(boxes, { english: opt.english, arabic: opt.arabic && arabicOn(), optional: opt.optional, hidden: opt.hidden }), linked, boxes };
  }
  function drawList(){
    step(2); body.textContent = "";
    const { rows, facts, hiddenLeft, linked } = plan;
    const info = h("p", { class: "fm-sum" });
    const go = h("button", { class: "btn primary", type: "button" });
    const sync = () => {
      const c = planCounts(rows), need = requestsNeeded(rows, { arabic: opt.arabic, by: what === "site" ? r => r.box.top : null });
      info.textContent = c.total ? planLine(c) + ". This uses about " + need + " of today's AI requests." : "Nothing is ticked.";
      go.textContent = c.total ? "Write " + c.total + (c.total === 1 ? " box" : " boxes") : "Nothing to write"; go.disabled = !c.total;
    };
    if (!rows.length){
      body.append(h("p", { class: "fm-sum", text: "Nothing is missing on this " + word + (opt.arabic ? ": every box with words has English and Arabic." : ": every box has English.") }));
    } else {
      const all = h("input", { type: "checkbox", "aria-label": "Tick all" });
      all.checked = rows.every(r => r.on);
      all.addEventListener("change", () => { rows.forEach(r => { r.on = all.checked; }); drawList(); });
      const list = h("ul", { class: "fm-list" });
      rows.forEach(r => {
        const c = h("input", { type: "checkbox" }); c.checked = r.on; c.addEventListener("change", () => { r.on = c.checked; sync(); });
        const src = r.step === "ar" ? r.box.en : r.step === "fromAr" ? r.box.ar : r.near ? "Near it: " + r.near : "";
        list.append(h("li", { class: "fm-row" + (r.role === "optional" ? " fm-optional" : "") }, h("label", {}, c,
          h("span", { class: "fm-what" }, h("span", { class: "pw-where", text: r.box.where + " › " + r.box.label + (r.role === "optional" ? " · can stay empty" : "") }),
            h("b", { class: "fm-step-" + r.step, text: STEP_WORDS[r.step] }),
            src ? h("span", { class: "fm-src", dir: r.step === "fromAr" ? "rtl" : null, text: String(src).slice(0, 180) }) : null))));
      });
      body.append(h("label", { class: "toggle fm-all" }, all, "Tick all"), list);
    }
    const notes = [];
    if (facts.length) notes.push(h("details", { class: "pw-list" }, h("summary", { text: facts.length + (facts.length === 1 ? " box needs" : " boxes need") + " real facts from you, so the AI leaves " + (facts.length === 1 ? "it" : "them") + " empty" }),
      h("ul", {}, ...facts.map(b => h("li", {}, h("span", { class: "pw-where", text: b.where + " › " + b.label })))),
      h("p", { class: "hint", text: "Numbers, names, quotes, prices, codes and links only you know." })));
    if (hiddenLeft) notes.push(h("p", { class: "hint", text: hiddenLeft + (hiddenLeft === 1 ? " box is" : " boxes are") + " in hidden sections or cards and left alone. Go back to include them." }));
    if (linked) notes.push(h("p", { class: "hint", text: linked + (linked === 1 ? " linked saved section is" : " linked saved sections are") + " shared with other pages and left alone. Fill " + (linked === 1 ? "it" : "them") + " under Saved sections." }));
    go.onclick = () => startRun();
    body.append(...notes, info, h("div", { class: "ai-foot" }, h("span", { class: "ai-note", text: "Nothing changes until you check the new words in the next step." }),
      h("div", { class: "ai-row" }, h("button", { class: "btn", type: "button", text: "Back", onclick: drawStyle }), go)));
    sync();
  }

  /* ---------- 3. writing ---------- */
  /* again: only the boxes the last run left (Try again on the check step); the rest keep their new words */
  async function startRun(again){
    const st0 = await checkAi();
    if (st0.state !== "ready"){ toast(st0.message || STATUS_TEXT[st0.state] || STATUS_TEXT.error); return; }
    const allRows = again && run ? run.rows : plan.rows.filter(r => r.on);
    const rows = again ? allRows.filter(r => !rowReady(r)) : allRows;
    rows.forEach(resetRow);
    const S = stopper();
    run = { busy: true, get stop(){ return S.stopped; }, halt: S.stop, used: run && again ? run.used : null, limit: run && again ? run.limit : null, error: "", words: again && run ? run.words : [], check: again && run ? run.check : [], rows: allRows };
    step(3); body.textContent = "";
    const bar = h("div", { class: "pw-bar" }, h("i")), line = h("p", { class: "ai-note", text: "Starting…" }), wait = h("p", { class: "hint" });
    const stopBtn = h("button", { class: "btn sm", type: "button", text: "Stop", title: "Stops now. What is already written stays for you to check.", onclick: () => { S.stop(); stopBtn.disabled = true; } });
    body.append(h("b", { text: "Writing" }), bar, line, wait, h("div", { class: "ai-row" }, stopBtn));
    /* the whole site (Writing help → Missing texts): one place at a time, each with its own words as context */
    const tops = what === "site" ? [...new Set(rows.map(r => r.box.top))] : [null];
    const writes = [];
    tops.forEach(top => {
      const mine = top == null ? rows : rows.filter(r => r.box.top === top);
      const context = pageContext(top == null ? plan.boxes : plan.boxes.filter(b => b.top === top), top == null ? extraContext(what, host) : [top]);
      const svc = svcFor(D, { obj: top == null ? host : null, text: context });
      writeBatches(mine.filter(r => r.step !== "ar")).forEach(batch => writes.push({ batch, context, svc }));
    });
    const total = writes.length + Math.max(1, Math.ceil(rows.length / 20));
    let done = 0;
    /* one request: a time limit, one retry when the AI is busy, a counted wait for the minute allowance, Stop at once.
       A request that still fails leaves only its own boxes empty; the others go on, unless nothing can work (no key, daily limit). */
    const call = async body => {
      const r = await askAi((b, signal) => callFunction("ai-write", b, { signal }), body, { signal: S.signal, onWait: t => { wait.textContent = t; } });
      wait.textContent = "";
      if (r.ok){ run.used = r.used ?? run.used; run.limit = r.limit ?? run.limit; }
      else if (isFatal(r)) run.error = r.message || "The AI service didn't answer.";
      return r;
    };
    const miss = (list, r) => { if (!isStopped(r)) list.forEach(x => { if (!x.why) x.why = "Not written: " + (r.message || "the AI didn't answer"); }); };
    for (let i = 0; i < writes.length && !run.stop && !run.error; i++){
      line.textContent = "English: request " + (i + 1) + " of " + writes.length;
      bar.firstChild.style.width = Math.round(done / total * 100) + "%";
      const w = writes[i];
      const r = await call(writeRequest(w.batch, { context: w.context, brief: opt.brief, tune: st.tune, general: opt.general, ai: D.ai, glossary: D.glossary, svc: w.svc, cfg: D }));
      done++;
      if (!r.ok){ miss(w.batch, r); continue; }
      applyEnglish(w.batch, r.items || {});
      if (i < writes.length - 1) await pause(GAP_MS, S.signal);
    }
    if (opt.arabic && arabicOn() && !run.stop && !run.error){
      const parts = batches(arabicBoxes(rows));
      if (parts.length && writes.length) await pause(GAP_MS, S.signal);
      for (let i = 0; i < parts.length && !run.stop && !run.error; i++){
        line.textContent = "Arabic: request " + (i + 1) + " of " + parts.length;
        bar.firstChild.style.width = Math.round(Math.min(done, total - 1) / total * 100) + "%";
        const { body: rb, keeps } = batchRequest(parts[i], { context: what === "site" ? "Website: " + [...new Set(parts[i].map(b => b.row && b.row.box.top).filter(Boolean))].join(", ").slice(0, 200) : (what === "modal" ? "Pop-up window: " : "Website " + word + ": ") + name, ai: D.ai, glossary: D.glossary, cfg: D });
        const r = await call(rb);
        done++;
        if (!r.ok){ if (!isStopped(r)) parts[i].forEach(b => { if (b.row.step === "ar"){ if (!b.row.why) b.row.why = "Not written: " + (r.message || "the AI didn't answer"); } else b.row.arWhy = r.message || "the AI didn't answer"; }); continue; }
        const got = applyBatch(parts[i], r.items || {}, keeps, D.glossary);
        got.filled.forEach(b => { b.row.ar = b.ar; });
        got.failed.forEach(f => { if (f.box.row.step === "ar") f.box.row.why = f.why; else f.box.row.arWhy = f.why; });
        run.check.push(...got.check); run.words.push(...got.words);
        if (i < parts.length - 1) await pause(GAP_MS, S.signal);
      }
    }
    rows.forEach(r => { if (!r.why && !rowReady(r)) r.why = run.error ? "Not sent: " + run.error : run.stop ? "Stopped before this one" : "Nothing came back"; });
    run.busy = false;
    bar.firstChild.style.width = "100%";
    drawReview(allRows);
  }

  /* ---------- 4. check and keep ---------- */
  function drawReview(rows){
    step(4); body.textContent = "";
    const ready = rows.filter(rowReady);
    ready.forEach(r => { r.on = true; });
    const gaps = ready.filter(r => r.gap).length;
    const keep = h("button", { class: "btn primary", type: "button" });
    const sync = () => { const n = ready.filter(r => r.on).length; keep.textContent = n ? "Put the " + n + " ticked " + (n === 1 ? "box" : "boxes") + " in" : "Nothing ticked"; keep.disabled = !n; };
    body.append(h("p", { class: "fm-sum", text: ready.length ? ready.length + (ready.length === 1 ? " box is" : " boxes are") + " ready. Untick any you don't want, then put the rest in. You can still edit each box afterwards." : "Nothing came back to put in." }));
    if (run.error) body.append(h("p", { class: "hc-err", role: "alert", text: run.error }));
    if (gaps) body.append(h("p", { class: "fm-gap-note", text: gaps + (gaps === 1 ? " box has" : " boxes have") + " " + GAP + " where a fact is needed. Fill those in after you put them in." }));
    if (ready.length){
      const list = h("ul", { class: "fm-list fm-review" });
      ready.forEach(r => {
        const c = h("input", { type: "checkbox" }); c.checked = r.on; c.addEventListener("change", () => { r.on = c.checked; sync(); });
        const en = r.step === "ar" ? r.box.en : r.en, ar = r.step === "ar" ? r.ar : r.ar || r.box.ar;
        list.append(h("li", { class: "fm-row" + (r.gap ? " fm-has-gap" : "") }, h("label", {}, c,
          h("span", { class: "fm-what" }, h("span", { class: "pw-where", text: r.box.where + " › " + r.box.label + " · " + STEP_WORDS[r.step].toLowerCase() }),
            h("span", { class: "pw-pair" }, h("span", { class: r.step === "ar" ? "pw-en" : "fm-new", text: String(en).slice(0, 600) }),
              ar ? h("span", { class: "pw-ar" + (r.ar ? " fm-new" : ""), dir: "rtl", lang: "ar", html: esc(String(ar).slice(0, 600)) }) : h("span", { class: "hint", text: r.arWhy ? "Arabic: " + r.arWhy : "" }))))));
      });
      body.append(list);
    }
    const failed = rows.filter(r => !rowReady(r));
    if (failed.length) body.append(h("details", { class: "pw-list", open: failed.length <= 5 }, h("summary", { text: failed.length + (failed.length === 1 ? " box was" : " boxes were") + " left as they were" }),
      h("ul", {}, ...failed.map(r => h("li", {}, h("span", { class: "pw-where", text: r.box.where + " › " + r.box.label }), h("span", { text: r.why }))))),
      h("div", { class: "ai-row" }, h("button", { class: "btn sm", type: "button", text: "Try again for the " + (failed.length === 1 ? "one" : failed.length) + " left",
        title: "Asks the AI again for these boxes only. The ones above keep their new words.", onclick: () => startRun(true) })));
    if (run.check.length) body.append(h("details", { class: "pw-list", open: true }, h("summary", { text: "Check the numbers in " + run.check.length + (run.check.length === 1 ? " box" : " boxes") }),
      h("ul", {}, ...run.check.map(c => h("li", {}, h("span", { class: "pw-where", text: c.box.where + " › " + c.box.label }), h("span", { text: "The Arabic may be missing " + c.numbers.join(", ") + "." }))))));
    keep.onclick = async () => {
      keep.disabled = true;
      const safe = Store.mode === "db" ? await saveSnapshot("Before Fill missing content: " + word + " " + String(name).slice(0, 60), "auto") : false;
      /* Undo: the whole page, pop-up or section; for the whole site only the boxes this run changes */
      const before = what === "site" ? ready.filter(r => r.on).map(r => ({ obj: r.box.obj, key: r.box.key, v: clone(r.box.obj[r.box.key] ?? null) })) : clone(host);
      const n = keepRows(ready);
      touch(); redraw();
      drawDone(n, before, safe);
    };
    body.append(h("p", { class: "ai-note", text: [run.used != null && run.limit ? "AI requests used today: " + run.used + " of " + run.limit + "." : "", "Read the new words before you publish."].filter(Boolean).join(" ") }),
      h("div", { class: "ai-foot" }, h("span", {}), h("div", { class: "ai-row" }, h("button", { class: "btn", type: "button", text: "Discard all", onclick: close }), keep)));
    sync();
  }

  function drawDone(n, before, safe){
    body.textContent = "";
    let undone = false;
    body.append(h("b", { text: n + (n === 1 ? " box filled" : " boxes filled") }),
      h("p", { class: "ai-note", text: (safe ? "A safety copy is in Site care → Backups and versions. " : "") + "The " + word + " now shows the new words. Undo puts it back exactly as it was." }),
      h("div", { class: "ai-foot" }, h("span", {}), h("div", { class: "ai-row" },
        h("button", { class: "btn", type: "button", text: "Undo", onclick: e => { if (undone) return; undone = true;
          if (what === "site") before.forEach(b => { if (b.v == null) delete b.obj[b.key]; else b.obj[b.key] = clone(b.v); }); else replaceInPlace(host, clone(before));
          touch(); redraw(); e.currentTarget.disabled = true; toast("The " + word + " is back as it was."); } }),
        h("button", { class: "btn primary", type: "button", text: "Done", onclick: close }))));
  }

  drawStyle();
}
