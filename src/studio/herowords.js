/* ================= HERO CAROUSEL · WHERE THE WORDS SIT =================
   Text position of the subtitle, title and paragraph, and of the flow under them: Start (the side reading starts from,
   as designed), Centre or End; and how high they sit (Bottom as designed, Middle, Top). The carousel sets both; a slide can choose its own. An empty flow choice follows the words,
   so centring the text centres the flow too. Pure; drawn in site.js, styles in herowords.css. tests/herowords.test.ts. */
export const WORD_PLACES = [['start', 'Start (left in English, right in Arabic)'], ['center', 'Centre'], ['end', 'End (right in English, left in Arabic)']];
export const WORD_HEIGHTS = [['bottom', 'Bottom of the picture'], ['middle', 'Middle (centred vertically)'], ['top', 'Top, under the header']];
const up = (v) => (WORD_HEIGHTS.some((p) => p[0] === v) ? v : '');
export const FLOW_PLACES = [['under', 'Under the text'], ['after', 'Beside the text, after it (two columns)'], ['before', 'Beside the text, before it (two columns)']];
const by = (v) => (FLOW_PLACES.some((p) => p[0] === v) ? v : '');
const ok = (v) => (WORD_PLACES.some((p) => p[0] === v) ? v : '');
/** @returns {{ words: string, flow: string, height: string, beside: string }} words and flow: start | center | end; height: bottom | middle | top;
    beside: '' (the flow under the words) | after | before. Beside needs both words and a flow on the slide, and the picture behind them. */
export function slidePlaces(sec, slide, { hasFlow = true, hasWords = true } = {}) {
  const s = sec || {}, x = slide || {}, words = ok(x.wordsAlign) || ok(s.wordsAlign) || 'start';
  return { words, flow: ok(x.flowAlign) || ok(s.flowAlign) || words, height: up(x.wordsHeight) || up(s.wordsHeight) || 'bottom',
    beside: hasFlow && hasWords && s.layout !== 'side' && (by(x.flowPlace) || by(s.flowPlace) || 'under') !== 'under' ? by(x.flowPlace) || by(s.flowPlace) : '' };
}
/** Is this slide's title hidden? (Its words stay saved, and screen readers still get them.) */
export const titleHidden = (sec, slide) => !!((sec && sec.hideSlideTitle) || (slide && slide.hideTitle));
/** The carousel settings shown together in the studio's "Words on the slides" card. */
export const WORD_KEYS_CAROUSEL = ['wordsAlign', 'flowPlace', 'flowAlign', 'wordsHeight', 'hideSlideTitle', 'hideSlideSub', 'hideSlideText'];
