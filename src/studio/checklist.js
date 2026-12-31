/* ================= CHECKLIST TO AN ENQUIRY (section `checklist`) · RULES =================
   A photo beside services to tick, then a look over the choices, then they go to WhatsApp, an email or the project brief
   form. Nothing is sent by itself and no price is shown. Pure (tests/checklist.test.ts); drawn by checklistsite.js.
   Rows = services from the tree (the ticked ones in the studio, else those under the page's service, else every group),
   then the section's own rows for things that are not services. */
import { briefServices } from './brief';

const str = (v) => String((v && typeof v === 'object' ? v.en || v.ar : v) ?? '').trim();

/** -> [{ key, id, title, text, icon, color, on }] (texts already in the visitor's language) */
export function checkRows(cfg, sec, category = '') {
  let ids = Array.isArray(sec.services) ? sec.services.filter(Boolean) : [];
  if (!ids.length && sec.auto !== false && category) ids = (cfg.categories || []).filter((c) => c && c.parent === category).map((c) => c.id);
  const auto = sec.auto === false && !ids.length ? [] : briefServices(cfg, ids);
  const own = (Array.isArray(sec.items) ? sec.items : []).filter((x) => x && !x.hidden && str(x.title));
  return [...auto.map((s) => ({ key: s.id, id: s.id, title: str(s.label), text: str(s.text), icon: s.icon, color: s.color, on: false })),
    ...own.map((x, i) => ({ key: 'own' + i, id: '', title: str(x.title), text: str(x.text), icon: x.icon || '', color: '', on: !!x.on }))];
}
/** What goes with the enquiry: one line for an email's subject, a list elsewhere. */
export function checkNote(rows, { title = '', note = '', oneLine = false } = {}) {
  const names = rows.map((r) => r.title), n = str(note), t = str(title);
  if (!names.length && !n) return '';
  if (oneLine) return (t ? t + ': ' : '') + names.join(', ') + (n ? '. ' + n.replace(/\s+/g, ' ') : '');
  return [t ? t + ':' : '', ...names.map((x) => '• ' + x), n].filter(Boolean).join('\n');
}
/** The brief form gets the services as services; the rest as its notes. */
export const briefPick = (rows, note = '') => ({ services: rows.filter((r) => r.id).map((r) => r.id), notes: checkNote(rows.filter((r) => !r.id), { note }) });
