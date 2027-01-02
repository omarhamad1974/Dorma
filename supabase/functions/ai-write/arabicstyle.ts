/* ================= NATURAL ARABIC =================
   Stock phrases that make Arabic read as machine-written, and how to write instead (Omar, 2 Jan 2027).
   A short list on purpose: it travels with every request that writes Arabic. It never outranks the editor:
   Approved wording and the Arabic notes come after it and win.
   The idea and some of the phrases come from humanizer-semitic by OthmanAdi (MIT licence).
   Pure code (no Deno, no DOM, no network), so the vitest tests run it too. */

/** Phrases that say nothing: leave them out and start with the point itself. */
export const STOCK_AR = [
  'علاوة على ذلك',
  'من المهم الإشارة إلى',
  'تجدر الإشارة إلى',
  'لا بد من التنويه',
  'مما لا شك فيه',
  'في الآونة الأخيرة',
  'في عالم يتغير بسرعة',
  'في ظل التطورات المتسارعة',
  'في نهاية المطاف',
  'وفي الختام',
  'خلاصة القول',
];

/** The rule added to the instructions of every request that writes Arabic. */
export const arabicStyle = (): string =>
  `NATURAL ARABIC. Never use these stock phrases, or close variants of them; leave them out and start with the point itself: ${STOCK_AR.join('، ')}. ` +
  'Prefer an active verb to "تم" or "يتم" with a noun (نطبع and not يتم طباعة). Join sentences only where the link is needed, and do not begin one sentence after another with وبالتالي, كما أن or بالإضافة إلى. Vary the length of the sentences. ' +
  'This changes the wording only: never add a fact, a promise or a stronger claim, and never drop a condition or a limit. The GLOSSARY and the editor\'s notes win over this rule.';
