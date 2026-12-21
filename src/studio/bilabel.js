/* "English | العربية" in one line of a Markdown file -> its two languages. The bar may have spaces around it or not ("Label|عربي"), and
   also be the full-width bar. When the Arabic comes first ("مفاهيم | Concepts") the two are swapped. Pure: tests/bilabel.test.ts. */
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
export function splitBilingual(raw) {
  const parts = String(raw == null ? '' : raw).split(/\s*[|｜¦]\s*/).map((p) => p.trim());
  let en = parts[0] || '', ar = parts.length > 1 ? parts[1] : '';
  if (ar && ARABIC.test(en) && !ARABIC.test(ar)) [en, ar] = [ar, en];
  return { en, ar };
}
