import { describe, expect, it } from 'vitest';
import { footTone } from '../src/studio/stylekit';

describe('footer logo tone', () => {
  const theme = { ink: '#002a52' };
  it('follows the light or dark mode on a page with no style', () => {
    expect(footTone(theme, '', true)).toBe('light');
    expect(footTone(theme, '', false)).toBe('dark');
  });
  it('takes the dark-page logo in light mode where the style keeps a dark foot', () => {
    for (const id of ['press', 'street']) expect(footTone(theme, id, true)).toBe('dark');
  });
  it('takes the light-page logo when the style\'s own dark colour is pale', () => {
    expect(footTone({ ...theme, press: { deep: '#f4f6fb' } }, 'press', false)).toBe('light');
  });
});
