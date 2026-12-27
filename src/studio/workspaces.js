/* ================= WORKSPACES =================
   Quick mode (phonenav.js) and the studio sidebar can show one workspace at a time: the tiles and the tabs for one
   kind of work (Design, Content, Creative, Marketing, Sales, Site), so a person sees only what that job needs.
   "Everything" shows every area, as before. The choice is per person and kept in this browser only.
   Pure: no DOM, so tests/workspaces.test.ts can check it. */
import { TILES, MAX_TILES } from './quickmodel';

/** id, name, one line on what it is for, its tiles (Quick mode, in order) and its tabs (sidebar, in order). */
export const WORKSPACES = [
  { id: 'design', label: 'Design', say: 'Colours, text, buttons, pictures, motion and the logo.',
    tiles: ['styles', 'colours', 'textLook', 'buttonsLook', 'picturesLook', 'motionLook', 'logo', 'editPage'],
    panels: ['style', 'davinci', 'theme', 'text', 'iconLook', 'layout', 'cards', 'buttons', 'pictures', 'carousels', 'headerMenu', 'logo', 'bottomBar', 'waButton', 'motion', 'studioOpts', 'blockLib', 'icons'] },
  { id: 'content', label: 'Content', say: 'Pages, services, news, products and the words on them.',
    tiles: ['editPage', 'addNews', 'services', 'heroSlides', 'products', 'popups', 'translations', 'siteMap'],
    panels: ['outline', 'connections', 'site', 'branches', 'seo', 'pages', 'categories', 'needs', 'blog', 'shop', 'printForms', 'catalogues', 'modals', 'flows', 'import', 'ai', 'svcRefs', 'glossary', 'replace', 'langcheck', 'aiArchive'] },
  { id: 'creative', label: 'Creative', say: 'Pictures, videos, mockups and ready-made designs.',
    tiles: ['addPhotos', 'library', 'stock', 'mockupsTile', 'videoTemplates', 'videoMaker', 'postPictures', 'blocks'],
    panels: ['media', 'missing', 'stock', 'mockups', 'icons', 'blockLib', 'davinci', 'socialTemplates', 'socialVideo', 'socialImage', 'socialSaved'] },
  { id: 'marketing', label: 'Marketing', say: 'Social posts, the posting calendar, news and Google.',
    tiles: ['oneClick', 'campaignTile', 'campaignResultsTile', 'socialPost', 'carouselPosts', 'calendar', 'addNews', 'videoTemplates'],
    panels: ['socialQuick', 'campaigns', 'campaignResults', 'social', 'carouselLib', 'socialCarousel', 'socialCal', 'socialTemplates', 'socialVideo', 'socialImage', 'socialSaved', 'socialSet', 'blog', 'seo', 'catalogues'] },
  { id: 'sales', label: 'Sales', say: 'Messages, clients, presentations, price requests and wish lists.',
    tiles: ['pipelineTile', 'messages', 'clients', 'presentations', 'priceRequests', 'wishLists', 'catalogues', 'products'],
    panels: ['pipeline', 'inbox', 'clients', 'proposals', 'portfolio', 'rfq', 'wishlists', 'catalogues', 'shop', 'printForms', 'printCosts', 'inboxSet', 'rfqSet'] },
  { id: 'site', label: 'Site', say: 'Brand, health, backups, Google, other sites and the team.',
    tiles: ['health', 'backups', 'brand', 'seoTile', 'siteMap', 'translations', 'otherSites', 'team'],
    panels: ['site', 'branches', 'health', 'seo', 'backups', 'studioOpts', 'sites', 'deliver', 'team', 'roles', 'changelog', 'outline', 'connections'] }
];
const tileById = (id) => TILES.find((t) => t.id === id);

/** The workspace with this id, or null for "Everything" (also for an unknown id). */
export const workspaceOf = (id) => WORKSPACES.find((w) => w.id === id) || null;

/** The tiles of a workspace the person may open, in order, at most MAX_TILES. */
export function workspaceTiles(id, allowed = (_panel) => true) {
  const w = workspaceOf(id); if (!w) return [];
  const out = [];
  w.tiles.forEach((tid) => { const t = tileById(tid); if (t && allowed(t.panel) && out.length < MAX_TILES && !out.includes(t)) out.push(t); });
  return out;
}
/** The tabs of a workspace the person may open, in order (none for "Everything"). */
export function workspacePanels(id, allowed = (_panel) => true) {
  const w = workspaceOf(id); if (!w) return [];
  return [...new Set(w.panels)].filter((k) => allowed(k));
}
/**
 * The sidebar for a workspace: every area (group) that holds one of its tabs, with only those tabs, in the workspace's
 * order. "Everything" (or an unknown id) gives the groups back as they are. The tab that is open now always stays,
 * so nobody is left on a tab the sidebar no longer shows.
 * @param {[string,string,string,string[]][]} groups [key, label, icon, tabs]
 */
export function groupsForWorkspace(groups, id, current = '') {
  const w = workspaceOf(id); if (!w) return groups;
  const order = (k) => { const i = w.panels.indexOf(k); return i < 0 ? 999 : i; };
  return groups.map((g) => [g[0], g[1], g[2], g[3].filter((k) => w.panels.includes(k) || k === current).sort((a, b) => order(a) - order(b))])
    .filter((g) => g[3].length)
    .sort((a, b) => order(a[3][0]) - order(b[3][0]));
}
/** The workspace a tab belongs to first (for "You are in …"), or null. */
export const workspaceForPanel = (k) => WORKSPACES.find((w) => w.panels.includes(k)) || null;
