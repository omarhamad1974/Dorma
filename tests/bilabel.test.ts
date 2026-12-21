import { describe, it, expect } from 'vitest';
import { splitBilingual } from '../src/studio/bilabel';
import { parseFlowLine } from '../src/studio/mdslides';
describe('English | Arabic labels', () => {
  it('splits with spaces, without spaces, or with a full-width bar', () => {
    expect(splitBilingual('Concepts | مفاهيم')).toEqual({ en: 'Concepts', ar: 'مفاهيم' });
    expect(splitBilingual('Concepts|مفاهيم')).toEqual({ en: 'Concepts', ar: 'مفاهيم' });
    expect(splitBilingual('Concepts| مفاهيم')).toEqual({ en: 'Concepts', ar: 'مفاهيم' });
    expect(splitBilingual('Concepts ｜ مفاهيم')).toEqual({ en: 'Concepts', ar: 'مفاهيم' });
  });
  it('swaps when the Arabic comes first', () => {
    expect(splitBilingual('مفاهيم | Concepts')).toEqual({ en: 'Concepts', ar: 'مفاهيم' });
  });
  it('one language stays as it is', () => {
    expect(splitBilingual('Concepts')).toEqual({ en: 'Concepts', ar: '' });
    expect(splitBilingual('')).toEqual({ en: '', ar: '' });
  });
  it('flow buttons get a two-language label however the bar is written', () => {
    for (const l of ['- [Concepts | مفاهيم](modal:m)', '- [Concepts|مفاهيم](modal:m)', '- [مفاهيم|Concepts](modal:m)'])
      expect((parseFlowLine(l) as any).label).toEqual({ en: 'Concepts', ar: 'مفاهيم' });
    expect((parseFlowLine('- Concepts|مفاهيم', { plainButton: true }) as any).label).toEqual({ en: 'Concepts', ar: 'مفاهيم' });
  });
});

describe('targets with spaces (service names)', () => {
  it('a service target may contain spaces and an ampersand', () => {
    const it: any = parseFlowLine('- [Photography & Videography | التصوير الفوتوغرافي والفيديو](service:Photography & Videography)');
    expect(it.kind).toBe('button');
    expect(it.label).toEqual({ en: 'Photography & Videography', ar: 'التصوير الفوتوغرافي والفيديو' });
    expect(it.action).toEqual({ type: 'service', target: 'Photography & Videography' });
  });
  it('page targets and links still work, with or without spaces around them', () => {
    expect((parseFlowLine('- [A]( page:contact )') as any).action).toEqual({ type: 'page', target: 'contact' });
    expect((parseFlowLine('- [A](https://x.com/a)') as any).action).toEqual({ type: 'url', target: 'https://x.com/a' });
    expect((parseFlowLine('- [Event & Activation Setup](service:Event & Activation Setup)') as any).action.target).toBe('Event & Activation Setup');
  });
});
