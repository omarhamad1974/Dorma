/* ================= WRITE ONE MISSING BOX WITH AI =================
   The "Write with AI" button on a row of Writing help → Missing texts. One box at a time:
   - no Arabic yet: the Arabic is translated from the English (ai-write translateBatch);
   - no English yet, Arabic there: the English is put in from the Arabic (ai-write writeBatch, as Fill missing does);
   - empty in both: the English is written (writeBatch, with the page's own words around it as context), then the
     Arabic from it.
   The style is the one Fill missing content remembers (cfg.ai.fill: style, general knowledge), and the service
   reference of the place is used when there is one. Nothing is written into the site here: the caller gets the
   words back ({ en, ar, gap, why }) and decides. */
import { knows } from './aiknow';
import { Store, callFunction } from './store';
import { checkAi } from './ai';
import { STATUS_TEXT } from './aitext';
import { batches, batchRequest, applyBatch } from './translate';
import { fillPlan, pageContext, writeRequest, applyEnglish, arabicBoxes } from './fillmissing';
import { siteTexts } from './langcheck';
import { SECTION_TYPES } from './data';
import { svcFor } from './svcrefsui';

/** The other texts of the same place (page, pop-up…) as Fill missing's boxes, for context. */
function placeBoxes(row) {
  const top = row.where[0];
  return siteTexts(Store.draft, SECTION_TYPES).filter((r) => r.where[0] === top)
    .map((r, i) => ({ id: 'c' + i, obj: r.obj, key: r.key, kind: r.kind, label: r.field, where: r.where.join(' › '), en: r.en, ar: r.ar, parent: r.parent }));
}

/**
 * Writes the missing words of one row. row: a Missing texts row (langcheck.js languageGaps).
 * @returns {Promise<{ en: string, ar: string, gap: boolean, why: string }>} en/ar: only the language(s) written.
 */
export async function writeOneBox(row, { note = '' } = {}) {
  const D = Store.draft, out = { en: '', ar: '', gap: false, why: '' };
  const st = await checkAi();
  if (st.state !== 'ready') { out.why = st.message || STATUS_TEXT[st.state] || STATUS_TEXT.error; return out; }
  const pref = (D.ai && D.ai.fill) || {};
  const call = async (body) => {
    const r = await callFunction('ai-write', body);
    if (!r.ok) out.why = r.message || 'The AI service didn\'t answer.';
    return r;
  };
  const where = row.where.join(' › ');
  const tmp = { v: JSON.parse(JSON.stringify(row.obj[row.key] ?? '')) };
  const box = { id: 'x', obj: tmp, key: 'v', kind: row.kind, label: row.field, where, en: row.en, ar: row.ar, parent: row.parent };

  let en = row.en;
  if (row.need !== 'ar') { // write the English (new, or from the Arabic)
    const others = placeBoxes(row);
    const plan = fillPlan([box, ...others.filter((b) => !(b.obj === row.obj && b.key === row.key))], { arabic: false, optional: true, hidden: true });
    const r0 = plan.rows.find((r) => r.box === box);
    if (!r0) { out.why = 'This box holds facts only you know (numbers, names, prices), so the AI leaves it to you.'; return out; }
    const context = pageContext(others, [note ? 'What the editor wants here: ' + note : '']);
    const svc = svcFor(D, { obj: row.obj, text: context });
    const r = await call(writeRequest([r0], { context, brief: note, tune: pref.style || {}, general: knows(D.ai, 'fill'), ai: D.ai || {}, glossary: D.glossary, svc, cfg: D }));
    if (!r.ok) return out;
    const got = applyEnglish([r0], r.items || {});
    if (!got.done.length) { out.why = r0.why || 'No English came back.'; return out; }
    out.en = r0.en; out.gap = r0.gap; en = r0.en;
    if (row.need === 'en') return out; // the Arabic was already there
    const parts = batches(arabicBoxes([r0]));
    if (!parts.length) return out;
    return arabic(parts[0], out, call, (b) => { b.row.ar = b.ar; });
  }
  /* only the Arabic */
  const parts = batches([{ ...box, en }]);
  if (!parts.length) { out.why = 'There is no English to translate.'; return out; }
  return arabic(parts[0], out, call);
}

async function arabic(part, out, call, each = () => {}) {
  const D = Store.draft;
  const { body, keeps } = batchRequest(part, { context: 'Website: ' + (part[0].where || ''), ai: D.ai || {}, glossary: D.glossary, cfg: D });
  const r = await call(body);
  if (!r.ok) return out;
  const got = applyBatch(part, r.items || {}, keeps, D.glossary);
  got.filled.forEach((b) => { each(b); out.ar = b.ar; });
  if (!out.ar && got.failed.length) out.why = got.failed[0].why || 'No Arabic came back.';
  return out;
}

/** Arabic for one English text (translateBatch), or { ar:'', why }. kind: 'text' | 'area'. words: { ar:[lo,hi] } from Lengths and style. */
export async function translateOne(en, { kind = 'text', label = 'Text', where = '', words = null } = {}) {
  const out = { en: '', ar: '', gap: false, why: '' };
  const st = await checkAi();
  if (st.state !== 'ready') { out.why = st.message || STATUS_TEXT[st.state] || STATUS_TEXT.error; return out; }
  const tmp = { v: { en, ar: '' } };
  const parts = batches([{ id: 'x', obj: tmp, key: 'v', kind, label, where, en: String(en || ''), ar: '', words }]);
  if (!parts.length) { out.why = 'There is no English to translate.'; return out; }
  return arabic(parts[0], out, async (body) => { const r = await callFunction('ai-write', body); if (!r.ok) out.why = r.message || 'The AI service didn\'t answer.'; return r; });
}
