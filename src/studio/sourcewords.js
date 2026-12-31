/* The value of a look setting in plain words (settingsource.js rows): used by "Where each setting comes from" in Edit on
   page (sourcepanel.js) and by debug mode (debugsite.js). No DOM, and nothing of the studio's own screens. */
import { OPT } from './data';
import { widthLabel } from './sectionwidth';
import { specialWords } from './settingsource';

export const hexOk = (v) => typeof v === 'string' && /^#[\da-f]{3,8}$/i.test(v);
/** A value in words (a colour stays its code: draw a swatch beside it). */
export function valueWords(r, v) {
  if (v === undefined) return r.how === 'rhythm' ? 'Off' : r.how === 'look' ? 'Natural photo' : r.how === 'level' ? 'Standard' : r.how === 'backdrop' || r.how === 'theme' ? 'None' : 'As designed';
  if (r.how === 'color') return hexOk(v) ? v : 'As designed';
  const special = specialWords(r, v); if (special) return special;
  if (r.how === 'opt') {
    if (v === 'none' && !(OPT[r.opts] || []).some((o) => o[0] === 'none')) return 'Off here';
    if (r.opts === 'secWidths') return widthLabel(v);
    const o = (OPT[r.opts] || []).find((x) => String(x[0]) === String(v)); return o ? o[1] : String(v);
  }
  return String(v);
}
