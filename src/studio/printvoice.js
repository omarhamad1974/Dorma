/* ================= PRINT PRICE BY VOICE · THE RULES (pure) =================
   A small talk about one job: hear(costs, talk, said) reads a sentence into the job, nextQuestion(costs, talk) says what is
   still missing, answerWords() reads the job and its price back. English and Arabic. Only the owner's own papers, materials
   and finishing are used, nothing is guessed: an unclear word becomes a question with choices.
   Numbers and units: printspeech.js. The price itself: printcost.js priceJob. The microphone and the screen: printvoicepanel.js. */
import { tidy, fold } from './printspeech';
import { priceJob, cleanJob, shownRows, JOB_BLANK, fmt } from './printcost';

/* ---------- words for papers, materials and finishing ---------- */
const B = (en, ar) => ({ en, ar });
/** [id, how it is said, its Arabic name]. The same words are looked for in the names of the owner's own rows. */
const PAPER = [['gloss', /gloss|shiny|لامع|لميع|جلوسي/, 'لامع'], ['matte', /\bmatt?e?\b|silk|(^| )مط( |$)|مطفي|مات( |$)/, 'مط'], ['coated', /coated|couche|art paper|كوشيه|كوشي( |$)/, 'كوشيه'], ['offset', /\boffset|uncoated|wood ?free|اوفست|اوفيست|طبع( |$)/, 'أوفست'], ['copy', /copy paper|photocopy|تصوير/, 'تصوير'],
  ['bristol', /bristol|ivory|بريستول|برستول|ايفوري/, 'بريستول'], ['duplex', /duplex|دوبلكس|دوبليكس/, 'دوبلكس'], ['kraft', /kraft|craft|كرافت/, 'كرافت'], ['sticker', /sticker|adhesive|label|ستيكر|لاصق/, 'ستيكر'], ['newsprint', /newsprint|جورنال|جرايد/, 'جورنال']];
const MATERIAL = [['mesh', /mesh|ميش|مش( |$)/, 'بانر ميش'], ['banner', /banner|بانر|بنر/, 'بانر'], ['vinyl', /vinyl|sticker|فينيل|ستيكر|لاصق/, 'ستيكر فينيل'], ['canvas', /canvas|كانفاس|كانفس/, 'كانفاس'], ['backlit', /back ?lit|باك ?ليت|باكلايت|مضي/, 'باك ليت'], ['flex', /flex|فلكس|فليكس/, 'فلكس'], ['foam', /foam|فوم/, 'فوم'], ['film', /\bfilm|فيلم/, 'فيلم']];
const LAM = /laminat\w*|lamination|سلوفان|لامينيشن|لامنيشن|سوليفان/;
const FINISH = [['lamMatte', /matte laminat|laminat\w* matte|سلوفان مط|مط سلوفان/, 'سلوفان مط'], ['lamGloss', /gloss\w* laminat|laminat\w* gloss|سلوفان لامع|لامع سلوفان/, 'سلوفان لامع'], ['uv', /spot|\buv\b|سبوت|يو في/, 'سبوت يو في'], ['foil', /foil|فويل|بصمه/, 'فويل'], ['emboss', /emboss|deboss|بارز|تغويص/, 'طباعة بارزة'],
  ['round', /round(ed)?( the)? corner|زوايا|كورنر/, 'زوايا دائرية'], ['die', /die ?cut|تكسير|دايكت|داي كات/, 'تكسير'], ['fold2', /(2|3) folds?|tri ?fold|folds? twice|طيتين|2 طيه|3 طيه/, 'طيتين'], ['fold1', /1 fold|bi ?fold|half ?fold|fold(ed)? (in|once)( half)?|(^| )(1 )?طيه( 1)?/, 'طية واحدة'],
  ['trim', /cut(ting)? to size|trim|(^| )قص( |$)/, 'قص على المقاس'], ['crease', /creas|scor(e|ing)|تحزيز|ريجه/, 'ريجة']];
const LARGE = [['lam', LAM, 'سلوفان'], ['hem', /\bhem|تنيه|ثنيه|كفافه|لحام/, 'تنية الحواف'], ['eyelet', /eyelet|grommet|\brings?\b|عيون|حلقات|كبسول/, 'عيون معدن'], ['contour', /cut(ting)? to shape|contour|shape cut|قص علي الشكل|قص ليزر|(^| )قص( |$)/, 'قص على الشكل'], ['install', /install|تركيب/, 'تركيب']];
const BIND = [['staple', /stapl\w*|saddle|stitch|دبوس|تدبيس|دباسه/, 'دبوس'], ['glue', /glue[d]?( spine)?|perfect|بشر|غرا|كعب لصق/, 'كعب بشر'], ['wire', /wire|spiral|سلك|سبيرال/, 'سلك'], ['hard', /hard ?(cover|back|bound)|هارد( كفر| كافر)?|تجليد فاخر|غلاف صلب/, 'هارد كفر']];
const WORDS = { papers: PAPER, materials: MATERIAL, finishing: FINISH, large: LARGE, binding: BIND };
const idsIn = (list, text) => WORDS[list].filter(([, re]) => re.test(text)).map(([id]) => id);
const rowIds = (list, r) => idsIn(list, tidy(r.name));
const SMALL = /^(one|two|side|sides|test|paper|card|the|and|with|press|sheet|من|علي|ورق|cover|size|gsm|for|edge|edges|\d.*)$/;
/** A row whose name none of our words know is found by its own words: all of them must be said. */
const byName = (r, text) => { const w = tidy(r.name).split(' ').filter((x) => x.length > 2 && !SMALL.test(x) && /[a-z\u0600-\u06ff]/.test(x)); return w.length > 0 && w.every((x) => text.includes(x)); };
/** The rows of a list that fit what was said best. [] = none was named. */
function rowsFor(list, rows, ids, text) {
  let best = 0, out = [];
  rows.forEach((r) => { const own = rowIds(list, r), n = own.length ? own.filter((x) => ids.includes(x)).length - (own.length > ids.length ? 0.1 * (own.length - ids.length) : 0) : text && byName(r, text) ? 1 : 0; if (n > 0 && own.length ? own.some((x) => ids.includes(x)) : n > 0) { if (n > best + 1e-9) { best = n; out = [r]; } else if (Math.abs(n - best) < 1e-9) out.push(r); } });
  return out;
}
/** A row's name to say or show: Arabic when we know the words. */
export function rowWords(list, r, lang) {
  const g = list === 'papers' && r.gsm !== '' ? fmt(r.gsm) : '';
  if (lang !== 'ar') return r.name + (g ? ' ' + g + ' gsm' : '');
  const ids = rowIds(list, r); let n = WORDS[list].filter(([id]) => ids.includes(id)).map((x) => x[2]);
  if (list === 'papers' && ids.includes('coated')) n = ['كوشيه', ...n.filter((x) => x !== 'كوشيه')];
  if (list === 'materials' && ids.includes('mesh')) n = ['بانر ميش'];
  return (n.length ? n.join(' ') : r.name) + (g ? ' ' + g + ' جرام' : '');
}

/* ---------- sizes ---------- */
const A = [[84.1, 118.9], [59.4, 84.1], [42, 59.4], [29.7, 42], [21, 29.7], [14.8, 21], [10.5, 14.8], [7.4, 10.5]];
const LOAN = { تو: 2, ثري: 3, تري: 3, فور: 4, فايف: 5, سيكس: 6, وان: 1 };
const CM = { cm: 1, mm: 0.1, m: 100, in: 2.54 };
const r1 = (n) => Math.round(n * 100) / 100;
const N = '(\\d+(?:\\.\\d+)?)', U = '(?: (cm|mm|m|in)(?= |$))?';
/** What to call a size: "A5" or "9 × 5 cm" or "3 × 2 m". */
export function sizeWords(w, h, lang, metres) {
  const i = A.findIndex(([a, b]) => (Math.abs(a - w) < 0.05 && Math.abs(b - h) < 0.05) || (Math.abs(a - h) < 0.05 && Math.abs(b - w) < 0.05)), by = lang === 'ar' ? ' في ' : ' by ';
  if (i >= 0) return 'A' + i + (w > h ? (lang === 'ar' ? ' بالعرض' : ' landscape') : '');
  return metres && w >= 100 && h >= 100 ? fmt(w / 100) + by + fmt(h / 100) + (lang === 'ar' ? ' متر' : ' metres') : fmt(w) + by + fmt(h) + (lang === 'ar' ? ' سم' : ' cm');
}

/* ---------- a talk ---------- */
const SLOTS = { sheet: ['size', 'qty', 'paper', 'sides', 'finish'], booklet: ['size', 'pages', 'qty', 'paper', 'cover', 'bind', 'finish'], large: ['material', 'size', 'qty', 'finish'] };
/** A new talk. known = what has been said; hint = the paper as far as it is known; papers / covers = the rows that fit (the same paper in several sheet sizes). */
export const newTalk = () => ({ job: cleanJob(JOB_BLANK()), kind: '', known: {}, hint: {}, papers: [], covers: [], raw: '', usual: null, unsure: null, misses: 0 });
/** A talk about the job that is already on the screen: everything counts as said. */
export function talkAbout(costs, job) {
  const t = newTalk(); t.job = cleanJob(job); t.kind = t.job.kind; SLOTS[t.kind].forEach((k) => { t.known[k] = true; });
  t.papers = [t.job.paper].filter(Boolean); t.covers = [t.job.coverPaper].filter(Boolean);
  const p = shownRows(costs.papers).find((r) => r.id === t.job.paper); if (p) t.hint.paper = { ids: rowIds('papers', p), gsm: p.gsm || '' };
  return t;
}
const KIND = [['booklet', /booklet|magazine|catalog|brochure with|كتيب|كتاب|مجله|كتالوج|\d pages/], ['large', /banner|roll ?up|\bmesh|vinyl|canvas|back ?lit|foam|\bflex|billboard|large (format|print)|بانر|بنر|رول ?اب|فلكس|فليكس|فوم|كانفاس|كانفس|فينيل|يافطه|لوحه/],
  ['sheet', /flyers?|flier|cards?\b|leaflet|brochure|letter ?head|poster|menu|invitation|certificate|فلاير|كارت|كروت|بروشور|مطويه|بوستر|منيو|دعوه|دعوات|شهاد|ورق خطاب|ليتر ?هيد/]];
const NOUN = '(?:cop(?:y|ies)|pieces?|pcs|units?|flyers?|fliers?|cards?|leaflets?|brochures?|booklets?|magazines?|catalog(?:ue)?s?|posters?|banners?|stickers?|menus?|letter ?heads?|roll ?ups?|prints?|certificates?|invitations?|نسخه|نسخ|قطعه|قطع|حته|فلاير|فلايرات|كارت|كروت|بروشور|كتيب|كتاب|مجله|كتالوج|بوستر|بانر|بنر|ستيكر|رول ?اب|لوحه|منيو)';
const USUAL = [[/(business )?cards?\b|كارت|كروت/, 9, 5], [/letter ?head|ورق خطاب|ليتر ?هيد/, 21, 29.7], [/roll ?up|رول ?اب/, 85, 200]];
const EDIT = /^ ?(please )?(make|change|set|instead|without|remove|no |add|with|only|خلي|غير|بدون|من غير|شيل|زود|ضيف|بدل|مع )/;
const NEW = /new job|another job|start (again|over)|شغل جديد|شغله جديد|من الاول|ابدا من جديد/;
const NONE = /^ ?(no|none|nothing|no thanks|no finishing|without( finishing)?|skip|لا|لأ|مفيش|بدون( تشطيب)?|من غير( تشطيب)?|ولا حاجه|خلاص|لا شكرا) ?$/;
const YES = /^ ?(yes|yeah|yep|ok|okay|sure|the usual|usual|same|ايوه|اه|نعم|تمام|ماشي|العادي|اوكي)( |$)/;
const has = (o) => Object.keys(o).length > 0;

/** Reads a sentence into the talk (the talk is changed). ask = the question it answers, if any.
    → { heard: [slot], again: true when nothing in it made sense, fresh: true when it started a new job } */
export function hear(costs, t, said, ask = '') {
  let s = tidy(said).replace(/ , /g, ' , '); const heard = [], got = (k) => { t.known[k] = true; if (!heard.includes(k)) heard.push(k); }; t.unsure = null;
  const take = (re, fn) => { const m = re.exec(s); if (m) { const keep = fn(m); if (keep !== false) s = s.slice(0, m.index) + ' ; ' + s.slice(m.index + m[0].length); } return !!m; };
  if (NEW.test(s)) { Object.assign(t, newTalk()); ask = ''; s = s.replace(NEW, ' '); if (!/[a-z\u0600-\u06ff\d]{2,}/.test(s)) return { heard: ['new'], fresh: true }; }
  const none = NONE.test(s), kind = (KIND.find(([k, re]) => re.test(s)) || [''])[0];
  /* a whole new job, or a change to this one? */
  const facts = [new RegExp(' x |' + ' a ?[0-7] |اي[ه]? ').test(s), new RegExp('\\d (a ?\\d )?(\\w+ )?' + NOUN).test(s), idsIn('papers', s).length > 0].filter(Boolean).length;
  const fresh = !!t.kind && ((kind && kind !== t.kind && ask !== 'kind' && !(ask && ask !== 'price' && !facts)) || (!!kind && facts >= 2 && !ask && !EDIT.test(s)));
  if (fresh) { Object.assign(t, newTalk()); ask = ''; }
  if (!t.kind) {
    let k = kind; const said0 = s;
    if (ask === 'kind') k = kind || (/book|كتي/.test(s) ? 'booklet' : /large|big|كبير/.test(s) ? 'large' : /flat|sheet|small|صغير/.test(s) ? 'sheet' : '');
    if (!k && /sticker|ستيكر/.test(s) && new RegExp(N + ' m |' + N + ' m x').test(s)) k = 'large';
    if (!k) { if (none || !(/\d/.test(s) || ['papers', 'finishing', 'materials', 'binding'].some((l) => idsIn(l, s).length))) { t.misses++; return { heard, again: true }; } t.raw = (t.raw + ' ' + said0).slice(-400); return { heard: ['part'], again: false }; }
    t.kind = k; t.job = cleanJob({ ...JOB_BLANK(k), margin: '' }); heard.push('kind');
    if (t.raw) { s = ' ' + t.raw + ' , ' + s + ' '; t.raw = ''; }
  }
  const j = t.job, large = t.kind === 'large', book = t.kind === 'booklet', usual = USUAL.find(([re]) => re.test(s)); if (usual) t.usual = usual.slice(1);

  /* margin, press */
  take(new RegExp('(?: margin| هامش| مكسب| ربح)(?: of| to)? ' + N + '(?: %)?| ' + N + ' %(?: margin| مكسب| هامش| ربح)?'), (m) => { j.margin = +(m[1] ?? m[2]); heard.push('margin'); });
  if (!large) {
    take(/ (on |in |by )?(the )?(digital|ديجيتال|ديجتال)( press| printing| machine)?| (طباعه|ماكينه) (ديجيتال|ديجتال)/, () => { j.press = 'digital'; heard.push('press'); });
    take(/ (on |in |by )?(the )?offset (press|printing|machine)| on offset| (طباعه|ماكينه) اوفست/, () => { j.press = 'offset'; heard.push('press'); });
    take(/ (the )?cheap(est|er)( press| way)?| (الارخص|ارخص)( ماكينه)?/, () => { j.press = ''; heard.push('press'); });
  }
  /* size */
  const lay = () => { if (/landscape|horizontal|بالعرض|عرضي|نايم/.test(s) && j.w < j.h) [j.w, j.h] = [j.h, j.w]; };
  const setSize = (w, h) => { if (w > 0 && h > 0) { j.w = r1(w); j.h = r1(h); lay(); got('size'); } };
  const cmOf = (v, u, other) => { if (u) return v * CM[u]; if (other === 'm') return v > 20 ? v : v * 100; if (other) return v * CM[other]; return large && v <= 10 ? v * 100 : v; };
  if (!take(new RegExp(' ' + N + U + ' x ' + N + U + '(?= )'), (m) => setSize(cmOf(+m[1], m[2], m[4]), cmOf(+m[3], m[4], m[2]))) && !take(new RegExp(' m x ' + N + U + '(?= )'), (m) => setSize(100, cmOf(+m[1], m[2], 'm')))) {
    s = s.replace(/ m x (?=m )/, ' 1 m x 1 '); if (!take(new RegExp(' ' + N + U + ' x (m|1 m) '), (m) => setSize(cmOf(+m[1], m[2], 'm'), 100))) {
      const sizes = []; let m; const re = / (?:a|اي|ايه|ا) ?([0-7])(?= (?!x |cm |mm |m |in |gsm |pages ))| (?:اي|ايه) (تو|ثري|تري|فور|فايف|سيكس|وان)(?= )/g;
      while ((m = re.exec(s))) sizes.push([+(m[1] ?? LOAN[m[2]]), m.index, m[0].length]);
      if (sizes.length) { const n = Math.min(...sizes.map((x) => x[0])); setSize(A[n][0], A[n][1]); sizes.reverse().forEach(([, i, l]) => { s = s.slice(0, i) + ' ; ' + s.slice(i + l); }); }
      else if (/ dl /.test(s)) { setSize(9.9, 21); s = s.replace(' dl ', ' ; '); }
      else if (/landscape|horizontal|بالعرض|عرضي/.test(s) && t.known.size) { lay(); got('size'); }
      else if (ask === 'size') { const two = s.match(/\d+(\.\d+)?/g) || []; if (two.length === 2) { const u = (/ (cm|mm|m|in) /.exec(s) || [])[1]; setSize(cmOf(+two[0], '', u), cmOf(+two[1], '', u)); s = ' '; } else if (t.usual && (YES.test(s) || /usual|standard|عادي/.test(s))) { setSize(t.usual[0], t.usual[1]); s = ' '; } }
    }
  }
  /* pages */
  if (book) { take(new RegExp(' ' + N + ' pages(?= )'), (m) => { j.pages = Math.round(+m[1]); got('pages'); }); if (ask === 'pages' && !heard.includes('pages')) take(new RegExp('^\\D*' + N + '\\D*$'), (m) => { j.pages = Math.round(+m[1]); got('pages'); }); }
  /* binding, before the word "cover" is read */
  if (book) { const rows = shownRows(costs.binding), hit = rowsFor('binding', rows, idsIn('binding', s), s); if (hit.length === 1) { j.bind = hit[0].id; got('bind'); } else if (hit.length > 1) t.unsure = { slot: 'bind', rows: hit.map((r) => r.id) }; s = s.replace(BIND[3][1], ' ; '); }
  /* finishing: taken out first, so "matte lamination" is not a matte paper */
  s = finishing(costs, t, s, got, ask, none);
  if (!large) {
    /* sides and colours */
    const black = / black (and|&) white| black only| 1 colou?rs?| mono| ابيض واسود| ابيض و اسود| اسود بس| لون واحد| لون 1| 1 لون/.test(s), full = / (full|4) colou?rs?| in colou?r| الوان| 4 لون/.test(s);
    const ink = black ? 1 : full ? 4 : 0, cc = /(?: )([0-6]) (?:\/|over|علي) ([0-6])(?= )/.exec(s.replace(/([0-6])\/([0-6])/g, '$1 / $2'));
    const two = /(both|2|two|double|dual) ?-?(sides?|sided|faces?)|double ?sided|front and back|back (and|to) back|وشين|وجهين|وش و ?(ضهر|ظهر)|وجه و ?(ضهر|ظهر)|الوشين|الوجهين|2 وش|2 وجه/, one = /(1|one|single) ?(sides?|sided|faces?)|front only|وش 1|وجه 1|1 وش|1 وجه|وش بس|وجه بس|وش واحد|وجه واحد/;
    const sides = two.test(s) || (ask === 'sides' && / (both|2|double|الاتنين) /.test(s)) ? 2 : one.test(s) || (ask === 'sides' && / (1|single|front) /.test(s)) ? 1 : 0;
    if (book) { if (ink) { j.inside = ink; heard.push('ink'); } }
    else if (cc) { j.front = +cc[1] || 4; j.back = +cc[2]; got('sides'); }
    else { if (sides) { j.front = ink || j.front || 4; j.back = sides === 2 ? j.front : 0; got('sides'); } else if (ink) { if (ask === 'sides' || t.known.sides) got('sides'); else heard.push('ink'); j.front = ink; if (j.back) j.back = ink; } if (/ black (on the )?back| (الضهر|الظهر) اسود/.test(s)) { j.front = 4; j.back = 1; got('sides'); } }
    s = s.replace(/([0-6]) ?(\/|over|علي) ?([0-6]) /g, ' ; ').replace(new RegExp(two.source, 'g'), ' ; ').replace(new RegExp(one.source, 'g'), ' ; ').replace(/ \d (colou?rs?|لون|الوان)/g, ' ; ');
    s = paperWords(costs, t, s, got, ask, book);
  } else {
    const rows = shownRows(costs.materials), hit = rowsFor('materials', rows, idsIn('materials', s), s);
    if (hit.length === 1) { j.material = hit[0].id; got('material'); } else if (hit.length > 1) t.unsure = { slot: 'material', rows: hit.map((r) => r.id) };
  }
  /* quantity: a number next to a word for pieces, or the only number left */
  const q = new RegExp(' ' + N + '(?: (?!and |و )[a-z\\u0600-\\u06ff]+){0,2}? ' + NOUN + '(?= )').exec(s) || new RegExp(' (?:quantity|qty|الكميه|كميه|عدد|العدد)(?: is| of| to)? ' + N + '(?= )').exec(s), left = (s.match(/ \d+(\.\d+)?(?= )/g) || []).map(Number).filter((n) => n >= 1);
  const set = (n) => { if (n >= 1 && n <= 1e7) { j.qty = Math.round(n); got('qty'); } };
  if (q) set(+q[1]); else if (left.length === 1 && (left[0] !== 1 || ask === 'qty') && !['pages', 'paper', 'cover', 'sides', 'finish'].includes(ask) && !(ask === 'size' && left[0] < 50)) set(left[0]);
  else if (left.length > 1 && !t.known.qty) t.unsure = t.unsure || { slot: 'qty', nums: [...new Set(left)].slice(0, 4) };
  else if (!q && left.length === 1 && left[0] !== 1 && heard.length && !t.known.qty) set(left[0]);

  if (t.unsure) t.known[t.unsure.slot] = false;
  const again = !heard.length && !t.unsure; t.misses = again ? t.misses + 1 : 0;
  return { heard, again, fresh };
}
function finishing(costs, t, s, got, ask, none) {
  const list = t.kind === 'large' ? 'large' : 'finishing', rows = shownRows(costs[list]), j = t.job;
  if (none && ask === 'finish') { j.finish = {}; got('finish'); return ' '; }
  if (/ (no|without|any) finishing| (بدون|من غير) (اي )?تشطيب/.test(s)) { j.finish = {}; got('finish'); return s.replace(/ (no|without|any) finishing| (بدون|من غير) (اي )?تشطيب/, ' ; '); }
  /* the word beside the lamination belongs to it: before it in English, after it in Arabic */
  let kind = '', off = false, times = 1;
  const lam = new RegExp('((?:no|without|remove|بدون|من غير|شيل)(?: the| ال)? )?(gloss|glossy|matte?|silk )? ?(' + LAM.source + ')(?: (gloss|glossy|matte?|لامع|مط|مطفي)(?= ))?(?: (?:on |علي )?(both|2|الوشين|الوجهين|وشين|وجهين)(?: sides?)?(?= )| (?:on )?1 sides?)?').exec(s.replace(/ال(?=سلوفان)/g, ' '));
  if (lam) {
    s = s.replace(/ال(?=سلوفان)/g, ' '); off = !!lam[1]; const w = (lam[2] || lam[4] || '').trim(); kind = /gloss|لامع/.test(w) ? 'lamGloss' : w ? 'lamMatte' : ''; times = lam[5] ? 2 : 1;
    if (!w) { const back = /(لامع|مط) $/.exec(s.slice(0, lam.index)); if (back && !/كوشيه (لامع|مط) $/.test(s.slice(0, lam.index)) && !idsIn('papers', s.slice(0, lam.index).replace(/(لامع|مط) $/, '')).length) kind = back[1] === 'لامع' ? 'lamGloss' : 'lamMatte'; }
    s = s.slice(0, lam.index) + ' ; ' + s.slice(lam.index + lam[0].length);
    const lams = rows.filter((r) => (list === 'large' ? LAM : /laminat|سلوفان/).test(tidy(r.name))), hit = lams.filter((r) => list === 'large' || !kind || rowIds(list, r).includes(kind));
    if (off) { (kind ? hit : lams).forEach((r) => { delete j.finish[r.id]; }); got('finish'); }
    else if (hit.length === 1) { lams.forEach((r) => { delete j.finish[r.id]; }); j.finish[hit[0].id] = times; got('finish'); }
    else if (hit.length) t.unsure = { slot: 'finish', rows: hit.map((r) => r.id), times };
  } else if (ask === 'finish' && list === 'finishing' && /gloss|matte?|لامع|مط/.test(s) && t.lamAsked) { const id = /gloss|لامع/.test(s) ? 'lamGloss' : 'lamMatte', r = rows.find((x) => rowIds(list, x).includes(id)); if (r) { j.finish[r.id] = t.lamAsked; got('finish'); s = ' '; } }
  t.lamAsked = t.unsure ? times : 0;
  rows.forEach((r) => {
    if (LAM.test(tidy(r.name))) return; const ids = rowIds(list, r), w = WORDS[list].find(([id]) => ids.includes(id)), re = w && w[1], m = re ? re.exec(s) : byName(r, s) ? { index: 0 } : null; if (!m) return;
    if (w && w[0] === 'fold1' && FINISH.find((x) => x[0] === 'fold2')[1].test(s)) return;
    const no = /(no|without|remove|بدون|من غير|شيل)( the| any)? ?(ال)?$/.test(s.slice(0, m.index + (m[0] ? m[0].search(/\S/) : 0)).trimEnd());
    if (no) delete j.finish[r.id]; else { if (w && /^fold/.test(w[0])) rows.forEach((x) => { if (rowIds(list, x).some((i) => /^fold/.test(i))) delete j.finish[x.id]; }); j.finish[r.id] = 1; } got('finish');
  });
  if (list === 'finishing' && / (folded|folding|مطوي|مطويه) /.test(s) && !rows.some((r) => j.finish[r.id] && rowIds(list, r).some((i) => /^fold/.test(i)))) { const f = rows.filter((r) => rowIds(list, r).some((i) => /^fold/.test(i))); if (f.length === 1) { j.finish[f[0].id] = 1; got('finish'); } else if (f.length) t.unsure = t.unsure || { slot: 'finish', rows: f.map((r) => r.id), times: 1, fold: true }; }
  const more = /(\d) ?(folds?|طيه|طيات)|spot ?uv|\buv\b/g; return s.replace(more, ' ; ');
}
/** Papers: the kind and the weight, for the inside and the cover. Several sheet sizes of one paper stay together (the cheapest is used). */
function paperWords(costs, t, s, got, ask, book) {
  const rows = shownRows(costs.papers), gsmOk = (n) => n >= 40 && n <= 500;
  const read = (text, slot, asked) => {
    const ids = idsIn('papers', text), g = new RegExp(' ' + N + ' gsm(?= )').exec(text), alone = rows.filter((r) => !rowIds('papers', r).length && byName(r, text)); let gsm = g ? +g[1] : '';
    if (gsm === '' && (ids.length || asked)) { const nums = [...text.matchAll(/ (\d+)(?= )/g)].filter((m) => gsmOk(+m[1]) && !new RegExp('^ ' + m[1] + ' ' + NOUN + '(?= )').test(text.slice(m.index))); const after = nums.find((m) => /[^;, \d]/.test(text.slice(0, m.index).split(' ').filter(Boolean).pop() || '') && idsIn('papers', ' ' + text.slice(0, m.index).split(' ').filter(Boolean).slice(-2).join(' ') + ' ').length);
      const before = nums.find((m) => idsIn('papers', ' ' + text.slice(m.index + m[0].length).split(' ').filter(Boolean).slice(0, 2).join(' ') + ' ').length), many = (text.match(/ \d+(?= )/g) || []).length > 1, pickd = after || (before && (many || t.known.qty || asked || slot === 'cover') ? before : null) || (asked && nums.length === 1 ? nums[0] : null); if (pickd) gsm = +pickd[1]; }
    if (!ids.length && gsm === '' && !alone.length) return null;
    const old = t.hint[slot] || { ids: [], gsm: '' }, h = { ids: ids.length ? ids : old.ids, gsm: gsm === '' ? old.gsm : gsm }; t.hint[slot] = h;
    let fit = alone.length ? alone : h.ids.length ? rowsFor('papers', rows, h.ids, '') : rows; const kinds = fit; if (h.gsm !== '') fit = fit.filter((r) => +r.gsm === h.gsm);
    const ids2 = (l) => l.map((r) => r.id), key = slot === 'cover' ? 'covers' : 'papers', groups = new Set(fit.map((r) => fold(r.name) + '|' + r.gsm));
    if (groups.size === 1) { t[key] = ids2(fit); t.job[slot === 'cover' ? 'coverPaper' : 'paper'] = fit[0].id; got(slot); }
    else { t.known[slot] = false; t.unsure = t.unsure || { slot, rows: ids2(fit.length ? fit : kinds), missing: fit.length ? '' : h.gsm }; }
    return gsm;
  };
  const drop = (g) => { if (g) s = s.replace(new RegExp(' ' + g + '( gsm)?(?= )'), ' ; '); };
  if (book) {
    if (/ same paper| the same| self cover| نفس الورق| نفسه| نفس الخامه/.test(s) || (ask === 'cover' && / same | نفس /.test(s))) { t.job.coverPaper = ''; t.covers = []; got('cover'); s = s.replace(/ (the )?same( paper)?| self cover| نفس (الورق|الخامه)/, ' '); }
    if (ask === 'cover' && NONE.test(s)) { t.job.coverPaper = ''; t.covers = []; got('cover'); return ' '; }
    /* "300 gloss cover" and "cover 300 gloss": the words next to it, up to a comma, "inside", "and" or a taken-out part */
    const c = / (?:the )?(cover|و?الغلاف|و?غلاف|و?كفر)(?= )/.exec(s);
    if (c || ask === 'cover') {
      const cut = / [;,] | (?:and|with|inside|inner|و|و?داخلي|و?الداخل|و?الداخلي) /g; let a = 0, b = s.length;
      if (c) { for (const m of s.matchAll(cut)) { if (m.index < c.index) a = m.index + m[0].length - 1; else { b = m.index; break; } } }
      const before = c ? s.slice(a, c.index) + ' ' : s, after = c ? s.slice(c.index + c[0].length, b) + ' ' : '', useBefore = c && idsIn('papers', before).length > 0 && !idsIn('papers', after).length;
      const part = !c ? s : useBefore ? before : after, g = read(' ' + part.trim() + ' ', 'cover', true);
      if (g !== null) s = !c ? ' ' : useBefore ? s.slice(0, a) + ' ; ' + s.slice(c.index + c[0].length) : s.slice(0, c.index) + ' ; ' + s.slice(b);
      if (!c) return s;
    }
  }
  drop(read(s, 'paper', ask === 'paper')); return s;
}

/* ---------- choosing among sheet sizes, and the price ---------- */
/** The price of the talk's job. Where one paper is stocked in several sheet sizes, the cheapest that works is used.
    @returns {any} */
export function priceTalk(costs, t) {
  const js = [], ps = t.kind === 'large' || !t.papers.length ? [t.job.paper] : t.papers.slice(0, 6), cs = t.kind !== 'booklet' || !t.job.coverPaper ? [t.job.coverPaper] : t.covers.length ? t.covers.slice(0, 6) : [t.job.coverPaper];
  ps.forEach((paper) => cs.forEach((coverPaper) => js.push({ ...t.job, paper, coverPaper })));
  let best = null; js.forEach((job) => { const p = priceJob(costs, job); if (!best || (p.costOk && !best.costOk) || (p.costOk === best.costOk && (p.costOk ? p.cost < best.cost : p.gaps.length < best.gaps.length))) best = p; });
  t.job = cleanJob({ ...t.job, paper: best.job.paper, coverPaper: best.job.coverPaper }); return best;
}

/* ---------- questions ---------- */
const uniq = (rows, key) => { const seen = new Set(); return rows.filter((r) => { const k = key(r); if (seen.has(k)) return false; seen.add(k); return true; }); };
const rowOpt = (list, r, more = {}) => ({ label: B(rowWords(list, r, 'en'), rowWords(list, r, 'ar')), value: { row: r.id, ...more } });
const sayList = (opts, lang) => { const w = opts.map((o) => o.label[lang]); return w.length < 2 ? w.join('') : w.slice(0, -1).join(lang === 'ar' ? '، ' : ', ') + (lang === 'ar' ? ' ولا ' : ' or ') + w[w.length - 1]; };
/** What to ask next, or null when the job is complete. → { slot, say: {en,ar}, options: [{ label:{en,ar}, value }] } */
export function nextQuestion(costs, t) {
  if (!t.kind) return { slot: 'kind', say: B('What are we printing? Flyers or cards, a booklet, or a large print?', 'هنطبع إيه؟ فلاير أو كروت، كتيب، ولا طباعة كبيرة؟'), options: [{ label: B('Flyers, cards, brochures', 'فلاير، كروت، بروشور'), value: { kind: 'sheet' } }, { label: B('Booklet', 'كتيب'), value: { kind: 'booklet' } }, { label: B('Large print', 'طباعة كبيرة'), value: { kind: 'large' } }] };
  const u = t.unsure, slot = u ? u.slot : SLOTS[t.kind].find((k) => !t.known[k] && !(k === 'finish' && !shownRows(costs[t.kind === 'large' ? 'large' : 'finishing']).length)); if (!slot) return null;
  const at = (list) => shownRows(costs[list]).filter((r) => !u || !u.rows || u.rows.includes(r.id));
  if (slot === 'size') { const l = t.kind === 'large', us = t.usual, opts = us ? [{ label: B('The usual, ' + sizeWords(us[0], us[1], 'en'), 'العادي، ' + sizeWords(us[0], us[1], 'ar')), value: { size: us } }] : [];
    (l ? [[100, 100], [200, 100], [300, 200]] : t.kind === 'booklet' ? [A[4], A[5], [21, 21]] : [A[5], A[4], A[3]]).forEach((x) => { if (!us || x[0] !== us[0] || x[1] !== us[1]) opts.push({ label: B(sizeWords(x[0], x[1], 'en', l), sizeWords(x[0], x[1], 'ar', l)), value: { size: x } }); });
    return { slot, say: us ? B('What size? The usual is ' + sizeWords(us[0], us[1], 'en') + '.', 'المقاس كام؟ العادي ' + sizeWords(us[0], us[1], 'ar') + '.') : l ? B('What size, width by height?', 'المقاس كام، العرض في الارتفاع؟') : t.kind === 'booklet' ? B('What size is the page?', 'مقاس الصفحة كام؟') : B('What size? If it is folded, say the open size.', 'المقاس كام؟ لو مطوي قول المقاس وهو مفتوح.'), options: opts }; }
  if (slot === 'qty') return { slot, say: u && u.nums ? B('Which one is the quantity?', 'أنهي رقم فيهم الكمية؟') : B('How many?', 'الكمية كام؟'), options: (u && u.nums ? u.nums : t.kind === 'large' ? [1, 2, 5, 10] : [100, 500, 1000, 5000]).map((n) => ({ label: B(fmt(n), fmt(n)), value: { qty: n } })) };
  if (slot === 'pages') return { slot, say: B('How many pages, cover included?', 'كام صفحة بالغلاف؟'), options: [8, 16, 24, 32].map((n) => ({ label: B(fmt(n), fmt(n)), value: { pages: n } })) };
  if (slot === 'sides') return { slot, say: B('One side or both sides?', 'وش واحد ولا وشين؟'), options: [[4, 0, 'One side, full colour', 'وش واحد ألوان'], [4, 4, 'Both sides, full colour', 'وشين ألوان'], [1, 0, 'One side, black only', 'وش واحد أسود'], [1, 1, 'Both sides, black only', 'وشين أسود']].map(([f, b, en, ar]) => ({ label: B(en, ar), value: { front: f, back: b } })) };
  if (slot === 'bind') { const o = at('binding').map((r) => rowOpt('binding', r)); return { slot, say: B('How is it bound? ' + sayList(o, 'en') + '?', 'التجليد إيه؟ ' + sayList(o, 'ar') + '؟'), options: o }; }
  if (slot === 'material') { const o = at('materials').map((r) => rowOpt('materials', r)); return { slot, say: o.length && o.length < 5 ? B('Which material? ' + sayList(o, 'en') + '?', 'أنهي خامة؟ ' + sayList(o, 'ar') + '؟') : B('Which material?', 'الخامة إيه؟'), options: o }; }
  if (slot === 'finish') { const list = t.kind === 'large' ? 'large' : 'finishing', o = at(list).map((r) => rowOpt(list, r, u ? { times: u.times } : {}));
    if (u) return { slot, say: u.fold ? B('How many folds?', 'كام طية؟') : B('Which lamination? ' + sayList(o, 'en') + '?', 'أنهي سلوفان؟ ' + sayList(o, 'ar') + '؟'), options: o };
    return { slot, say: B('Any finishing? Or say none.', 'فيه تشطيب؟ أو قول من غير.'), options: [{ label: B('None', 'من غير'), value: { none: true } }, ...o] }; }
  /* paper or cover: the kind first, then the weight */
  const cover = slot === 'cover', rows = at('papers'), names = uniq(rows, (r) => fold(r.name)), hint = t.hint[slot] || {}, what = cover ? B('the cover', 'الغلاف') : t.kind === 'booklet' ? B('the inside', 'الورق الداخلي') : null;
  if (names.length === 1) { const w = uniq(rows, (r) => r.gsm).sort((a, b) => a.gsm - b.gsm), miss = u && u.missing, near = miss ? [...w].sort((a, b) => Math.abs(a.gsm - miss) - Math.abs(b.gsm - miss)).slice(0, 4).sort((a, b) => a.gsm - b.gsm) : w, o = near.map((r) => ({ label: B(fmt(r.gsm) + ' gsm', fmt(r.gsm) + ' جرام'), value: { row: r.id } })), en = names[0].name, ar = rowWords('papers', { ...names[0], gsm: '' }, 'ar');
    return { slot, say: miss ? B(fmt(miss) + ' gsm is not in your list for ' + en + '. Which weight? ' + sayList(o, 'en') + '?', ar + ' ' + fmt(miss) + ' جرام مش في القايمة. أنهي وزن؟ ' + sayList(o, 'ar') + '؟') : B('Which weight for ' + (cover ? 'the cover, ' : '') + en + '?', 'كام جرام' + (cover ? ' للغلاف' : '') + '، ' + ar + '؟'), options: o }; }
  const o = names.map((r) => ({ label: hint.gsm && !(u && u.missing) ? B(rowWords('papers', r, 'en'), rowWords('papers', r, 'ar')) : B(r.name, rowWords('papers', { ...r, gsm: '' }, 'ar')), value: hint.gsm && !(u && u.missing) ? { row: r.id } : { name: r.name } })), same = { label: B('Same paper as the inside', 'نفس الورق الداخلي'), value: { same: true } };
  const few = o.length < 5 && u ? B(' ' + sayList(o, 'en') + '?', ' ' + sayList(o, 'ar') + '؟') : B('', '');
  return { slot, say: cover ? B('Which paper for the cover, or the same as the inside?' + few.en, 'ورق الغلاف إيه، ولا نفس الورق الداخلي؟' + few.ar) : B((what ? 'Which paper for ' + what.en + ', and what weight?' : 'Which paper, and what weight?') + few.en, (what ? what.ar + ' إيه، وكام جرام؟' : 'الورق إيه، وكام جرام؟') + few.ar), options: cover ? [same, ...o] : o };
}
/** A tapped choice (options[].value) goes into the talk. */
export function choose(costs, t, slot, v) {
  const j = t.job, done = () => { t.known[slot] = true; }; t.unsure = null; t.misses = 0;
  if (v.kind) { t.kind = v.kind; t.job = cleanJob(JOB_BLANK(v.kind)); if (t.raw) { const raw = t.raw; t.raw = ''; hear(costs, t, raw); } return; }
  if (v.size) { [j.w, j.h] = v.size; done(); } else if (v.qty) { j.qty = v.qty; done(); } else if (v.pages) { j.pages = v.pages; done(); } else if (v.front) { j.front = v.front; j.back = v.back; done(); }
  else if (v.none) { j.finish = {}; done(); } else if (v.same) { j.coverPaper = ''; t.covers = []; done(); }
  else if (v.name || (v.row && (slot === 'paper' || slot === 'cover'))) {
    const rows = shownRows(costs.papers), r = v.row ? rows.find((x) => x.id === v.row) : null, name = fold(r ? r.name : v.name), fit = rows.filter((x) => fold(x.name) === name && (!r || x.gsm === r.gsm));
    t.hint[slot] = { ids: fit[0] ? rowIds('papers', fit[0]) : [], gsm: r ? r.gsm : '' };
    if (new Set(fit.map((x) => x.gsm)).size > 1) t.unsure = { slot, rows: fit.map((x) => x.id) }; else if (fit.length) { t[slot === 'cover' ? 'covers' : 'papers'] = fit.map((x) => x.id); j[slot === 'cover' ? 'coverPaper' : 'paper'] = fit[0].id; done(); }
  } else if (slot === 'bind') { j.bind = v.row; done(); } else if (slot === 'material') { j.material = v.row; done(); } else if (slot === 'finish') { j.finish[v.row] = v.times || 1; done(); }
}

/* ---------- reading it back ---------- */
const inkWords = (n, ar) => (n === 1 ? (ar ? 'أسود' : 'black only') : n === 4 ? (ar ? 'ألوان' : 'full colour') : ar ? n + ' لون' : n + ' colours');
/** The job in one line, only the parts that are known. */
export function sayJob(costs, t, lang) {
  const ar = lang === 'ar', j = t.job, k = t.known, out = [], row = (l, id) => { const r = (costs[l] || []).find((x) => x.id === id); return r ? rowWords(l, r, lang) : ''; }; if (!t.kind) return '';
  const what = { sheet: B('pieces', 'قطعة'), booklet: B('booklets', 'كتيب'), large: B('prints', 'قطعة') }[t.kind];
  if (k.qty) out.push(fmt(j.qty) + ' ' + (j.qty === 1 && !ar ? what.en.slice(0, -1) : what[lang])); else out.push({ sheet: B('Flat print', 'ورق مطبوع'), booklet: B('Booklet', 'كتيب'), large: B('Large print', 'طباعة كبيرة') }[t.kind][lang]);
  if (k.size) out.push(sizeWords(j.w, j.h, lang, t.kind === 'large'));
  if (t.kind === 'booklet' && k.pages) out.push(fmt(j.pages) + (ar ? ' صفحة' : ' pages'));
  if (t.kind === 'sheet' && k.sides) out.push(!j.back ? (ar ? 'وش واحد ' : 'one side ') + inkWords(j.front, ar) : j.back === j.front ? (ar ? 'وشين ' : 'both sides ') + inkWords(j.front, ar) : (ar ? 'الوش ' : 'front ') + inkWords(j.front, ar) + (ar ? '، الضهر ' : ', back ') + inkWords(j.back, ar));
  if (t.kind === 'booklet' && j.inside !== 4) out.push((ar ? 'الداخلي ' : 'inside ') + inkWords(j.inside, ar));
  if (k.paper) out.push(row('papers', j.paper)); if (k.material && t.kind === 'large') out.push(row('materials', j.material));
  if (t.kind === 'booklet' && k.cover) out.push(j.coverPaper ? (ar ? 'الغلاف ' : 'cover ') + row('papers', j.coverPaper) : ar ? 'الغلاف نفس الورق' : 'cover on the same paper');
  if (t.kind === 'booklet' && k.bind) out.push(row('binding', j.bind).toLowerCase());
  if (k.finish) { const l = t.kind === 'large' ? 'large' : 'finishing', f = Object.keys(j.finish).map((id) => { const n = row(l, id); return n ? (ar ? n : n.replace(/, one side$/i, '').replace(/^folding, /i, '').toLowerCase()) + (j.finish[id] === 2 ? (ar ? ' للوشين' : ' on both sides') : '') : ''; }).filter(Boolean); out.push(f.length ? f.join(ar ? '، ' : ', ') : ar ? 'من غير تشطيب' : 'no finishing'); }
  return out.filter(Boolean).join(ar ? '، ' : ', ');
}
const CUR = { EGP: B('Egyptian pounds', 'جنيه'), AED: B('dirhams', 'درهم'), SAR: B('riyals', 'ريال'), USD: B('dollars', 'دولار') };
/** The price in words. Without a margin it is the cost, and says so. */
export function sayPrice(p, lang) {
  const ar = lang === 'ar', c = CUR[String(p.currency || '').toUpperCase()], cur = c ? ' ' + c[lang] : p.currency ? ' ' + p.currency : '', n = (x) => fmt(x >= 100 ? Math.round(x) : x);
  if (p.ok) return ar ? 'السعر ' + n(p.total) + cur + (p.withVat ? ' شامل الضريبة' : ' قبل الضريبة') + (p.job.qty > 1 ? '، يعني ' + fmt(p.each) + ' للواحدة.' : '.') : 'The price is ' + n(p.total) + cur + (p.withVat ? ' with VAT' : ' before VAT') + (p.job.qty > 1 ? ', ' + fmt(p.each) + ' each.' : '.');
  if (p.costOk) return ar ? 'التكلفة عليك ' + n(p.cost) + cur + '. حدد نسبة الربح عشان أقولك السعر.' : 'It costs you ' + n(p.cost) + cur + '. Set your margin to get a price.';
  const g = p.gaps[0] ? p.gaps[0].words : ''; if (/does not fit/.test(g)) return ar ? 'المقاس ده مش بيدخل على الورق أو الماكينة. قول مقاس أو ورق تاني.' : g + ' Say another size or paper.';
  return ar ? 'مفيش سعر لسه. فيه تكلفة ناقصة في القوايم، هتلاقيها مكتوبة على الشاشة.' : 'No price yet. Still needed: ' + g + (/\.$/.test(g) ? '' : '.');
}
