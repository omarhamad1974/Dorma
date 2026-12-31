/* ================= SITE STYLES · THE STUDIO'S FIELDS (pure) =================
   What the editor shows for each section of the styles (On the table's own are in data.js), and what a new one starts with (joined into SECTION_TYPES and
   SECTION_BLANK in data.js). The parts are drawn by presssite.js, streetsite.js, screensite.js, showsite.js,
   wallsite.js, coversite.js, slidesite.js and motionsite.js; rules in stylekit.js.
   Parts that do the same job in another style use the same keys, so switching a page's style keeps its words. */
import { TONES } from './tablemodel';
import { PRINT_REVEAL_BLANK, PRINT_REVEAL_FIELDS } from './printreveal';
import { CMYK_BLANK, CMYK_FIELDS } from './cmykreveal';
import { CUT_BLANK, CUT_FIELDS } from './cutreveal';
import { BIND_BLANK, BIND_FIELDS } from './bindreveal';
import { ECO_BLANK, ECO_FIELDS, FACTORY_BLANK, FACTORY_FIELDS, HUB_BLANK, HUB_FIELDS, PHYS_BLANK, PHYS_FIELDS, UPDATE_BLANK, UPDATE_FIELDS } from './digiscenes';
import { MODEL_BLANK, MODEL_TYPES } from './modelsections';

const A = () => ({ type: 'none', target: '' }), W = { wide: true };
const tone = (name) => ['tone', 'select', 'Colour of this part', { options: TONES, preview: false, hint: `The four colours come from your site. Change them in Design → Whole look → Site styles, under ${name}.` }];
const EB = ['eyebrow', 'text', 'Small line above the title (optional)'], TX = ['text', 'area', 'Short paragraph (optional)', W];
const BTN = [['button', 'button', 'Button (empty label hides it)'], ['button2', 'button', 'Second link (empty label hides it)', { adv: true }]];
const PIC = ['media', 'media', 'Picture (none = the cover of your service, fills itself)', { wide: true, allowNone: true }];
const CARD = ['items', 'list', 'Services (for “Ones I add below”)', { itemName: 'service', title: 'title', hideable: true, fields: [['title', 'text', 'Name', W], ['text', 'area', 'A line about it', W], ['media', 'media', 'Picture', W], ['label', 'text', "Button text (empty = the section's)"], ['action', 'action', 'It opens (nothing = no button)']],
  blank: () => ({ title: 'New service', text: '', media: '', label: '', action: A() }) }];
const LIST = (max) => [['source', 'select', 'Services', { options: [['tree', 'From Services and categories (fills itself)'], ['pick', 'Ones I add below']] }], ['category', 'category', "Services under (empty = the page's category, or all of them)", { services: true, emptyLabel: "The page's category, or all" }],
  ['limit', 'number', 'How many at most (fills itself)', { min: 1, max, step: 1 }], ['mix', 'toggle', 'Take turns between your companies (when “Services under” is empty)', { adv: true, when: (o) => o.source === 'tree' && !o.category }], CARD];
const MORE = ['moreLabel', 'text', 'Button text (empty = “See more”)'];
/* a video: a YouTube link or a Library video (video.js videoOf, videoshow.js) */
const CLIP = [['from', 'select', 'The video', { options: [['', 'From YouTube'], ['file', 'From the Library']], preview: false }], ['url', 'text', 'YouTube link (paste the address of the video, a Short or its Share link)', { wide: true, placeholder: 'https://www.youtube.com/shorts/…', when: (o) => o.from !== 'file' }],
  ['clip', 'media', 'Video from the Library (plays without anything of YouTube on it)', { wide: true, allowNone: true, noAuto: true, kinds: ['video'], noun: 'videos', when: (o) => o.from === 'file' }], ['shape', 'select', 'Shape of the video', { options: [['', 'Tall (a Short, a Reel, a story)'], ['wide', 'Wide (an ordinary video)']], preview: false }],
  ['cover', 'media', "Cover picture before it plays (optional; empty uses the video's own)", { wide: true, allowNone: true, noAuto: true, kinds: ['image'], noun: 'pictures' }],
  ['plays', 'select', 'It plays', { options: [['', 'When visitors press play, with sound'], ['view', 'By itself when it comes into view, with the sound off']], preview: false, hint: 'By itself: visitors get a button to turn the sound on. Browsers do not let a video start with sound by itself. YouTube then loads without a press, so the page is a little heavier.' }]];
const CLIP2 = [['playLabel', 'text', 'Words on the play button (optional)'], ['loop', 'toggle', 'Play again when it ends'], ['start', 'number', 'Start at (seconds)', { min: 0, step: 1, optional: true, placeholder: '0', adv: true }], ['controls', 'toggle', "Also show the player's own bar (progress, full screen)", { adv: true }]];
const PHOTOS = [['source', 'select', 'Pictures', { options: [['library', 'From Library categories (fills itself)'], ['pick', 'Pictures I add below']] }], ['categories', 'categories', 'Library categories (none ticked = every picture)'], ['onlyTag', 'text', 'Only pictures with this label (optional)'], ['limit', 'number', 'How many pictures', { min: 1, max: 16, step: 1 }],
  ['photos', 'list', 'Pictures (for “Pictures I add below”)', { itemName: 'picture', title: 'caption', hideable: true, fields: [['media', 'media', 'Picture', W], ['caption', 'text', 'Name (optional)']], blank: () => ({ media: '', caption: '' }) }],
  ['names', 'toggle', 'Show the name of each picture (its description or name in the Library)']];
const SHEETS = (word) => ['items', 'list', { sheet: 'Sheets', screen: 'Screens', card: 'Cards', slide: 'Slides (for “Ones I add below”)' }[word], { itemName: word, title: 'title', hideable: true, fields: [['title', 'text', 'Title', W], ['text', 'area', 'Text', W], ['media', 'media', 'Picture (none = one of your services, fills itself)', { wide: true, allowNone: true }], ['button', 'button', 'Button (empty label hides it)']], blank: () => ({ title: 'New ' + word, text: '', media: '', button: { label: '', action: A() } }) }];
const CONTACT = [['showWhatsapp', 'toggle', 'WhatsApp'], ['showCall', 'toggle', 'Call'], ['showEmail', 'toggle', 'Email'], ['showForm', 'toggle', 'A short form right here'], ['formOpen', 'toggle', 'The form starts open'],
  ['form', 'select', 'Form', { options: [['contact', 'Contact message'], ['quote', 'Quote request (service, quantity, deadline)']], preview: false }], ['hint', 'area', 'Note under the form (optional)', W],
  ['waLabel', 'text', 'Words for WhatsApp (empty = “WhatsApp us”)', { adv: true }], ['callLabel', 'text', 'Words for Call (empty = “Call us”)', { adv: true }], ['emailLabel', 'text', 'Words for Email (empty = “Email us”)', { adv: true }], ['formLabel', 'text', 'Words for the form (empty = “Write to us here”)', { adv: true }]];
const P = tone('On press'), S = tone('On the street');
const HEAD = [EB, ['title', 'text', 'Heading', W], TX];
const TITLE = [EB, ['title', 'text', 'Title', W], TX, ...BTN];
const N = { screen: tone('On screen'), show: tone('On show'), wall: tone('On the wall'), cover: tone('On the cover') };
/* the parts of On show that are 3D sections keep the settings those have (modelsections.js) */
const STAGE = MODEL_TYPES.modelHero.fields.filter(([k]) => !['eyebrow', 'title', 'text', 'button', 'button2', 'layout', 'flip'].includes(k));
const JUST = (say) => [[...PIC.slice(0, 2), say, { wide: true, allowNone: true }]];
export const SLIDE_LOOKS = [['', "The page's own style"], ['film', 'Film: wide frames, the middle one large'], ['shelf', 'Cards in a row: rounded, picture on top'], ['posters', 'Posters: tall, with a block of colour'], ['spread', 'Magazine: picture on one page, words on the other'], ['strip', 'Wide: edge to edge, very large titles'],
  ['panels', 'Panels: the chosen picture opens wide, the others stay narrow'], ['reel', 'Filmstrip: frames on a strip of film, with a line of stages under it'], ['window', 'Round window: one big circle, the next pictures at the sides'], ['dealer', 'Card dealer: cards in a fan, the chosen one upright in front'], ['billboard', 'Rolling billboard: a lit board over a street, slats turn to the next picture']];

export const STYLE_TYPES = {
  /* On press */
  pressHero: { label: 'Prints itself (a picture that prints in layer by layer)', aka: ['Printing hero', 'Ink layers', 'Print in', 'Hero', 'On press'], fields: [['first', 'text', 'First words, over the picture while it prints', W], EB, ['title', 'text', 'Title at the end', W], TX, PIC, ...BTN,
    ['plates', 'toggle', 'Print in colour by colour (off = the picture is there at once)'], ['length', 'range', 'How long it takes to scroll through (screens)', { min: 1.6, max: 5, step: .2, adv: true }], P] },
  pressIntro: { label: 'Very big title with a wide picture', aka: ['Big title', 'Page opening', 'About hero', 'On press'], fields: [EB, ['title', 'text', 'Title', W], TX, ...BTN, PIC, P] },
  pressState: { label: 'One sentence that inks in while scrolling', aka: ['Statement', 'Big sentence', 'Manifesto', 'On press'], fields: [EB, ['text', 'area', 'The sentence', W], ...BTN, ['ink', 'toggle', 'Words light up one by one'], P] },
  pressFan: { label: 'Swatch book (services open like colour cards)', aka: ['Swatch fan', 'Colour cards', 'Services fan', 'On press'], fields: [...HEAD, ...LIST(12), MORE, P] },
  pressSheets: { label: 'Prints that pile up (big pictures)', aka: ['Pile of prints', 'Work pile', 'Stacked pictures', 'On press'], fields: [...HEAD, ...PHOTOS, P] },
  pressCards: { label: 'Loose sheets (mission, vision, values)', aka: ['Loose sheets', 'Tilted cards', 'Mission and vision', 'On press'], fields: [...HEAD, SHEETS('sheet'), P] },
  pressFollow: { label: 'Words beside a picture that follows them', aka: ['Sticky picture', 'Service story', 'Follow the words', 'On press'], fields: [EB, ['title', 'text', 'Title at the top (optional)', W], TX, PIC, ...BTN, ...LIST(12), MORE, ['flip', 'toggle', 'Picture on the other side (computers)'], P] },
  pressContact: { label: 'Tear-off ticket contact (WhatsApp, call, form)', aka: ['Ticket', 'Contact ticket', 'Coupon contact', 'On press'], fields: [...HEAD, ...CONTACT, P] },
  /* On the street */
  streetGate: { label: 'Walk in through your name', aka: ['Zoom through the name', 'Name cut out', 'Gate hero', 'Hero', 'On the street'], fields: [['word', 'text', 'The word to walk through (empty = your brand name; one short word is best)'], ['first', 'text', 'Line under it', W], EB, ['title', 'text', 'Title at the end', W], TX, PIC, ...BTN, S] },
  streetHero: { label: 'Full-screen picture with a giant title', aka: ['Parallax hero', 'Giant title', 'Service hero', 'On the street'], fields: [EB, ['title', 'text', 'Title', W], TX, PIC, ...BTN, S] },
  streetRoad: { label: 'Pictures along a road (rolls sideways)', aka: ['Sideways scroll', 'Horizontal gallery', 'Road of work', 'On the street'], fields: [...HEAD, ...PHOTOS, S] },
  streetList: { label: 'Giant list of services', aka: ['Big list', 'Giant names', 'Services list', 'On the street'], fields: [...HEAD, ...LIST(16), ['follow', 'toggle', 'The picture follows the pointer (computers)', { adv: true }], S] },
  streetFull: { label: 'Full screens, one after the other (about, mission, vision)', aka: ['Full screens', 'Full-screen story', 'Mission and vision', 'On the street'], fields: [...HEAD, SHEETS('screen'), S] },
  streetPanels: { label: 'Tall panels that open wide', aka: ['Panels', 'Expanding panels', 'Accordion pictures', 'On the street'], fields: [...HEAD, ...LIST(8), MORE, S] },
  streetContact: { label: 'Giant contact lines (WhatsApp, call, form)', aka: ['Giant contact', 'Big contact', 'On the street'], fields: [...HEAD, ...CONTACT, S] },
  /* On screen */
  screenOpen: { label: 'Turning cube of your pictures', aka: ['Picture cube', 'Cube hero', '3D cube', 'Hero', 'On screen'], fields: [...TITLE, ['spin', 'toggle', 'The cube turns by itself'], ...LIST(6), N.screen] },
  screenIntro: { label: 'A frame that opens into a full scene', aka: ['Image portal', 'Portal', 'Growing picture', 'Page opening', 'On screen'], fields: [...TITLE, PIC, ['length', 'range', 'How long it takes to scroll through (screens)', { min: 1.6, max: 4, step: .2, adv: true }], N.screen] },
  screenServices: { label: 'Picture tiles that open', aka: ['Service tiles', 'Picture tiles', 'Cinema tiles', 'On screen'], fields: [...HEAD, ...LIST(16), MORE, N.screen] },
  screenDetail: { label: 'Services as scenes of a film', aka: ['Scenes', 'Full-screen story', 'Service film', 'On screen'], fields: [...HEAD, ...LIST(12), MORE, N.screen] },
  screenWork: { label: 'Frames that open like curtains', aka: ['Work frames', 'Big pictures', 'Work gallery', 'On screen'], fields: [...HEAD, ...PHOTOS, N.screen] },
  screenCards: { label: 'Cards in a spotlight (mission, vision, values)', aka: ['Spotlight cards', 'Dark cards', 'Mission and vision', 'On screen'], fields: [...HEAD, SHEETS('card'), N.screen] },
  screenContact: { label: 'Contact beside an open form', aka: ['Dark contact form', 'On screen'], fields: [...HEAD, ...CONTACT, N.screen] },
  /* On show */
  showOpen: { label: 'Giant title behind a 3D model', aka: ['Product launch', 'Hero', 'On show'], fields: [...TITLE, ...STAGE, N.show] },
  showIntro: { label: 'Title in a soft panel with a model or picture', aka: ['Panel hero', 'Page opening', 'On show'], fields: [...TITLE, ...JUST('Picture instead of the 3D model (optional)'), ['flip', 'toggle', 'Model on the other side'], ...STAGE, N.show] },
  showServices: { label: 'Services with a 3D model beside them', aka: ['Services with models', 'On show'], fields: [...MODEL_TYPES.modelMenu.fields, N.show] },
  showDetail: { label: 'Product tiles', aka: ['Product cards', 'Bento tiles', 'On show'], fields: [...HEAD, ...LIST(12), MORE, N.show] },
  showWork: { label: 'Pictures standing on shelves', aka: ['Shelves', 'Shelf gallery', 'Work gallery', 'On show'], fields: [...HEAD, ...PHOTOS, N.show] },
  showCards: { label: 'Rounded colour cards (mission, vision, values)', aka: ['Bento cards', 'Colour cards', 'Mission and vision', 'On show'], fields: [...HEAD, SHEETS('card'), N.show] },
  showContact: { label: 'Soft contact panel (WhatsApp, call, form)', aka: ['Contact panel', 'Rounded contact', 'On show'], fields: [...HEAD, ...CONTACT, N.show] },
  /* On the wall */
  wallOpen: { label: 'A poster that breaks into your services', aka: ['Poster hero', 'Breaking poster', 'Poster menu', 'Hero', 'On the wall'], fields: [...TITLE, ...LIST(6), ['length', 'range', 'How long it takes to scroll through (screens)', { min: 1.6, max: 4, step: .2, adv: true }], N.wall] },
  wallIntro: { label: 'Title among blocks of colour', aka: ['Colour blocks', 'Block hero', 'Page opening', 'On the wall'], fields: [...TITLE, PIC, N.wall] },
  wallServices: { label: 'Services that fall into place', aka: ['Gravity menu', 'Falling blocks', 'Bouncing services', 'On the wall'], fields: [...HEAD, ...LIST(14), N.wall] },
  wallDetail: { label: 'Chequerboard of pictures and words', aka: ['Checkerboard', 'Chequerboard', 'Picture and text tiles', 'On the wall'], fields: [...HEAD, ...LIST(12), MORE, N.wall] },
  wallWork: { label: 'Posters sliding past each other', aka: ['Poster wall', 'Moving columns', 'Work gallery', 'On the wall'], fields: [...HEAD, ...PHOTOS, N.wall] },
  wallCards: { label: 'Three posters (mission, vision, values)', aka: ['Poster cards', 'Mission and vision', 'On the wall'], fields: [...HEAD, SHEETS('card'), N.wall] },
  wallContact: { label: 'Contact as big colour blocks', aka: ['Block contact', 'Colour contact', 'On the wall'], fields: [...HEAD, ...CONTACT, N.wall] },
  /* On the cover */
  coverOpen: { label: 'Magazine cover', aka: ['Cover hero', 'Magazine hero', 'Hero', 'On the cover'], fields: [['word', 'text', 'Name of the magazine (empty = your brand name)'], ...TITLE, PIC, ...LIST(5), N.cover] },
  coverIntro: { label: 'Article opening (large title, text in columns)', aka: ['Article opening', 'Editorial title', 'Page opening', 'On the cover'], fields: [...TITLE, PIC, N.cover] },
  coverServices: { label: 'Contents page of your services', aka: ['Contents', 'Table of contents', 'Services list', 'On the cover'], fields: [...HEAD, ...LIST(16), N.cover] },
  coverDetail: { label: 'Services as magazine spreads', aka: ['Spreads', 'Picture and article', 'On the cover'], fields: [...HEAD, ...LIST(12), MORE, N.cover] },
  coverWork: { label: 'Pictures laid out like a magazine', aka: ['Editorial gallery', 'Magazine pictures', 'Work gallery', 'On the cover'], fields: [...HEAD, ...PHOTOS, N.cover] },
  coverCards: { label: 'Three columns (mission, vision, values)', aka: ['Columns', 'Mission and vision', 'On the cover'], fields: [...HEAD, SHEETS('card'), N.cover] },
  coverContact: { label: 'Postcard contact (WhatsApp, call, form)', aka: ['Postcard', 'Letter', 'On the cover'], fields: [...HEAD, ...CONTACT, N.cover] },
  /* any style */
  styleSlides: { label: "Carousel in the page's style", aka: ['Carousel', 'Slider', 'Slides', 'Film strip', 'Poster carousel', 'Magazine carousel', 'Expanding panels', 'Accordion', 'Filmstrip', 'Stages', 'Circle', 'Round window', 'Card dealer', 'Fan of cards', 'Deck', 'Billboard', 'Rolling billboard', 'Outdoor', 'Trivision', 'Site styles'], fields: [...HEAD, ['look', 'select', 'Look', { options: SLIDE_LOOKS, preview: false }],
    ['fan', 'range', 'How far the cards fan out', { min: 0, max: 16, step: 1, when: (o) => o.look === 'dealer' }], ['fanRound', 'range', 'Round corners of the cards', { min: 0, max: 60, step: 2, when: (o) => o.look === 'dealer', adv: true }], ['felt', 'toggle', 'A soft cloth texture behind the cards', { when: (o) => o.look === 'dealer' }],
    ['boardBack', 'select', 'Behind the billboard', { options: [['', 'A city in the evening'], ['day', 'A city by day'], ['plain', 'Nothing, the page colour']], when: (o) => o.look === 'billboard' }], ['boardMedia', 'media', 'Your own picture behind the billboard (optional)', { wide: true, allowNone: true, when: (o) => o.look === 'billboard' }],
    ['slats', 'range', 'Number of slats', { min: 3, max: 24, step: 1, when: (o) => o.look === 'billboard' }], ['turnTime', 'range', 'Seconds for a change', { min: .5, max: 5, step: .1, when: (o) => o.look === 'billboard' }], ['slatWave', 'range', 'Slats turn one after the other (0 = all together)', { min: 0, max: 85, step: 5, when: (o) => o.look === 'billboard', adv: true }],
    ['boardTilt', 'toggle', 'Seen a little from the side (computers)', { when: (o) => o.look === 'billboard', adv: true }], ['boardLamps', 'toggle', 'Lamps over the board', { when: (o) => o.look === 'billboard', adv: true }],
    ['source', 'select', 'Slides', { options: [['tree', 'Your services (fills itself)'], ['library', 'Pictures from Library categories (fills itself)'], ['pick', 'Ones I add below']], preview: false }],
    ['category', 'category', "Services under (empty = the page's category, or all of them)", { services: true, emptyLabel: "The page's category, or all", when: (o) => o.source === 'tree' }],
    ['categories', 'categories', 'Library categories (none ticked = every picture)', { when: (o) => o.source === 'library' }], ['onlyTag', 'text', 'Only pictures with this label (optional)', { when: (o) => o.source === 'library' }],
    ['names', 'toggle', 'Show the name of each picture (its description or name in the Library)', { when: (o) => o.source === 'library' }],
    ['limit', 'number', 'How many at most', { min: 2, max: 16, step: 1, when: (o) => o.source !== 'pick' }], [...SHEETS('slide').slice(0, 3), { ...SHEETS('slide')[3], when: (o) => o.source === 'pick' }],
    MORE, ['auto', 'number', 'Moves by itself every … seconds (0 = only when visitors move it)', { min: 0, max: 60, step: 1 }], tone('the style of the page')] },
  styleDots: { label: 'Opening made of moving dots', aka: ['Particles', 'Particle logo', 'Dots', 'Logo in dots', 'Moving dots'], fields: [...TITLE, ['draw', 'select', 'The dots draw', { options: [['word', 'A word'], ['logo', 'Your logo'], ['picture', 'A picture']], preview: false }],
    ['word', 'text', 'The word (empty = your brand name; one or two short words are best)', { when: (o) => !o.draw || o.draw === 'word' }], ['media', 'media', 'Picture (a cut-out or a simple shape on a plain background works best)', { wide: true, allowNone: true, when: (o) => o.draw === 'picture' }],
    ['colour', 'select', 'Colours of the dots', { options: [['', 'From the logo or picture'], ['one', 'The text colour of the page']], preview: false, when: (o) => o.draw === 'logo' || o.draw === 'picture' }],
    ['push', 'toggle', 'The dots step aside for the pointer or finger'], ['dot', 'range', 'Size of the dots', { min: 1.5, max: 5, step: .1, adv: true }], tone('the style of the page')] },
  styleScreens: { label: 'Your work on a computer, tablet and phone', aka: ['Device screens', 'Devices', 'Website mock-up', 'App screens', 'Laptop and phone'], fields: [...TITLE, ['layout', 'select', 'Place of the words (computers)', { options: [['', 'Above the screens'], ['side', 'Beside the screens']], preview: false }], ['flip', 'toggle', 'Words on the other side', { when: (o) => o.layout === 'side' }],
    ...[['computer', 'Computer'], ['tablet', 'Tablet'], ['phone', 'Phone']].flatMap(([k, n]) => [[k, 'media', n + ': picture (none = one from the Library categories below)', { wide: true, allowNone: true, when: (o) => !o[k + 'Off'] }], [k + 'Off', 'toggle', 'Leave out the ' + n.toLowerCase()]]),
    ['categories', 'categories', 'Library categories for the empty screens (none ticked = every picture)'], ['roll', 'toggle', 'A long picture (a whole page, for example) rolls inside its screen'], tone('the style of the page')] },
  stylePhoneVideo: { label: 'Video in a phone', aka: ['Phone video', 'YouTube Short in a phone', 'Reel', 'Video in a mobile', 'YouTube'], fields: [...TITLE, ...CLIP,
    ['layout', 'select', 'Place of the words (computers)', { options: [['side', 'Beside the phone'], ['', 'Above the phone']], preview: false }], ['flip', 'toggle', 'Words on the other side', { when: (o) => o.layout === 'side' }],
    ['phoneColor', 'select', 'Colour of the phone', { options: [['', 'Black'], ['silver', 'Silver'], ['pop', "The site's bright colour"]], preview: false }], ['turn', 'toggle', 'The phone turns towards visitors as they scroll'], ['glow', 'toggle', 'A soft light behind the phone, in the colours of the cover picture'], ...CLIP2, tone('the style of the page')] },
  styleDotsVideo: { label: 'Moving dots that become a video', aka: ['Dots video', 'Particles to video', 'Logo then video', 'Video reveal', 'YouTube'], fields: [...TITLE, ...CLIP,
    ['draw', 'select', 'The dots first draw', { options: [['logo', 'Your logo'], ['word', 'A word']], preview: false }], ['word', 'text', 'The word (empty = your brand name; one short word is best)', { when: (o) => o.draw === 'word' }],
    ['opens', 'select', 'The dots become the video', { options: [['', 'By themselves'], ['press', 'When visitors press the button']], preview: false }], ['wait', 'range', 'Seconds the logo or word stays first', { min: .3, max: 6, step: .1, when: (o) => o.opens !== 'press' }],
    ['colour', 'select', 'Colours of the logo in dots', { options: [['', 'From the logo'], ['one', 'The text colour of the page']], preview: false, when: (o) => o.draw === 'logo' }], ['push', 'toggle', 'The dots step aside for the pointer or finger'], ['dot', 'range', 'Size of the dots', { min: 1.5, max: 5, step: .1, adv: true }], ...CLIP2, tone('the style of the page')] },
  cmykReveal: { label: 'CMYK reveal (a picture goes on in four inks)', aka: ['CMYK', 'Four inks', 'Colour separation', 'Print effect', 'Ink reveal', 'Cyan magenta yellow black'], fields: CMYK_FIELDS({ words: TITLE, tone: tone('the style') }) },
  cutReveal: { label: 'Print and cut (a sticker is printed, cut and applied)', aka: ['Sticker', 'Contour cutting', 'Print effect', 'Label', 'Print and cut', 'Cutter'], fields: CUT_FIELDS({ words: TITLE, tone: tone('the style') }) },
  bindReveal: { label: 'Binding (sheets become a booklet)', aka: ['Booklet', 'Stapled', 'Glued', 'Print effect', 'Perfect binding', 'Book', 'Brochure'], fields: BIND_FIELDS({ words: TITLE, tone: tone('the style') }) },
  sceneFactory: { label: 'Content factory (one idea in every format)', aka: ['Digital scene', 'Content workflow', 'One idea', 'Social media content', 'Agency concept', 'Content machine'], fields: FACTORY_FIELDS({ words: TITLE, tone: tone('the style') }) },
  sceneHub: { label: 'Knowledge hub (everything about you in one place)', aka: ['Digital scene', 'Knowledge base', 'Layers', 'Agency concept', 'Brand knowledge'], fields: HUB_FIELDS({ words: TITLE, tone: tone('the style') }) },
  sceneEcosystem: { label: 'Connected ecosystem (your channels around you)', aka: ['Digital scene', 'Orbit', 'Channels', 'Agency concept', 'Digital ecosystem', 'Network'], fields: ECO_FIELDS({ words: TITLE, tone: tone('the style') }) },
  scenePhysical: { label: 'Physical to digital (a printed code opens a page)', aka: ['Digital scene', 'QR code', 'Scan', 'Print to web', 'Agency concept', 'Phone'], fields: PHYS_FIELDS({ words: TITLE, tone: tone('the style') }) },
  sceneUpdate: { label: 'Update once (one change, new everywhere)', aka: ['Digital scene', 'Edit once', 'Opening hours', 'Agency concept', 'Change everywhere'], fields: UPDATE_FIELDS({ words: TITLE, tone: tone('the style') }) },
  printReveal: { label: 'Print the webpage (a printer prints this part)', aka: ['Printer', 'Print effect', 'Printing reveal', 'Paper comes out', 'Large-format printer', 'Print in'],
    fields: PRINT_REVEAL_FIELDS({ words: TITLE, pic: ['media', 'media', 'Picture (optional)', { wide: true, allowNone: true }], tone: ['tone', 'select', 'Colour of the paper', { options: [['', 'White'], ...TONES.filter(([k]) => k && k !== 'paper')], preview: false, hint: 'The colours come from your site. Change them in Design → Whole look → Site styles.' }] }) },
  styleReveal: { label: 'Printed cards that reveal (ink clears to show the picture)', aka: ['Reveal cards', 'Ink cards', 'Halftone cards', 'Printed cards', 'Hidden cards'], fields: [...HEAD, ['how', 'select', 'The ink clears', { options: [['', 'When the card comes into view'], ['press', 'When visitors press the card']], preview: false }],
    ['source', 'select', 'Cards', { options: [['tree', 'Your services (fills itself)'], ['pick', 'Ones I add below']], preview: false }], ['category', 'category', "Services under (empty = the page's category, or all of them)", { services: true, emptyLabel: "The page's category, or all", when: (o) => o.source === 'tree' }],
    ['limit', 'number', 'How many at most', { min: 2, max: 12, step: 1, when: (o) => o.source === 'tree' }], [...SHEETS('card').slice(0, 3), { ...SHEETS('card')[3], when: (o) => o.source === 'pick' }], MORE, tone('the style of the page')] },
};

const B = () => ({ label: '', action: A() }), H = () => ({ eyebrow: '', title: '', text: '' });
const list = (limit) => ({ source: 'tree', category: '', limit, mix: false, items: [], tone: '' }), photos = (limit) => ({ source: 'library', categories: [], onlyTag: '', limit, photos: [], names: false, tone: '' });
const contact = () => ({ anchor: 'contact', showWhatsapp: true, showCall: true, showEmail: false, showForm: true, formOpen: false, form: 'contact', hint: '', waLabel: '', callLabel: '', emailLabel: '', formLabel: '', tone: '' });
const clip = () => ({ from: '', url: '', clip: '', shape: '', cover: '', plays: '', playLabel: '', loop: false, start: '', controls: false });
export const STYLE_BLANK = {
  pressHero: () => ({ first: '', ...H(), title: 'A heading for this part', media: '', button: B(), button2: B(), plates: true, length: 3, tone: '' }),
  pressIntro: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), media: '', tone: '' }),
  pressState: () => ({ eyebrow: '', text: 'One sentence that says who you are.', button: B(), button2: B(), ink: true, tone: '' }),
  pressFan: () => ({ ...H(), ...list(9), moreLabel: '' }),
  pressSheets: () => ({ ...H(), ...photos(5) }),
  pressCards: () => ({ ...H(), items: [], tone: '' }),
  pressFollow: () => ({ ...H(), media: '', button: B(), button2: B(), ...list(6), moreLabel: '', flip: false }),
  pressContact: () => ({ ...H(), title: 'What are we making for you?', ...contact() }),
  streetGate: () => ({ word: '', first: '', ...H(), title: 'A heading for this part', media: '', button: B(), button2: B(), tone: '' }),
  streetHero: () => ({ ...H(), title: 'A heading for this part', media: '', button: B(), button2: B(), tone: '' }),
  streetRoad: () => ({ ...H(), ...photos(8) }),
  streetList: () => ({ ...H(), ...list(10), follow: true }),
  streetFull: () => ({ ...H(), items: [], tone: '' }),
  streetPanels: () => ({ ...H(), ...list(5), moreLabel: '' }),
  streetContact: () => ({ ...H(), title: 'Where should people see you?', ...contact() }),
  screenOpen: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), spin: true, ...list(6) }),
  screenIntro: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), media: '', length: 2.4, tone: '' }),
  screenServices: () => ({ ...H(), ...list(8), moreLabel: '' }),
  screenDetail: () => ({ ...H(), ...list(6), moreLabel: '' }),
  screenWork: () => ({ ...H(), ...photos(6) }),
  screenCards: () => ({ ...H(), items: [], tone: '' }),
  screenContact: () => ({ ...H(), title: 'What are you imagining?', ...contact(), formOpen: true }),
  showOpen: () => { const m = MODEL_BLANK.modelHero(); delete m.layout; delete m.flip; return { ...m, skins: {}, title: 'A heading for this part', model: '3d-models/modular-exhibition-booth.glb', tone: '' }; },
  showIntro: () => { const m = MODEL_BLANK.modelHero(); delete m.layout; return { ...m, skins: {}, title: 'A heading for this part', media: '', model: '3d-models/curved-popup-backdrop.glb', decor: 'none', tone: '' }; },
  showServices: () => ({ ...MODEL_BLANK.modelMenu(), tone: '' }),
  showDetail: () => ({ ...H(), ...list(8), moreLabel: '' }),
  showWork: () => ({ ...H(), ...photos(8) }),
  showCards: () => ({ ...H(), items: [], tone: '' }),
  showContact: () => ({ ...H(), title: 'What shall we make for you?', ...contact() }),
  wallOpen: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...list(6), length: 2.6 }),
  wallIntro: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), media: '', tone: '' }),
  wallServices: () => ({ ...H(), ...list(12) }),
  wallDetail: () => ({ ...H(), ...list(6), moreLabel: '' }),
  wallWork: () => ({ ...H(), ...photos(12) }),
  wallCards: () => ({ ...H(), items: [], tone: '' }),
  wallContact: () => ({ ...H(), title: 'Tell us what you need', ...contact() }),
  coverOpen: () => ({ word: '', ...H(), title: 'A heading for this part', button: B(), button2: B(), media: '', ...list(4) }),
  coverIntro: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), media: '', tone: '' }),
  coverServices: () => ({ ...H(), ...list(12) }),
  coverDetail: () => ({ ...H(), ...list(6), moreLabel: '' }),
  coverWork: () => ({ ...H(), ...photos(7) }),
  coverCards: () => ({ ...H(), items: [], tone: '' }),
  coverContact: () => ({ ...H(), title: 'Write to us', ...contact() }),
  styleDots: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), draw: 'word', word: '', media: '', colour: '', push: true, dot: 2.6, tone: '' }),
  styleScreens: () => ({ ...H(), button: B(), button2: B(), layout: '', flip: false, computer: '', computerOff: false, tablet: '', tabletOff: false, phone: '', phoneOff: false, categories: [], roll: true, tone: '' }),
  stylePhoneVideo: () => ({ ...H(), button: B(), button2: B(), ...clip(), layout: 'side', flip: false, phoneColor: '', turn: true, glow: true, tone: '' }),
  styleDotsVideo: () => ({ ...H(), button: B(), button2: B(), ...clip(), draw: 'logo', word: '', opens: '', wait: 1.2, colour: '', push: true, dot: 2.6, tone: '' }),
  cmykReveal: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...CMYK_BLANK() }),
  cutReveal: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...CUT_BLANK() }),
  bindReveal: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...BIND_BLANK() }),
  sceneFactory: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...FACTORY_BLANK() }),
  sceneHub: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...HUB_BLANK() }),
  sceneEcosystem: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...ECO_BLANK() }),
  scenePhysical: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...PHYS_BLANK() }),
  sceneUpdate: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), ...UPDATE_BLANK() }),
  printReveal: () => ({ ...H(), title: 'A heading for this part', button: B(), button2: B(), media: '', ...PRINT_REVEAL_BLANK() }),
  styleReveal: () => ({ ...H(), how: '', source: 'tree', category: '', limit: 8, items: [], moreLabel: '', tone: '' }),
  styleSlides: () => ({ ...H(), look: '', fan: 9, fanRound: 28, felt: true, boardBack: '', boardMedia: '', slats: 12, turnTime: 1.6, slatWave: 55, boardTilt: true, boardLamps: true, source: 'tree', category: '', categories: [], onlyTag: '', names: false, limit: 8, items: [], moreLabel: '', auto: 0, tone: '' }),
};
