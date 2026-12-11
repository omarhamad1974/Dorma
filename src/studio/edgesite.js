/* ================= SECTION EDGE SHAPES ON THE SITE =================
   Cuts each page section along its top and bottom edge shape (edges.js) with a CSS mask, and slides it over its
   neighbour by the edge height, so what shows past the cut is the neighbour itself (its colour, picture or effect).
   The section gets the same extra room inside so its words never sit in the cut. A CMYK stripe edge adds three
   coloured bands along the cut. Arabic mirrors every shape. Settings: Design → Spacing and layout → Section edges,
   and Pages → section → More options → Edge shapes. */
import { pageEdges, edgeMask, stripeSvg } from './edges';

const CLS = ['edged', 'edge-t', 'edge-b', 'over-t', 'over-b'];
/**
 * @param {object} cfg settings
 * @param {{ sec: object, el: HTMLElement }[]} list the page's sections in order, with their elements
 * @param {{ rtl?: boolean }} o
 */
export function applyEdges(cfg, list, { rtl = false } = {}) {
  const E = pageEdges(cfg, list.map((x) => x.sec), { rtl });
  /* Stacking: a section with a bottom edge sits above the one after it (each lower section one step lower), and a
     section with a top edge sits above the one before it. */
  let prevZ = 0;
  list.forEach(({ el }, i) => {
    if (!el) return;
    const e = E[i], st = el.style;
    const z = e.overTop ? prevZ + 1 : 2 * (list.length - i) + 1; prevZ = z;
    st.removeProperty('z-index');
    el.classList.remove(...CLS); el.querySelectorAll(':scope > .edge-stripes').forEach((n) => n.remove());
    if (e.top === 'none' && e.bottom === 'none') return;
    el.classList.add('edged'); st.zIndex = String(z);
    el.classList.toggle('edge-t', e.top !== 'none'); el.classList.toggle('edge-b', e.bottom !== 'none');
    el.classList.toggle('over-t', e.overTop); el.classList.toggle('over-b', e.overBottom);
    st.setProperty('--eh-px', e.size + 'px'); st.setProperty('--eh-ph', String(e.phone));
    const img = [], pos = [], size = [];
    if (e.top !== 'none') { img.push(edgeMask(e.top, 'top', e.mirror)); pos.push('0 0'); size.push('100% var(--eh-t)'); }
    img.push('linear-gradient(#000,#000)'); pos.push('0 calc(var(--eh-t) - 1px)'); size.push('100% calc(100% - var(--eh-t) - var(--eh-b) + 2px)');
    if (e.bottom !== 'none') { img.push(edgeMask(e.bottom, 'bottom', e.mirror)); pos.push('0 100%'); size.push('100% var(--eh-b)'); }
    ['', '-webkit-'].forEach((p) => {
      st.setProperty(p + 'mask-image', img.join(','));
      st.setProperty(p + 'mask-position', pos.join(','));
      st.setProperty(p + 'mask-size', size.join(','));
      st.setProperty(p + 'mask-repeat', 'no-repeat');
    });
    [['top', e.top], ['bottom', e.bottom]].forEach(([side, kind]) => {
      const svg = stripeSvg(kind, side, e.mirror, e.stripes); if (!svg) return;
      const box = document.createElement('div'); box.className = 'edge-stripes es-' + side; box.setAttribute('aria-hidden', 'true'); box.innerHTML = svg; el.append(box);
    });
  });
}
