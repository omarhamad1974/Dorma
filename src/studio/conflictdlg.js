/* ================= STUDIO › "THIS DRAFT WAS CHANGED ON ANOTHER DEVICE" =================
   Shown when a save or Publish was held back because the draft in the database is newer than the one this
   studio loaded (rules in draftsync.js, saving in store.ts). Nothing is lost whichever is chosen:
   - Load their version: this studio's unsaved changes stay in this browser as a safety copy.
   - Keep mine: replaces the other copy, which is first saved as a version in Site care → Backups and versions.
   - Download mine: a file with this studio's copy, to keep before choosing.
   Esc or "Not now" keeps everything as it is; saving and Publish stay on hold until a choice is made. */
import { h, plain } from './core';
import { Store, useTheirDraft, keepMyDraft, startFresh } from './store';
import { reloadFresh } from './studiofresh';
import { whenText, LOOP_MSG } from './draftsync';
import { clashText } from './draftmerge';
import { askConfirm } from './confirmdlg';

/** @param {{ done: (message: string) => void }} o done runs after a choice was made, with a line to show */
let shownFor = null;
export function askDraftConflict({ done }) {
  const c = Store.conflict, when = c && c.at ? whenText(c.at) : '';
  /* the same question is not asked again while it is already on screen (a second copy would reset the buttons mid-save) */
  const key = c ? c.rev + '|' + c.at : '';
  if (shownFor !== null && shownFor === key && document.querySelector('.cdlg-conflict')) return;
  shownFor = key;
  const forget = () => { shownFor = null; };
  const busy = (b, on) => { b.disabled = on; };
  let close = () => {};
  const mine = h('button', { class: 'btn', type: 'button', text: 'Keep mine and replace theirs', title: 'Their copy is saved as a version first, so it can be restored',
    onclick: async () => { busy(mine, true); const ok = await keepMyDraft(); if (ok) { forget(); close(); done('Kept your copy. The other copy is saved under Backups and versions.'); } else { busy(mine, false); } } });
  const fresh = h('button', { class: 'btn primary', type: 'button', text: 'Start fresh from the latest', title: 'Drops what is waiting in this window (kept as a copy in this browser), loads the latest saved draft and reloads the studio',
    onclick: async () => { busy(fresh, true); const ok = await startFresh(); if (ok) { forget(); close(); await reloadFresh(); } else { busy(fresh, false); done('Could not reach the saved draft. Check the connection and try again.'); } } });
  const file = h('button', { class: 'btn', type: 'button', text: 'Download mine first', title: 'A file with the changes in this window',
    onclick: () => {
      const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(Store.draft, null, 2)], { type: 'application/json' })), download: 'my-draft-' + (plain(Store.draft && Store.draft.site && Store.draft.site.brand) || 'site').toString().toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.json' });
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    } });
  close = askConfirm({
    title: 'Changed on another device',
    msg: (Store.loop ? LOOP_MSG + '\n' : '') + 'The draft was changed from another device' + (when ? ' at ' + when : '') + ' after this window opened it. Saving and Publish are on hold so nothing is overwritten by mistake.'
      + (Store.clashes && Store.clashes.length ? '\nYou both changed the same thing: ' + Store.clashes.slice(0, 3).map(clashText).join('; ') + (Store.clashes.length > 3 ? ' and ' + (Store.clashes.length - 3) + ' more' : '') + '. Changes to different things are combined by themselves.' : ''),
    yesLabel: 'Load their version', noLabel: 'Not now',
    extra: h('div', { class: 'cdlg-conflict', style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' }, fresh, mine, file),
    no: forget,
    yes: async () => { if (await useTheirDraft()) { forget(); done('Loaded the newer draft. Your unsaved changes are kept as a copy in this browser.'); } else return false; },
  });
}
