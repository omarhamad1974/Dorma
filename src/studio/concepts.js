/* ================= PAGE CONCEPTS · RULES =================
   Pure (no DOM; tested in tests/concepts.test.ts). A page concept is a recipe: an ordered list of ready sections
   (blocks.js TEMPLATES) for one way of telling a story (editorial, bento, case study…), from the Page concept
   catalogue. It is NOT a new engine: every concept is a plan in the same shape as the plans of pageplan.js, so
   "Plan a page with me" suggests, ticks, moves and swaps its sections exactly as it does for a page kind, nothing
   that needs something the site doesn't have is ticked, and the studio's Undo takes the page back.
   A concept is about the story; the page's purpose, the look (page theme, site style) and the content stay separate.
   `gap` = what the catalogue asks for that Dorma has no section for yet (the closest ready section stands in).
   pageplan.js reads CONCEPT_PLANS; pageplanpanel.js shows CONCEPTS beside the page kinds. */

/* Same row shape as pageplan.js S(): id = the slot, tid = template id, alts = other designs of the same kind,
   rank = how important (lower stays first when the page is short), why = the line shown beside it,
   need = a HAVE key (pageplan.js HAVE_KEYS) that must be ticked before the section is offered. */
const S = (id, tid, alts, rank, why, need = '') => ({ id, tid, alts, rank, why, need });
const HERO = (tid = 'hero-page', alts = ['hero-full']) => S('hero', tid, alts.filter((x) => x !== tid), 0, 'Opens the page with a heading and a picture.');

/** The four families of the catalogue. */
export const CONCEPT_FAMILIES = [
  { id: 'creative', label: 'Creative and corporate' },
  { id: 'production', label: 'Print and production' },
  { id: 'portfolio', label: 'Portfolio and solutions' },
  { id: 'commercial', label: 'Commercial and campaign' },
];

/** Version of every recipe below. A page made from one keeps this number in `page.concept`. */
export const CONCEPT_VERSION = 1;

/* The recipes. `say` is the plain-English line in the studio; `also` = other kinds of site it suits. */
const LIST = [
  { id: 'editorial', num: 1, family: 'creative', name: 'The Editorial', say: 'A typography-led story with generous whitespace: capabilities, selected work, a point of view.', also: 'Architecture, consulting, lifestyle',
    plan: [HERO('hero-page', ['hero-full', 'hero-classic']),
      S('caps', 'features', ['service-features', 'services-columns'], 1, 'What you do, in a few short points.'),
      S('work', 'gallery-masonry', ['gallery-mosaic', 'bento-work'], 2, 'Selected work, as a gallery.', 'pictures'),
      S('view', 'about-statement', ['image-right', 'story'], 3, 'Your point of view, in a few lines.')] },
  { id: 'bento', num: 2, family: 'creative', name: 'The Bento Grid', say: 'A modular overview of capabilities, a featured project and proof, in tiles of mixed sizes.', also: 'Creative studios, tech firms, professional services',
    plan: [HERO(),
      S('tiles', 'bento-services', ['bento-facts', 'services-tiles'], 1, 'Capabilities as a grid of mixed tiles.'),
      S('featured', 'bento-work', ['gallery-mosaic'], 2, 'A featured project and more work.', 'pictures'),
      S('facts', 'bento-facts', ['stats-since', 'stats'], 3, 'Your numbers as tiles, because you already show some.', 'numbers'),
      S('proof', 'logo-strip', ['logo-wall', 'quotes-3'], 4, 'Client logos as proof, because you have them.', 'logos'),
      S('explore', 'services-cards', ['services-tiles'], 5, 'The services under this page, to explore.', 'subs')] },
  { id: 'cinematic', num: 3, family: 'creative', name: 'The Cinematic Experience', say: 'A full-screen opening and big pictures or video: highlights, the story, behind the scenes.', also: 'Travel, hospitality, entertainment, events',
    plan: [HERO('hero-full', ['hero-page']),
      S('highlights', 'slider-work-3d', ['gallery-mosaic', 'gallery-masonry'], 1, 'Highlights as big moving pictures.', 'pictures'),
      S('story', 'image-right', ['image-left', 'image-big'], 2, 'The story, beside a large picture.'),
      S('bts', 'video-head', ['video-short', 'video-phone'], 3, 'Behind the scenes, as a video.', 'videos')] },
  { id: 'playground', num: 4, family: 'creative', name: 'The Creative Playground', say: 'Bold shapes and expressive type inside a steady grid: disciplines, a work wall, a manifesto.', also: 'Art studios, fashion, cultural campaigns',
    plan: [HERO('hero-page', ['hero-circle-dark', 'hero-full']),
      S('disciplines', 'cards-3', ['cards-overlay', 'cards-4-icons'], 1, 'Your disciplines as cards.'),
      S('wall', 'gallery-mosaic', ['gallery-masonry', 'bento-work'], 2, 'A wall of work.', 'pictures'),
      S('manifesto', 'strip-words', ['strip-two', 'about-statement'], 3, 'The studio manifesto in a moving strip of words.')] },
  { id: 'industrial', num: 5, family: 'production', name: 'Industrial Excellence', say: 'Machinery, capacity and proof: figures, equipment and technical capabilities.', also: 'Manufacturers, engineering, logistics',
    plan: [HERO('hero-page', ['hero-full']),
      S('figures', 'stats-since', ['stats', 'giant-numbers'], 1, 'Capability figures, because you already show numbers on the site.', 'numbers'),
      S('equipment', 'cards-3', ['services-cards', 'bento-services'], 2, 'Your equipment, one card each (you add the machines).'),
      S('tech', 'specs-rows', ['specs-cards', 'service-features'], 3, 'Technical capabilities as label and value rows (you add the values).'),
      S('proof', 'logo-strip', ['logo-wall', 'quotes-3'], 4, 'Client logos as proof, because you have them.', 'logos')] },
  { id: 'material', num: 6, family: 'production', name: 'The Material Experience', say: 'Samples first: materials and finishes, a before and after, where they are used.', also: 'Materials, furniture, interiors, beauty',
    plan: [HERO(),
      S('materials', 'materials-soft', ['paper-types'], 1, 'Materials and finishes to choose from (you add them).'),
      S('compare', 'compare', ['before-after'], 2, 'Finishes side by side, because you have labelled pairs.', 'pairs'),
      S('apps', 'gallery-masonry', ['gallery-mosaic', 'bento-work'], 3, 'Where they are used.', 'pictures'),
      S('sizes', 'paper-sizes', ['paper-types'], 5, 'A guide to sizes, so clients ask for the right one.')] },
  { id: 'process', num: 7, family: 'production', name: 'From Concept to Delivery', say: 'A clear path from brief to delivery: the stages, each step in detail, quality checks.', also: 'Professional services, construction, onboarding',
    plan: [HERO(),
      S('map', 'steps-print', ['steps', 'steps-cards', 'steps-agency'], 1, 'The stages, in order.'),
      S('detail', 'story', ['project-steps', 'tabs-pills', 'service-article'], 2, 'Each step in detail.'),
      S('qc', 'service-features', ['features', 'cards-4-icons'], 3, 'Quality checkpoints, in short points.'),
      S('faq', 'faq-print', ['faq', 'faq-2col'], 5, 'Answers to the usual questions.')] },
  { id: 'showroom', num: 8, family: 'production', name: 'The Product Showroom', say: 'A browsable display of products: categories, a grid, a featured product.', also: 'Retail, wholesale, furniture, equipment',
    plan: [HERO(),
      S('grid', 'shop-grid', ['shop-side', 'shop-cards', 'shop-compact'], 1, 'Your products with filters and the wish list.'),
      S('featured', 'image-right', ['image-left', 'image-big'], 2, 'A featured product, beside its picture.'),
      S('picks', 'shop-picks', [], 4, 'Your picks: what the visitor chose, ready to send.'),
      S('faq', 'faq', ['faq-2col', 'faq-print'], 5, 'Answers before they ask.')] },
  { id: 'case-study', num: 9, family: 'portfolio', name: 'The Case Study', say: 'How a client’s challenge was solved: brief, solution, the work, the result and the next project.', also: 'Agencies, consulting, construction',
    plan: [HERO(),
      S('brief', 'case-overview', ['image-right'], 1, 'The client’s need and what you made.'),
      S('solution', 'case-story', ['steps', 'project-steps'], 2, 'What you did, step by step.'),
      S('gallery', 'case-gallery', ['gallery-masonry', 'bento-work'], 2, 'The project’s pictures.', 'pictures'),
      S('results', 'case-results', ['case-quote', 'stats'], 3, 'The result (you add only what is true).'),
      S('next', 'cta-similar', ['related-auto'], 4, 'Another project or a similar one.')] },
  { id: 'transformation', num: 10, family: 'portfolio', name: 'The Transformation', say: 'Before and after: the original, the finished result, what changed.', also: 'Renovations, design, restoration',
    plan: [HERO(),
      S('compare', 'compare', ['before-after'], 1, 'The before and after slider (you add the two pictures).'),
      S('changed', 'service-features', ['features', 'cards-4-icons'], 2, 'What changed, in short points.'),
      S('detail', 'gallery-mosaic', ['gallery-masonry', 'slider-work-3d'], 3, 'Detail pictures of the finished work.', 'pictures')] },
  { id: 'interactive', num: 11, family: 'portfolio', name: 'The Interactive Showcase', say: 'One object to turn and inspect: the 3D model, its materials and views, its details.', also: 'Industrial products, architecture, exhibitions',
    plan: [HERO(),
      S('model', 'model-hero', ['turn-box', 'turn-models', 'turn-mug'], 1, 'A 3D object to turn and look at.'),
      S('views', 'model-gallery', ['model-gallery-list', 'model-try-logo'], 2, 'More models and views.'),
      S('materials', 'materials-soft', ['paper-types'], 3, 'Materials and finishes (you add them).'),
      S('details', 'model-tour', ['model-menu'], 4, 'Points on the object, one tap each.'),
      S('dims', 'specs-cards', ['specs-rows'], 5, 'Dimensions and key facts (you add the values).')] },
  { id: 'industry', num: 12, family: 'portfolio', name: 'Industry Solutions', say: 'A sector’s needs matched with your services and projects.', also: 'B2B companies, training providers, consultancies',
    gap: 'There is no sector record yet: the needs come from the Client needs tab.',
    plan: [HERO(),
      S('needs', 'planner-tiles', ['finder'], 1, 'Common needs, as tiles that lead to the right service.'),
      S('solutions', 'finder', ['services-cards', 'tabs-services'], 2, 'Needs matched with your services.'),
      S('projects', 'case-gallery', ['gallery-masonry', 'bento-work'], 3, 'Relevant projects.', 'pictures'),
      S('related', 'related-auto', [], 4, 'Other services close to this one (fills itself).')] },
  { id: 'configurator', num: 13, family: 'commercial', name: 'Build Your Product', say: 'Choose the options, see the preview, then ask for a price.', also: 'Custom furniture, apparel, packaging',
    gap: 'The ready choosers are for print products; another kind of product needs its own form.',
    plan: [HERO(),
      S('config', 'print-forms', ['print-3d', 'brief-size', 'brief-paper'], 1, 'The choices and the preview, then the request.'),
      S('guide', 'paper-sizes', ['paper-types', 'materials-soft'], 3, 'A guide to help them choose.'),
      S('faq', 'faq-print', ['faq', 'faq-2col'], 4, 'Answers to the usual questions.')] },
  { id: 'collection', num: 14, family: 'commercial', name: 'The Collection', say: 'A curated set of products for one occasion: the sets, what is in each, ideas to customise.', also: 'Hospitality, retail, seasonal collections',
    gap: 'Sets are packages or offer cards; there is no “bundle” record that an enquiry can name yet.',
    plan: [HERO('hero-page', ['hero-full']),
      S('sets', 'packages-3', ['offer-cards', 'shop-cards', 'services-cards'], 1, 'The curated sets, side by side.'),
      S('included', 'features', ['service-features', 'cards-4-icons'], 2, 'What is included, in short points.'),
      S('ideas', 'gallery-mosaic', ['gallery-masonry', 'bento-work'], 3, 'Ideas to customise them.', 'pictures')] },
  { id: 'campaign', num: 15, family: 'commercial', name: 'The Campaign', say: 'One offer and one clear action: why it matters, proof, what is included.', also: 'Lead generation, launches, local services',
    plan: [HERO('hero-full', ['hero-page']),
      S('offer', 'offer-band', ['cta-whatsapp-offer', 'offer-cards'], 1, 'The offer in one band.'),
      S('why', 'image-right', ['image-left', 'image-big'], 2, 'Why it matters, beside a picture.'),
      S('proof', 'quotes', ['quotes-3', 'logo-strip'], 3, 'Clients’ words, because you have some on the site.', 'quotes'),
      S('included', 'features', ['service-features', 'cards-4-icons'], 4, 'What is included, in short points.')] },
  { id: 'knowledge', num: 16, family: 'commercial', name: 'The Knowledge Hub', say: 'Guides and articles that lead to your services: a featured article, the list, a recommended guide.', also: 'Publishing, education, professional services',
    gap: 'Articles can be filtered but there is no search box on the public site yet.',
    plan: [HERO(),
      S('featured', 'news-slider', ['news-latest'], 1, 'The latest article, up front.'),
      S('list', 'news-cards', ['news-page', 'slider-news-cards'], 2, 'The article list.'),
      S('guide', 'article', ['service-article'], 3, 'A recommended guide, in full.'),
      S('related', 'related-auto', [], 4, 'Services close to this topic (fills itself).')] },
  /* 17: one concept, three voices (catalogue p. 20). The three are listed as separate concepts so each can be picked
     directly; they share the number 17 and the same eight slots in the catalogue. */
  { id: 'corporate-story', num: 17, family: 'creative', name: 'The Corporate Story · industrial', say: 'About us for a production company: numbers, capabilities, the journey.', also: 'Corporate, manufacturing, professional services', variant: 'industrial',
    plan: [HERO(),
      S('about', 'about-statement', ['image-right', 'division-intro'], 1, 'Who you are, in a few lines.'),
      S('numbers', 'stats-since', ['stats', 'giant-numbers'], 1, 'The company in numbers, because you already show some.', 'numbers'),
      S('caps', 'services-cards', ['bento-services', 'services-tiles'], 2, 'Your capabilities, from your services.', 'subs'),
      S('journey', 'story', ['steps-agency', 'steps'], 3, 'Your journey, in order (you add the dates; none are made up).'),
      S('clients', 'logo-strip', ['logo-wall', 'quotes-3'], 4, 'Client logos, because you have them.', 'logos')] },
  { id: 'corporate-story-creative', num: 17, family: 'creative', name: 'The Corporate Story · creative', say: 'About us for an agency or studio: the people, the way you work, what you do.', also: 'Agencies, studios', variant: 'creative',
    plan: [HERO(),
      S('about', 'about-statement', ['image-right', 'division-intro'], 1, 'Who you are, in a few lines.'),
      S('people', 'team', ['team-round'], 1, 'The people behind the work (you add them).'),
      S('approach', 'steps-agency', ['story', 'steps'], 2, 'How you work.'),
      S('caps', 'services-cards', ['bento-services', 'services-tiles'], 3, 'What you do, from your services.', 'subs'),
      S('work', 'bento-work', ['gallery-masonry', 'gallery-mosaic'], 4, 'A look at your work.', 'pictures')] },
  { id: 'corporate-story-executive', num: 17, family: 'creative', name: 'The Corporate Story · executive', say: 'About us for a company profile: the journey, leadership and client proof.', also: 'Corporate profiles', variant: 'executive',
    plan: [HERO(),
      S('about', 'about-statement', ['image-right', 'division-intro'], 1, 'Who you are, in a few lines.'),
      S('journey', 'story', ['steps-agency', 'steps'], 1, 'Your journey, in order (you add the dates; none are made up).'),
      S('leaders', 'team', ['team-round'], 2, 'Leadership (you add them).'),
      S('proof', 'logo-strip', ['logo-wall', 'quotes-3'], 3, 'Client logos, because you have them.', 'logos'),
      S('quotes', 'quotes', ['quotes-3'], 4, 'Clients’ words, because you have some on the site.', 'quotes')] },
];

/** The id a page kind carries when it is a concept (so pageplan.js can tell a concept from a page kind). */
export const CONCEPT_PREFIX = 'concept:';
const kindOf = (id) => CONCEPT_PREFIX + id;

/** For the studio: [{ id ('concept:editorial'), num, family, name, say, also, gap, variant }] in catalogue order. */
export const CONCEPTS = LIST.map(({ plan, ...c }) => ({ ...c, id: kindOf(c.id), concept: c.id }));
/** Plans for pageplan.js, keyed by page kind ('concept:editorial'). */
export const CONCEPT_PLANS = Object.fromEntries(LIST.map((c) => [kindOf(c.id), c.plan]));

export const isConcept = (kind) => typeof kind === 'string' && Object.prototype.hasOwnProperty.call(CONCEPT_PLANS, kind);
export const conceptByKind = (kind) => CONCEPTS.find((c) => c.id === kind) || null;
/** What a page made from a concept remembers (page.concept): which recipe and which version of it. */
export const conceptStamp = (kind) => { const c = conceptByKind(kind); return c ? { id: c.concept, version: CONCEPT_VERSION } : null; };
/** The concepts of one family, in catalogue order (the three Corporate Story voices stay together). */
export const conceptsIn = (family) => CONCEPTS.filter((c) => c.family === family);
