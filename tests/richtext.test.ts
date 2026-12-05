import { describe, expect, it } from 'vitest';
import { isRich, inlineRich, richBlocks, richHtml, richPlain, toggleWrap, toggleLines, addLink, clearMarks, marksAt } from '../src/studio/richtext';

describe('rich text on the site', () => {
  it('plain text is not rich (shown exactly as before)', () => {
    expect(isRich('We print. *Fast* and well.')).toBe(false);
    expect(isRich('Line one\nline two')).toBe(false);
    expect(isRich('Price 2024. All in')).toBe(false);
  });
  it('marks make it rich', () => {
    expect(isRich('We **print**')).toBe(true);
    expect(isRich('## Title\nText')).toBe(true);
    expect(isRich('Intro\n- one\n- two')).toBe(true);
    expect(isRich('1. first')).toBe(true);
    expect(isRich('See [site](https://dorma.ae)')).toBe(true);
  });
  it('escapes everything first: no HTML gets through', () => {
    const out = richHtml('**<img src=x onerror=alert(1)>**\n- <script>x</script>\n[a](javascript:alert(1))');
    expect(out).not.toMatch(/<img|<script|href="javascript/);
    expect(out).toContain('&lt;img');
  });
  it('links only for https addresses', () => {
    expect(inlineRich('[a](https://dorma.ae)')).toBe('<a href="https://dorma.ae" target="_blank" rel="noopener">a</a>');
    expect(inlineRich('[a](http://x.y)')).not.toContain('<a');
  });
  it('blocks: titles, lists, quotes and paragraphs', () => {
    expect(richBlocks('## Our work\nWe print.\nAnd build.\n\n- One\n- Two\n1. A\n2) B\n> Said\n### Small').map((b) => b.type)).toEqual(['title', 'p', 'ul', 'ol', 'quote', 'sub']);
    expect(richHtml('- **Bold** item')).toBe('<ul><li><strong>Bold</strong> item</li></ul>');
    expect(richHtml('A\nB')).toBe('<p>A<br>B</p>');
  });
  it('works for Arabic text the same way', () => {
    expect(richHtml('## خدماتنا\n- طباعة **رقمية**')).toBe('<h3 class="rt-title">خدماتنا</h3><ul><li>طباعة <strong>رقمية</strong></li></ul>');
  });
  it('plain reading drops the marks', () => {
    expect(richPlain('## Title\n- **one** [two](https://a.b)')).toBe('Title\n\none two');
  });
});

describe('large editor buttons', () => {
  it('bold wraps and unwraps the selection', () => {
    const r = toggleWrap('make this bold', 5, 9, '**');
    expect(r.value).toBe('make **this** bold');
    expect(r.value.slice(r.a, r.b)).toBe('this');
    const back = toggleWrap(r.value, r.a, r.b, '**');
    expect(back.value).toBe('make this bold');
  });
  it('bold keeps spaces outside the marks, and inserts a word when nothing is selected', () => {
    expect(toggleWrap('a word here', 1, 7, '**').value).toBe('a **word** here');
    const r = toggleWrap('ab', 1, 1, '**');
    expect(r.value).toBe('a**text**b'); expect(r.value.slice(r.a, r.b)).toBe('text');
  });
  it('line marks: bullets, numbers, titles, toggled off on a second press', () => {
    const v = 'One\nTwo\nThree';
    const ul = toggleLines(v, 0, v.length, 'ul'); expect(ul.value).toBe('- One\n- Two\n- Three');
    expect(toggleLines(ul.value, 0, ul.value.length, 'ul').value).toBe(v);
    expect(toggleLines(ul.value, 0, ul.value.length, 'ol').value).toBe('1. One\n2. Two\n3. Three');
    expect(toggleLines('Intro\nHeading', 7, 7, 'title').value).toBe('Intro\n## Heading');
    expect(toggleLines('## Heading', 3, 3, 'sub').value).toBe('### Heading');
    expect(toggleLines('> a\n- b', 0, 7, 'p').value).toBe('a\nb');
  });
  it('links get https and the selected words', () => {
    expect(addLink('see our site', 4, 12, 'dorma.ae').value).toBe('see [our site](https://dorma.ae)');
    expect(addLink('x', 1, 1, 'http://a.b').value).toBe('x[a.b](https://a.b)');
  });
  it('clear takes every mark away', () => {
    expect(clearMarks('## **Hi**\n- [a](https://b.c)', 0, 0).value).toBe('Hi\na');
  });
  it('knows what the caret sits in', () => {
    const m = marksAt('- some **bold** words', 11);
    expect(m.ul).toBe(true); expect(m.bold).toBe(true);
  });
});
