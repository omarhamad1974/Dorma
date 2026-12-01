/* ================= CLIENT PROPOSAL SITE (#for/<code>) =================
   Opens one proposal by its code, then renders it with the site's own renderer: the overview and the chosen service
   pages, the same look, modals and flows. The header gets a band with the client's logo, "Prepared for …", the date
   and a link to the full website. An unknown, switched-off or expired proposal shows a short note instead.
   The first open in a visit is counted (editors' own opens never are). */
import './proposals.css';
import { $, h, mediaItem, mediaUrl, mediaNode, mediaBox, logoNode, ui, fmtDate, LANG, setDocLang, applyTheme, renderProse } from './core';
import { Store, openProposal } from './store';
import { Site, renderSite, SECTIONS, disposePage, closeModal } from './site';
import { buildProposalSite, deviceOf, PR_WORDS, proposalPrint, inLang, longDate } from './proposals';
import { offerView } from './offer';
import { refKind, pdfMeta, httpsOk, withCopies } from './proposalrefs';
import { parseMediaLink, embedPoster, linkOk } from './libtools';
import { clientToken, portalSite } from './clientsite';

/* Light Markdown in the brief, made plain for print: **bold**, *italic*, [text](link) and ## headings. */
const stripLinks = t => String(t || "").replace(/\r/g, "").replace(/^#{1,6}\s*/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/\*([^*]+)\*/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
const CACHE = { slug: "", res: null, at: 0, draft: false, token: "" };
const fullSiteHref = (hash = "") => location.pathname + location.search + (hash ? "#" + hash : "");

/** Search engines: a proposal set to "hide from search engines", and every unavailable proposal, get noindex. */
function robots(index) {
  let m = document.querySelector('meta[name="robots"][data-for]');
  if (index) { if (m) m.remove(); return; }
  if (!m) { m = document.createElement("meta"); m.name = "robots"; m.dataset.for = ""; document.head.append(m); }
  m.content = "noindex, nofollow";
}

function loading() {
  const app = $("#app"); if (!app || app.querySelector(".site-head")) return; // keep the current page while switching
  app.textContent = ""; app.append(h("div", { class: "denied" }, h("div", {}, h("p", { class: "lede", text: "…" }))));
}

async function fetchProposal(slug) {
  const preview = !!(Site.preview && Store.draft);
  if (CACHE.slug === slug && CACHE.res && CACHE.draft === preview && CACHE.token === clientToken() && Date.now() - CACHE.at < 5 * 60e3) return CACHE.res;
  loading();
  let first = true; const key = "dorma.opened." + slug;
  try { first = !sessionStorage.getItem(key); sessionStorage.setItem(key, "1"); } catch { /* storage blocked: count it */ }
  let lang = null; try { lang = localStorage.getItem("dorma.lang"); } catch { /* blocked */ }
  const coarse = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;
  const token = clientToken();
  const res = await openProposal(slug, { count: first && !preview, lang, device: deviceOf(innerWidth, coarse), token });
  if (!res.ok && res.code === "signin") try { sessionStorage.removeItem(key); } catch { /* blocked */ } // count it once they sign in
  if (res.ok) Object.assign(CACHE, { token });
  if (res.ok) Object.assign(CACHE, { slug, res, at: Date.now(), draft: preview });
  return res;
}

/** Route: for/<code>[/<page id>[/<section label>]], or for/<code>/pdf[/en|ar] for the printable version. */
async function renderProposal(hash) {
  install();
  const parts = hash.split("/"), slug = (parts[1] || "").toLowerCase();
  const res = await fetchProposal(slug);
  if (location.hash.slice(1) !== hash) return; // the visitor moved on while it loaded
  const base = (Site.preview && Store.draft) || Store.live;
  if (!res.ok && res.code === "signin") { renderSite(portalSite(base, "for/" + slug, "for/" + slug), "for/" + slug); robots(false); return; }
  if (!res.ok) { robots(false); renderSite(unavailableSite(base, slug, res.code), "for/" + slug); return; }
  if (parts[2] === "pdf") { robots(false); renderPrint(base, res, slug, parts[3]); return; }
  robots(res.searchable !== false);
  renderSite(buildProposalSite(base, res.data, res.slug || slug), hash);
}

/** The main site with one extra page: a short note that the proposal can't be opened, and a way to the full site. */
function unavailableSite(cfg, slug, code) {
  const gone = code === "off" || code === "expired", W = PR_WORDS;
  const note = { id: "for/" + slug, title: gone ? W.unavailable : W.missing, nav: false, layout: "cinematic", sections: [
    { id: "pr-gone", type: "hero", num: "", eyebrow: cfg.site.brand || "", title: gone ? W.unavailable : W.missing,
      lede: code === "unreachable" ? { en: "Couldn't load the proposal. Check your connection and try again.", ar: "تعذّر تحميل العرض. تحقّق من الاتصال وحاول مرة أخرى." } : (gone ? W.unavailableText : W.missingText),
      media: "", height: "compact", flowId: "", button: { label: W.fullSite, action: { type: "page", target: cfg.site.homePage || "home" } } }
  ] };
  return { ...cfg, pages: [note, ...(cfg.pages || [])] };
}

/* ---------- the client's logo ---------- */
function clientLogo(cfg, client, cls) {
  const name = client.name || "";
  const m = client.logo ? mediaItem(cfg, client.logo) : null;
  const src = (m && mediaUrl(m)) || client.logoSrc || "";
  const box = h("span", { class: cls + (client.logoBg === "none" ? " bare" : "") });
  if (src) box.append(h("img", { src, alt: name, loading: "eager", decoding: "async" }));
  else box.append(h("b", { text: name }));
  return box;
}

/* Overview opening: the hero with the Dorma and client logos side by side and the date. */
function forCover(cfg, sec, page) {
  const el = SECTIONS.hero(cfg, sec, page);
  const inner = el.querySelector(".inner"); if (!inner) return el;
  el.classList.add("pr-cover");
  const lock = h("div", { class: "pr-lockup", "data-in": "" },
    logoNode(cfg, "header", "hero", { alt: cfg.site.brand || "", cls: "pr-dorma" }),
    h("span", { class: "pr-x", "aria-hidden": "true", text: "×" }),
    clientLogo(cfg, sec.client || {}, "pr-client"));
  inner.prepend(lock);
  /* the client's name, large, between "Prepared for" and the headline */
  const name = typeof sec.clientName === "string" ? sec.clientName : "";
  const h1 = inner.querySelector("h1");
  if (name && h1) { h1.before(h("p", { class: "pr-name", "data-in": "", text: name })); h1.classList.add("pr-headline"); }
  const d = fmtDate(sec.date); if (d) lock.after(h("p", { class: "mono pr-date", text: d }));
  return el;
}

/* The signature: "Kind regards," · sender name · Dorma Advertising (or Dorma Production). */
function signBlock(sg) {
  if (!sg || !(sg.name || sg.company)) return null;
  return h("div", { class: "pr-sign", "data-rv": "" },
    sg.off ? h("p", { class: "pr-sign-off", text: sg.off }) : null,
    sg.name ? h("p", { class: "pr-sign-name", text: sg.name }) : null,
    sg.company ? h("p", { class: "pr-sign-co", text: sg.company }) : null);
}
/* The brief: the letter right after the header ("Dear …"), with the signature under it when set to go there. */
function forBrief(cfg, sec) {
  const letter = h("div", { class: "pr-letter", "data-rv": "" }, renderProse(cfg, sec.text || ""));
  const sg = signBlock(sec.sign); if (sg) letter.append(sg);
  return h("section", { class: "sec pr-brief" }, h("div", { class: "wrap" }, letter));
}
/* The signature at the end of the overview, before the contact band. */
function forSign(cfg, sec) {
  const sg = signBlock(sec.sign); if (!sg) return h("section", { hidden: true });
  return h("section", { class: "sec pr-brief pr-end" }, h("div", { class: "wrap" }, h("div", { class: "pr-letter" }, sg)));
}

/* ---------- references ----------
   Each reference group is a section: its heading (or none when it continues the general "References"), an intro line
   and a grid of tiles. Pictures and videos open in a viewer on the page (swipe or arrows for the next one); PDFs open
   in a new tab, where phones and computers show them with their own PDF reader. */
const PDF_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><text x="12.5" y="17.5" text-anchor="middle">PDF</text></svg>';
const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M10 8l6 4-6 4z"/></svg>';
/** A video link as something the viewer can play: YouTube or Vimeo with controls and sound, else null (opens in a tab). */
function playerUrl(link, embed) {
  const e = embed || (() => { const r = parseMediaLink(link); return r && !r.error && r.provider !== "file" ? { provider: r.provider, id: r.id } : null; })();
  if (!e || !/^[\w-]{5,20}$/.test(String(e.id || ""))) return "";
  return e.provider === "youtube" ? "https://www.youtube-nocookie.com/embed/" + e.id + "?autoplay=1&rel=0&playsinline=1&modestbranding=1"
    : e.provider === "vimeo" ? "https://player.vimeo.com/video/" + e.id + "?autoplay=1" : "";
}
/** One reference as the site shows it: { kind, title, sub, href (PDFs and plain links), play (viewer), thumb() }. */
function refView(cfg, e, words) {
  if (e.link) {
    const play = playerUrl(e.link), yt = parseMediaLink(e.link);
    const poster = yt && yt.provider === "youtube" ? embedPoster({ embed: { provider: "youtube", id: yt.id } }) : "";
    return { kind: "link", title: e.title || "", sub: words.watch || "", href: linkOk(e.link), play: play ? { type: "frame", src: play } : null,
      thumb: () => poster ? h("img", { src: poster, alt: e.title || "", loading: "lazy", referrerpolicy: "no-referrer" }) : null };
  }
  const m = mediaItem(cfg, e.media), kind = refKind(m); if (!kind) return null;
  const title = m.title || m.label || "", lang = cfg.__lang || "en";
  if (kind === "pdf") {
    const href = mediaUrl(m) || httpsOk(m.link);
    return href ? { kind, title, sub: pdfMeta(m, lang), href, play: null, thumb: () => m.cover ? mediaNode(cfg, m.cover, { w: 600, hh: 800 }) : null } : null;
  }
  if (kind === "link") { const href = httpsOk(m.link) || mediaUrl(m); return href ? { kind, title, sub: m.summary || "", href, play: null, thumb: () => m.cover ? mediaNode(cfg, m.cover, { w: 800, hh: 600 }) : null } : null; }
  if (kind === "embed") { const src = playerUrl("", m.embed); return { kind: "video", title, sub: m.caption || "", play: src ? { type: "frame", src } : null, href: "", thumb: () => mediaNode(cfg, m.id, { thumb: true }) }; }
  const url = mediaUrl(m); if (!url) return null;
  return { kind, title, sub: m.caption || "", play: { type: kind, src: url, alt: m.alt || title }, href: "", thumb: () => kind === "image" ? mediaBox(cfg, m.id, { ratio: 4 / 3, res: 800 }) : mediaNode(cfg, m.id, {}) };
}
function forRefs(cfg, sec) {
  const W = sec.words || {}, w = h("div", { class: "wrap" });
  if (sec.title) w.append(h("div", { class: "head-row", "data-rv": "" }, h("h2", { class: "h2", text: sec.title })));
  if (sec.intro) w.append(h("p", { class: "lede pr-refs-intro", "data-rv": "" , text: sec.intro }));
  const views = (sec.items || []).map(e => refView(cfg, e, W)).filter(Boolean);
  const playable = views.filter(v => v.play);
  const grid = h("div", { class: "pr-refs-grid" });
  views.forEach(v => {
    const th = v.thumb && v.thumb();
    const pic = h("span", { class: "pr-ref-pic k-" + v.kind }, th || h("span", { class: "pr-ref-icon", html: v.kind === "pdf" ? PDF_SVG : PLAY_SVG }),
      v.kind === "video" || (v.kind === "link" && v.play) ? h("span", { class: "pr-ref-play", html: PLAY_SVG }) : null,
      v.kind === "pdf" && th ? h("span", { class: "pr-ref-badge", text: "PDF" }) : null);
    const txt = h("span", { class: "pr-ref-txt" }, v.title ? h("b", { text: v.title }) : null,
      h("small", { text: v.kind === "pdf" ? v.sub + " · " + (W.openPdf || "") + " ↗" : v.sub || "" }));
    const tile = v.play
      ? h("button", { type: "button", class: "pr-ref", "data-rv": "", "aria-label": v.title || ui("Media"), onclick: e => openViewer(playable, playable.indexOf(v), e.currentTarget) }, pic, txt)
      : h("a", { class: "pr-ref", "data-rv": "", href: v.href, target: "_blank", rel: "noopener", "aria-label": [v.title, v.sub].filter(Boolean).join(", ") }, pic, txt);
    grid.append(tile);
  });
  w.append(grid);
  return h("section", { class: "sec pr-refs" }, w);
}
/* The viewer: one picture or video at a time over the page, with previous and next. Esc, the arrow keys and a swipe work. */
function openViewer(list, start, opener) {
  let i = Math.max(0, start), x0 = null;
  const stage = h("div", { class: "pr-lbox-stage" }), cap = h("p", { class: "pr-lbox-cap" }), count = h("span", { class: "mono pr-lbox-n", dir: "ltr" });
  const prev = h("button", { type: "button", class: "pr-lbox-nav prev", "aria-label": ui("Previous"), text: "‹" });
  const next = h("button", { type: "button", class: "pr-lbox-nav next", "aria-label": ui("Next"), text: "›" });
  const close = h("button", { type: "button", class: "pr-lbox-x", "aria-label": ui("Close"), text: "×" });
  const box = h("div", { class: "pr-lbox", role: "dialog", "aria-modal": "true", "aria-label": ui("Gallery") }, close, prev, stage, next, h("div", { class: "pr-lbox-foot" }, cap, count));
  const show = () => {
    const v = list[i]; stage.textContent = "";
    const p = v.play;
    if (p.type === "image") stage.append(h("img", { src: p.src, alt: p.alt || "" }));
    else if (p.type === "video") { const vid = h("video", { src: p.src, controls: true, playsinline: true, autoplay: true, preload: "metadata" }); stage.append(vid); }
    else stage.append(h("span", { class: "pr-lbox-frame" }, h("iframe", { src: p.src, title: v.title || "Video", allow: "autoplay; fullscreen; picture-in-picture", allowfullscreen: true, referrerpolicy: "strict-origin-when-cross-origin" })));
    cap.textContent = [v.title, v.sub].filter(Boolean).join(" · ");
    count.textContent = list.length > 1 ? (i + 1) + " / " + list.length : "";
    prev.hidden = next.hidden = list.length < 2;
  };
  const go = d => { i = (i + d + list.length) % list.length; show(); };
  const done = () => { box.remove(); document.removeEventListener("keydown", key, true); document.documentElement.classList.remove("pr-lbox-on"); if (opener && opener.focus) opener.focus(); };
  const rtl = () => document.documentElement.dir === "rtl";
  const key = e => { if (e.key === "Escape") { e.preventDefault(); done(); } else if (e.key === "ArrowRight") go(rtl() ? -1 : 1); else if (e.key === "ArrowLeft") go(rtl() ? 1 : -1); };
  prev.addEventListener("click", () => go(-1)); next.addEventListener("click", () => go(1)); close.addEventListener("click", done);
  box.addEventListener("click", e => { if (e.target === box || e.target === stage) done(); });
  box.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go((dx < 0) !== rtl() ? 1 : -1); });
  document.addEventListener("keydown", key, true);
  document.body.append(box); document.documentElement.classList.add("pr-lbox-on"); show(); close.focus();
}
/* The financial proposal: a clear band with its title, an optional note and a large button that opens the PDF. */
function forMoney(cfg, sec) {
  if (!sec.url) return h("section", { hidden: true });
  return h("section", { class: "sec pr-money" }, h("div", { class: "wrap" }, h("div", { class: "pr-money-card", "data-rv": "" },
    h("span", { class: "pr-money-icon", html: PDF_SVG }),
    h("div", { class: "pr-money-txt" }, h("h2", { class: "h2", text: sec.title || "" }), sec.note ? h("p", { text: sec.note }) : null, sec.meta ? h("small", { class: "mono", text: sec.meta }) : null),
    h("a", { class: "btn primary pr-money-btn", href: sec.url, target: "_blank", rel: "noopener", text: (sec.open || "") + " ↗" }))));
}

/* ---------- price offer ----------
   The items table: number, pictures (tap to see them large), description, quantity, unit price and total, in
   alternating row colours; then the totals (before VAT, VAT, including VAT), the date and validity, payment terms and
   notes. On phones each item becomes a card with its numbers in two short rows. */
function priceTable(v, pics) {
  const head = v.head, table = h("table", { class: "pr-ptable" + (v.hasPics ? " has-pics" : "") });
  table.append(h("thead", {}, h("tr", {},
    h("th", { class: "c-n", scope: "col", text: head.n }), v.hasPics ? h("th", { class: "c-pic", scope: "col", text: head.pic }) : null,
    h("th", { class: "c-desc", scope: "col", text: head.desc }), h("th", { class: "c-qty num", scope: "col", text: head.qty }),
    h("th", { class: "c-unit num", scope: "col", text: head.unit }), h("th", { class: "c-tot num", scope: "col", text: head.total }))));
  const tb = h("tbody", {});
  v.rows.forEach(r => tb.append(h("tr", {},
    h("td", { class: "c-n", text: String(r.n) }),
    v.hasPics ? h("td", { class: "c-pic" }, pics(r)) : null,
    h("td", { class: "c-desc" }, ...String(r.desc || "").split(/\n+/).filter(Boolean).map((x, i) => h(i ? "span" : "b", { text: x }))),
    h("td", { class: "c-qty num", "data-l": head.qty, text: r.qty }),
    h("td", { class: "c-unit num", "data-l": head.unit, text: r.unit }),
    h("td", { class: "c-tot num", "data-l": head.total, text: r.total }))));
  table.append(tb);
  return table;
}
function totalsBox(v) {
  return h("dl", { class: "pr-ptotals" }, ...v.totals.map(t => h("div", { class: "t-" + t.key + (t.big ? " big" : "") }, h("dt", { text: t.label }), h("dd", { text: t.value }))));
}
function forPrice(cfg, sec) {
  const lang = cfg.__lang || "en";
  const v = offerView(sec.price, { date: sec.date, words: sec.words, lang, longDate });
  if (!v) return h("section", { hidden: true });
  const views = [];
  const pics = r => { const box = h("span", { class: "pr-ppics" });
    r.media.forEach((id, k) => { const m = mediaItem(cfg, id); if (!m || m.kind === "article" || m.kind === "pdf" || m.kind === "audio") return;
      const url = mediaUrl(m), pv = url ? { title: r.desc.split("\n")[0] || "", sub: "", play: { type: m.kind === "video" ? "video" : "image", src: url, alt: m.alt || r.desc } } : null;
      if (pv) views.push(pv);
      box.append(h(pv ? "button" : "span", { type: pv ? "button" : null, class: "pr-ppic" + (k ? " more" : ""), "aria-label": pv ? (r.desc.split("\n")[0] || ui("Media")) + " " + (k + 1) : null, onclick: pv ? e => openViewer(views, views.indexOf(pv), e.currentTarget) : null },
        m.kind === "video" ? h("span", { class: "pr-ref-icon", html: PLAY_SVG }) : mediaBox(cfg, m.id, { ratio: 1, res: 400 }))); });
    return box; };
  const w = h("div", { class: "wrap" });
  w.append(h("div", { class: "head-row", "data-rv": "" }, h("h2", { class: "h2", text: v.title })));
  if (v.intro) w.append(h("p", { class: "lede pr-refs-intro", "data-rv": "", text: v.intro }));
  if (v.meta.length) w.append(h("ul", { class: "pr-pmeta", "data-rv": "" }, ...v.meta.map(m => h("li", { class: "m-" + m.key }, h("small", { text: m.label }), h("b", { text: m.value })))));
  const card = h("div", { class: "pr-pcard", "data-rv": "" }, priceTable(v, pics),
    h("div", { class: "pr-pfoot" }, v.pricesIn ? h("small", { class: "mono", text: v.pricesIn }) : h("span"), totalsBox(v)));
  w.append(card);
  const extra = [[v.termsTitle, v.terms, "terms"], [v.notesTitle, v.notes, "notes"]].filter(x => x[1]);
  if (extra.length) w.append(h("div", { class: "pr-pextra", "data-rv": "" }, ...extra.map(([t, body, k]) => h("div", { class: "pr-pnote n-" + k }, h("h3", { text: t }), renderProse(cfg, body)))));
  return h("section", { class: "sec pr-price" }, w);
}

/* Header band and footer line on every proposal page (called by renderSite). */
function decorate(cfg, app) {
  const P = cfg.__proposal; if (!P) return;
  const date = fmtDate(P.date);
  document.title = [P.preparedFor, cfg.site.brand].filter(Boolean).join(" · ");
  const head = $(".site-head", app);
  if (head) {
    const bar = h("div", { class: "pr-bar" },
      h("a", { class: "pr-who", href: "#" + P.base }, P.client.name && !clientLogo(cfg, P.client, "pr-mini").querySelector("img") ? null : clientLogo(cfg, P.client, "pr-mini"),
        P.client.name ? h("span", { class: "pr-for" }, h("small", { text: P.forWord || "" }), h("b", { class: "pr-nm", text: P.client.name })) : h("span", { text: P.preparedFor }),
        date ? h("span", { class: "mono pr-when", text: date }) : null),
      h("span", { class: "pr-links" },
        P.financial ? h("a", { class: "pr-full pr-finlink", href: P.financial.url, target: "_blank", rel: "noopener", text: P.financial.label + " ↗" }) : null,
        P.pdf ? h("a", { class: "pr-full pr-pdf", href: "#" + P.base + "/pdf/" + (cfg.__lang || "en"), text: P.pdf }) : null,
        h("a", { class: "pr-full", href: fullSiteHref(), target: "_blank", rel: "noopener", text: P.fullSite + " ↗" })));
    head.prepend(bar); head.classList.add("has-pr");
  }
  const foot = $(".site-foot", app);
  if (foot) foot.append(h("a", { class: "mono pr-foot", href: fullSiteHref(), target: "_blank", rel: "noopener", text: P.fullSite + " ↗" }));
}
/** Pages and posts that are not part of the proposal open on the full website in a new tab. */
function openOnSite(hash) { const a = h("a", { href: fullSiteHref(hash), target: "_blank", rel: "noopener" }); document.body.append(a); a.click(); a.remove(); }
/* Hooked into the site renderer on first use (not at load: the modules import each other). */
function install() { if (SECTIONS.forCover) return; SECTIONS.forCover = forCover; SECTIONS.forBrief = forBrief; SECTIONS.forSign = forSign; SECTIONS.forRefs = forRefs; SECTIONS.forMoney = forMoney; SECTIONS.forPrice = forPrice; Site.forDecorate = decorate; Site.forOpen = openOnSite; }

/* ---------- printable version (Save as PDF) ----------
   #for/<code>/pdf/en or /ar: a clean, white, A4 document made for the browser's Print → Save as PDF. A bar at the top
   (hidden when printing) has the language switch, Save as PDF and the way back to the proposal. */
function langsOf(cfg, data) {
  const l = data && data.langs && data.langs !== "site" ? data.langs : (cfg.site && cfg.site.languages) || "en";
  return l === "both" ? ["en", "ar"] : [l === "ar" ? "ar" : "en"];
}
function renderPrint(cfg0, res, slug, want) {
  disposePage(); closeModal(true);
  const cfg = { ...cfg0, media: withCopies(cfg0.media, res.data && Array.isArray(res.data.lib) ? res.data.lib : []) }; // references' own copies
  const langs = langsOf(cfg, res.data || {});
  const lang = langs.includes(want) ? want : (langs.includes(LANG.cur) ? LANG.cur : langs[0]);
  LANG.cur = lang; setDocLang(lang);
  applyTheme({ ...cfg, __lang: lang }, { mode: "light" });
  const P = proposalPrint(cfg, res.data, lang);
  const ar = lang === "ar", W = k => inLang(PR_WORDS[k], lang);
  document.title = [P.preparedFor, P.brand].filter(Boolean).join(" · ");
  const img = (id, cls, alt = "") => { const m = id ? mediaItem(cfg, id) : null; const u = m && m.kind !== "video" && m.kind !== "article" ? mediaUrl(m) : ""; return u ? h("img", { class: cls, src: u, alt: alt || inLang(m.alt || m.title || "", lang), loading: "eager", decoding: "async" }) : null; };
  const para = t => String(t || "").split(/\n{2,}/).filter(Boolean).map(x => h("p", { text: x }));
  const app = $("#app"); app.textContent = ""; scrollTo(0, 0);
  const bar = h("div", { class: "pp-bar" },
    h("a", { class: "pp-back", href: "#for/" + slug, text: (ar ? "→ " : "← ") + (ar ? "العودة إلى العرض" : "Back to the proposal") }),
    h("span", { class: "pp-tools" },
      langs.length > 1 ? h("span", { class: "pp-langs", role: "group", "aria-label": "Language" }, ...langs.map(l => h("a", { href: "#for/" + slug + "/pdf/" + l, class: l === lang ? "on" : "", "aria-current": l === lang ? "true" : null, text: l === "ar" ? "العربية" : "English" }))) : null,
      h("button", { class: "pp-print", type: "button", text: W("pdf"), onclick: () => print() })),
    h("p", { class: "pp-tip", text: ar ? "في نافذة الطباعة اختر «حفظ كملف PDF» كوجهة." : "In the print window, choose “Save as PDF” as the destination." }));
  const compact = !!(P.price && !P.services.length); // a quick price offer: one flowing document, no full-page cover
  const doc = h("article", { class: "pp-doc" + (compact ? " pp-compact" : ""), lang, dir: P.dir });
  const coverImg = compact ? null : img(P.cover, "pp-cover-img");
  doc.append(h("section", { class: "pp-cover" },
    h("div", { class: "pr-lockup pp-lockup" }, logoNode(cfg, "header", "light", { alt: P.brand, cls: "pr-dorma" }), h("span", { class: "pr-x", "aria-hidden": "true", text: "×" }), clientLogo(cfg, P.client, "pr-client")),
    P.client.name ? h("p", { class: "pp-eyebrow", text: P.forWord }) : h("p", { class: "pp-eyebrow", text: P.preparedFor }),
    P.client.name ? h("p", { class: "pp-client-name", text: P.client.name }) : null,
    h("h1", { class: P.client.name ? "pp-headline" : "", text: P.title }),
    P.date ? h("p", { class: "pp-date", text: fmtDate(P.date) }) : null,
    coverImg));
  const signEl = () => P.sign && (P.sign.name || P.sign.company) ? h("div", { class: "pp-sign" },
    P.sign.off ? h("p", { text: P.sign.off }) : null, P.sign.name ? h("p", { class: "pp-sign-name", text: P.sign.name }) : null, P.sign.company ? h("p", { class: "pp-sign-co", text: P.sign.company }) : null) : null;
  if (P.brief) {
    const b = h("section", { class: "pp-brief" }, ...para(stripLinks(P.brief)));
    if (P.sign && P.sign.place === "brief") { const sg = signEl(); if (sg) b.append(sg); }
    doc.append(b);
  }
  if (P.price && compact) doc.append(printPrice(cfg, P.price, img));
  if (P.services.length) {
    doc.append(h("section", { class: "pp-toc" }, h("h2", { text: P.servicesTitle }),
      h("ol", {}, ...P.services.map(s => h("li", {}, h("b", { text: s.title }), s.summary ? h("span", { text: s.summary }) : null)))));
  }
  P.services.forEach(s => {
    const sec = h("section", { class: "pp-svc" }, h("h2", { text: s.title }));
    if (s.summary) sec.append(h("p", { class: "pp-lede", text: s.summary }));
    const pic = img(s.media, "pp-svc-img"); if (pic) sec.append(pic);
    s.blocks.forEach(b => {
      const blk = h("div", { class: "pp-block" });
      if (b.eyebrow && b.eyebrow !== b.title) blk.append(h("p", { class: "pp-eyebrow", text: b.eyebrow }));
      if (b.title && b.title !== s.title) blk.append(h("h3", { text: b.title }));
      para(b.text).forEach(x => blk.append(x));
      if (b.items.length) blk.append(h("ul", { class: "pp-items" }, ...b.items.map(it => h("li", {}, it.title ? h("b", { text: it.title }) : null, it.text ? h("span", { text: it.text }) : null))));
      if (blk.childNodes.length) sec.append(blk);
    });
    doc.append(sec);
  });
  if (P.work.length) {
    doc.append(h("section", { class: "pp-work" }, h("h2", { text: P.workTitle }),
      h("div", { class: "pp-work-grid" }, ...P.work.map(w => h("figure", {}, img(w.media, "", w.title), w.title || w.text ? h("figcaption", {}, w.title ? h("b", { text: w.title }) : null, w.text ? h("span", { text: w.text }) : null) : null)))));
  }
  if (P.price && !compact) doc.append(printPrice(cfg, P.price, img));
  P.refs.forEach(r => {
    const sec = h("section", { class: "pp-refs" + (r.heading ? "" : " pp-cont") }, r.heading ? h("h2", { text: r.heading }) : null, r.intro ? h("p", { class: "pp-lede", text: r.intro }) : null);
    const pics = r.items.filter(x => x.kind === "image" || x.kind === "video"), files = r.items.filter(x => x.kind !== "image" && x.kind !== "video");
    if (pics.length) sec.append(h("div", { class: "pp-work-grid" }, ...pics.map(x => h("figure", {}, x.kind === "image" ? img(x.media, "", x.title) : h("div", { class: "pp-vid", text: "▶" }),
      x.title || x.text ? h("figcaption", {}, x.title ? h("b", { text: x.title }) : null, x.text ? h("span", { text: x.text }) : null) : null))));
    if (files.length) sec.append(h("ul", { class: "pp-files" }, ...files.map(x => { const href = refHref(cfg, x);
      return h("li", {}, h("b", { text: x.title || (x.kind === "pdf" ? "PDF" : "") }), x.meta ? h("span", { text: x.meta }) : null, href ? h("a", { href, dir: "ltr", text: href.replace(/^https?:\/\//, "") }) : null); })));
    doc.append(sec);
  });
  if (P.financial) doc.append(h("section", { class: "pp-money" }, h("h2", { text: P.financial.title }), P.financial.note ? h("p", { text: P.financial.note }) : null,
    h("p", { class: "pp-meta", text: P.financial.meta }), h("p", {}, h("a", { href: P.financial.url, dir: "ltr", text: P.financial.url.replace(/^https?:\/\//, "") }))));
  if (P.sign && (P.sign.place === "end" || !P.brief)) { const sg = signEl(); if (sg) doc.append(h("section", { class: "pp-end" }, sg)); }
  const site = location.origin + location.pathname;
  doc.append(h("section", { class: "pp-close" }, h("h2", { text: P.closing }),
    h("p", {}, P.brand ? h("b", { text: P.brand }) : null),
    P.email ? h("p", {}, h("a", { href: "mailto:" + P.email, text: P.email })) : null,
    h("p", {}, h("a", { href: site + "#for/" + slug, text: (site + "#for/" + slug).replace(/^https?:\/\//, "") }))));
  app.append(h("div", { class: "pp" }, bar, doc));
}

/** The price table on paper: striped rows that print in colour, a header row repeated on each page, rows never cut in two. */
function printPrice(cfg, v, img) {
  const sec = h("section", { class: "pp-price" }, h("h2", { text: v.title }));
  if (v.intro) sec.append(h("p", { class: "pp-lede", text: v.intro }));
  if (v.meta.length) sec.append(h("ul", { class: "pp-pmeta" }, ...v.meta.map(m => h("li", {}, h("small", { text: m.label }), h("b", { text: m.value })))));
  sec.append(priceTable(v, r => h("span", { class: "pr-ppics" }, ...r.media.slice(0, 3).map(id => img(id, "pp-ppic")).filter(Boolean))));
  sec.append(h("div", { class: "pr-pfoot" }, v.pricesIn ? h("small", { class: "pp-meta", text: v.pricesIn }) : h("span"), totalsBox(v)));
  [[v.termsTitle, v.terms], [v.notesTitle, v.notes]].filter(x => x[1]).forEach(([t, body]) =>
    sec.append(h("div", { class: "pp-pnote" }, h("h3", { text: t }), ...String(stripLinks(body)).split(/\n{2,}/).filter(Boolean).map(x => h("p", { text: x })))));
  return sec;
}

/** The address a printed reference points to (PDFs, articles, linked videos). */
function refHref(cfg, x) {
  if (x.link) return linkOk(x.link);
  const m = mediaItem(cfg, x.media); if (!m) return "";
  if (m.embed) return m.embed.provider === "youtube" ? "https://www.youtube.com/watch?v=" + m.embed.id : "https://vimeo.com/" + m.embed.id;
  const u = mediaUrl(m) || httpsOk(m.link); if (!u) return "";
  try { return new URL(u, location.href).href; } catch { return u; } // full address on paper
}

export { renderProposal, robots, ui };
