/* ================= ON PRESS AND ON THE STREET · THE STUDIO'S FIELDS (pure) =================
   What the editor shows for each section of the two styles, and what a new one starts with (joined into SECTION_TYPES and
   SECTION_BLANK in data.js). The parts are drawn by presssite.js and streetsite.js; rules in stylekit.js.
   Parts that do the same job in another style use the same keys, so switching a page's style keeps its words. */
import { TONES } from './tablemodel';

const A = () => ({ type: 'none', target: '' }), W = { wide: true };
const tone = (name) => ['tone', 'select', 'Colour of this part', { options: TONES, preview: false, hint: `The four colours come from your site. Change them in Design → Whole look → Three site styles, under ${name}.` }];
const EB = ['eyebrow', 'text', 'Small line above the title (optional)'], TX = ['text', 'area', 'Short paragraph (optional)', W];
const BTN = [['button', 'button', 'Button (empty label hides it)'], ['button2', 'button', 'Second link (empty label hides it)', { adv: true }]];
const PIC = ['media', 'media', 'Picture (none = the cover of your service, fills itself)', { wide: true, allowNone: true }];
const CARD = ['items', 'list', 'Services (for “Ones I add below”)', { itemName: 'service', title: 'title', hideable: true, fields: [['title', 'text', 'Name', W], ['text', 'area', 'A line about it', W], ['media', 'media', 'Picture', W], ['label', 'text', "Button text (empty = the section's)"], ['action', 'action', 'It opens (nothing = no button)']],
  blank: () => ({ title: 'New service', text: '', media: '', label: '', action: A() }) }];
const LIST = (max) => [['source', 'select', 'Services', { options: [['tree', 'From Services and categories (fills itself)'], ['pick', 'Ones I add below']] }], ['category', 'category', "Services under (empty = the page's category, or all of them)", { services: true, emptyLabel: "The page's category, or all" }],
  ['limit', 'number', 'How many at most (fills itself)', { min: 1, max, step: 1 }], CARD];
const MORE = ['moreLabel', 'text', 'Button text (empty = “See more”)'];
const PHOTOS = [['source', 'select', 'Pictures', { options: [['library', 'From Library categories (fills itself)'], ['pick', 'Pictures I add below']] }], ['categories', 'categories', 'Library categories (none ticked = every picture)'], ['onlyTag', 'text', 'Only pictures with this label (optional)'], ['limit', 'number', 'How many pictures', { min: 1, max: 16, step: 1 }],
  ['photos', 'list', 'Pictures (for “Pictures I add below”)', { itemName: 'picture', title: 'caption', hideable: true, fields: [['media', 'media', 'Picture', W], ['caption', 'text', 'Name (optional)']], blank: () => ({ media: '', caption: '' }) }],
  ['names', 'toggle', 'Show the name of each picture (its description or name in the Library)']];
const SHEETS = (word) => ['items', 'list', word === 'sheet' ? 'Sheets' : 'Screens', { itemName: word, title: 'title', hideable: true, fields: [['title', 'text', 'Title', W], ['text', 'area', 'Text', W], ['media', 'media', 'Picture (none = one of your services, fills itself)', { wide: true, allowNone: true }], ['button', 'button', 'Button (empty label hides it)']], blank: () => ({ title: 'New ' + word, text: '', media: '', button: { label: '', action: A() } }) }];
const CONTACT = [['showWhatsapp', 'toggle', 'WhatsApp'], ['showCall', 'toggle', 'Call'], ['showEmail', 'toggle', 'Email'], ['showForm', 'toggle', 'A short form right here'], ['formOpen', 'toggle', 'The form starts open'],
  ['form', 'select', 'Form', { options: [['contact', 'Contact message'], ['quote', 'Quote request (service, quantity, deadline)']], preview: false }], ['hint', 'area', 'Note under the form (optional)', W],
  ['waLabel', 'text', 'Words for WhatsApp (empty = “WhatsApp us”)', { adv: true }], ['callLabel', 'text', 'Words for Call (empty = “Call us”)', { adv: true }], ['emailLabel', 'text', 'Words for Email (empty = “Email us”)', { adv: true }], ['formLabel', 'text', 'Words for the form (empty = “Write to us here”)', { adv: true }]];
const P = tone('On press'), S = tone('On the street');
const HEAD = [EB, ['title', 'text', 'Heading', W], TX];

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
};

const B = () => ({ label: '', action: A() }), H = () => ({ eyebrow: '', title: '', text: '' });
const list = (limit) => ({ source: 'tree', category: '', limit, items: [], tone: '' }), photos = (limit) => ({ source: 'library', categories: [], onlyTag: '', limit, photos: [], names: false, tone: '' });
const contact = () => ({ anchor: 'contact', showWhatsapp: true, showCall: true, showEmail: false, showForm: true, formOpen: false, form: 'contact', hint: '', waLabel: '', callLabel: '', emailLabel: '', formLabel: '', tone: '' });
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
};
