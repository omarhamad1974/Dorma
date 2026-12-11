/* ================= FULL-SCREEN PHOTO VIEWER (PhotoSwipe) · SITE =================
   Design → Pictures → Enlarged photos (cfg.motion.viewer, viewerBg, viewerAlpha, viewerCount, viewerZoom).
   Photo grids and 3D sliders open their pictures here: swipe, pinch or double-tap to zoom, arrow keys, Escape, captions,
   "3 / 12". PhotoSwipe loads the first time a visitor enlarges a photo. Videos and generated scenes are not photos,
   so a set that holds them opens in the simple viewer instead (blocksite.js openLightbox).
   Rules: motionlibs.js viewerFor, viewerItems. */
import { viewerFor, viewerItems } from './motionlibs';
import { ui, reduce } from './core';
import './viewer.css';

let lib = null;
const load = () => lib || (lib = Promise.all([import('photoswipe'), import('photoswipe/style.css')]).then(([m]) => m.default));

const size = (it) => new Promise((res) => { if (it.known) { res(it); return; } const im = new Image(); im.decoding = 'async';
  im.onload = () => { if (im.naturalWidth) { it.width = im.naturalWidth; it.height = im.naturalHeight; it.known = true; } res(it); }; im.onerror = () => res(it); im.src = it.src; });

/** Can PhotoSwipe show this set? (only pictures, and the setting is on) */
export function viewerWanted(cfg, list) { return viewerFor(cfg).kind === 'zoom' && Array.isArray(list) && list.length > 0 && list.every((p) => p && p.src && (p.type || 'image') === 'image'); }

/** Opens the viewer at list[start]. list: [{src, w, h, alt, caption}]. Returns false when it could not open. */
export async function openViewer(cfg, list, start = 0) {
  const V = viewerFor(cfg), items = viewerItems(list);
  if (!items.length) return false;
  let PhotoSwipe;
  try { [PhotoSwipe] = await Promise.all([load(), Promise.race([size(items[start] || items[0]), new Promise((r) => setTimeout(r, 1200))])]); }
  catch (e) { console.warn('Photo viewer could not load', e); return false; }
  const rtl = document.documentElement.dir === 'rtl';
  const pswp = new PhotoSwipe({
    dataSource: items, index: Math.max(0, Math.min(items.length - 1, start)),
    bgOpacity: V.alpha, counter: V.count && items.length > 1, loop: items.length > 2, wheelToZoom: true,
    secondaryZoomLevel: V.zoom, maxZoomLevel: Math.max(V.zoom, 4), showHideAnimationType: reduce ? 'none' : 'fade', showAnimationDuration: 300, hideAnimationDuration: 250,
    closeTitle: ui('Close'), zoomTitle: ui('Zoom'), arrowPrevTitle: ui('Previous'), arrowNextTitle: ui('Next'), errorMsg: ui('This picture could not be loaded.'),
    mainClass: 'dorma-pswp' + (rtl ? ' is-rtl' : '')
  });
  pswp.on('uiRegister', () => {
    pswp.ui.registerElement({ name: 'caption', order: 9, isButton: false, appendTo: 'root', html: '',
      onInit: (el) => { el.className = 'pswp__caption mono'; const set = () => { const it = pswp.currSlide && pswp.currSlide.data; el.textContent = (it && it.caption) || ''; el.hidden = !el.textContent; }; pswp.on('change', set); set(); } });
  });
  pswp.on('afterInit', () => { if (pswp.element) pswp.element.style.setProperty('--pswp-bg', V.bg); });
  pswp.on('beforeOpen', () => document.documentElement.classList.add('pswp-open'));
  pswp.on('destroy', () => document.documentElement.classList.remove('pswp-open'));
  pswp.init();
  // Pictures without a saved size: find it, then redraw that slide sharp and in its real shape.
  items.forEach((it, i) => { if (!it.known) size(it).then(() => { try { if (pswp && !pswp.isDestroying) pswp.refreshSlideContent(i); } catch (e) { /* closed */ } }); });
  return true;
}
