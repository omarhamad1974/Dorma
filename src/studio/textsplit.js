/* ================= PARAGRAPHS ARRIVE LINE BY LINE OR WORD BY WORD (GSAP SplitText) · SITE =================
   Design → Motion → Titles → "Paragraphs arrive" (cfg.motion.textIn: none | lines | words). Off by default.
   Only paragraphs below the first screen, outside heroes, flows and pop-ups. The split follows the browser's own line
   wrapping and is redone when the screen size or fonts change. Arabic is split into lines or words, never letters.
   Screen readers read the paragraph as it is. Rules: motionlibs.js textInMode. */
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { textInMode } from './motionlibs';

let ready = false;
const SEL = 'section .lede, section .rich p, section .prose p, section .bk-cb p, section .ms-head .lede';
const SKIP = '.hc,.hs,.flow,.flow-under,.bn-in,#modalRoot,[data-no-split]';

/** Splits and animates the paragraphs of a freshly drawn page. Returns a function that undoes it. */
export function paragraphsIn(cfg, main, ST, { reduce = false } = {}) {
  const mode = textInMode(cfg);
  if (mode === 'none' || reduce || !ST || !main) return () => {};
  if (!ready) { gsap.registerPlugin(SplitText); ready = true; }
  const splits = [];
  main.querySelectorAll(SEL).forEach((p) => {
    if (p.closest(SKIP) || !p.textContent.trim() || p.dataset.split) return;
    if (p.getBoundingClientRect().top < innerHeight * 0.9) return; // already on screen: leave it whole
    p.dataset.split = mode;
    const st = SplitText.create(p, {
      type: mode === 'lines' ? 'lines' : 'words,lines', mask: mode === 'lines' ? 'lines' : undefined, autoSplit: true, aria: 'auto',
      onSplit(self) {
        return mode === 'lines'
          ? gsap.from(self.lines, { yPercent: 105, duration: 0.9, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger: p, start: 'top 90%', once: true } })
          : gsap.from(self.words, { autoAlpha: 0, y: 10, duration: 0.6, ease: 'power2.out', stagger: Math.max(0.012, Math.min(0.05, 1.4 / Math.max(1, self.words.length))), scrollTrigger: { trigger: p, start: 'top 90%', once: true } });
      }
    });
    splits.push(st);
  });
  return () => splits.forEach((s) => { try { s.revert(); } catch (e) { /* gone */ } });
}
