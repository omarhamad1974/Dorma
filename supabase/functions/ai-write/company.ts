/* The company a text is written for. The studio sends its fact sheet with every request (src/studio/factsheet.js companyFor),
   so these instructions never name a company themselves: each site's AI writes as that site's own company.
   Pure, so tests/factsheet.test.ts can check it. */

export interface Company {
  name: string; nameAr: string;
  /** the name inside a sentence, when it is shorter than the full one */
  short: string; shortAr: string;
  /** "an advertising agency with in-house printing" */
  what: string;
  since: string; audience: string; tone: string; cta: string; never: string;
  facts: string[];
}

const line = (v: unknown, n: number): string => (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, n);

/** The sheet as it came from the studio, checked and cut to size. Anything missing stays empty. */
export function cleanCompany(raw: unknown): Company {
  const c = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  return { name: line(c.name, 80), nameAr: line(c.nameAr, 80), short: line(c.short, 50), shortAr: line(c.shortAr, 50), what: line(c.what, 240), since: line(c.since, 12),
    audience: line(c.audience, 240), tone: line(c.tone, 300), cta: line(c.cta, 200), never: line(c.never, 400),
    facts: (Array.isArray(c.facts) ? c.facts : []).map((x) => line(x, 200)).filter(Boolean).slice(0, 14) };
}

/** What to call it in a sentence. */
export const callIt = (c?: Company): string => (c && (c.short || c.name)) || 'the company';
const nameIn = (c?: Company): string => (c && (c.shortAr || c.nameAr)) || '';

/** "Northlight Foods, a bakery in Alexandria, established in 1998" (or "the company whose website this is"). */
export function whoIs(c?: Company): string {
  if (!c || !c.name) return 'the company whose website this is';
  return [c.name, c.what, c.since ? 'established in ' + c.since : ''].filter(Boolean).join(', ');
}
/** The same with who it writes for. */
export const whoFor = (c?: Company): string => whoIs(c) + (c && c.audience ? ', for these readers: ' + c.audience.replace(/\.$/, '') : '');

/** How the name is written in Arabic, or ''. */
export const arabicName = (c?: Company): string => (c && c.name && nameIn(c) ? `In Arabic write ${callIt(c)} as ${nameIn(c)}.` : '');

/** The facts of the sheet, as a block of rules ('' when the sheet has none). What is in whoFor() is not said again. */
export function sheetBlock(c?: Company): string {
  if (!c) return '';
  const out = [c.tone ? 'Tone of voice: ' + c.tone : '', c.cta ? 'What readers should do next: ' + c.cta : '', ...c.facts.map((f) => '- ' + f), c.never ? 'Never say or promise: ' + c.never : ''].filter(Boolean);
  return out.length ? ['COMPANY FACT SHEET (true; use a fact only where it helps the text):', ...out].join('\n') : '';
}
