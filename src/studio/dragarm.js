/* Tap-to-move for every drag list in the studio (sections, slides, items, pages, categories).
   On touch screens a card can only be dragged after its grip has been tapped once, the same way sliders
   must be tapped before they move. So scrolling past a list never moves anything by accident.
   The tapped card stays ready (highlighted, with a "Drag to move" note) until it is dropped, you tap
   somewhere else, tap its grip again, or leave it for a while. With a mouse, dragging works straight away. */
import Sortable from 'sortablejs';

const ARM = "drag-on";
const coarse = () => typeof matchMedia === "function" && matchMedia("(pointer:coarse)").matches;
let armed = null, idle = 0;

export function disarm(){ clearTimeout(idle); if (armed){ armed.classList.remove(ARM); } armed = null; }
function poke(){ clearTimeout(idle); idle = setTimeout(disarm, 15000); }
function arm(item){ disarm(); armed = item; item.classList.add(ARM); poke(); }

if (typeof document !== "undefined") document.addEventListener("pointerdown", e => { if (armed && !armed.contains(e.target)) disarm(); }, true);

/** Sortable.create with tap-to-arm on touch screens. Same options as Sortable; `handle` and `draggable` are required. */
export function armedSortable(list, opts){
  const { handle, draggable } = opts;
  /* a tap on a grip arms (or disarms) that card; the click stays inside this list so nested lists arm only their own cards */
  list.addEventListener("click", e => {
    if (!coarse()) return;
    const g = e.target.closest && e.target.closest(handle); if (!g || !list.contains(g)) return;
    const it = g.closest(draggable); if (!it || it.parentNode !== list) return;
    e.preventDefault(); e.stopPropagation();
    if (it === armed) disarm(); else arm(it);
  });
  return Sortable.create(list, { ...opts,
    /* touching an unarmed card's grip does nothing, so the page scrolls as usual */
    filter: (e, item) => coarse() && !!item && !item.classList.contains(ARM),
    preventOnFilter: false,
    onStart(e){ poke(); opts.onStart && opts.onStart(e); },
    onEnd(e){ disarm(); opts.onEnd && opts.onEnd(e); } });
}
