/* ================= WHATSAPP ICON ON BUTTONS (pure) =================
   Every button that opens a WhatsApp chat shows the WhatsApp logo beside its words, so visitors know where it goes.
   Studio → Design → Cards and buttons → Buttons (cfg.motion.deco.waIcon): '' = on, in the button's own colour; 'green' = on, WhatsApp green;
   'off' = no icon. A flow item with an icon of its own keeps it. Styled in wabutton.css (.wa-bi). */
import { WA_LOGO } from './wabutton';

const WA_LINK = /^(https?:\/\/)?((www|api|web|chat)\.)?(wa\.me|whatsapp\.com)([/?#]|$)/i;

/** True when an action opens WhatsApp: the WhatsApp action, or a link to wa.me / whatsapp.com. */
export function opensWhatsApp(action) {
  if (!action) return false;
  if (action.type === 'whatsapp') return true;
  return action.type === 'url' && WA_LINK.test(String(action.target || '').trim());
}
/** 'off', 'green' or '' (the button's own colour). */
export function waIconMode(cfg) {
  const v = cfg && cfg.motion && cfg.motion.deco && cfg.motion.deco.waIcon;
  return v === 'off' || v === 'green' ? v : '';
}
/** The icon's markup for a button with this action, or '' when it needs none. Goes before the button's words. */
export function waIcon(cfg, action) {
  const mode = waIconMode(cfg);
  if (mode === 'off' || !opensWhatsApp(action)) return '';
  return '<span class="wa-bi' + (mode === 'green' ? ' wa-green' : '') + '" aria-hidden="true">' + WA_LOGO + '</span>';
}
