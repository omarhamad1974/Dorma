/* ================= STUDIO › CONTENT › AI GLOSSARY =================
   Dorma's approved wording for everything the AI writes or translates: service names, brand names, printing and
   finishing terms, words never to use, closing lines and tone notes. Every "Write with AI" request and every
   "Arabic for this page" batch carries the entries that matter (aitext.js / translate.js → glossaryForRequest), and
   what comes back is checked (ai.js / pagewide.js → checkGlossary): safe swaps are made, the rest is listed.
   The rules and checks themselves live in supabase/functions/ai-write/glossary.ts (shared with the edge function). */
import { phone } from './shortphone';
import { h } from './core';
import { Store } from './store';
import { card, fieldsFor, toast, touch, confirmInline, openPanel } from './admin';
import { KINDS, GROUPS, CLOSING_PLACES, CLOSING_USES, SEED_TERMS, cleanGlossary, cleanTerm, checkGlossary, notesSummary,
  toCsv, importGlossary, mergeGlossary, filterTerms, newCandidates, siteNamePairs } from '../../supabase/functions/ai-write/glossary';
import './glossary.css';

const PAGE = phone() ? 12 : 40;
const optionsOf = (list, cur) => list.map(([v, l]) => { const o = h("option", { value: v, text: l }); if (v === cur) o.selected = true; return o; });
const sel = (list, cur, label, on) => { const s = h("select", { "aria-label": label }, ...optionsOf(list, cur)); s.addEventListener("change", () => on(s.value)); return s; };
const kindName = k => (KINDS.find(x => x[0] === k) || KINDS[0])[1];
const groupName = k => (GROUPS.find(x => x[0] === k) || GROUPS[4])[1];

/** The glossary in the draft, tidied once (older saves, imports). */
function G(){
  const D = Store.draft;
  if (!D.glossary || !Array.isArray(D.glossary.terms)) D.glossary = cleanGlossary(D.glossary);
  return D.glossary;
}

export function panelGlossary(body){
  const g = G(), D = Store.draft;
  const save = () => touch();
  body.append(h("p", { class: "adm-intro", text: "Your approved wording for everything the AI writes or translates: service names, brand names, printing and finishing terms, words never to use, closing lines and tone. Every AI request carries these rules (the ones named in the text first), and when the text comes back the studio checks it: other spellings of an approved name and never-use words that have a replacement are swapped for you, and anything else is listed under the suggestion so you can fix it before you use it." }));
  body.append(h("p", { class: "adm-intro" }, "These rules guide new AI text. To change words that are already on the site, use ", h("button", { class: "btn sm", type: "button", text: "Replace everywhere", onclick: () => openPanel("replace") }), "."));

  /* ---------- settings ---------- */
  body.append(card("Settings", fieldsFor(g, [
    ["enabled", "toggle", "Use the glossary in every AI request"],
    ["check", "select", "When the AI's text comes back", { options: [["fix", "Fix what it safely can and list the rest (recommended)"], ["flag", "Only list what doesn't follow the glossary"], ["off", "Don't check"]], preview: false }],
  ], save)));

  /* ---------- terms ---------- */
  const S = { q: "", group: "", kind: "", n: PAGE, open: "" };
  const bar = h("div", { class: "gl-bar" });
  const q = h("input", { type: "search", placeholder: "Search English, Arabic or notes…", "aria-label": "Search the glossary" });
  q.addEventListener("input", () => { S.q = q.value; S.n = PAGE; paint(); });
  const gSel = sel([["", "All groups"], ...GROUPS], "", "Group", v => { S.group = v; S.n = PAGE; paint(); });
  const kSel = sel([["", "All rules"], ...KINDS.map(([v, l]) => [v, l])], "", "Rule", v => { S.kind = v; S.n = PAGE; paint(); });
  const count = h("span", { class: "ai-note" });
  const addBtn = h("button", { type: "button", class: "btn sm primary", text: "Add a term", onclick: () => {
    const t = cleanTerm({ en: "New term", group: S.group || "general", kind: S.kind || "exact" }); g.terms.unshift(t); S.open = t.id; S.q = ""; q.value = ""; save(); paint(); } });
  bar.append(q, gSel, kSel, addBtn, count);
  const list = h("div", { class: "gl-list" });
  body.append(card("Terms and names",
    h("p", { class: "adm-intro", style: "margin:0", text: "Always use this wording: the AI writes exactly this English and Arabic (add other spellings you have seen and they are swapped for the approved one). Never translate: stays in Latin letters in Arabic too, for brand and product names. Never use: a word or phrase the AI must not write; add what to write instead and it is swapped automatically." }),
    bar, list));

  function paint(){
    list.textContent = "";
    const found = filterTerms(g.terms, S.q, S.group, S.kind);
    count.textContent = found.length === g.terms.length ? g.terms.length + " terms" : found.length + " of " + g.terms.length;
    if (!found.length){ list.append(h("p", { class: "ai-note", text: g.terms.length ? "Nothing matches." : "No terms yet. Press Add a term, or add the names from your site below." })); return; }
    found.slice(0, S.n).forEach(t => list.append(termRow(t)));
    if (found.length > S.n) list.append(h("button", { type: "button", class: "btn sm", text: "Show more (" + (found.length - S.n) + ")", onclick: () => { S.n += PAGE; paint(); } }));
  }

  function termRow(t){
    const d = h("details", { class: "gl-term" + (t.on ? "" : " off") }); d.open = S.open === t.id;
    d.addEventListener("toggle", () => { if (d.open) S.open = t.id; else if (S.open === t.id) S.open = ""; });
    const sumEn = h("b", { text: t.en || "—" }), sumAr = h("span", { class: "gl-ar", dir: "rtl", lang: "ar", text: t.kind === "keep" ? "" : t.ar });
    const tag = h("small", { class: "gl-tag " + t.kind, text: kindName(t.kind) });
    const sum = () => { sumEn.textContent = t.en || (t.kind === "avoid" ? "(Arabic only)" : "—"); sumAr.textContent = t.kind === "keep" ? "" : t.ar; tag.textContent = kindName(t.kind); tag.className = "gl-tag " + t.kind; d.classList.toggle("off", !t.on); };
    d.append(h("summary", {}, sumEn, sumAr, tag, h("small", { class: "gl-grp", text: groupName(t.group) })));
    const set = (k, v) => { t[k] = v; save(); sum(); };
    const text = (k, label, o = {}) => { const i = h("input", { type: "text", value: Array.isArray(t[k]) ? t[k].join(", ") : (t[k] || ""), placeholder: o.ph || "", dir: o.ar ? "rtl" : null, lang: o.ar ? "ar" : null, "aria-label": label });
      i.addEventListener("input", () => set(k, o.list ? i.value.split(/[,،]/).map(x => x.trim()).filter(Boolean).slice(0, 8) : i.value.trim()));
      return h("div", { class: "field" + (o.wide ? " wide" : "") }, h("label", { text: label }), i); };
    const ed = h("div", { class: "fields" });
    const draw = () => { ed.textContent = "";
      const on = h("input", { type: "checkbox" }); on.checked = t.on; on.addEventListener("change", () => set("on", on.checked));
      ed.append(h("div", { class: "field wide" }, h("label", { class: "toggle" }, on, "In use")));
      ed.append(h("div", { class: "field" }, h("label", { text: "Rule" }), sel(KINDS.map(([v, l]) => [v, l]), t.kind, "Rule", v => { set("kind", v); if (v === "keep") t.ar = ""; draw(); })),
        h("div", { class: "field" }, h("label", { text: "Group" }), sel(GROUPS, t.group, "Group", v => set("group", v))));
      ed.append(h("p", { class: "ai-note gl-rule", text: (KINDS.find(x => x[0] === t.kind) || KINDS[0])[2] }));
      if (t.kind === "avoid"){
        ed.append(text("en", "English word or phrase to avoid"), text("ar", "Arabic word or phrase to avoid", { ar: true }),
          text("insteadEn", "Write this instead (English)", { ph: "optional" }), text("insteadAr", "Write this instead (Arabic)", { ar: true, ph: "اختياري" }),
          text("alsoEn", "More English forms to avoid", { list: true, ph: "separate with commas" }), text("alsoAr", "More Arabic forms to avoid", { list: true, ar: true, ph: "افصل بفاصلة" }));
      } else if (t.kind === "keep"){
        ed.append(text("en", "Name, exactly as written", { wide: true }),
          text("alsoAr", "Arabic spellings to replace with it", { list: true, ar: true, wide: true, ph: "e.g. بانتون" }));
      } else {
        ed.append(text("en", "English (approved)"), text("ar", "Arabic (approved)", { ar: true }),
          text("alsoEn", "Other English spellings to replace", { list: true, ph: "separate with commas" }), text("alsoAr", "Other Arabic spellings to replace", { list: true, ar: true, ph: "افصل بفاصلة" }));
      }
      ed.append(text("note", "Note for the AI (optional)", { wide: true, ph: "e.g. use for exhibition stands, not for shop displays" }));
      const del = h("button", { type: "button", class: "btn sm danger", text: "Remove", onclick: () => confirmInline(del, "Remove this term?", () => { g.terms.splice(g.terms.indexOf(t), 1); save(); paint(); }) });
      ed.append(h("div", { class: "field wide" }, h("div", { class: "ai-btns", style: "justify-content:flex-start" }, del)));
    };
    draw(); d.append(ed);
    return d;
  }
  paint();

  /* ---------- names from the site ---------- */
  const pick = h("div", { class: "gl-pick" });
  const scan = () => { pick.textContent = "";
    const cands = newCandidates(g.terms, [...SEED_TERMS, ...siteNamePairs(D)]);
    if (!cands.length){ pick.append(h("p", { class: "ai-note", text: "Every service and page name on the site is already in the glossary." })); return; }
    const boxes = cands.map(c => { const i = h("input", { type: "checkbox" }); i.checked = true; return [i, c]; });
    pick.append(h("p", { class: "ai-note", text: cands.length + " names on the site are not in the glossary yet. Untick any you don't want, then add them as Always use this wording." }),
      h("div", { class: "gl-cands" }, ...boxes.map(([i, c]) => h("label", { class: "gl-cand" }, i, h("b", { text: c.en }), h("span", { dir: "rtl", lang: "ar", text: c.ar })))),
      h("div", { class: "ai-btns", style: "justify-content:flex-start" }, h("button", { type: "button", class: "btn sm primary", text: "Add the ticked names", onclick: () => {
        const add = boxes.filter(([i]) => i.checked).map(([, c]) => cleanTerm({ en: c.en, ar: c.ar, kind: "exact", group: c.group || "service" })).filter(Boolean);
        g.terms.push(...add); save(); paint(); pick.textContent = ""; toast(add.length + (add.length === 1 ? " name added." : " names added.")); } })));
  };
  body.append(card("Add names from the site", h("p", { class: "adm-intro", style: "margin:0", text: "Finds the service and page names your site already shows in both English and Arabic (page titles and the services in Services sections) and adds the ones that are missing, so the AI writes them exactly the way the site does." }),
    h("div", { class: "ai-btns", style: "justify-content:flex-start" }, h("button", { type: "button", class: "btn sm", text: "Find names on the site", onclick: scan })), pick));

  /* old "Words and phrases to avoid" (AI writing) → never-use terms */
  if (String((D.ai && D.ai.avoid) || "").trim()){
    const move = h("button", { type: "button", class: "btn sm", text: "Copy them into the glossary as Never use", onclick: () => {
      const words = D.ai.avoid.split(/[,،\n]/).map(x => x.trim()).filter(Boolean);
      const have = new Set(g.terms.filter(t => t.kind === "avoid").map(t => t.en.toLowerCase()));
      const add = words.filter(w => !have.has(w.toLowerCase())).map(w => cleanTerm({ en: /[؀-ۿ]/.test(w) ? "" : w, ar: /[؀-ۿ]/.test(w) ? w : "", kind: "avoid", group: "general" })).filter(Boolean);
      g.terms.push(...add); save(); paint(); move.disabled = true; toast(add.length ? add.length + " words added. Add what to write instead for each, and they are swapped automatically." : "They are already in the glossary."); } });
    body.append(card("Words to avoid from AI writing", h("p", { class: "ai-note", text: "Writing help → AI writer → What the AI should know has a list of words to avoid: " + D.ai.avoid }), h("div", { class: "ai-btns", style: "justify-content:flex-start" }, move)));
  }

  /* ---------- closing lines ---------- */
  const cBox = h("div", { class: "gl-closings" });
  const cDraw = () => { cBox.textContent = "";
    g.closings.forEach((c, i) => {
      const on = h("input", { type: "checkbox", "aria-label": "In use" }); on.checked = c.on; on.addEventListener("change", () => { c.on = on.checked; save(); });
      const en = h("textarea", { rows: 2, placeholder: "English closing line", "aria-label": "English closing line" }); en.value = c.en; en.addEventListener("input", () => { c.en = en.value.trim(); save(); });
      const ar = h("textarea", { rows: 2, dir: "rtl", lang: "ar", placeholder: "جملة الختام بالعربية", "aria-label": "Arabic closing line" }); ar.value = c.ar; ar.addEventListener("input", () => { c.ar = ar.value.trim(); save(); });
      const del = h("button", { type: "button", class: "btn sm danger", text: "Remove", onclick: () => { g.closings.splice(i, 1); save(); cDraw(); } });
      cBox.append(h("div", { class: "gl-closing" }, h("label", { class: "ai-ref-on" }, on, "In use"), en, ar, sel(CLOSING_PLACES, c.where, "Where it is used", v => { c.where = v; save(); }), del));
    });
    if (!g.closings.length) cBox.append(h("p", { class: "ai-note", text: "No closing lines yet. Add the endings you are happy to sign off with, in English and Arabic." }));
    cBox.append(h("div", { class: "ai-btns", style: "justify-content:flex-start" }, h("button", { type: "button", class: "btn sm", text: "Add a closing line", onclick: () => { g.closings.push({ id: "c-" + Date.now().toString(36), en: "", ar: "", where: "any", on: true }); save(); cDraw(); } })));
  };
  cDraw();
  body.append(card("Closing lines",
    h("p", { class: "adm-intro", style: "margin:0", text: "The endings and sign-offs the AI may use for posts, articles, offers and messages. It picks one that suits where the text goes and writes it word for word, and never makes up a different closing. Titles, labels and buttons never get one." }),
    fieldsFor(g, [["closingUse", "select", "When to use them", { options: CLOSING_USES, preview: false, wide: true }]], save), cBox));

  /* ---------- tone ---------- */
  body.append(card("Tone and wording notes", fieldsFor(g, [["tone", "area", "Notes the AI follows every time", { wide: true, noAi: true, placeholder: "e.g. Say \"clients\", not \"customers\". In Arabic use حضرتكم only in formal offers. Prefer short sentences." }]], save)));

  /* ---------- try it ---------- */
  const tEn = h("textarea", { rows: 3, placeholder: "Paste English text…", "aria-label": "English text to check" });
  const tAr = h("textarea", { rows: 3, dir: "rtl", lang: "ar", placeholder: "ألصق النص العربي…", "aria-label": "Arabic text to check" });
  const tOut = h("div", { class: "gl-try" });
  const tGo = h("button", { type: "button", class: "btn sm primary", text: "Check", onclick: () => {
    tOut.textContent = "";
    const r = checkGlossary(g, { en: tEn.value, ar: tAr.value }, {}, g.check === "off" ? "fix" : g.check);
    tOut.append(h("p", { class: "ai-note", text: notesSummary(r.notes) + "." }));
    if (r.notes.length) tOut.append(h("ul", {}, ...r.notes.map(n => h("li", { class: n.type }, h("span", { class: "ai-gl-tag", text: (n.lang === "ar" ? "AR" : "EN") + " · " + (n.type === "fixed" ? "fixed" : "check") }), h("span", { dir: "auto", text: n.message })))));
    if (r.notes.some(n => n.type === "fixed")) tOut.append(h("div", { class: "ai-btns", style: "justify-content:flex-start" }, h("button", { type: "button", class: "btn sm", text: "Put the fixed text in the boxes", onclick: () => { tEn.value = r.text.en || ""; tAr.value = r.text.ar || ""; tOut.textContent = ""; } })));
  } });
  body.append(card("Check a text", h("p", { class: "adm-intro", style: "margin:0", text: "Paste any text, from the site, an email or a post, to see what the glossary would fix or flag. Nothing is sent anywhere and it uses no AI requests." }),
    h("div", { class: "ai-cols two" }, h("div", { class: "ai-col" }, tEn), h("div", { class: "ai-col" }, tAr)), h("div", { class: "ai-btns", style: "justify-content:flex-start" }, tGo), tOut));

  /* ---------- import and export ---------- */
  const file = h("input", { type: "file", accept: ".csv,.json,text/csv,application/json", hidden: true });
  file.addEventListener("change", async () => {
    const f = file.files && file.files[0]; file.value = ""; if (!f) return;
    const got = importGlossary(await f.text(), f.name);
    if (typeof got === "string"){ toast(got); return; }
    const m = mergeGlossary(g, got);
    g.terms = m.glossary.terms; g.closings = m.glossary.closings; if (got.tone && !g.tone) g.tone = got.tone;
    save(); toast(m.added + " added, " + m.updated + " updated."); paint(); cDraw();
  });
  const download = (name, text, type) => { const a = h("a", { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  body.append(card("Import and export",
    h("p", { class: "adm-intro", style: "margin:0", text: "Export the glossary as a spreadsheet (CSV, opens in Excel and Google Sheets) to edit many terms at once, then import it back. Rows with the same English (or Arabic) update the existing term; new rows are added; nothing is deleted. Columns: english, arabic, rule (exact, keep, avoid or closing), group, other_english, other_arabic, instead_english, instead_arabic, note, on." }),
    h("div", { class: "ai-btns", style: "justify-content:flex-start" },
      h("button", { type: "button", class: "btn sm", text: "Export spreadsheet (CSV)", onclick: () => download("dorma-ai-glossary.csv", toCsv(g), "text/csv;charset=utf-8") }),
      h("button", { type: "button", class: "btn sm", text: "Export backup (JSON)", onclick: () => download("dorma-ai-glossary.json", JSON.stringify(g, null, 2), "application/json") }),
      h("button", { type: "button", class: "btn sm primary", text: "Import a file", onclick: () => file.click() }), file)));
}
