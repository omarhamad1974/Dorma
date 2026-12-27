/* ================= PRINT PRICE BY VOICE · THE WORDS (pure) =================
   Turns what someone said into tidy words the rules in printvoice.js can read: English and Arabic (Egyptian and standard),
   numbers in words as digits ("five hundred", "خمسمية", "ألف ونص"), one spelling for each unit. No DOM, no AI. */

const AR = '٠١٢٣٤٥٦٧٨٩', FA = '۰۱۲۳۴۵۶۷۸۹';
/** One spelling: small letters, Western digits, Arabic letters folded (أ إ آ → ا, ة → ه, ى ئ → ي), no vowel marks. */
export const fold = (s) => String(s ?? '').toLowerCase().replace(/[٠-٩]/g, (c) => String(AR.indexOf(c))).replace(/[۰-۹]/g, (c) => String(FA.indexOf(c)))
  .replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/[ىئ]/g, 'ي').replace(/ؤ/g, 'و').replace(/٫/g, '.').replace(/[’']/g, '')
  .replace(/(\d)[,٬](?=\d{3}(?!\d))/g, '$1');

/* ---------- numbers in words ---------- */
/** word → [kind, value]: n adds, h is times 100, k is times a thousand or a million, f is a fraction */
const NUM = new Map();
const put = (kind, v, words) => words.split(' ').forEach((w) => NUM.set(fold(w), [kind, v]));
'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ').forEach((w, i) => put('n', i + 1, w));
'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((w, i) => put('n', (i + 2) * 10, w)); put('n', 40, 'fourty'); put('n', 0, 'zero صفر');
[['واحد واحده'], ['اتنين اثنين اثنان تنين اثنتين'], ['تلاته ثلاثه تلات ثلاث تلت'], ['اربعه اربع'], ['خمسه خمس'], ['سته ست'], ['سبعه سبع'], ['تمانيه ثمانيه تمنيه تمن تمان ثماني ثمان'], ['تسعه تسع'], ['عشره عشر']].forEach(([w], i) => put('n', i + 1, w));
['حداشر احداشر', 'اتناشر اثناشر', 'تلتاشر تلاتاشر ثلاثتاشر', 'اربعتاشر', 'خمستاشر', 'ستاشر', 'سبعتاشر', 'تمنتاشر تمانتاشر', 'تسعتاشر'].forEach((w, i) => put('n', i + 11, w));
['عشرين عشرون', 'تلاتين ثلاثين ثلاثون', 'اربعين اربعون', 'خمسين خمسون', 'ستين ستون', 'سبعين سبعون', 'تمانين ثمانين ثمانون', 'تسعين تسعون'].forEach((w, i) => put('n', (i + 2) * 10, w));
const HUND = ['ميه', 'مايه', 'ميت', 'مايت'];
put('n', 100, HUND.join(' ')); put('n', 200, 'ميتين مايتين ميتان مايتان');
['تلت تلات ثلاث', 'ربع اربع', 'خمس', 'ست', 'سبع', 'تمن تمان ثمان ثماني', 'تسع'].forEach((stems, i) => stems.split(' ').forEach((s) => HUND.forEach((x) => put('n', (i + 3) * 100, s + x))));
put('h', 100, 'hundred hundreds'); put('k', 1000, 'thousand thousands الف الاف تلاف الالاف'); put('n', 2000, 'الفين الفان'); put('k', 1e6, 'million مليون');
put('f', 0.5, 'half نص نصف'); put('f', 0.25, 'quarter ربع');
const AND = /^(and|و)$/;
/** Numbers written in words become digits: "one thousand five hundred" → "1500", "الف وخمسميه" → "1500". */
export function digits(text) {
  const toks = []; // "و" stuck to a number word is its own word
  text.split(/\s+/).filter(Boolean).forEach((t) => { if (!NUM.has(t) && /^و./.test(t) && (NUM.has(t.slice(1)) || /^\d/.test(t.slice(1)))) toks.push('و', t.slice(1)); else toks.push(t); });
  const out = []; let total = 0, cur = null, last = '', big = 0, word = false, joined = false;
  const flush = () => { if (cur != null || total) out.push(String(Math.round((total + (cur || 0)) * 1000) / 1000)); if (joined) out.push('and'); total = 0; cur = null; big = 0; word = false; joined = false; };
  toks.forEach((t, i) => {
    const lit = /^\d+(\.\d+)?$/.test(t), hit = lit ? ['n', +t] : NUM.get(t), open = cur != null || total > 0;
    if (AND.test(t) && open && !joined) { joined = true; return; }
    if (t === 'a' && joined && NUM.get(toks[i + 1])?.[0] === 'f') return; // "two and a half"
    if ((t === 'point' || t === 'فاصله') && cur != null && !joined && (/^\d+$/.test(toks[i + 1]) || NUM.has(toks[i + 1]))) { last = 'point'; return; }
    if (!hit) { flush(); if (!((t === 'a' || t === 'an') && ['h', 'k'].includes((NUM.get(toks[i + 1]) || [])[0]))) out.push(t); last = t; return; }
    const [kind, v] = hit, c = cur || 0;
    if (last === 'point') { cur = +(c + '.' + v); last = ''; return; }
    if (kind === 'h') { joined = false; cur = (cur == null ? 1 : cur) * 100; word = true; }
    else if (kind === 'k') { const j = joined; if (j && !(cur == null && total)) { flush(); } joined = false; total += (cur == null ? 1 : cur) * v; big = v; cur = null; word = true; }
    else if (kind === 'f') { if (joined && open) { joined = false; if (cur == null && big) cur = v * big; else cur = c + v; } else if (open && !joined && cur != null && cur < 10 && v === 0.25) { flush(); cur = v; } else { flush(); cur = v; } word = true; }
    else {
      const sizeLetter = /^(a|b|اي|ايه)$/.test(last) && v >= 0 && v <= 7 && cur == null && !total;
      if (sizeLetter && !['h', 'k'].includes((NUM.get(toks[i + 1]) || [])[0])) { out.push(String(v)); last = 'done'; return; }
      const room = cur == null ? !lit || joined || !total : (c >= 100 && c % 100 === 0 && v < 100 && (!lit || joined) && word) || (c >= 20 && c % 100 >= 20 && c % 10 === 0 && v < 10 && v > 0 && !lit && word)
        || (joined && c % 100 < 10 && c % 100 > 0 && v >= 20 && v < 100 && v % 10 === 0 && word) || (v === 10 && c % 100 < 10 && c > 0 && /^عشر/.test(t) && !joined && word);
      if (cur != null && !joined && !lit && word && c < 10 && c > 0 && v >= 10 && v < 100 && v !== 10 && /^[a-z]/.test(t)) cur = c * 100 + v; // "one fifty" = 150
      else if (room && (cur == null ? !total || v < big : true)) { joined = false; cur = c + v; }
      else { flush(); cur = v; }
      word = !lit;
    }
    last = t;
  });
  flush();
  return out.join(' ');
}

/* ---------- units ---------- */
const UNITS = [[/^(centimet(er|re)s?|centi|cms?|سم|سنتي|سنتيمتر|سنتمتر)$/, 'cm'], [/^(millimet(er|re)s?|mms?|مم|ملي|مللي|مليمتر|ملليمتر)$/, 'mm'], [/^(met(er|re)s?|m|متر|امتار|م)$/, 'm'], [/^(inch|inches|بوصه|بوصات)$/, 'in'],
  [/^(gsm|grams?|grammes?|g|جرام|غرام|جم|جرامات)$/, 'gsm'], [/^(percent|بالميه|%|بالمايه)$/, '%'], [/^(by|x|×|\*|في)$/, 'x'], [/^(pages?|pp|صفحه|صفحات|صفح)$/, 'pages']];
/** What was said, ready for the rules: folded, numbers as digits, units as cm mm m in gsm % x pages. */
export function tidy(said) {
  let s = fold(said).replace(/[.](?!\d)/g, ' , ').replace(/[!?؟:"()،؛;\n]|,(?!\d)|,/g, ' , ').replace(/(\d)\s*[x×*]\s*(?=\d)/g, '$1 x ').replace(/[×*]/g, ' x ').replace(/%/g, ' % ')
    .replace(/(\d)k\b/g, '$1 thousand').replace(/(\d)(?=(cm|mm|m|gsm|g|in|pp|سم|جم|متر|جرام)(?![a-z\u0600-\u06ff]))/g, '$1 ').replace(/\b(roll|spot|die|pop|t)-/g, '$1 ').replace(/([a-z\u0600-\u06ff])-(?=[a-z\u0600-\u06ff\d])/g, '$1 ').replace(/(\d)-(?=[a-z\u0600-\u06ff])/g, '$1 ');
  s = s.replace(/half (?:a )?(met(?:er|re)|m)\b/g, 'half m').replace(/\b(a |one )?met(?:er|re) and a half\b/g, '1.5 m').replace(/(^|\s)مترين(?=\s|$)/g, '$1 2 متر').replace(/(^|\s)بانرين(?=\s|$)/g, '$1 2 بانر').replace(/(^|\s)(الـ|ال)?ميه في الميه/g, '$1');
  s = digits(s).split(' ').map((t) => (UNITS.find(([re]) => re.test(t)) || [0, t])[1]).join(' ');
  return (' ' + s + ' ').replace(/ سنتي m /g, ' cm ').replace(/ (\d+) m (?:and|و) (0?\.\d+) /g, (_, a, b) => ' ' + (+a + +b) + ' m ').replace(/ m (?:and|و) (0?\.\d+) /g, (_, b) => ' ' + (1 + +b) + ' m ').replace(/ (square|sq) m /g, ' m2 ').replace(/ m مربع /g, ' m2 ').replace(/\s+/g, ' ');
}
