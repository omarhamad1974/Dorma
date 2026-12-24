/* ================= EDIT ON PAGE · THE PANEL ON A PHONE =================
   On a phone the panel sits over the lower part of the preview, in one of three heights:
   small (only its title bar, so the page is free to scroll), half (the usual one) and tall (nearly the whole screen).
   Its handle is dragged up or down, or tapped, to change height. Styles: pagetools.css (.pe-sheet). */

export const SHEET_SIZES = ['small', 'half', 'tall'];
/** Room left above a tall panel: the preview's own bar stays in reach. */
const TOP_ROOM = 56;

/** The height the panel settles at when it is let go at h pixels on a screen vh pixels high. */
export function snapSheet(h, vh) {
  if (!(vh > 0)) return 'half';
  const part = h / vh;
  return part < 0.3 ? 'small' : part > 0.66 ? 'tall' : 'half';
}
/** What a tap on the handle does: small opens, anything else gets out of the way. */
export const tapSheet = (size) => (size === 'small' ? 'half' : 'small');

/**
 * Gives a panel its handle and heights.
 * @param {HTMLElement} panel the panel; its first child is the title bar
 * @param {{ size: () => string, onSize: (s: string) => void, onMoved: () => void }} o onMoved: the panel's height changed
 * @returns {{ set(size: string): void, stop(): void }}
 */
export function mountSheet(panel, { size, onSize, onMoved }) {
  const head = panel.firstElementChild;
  const grab = document.createElement('button');
  grab.type = 'button'; grab.className = 'pe-grab'; grab.innerHTML = '<i aria-hidden="true"></i>';
  head.prepend(grab);
  const set = (s) => {
    const v = SHEET_SIZES.includes(s) ? s : 'half';
    panel.dataset.size = v; panel.style.height = '';
    grab.setAttribute('aria-expanded', String(v !== 'small'));
    grab.title = v === 'small' ? 'Open the panel (or drag it up)' : 'Make the panel small to see the page (or drag it)';
    grab.setAttribute('aria-label', grab.title);
    if (v === 'small') panel.scrollTop = 0;
    onSize(v);
  };
  /* The whole title bar drags, except its buttons; a tap on it counts too */
  let start = null, dragged = false;
  head.addEventListener('pointerdown', (e) => {
    if (!panel.classList.contains('pe-sheet') || e.button !== 0 || (e.target.closest('button') && !e.target.closest('.pe-grab'))) return;
    start = { y: e.clientY, h: panel.getBoundingClientRect().height }; dragged = false;
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dy = start.y - e.clientY; if (!dragged && Math.abs(dy) < 6) return;
    if (!dragged) { dragged = true; panel.classList.add('is-dragging'); }
    panel.style.height = Math.max(64, Math.min(innerHeight - TOP_ROOM, start.h + dy)) + 'px';
  });
  const end = (e) => {
    if (!start) return;
    const was = start; start = null; panel.classList.remove('is-dragging');
    if (dragged) set(snapSheet(was.h + was.y - e.clientY, innerHeight));
  };
  head.addEventListener('pointerup', end); head.addEventListener('pointercancel', end);
  /* On click, not on pointerup: the panel would already be gone from under the finger and the click would land on the page below */
  head.addEventListener('click', (e) => {
    if (!panel.classList.contains('pe-sheet') || (e.target.closest('button') && !e.target.closest('.pe-grab'))) return;
    if (dragged) { dragged = false; return; }
    set(tapSheet(size()));
  });
  let t = 0;
  const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (panel.isConnected && !start) onMoved(); }, 120); });
  ro.observe(panel);
  set(size());
  return { set, stop() { clearTimeout(t); ro.disconnect(); } };
}
