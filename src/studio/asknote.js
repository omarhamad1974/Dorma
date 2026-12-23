/* ================= "ASK ABOUT THIS" (pure) =================
   The size or paper a visitor picked goes with them: written into a WhatsApp message or an email subject here, or into
   the project brief form's notes (asksite.js). Tested in tests/asknote.test.ts. */
const str = (v) => String(v ?? '').trim();

/** The action with the note added to its message (WhatsApp, email). Other actions come back unchanged. */
export function withNote(action, note) {
  const n = str(note);
  if (!action || !n || (action.type !== 'whatsapp' && action.type !== 'email')) return action;
  const m = str(action.message);
  return { ...action, message: m ? m + (action.type === 'email' ? ' - ' : '\n') + n : n };
}
/** Does this action open a page or pop-up that may hold a brief form? Only then is the pick kept for it. */
export const opensForm = (action) => !!action && (action.type === 'page' || action.type === 'modal');
