import { describe, it, expect } from 'vitest';
import { stepsFor, PLAN_STEPS } from '../src/studio/pageplan';
import { READY_PAGES } from '../src/studio/readypages';
import { siteDefaultFor, isSiteDefault, styleColours, STYLES } from '../src/studio/stylekit';

describe('Plan a page with me: standard pages', () => {
  it('a made-to-measure page keeps all six questions', () => { expect(stepsFor('')).toEqual(PLAN_STEPS); expect(PLAN_STEPS).toHaveLength(6); });
  it('a ready page asks only for the page and its look', () => { expect(stepsFor('faq')).toEqual(['What is this page?', 'Which look?']); });
  it('there are 9 ready pages to offer', () => { expect(READY_PAGES).toHaveLength(9); });
});
describe('Site default colours and title font', () => {
  it('every style can take the site default in one press', () => {
    STYLES.forEach((st) => {
      const theme: any = { accent: '#ff0000', ink: '#101010', panel: '#202020', [st.id]: { pop: '#123456', paper: '#abcdef', deep: '#111111', ground: '#222222', extra: '#333333', font: '' } };
      expect(isSiteDefault(theme, st.id)).toBe(false);
      siteDefaultFor(theme, st.id);
      expect(isSiteDefault(theme, st.id)).toBe(true);
      expect(theme[st.id]).toEqual({ site: true, font: 'site' });
      expect(styleColours(theme, st.id).pop).toBe('#ff0000');
    });
  });
  it('works when the style has no settings yet', () => { const t: any = {}; siteDefaultFor(t, 'press'); expect(t.press).toEqual({ site: true, font: 'site' }); });
});
