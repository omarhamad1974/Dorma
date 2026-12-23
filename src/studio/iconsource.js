/* ================= WHERE AN ICON'S COLOUR COMES FROM =================
   Edit on page: tap an icon in the preview and the panel shows the one setting that colours it, and every setting
   below it that it overrides ("Colour comes from …"). Used for row, card and title icons and flow buttons.
   Order, first set wins (the same order the site uses):
     the service the item opens (Pages and content → Services) · the item's own colour · the section's item icon colour ·
     the global item icon colour (Global style → Headings, icons and cards) · the section's icon colour ·
     the global icon colour (Global style → Text and icons) · the accent colour.
   Pure: no DOM, no imports from the studio. Tested in tests/iconsource.test.ts. */
import { serviceIndex, serviceForAction, serviceLookSettings, serviceRecords, ITEM_ICON_KEYS } from './servicelook';

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const hexOk = (c) => typeof c === 'string' && /^#[\da-f]{3,8}$/i.test(c);
const HEAD = ['headIcon', 'headIconColor'], PLAIN = ['icon', 'iconColor'];
const actOf = (it) => (it && isObj(it.action) && it.action.target ? it.action : it && isObj(it.more) && isObj(it.more.action) ? it.more.action : null);

/** Which keys hold the icon and its colour on an item of this section type. */
export function itemIconKeys(sec, item) {
  const k = sec && ITEM_ICON_KEYS[sec.type];
  if (k) return k;
  if (sec && sec.type === 'services') return PLAIN;
  return item && ('headIcon' in item || 'headIconColor' in item) ? HEAD : PLAIN;
}

/**
 * Where the colour of one icon comes from.
 * @param {object} cfg the site settings (draft)
 * @param {{ sec?: object, item?: object, flowItem?: object, flow?: object }} at what was tapped: a section (its title icon), an item in it, or a flow button
 * @returns {{ kind: 'service'|'item'|'section'|'flow', service: object|null, page: object|null, obj: object, iconKey: string, colorKey: string,
 *   layers: { key: string, label: string, value: string, active: boolean }[] }}
 *   service: the page's service settings ({ on, icon, color }) when a service decides the icon; obj/iconKey/colorKey: the own setting otherwise.
 *   layers: every colour setting that can apply here, from the strongest; active marks the one that shows.
 */
export function iconSource(cfg, at = {}) {
  const T = (cfg && cfg.theme) || {}, G = (cfg && cfg.motion && cfg.motion.deco) || {}, S = serviceLookSettings(cfg);
  const sec = at.sec || null, item = at.item || null, flowItem = at.flowItem || null;
  const own = flowItem || item;
  const keys = flowItem ? PLAIN : item ? itemIconKeys(sec, item) : HEAD;
  const obj = own || sec || {};
  let page = null, service = null, name = '';
  if (own && !own.ownIcon && S.on && (flowItem ? S.flows : S.items)) {
    const svc = serviceForAction(serviceIndex(cfg), actOf(own));
    if (svc) { page = (cfg.pages || []).find((p) => p && p.id === svc.page) || null; service = svc.holder || null; name = svc.name || (page && page.title) || ''; }
  }
  const layers = [];
  const add = (key, label, value) => layers.push({ key, label, value: hexOk(value) ? value : '', active: false });
  if (service) add('service', 'This service (Pages and content → Services and categories)', service.color);
  if (own) add('own', flowItem ? 'This flow button' : 'This item', own[keys[1]]);
  if (item && sec) add('secItems', 'Item icons in this section', sec.itemIconColor);
  if (item) add('globalItems', 'Item icons on every list (Design → Text and icons → Icons)', G.itemIconColor);
  if (flowItem) {
    const f = at.flow, fc = f && isObj(f.custom) && f.custom.colors ? f.colors || {} : null;
    if (fc) add('flow', 'This flow\'s own colours (Flows)', fc.icon);
    add('flows', 'Only icons on flow buttons (Design → Text and icons → Icons)', T.flow && T.flow.icon);
  }
  if (!item && !flowItem && sec) add('sec', 'This section\'s title icon', sec.headIconColor);
  else if (sec) add('sec', 'Icons in this section', sec.headIconColor);
  if (!item && !flowItem) add('globalTitles', 'Only icons by titles (Design → Text and icons → Icons)', G.iconColor);
  add('global', 'Every icon (Design → Text and icons → Icons)', T.iconColor);
  add('accent', 'Accent colour', T.accent);
  const win = layers.find((l) => l.value); if (win) win.active = true;
  return { kind: service ? 'service' : flowItem ? 'flow' : item ? 'item' : 'section', service, page, name, obj, iconKey: keys[0], colorKey: keys[1], layers };
}

/** Give every service the same colour (empty = each follows the site icon colour). Returns how many changed. */
export function colourAllServices(cfg, color) {
  let n = 0;
  serviceRecords(cfg).forEach((r) => { if ((r.holder.color || '') !== (color || '')) { if (color) r.holder.color = color; else delete r.holder.color; n++; } });
  return n;
}
