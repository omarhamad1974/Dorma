/* ================= STUDIO · "HOW DO I…?" =================
   The most common jobs in plain words: a few short steps and a button that opens the exact tab.
   Shown from Quick mode (phonenav.js), from the ? button in the top bar and in Quick mode's search results.
   No DOM and no AI: a list, a search and a check that every answer points at a tab that exists (tests/howto.test.ts).
   When a tab is renamed or removed, change its `go.panel` here (the test fails until you do). */

/** group, id, title (the question), words (extra search words), steps (short sentences), go ({panel} = where "Take me there" opens). */
export const HOWTO = [
  /* Look of the site */
  { group: 'Look', title: 'Show all 3D objects in one colour', words: '3d models objects colour one tone champagne gold calm monochrome shades',
    steps: ['Design → Pictures → 3D objects.', 'Set Colours of 3D objects to One colour, in light and dark shades.', 'Leave the colour empty to follow the pop colour, or choose your own. Artwork on a model keeps its colours.'], go: { panel: 'pictures' } },
  { group: 'Look', id: 'da-vinci', title: 'Make a new section, carousel, flow or page (Da Vinci)', words: 'surprise me da vinci davinci generate create invent new template templates layout style ai claude free دافنشي',
    steps: ['Design → Da Vinci: choose what to make: a section, a carousel, a flow, a whole page or a page style.', 'Pick how far to go: Close to mine, Fresh or Wild.', 'If you like, say what you have in mind, or add a picture or a link you like. Press Make three.', 'Look at the three side by side, on computer and phone, in English and Arabic.', 'Press Use this design to put one on a page, or Add to my templates to keep it for later.', 'You can also say “Da Vinci, make a new one”.'], go: { panel: 'davinci' } },
  { group: 'Look', id: 'whole-website', title: 'Make a whole new website (Da Vinci)', words: 'da vinci davinci generate create website site agency company brief home pages new separate موقع كامل',
    steps: ['Design → Da Vinci → Make a whole website → Start the brief. The ten answers are already filled in: change what is not right.', 'Press Show three home pages and pick one, or press Three more.', 'Untick or rename pages, then press Build. It becomes a separate draft site; this one does not change.', 'Press Open its studio to edit it. It goes live only when you publish it there.'], go: { panel: 'davinci' } },
  { group: 'Look', id: 'background', title: 'Change the background of a section or a card (colour or picture)', words: 'colour color background bg image picture photo video section card cards box fill texture pattern behind',
    steps: ['Open the preview, press Edit on page and tap the section or the card.', 'Press Background on the bar. Pick Section, All cards or This card.', 'Tap a colour, or choose a picture or video. The words turn dark or light by themselves so they stay readable.', 'The same Background box is at the top of every section in Pages and content → Pages.'], go: { panel: 'pages' } },
  { group: 'Look', id: 'page-change', title: 'Animate the way one page changes into another', words: 'transition transitions between pages curtain ink wipe cover animation',
    steps: ['Design → Motion → Page changes: point at a tile to see it, press it to choose it.', 'Set its colour, what shows on it and how long it takes.', 'For one page only: Pages → the page → Page theme → Page change.'], go: { panel: 'motion' } },
  { group: 'Look', id: 'object-3d', title: 'Add a product that turns as visitors scroll (3D)', words: '3d object rotate rotating turn turning scroll box bag can mug book poster model glb turntable 360 product',
    steps: ['Pages and content → Pages, open the page and press ＋ Add section → 3D object on scroll.', 'Choose the object and put your artwork on it. For a real product, film it turning once on a plain background and choose My turntable video.', 'Write the stops: for each one choose where the words sit and which side the object shows.'], go: { panel: 'pages' } },
  { group: 'Look', id: 'section-look', title: 'Change the look of a section', words: 'colour color background spacing padding style design',
    steps: ['Pages and content → Pages, then pick the page.', 'Open the section in the list.', 'Change its colours, spacing, width and animation there. Anything you leave alone follows the page and the site.', 'Copy look / Paste look in the section menu moves a whole look to another section.'], go: { panel: 'pages' } },
  { group: 'Look', id: 'part-look', title: 'Change just one part of a section (a title, a card, a button)', words: 'part heading card button edit this tap preview',
    steps: ['Open the live preview and switch on Edit page.', 'Tap the part you want. Choose how much to change: the part itself, the card around it or the whole section.', 'The editor opens on that part with the cursor in the right box.'], go: { panel: 'pages' } },
  { group: 'Look', id: 'colours', title: 'Change the site colours', words: 'colour color theme brand dark light palette',
    steps: ['Design → Whole look → Palettes to pick a whole set of colours (or make one from a photo or your logo).', 'Design → Colours to change single colours for light and dark mode.', 'Press Publish when the preview looks right.'], go: { panel: 'style' } },
  { group: 'Look', id: 'fonts', title: 'Change fonts, sizes or the mood of the whole site', words: 'font text size mood style typography',
    steps: ['Design → Whole look for ready-made moods.', 'Design → Text and icons → Text for fonts and sizes.', 'Check the phone width before you publish.'], go: { panel: 'style' } },
  { group: 'Look', id: 'cards', title: 'Change how cards look, or align them in the centre', words: 'card cards corners padding height align centre center equal shadow',
    steps: ['For the whole site: Design → Cards and buttons → Cards.', 'For one page or one section: open it and use its card options (look, padding, equal height, alignment).', 'Card alignment centre only shows when the last row is not full.'], go: { panel: 'cards' } },
  { group: 'Look', id: 'spacing', title: 'Change spacing and width between sections', words: 'space gap padding width wide narrow rhythm calm bold editorial',
    steps: ['Whole site: Design → Sections → Spacing and width.', 'One page: open the page and choose its Page rhythm (Calm, Bold or Editorial).', 'One section: set its own spacing in the section editor.'], go: { panel: 'layout' } },
  { group: 'Look', id: 'hero-height', title: 'Change the height of a hero or hero carousel', words: 'hero banner carousel height tall short full screen px',
    steps: ['Pages and content → Pages, open the page, then the hero or carousel section.', 'Use Height (Full screen, Tall, Large, Medium, Small) or type an Exact height in px.', 'It is never taller than the visitor\'s screen.'], go: { panel: 'pages' } },
  { group: 'Look', id: 'buttons', title: 'Change how buttons look', words: 'button buttons shape colour hover',
    steps: ['Design → Cards and buttons → Buttons for the look of every button.', 'A single button\'s words and link are changed in the section it sits in.'], go: { panel: 'buttons' } },
  { group: 'Look', id: 'wa-icon', title: 'Show or hide the WhatsApp icon on buttons', words: 'whatsapp icon logo button chat green',
    steps: ['Every button that opens WhatsApp shows the WhatsApp icon by itself.', 'Design → Cards and buttons → Buttons → WhatsApp icon: the button\'s own colour, WhatsApp green, or no icon.', 'Publish to make it live.'], go: { panel: 'buttons' } },
  { group: 'Look', id: 'menu', title: 'Change the menu or the top of the page', words: 'menu header navigation logo links',
    steps: ['Design → Header, logo and menus for the menu, its style and the header button.', 'A page\'s place in the menu is set on the page itself (or in Site map).', 'Logo: Design → Header, logo and menus → Logo.'], go: { panel: 'headerMenu' } },
  /* Words and pictures */
  { group: 'Words and pictures', id: 'logo-products', title: 'Let visitors see their logo on giveaways', words: 'giveaway gift gifts product products mug logo preview mockup client visitor calibrate corners shop',
    steps: ['Pages and content → Products → Logo on the products. Switch it on and tick the category, for example Giveaways.', 'Add products from Library pictures, using photos with no logo on them.', 'Tap each product, drag the four corners onto the part that takes the logo, place our logo, then press Use this for every logo.', 'Products wait off the site until this is done. Publish when they are ready.'], go: { panel: 'shop' } },
  { group: 'Words and pictures', id: 'short-text', title: 'Show or hide the short description on cards', words: 'description hide show short text cards services excerpt',
    steps: ['Whole site: Design → Cards and buttons → Cards.', 'One page, section or single service: open it and use its short-description switch.', 'Publish to make it live.'], go: { panel: 'cards' } },
  { group: 'Words and pictures', id: 'ai-text', title: 'Write or improve a text with AI', words: 'ai write rewrite improve translate arabic',
    steps: ['In any text box press the AI button beside it.', 'Choose the style and length, read the suggestion and press Use this.', 'For bigger jobs: Writing help → AI writer.'], go: { panel: 'ai' } },
  { group: 'Words and pictures', id: 'service-texts', title: 'Rewrite the texts of a few services with AI', words: 'service services description short long reference write every overwrite',
    steps: ['Site care → Site check → Missing texts → Services.', 'Find the service, then press Again beside the text you want written again (add a note if you like).', 'Undo beside it brings the old text back. Write everything missing fills every gap at once.'], go: { panel: 'langcheck' } },
  { group: 'Words and pictures', id: 'missing-references', title: 'See which services have no reference for the AI', words: 'service facts references brief links missing empty services categories writing',
    steps: ['Writing help → Service facts for AI.', 'Each service opens on Missing reference: the ones with nothing written yet.', 'Open a service and write its brief or add links.'], go: { panel: 'svcRefs' } },
  { group: 'Words and pictures', id: 'missing-translation', title: 'Find and fill missing Arabic or English texts', words: 'arabic english translation missing language',
    steps: ['Site check → Missing texts.', 'Go there opens each missing box.', 'Fill the gaps with AI or type them.'], go: { panel: 'langcheck' } },
  { group: 'Words and pictures', id: 'add-photos', title: 'Add pictures or videos', words: 'photo picture image video upload library',
    steps: ['Library → All files, then Upload (or drop files in).', 'Pick a category so they can be used automatically.', 'In a section, choose a picture from the Library.'], go: { panel: 'media' } },
  { group: 'Words and pictures', id: 'edit-picture', title: 'Crop, turn or brighten a picture', words: 'crop rotate turn flip brightness contrast enhance sharpen edit picture photo resize',
    steps: ['Library → All files, then open the picture.', 'In Edit this picture: drag the crop box, turn or flip it, or move the Enhance sliders (Auto enhance does it for you).', 'Press Save as a copy (the original stays) or Replace this picture.'], go: { panel: 'media' } },
  { group: 'Words and pictures', id: 'label-pictures', title: 'Label pictures so only chosen ones are picked automatically', words: 'label labels auto rules category random picture',
    steps: ['All files → tick several pictures → Label….', 'In a section\'s Auto rules choose Only pictures labelled.'], go: { panel: 'media' } },
  { group: 'Words and pictures', id: 'stock', title: 'Find free stock photos', words: 'stock free photo unsplash pexels',
    steps: ['Library → Free stock photos.', 'Search, pick, and it is saved to your Library.'], go: { panel: 'stock' } },
  { group: 'Words and pictures', id: 'news', title: 'Add a news post or article', words: 'news blog article post write',
    steps: ['Pages and content → News and articles.', 'In the card at the top, choose a service and press Suggest topics, or type your own topic.', 'Press Write the article: English, Arabic and tags in one go. Or add a post by hand.', 'Posts stay drafts until you Publish.'], go: { panel: 'blog' } },
  { group: 'Words and pictures', id: 'news-several', title: 'Delete or publish several posts at once', words: 'news blog articles posts bulk select multiple many remove unpublish duplicate',
    steps: ['Pages and content → News and articles → Select several posts.', 'Tick the posts, or press All.', 'Press Delete, Duplicate, Mark published or Back to draft in the bar.', 'Press Publish to update the site.'], go: { panel: 'blog' } },
  /* Pages and links */
  { group: 'Pages and links', id: 'new-page', title: 'Add a new page', words: 'new page add create',
    steps: ['＋ New… at the top → Page.', 'Name it, choose where it sits in the menu and add sections.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'plan-page', title: 'Plan a page with help (suggested sections)', words: 'plan page wizard suggest sections help build guided questions',
    steps: ['Pages → New page (or ＋ New… → New page…) → Plan it with me.', 'Answer: what the page is, which service, what visitors should do, what you have, how long.', 'Tick, move or swap the suggested sections, then Make the page. Undo takes it back.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'replace-page', title: 'Replace an old page or pop-up with a new one', words: 'replace old page modal popup retarget links delete',
    steps: ['Open the old page and use Replace with another….', 'Pick the new page: buttons and links are moved over.', 'The old one is deleted after you confirm.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'links', title: 'Change where a button or link goes', words: 'link button url address connection',
    steps: ['Open the section that holds the button and change its Link.', 'What opens what lists every one in one place.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'reorder', title: 'Move, hide or delete a section', words: 'move order reorder hide delete remove section up down',
    steps: ['Pages and content → Pages → the page.', 'Use the arrows or drag to move; the section menu has Hide and Delete.', 'Deleting asks first, and Undo brings it back.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'print-prices', title: 'Give an instant price for a print product', words: 'print order form price quote rates business cards brochures envelopes instant',
    steps: ['Pages and content → Print order forms, then open the product.', 'Under Instant price, choose what the price depends on and fill the table. Type 0 for a choice that costs nothing extra.', 'Switch Show an instant price on, check it in the preview, then Publish.'], go: { panel: 'printForms' } },
  { group: 'Pages and links', id: 'print-rules', title: 'Say which print choices go together', words: 'print order form rules binding stapled glued perfect pages multiple of four cover included own custom size mm unavailable reason not together',
    steps: ['Pages and content → Print order forms, then open the product.', 'Under a question, open Rules: what goes with what. For a binding, set the pages in steps of, such as 4 for stapled.', 'Can\'t go with… blocks two choices together and shows visitors the reason. Under the size question you can let visitors set their own size.'], go: { panel: 'printForms' } },
  { group: 'Pages and links', id: 'digital-scenes', title: 'Show how your channels work together', words: 'digital scene knowledge hub base layers connected ecosystem channels physical to digital qr code scan phone update once opening hours agency concept',
    steps: ['Open the page, press ＋ where you want it and search for digital scene.', 'Choose Knowledge hub, Connected ecosystem, Physical to digital or Update once.', 'Write your own layers, channels, printed things or changes, and choose an object or a picture for each.', 'One or two scenes on a page are enough. Keep the line that calls it a concept.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'content-factory', title: 'Show one idea in every format', words: 'content factory digital scene workflow website post story email leaflet banner agency concept social media machine',
    steps: ['Open the page, press ＋ where you want it and search for content factory.', 'Under Ideas, write a few words and choose a picture for each idea. Visitors can try every one.', 'Switch off the places you don’t want to show.', 'Keep the line that calls it a concept, or write it in your own words.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'print-effects', title: 'Show inks, a sticker or a booklet being made', words: 'cmyk four inks colour separation sticker print and cut contour outline svg peel binding booklet stapled glued book print effect animation',
    steps: ['Open the page, press ＋ where you want it and search for inks, sticker or booklet.', 'Choose the picture and write the heading and words.', 'For a sticker, choose an outline or your own SVG file. For a booklet, choose stapled or glued.', 'Choose when it plays and how long it takes. Use one effect on a page, not several.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'print-webpage', title: 'Let a printer print a part of the page', words: 'print the webpage printer effect paper reveal ink animation large format skip play again replay scroll',
    steps: ['Open the page, press ＋ where you want it and search for printer. There is one for a part of the page and one for the opening.', 'Write the heading, words and button and choose a picture. They are ordinary content: the printer only covers them for a moment.', 'Choose when it prints (when it comes into view, with the scroll, or when visitors press a button), how long it takes, the material, the curve of the paper and the ink.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'print3d', title: 'Let clients choose their print in 3D', words: '3d booklet brochure visual order form paper types sizes finishing foil banner large print configurator person scale materials samples',
    steps: ['Open the page, press ＋ where you want it and search for 3D. There is an order form for every product or for one, paper sizes, large print sizes, paper types, finishing and large print materials.', 'A section you already have: open it and set Look to 3D.', 'The products, their choices, the picture on the front and what each choice looks like are in Pages and content → Print order forms.'], go: { panel: 'printForms' } },
  { group: 'Pages and links', id: 'siteStyles', title: 'Give a page one of the seven site styles', words: 'site style styles on screen cinema film on show 3d product on the wall poster on the cover magazine on press on the street on the table page look theme template creative switch change design',
    steps: ['Design → Whole look → Site styles.', 'New page: press Home, About or Service under a style. A page you have: choose it in Use it on a page. Its words, pictures and buttons move with it.', 'Its colours and titles changes the style for every page that uses it. Undo takes any of it back.'], go: { panel: 'style' } },
  { group: 'Pages and links', id: 'styleAll', title: 'Use one style on all pages', words: 'all pages one click whole site style at once convert hero services contact on screen on show on the wall on the cover on press on the street on the table standard look back',
    steps: ['Design → Whole look → Site styles → Use one style on all pages.', 'Pick the style, untick any page or part you want to leave as it is, then press the button. Only your draft changes.', 'Undo takes it all back. Later, Back to the standard look brings the old parts back with the words you have now.'], go: { panel: 'style' } },
  { group: 'Pages and links', id: 'tableLook', title: 'Give a page the On the table look', words: 'on the table style friendly creative page theme conversation doors drag photos blob piled cards',
    steps: ['Pages and content → Pages → New page → Ready-made starter → one of the three On the table pages. Or open a page → Page theme → On the table.', 'Add its parts with ＋: I need help with…, Two doors, Photos on the table, Conversation, Piled cards, Chat contact.', 'Change its four colours and title font in Page theme.'], go: { panel: 'pages' } },
  { group: 'Pages and links', id: 'popKind', title: 'Make a service\'s pop-up different', words: 'popup pop-up kind compare before after pick choose name engraving steps service',
    steps: ['Pages and content → Services and categories → the service → Its pop-up and page.', 'Choose What its pop-up lets people do: compare, pick one, your name on it, or steps.', 'Add its pictures and words. Until it is ready the pop-up stays as before.'], go: { panel: 'categories' } },
  { group: 'Pages and links', id: 'branches', title: 'Add a branch with its address and map', words: 'branch branches location office address map google maps directions hours',
    steps: ['Pages and content → Site basics → Branches → Add a branch.', 'Write its name, address, phone and hours. The map finds the address by itself.', 'For the exact spot, paste the coordinates or the “Embed a map” code from Google Maps.', 'Under Where they show, add the branches to a page, then Publish.'], go: { panel: 'branches' } },
  { group: 'Pages and links', id: 'needs', title: 'Add a client need to the solution finder', words: 'solutions needs finder by need by service quote',
    steps: ['Pages and content → Solution finder → Add a need.', 'Write what the client wants to do and one short line.', 'Add the services that help and drag them into order. The first three show on the card.'], go: { panel: 'needs' } },
  { group: 'Pages and links', id: 'services', title: 'Edit services and categories', words: 'services category group company tree',
    steps: ['Pages and content → Services and categories.', 'Open a service to change its name, descriptions, picture and reference.'], go: { panel: 'categories' } },
  { group: 'Pages and links', id: 'hero-slides', title: 'Change the hero slides', words: 'hero carousel slides slider',
    steps: ['Pages and content → Pages, open the page, then its Hero carousel section.', 'Open a slide to change it, add one at the end, or drag to reorder.'], go: { panel: 'pages', first: 'heroCarousel' } },
  { group: 'Pages and links', id: 'carousel-video', title: 'Make a video of a carousel', words: 'carousel film movie video reel story export record mp4 music arabic social hero slides',
    steps: ['Saved sections and carousels → My carousels, open the carousel and press Make a video. A carousel on a page gets there with Save to My carousels.', 'Choose the shape, the language, the logo and the music, then press Make the video and keep the tab in front.', 'Watch it, save it to the Library and pick a day under it. Use Chrome or Edge.'], go: { panel: 'carouselLib' } },
  { group: 'Pages and links', id: 'slide-ideas', title: 'Get ideas for new slides', words: 'carousel hero slides suggest ai write generate ideas services chatgpt',
    steps: ['Pages and content → Pages, open the page, then its Hero carousel section.', 'In Slide ideas, choose one or more services and press Suggest slides.', 'Tick the ideas you like and press Add. They join the carousel hidden: press the eye on a slide to show it.'], go: { panel: 'pages', first: 'heroCarousel' } },
  { group: 'Pages and links', id: 'slide-text-position', title: 'Centre the text or hide the title on slides', words: 'carousel hero title two columns side by side beside vertical middle without centre center align alignment flow buttons hide show subtitle eyebrow short paragraph',
    steps: ['Pages and content → Pages, open the page, then its Hero carousel section.', 'In Words on the slides, choose Text position, Flow place (under or beside the text), Flow position and Height on the picture, and switch the title, the small line or short paragraph off or on.', 'To change only one slide, open it under Slides: it has the same choices.'], go: { panel: 'pages', first: 'heroCarousel' } },
  { group: 'Pages and links', id: 'slide-picture-source', title: 'See which category a slide\'s picture comes from', words: 'carousel slider image source label category marked for the website',
    steps: ['Design → Carousels → Where the pictures come from.', 'Turn on "Show each picture\'s category on the slides", then open the preview or the live site.', 'Only you see the labels. Turn it off when you are done.'], go: { panel: 'carousels' } },
  /* Publishing and safety */
  { group: 'Publishing and safety', id: 'print-calculator', title: 'Work out the price of a print job', words: 'calculator price cost offset digital plate click paper large format banner square metre margin vat discount estimate quote profit voice speak say microphone',
    steps: ['Pages and content → Site basics → Print prices → Your costs. Type what each thing costs you, or press Read a filled file.', 'Set your margin, VAT, rounding and discounts in Margin, VAT and discounts.', 'In Price a job, press the microphone and say the job in English or Arabic, or type the size and quantity and choose the paper. Every cost line is shown under the price, and Copy for a client leaves the costs out.'], go: { panel: 'printCosts' } },
  { group: 'Publishing and safety', id: 'portfolio-pdf', title: 'Make a portfolio PDF for a client', words: 'portfolio pdf profile brochure booklet company work print shop bleed illustrator send share',
    steps: ['Open Clients and messages → Portfolio PDF and press New portfolio. The pages fill from your services and photos.', 'Pick the client, a template and the services to show.', 'Under Pages, choose the cover photo, change words and photos, move or hide pages.', 'Press Save as PDF, or For the print shop to add extra colour around the page and cut marks.'], go: { panel: 'portfolio' } },
  { group: 'Publishing and safety', id: 'company-profile', title: 'Make a company profile PDF', words: 'company profile pdf square machines machinery printing finishing workflow case study agency arabic english both capability',
    steps: ['Open Clients and messages → Portfolio PDF and press New company profile, or New Agency profile.', 'Under Template and colours, pick A4 landscape or square. Under Who it is for, pick English, Arabic or both.', 'Under Pages, open Printing machines and Finishing machines and add your own photos and figures. Empty ones say “to be added”.', 'Choose the cover photo, read the list of things to look at, then press Save as PDF.'], go: { panel: 'portfolio' } },
  { group: 'Publishing and safety', id: 'publish', title: 'Publish my changes', words: 'publish live go live draft',
    steps: ['Press Publish at the top. What changed? shows the list first.', 'The message says how long it took. The site rebuild follows within a minute or two.'], go: { panel: 'seo' } },
  { group: 'Publishing and safety', id: 'undo', title: 'Undo a mistake or restore an older version', words: 'undo restore backup earlier version revert',
    steps: ['Ctrl+Z (or the Undo arrow) goes back step by step.', 'Section menu → Earlier versions… restores one section.', 'Site care → Backups and versions restores the whole site.'], go: { panel: 'backups' } },
  { group: 'Publishing and safety', id: 'coming-soon', title: 'Hide the site behind a Coming soon page', words: 'under construction holding page maintenance private hide visitors client password offline spotlight',
    steps: ['Pages and content → Pages: open the list and pick Coming soon under Spotlight pages (or New page → Spotlight page → Coming soon).', 'Turn on "Show this page to visitors" and Publish.', 'Visitors see that page at every link. Sign in with your studio email and password to see the real site.'], go: { panel: 'pages' } },
  { group: 'Publishing and safety', id: 'spotlight', title: 'Show a seasonal greeting or a big offer for a few days', words: 'spotlight page temporary landing schedule ramadan eid national day ad campaign splash dates start end',
    steps: ['Pages and content → Pages → New page → Spotlight page, then Seasonal greeting or Big offer.', 'Change its words and pictures, choose Before the site or Instead of the site, and set the start and end.', 'Turn it on and Publish once. It appears and comes down by itself.'], go: { panel: 'pages' } },
  { group: 'Publishing and safety', id: 'two-devices', title: 'Work from a phone and a computer without losing changes', words: 'phone pc device sync conflict another window',
    steps: ['Both save to the same draft and are merged.', 'If two devices changed the same thing, a window asks which to keep.', 'Reload fresh (⋯ menu) if the studio says a newer version is ready.'], go: { panel: 'backups' } },
  { group: 'Publishing and safety', id: 'check', title: 'Check the site for problems', words: 'health check broken missing errors seo',
    steps: ['Site check → Health check lists what to fix, with a Go there button for each.', 'Google and sharing covers search titles, pictures and the sitemap.'], go: { panel: 'health' } },
  { group: 'Publishing and safety', id: 'replace-everywhere', title: 'Change a word or name everywhere', words: 'replace everywhere find word name rename',
    steps: ['Writing help → Replace everywhere.', 'Type the old and new words, check the list and apply. Undo is at the top.'], go: { panel: 'replace' } },
  { group: 'Publishing and safety', id: 'social', title: 'Make social posts from a news post or page', words: 'social post video one click instagram facebook linkedin',
    steps: ['Social → Make a post.', 'Pick the news post, service or page and press Make everything.', 'Change any picture or caption, then put it in the calendar.'], go: { panel: 'social' } },
  { group: 'Publishing and safety', id: 'post-now', title: 'Post to Facebook, Instagram or LinkedIn from the studio', words: 'post now buffer connect page facebook instagram linkedin share publish social key',
    steps: ['The first time: Social → Social settings → Connections, and follow the four steps.', 'Social → Calendar and saved → Posting calendar: open the post.', 'Press Post now, check the picture and text, and press Post now again.'], go: { panel: 'socialCal' } },
  { group: 'Publishing and safety', id: 'video-voiceover', title: 'Add a voice to a video', words: 'voiceover voice over record recording microphone mic speak narration elevenlabs speech sound sentence caption timing sync background music reel',
    steps: ['Social → Videos → Video maker (or Video templates), then open Voiceover and turn it on.', 'Write a sentence for each scene, press Record beside it and say it. Listen, then press Use this one.', 'Or make the voices elsewhere, for example in ElevenLabs, and press Add several voice files. Start each file name with its scene number (01, 02…).', 'Press This scene to listen. Change the pauses and speeds under Timing if you like.'], go: { panel: 'socialVideo' } },
];

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]+/g, ' ').replace(/\s+/g, ' ').trim();

/** The answers that match what was typed (every word must appear), best first; all of them in order when the box is empty. `allowed(panel)` hides jobs the role cannot open. */
export function searchHowto(q, allowed = /** @type {(p: string) => boolean} */ (() => true), list = HOWTO) {
  const words = norm(q).split(' ').filter(Boolean), ok = list.filter((x) => allowed(x.go.panel));
  if (!words.length) return ok;
  const score = (x) => {
    const t = norm(x.title), all = t + ' ' + norm(x.words) + ' ' + norm(x.group) + ' ' + norm(x.steps.join(' '));
    let s = 0;
    for (const w of words) { const stem = w.length > 3 ? w.replace(/(ing|es|s)$/, '') : w; if (!all.includes(stem)) return -1; s += t.includes(stem) ? 3 : norm(x.words).includes(stem) ? 2 : 1; }
    return s;
  };
  return ok.map((x) => [x, score(x)]).filter((p) => p[1] > 0).sort((a, b) => b[1] - a[1]).map((p) => p[0]);
}
/** Group the answers for display: [[group, [answers]]], in the list's order. */
export function groupHowto(list) {
  const m = new Map(); list.forEach((x) => { if (!m.has(x.group)) m.set(x.group, []); m.get(x.group).push(x); });
  return [...m];
}
