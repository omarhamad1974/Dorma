/* ================= SECTION BACKGROUNDS (site) =================
   Puts each section's backdrop (backdrops.js) on a still layer behind its content: class `has-bd` and CSS variables
   read by the BACKDROPS block in backdrops.css. */
import { backdropFor, backdropCss, backdropOpacity } from './backdrops';
import './backdrops.css';

/** One section element. */
export function applyBackdrop(cfg, sec, el, page, { rtl = false } = {}) {
  const { bd } = backdropFor(cfg, sec, page);
  const css = bd && backdropCss(bd);
  if (!css) return false;
  el.classList.add('has-bd');
  const set = (k, v) => el.style.setProperty(k, v);
  set('--bd-img', rtl && css.rtlImage ? css.rtlImage : css.image);
  set('--bd-size', css.size); set('--bd-pos', css.position); set('--bd-rep', css.repeat);
  set('--bd-blend', css.blend || 'normal'); set('--bd-op', String(backdropOpacity(bd)));
  const mask = rtl && css.rtlMask ? css.rtlMask : css.mask;
  if (mask) set('--bd-mask', mask);
  return true;
}
/** Every built section of a page: [{ sec, el }]. */
export function applyBackdrops(cfg, built, page, o) { (built || []).forEach(({ sec, el }) => applyBackdrop(cfg, sec, el, page, o)); }
