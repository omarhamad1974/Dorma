/* ================= STUDIO TAB NAMES AND DESCRIPTIONS =================
   One line under each tab name saying what the tab is for, in plain words (shown at the top of every tab),
   and the names tabs and areas used to have, so search still finds them after a rename.
   No DOM: admin.js shows the line, navmodel.js adds the old names to search. */

/** What each tab is for, in one short line. */
export const TAB_SAY = {
  outline: 'Every page and its sections, in the order visitors see them.',
  connections: 'What each menu link, button and card opens.',
  pages: 'Edit a page and the sections on it.',
  carousels: 'The big sliding pictures at the top of pages.',
  blog: 'Write, schedule and publish news posts.',
  shop: 'Products, prices and wish list options for Shop sections.',
  categories: 'The one list of categories that sorts pictures, posts and products.',
  services: 'Each service with its icon and colour, shown everywhere it appears.',
  import: 'Bring in pages or slides written in a text file.',
  langcheck: 'Text that has English but no Arabic, or the other way round.',
  ai: 'Turn on Write with AI and set how it writes.',
  glossary: 'Names and terms the AI must always use, and words to avoid.',
  aiArchive: 'AI texts you kept to reuse.',
  clients: 'Contacts, logos, notes and client sign-ins.',
  wishlists: 'Products visitors chose and sent you.',
  proposals: 'Small private websites made for one client.',
  rfq: 'Ask a team member to price a job.',
  rfqSet: 'Defaults for new price requests and the message sent with the link.',
  inbox: 'What visitors sent from the site\'s forms.',
  inboxSet: 'Where form messages go and what visitors see after sending.',
  style: 'Save the whole look as a style, and switch between saved styles.',
  theme: 'Your palette and the colours of backgrounds and text.',
  text: 'Fonts and text sizes in English and Arabic.',
  iconLook: 'How icons look across the site.',
  buttons: 'How buttons and flows look and move.',
  pictures: 'Picture filters, captions and overlays for the whole site.',
  layout: 'Space between sections, widths and corners.',
  headerMenu: 'The bar at the top of every page and the full-screen menu.',
  motion: 'Speed, button glow and how pop-ups open.',
  site: 'Brand name, home page, header button, footer, breadcrumbs and site languages.',
  bottomBar: 'The buttons fixed at the bottom of phones.',
  logo: 'Every logo version, where each one shows, and the loading screen.',
  blockLib: 'Page parts you made once and reuse anywhere.',
  flows: 'Rows of steps or items that tell a story.',
  modals: 'Windows that open over a page (modals).',
  icons: 'Your icons for flows, buttons, titles and the bottom menu.',
  media: 'Every picture, video and file, sorted into categories.',
  missing: 'Places on the site still waiting for a picture.',
  stock: 'Search free photos on Pexels, Pixabay and Unsplash.',
  mockups: 'Put a design on a product photo: mugs, bags, signs and more.',
  socialQuick: 'Make posts, pictures and a video in one go.',
  social: 'Turn site text into posts for each network.',
  socialCarousel: 'Swipe posts made of several slides.',
  socialAds: 'Carousels made only for ads.',
  socialCal: 'Your posting plan by day.',
  socialTemplates: 'Quick wide and portrait videos from your services.',
  socialVideo: 'A short video from a few services.',
  socialImage: 'One design, sized for each network.',
  socialSaved: 'Everything you made, ready to reuse.',
  socialSet: 'Tone, hashtags and the weekly rhythm.',
  health: 'Everything on the site that needs attention, with Fix it.',
  seo: 'How the site shows in Google and when links are shared.',
  backups: 'Copies of the site, and bringing an old one back.',
  studioOpts: 'Helpers that only change the studio, not the site.',
  sites: 'Make and manage other websites with this studio.',
  deliver: 'Put a site on a client\'s own web address.',
  team: 'Who can use the studio.',
  roles: 'What each person may see, edit and publish.',
  changelog: 'Every edit, by person and time.'
};

/** Names tabs and areas had before (December 2026 rename), so searching an old name still finds the tab. */
export const OLD_NAMES = {
  connections: 'connections', carousels: 'carousels', blog: 'blog', shop: 'shop', import: 'import',
  langcheck: 'language check', ai: 'ai writing', glossary: 'ai glossary', aiArchive: 'ai archive', rfqSet: 'request settings',
  inbox: 'inbox', inboxSet: 'form settings', site: 'site and titles', outline: 'site outline page titles menu names', logo: 'loader loading screen',
  blockLib: 'blocks', modals: 'modals', media: 'library', missing: 'missing images', stock: 'find photos', socialCal: 'calendar',
  socialSaved: 'saved', seo: 'search and sharing', backups: 'backup copy settings discard draft reset', sites: 'sites and kits',
  roles: 'roles', changelog: 'change log', studioOpts: 'name labels show 3 other designs'
};

export const tabSay = k => TAB_SAY[k] || '';
