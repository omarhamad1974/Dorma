/* ================= QUICK MODE · MODEL =================
   The tiles on the Quick mode screen (phonenav.js): the jobs people do most, one tap each.
   Each person chooses and orders their own tiles; they are kept in this browser only.
   A tile only shows when the person's role can open its tab. No DOM here, so it can be tested. */

/** Every tile that can be chosen: id, words on the tile, the tab it opens, an icon name and, for some, a job to do there
    or the first section of a type to open (first). */
export const TILES = [
  { id: 'editPage', label: 'Edit a page', panel: 'pages', icon: 'content' },
  { id: 'addNews', label: 'Add news', panel: 'blog', icon: 'plus', act: 'newPost' },
  { id: 'addPhotos', label: 'Add photos', panel: 'media', icon: 'upload' },
  { id: 'messages', label: 'Messages', panel: 'inbox', icon: 'inbox', badge: 'unread' },
  { id: 'clients', label: 'Clients and leads', panel: 'clients', icon: 'clients' },
  { id: 'presentations', label: 'Presentations', panel: 'proposals', icon: 'present', badge: 'newOpens' },
  { id: 'portfolio', label: 'Portfolio PDF', panel: 'portfolio', icon: 'present' },
  { id: 'priceRequests', label: 'Price requests', panel: 'rfq', icon: 'price', badge: 'rfq' },
  { id: 'socialPost', label: 'Social post', panel: 'social', icon: 'social' },
  { id: 'heroSlides', label: 'Hero slides', panel: 'pages', first: 'heroCarousel', icon: 'slides' },
  { id: 'products', label: 'Products', panel: 'shop', icon: 'shop' },
  { id: 'catalogues', label: 'Catalogues', panel: 'catalogues', icon: 'shop' },
  { id: 'news', label: 'News and articles', panel: 'blog', icon: 'news' },
  { id: 'siteMap', label: 'Site map', panel: 'outline', icon: 'outline' },
  { id: 'colours', label: 'Colours', panel: 'theme', icon: 'design' },
  { id: 'logo', label: 'Logo', panel: 'logo', icon: 'design' },
  { id: 'translations', label: 'Missing texts', panel: 'langcheck', icon: 'lang' },
  { id: 'calendar', label: 'Posting calendar', panel: 'socialCal', icon: 'clock' },
  { id: 'oneClick', label: 'One click social', panel: 'socialQuick', icon: 'social' },
  { id: 'wishLists', label: 'Wish lists', panel: 'wishlists', icon: 'clients', badge: 'wishes' },
  { id: 'health', label: 'Health check', panel: 'health', icon: 'care' },
  { id: 'backups', label: 'Backups', panel: 'backups', icon: 'care' },
  /* more jobs, used by the workspaces (workspaces.js) and open to Choose my tiles */
  { id: 'styles', label: 'Whole look', panel: 'style', icon: 'design' },
  { id: 'davinciTile', label: 'Da Vinci', panel: 'davinci', icon: 'design' },
  { id: 'textLook', label: 'Text', panel: 'text', icon: 'design' },
  { id: 'cardsLook', label: 'Cards', panel: 'cards', icon: 'design' },
  { id: 'buttonsLook', label: 'Buttons', panel: 'buttons', icon: 'design' },
  { id: 'picturesLook', label: 'Picture effects', panel: 'pictures', icon: 'design' },
  { id: 'motionLook', label: 'Motion', panel: 'motion', icon: 'design' },
  { id: 'services', label: 'Services', panel: 'categories', icon: 'content' },
  { id: 'printFormsTile', label: 'Print order forms', panel: 'printForms', icon: 'content' },
  { id: 'printCostsTile', label: 'Print price calculator', panel: 'printCosts', icon: 'clients' },
  { id: 'needsTile', label: 'Solution finder', panel: 'needs', icon: 'content' },
  { id: 'popups', label: 'Pop-ups', panel: 'modals', icon: 'content' },
  { id: 'library', label: 'Library', panel: 'media', icon: 'library' },
  { id: 'stock', label: 'Free stock photos', panel: 'stock', icon: 'search' },
  { id: 'mockupsTile', label: 'Product mockups', panel: 'mockups', icon: 'library' },
  { id: 'videoTemplates', label: 'Video templates', panel: 'socialTemplates', icon: 'slides' },
  { id: 'videoMaker', label: 'Video maker', panel: 'socialVideo', icon: 'slides' },
  { id: 'postPictures', label: 'Post pictures', panel: 'socialImage', icon: 'social' },
  { id: 'carouselPosts', label: 'Carousel posts', panel: 'socialCarousel', icon: 'social' },
  { id: 'campaignTile', label: 'Campaign builder', panel: 'campaigns', icon: 'social' },
  { id: 'campaignResultsTile', label: 'Campaign results', panel: 'campaignResults', icon: 'social' },
  { id: 'pipelineTile', label: 'Sales pipeline', panel: 'pipeline', icon: 'clients' },
  { id: 'blocks', label: 'Saved sections', panel: 'blockLib', icon: 'outline' },
  { id: 'seoTile', label: 'Google and sharing', panel: 'seo', icon: 'search' },
  { id: 'brand', label: 'Site basics', panel: 'site', icon: 'lang' },
  { id: 'otherSites', label: 'Other sites', panel: 'sites', icon: 'home' },
  { id: 'team', label: 'Team', panel: 'team', icon: 'clients' },
  { id: 'dishTile', label: 'Dish of the Day', panel: 'dish', icon: 'dish', badge: 'dish' }
];
export const MAX_TILES = 8;
export const DEFAULT_TILES = ['editPage', 'addNews', 'addPhotos', 'messages', 'clients', 'presentations', 'priceRequests', 'socialPost'];
const byId = id => TILES.find(t => t.id === id);

/**
 * The tiles to show, in order: the person's own choice (or the default), only known ones, only those whose tab
 * this person may open, no repeats, at most MAX_TILES. When some are not allowed, others fill their place
 * from the default list and then the rest of the catalogue, so a limited role still sees a full screen.
 * @param chosen  ids the person picked, or null for the default
 * @param {string[]|null} chosen
 * @param {(panel: string) => boolean} [allowed]  can this person open that tab
 */
export function tilesFor(chosen, allowed = (_panel) => true) {
  const own = Array.isArray(chosen);
  const ids = own ? chosen : DEFAULT_TILES, out = [], seen = new Set();
  const take = id => { const t = byId(id); if (!t || seen.has(id) || !allowed(t.panel) || out.length >= MAX_TILES) return; seen.add(id); out.push(t); };
  ids.forEach(take);
  if (!own) TILES.forEach(t => take(t.id)); // only fill up when the person has not chosen their own
  return out;
}
/** Adds a tile to the end, or takes it away if it is already chosen. Never more than MAX_TILES. */
export function toggleTile(list, id) {
  const l = (Array.isArray(list) ? list : DEFAULT_TILES).filter(x => byId(x));
  if (l.includes(id)) return l.filter(x => x !== id);
  return l.length >= MAX_TILES || !byId(id) ? l : [...l, id];
}
/** Moves a chosen tile one place earlier (dir -1) or later (dir 1). */
export function moveTile(list, id, dir) {
  const l = (Array.isArray(list) ? list : DEFAULT_TILES).slice(), i = l.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= l.length) return l;
  [l[i], l[j]] = [l[j], l[i]]; return l;
}
/** The number on a tile (new messages, opens…) from the studio's badges, or 0. */
export const tileCount = (t, badges) => (t && t.badge && badges && Number(badges[t.badge])) || 0;
