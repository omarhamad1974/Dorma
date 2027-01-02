/* The file for the AI that writes outside (Social → Content plan → Bring in a file). Made fresh each time from the
   plan (divisions, pillars, topics), the services tree with its references and sentences, the approved wording and the
   published articles, so nothing in it is old. The answer format in Part G is the one contentplan.js reads: change both
   together (tests/contentplan.test.ts reads the examples below). Pure; loaded when the button is pressed. */
import { shownCategories, isServiceCat, catRoot } from './libcats';
import { offCategories } from './serviceoff';
import { ownLines } from './sentencebank';
import { cleanRef } from './svcrefs';
import { KINDS, writeTopic, pieceOf, topicTitle, withSheet } from './contentplan';

const say = (t, l) => (t && typeof t === 'object' ? String(t[l] || '') : l === 'en' ? String(t || '') : '').replace(/\s*\n\s*/g, ' ').trim();
const url = (l) => { const u = String((l && typeof l === 'object' ? l.url : l) || '').trim(); return u && !/^https?:/i.test(u) ? 'https://' + u : u; };
const cell = (s) => String(s || '').replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ');

/** The services that can be written about, with their division: { id, division, name, depth, … }. */
export function planServices(cfg, setup) {
  const off = offCategories(cfg), byId = new Map((cfg.categories || []).filter(Boolean).map((c) => [c.id, c])), ag = setup.divisions.filter((d) => d.root);
  return shownCategories(cfg).filter((c) => isServiceCat(cfg, c.id) && !off.has(c.id)).map((c) => {
    const root = catRoot(cfg, c.id), rid = root && typeof root === 'object' ? root.id : root; let depth = 0; for (let p = c.parent; p && depth < 6; p = (byId.get(p) || {}).parent) depth++;
    const mine = ag.find((d) => d.root === rid) || setup.divisions[0];
    return { id: c.id, division: mine.id, en: say(c.label || c.name, 'en') || c.id, ar: say(c.label || c.name, 'ar'), depth, up: c.parent ? say((byId.get(c.parent) || {}).label || (byId.get(c.parent) || {}).name, 'en') : '', c };
  });
}

const FORMAT_TOPIC = `# TOPIC pp-education-01
Division: print
Also for:
Pillar: pp-education
Series: Selection Guides
Services: post-print, offset-printing
Title EN: How to choose the right print finish
Title AR: كيف تختار التقفيل المناسب لمطبوعاتك؟
Brief EN: Two or three sentences: the reader's question, what the piece explains and what the reader can decide after it.
Brief AR: نفس الفكرة بالعربية في جملتين أو ثلاث.
Audience: Corporate marketing teams
Industry: Any
Client need: Choosing a finish before approving a brochure
Goal: Enquiries
Formats: article, linkedin, facebook, instagram, carousel, video
Season: Any
Needs from the company: Photos of matt, gloss and soft-touch samples
Sources:`;
const both = (n) => `[[${n} EN]]\nText of the post.\n#Hashtag #Hashtag\n[[END]]\n\n[[${n} AR]]\n...\n[[END]]`;
const FORMAT_CONTENT = `# CONTENT pp-education-01
Division: print

[[ARTICLE EN]]
Title:
Summary: One sentence, at most 155 characters, also used for Google.
Tags: Three to five, separated by commas
Body:
Opening paragraph.

## First heading

Text.

- Item
- Item

Closing sentence.
[[END]]

[[ARTICLE AR]]
Title:
Summary:
Tags:
Body:
...
[[END]]

${both('LINKEDIN')}

${both('FACEBOOK')}

${both('INSTAGRAM')}

[[CAROUSEL]]
Slide 1
Title EN:
Title AR:
Text EN:
Text AR:
Picture: What the picture should show
Slide 2
...
[[END]]

[[VIDEO]]
Scene 1
Seconds: 5
On screen EN:
On screen AR:
Voice EN:
Voice AR:
Picture: What is filmed or shown
Scene 2
...
[[END]]

[[CALL TO ACTION]]
Button EN:
Button AR:
Opens: quote, whatsapp or service:<service id>
[[END]]

[[CHECK]]
Facts to confirm:
Photos or videos needed:
Sources used:
[[END]]`;

/** The topic block shown as an example: Dorma's own, or an empty one with this company's ids. */
function formatTopic(setup, first, svcs) {
  if (!setup.us) return FORMAT_TOPIC;
  const put = { Division: setup.divisions[0].id, Pillar: first, Series: 'One of the pillar\'s series', Services: svcs.slice(0, 2).map((s) => s.id).join(', '), 'Title EN': 'The title in English', 'Title AR': 'العنوان بالعربية', Audience: 'Who it is for', Industry: 'Any', 'Client need': 'What the reader is trying to decide', 'Needs from the company': 'Photos, facts or permissions that are needed' };
  return FORMAT_TOPIC.replace('pp-education-01', first + '-01').split('\n').map((l) => { const at = l.indexOf(':'), k = l.slice(0, at); return put[k] ? k + ': ' + put[k] : l; }).join('\n');
}
/** A request for content pillars, for an AI outside; its answer is read by contentplan.js parsePillars. */
export function pillarsFile(cfg, setup0, div) {
  const setup = withSheet(setup0, cfg), us = setup.us || { en: 'Dorma', ar: 'دورما' }, d = setup.divisions.find((x) => x.id === div) || setup.divisions[0], svcs = planServices(cfg, setup).filter((s) => setup.us || s.division === d.id);
  const facts = [['What it is', say((cfg.company || {}).what, 'en')], ['Readers', d.readers], ['Voice', d.voice], ['What it may claim', d.may], ['What it must never claim', d.never]].filter((x) => x[1]);
  return ['# Content pillars for ' + d.name.en, '', 'Suggest 6 to 8 content pillars: lasting themes ' + us.en + ' can write about all year in articles and social posts. A pillar is a theme, not a service. Between them they help buyers decide, teach something useful, show how the work is done and show real work. Use only what stands here about the company; invent nothing about it.', '',
    ...facts.map(([k, v]) => '- ' + k + ': ' + cell(v)), '', '## Its services', '', ...svcs.map((s) => '- ' + s.en + (s.ar ? ' / ' + s.ar : '')), '',
    ...(d.pillars.length ? ['## Pillars it already has (do not repeat)', '', ...d.pillars.map((p) => '- ' + p.name.en), ''] : []),
    '## The answer', '', 'Answer with these blocks only, one for each pillar, field names in English exactly as below. The shares add up to 100.', '', '```', '# PILLAR', 'Name EN: (the name in English)', 'Name AR: (the name in natural Arabic)', 'Share: 20', 'About: (one sentence on what belongs in it)', 'Series: (two or three short names, separated by ;)', '```', ''].join('\n');
}
/** The whole file as text. only = one division's id, or '' for all. today = 'YYYY-MM-DD'. */
export function generatorFile(cfg, setup0, topics, { only = '', today = '' } = {}) {
  const setup = withSheet(setup0, cfg), us = setup.us || { en: 'Dorma', ar: 'دورما' };
  const w = [], add = (...l) => w.push(...l), ai = cfg.ai || {}, divs = setup.divisions.filter((d) => !only || d.id === only), svcs = planServices(cfg, setup);
  const pillars = divs.flatMap((d) => d.pillars.filter((p) => !p.hidden).map((p) => ({ ...p, division: d }))), first = pillars[0] ? pillars[0].id : 'pp-education', others = setup.divisions;
  const row = (name, f) => '| ' + name + ' | ' + others.map((d) => cell(f(d)) || '-').join(' | ') + ' |';
  const waiting = topics.filter((t) => t.status === 'approved' && (!only || t.division === only || t.also.includes(only)) && !t.formats.some((k) => pieceOf(t, t.division, k)));

  add('# ' + us.en + ' content generator brief', '', 'Give this whole file to the AI that writes the content. It holds the rules, the ' + pillars.length + ' content pillars, ' + svcs.length + ' services with their references and approved sentences, the approved wording in English and Arabic, and the exact shape of the answer.' + (today ? ' Made on ' + today + ' in the studio.' : ''), '',
    '## How to use this file', '', '1. Start a new chat and attach this file.', '2. Send: **STEP 1 for pillar ' + first + '**. The AI answers with 10 topics. Do the same for the other pillars, one at a time.', '3. Bring the answer into the studio (Social → Content plan → Bring in a file) and approve the topics you like.',
    '4. Make this file again: your approved topics are then in Part F. For each one, send: **STEP 2 for topic ' + first + '-01**. One topic at a time gives the best writing.', '5. Save the answers as .md files and bring them in the same way. One file may hold many topics.', '', 'Nothing goes on a website by itself. Everything enters as a draft.', '', '---', '');

  add('# PART A. INSTRUCTIONS FOR THE AI', '', 'You write content for ' + us.en + ' in professional English and natural professional Arabic. Read all of this file before you answer. Follow the user\'s command:', '',
    '- **STEP 1 for pillar <pillar id>**: suggest 10 master topics for that pillar, in the TOPIC format (Part G). Topics only, no content yet.', '- **STEP 2 for topic <topic id>**: write the content of that one topic, in the CONTENT format (Part G).', '', 'Answer in the exact format and add nothing before or after it. If the user asks for a file, give one .md file.', '',
    '## A1. The divisions and their voices', '', 'Each division has its own website, pillars and voice. The pillar decides the division (Part C).', '', '| | ' + others.map((d) => d.id + ': ' + cell(d.name.en)).join(' | ') + ' |', '|---|' + others.map(() => '---|').join(''),
    row('Name in Arabic', (d) => d.name.ar), row('Who reads it', (d) => d.readers), row('Voice', (d) => d.voice), row('What it may claim', (d) => d.may), row('What it must never claim', (d) => d.never), row('Usual call to action', (d) => d.cta), '',
    ...(others.length > 1 ? ['**Working together.** An agency topic may use print services when the idea ends in something physical, and a print topic may use agency services when the job starts with design. Then write `Also for: agency` or `Also for: print` in the topic. In agency content, say that production is done "with Dorma Print & Production". Each website gets its own wording, so never write one text for both.', ''] : []),
    '## A2. Facts: what you must never invent', '', '- No invented clients, projects, results, numbers, prices, certificates, machine models, capacities, materials in stock or delivery times.',
    '- A project or case study needs real facts. When they are missing, write `[' + us.en + ' to add: what is needed]` in English and `[تضيفه ' + us.ar + ': المطلوب]` in Arabic, and list the missing facts under `Needs from the company`.',
    '- A made-up situation is allowed only when it is clearly an example ("Imagine a chain opening three branches…"), never as something ' + us.en + ' did.', '- Reference links are for your background reading. Never copy their text, never name them in the content, and never give their machines, guarantees or numbers to ' + us.en + '.', '- Do not name or show the work of others as ' + us.en + '\'s work.', '- Technical advice must be generally true. When it depends on the material or machine, say it should be tested or confirmed first.', '',
    '## A3. Writing', '', '- Start from a client need, a situation or a question, not from "our services".', '- Short sentences. Specific headlines. No long introductions, no exaggeration, no repeated headlines, no exclamation marks.');
  if (ai.avoid) add('- Do not use these words: ' + cell(ai.avoid) + '.');
  add('- Do not start with "In today\'s world" or similar. Do not use the headings "Introduction", "Overview" or "Conclusion".', '- Write natural, professional Modern Standard Arabic for Egypt. Not a word for word translation: the same meaning and the same facts, written as an Arabic writer would.', '- Use the approved Arabic service names in Part D and the approved terms in Part E, exactly. English technical names such as UV DTF may stay in English letters inside Arabic text.');
  setup.rules.split('\n').map((x) => x.replace(/^\s*[-*]\s*/, '').trim()).filter(Boolean).forEach((r) => add('- ' + r));

  add('', '---', '', '# PART B. ABOUT ' + us.en.toUpperCase(), '', String(setup.about || ai.brand || '').trim() || 'See Part A.', '', '---', '', '# PART C. THE PILLARS', '', '"Share" is how much of that division\'s topics belong to the pillar over time. A pillar is a theme, not a service. The series are a starting point: suggest a new name when none fits.');
  divs.forEach((d) => { add('', '## ' + d.name.en + ' (division: ' + d.id + ')', '', '| Pillar id | English | Arabic | Share | About | Series |', '|---|---|---|---|---|---|'); d.pillars.filter((p) => !p.hidden).forEach((p) => add('| `' + p.id + '` | ' + [p.name.en, p.name.ar, p.share + '%', p.about, p.series.join('; ')].map(cell).join(' | ') + ' |')); });

  add('', '---', '', '# PART D. THE SERVICES', '', 'Use the **service id** exactly as written, letter for letter. Never make up a new service or id. "Angle" is what to explain. "Editor notes" are ideas and warnings for you: never copy them into the content. "Approved sentences" may be used as they are, on slides, videos and captions.');
  svcs.forEach((s) => {
    const r = cleanRef(s.c.ref) || {}, links = (r.links || []).map(url).filter(Boolean), lines = ownLines(s.c);
    add('', '#'.repeat(2 + Math.min(s.depth, 2)) + ' ' + s.en + (s.ar ? ' / ' + s.ar : ''), '', '- Service id: `' + s.id + '`', '- Division: ' + s.division + (s.up ? ' · part of ' + s.up : ' · the whole division'));
    if (say(s.c.text, 'en')) add('- In short EN: ' + say(s.c.text, 'en')); if (say(s.c.text, 'ar')) add('- In short AR: ' + say(s.c.text, 'ar'));
    if (r.brief) add('- Angle EN: ' + say(r.brief, 'en')); if (r.briefAr) add('- Angle AR: ' + say(r.briefAr, 'en')); if (r.notes) add('- Editor notes: ' + say(r.notes, 'en')); if (links.length) add('- Reading: ' + links.join(' · '));
    if (lines.length) add('- Approved sentences:', ...lines.map((l) => '    - ' + [say(l.text, 'en'), say(l.text, 'ar')].filter(Boolean).join(' / ')));
  });
  const refs = (Array.isArray(ai.refs) ? ai.refs : []).filter((r) => r && r.on !== false && r.url); if (refs.length) add('', '**General reading, any topic:** ' + refs.map((r) => (r.note ? r.note + ': ' : '') + url(r)).join(' · '));

  const names = new Set(svcs.map((s) => s.en.toLowerCase())), terms = ((cfg.glossary || {}).terms || []).filter((t) => t && t.on !== false), used = new Set();
  add('', '---', '', '# PART E. APPROVED WORDING', '', 'Service names are in Part D. These are the other approved terms. Use them exactly.', '', '| English | Arabic |', '|---|---|');
  terms.filter((t) => t.kind === 'exact' && t.en && !names.has(t.en.toLowerCase()) && !used.has(t.en) && used.add(t.en)).forEach((t) => add('| ' + cell(t.en) + ' | ' + cell(t.ar) + ' |'));
  const keep = terms.filter((t) => t.kind === 'keep' && t.en).map((t) => t.en), avoid = terms.filter((t) => t.kind === 'avoid');
  if (keep.length) add('', '**Stay in English letters:** ' + keep.join(', ') + '.');
  avoid.forEach((t) => { const bad = [t.en, t.ar].filter(Boolean).join(' / '), good = [t.insteadEn, t.insteadAr].filter(Boolean).join(' / '); if (bad) add('', '**Never write:** ' + bad + (good ? ' (write ' + good + ')' : '') + '.'); });

  add('', '---', '', '# PART F. WHAT IS ALREADY THERE', '');
  if (waiting.length) add('## Approved topics waiting for their content', '', 'Write these when the user sends STEP 2 with the id.', '', ...waiting.flatMap((t) => ['```', writeTopic(t), '```', '']));
  const old = topics.filter((t) => !only || t.division === only), posts = (cfg.posts || []).filter((p) => p && p.published !== false && (say(p.title, 'en') || say(p.title, 'ar')));
  if (old.length) add('## Topics already in the plan', '', 'Do not suggest these again. For a pillar that has topics here, go on from its next number.', '', ...old.map((t) => '- `' + t.id + '` ' + topicTitle(t)), '');
  if (posts.length) add('## Articles already on the website', '', 'Do not suggest the same topic again. A different angle on the same service is fine.', '', ...posts.map((p) => '- ' + [say(p.title, 'en'), say(p.title, 'ar')].filter(Boolean).join(' / ')), '');
  if (!old.length && !posts.length) add('Nothing yet.', '');

  add('---', '', '# PART G. THE ANSWER FORMAT', '', 'The studio reads your answer by itself, so the format must be exact:', '', '- Keep the field names in English, spelled as below, one field on one line, in this order.', '- Keep the marks in double square brackets, such as `[[ARTICLE EN]]` and `[[END]]`, each on its own line.', '- No tables, no emojis, no bold, no numbering of fields.', '- Dates are written YYYY-MM-DD. Lists are separated by commas; series and facts by semicolons.', '- Leave a field empty when there is nothing to say. Do not remove it.', '',
    '## G1. STEP 1: ten topics for one pillar', '', 'The id is the pillar id plus a number: `' + first + '-01` to `' + first + '-10`. Put the strongest topics first. Together, the ten topics must use different services, different audiences and at least three series. If the user asks for more later, go on from the next number and never use a number twice.', '', 'Repeat this block for each topic:', '', '```', formatTopic(setup, first, svcs), '```', '',
    '- **Division**: ' + others.map((d) => '`' + d.id + '`').join(' or ') + '.', '- **Also for**: empty, or the other division (see A1).', '- **Services**: one to four ids from Part D, the main one first.', '- **Goal**: one of Awareness, Trust, Enquiries.', '- **Formats**: the ones that suit the topic, from ' + KINDS.map((k) => k[0]).join(', ') + '.', '- **Season**: `Any`, or the occasion with the date to publish, such as `Back to school, publish by 2027-08-01`. Check the date of moving occasions such as Ramadan and the Eids.', '- **Needs from the company**: the photos, facts or permissions that are needed.', '- **Sources**: web addresses you used for the technical facts, if any.', '',
    '## G2. STEP 2: the content of one topic', '', 'Start with the line `# CONTENT` and the topic id, then give only the formats listed in the topic. Write everything in both languages.', '', '| Format | Length and shape |', '|---|---|',
    '| Article | 500 to 700 words in English. An opening of 2 to 4 sentences with no heading, then 4 to 6 parts, then a closing of one or two sentences that says what to share with ' + us.en + ' (size, quantity, place, artwork). One or two parts may have a list of 3 to 5 short items |', '| LinkedIn | 80 to 150 words, for business readers, then 3 to 5 hashtags |', '| Facebook | 40 to 80 words, then 2 to 4 hashtags |', '| Instagram | 30 to 70 words, then 5 to 8 hashtags |', '| Carousel | 5 to 7 slides. Title 3 to 8 words, text 12 to 25 words. The first slide makes the reader want the next; the last is the call to action |', '| Video | 30 seconds, 5 or 6 scenes. On screen at most 7 words. The voice lines together: 60 to 75 words in English |', '',
    'Inside an article, a heading starts with `## `, a list item starts with `- `, and an empty line separates paragraphs. The Arabic article has the same parts in the same order.', '', '```', FORMAT_CONTENT.replace('pp-education-01', first + '-01').replace('Division: print', 'Division: ' + (pillars[0] ? pillars[0].division.id : 'print')), '```', '',
    'When a topic has `Also for`, write it for its own division only. The user can then ask **STEP 2 for topic <topic id> for agency** (or print): write it again from the start in the other division\'s voice, with a different title, and write that division in the `Division:` line.', '',
    '## G3. Check your answer before you send it', '', '1. Is every service id in Part D, spelled the same?', '2. Is there anything about ' + us.en + ' that is not in this file? Take it out or mark it `[' + us.en + ' to add: …]`.', '3. Does it claim something its division must never claim (A1)? Take it out.', '4. Is the Arabic natural, with the approved names?', '5. Are all fields and marks there, with every `[[…]]` part closed by `[[END]]`?', '');
  return w.join('\n');
}
