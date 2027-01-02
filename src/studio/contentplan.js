/* ================= CONTENT PLAN (Social → Content plan) =================
   What each division writes about, kept apart from where it is shown. A division (Print & Production, Agency) owns
   content, has its own voice, pillars and monthly targets, and one website. A master topic belongs to one division and
   one pillar; under it sit the pieces: article, LinkedIn, Facebook, Instagram, carousel and video script, in English
   and Arabic. A topic can also be written for the other division: its own pieces, in that division's words.
   The writing is done outside: the file for the AI comes from contentbrief.js, its answers come back as .md files read
   here. Everything enters as a draft and is approved piece by piece; an approved piece is never changed by a file.
   Pure; rows live in content_setup and content_topics (0036, contentstore.ts), never in the site settings, which are
   public. tests/contentplan.test.ts. */
import { has } from '../../supabase/functions/ai-write/glossary';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = 4000) => (v == null || typeof v === 'object' ? '' : String(v)).trim().slice(0, max);
const two = (v, max = 4000) => (isObj(v) ? { en: str(v.en, max), ar: str(v.ar, max) } : { en: str(v, max), ar: '' });
const list = (v, max = 40) => (Array.isArray(v) ? [...new Set(v.map((x) => str(x, 200)).filter(Boolean))].slice(0, max) : []);
const whole = (v, d) => { const n = Math.round(+v); return v !== '' && v != null && isFinite(n) && n >= 0 ? Math.min(n, 999) : d; };

/** What a topic can become: key, name, the marks used for it in the file. */
export const KINDS = [['article', 'Article'], ['linkedin', 'LinkedIn post'], ['facebook', 'Facebook post'], ['instagram', 'Instagram post'], ['carousel', 'Swipe pictures'], ['video', 'Short video']];
export const KIND_IDS = KINDS.map((k) => k[0]);
export const kindName = (k) => (KINDS.find((x) => x[0] === k) || ['', k])[1];
export const GOALS = ['Awareness', 'Trust', 'Enquiries'];
export const STATUSES = [['idea', 'Idea'], ['approved', 'Approved'], ['parked', 'Set aside']];
/** Monthly targets of a division. */
export const TARGETS = [['topics', 'New topics'], ['articles', 'Articles'], ['linkedin', 'LinkedIn posts'], ['social', 'Facebook and Instagram posts'], ['carousels', 'Swipe pictures'], ['videos', 'Short videos'], ['projects', 'Project showcases']];

/* ---------- divisions and pillars ---------- */
const P = (id, en, ar, share, about, series) => ({ id, name: { en, ar }, share, about, series: series.split('; '), hidden: false });
/** The starting divisions and their 16 pillars. All of it is edited in the studio afterwards. */
export const startSetup = () => ({
  about: '', // blank = About in Writing help → AI writer
  rules: 'Readers are business buyers in Egypt.\nDorma is always دورما in Arabic.\nFinishing is always التقفيل. Never write التشطيب.',
  flags: 'التشطيب',
  divisions: [
    { id: 'print', name: { en: 'Dorma Print & Production', ar: 'دورما للطباعة والتصنيع' }, short: 'Print & Production', site: '', root: 'print-production',
      readers: 'Advertising agencies, corporate marketing teams, procurement teams, retailers, event organisers',
      voice: 'Concise, practical, confident. About execution, materials, quality and what the client needs',
      may: '25 years of experience, a team of more than 150 people, in-house printing, finishing, laser cutting and engraving', never: '', flags: '',
      cta: 'Discuss your printing needs, or request a quote',
      targets: { topics: 8, articles: 3, linkedin: 8, social: 10, carousels: 5, videos: 5, projects: 3 },
      pillars: [
        P('pp-capabilities', 'Production Capabilities', 'إمكانيات الإنتاج', 20, 'What Dorma can make and how it is made', 'Inside Dorma; Meet the Machine; How It\'s Made'),
        P('pp-solutions', 'Solutions to Client Needs', 'حلول لاحتياجات العملاء', 25, 'A real client situation and how to solve it: tight deadlines, branch openings, launches, events', 'From Brief to Delivery; Client Situations'),
        P('pp-education', 'Education & Industry Knowledge', 'المعرفة والتوعية الفنية', 15, 'Materials, technologies, finishing, comparisons', 'Selection Guides; This or That; Print Terms Explained'),
        P('pp-projects', 'Projects & Case Studies', 'المشروعات ودراسات الحالة', 15, 'Real finished work, only from facts Dorma supplies', 'Project Spotlight; Behind the Project; Before & After'),
        P('pp-products', 'Product Ideas & Inspiration', 'أفكار المنتجات والإلهام', 10, 'Giveaways, packaging, displays and signage ideas', 'Idea of the Week; Made to Be Kept'),
        P('pp-people', 'People & Craftsmanship', 'فريق العمل ومهارات التصنيع', 5, 'The people and the hand skills behind the work', 'Skilled Hands; Meet Our Team'),
        P('pp-quality', 'Quality & Execution', 'الجودة والتنفيذ', 5, 'Checkpoints, samples, installation, packing and coordination', 'Quality Checkpoints; Before It Leaves'),
        P('pp-opportunities', 'Market Opportunities & Occasions', 'فرص السوق والمناسبات', 5, 'Exhibitions, seasons, launches and industry developments', 'Plan Ahead; Season Ready')
      ] },
    { id: 'agency', name: { en: 'Dorma Agency', ar: 'وكالة دورما' }, short: 'Agency', site: 'dorma-agency', root: 'agency',
      readers: 'Brand owners, marketing directors and their teams, corporate communications, companies that need creative or digital work',
      voice: 'Elegant, contemporary, led by ideas and strategy. About communication, audience and business goals',
      may: 'Design, writing, photography and film, websites, social media and SEO', never: 'The 25 years, the 150 people, the machines or the production capacity: those belong to Print & Production',
      flags: '25 years, 25 عام, 25 عاما, 25 عامًا, 25 سنة, 150, machinery, our machines',
      cta: 'Discuss a creative brief, or start a project',
      targets: { topics: 4, articles: 1, linkedin: 4, social: 6, carousels: 3, videos: 3, projects: 1 },
      pillars: [
        P('ag-creativity', 'Creativity & Concepts', 'الإبداع والأفكار', 15, 'How ideas are found, tested and turned into campaigns', 'Creative Lab; Concept to Campaign; Creative Thinking'),
        P('ag-branding', 'Branding & Visual Identity', 'العلامات التجارية والهوية البصرية', 15, 'Identity systems and design that does a job', 'Brand Transformations; Design That Works; Identity Systems'),
        P('ag-strategy', 'Marketing Strategy & Content', 'استراتيجية التسويق والمحتوى', 20, 'Briefs, planning and content that serve a business goal', 'The Creative Brief; Campaign Planning; Content Strategy'),
        P('ag-digital', 'Digital Experiences', 'التجارب الرقمية', 15, 'Websites, apps, social media, SEO and user experience', 'Better Websites; Found Online; User First'),
        P('ag-campaigns', 'Projects & Campaign Case Studies', 'المشروعات ودراسات الحملات', 15, 'Real campaigns, only from facts Dorma supplies', 'Project Spotlight; Campaign Thinking; From Challenge to Solution'),
        P('ag-media', 'Photography, Video & Motion', 'التصوير والفيديو والموشن', 10, 'Planning and making pictures, films and motion', 'Visual Storytelling; Behind the Shoot; Motion in Practice'),
        P('ag-insights', 'Insights & Digital Innovation', 'الرؤى والابتكار الرقمي', 5, 'Useful techniques and relevant trends', 'Worth Knowing; Try This'),
        P('ag-opportunities', 'Opportunities & Occasions', 'الفرص والمناسبات', 5, 'Seasonal campaigns, brand launches, new markets', 'Plan Ahead; Launch Season')
      ] }
  ]
});

/** The setup another company starts with: one voice of its own, no pillars yet. Empty boxes follow its fact sheet (withSheet). */
export function ownSetup(cfg, site) {
  const c = (cfg && cfg.site) || {}, name = two(c.brand, 120), sh = (cfg && cfg.company && cfg.company.short) || {};
  return { us: { en: str(sh.en, 50) || name.en || name.ar || site, ar: str(sh.ar, 50) || name.ar || name.en || site }, about: '', rules: '', flags: '',
    divisions: [{ id: 'company', name: { en: name.en || name.ar || site, ar: name.ar }, short: str(sh.en, 50) || name.en || name.ar || site, site, root: '', readers: '', voice: '', may: '', never: '', flags: '', cta: '',
      targets: { topics: 4, articles: 2, linkedin: 4, social: 4, carousels: 1, videos: 1, projects: 1 }, pillars: [] }] };
}
/** The setup with the company fact sheet in the boxes left empty (what the AI gets). */
export function withSheet(setup, cfg) {
  const c = (cfg && cfg.company) || {}, from = { readers: c.audience, voice: c.tone, never: c.never, cta: c.cta, may: (Array.isArray(c.facts) ? c.facts : []).join('; ') };
  return !setup.us ? setup : { ...setup, divisions: setup.divisions.map((d) => ({ ...d, ...Object.fromEntries(Object.entries(from).filter(([k, x]) => !d[k] && x).map(([k, x]) => [k, str(x)])) })) };
}
/** Eight pillars any company can start from. */
export const READY_PILLARS = [
  P('p-work', 'How We Work', 'كيف نعمل', 15, 'What the company does and how it is done, step by step', 'Inside the Work; How It\'s Made'),
  P('p-needs', 'Solutions to Client Needs', 'حلول لاحتياجات العملاء', 25, 'A real situation a client is in and how to solve it', 'From Need to Result; Client Situations'),
  P('p-advice', 'Advice and Know-how', 'نصائح ومعرفة', 20, 'Comparisons, terms and checklists that help a buyer choose', 'Selection Guides; This or That; Terms Explained'),
  P('p-projects', 'Projects and Results', 'المشروعات والنتائج', 15, 'Real finished work, only from facts the company supplies', 'Project Spotlight; Before and After'),
  P('p-ideas', 'Ideas and Inspiration', 'أفكار وإلهام', 10, 'Ideas a client can use as they are', 'Idea of the Week'),
  P('p-people', 'People and Values', 'الفريق والقيم', 5, 'The people behind the work and what they care about', 'Meet the Team'),
  P('p-quality', 'Quality and Care', 'الجودة والعناية', 5, 'Checks, standards and what happens before delivery', 'Quality Checkpoints'),
  P('p-occasions', 'Occasions and Opportunities', 'المناسبات والفرص', 5, 'Seasons, events and changes in the market to plan for', 'Plan Ahead')
];

/** The saved setup with every gap filled; nothing saved = the starting one. base = ownSetup() for a company other than Dorma's own plan.
    @param {any} v @param {any} [base] @returns {any} */
export function cleanSetup(v, base = null) {
  const start = base || startSetup(), s = isObj(v) ? v : {}, saved = Array.isArray(s.divisions) ? s.divisions.filter((d) => isObj(d) && d.id) : [];
  const text = (o, k, d, max) => (typeof o[k] === 'string' ? o[k].slice(0, max || 4000) : d);
  return {
    ...(base ? { us: base.us } : {}), about: text(s, 'about', start.about, 30000), rules: text(s, 'rules', start.rules, 6000), flags: text(s, 'flags', start.flags),
    divisions: (base && saved.length ? saved.map((m) => ({ ...base.divisions[0], id: str(m.id, 40) })) : start.divisions).map((d) => {
      const m = saved.find((x) => x.id === d.id) || {}, t = isObj(m.targets) ? m.targets : {};
      return {
        id: d.id, name: isObj(m.name) ? two(m.name, 120) : d.name, short: text(m, 'short', d.short, 60) || d.short, site: text(m, 'site', d.site, 60), root: text(m, 'root', d.root, 60),
        ...Object.fromEntries(['readers', 'voice', 'may', 'never', 'cta', 'flags'].map((k) => [k, text(m, k, d[k])])),
        targets: Object.fromEntries(TARGETS.map(([k]) => [k, whole(t[k], d.targets[k])])),
        pillars: (Array.isArray(m.pillars) ? m.pillars.filter((p) => isObj(p) && /^[a-z0-9][a-z0-9-]*$/.test(p.id || '')) : d.pillars)
          .map((p) => ({ id: p.id, name: two(p.name, 120), share: whole(p.share, 0), about: str(p.about, 600), series: list(p.series), hidden: !!p.hidden }))
      };
    })
  };
}
export const divisionOf = (setup, id) => setup.divisions.find((d) => d.id === id) || null;
export const divisionShort = (setup, id) => { const d = divisionOf(setup, id); return d ? d.short : id; };
/** The pillar and the division that owns it, or null. */
export function pillarOf(setup, id) { for (const d of setup.divisions) { const p = d.pillars.find((x) => x.id === id); if (p) return { pillar: p, division: d }; } return null; }

/** Whole numbers that follow the shares and add up to total (largest remainder; a tie goes to the bigger share, then the earlier one). */
export function spread(shares, total) {
  const sum = shares.reduce((a, b) => a + Math.max(0, b), 0); if (!sum || total <= 0) return shares.map(() => 0);
  const exact = shares.map((s) => (Math.max(0, s) * total) / sum), out = exact.map((x) => Math.floor(x + 1e-9));
  exact.map((x, i) => [x - out[i], shares[i], -i]).sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2]).slice(0, total - out.reduce((a, b) => a + b, 0)).forEach((r) => { out[-r[2]]++; });
  return out;
}
/** A division's mix over three months: how many topics each pillar should get, and how many are there. */
export function pillarMix(setup, topics, divId) {
  const d = divisionOf(setup, divId); if (!d) return [];
  const ps = d.pillars.filter((p) => !p.hidden), n = spread(ps.map((p) => p.share), d.targets.topics * 3);
  return ps.map((p, i) => { const mine = topics.filter((t) => t.pillar === p.id && t.status !== 'parked'); return { pillar: p, want: n[i], ideas: mine.filter((t) => t.status === 'idea').length, approved: mine.filter((t) => t.status === 'approved').length }; });
}

/* ---------- topics and pieces ---------- */
const cleanData = (kind, d) => {
  d = isObj(d) ? d : {};
  if (kind === 'article') return { title: two(d.title, 300), summary: two(d.summary, 600), tags: two(d.tags, 400), body: two(d.body, 30000) };
  if (kind === 'carousel') return { slides: (Array.isArray(d.slides) ? d.slides : []).filter(isObj).slice(0, 20).map((s) => ({ title: two(s.title, 300), text: two(s.text, 1000), picture: str(s.picture, 600) })) };
  if (kind === 'video') return { scenes: (Array.isArray(d.scenes) ? d.scenes : []).filter(isObj).slice(0, 30).map((s) => ({ secs: Math.min(60, Math.max(0, +s.secs || 0)), screen: two(s.screen, 300), voice: two(s.voice, 1000), picture: str(s.picture, 600) })) };
  return { text: two(d.text, 6000) };
};
export const cleanPiece = (p) => ({ div: str(p.div, 40), kind: p.kind, status: p.status === 'approved' ? 'approved' : 'draft', edited: !!p.edited, data: cleanData(p.kind, p.data), ...(isObj(p.sent) ? { sent: { ref: str(p.sent.ref, 80), at: str(p.sent.at, 10) } } : {}) });
const cleanExtra = (e) => { e = isObj(e) ? e : {}; return { button: two(e.button, 200), opens: str(e.opens, 200), facts: str(e.facts), photos: str(e.photos), sources: str(e.sources) }; };
export const ID = /^[a-z0-9][a-z0-9-]{1,79}$/;

/** One topic, with every field there. */
export function cleanTopic(v, id) {
  const t = isObj(v) ? v : {}, seen = new Set();
  return {
    id: id || str(t.id, 80), division: str(t.division, 40) || 'print', also: list(t.also, 4), pillar: str(t.pillar, 80), series: list(t.series, 6), services: list(t.services, 6),
    title: two(t.title, 300), brief: two(t.brief, 2000), audience: str(t.audience, 400), industry: str(t.industry, 300), need: str(t.need, 600), goal: str(t.goal, 60),
    formats: list(t.formats).filter((k) => KIND_IDS.includes(k)), season: str(t.season, 300), needs: str(t.needs, 2000), sources: str(t.sources, 2000), notes: str(t.notes, 4000),
    status: ['approved', 'parked'].includes(t.status) ? t.status : 'idea', edited: !!t.edited,
    pieces: (Array.isArray(t.pieces) ? t.pieces : []).filter((p) => isObj(p) && KIND_IDS.includes(p.kind) && p.div && !seen.has(p.div + p.kind) && seen.add(p.div + p.kind)).map(cleanPiece),
    extra: Object.fromEntries(Object.entries(isObj(t.extra) ? t.extra : {}).map(([k, e]) => [k, cleanExtra(e)]))
  };
}
export const pieceOf = (t, div, kind) => t.pieces.find((p) => p.div === div && p.kind === kind) || null;
/** The divisions a topic is written for, its own first. */
export const divsOf = (t) => [...new Set([t.division, ...t.also, ...t.pieces.map((p) => p.div)])];
export const topicTitle = (t) => t.title.en || t.title.ar || t.id;
/** An empty piece to write by hand. */
export const newPiece = (div, kind) => cleanPiece({ div, kind, edited: true, data: kind === 'carousel' ? { slides: [{}] } : kind === 'video' ? { scenes: [{ secs: 5 }] } : {} });
/** The next free id of a pillar: pp-education-01, -02… */
export function nextId(topics, pillar) { let n = 0; for (const t of topics) { const m = t.id.match(/^(.*)-(\d+)$/); if (m && m[1] === pillar) n = Math.max(n, +m[2]); } return pillar + '-' + String(n + 1).padStart(2, '0'); }

/** Topics after the filters: division (also written for it), pillar, status, service, words. waiting = has a draft piece to review. */
export function filterTopics(topics, { division = '', pillar = '', status = '', service = '', q = '', waiting = false } = {}) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return topics.filter((t) => (!division || divsOf(t).includes(division)) && (!pillar || t.pillar === pillar) && (!status || t.status === status) && (!service || t.services.includes(service)) && (!waiting || t.pieces.some((p) => p.status === 'draft'))
    && (!words.length || words.every((w) => [t.id, t.title.en, t.title.ar, t.brief.en, t.brief.ar, t.audience, t.industry, t.series.join(' ')].join(' ').toLowerCase().includes(w)))).sort((a, b) => a.id.localeCompare(b.id));
}

/* ---------- what to look at before approving ---------- */
const GAP = /\[(?:[^\][:]{1,60} to add|تضيفه [^\][:]{1,60}|To be supplied|(?:يضاف|تُضاف|يُضاف|يُستكمل) لاحق)[^\]]*\]/g;
const pairs = (p) => {
  const d = p.data;
  if (p.kind === 'article') return [['Title', d.title], ['Summary', d.summary], ['Text', d.body]];
  if (p.kind === 'carousel') return d.slides.flatMap((s, i) => [['Slide ' + (i + 1) + ' title', s.title], ['Slide ' + (i + 1) + ' text', s.text, true]]);
  if (p.kind === 'video') return d.scenes.flatMap((s, i) => [['Scene ' + (i + 1) + ' on screen', s.screen, true], ['Scene ' + (i + 1) + ' voice', s.voice, true]]);
  return [['Text', d.text]];
};
/** What is wrong with a text: words that are flagged, places left for Dorma to fill. words = [flagged…] from flagWords(). */
export function textIssues(text, words) {
  const out = []; (text.match(GAP) || []).forEach((g) => out.push('Still to fill in: ' + g)); words.filter((w) => has(text, w)).forEach((w) => out.push('Uses "' + w + '"')); return [...new Set(out)];
}
/** The words to warn about in a division's content: its own, the plan's, and the AI writer's list of words to avoid. */
export function flagWords(setup, div, avoid = '') {
  const d = divisionOf(setup, div), cut = (s) => String(s || '').split(/[,،\n]/).map((x) => x.trim()).filter(Boolean);
  return [...new Set([...cut(d && d.flags), ...cut(setup.flags), ...cut(avoid)])];
}
/** Before approving a piece: [stops it, worth a look]. A text in one language only, or none, stops it. */
export function pieceIssues(p, words = []) {
  const stop = [], look = [], rows = pairs(p);
  if (!rows.length) stop.push(p.kind === 'video' ? 'It has no scenes' : 'It has no slides');
  rows.forEach(([name, t, optional]) => { if (!t.en && !t.ar) { if (!optional) stop.push(name + ' is empty'); } else if (!t.en) stop.push(name + ' has no English'); else if (!t.ar) stop.push(name + ' has no Arabic'); });
  const all = rows.map(([, t]) => t.en + '\n' + t.ar).join('\n');
  textIssues(all, words).forEach((x) => (x.startsWith('Still') ? stop : look).push(x));
  return { stop, look };
}

/* ---------- reading the .md files ---------- */
const TOPIC_KEYS = { division: 'division', 'also for': 'also', pillar: 'pillar', series: 'series', services: 'services', service: 'services', 'title en': 'title.en', 'title ar': 'title.ar', 'brief en': 'brief.en', 'brief ar': 'brief.ar', audience: 'audience', industry: 'industry', 'client need': 'need', goal: 'goal', formats: 'formats', season: 'season', 'needs from dorma': 'needs', 'needs from the company': 'needs', sources: 'sources' };
const ARTICLE_KEYS = { title: 'title', summary: 'summary', tags: 'tags', body: 'body' };
const SLIDE_KEYS = { 'title en': 'title.en', 'title ar': 'title.ar', 'text en': 'text.en', 'text ar': 'text.ar', picture: 'picture' };
const SCENE_KEYS = { seconds: 'secs', 'on screen en': 'screen.en', 'on screen ar': 'screen.ar', 'voice en': 'voice.en', 'voice ar': 'voice.ar', picture: 'picture' };
const CTA_KEYS = { 'button en': 'button.en', 'button ar': 'button.ar', opens: 'opens' };
const CHECK_KEYS = { 'facts dorma must confirm': 'facts', 'facts to confirm': 'facts', 'photos or videos needed': 'photos', 'sources used': 'sources' };
const plainLine = (l) => l.replace(/\\([[\]#*_-])/g, '$1');
/* one "Field: value" line; bold around the name and a list dash before it are forgiven */
function fieldLine(line, keys) {
  const m = line.match(/^\s*(?:[-*]\s+)?\**\s*([A-Za-z][A-Za-z ]{2,28}?)\s*\**\s*[::]\s*\**\s*(.*)$/); if (!m) return null;
  const k = keys[m[1].toLowerCase().replace(/\s+/g, ' ')]; return k ? [k, m[2].replace(/\*\*\s*$/, '').trim()] : null;
}
const put = (o, path, v) => { const [a, b] = path.split('.'); if (b) (o[a] = o[a] || {})[b] = v; else o[a] = v; };
const get = (o, path) => { const [a, b] = path.split('.'); return b ? (o[a] || {})[b] : o[a]; };
/* fields one under another; a line without a field name goes on with the one before it, up to an empty line, and the first
   of two with the same name counts (so an AI's closing remarks change nothing). last = a field that takes everything after it */
function readFields(lines, keys, last = '') {
  const out = {}; let at = '';
  for (const line of lines) {
    const f = at && at === last ? null : fieldLine(line, keys);
    if (f) { at = get(out, f[0]) == null ? f[0] : ''; if (at) put(out, at, f[1]); } else if (at && at !== last && !line.trim()) at = ''; else if (at) put(out, at, (get(out, at) || '') + '\n' + line);
  }
  const tidy = (o) => Object.entries(o).forEach(([k, v]) => { if (isObj(v)) tidy(v); else o[k] = String(v).trim(); }); tidy(out); return out;
}
/* "Slide 1", "Scene 2"… cut into parts */
function readParts(lines, word, keys) {
  const parts = [], start = new RegExp('^\\s*[#*]*\\s*' + word + '\\s+\\d+\\s*[:.]?\\s*\\**\\s*$', 'i');
  for (const l of lines) { if (start.test(l)) parts.push([]); else if (parts.length) parts[parts.length - 1].push(l); }
  return parts.map((p) => readFields(p, keys));
}
const cut = (s, by) => String(s || '').split(by).map((x) => x.replace(/^[`"\s]+|[`"\s.]+$/g, '')).filter((x) => x && !/^(none|n\/a|-)$/i.test(x));
const langKey = (l) => (l === 'AR' ? 'ar' : 'en');

/** Reads what an AI sent back. Extra talk around the blocks, code fences, bold names and other heading sizes are forgiven.
    @param {string} md @returns {{topics: any[], contents: any[], problems: string[]}} */
export function parsePlanFile(md) {
  const lines = String(md || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n').map(plainLine).filter((l) => !/^\s*(```|~~~)/.test(l));
  const topics = [], contents = [], problems = []; let block = null;
  if (lines.slice(0, 5).some((l) => /^#\s+.*content generator brief/i.test(l))) return { topics, contents, problems: ['This is the file for the AI, not its answer. Give it to the AI, then bring in what it writes.'] };
  for (const l of lines) {
    const m = l.match(/^\s*#{1,6}\s*\**\s*(TOPIC|CONTENT)\s*:?\s*`?([A-Za-z0-9-]+)`?\s*\**\s*$/i);
    if (m) { block = { what: m[1].toUpperCase(), id: m[2].toLowerCase(), lines: [] }; (block.what === 'TOPIC' ? topics : contents).push(block); } else if (block) block.lines.push(l);
  }
  const outT = topics.map((b) => {
    const f = readFields(b.lines.filter((l) => !/^\s*(---+|\*\*\*+)\s*$/.test(l)), TOPIC_KEYS);
    return cleanTopic({ ...f, division: (f.division || '').toLowerCase(), also: cut((f.also || '').toLowerCase(), /[,;]/), pillar: (f.pillar || '').replace(/`/g, '').toLowerCase(), series: cut(f.series, ';'), services: cut((f.services || '').toLowerCase(), /[,;]/), formats: cut((f.formats || '').toLowerCase(), /[,;]/), status: 'idea' }, b.id);
  });
  const outC = contents.map((b) => {
    const parts = {}, head = [], notes = []; let at = '';
    for (const l of b.lines) {
      const m = l.match(/^\s*\**\s*\[\[\s*([A-Za-z ]+?)\s*\]\]\s*\**\s*$/), name = m && m[1].toUpperCase().replace(/\s+/g, ' ');
      if (name === 'END') at = ''; else if (name) { if (at) notes.push('[[' + at + ']] was not closed with [[END]]'); at = name; parts[at] = []; } else if (at) parts[at].push(l); else head.push(l);
    }
    if (at) notes.push('[[' + at + ']] was not closed with [[END]]. The answer may have been cut short');
    const pieces = [], division = (readFields(head, TOPIC_KEYS).division || '').toLowerCase(), add = (kind, data) => pieces.push({ kind, data: cleanData(kind, data) });
    const art = {}; for (const L of ['EN', 'AR']) if (parts['ARTICLE ' + L]) { const f = readFields(parts['ARTICLE ' + L], ARTICLE_KEYS, 'body'); for (const k of ['title', 'summary', 'tags', 'body']) (art[k] = art[k] || {})[langKey(L)] = f[k] || ''; }
    if (art.title && (art.body.en || art.body.ar)) add('article', art);
    for (const kind of ['linkedin', 'facebook', 'instagram']) { const t = {}; for (const L of ['EN', 'AR']) { const p = parts[kind.toUpperCase() + ' ' + L]; if (p) t[langKey(L)] = p.join('\n').trim(); } if (t.en || t.ar) add(kind, { text: t }); }
    if (parts.CAROUSEL) { const s = readParts(parts.CAROUSEL, 'Slide', SLIDE_KEYS); if (s.length) add('carousel', { slides: s }); else notes.push('The carousel has no "Slide 1" lines, so it was not read'); }
    if (parts.VIDEO) { const s = readParts(parts.VIDEO, 'Scene', SCENE_KEYS); if (s.length) add('video', { scenes: s.map((x) => ({ ...x, secs: parseFloat(x.secs) || 0 })) }); else notes.push('The video has no "Scene 1" lines, so it was not read'); }
    const extra = cleanExtra({ ...readFields(parts['CALL TO ACTION'] || [], CTA_KEYS), ...readFields(parts.CHECK || [], CHECK_KEYS) });
    return { id: b.id, division, pieces, extra, notes };
  });
  if (!outT.length && !outC.length) problems.push('No "# TOPIC" or "# CONTENT" block was found. Ask the AI to answer in the exact format of Part G.');
  return { topics: outT, contents: outC, problems };
}

/* ---------- bringing them in ---------- */
const FIELDS = ['division', 'also', 'pillar', 'series', 'services', 'title', 'brief', 'audience', 'industry', 'need', 'goal', 'formats', 'season', 'needs', 'sources'];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const pickFields = (t) => Object.fromEntries(FIELDS.map((k) => [k, t[k]]));

/** What bringing a file in would do, one row per topic and per piece; nothing is changed. state: new, changed, same,
    locked (approved: left alone) or problem (can't come in). on = ticked to begin with: a draft someone changed by hand is not.
    services = ids that exist.
    @param {any} setup @param {any[]} topics @param {{topics: any[], contents: any[]}} parsed @param {{services?: string[], avoid?: string}} [o]
    @returns {any[]} */
export function planImport(setup, topics, parsed, { services = [], avoid = '' } = {}) {
  const now = new Map(topics.map((t) => [t.id, t])), coming = new Map(), rows = [], known = new Set(services);
  const push = (r) => { r.on = (r.state === 'new' || r.state === 'changed') && !r.edited; r.key = [r.type, r.id, r.div || '', r.kind || ''].join('/'); const i = rows.findIndex((x) => x.key === r.key); if (i >= 0) rows[i] = r; else rows.push(r); };
  const wrong = (id, pillar) => { const at = pillarOf(setup, pillar); return !ID.test(id) ? 'This id can\'t be used' : !at ? 'There is no pillar "' + pillar + '"' : ''; };
  for (const p of parsed.topics) {
    const at = pillarOf(setup, p.pillar), notes = [], bad = wrong(p.id, p.pillar) || (!p.title.en && !p.title.ar ? 'It has no title' : '');
    const t = { ...p, division: at ? at.division.id : p.division }; // the pillar decides whose topic it is
    if (at && p.division && p.division !== t.division) notes.push('Its pillar belongs to ' + at.division.short + ', so the topic does too');
    t.also = p.also.filter((x) => x !== t.division && divisionOf(setup, x));
    const lost = known.size ? p.services.filter((s) => !known.has(s)) : []; if (lost.length) { t.services = p.services.filter((s) => known.has(s)); notes.push('Unknown service left out: ' + lost.join(', ')); }
    if (!t.services.length) notes.push('No service chosen'); if (!t.title.en) notes.push('No English title'); if (!t.title.ar) notes.push('No Arabic title');
    notes.push(...textIssues([t.title.en, t.title.ar, t.brief.en, t.brief.ar].join('\n'), flagWords(setup, t.division, avoid)));
    const old = now.get(t.id), eq = old && same(pickFields(old), pickFields(t));
    push({ type: 'topic', id: t.id, div: '', title: topicTitle(t), topic: t, notes: bad ? [bad] : notes, edited: !!(old && old.edited), state: bad ? 'problem' : !old ? 'new' : eq ? 'same' : old.status === 'approved' ? 'locked' : 'changed' });
    if (!bad) coming.set(t.id, t);
  }
  for (const c of parsed.contents) {
    const old = now.get(c.id), top = old || coming.get(c.id), pid = c.id.replace(/-\d+$/, ''), at = pillarOf(setup, top ? top.pillar : pid);
    let bad = !top && !at ? 'There is no topic with this id. Bring the topic in first' : !ID.test(c.id) ? 'This id can\'t be used' : c.division && !divisionOf(setup, c.division) ? 'There is no division "' + c.division + '"' : !c.pieces.length ? 'No text was found in it' : '';
    const div = c.division || (top ? top.division : at ? at.division.id : '');
    if (bad) { push({ type: 'piece', id: c.id, div, kind: '', title: c.id, notes: [bad, ...c.notes], state: 'problem' }); continue; }
    if (!top) { // content for a topic nobody listed: the topic is made from it
      const a = c.pieces.find((p) => p.kind === 'article'), t = cleanTopic({ division: at.division.id, pillar: pid, title: a ? a.data.title : {}, formats: c.pieces.map((p) => p.kind) }, c.id);
      push({ type: 'topic', id: t.id, div: '', title: topicTitle(t), topic: t, notes: ['The file had no topic block, so it is made from the content. Choose its services'], state: 'new' }); coming.set(t.id, t);
    }
    const title = topicTitle(top || coming.get(c.id)), words = flagWords(setup, div, avoid);
    c.pieces.forEach((p, i) => {
      const was = old && pieceOf(old, div, p.kind), iss = pieceIssues({ ...p, div }, words);
      push({ type: 'piece', id: c.id, div, kind: p.kind, title, data: p.data, extra: i ? null : c.extra, notes: [...(i ? [] : c.notes), ...iss.stop, ...iss.look], edited: !!(was && was.edited),
        state: !was ? 'new' : same(was.data, p.data) ? 'same' : was.status === 'approved' ? 'locked' : 'changed' });
    });
  }
  const at = [...new Set(rows.map((r) => r.id))]; // a topic, then its texts
  return rows.sort((a, b) => at.indexOf(a.id) - at.indexOf(b.id) || (a.type === 'topic' ? 0 : 1) - (b.type === 'topic' ? 0 : 1));
}
/** How many rows are in each state. */
export const countRows = (rows) => rows.reduce((o, r) => { o[r.state]++; return o; }, { new: 0, changed: 0, same: 0, locked: 0, problem: 0 });

/** Brings the ticked rows in: the topics that changed or are new (copies; the ones given are not touched). Approved parts always stay. */
export function applyImport(topics, rows) {
  const now = new Map(topics.map((t) => [t.id, t])), out = new Map(), take = (id) => out.get(id) || (now.has(id) ? JSON.parse(JSON.stringify(now.get(id))) : null);
  for (const r of rows.filter((x) => x.on && x.type === 'topic' && (x.state === 'new' || x.state === 'changed'))) {
    const t = take(r.id); if (t && t.status === 'approved') continue;
    out.set(r.id, t ? { ...t, ...pickFields(r.topic), edited: false } : cleanTopic(r.topic, r.id));
  }
  for (const r of rows.filter((x) => x.on && x.type === 'piece' && (x.state === 'new' || x.state === 'changed'))) {
    const t = take(r.id); if (!t) continue; // its new topic was not ticked
    const was = pieceOf(t, r.div, r.kind); if (was && was.status === 'approved') continue;
    const p = cleanPiece({ div: r.div, kind: r.kind, data: r.data }); if (was) t.pieces[t.pieces.indexOf(was)] = p; else t.pieces.push(p);
    if (r.div !== t.division && !t.also.includes(r.div)) t.also.push(r.div);
    if (r.extra && Object.values(r.extra).some((v) => (isObj(v) ? v.en || v.ar : v))) t.extra[r.div] = cleanExtra(r.extra);
    out.set(r.id, t);
  }
  return [...out.values()];
}

/* ---------- writing them out, in the same shape ---------- */
const one = (s) => String(s || '').replace(/\s*\n\s*/g, ' ');
export function writeTopic(t) {
  return ['# TOPIC ' + t.id, 'Division: ' + t.division, 'Also for: ' + t.also.join(', '), 'Pillar: ' + t.pillar, 'Series: ' + t.series.join('; '), 'Services: ' + t.services.join(', '), 'Title EN: ' + one(t.title.en), 'Title AR: ' + one(t.title.ar), 'Brief EN: ' + one(t.brief.en), 'Brief AR: ' + one(t.brief.ar),
    'Audience: ' + one(t.audience), 'Industry: ' + one(t.industry), 'Client need: ' + one(t.need), 'Goal: ' + one(t.goal), 'Formats: ' + t.formats.join(', '), 'Season: ' + one(t.season), 'Needs from the company: ' + one(t.needs), 'Sources: ' + one(t.sources)].map((l) => l.trimEnd()).join('\n');
}
/** The content of one topic for one division, or '' when it has none. status '' = everything, 'approved' = only that. */
export function writeContent(t, div, status = '') {
  const ps = KIND_IDS.map((k) => pieceOf(t, div, k)).filter((p) => p && (!status || p.status === status)); if (!ps.length) return '';
  const o = ['# CONTENT ' + t.id, 'Division: ' + div], end = (...l) => o.push('', ...l, '[[END]]');
  for (const p of ps) {
    const d = p.data, U = p.kind.toUpperCase();
    if (p.kind === 'article') for (const [L, k] of [['EN', 'en'], ['AR', 'ar']]) end('[[ARTICLE ' + L + ']]', 'Title: ' + one(d.title[k]), 'Summary: ' + one(d.summary[k]), 'Tags: ' + one(d.tags[k]), 'Body:', d.body[k]);
    else if (p.kind === 'carousel') end('[[CAROUSEL]]', ...d.slides.flatMap((s, i) => ['Slide ' + (i + 1), 'Title EN: ' + one(s.title.en), 'Title AR: ' + one(s.title.ar), 'Text EN: ' + one(s.text.en), 'Text AR: ' + one(s.text.ar), 'Picture: ' + one(s.picture)]));
    else if (p.kind === 'video') end('[[VIDEO]]', ...d.scenes.flatMap((s, i) => ['Scene ' + (i + 1), 'Seconds: ' + s.secs, 'On screen EN: ' + one(s.screen.en), 'On screen AR: ' + one(s.screen.ar), 'Voice EN: ' + one(s.voice.en), 'Voice AR: ' + one(s.voice.ar), 'Picture: ' + one(s.picture)]));
    else { end('[[' + U + ' EN]]', d.text.en); end('[[' + U + ' AR]]', d.text.ar); }
  }
  const x = cleanExtra(t.extra[div]);
  end('[[CALL TO ACTION]]', 'Button EN: ' + one(x.button.en), 'Button AR: ' + one(x.button.ar), 'Opens: ' + x.opens);
  end('[[CHECK]]', 'Facts to confirm: ' + one(x.facts), 'Photos or videos needed: ' + one(x.photos), 'Sources used: ' + one(x.sources));
  return o.join('\n');
}
/** Topics with everything written for them, as one file that can be brought in again. */
export const exportPlan = (topics) => topics.flatMap((t) => [writeTopic(t), ...divsOf(t).map((d) => writeContent(t, d))]).filter(Boolean).join('\n\n') + '\n';

/* ---------- pillars proposed by the free AI, a file or another company (Content plan → pillars) ---------- */
const sameName = (a, b) => a.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') === b.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** Adds the chosen pillars to a division: an id for each, none twice by name. Shares are made to add up to 100 when it had none. Returns how many. */
export function addPillars(setup, div, list) {
  const d = divisionOf(setup, div), had = d.pillars.length; let n = 0;
  list.forEach((x) => {
    const name = two(x.name, 120); if (!name.en && !name.ar) return; if (d.pillars.some((p) => name.en && sameName(p.name.en, name.en))) return;
    const base = 'p-' + (str(name.en, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 3).join('-') || 'pillar'); let id = ID.test(x.id || '') && !pillarOf(setup, x.id) ? x.id : base;
    for (let k = 2; pillarOf(setup, id); k++) id = base + '-' + k;
    d.pillars.push({ id, name, share: whole(x.share, 0), about: str(x.about, 600), series: list_(x.series), hidden: false }); n++;
  });
  if (!had && n) { const s = spread(d.pillars.map((p) => p.share || 1), 100); d.pillars.forEach((p, i) => { p.share = s[i]; }); }
  return n;
}
const list_ = (v) => list(v, 8);
const PILLAR_KEYS = { 'name en': 'name.en', 'name ar': 'name.ar', share: 'share', about: 'about', series: 'series' };
/** Reads "# PILLAR" blocks of an answer: [{ name, share, about, series }]. */
export function parsePillars(md) {
  const out = []; let at = null;
  String(md || '').replace(/\r\n?/g, '\n').split('\n').map(plainLine).filter((l) => !/^\s*(```|~~~)/.test(l)).forEach((l) => { if (/^\s*#{1,6}\s*\**\s*PILLAR\b/i.test(l)) out.push(at = []); else if (/^\s*#{1,6}\s/.test(l)) at = null; else if (at) at.push(l); });
  return out.map((b) => { const f = readFields(b, PILLAR_KEYS); return { name: two(f.name, 120), share: whole(parseInt(f.share, 10), 0), about: str(f.about, 600), series: cut(f.series, ';') }; }).filter((p) => p.name.en && !/^\(/.test(p.name.en));
}
/** One division of another company's plan as this company's own: its pillars, its own topics and their texts for it.
    services = the ids this site has; others are left out.
    @param {any} from @param {string} div @param {any} to @param {string[]|null} [services] @returns {{setup: any, topics: any[]}} */
export function copyPlan(from, div, to, services = null) {
  const d = divisionOf(from.setup, div), mine = to.divisions[0], C = (x) => JSON.parse(JSON.stringify(x));
  const setup = { ...to, rules: to.rules || from.setup.rules, flags: to.flags || from.setup.flags, divisions: [{ ...C(d), id: d.id, name: mine.name, short: mine.short, site: mine.site, root: '' }] };
  const topics = from.topics.filter((t) => t.division === div).map((t) => { const c = cleanTopic(C(t), t.id); return { ...c, also: [], services: services ? c.services.filter((x) => services.includes(x)) : c.services, pieces: c.pieces.filter((p) => p.div === div).map(({ sent, ...p }) => p), extra: c.extra[div] ? { [div]: c.extra[div] } : {} }; });
  return { setup, topics };
}

/* ---------- asking the free AI (ai-write planIdeas) ---------- */
/** services: [{ id, name, brief }]. what: 'pillars' or 'topics' (of pillar).
    @param {any} cfg @param {any} setup @param {any[]} topics @param {string} div @param {string} what
    @param {{pillar?: string, services?: any[], hint?: string, general?: boolean, glossary?: any, order?: any, model?: any}} [o] */
export function planRequest(cfg, setup, topics, div, what, { pillar = '', services = [], hint = '', general = true, glossary = null, order, model } = {}) {
  const d = divisionOf(withSheet(setup, cfg), div), p = pillar ? d.pillars.find((x) => x.id === pillar) : null, ai = (cfg && cfg.ai) || {}, t1 = (t) => (isObj(t) ? t.en || t.ar || '' : str(t));
  return { action: 'planIdeas', what, count: 6, hint, general, services, glossary, order, model, pillar: p ? { en: p.name.en, ar: p.name.ar, about: p.about, series: p.series } : {},
    readers: d.readers, voice: d.voice, never: d.never, rules: setup.rules, brand: str(setup.about || ai.brand, 4000), avoid: [ai.avoid, d.flags, setup.flags].filter(Boolean).join(', '),
    have: what === 'pillars' ? d.pillars.map((x) => x.name.en) : [...topics.filter((t) => t.division === div).map(topicTitle), ...((cfg && cfg.posts) || []).filter(Boolean).map((x) => t1(x.title))].filter(Boolean).slice(-150) };
}
/** The ticked topic ideas as new topics of a pillar, numbered on from the last one. */
export function topicsFromIdeas(topics, div, pillar, ideas) {
  const all = topics.slice();
  return ideas.map((x) => { const t = cleanTopic({ ...x, division: div, pillar, formats: ['article'], notes: '' }, nextId(all, pillar)); all.push(t); return t; });
}
