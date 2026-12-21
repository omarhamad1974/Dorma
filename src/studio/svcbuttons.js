/* ================= BUTTONS OF ONE SERVICE =================
   Service cards and automatic service pop-ups fill themselves from the services tree (servicesfill.js), so a button on them
   can't keep a change of its own. Each service keeps its buttons' choices instead (21 Dec, Omar):
   - c.moreBtn: its "More" button on a group of cards (the group's own page)
   - c.pageBtn: the button to its page, at the bottom of its automatic pop-up and in "Opens right here"
   Each is { off?: true, label?: { en, ar } }; empty words keep the built-in ones. Edit on page (pageedit.js servicePanel)
   and Services and categories change them. Pure: tests/svcbuttons.test.ts. */

export const SVC_BUTTONS = {
  more: { key: 'moreBtn', name: '"More" button on its group of cards', def: { en: 'More', ar: 'المزيد' } },
  page: { key: 'pageBtn', name: 'Button to its page (its pop-up and "Opens right here")', def: { en: 'See the service', ar: 'عرض الخدمة' } },
};

const words = (v) => (v && typeof v === 'object' ? { en: String(v.en || '').trim(), ar: String(v.ar || '').trim() } : { en: String(v || '').trim(), ar: '' });

/** The button as visitors see it: hidden or not, and its words (the service's own, else built in, per language). */
export function svcButton(c, which) {
  const s = SVC_BUTTONS[which]; if (!s) return { hidden: false, label: { en: '', ar: '' } };
  const o = (c && c[s.key] && typeof c[s.key] === 'object') ? c[s.key] : {};
  const w = words(o.label);
  return { hidden: !!o.off, label: { en: w.en || s.def.en, ar: w.ar || s.def.ar }, own: !!(w.en || w.ar) };
}

/** The service's own settings object for a button, made when missing (for the studio's fields). */
export function svcButtonSettings(c, which) {
  const s = SVC_BUTTONS[which]; if (!c || !s) return null;
  const o = c[s.key] && typeof c[s.key] === 'object' ? c[s.key] : {};
  o.label = { en: '', ar: '', ...words(o.label) };
  c[s.key] = o; return o;
}

/** Drops an empty settings object again, so untouched services stay as they were. */
export function tidySvcButton(c, which) {
  const s = SVC_BUTTONS[which]; if (!c || !s || !c[s.key]) return;
  const o = c[s.key], w = words(o.label);
  if (!o.off) delete o.off;
  if (!w.en && !w.ar) delete o.label;
  if (!Object.keys(o).length) delete c[s.key];
}

/** Which service a tap in the preview belongs to, from embed.js describePick: a card or button that carries data-svc,
    or anything inside an automatic service pop-up (_svc-<id>). btn: 'more' | 'page' | '' (not a button of the service). */
export function svcFromPick(d) {
  if (!d) return null;
  const m = /^_svc-(.+)$/.exec(String(d.modal || ''));
  if (d.svc) return { id: String(d.svc), btn: SVC_BUTTONS[d.svcBtn] ? d.svcBtn : '', popup: m ? m[1] : '' };
  if (m) return { id: m[1], btn: d.part === 'button' && d.more ? 'page' : '', popup: m[1] };
  return null;
}
