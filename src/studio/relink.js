/* ================= REPLACE A PAGE OR POP-UP WITH ANOTHER (plain helpers) =================
   Make the new page (or pop-up), then say "Replace with another…" on the old one: every button, card, flow item and
   menu link that opened the old one now opens the new one, the new one can take over the old one's place in the menu
   and (for the same kind) its web address, and the old one is deleted. One step, one Undo.
   No DOM, so tests/relink.test.ts can check it. */

const KINDS = { page: 'pages', modal: 'modals' };
const listOf = (cfg, kind) => (cfg[KINDS[kind]] = cfg[KINDS[kind]] || []);

/** Every {type:"page"|"modal", target} action in the settings. */
export function eachAction(cfg, fn) {
  const seen = new Set();
  const walk = (v) => {
    if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v);
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if ((v.type === 'page' || v.type === 'modal') && typeof v.target === 'string') fn(v);
    Object.values(v).forEach(walk);
  };
  walk(cfg);
}

/** How many buttons and links open this page or pop-up. */
export function countOpeners(cfg, kind, id) {
  let n = 0; eachAction(cfg, (a) => { if (a.type === kind && a.target === id) n++; }); return n;
}

/**
 * Replace one page or pop-up with another.
 * from / to: { kind: "page"|"modal", id }
 * opts: deleteOld (default true) · takeMenu (pages: the new one gets the old one's place, menu setting and breadcrumb parent)
 *       takeAddress (same kind only, needs deleteOld: the new one is renamed to the old id, so old web addresses still work)
 * Returns { ok, relinked, error? }.
 */
export function replaceWith(cfg, from, to, { deleteOld = true, takeMenu = true, takeAddress = false } = {}) {
  const A = listOf(cfg, from.kind), B = listOf(cfg, to.kind);
  const old = A.find((x) => x && x.id === from.id), nw = B.find((x) => x && x.id === to.id);
  if (!old || !nw) return { ok: false, relinked: 0, error: 'missing' };
  if (old === nw) return { ok: false, relinked: 0, error: 'same' };
  if (takeAddress && (from.kind !== to.kind || !deleteOld)) return { ok: false, relinked: 0, error: 'address' };
  let relinked = 0; const site = cfg.site = cfg.site || {};
  const index = A.indexOf(old);

  if (takeAddress) {
    /* the old one goes; the new one takes its id, so everything that opened the old one opens the new one */
    const newId = nw.id, oldId = old.id;
    A.splice(index, 1);
    eachAction(cfg, (a) => { if (a.type === from.kind && a.target === newId) a.target = oldId; else if (a.type === from.kind && a.target === oldId) relinked++; });
    nw.id = oldId;
    if (from.kind === 'page') {
      (cfg.pages || []).forEach((p) => { if (p && p.parent === newId) p.parent = oldId; });
      if (site.homePage === newId) site.homePage = oldId;
      if (takeMenu) takeMenuOf(old, nw);
      A.splice(A.indexOf(nw), 1); A.splice(Math.min(index, A.length), 0, nw);
    }
    return { ok: true, relinked };
  }

  eachAction(cfg, (a) => {
    if (a.type !== from.kind || a.target !== from.id) return;
    a.type = to.kind; a.target = to.id; delete a.section; relinked++;
  });
  if (from.kind === 'page') {
    (cfg.pages || []).forEach((p) => { if (p && p !== nw && p.parent === from.id) p.parent = to.kind === 'page' ? to.id : undefined; if (p && p.parent === undefined) delete p.parent; });
    if (site.homePage === from.id && to.kind === 'page') site.homePage = to.id;
  }
  if (from.kind === 'page' && to.kind === 'page' && takeMenu) takeMenuOf(old, nw);
  if (deleteOld && !(from.kind === 'page' && site.homePage === from.id)) { // the home page is only deleted once another page took its place
    A.splice(A.indexOf(old), 1);
    if (from.kind === 'page' && to.kind === 'page' && takeMenu) { A.splice(A.indexOf(nw), 1); A.splice(Math.min(index, A.length), 0, nw); }
  }
  return { ok: true, relinked };
}

function takeMenuOf(old, nw) {
  if ('nav' in old) nw.nav = old.nav;
  if (old.parent && old.parent !== nw.id) nw.parent = old.parent; else delete nw.parent;
}
