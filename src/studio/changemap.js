/* ================= WHAT DO YOU WANT TO CHANGE? =================
   Design → Whole look: a small sample page. Tap a part of it (title, card, button, header…) and its whole-site settings
   are listed; a tap on one opens the exact card. This file is only the list of parts and where each setting lives.
   When a card is renamed or moved, change it here: tests/changemap.test.ts checks every tab and card title.
   Pure: no DOM (the sample page is drawn by changemappanel.js). */

/**
 * id, label (what people call it), say (one line), go: [[words, tab key, card title]].
 * @type {{ id: string, label: string, say: string, go: [string, string, string][] }[]}
 */
export const CHANGE_PARTS = [
  { id: 'header', label: 'Header', say: 'The bar at the top of every page.', go: [
    ['Header colours', 'headerMenu', 'Header colours'], ['Menu links', 'headerMenu', 'Header links'], ['Full-screen menu', 'headerMenu', 'Full-screen menu'], ['Header button: words and link', 'headerMenu', 'Header button']] },
  { id: 'logo', label: 'Logo', say: 'Every version of the logo and where it shows.', go: [
    ['Logo versions and places', 'logo', ''], ['Loading screen', 'logo', 'Loading screen']] },
  { id: 'hero', label: 'Hero slide', say: 'The big picture at the top of a page.', go: [
    ['Every hero slide: timing, colours, filter', 'carousels', 'Every carousel'], ['Colour or gradient over pictures', 'pictures', 'Image filter'], ['Font of slide titles', 'text', 'Titles']] },
  { id: 'section', label: 'Section', say: 'One band of the page, from edge to edge.', go: [
    ['Background', 'layout', 'Section backgrounds'], ['Spacing and width', 'layout', 'Spacing and width'], ['Edges (wave, slant…)', 'layout', 'Section edges'], ['How it arrives', 'layout', 'How sections arrive']] },
  { id: 'smallline', label: 'Small line above the title', say: 'The short words over a title.', go: [
    ['Show or hide it everywhere', 'layout', 'Titles of sections'], ['Its colour', 'theme', 'Text colours'], ['Its font', 'text', 'Fonts']] },
  { id: 'title', label: 'Title', say: 'The heading of a section.', go: [
    ['Size of every title', 'text', 'Title and text scale'], ['Font', 'text', 'Fonts'], ['Weight and decoration', 'text', 'Titles'], ['Colour', 'theme', 'Text colours'], ['How titles arrive', 'motion', 'Titles']] },
  { id: 'text', label: 'Text', say: 'Paragraphs under a title.', go: [
    ['Size', 'text', 'Title and text scale'], ['Font', 'text', 'Fonts'], ['Colour', 'theme', 'Text colours']] },
  { id: 'button', label: 'Button', say: 'Every button on the site.', go: [
    ['Look and glow', 'buttons', 'Buttons'], ['Colour (the accent)', 'theme', 'Page and accent'], ['Corners', 'cards', 'Card look and corners']] },
  { id: 'card', label: 'Card', say: 'A box inside a section.', go: [
    ['Look, corners and padding', 'cards', 'Card look and corners'], ['Size of its words', 'cards', 'Words on cards and lists'], ['Pointer over it', 'cards', 'When the pointer is over a card'], ['Picture on it', 'cards', 'Pictures on cards and linked items'], ['Colour', 'theme', 'Page and accent']] },
  { id: 'icon', label: 'Icon', say: 'Icons by titles, on cards and on buttons.', go: [
    ['Colour', 'iconLook', 'Colour'], ['Size and place', 'iconLook', 'Size, place and movement'], ['Icons of your services', 'iconLook', 'Your services'], ['Add your own icons', 'icons', '']] },
  { id: 'picture', label: 'Picture', say: 'Pictures and videos inside sections.', go: [
    ['Shape, soft edges and hover', 'pictures', 'Masks, soft edges, reveals and hover'], ['Black and white, glow, frame', 'pictures', 'Photo looks'], ['Colour over every picture', 'pictures', 'Image filter'], ['Captions', 'pictures', 'Captions']] },
  { id: 'steps', label: 'Step buttons', say: 'A row of buttons that tells a story (a flow).', go: [
    ['Colours and animation of every row', 'flows', 'Every flow']] },
  { id: 'popup', label: 'Pop-up', say: 'The window that opens over a page.', go: [
    ['Width, colour, opening and closing', 'modals', 'Every pop-up'], ['Pop-ups of services', 'modals', 'Service pop-ups']] },
  { id: 'contact', label: 'WhatsApp and phone menu', say: 'The round button and the bar at the bottom of phones.', go: [
    ['WhatsApp button', 'waButton', ''], ['Phone bottom menu', 'bottomBar', '']] },
  { id: 'page', label: 'Whole page', say: 'What is behind and around everything.', go: [
    ['Page colours', 'theme', 'Page and accent'], ['Light and dark mode', 'theme', 'Light and dark mode'], ['A ready-made style', 'style', 'Styles'], ['How much the site moves', 'motion', ''], ['How one page changes into another', 'motion', 'Page changes']] },
];
export const changePart = (id) => CHANGE_PARTS.find((p) => p.id === id) || null;
/** The settings of a part this person may open. */
export const changesFor = (id, ok = (/** @type {string} */ _k) => true) => ((changePart(id) || { go: [] }).go).filter((g) => ok(g[1]));
