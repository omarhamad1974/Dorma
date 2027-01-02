# Dorma: the full system guide

This document explains the whole Dorma system to someone who has never seen it: a developer, another AI assistant or a new team member. It says what the system is, how it is built, what every part does, how the data is shaped, how work gets live, and what the limits are.

It follows the code on `main` as of **31 December 2026** (up to pull request #323).

**The other documents**
- [`admin-manual.md`](admin-manual.md): how to use every screen, step by step.
- [`future-plans.md`](future-plans.md): what is planned, parked, or waiting for a decision.
- [`HANDOFF.md`](HANDOFF.md): the working log for the next developer or AI session (what was done when, and why).
- [`../CLAUDE.md`](../CLAUDE.md): the short guide to the code; the code map, file by file, is in [`map/`](map/).

**Contents**
1. [In one page](#1-in-one-page)
2. [How it is built](#2-how-it-is-built)
3. [The data: one settings document](#3-the-data-one-settings-document)
4. [The database, storage and server functions](#4-the-database-storage-and-server-functions)
5. [How a change goes live](#5-how-a-change-goes-live)
6. [The content model](#6-the-content-model)
7. [Every section type](#7-every-section-type)
8. [The studio, area by area](#8-the-studio-area-by-area)
9. [Design, looks and motion](#9-design-looks-and-motion)
10. [AI, voice and automatic design](#10-ai-voice-and-automatic-design)
11. [Social, carousels and video](#11-social-carousels-and-video)
12. [Print ordering and pricing](#12-print-ordering-and-pricing)
13. [Clients and sales](#13-clients-and-sales)
14. [More than one website](#14-more-than-one-website)
15. [Team, roles and the team board](#15-team-roles-and-the-team-board)
16. [Languages, accessibility and weak devices](#16-languages-accessibility-and-weak-devices)
17. [Security and privacy](#17-security-and-privacy)
18. [Limits, keys and set-up](#18-limits-keys-and-set-up)
19. [Working on the code](#19-working-on-the-code)
20. [Rules that must be kept](#20-rules-that-must-be-kept)
21. [Known gaps and things not tried](#21-known-gaps-and-things-not-tried)
22. [Glossary](#22-glossary)

---

## 1. In one page

**What it is.** Dorma is two things in one code base:
1. The public website of **Dorma Advertising** (established 2000, two divisions: Agency, and Print and Production), in English and Arabic.
2. A **studio** at `/#admin`: a complete website builder that runs in the browser, where non-technical people edit everything without touching code. The studio is now a product of its own. It can make and run other websites, posts, videos, client presentations, price calculations and PDFs.

**The idea behind it.** The whole website is **one JSON settings document**. The browser reads it and draws the site. The studio edits a **draft** of it, and **Publish** copies the draft to **live**. There is no server of our own and no page builder running somewhere: the build is a folder of static files, and Supabase (a hosted database) keeps the documents, sign-ins and uploads.

```
 Studio (/#admin) ── autosave ──► Supabase: draft
                                      │ Publish
                                      ▼
                                 Supabase: live ──► visitors' browsers draw the site
                                      │
                                      ▼
                      GitHub Actions builds ready-made pages ──► GitHub Pages ──► visitors and Google
```

**What makes it unusual**
- **No paid services.** GitHub Pages, Supabase's free plan, free AI models and work done in the visitor's or editor's own browser.
- **Everything is controlled from the studio.** No content, colour or timing is fixed in the code.
- **Everything visitors read is bilingual** (English and Arabic, right to left).
- **Nothing is invented.** The AI and the ready designs never make up clients, results or numbers.
- **3D, print effects and showpieces** with small free libraries that load only on the page that uses them.

**Addresses**

| Address | What opens |
|---|---|
| `https://omarhamad1974.github.io/Dorma/` | The public site |
| `…/#admin` | The studio (sign-in needed) |
| `…/ar/…` | The ready-made Arabic pages |
| `…/?site=<id>#admin` | The studio of another website |
| `…/site/<id>/` | Another website, once it is published |
| `…/#for/<code>` | A private presentation for one client |
| `…/#client` | Sign-in for clients |
| `…/#dish` | The team board alone |
| `…/#drop/<token>` | A guest's upload page for one task |
| `…/?c=<tag>` | Any page, counted for a campaign |

---

## 2. How it is built

| Part | Role |
|---|---|
| **GitHub repository** `omarhamad1974/dorma` (public) | All the code. `main` is live: merging a pull request deploys it. |
| **Vite + TypeScript and JavaScript** | Builds the site and studio into static files. No React or other framework: plain DOM code. |
| **GitHub Pages** | Hosts the site. The Pages **source must stay "GitHub Actions"**; switching it to a branch once gave a white screen. |
| **GitHub Actions** | Four workflows, below. |
| **Supabase** (free plan, Frankfurt, project `uhytsroauemdkuanwdoh`) | Postgres database, sign-in, file storage, edge functions. |

**Size:** about 88,000 lines in `src/`, about 2,410 tests, 36 database migrations, 7 edge functions, 136 section types and more than 220 ready-made sections.

### Libraries (all free)

| Library | Used for |
|---|---|
| GSAP (with SplitText, MorphSVG, DrawSVG) | Animation, text arrivals, moving shapes and lines |
| Lenis | Smooth scrolling |
| OGL | All WebGL and 3D: 3D hero, objects, models, halls, print builder. **The only 3D library: don't add a second one** |
| Swiper | The 3D slider |
| PhotoSwipe | Enlarged photos |
| lottie-web | Lottie animations |
| SortableJS | Drag and drop in the studio |
| Fuse.js | Forgiving search |
| mediabunny | Writing video files frame by frame |
| gifenc | Animated GIFs of mock-ups |
| supabase-js | Database, sign-in, storage |
| Transformers.js (loaded from a CDN when used) | Speech to subtitles and picture cut-outs, in the browser |

Heavy ones load with `import()` only when a page or tool needs them.

### Workflows

| File | When | What |
|---|---|---|
| `pages.yml` | Merge to `main`, after a Publish, every 15 minutes (only builds when something is new), or by hand | Tests, builds, pre-renders static pages, deploys to GitHub Pages |
| `supabase.yml` | Pull requests and merges that touch `supabase/` | On a pull request: type-checks the functions and applies every migration to a throwaway database. On merge: applies new migrations to live, deploys the functions, uploads `public/brand/` |
| `keep-alive.yml` | Daily at 05:23 UTC | Pings Supabase so the free project doesn't pause |
| `deliver.yml` | From the studio (Client hosting) | Builds a site for a client's own hosting. Has not been run yet |

GitHub switches scheduled jobs off after 60 days without changes to the repository. They are turned on again under Actions.

### Work that runs in the editor's browser
Free, and no server is involved: subtitles from speech, picture cut-outs, the picture editor, picture shrinking before upload, product mock-ups, videos and post pictures, PDFs, the logo drawn on products, palettes read from a photo, the "studio rules" side of Da Vinci, and most voice commands.

---

## 3. The data: one settings document

Everything about a site sits in one JSON object, called `cfg` in the code. `normalize(cfg)` in `src/studio/data.js` fills in defaults for anything missing, so a document saved long ago still opens. **Every new setting needs a default there.**

| Key | Holds |
|---|---|
| `site` | Brand name, home page, languages, contact numbers, header button, forms, footer, breadcrumbs, logos, search settings (`seo`), automatic service pop-up words |
| `pages[]` | Each page: `id`, `title {en,ar}`, `nav` (in the menu), `layout`, `sections[]`, category, page theme, own look, `spot` (temporary page) |
| `modals[]` | Pop-ups |
| `flows[]` | Step buttons, reusable by id |
| `blocks[]` | Saved sections (the data keeps the old word *block*) |
| `adCarousels[]` | My carousels |
| `categories[]` | One tree for the whole site: services and Library folders. A service's own record lives here (texts, icon, colour, 3D model, pop-up, writing reference) |
| `media[]` | The Library: every picture, video, sound, PDF, animation and 3D model, with its own settings |
| `posts[]` | News and articles |
| `products[]`, `shop`, `catalogues[]` | Products, shop and wish list settings, print order forms (`shop.print`), logo on products (`shop.logo`), chosen sets of products |
| `needs[]` | Client needs for the solution finder |
| `branches[]` | Company branches |
| `campaigns[]` | Campaign builder |
| `icons[]` | Icons the site uses |
| `theme`, `colorMode`, `motion`, `loader` | Design for the whole site: colours, fonts, text scale, sections, dark and light mode, motion, loading screen |
| `styles[]`, `davinci` | Saved styles; designs kept with a thumbs up in Da Vinci (`sections`, `styles`, `pages`, `popups`, `homes`) and what got a thumbs down (`no`) |
| `bottomBar`, `waButton` | Phone bottom menu, floating WhatsApp button |
| `ai`, `glossary` | AI settings, notes, lengths, service house rules; approved wording |
| `mockups`, `proposalKit`, `stock`, `uploads`, `health`, `backups` | Settings of those tools |

**Text** is stored as `{ "en": "…", "ar": "…" }`.

**A button** is a label plus an action: `{ "type": "page", "target": "services" }`. Action types: `none`, `modal` (pop-up), `page` (with an optional place on it), `post`, `doc`, `slide`, `url`, `call`, `whatsapp`, `email`, `menu`, `top`.

**A section** is an object with a `type` and that type's own fields, for example:

```json
{ "id": "s1", "type": "cards", "title": { "en": "What we do", "ar": "ماذا نقدم" },
  "items": [ { "title": { "en": "Printing", "ar": "الطباعة" }, "media": "pic-12",
               "action": { "type": "page", "target": "printing" } } ] }
```

### What is worked out when the page is drawn
Some content is never stored as a copy. `renderSite` fills it in on a copy of the settings:
- services sections, carousels and pop-ups that follow the **services tree**;
- **automatic pictures** from a category;
- **motion levels**, **page themes** and hidden services;
- the rule *only pictures marked For the website*.

So one change in the tree or the Library reaches every place.

### What is never in this document
The live document can be read by anyone. Private things are therefore in their own tables: client names and presentations, messages, deals, print costs and visitor price rates, the social plan, team accounts and the Buffer key.

---

## 4. The database, storage and server functions

Schema changes are numbered SQL files in `supabase/migrations/` (latest `0036`). Never edit one that is live: add a new one. Every table has row level security.

### Tables

| Table | Holds |
|---|---|
| `site_config` | Dorma's `draft` and `live` documents, with a revision number and which device saved last |
| `site_versions` | Every Publish, snapshot and safety copy |
| `sites`, `site_kits` | Other websites made in this studio; saved kits |
| `editors`, `studio_roles`, `change_log` | Who can use the studio, roles, who changed what |
| `enquiries` | Messages, quote requests, project briefs and print requests from the site |
| `proposals`, `proposal_opens` | Presentations, price offers, client catalogues, portfolio and company profile PDFs; how often they were opened |
| `clients`, `client_accounts`, `client_sessions` | Clients and leads; their sign-ins |
| `wishlists` | Wish lists and catalogue selections |
| `deals` | The sales board |
| `campaign_visits` | Visits per campaign tag |
| `social_plan` | The posting calendar and saved work |
| `social_connection`, `social_sends` | The Buffer key (no account can read it); one row per attempt to post, so nothing goes out twice |
| `print_rates`, `print_rules` | Private prices behind the visitors' instant price; the rules each request was priced with |
| `print_costs` | The team's private cost lists for the print price calculator |
| `dish_plates`, `dish_tasks`, `dish_notes`, `dish_files`, `dish_links`, `dish_sounds` | The team board |
| `ai_usage`, `ai_archive` | Daily AI count per editor; saved AI texts |
| `delivery_plan` | Client hosting targets |
| `keepalive_log` | The daily pings |
| `rfqs` | Left from the old *Price requests* feature, removed from the studio on 27 December. Empty and unused |

### Storage
One public bucket, `media`, holds uploads: up to **25 MB a file** (pictures, videos, music, PDFs, Lottie, `.glb` models), 1 GB in total on the free plan. Files that belong to the code sit in `public/library/` (the ready 3D models and the Agency work photos, for example).

### Edge functions (Deno)

| Function | Does |
|---|---|
| `ai-write` | All AI: write, improve, translate, describe a picture, fill many boxes, translate many, service texts, articles, article topics, slide ideas, voice commands, reading a reference site, Da Vinci ideas |
| `stock-search` | Free photos from Pexels, Pixabay and Unsplash |
| `rebuild` | Asks GitHub to rebuild the static pages right after Publish |
| `deliver` | Starts a client hosting build and keeps upload logins as encrypted GitHub secrets |
| `team` | Adds people, passwords and usernames (owner only) |
| `social-post` | Post now, through Buffer |
| `dish-drop` | Uploads for the team board: guests, members, temporary accounts |

---

## 5. How a change goes live

### Content (the studio)
1. Every edit saves to the **draft** about a second later.
2. **Live preview** or **Full page** shows the draft. Visitors don't see it.
3. **Publish** checks what is already live, then copies the draft to live. Visitors get it straight away.
4. A **version** is saved (30 are kept unless changed; pinned ones stay).
5. `rebuild` starts the static page build; about 3 minutes later the ready-made pages match.

Someone who can edit but not publish sees **Send for approval**.

**Two devices at once.** Every draft change raises a revision number. A save based on an older draft is refused; the studio then combines the two sets of edits. When both changed the same thing it asks: load theirs, keep mine (theirs is saved first) or download mine.

### Static pages
`scripts/prerender.mjs` opens the built site in a headless browser and saves every page and published post as HTML, in English and Arabic, with `sitemap.xml`, `robots.txt` and `site-data.json`. Visitors first get that copy, then fresh content from Supabase if it answers within about 1.5 seconds. If Supabase is asleep, the copy keeps the site working. Presentations, client pages and the studio are never built.

### Code
Branch → pull request → checks → merge into `main` → deployed. Merging is only done when Omar says so.

### Undoing a mistake
Undo and Redo during a visit, **Earlier versions…** on one section, and **Site care → Backups and versions** for whole versions. A safety copy is made before every large automatic change.

---

## 6. The content model

**Page → section → element.** A page is a stack of sections; a section holds elements (words, pictures, flows, buttons, a logo).

**Pages.** Title, address, place in the menu, category, parent for breadcrumbs, top of the page (hero, banner or nothing), page theme, own look and motion level. News posts are pages too. A **spotlight page** is a temporary page with dates: Coming soon (it can hide the whole site), a seasonal greeting or an offer, shown instead of the site or before it.

**Hero carousels.** A section whose slides act like small pages. A slide has its own picture or video, words, colours, timing and **its own flow**, with no maximum time on screen. The flow buttons can open things, or be **steps** that change the slide itself. A slide change can be a wipe, fade, zoom, **printed dots**, or a **walk through a 3D hall**, and a **3D object** can move with every slide and step.

**Flows (step buttons).** A row of buttons or items that tells a story. They are not slide navigation. Designs: row, circle, vertical timeline, step path, honeycomb, gearbox, tabs and more, each *simple* or *big and moving*.

**Pop-ups.** Five types: media, gallery, flow, service list, and built from sections. A service can have an automatic pop-up.

**Saved sections.** Any section kept for reuse. A **linked** place follows the original; a **copy** stands alone. They can also stand inside a Free layout.

**Free layout.** A section where boxes (text, picture, buttons, shape, icon, flow, logo, saved section) are placed on a grid of 12 columns on computers, 6 on tablets and 4 on phones.

**The one category tree.** Used by the Library, pages, sections, posts, products and Social:
- a main category marked *This is a service* starts the **services tree**, up to four levels: company › service group › service › type;
- the rest are **Library folders**, two levels;
- **Unclassified** always exists.

**A service is one record.** Its tree entry holds the name, short name, short and detailed description, icon, colour, cover, sentences, 3D model, writing reference, page, how it opens (page or pop-up), its pop-up kind and its buttons. Every card, slide, menu and pop-up about it reads from there. *Hidden for now* takes it off the site everywhere.

**Client needs.** What a client wants to do ("Opening a store") pointing at services. The **solution finder** shows both ways in: by need and by service.

**The Library.** Pictures, videos, music, documents, Lottie animations and 3D models. Each has a category, labels, focus point, alt text, colour filter, soft edges, photo look, subtitles, *Used in* and a **For the website** mark. Files made in Social are kept apart from the rest.

---

## 7. Every section type

125 types on 27 December 2026. The name in code is what `type` holds.

**Openings** (6)
- `heroCarousel`: Hero carousel
- `pageBanner`: Banner (top of a page, instead of the hero)
- `hero`: Hero
- `banner`: Wide banner
- `spotCover`: Spotlight cover (logo, words and buttons over changing pictures)
- `hero3d`: 3D hero (moving picture)

**Words, pictures and lists** (29)
- `chapters`: Chapters
- `stats`: Numbers
- `about`: About
- `clients`: Clients
- `grid`: Card grid
- `accordion`: Accordion
- `timeline`: Timeline
- `flowStrip`: Flow strip
- `division`: Division (image, text, button and linked items)
- `cta`: Call to action (heading and button)
- `photo`: Image (one picture: size, shape, filter)
- `video`: Video (YouTube)
- `logo`: Logo (size and animation)
- `features`: Feature list (grid of items with icons)
- `quotes`: Testimonials
- `article`: Text article
- `gallery`: Photo grid (filters, click to enlarge)
- `cards`: Cards (picture, heading, text, button)
- `imageText`: Image and text
- `faq`: Questions and answers (FAQ)
- `team`: Team (photos, names, roles)
- `logoWall`: Logo wall (client or partner logos)
- `steps`: Steps (how it works)
- `tabs`: Tabs
- `hotspots`: Photo with points to tap
- `magnifier`: Magnifying glass over a photo
- `beforeAfter`: Before and after slider
- `marquee`: Moving strip (logos, words)
- `bento`: Tile grid (mixed sizes)
- `slider3d`: 3D slider (coverflow, cards, cube)
- `lottie`: Animation (Lottie)

**Services, needs and forms** (9)
- `services`: Services (groups with their services)
- `scratch`: Scratch to reveal (a picture under a layer to scratch off)
- `checklist`: Checklist to an enquiry (tick, review, send), as a list or as puzzle pieces
- `quote`: Quote request form
- `contact`: Contact form (messages go to Clients and messages → Messages)
- `brief`: Project brief form (step by step, to the Inbox)
- `planner`: What are you planning? (occasions → services → brief)
- `finder`: Solution finder (By need · By service)
- `branches`: Branches (address, phone, hours and map)
- `related`: You may also like (related services, pages, news, products)

**Shop, print and materials** (6)
- `catalog`: Catalog (items with filters and quote requests)
- `printForms`: Print order forms (in 3D or tick boxes, instant price)
- `materials`: Materials and finishes explorer
- `paperSizes`: Paper sizes guide (A4, A5, A3… drawn to scale)
- `shop`: Shop (products with filters and a wish list)
- `picks`: Your picks (what visitors hearted, then ask about it)

**News** (1)
- `blog`: Blog posts

**3D** (5)
- `turn3d`: 3D object on scroll
- `modelHero`: 3D opening (one large model)
- `modelGallery`: 3D model gallery (pick one to turn it)
- `modelTour`: 3D tour (points to tap on a model)
- `modelMenu`: 3D service menu (your services, each with a model)

**Print effects** (4)
- `cmykReveal`: CMYK reveal (a picture goes on in four inks)
- `cutReveal`: Print and cut (a sticker is printed, cut and applied)
- `bindReveal`: Binding (sheets become a booklet)
- `printReveal`: Print the webpage (a printer prints this part)

**Digital scenes** (5)
- `sceneFactory`: Content factory (one idea in every format)
- `sceneHub`: Knowledge hub (everything about you in one place)
- `sceneEcosystem`: Connected ecosystem (your channels around you)
- `scenePhysical`: Physical to digital (a printed code opens a page)
- `sceneUpdate`: Update once (one change, new everywhere)

**Moving parts that follow the page style** (6)
- `infiniteCanvas`, `bigType`, `tunnel`, `glassNav`: the four website openings (open board, picture inside giant words, tunnel of posters, glass cards)
- `styleSlides`: Carousel in the page's style (film, cards, posters, magazine, wide, expanding panels, filmstrip with stages, round window, card dealer, rolling billboard)
- `styleDots`: Opening made of moving dots
- `styleScreens`: Your work on a computer, tablet and phone
- `stylePhoneVideo`: Video in a phone
- `styleDotsVideo`: Moving dots that become a video
- `styleReveal`: Printed cards that reveal (ink clears to show the picture)

**Site style: On press** (8)
- `pressHero`: Prints itself (a picture that prints in layer by layer)
- `pressIntro`: Very big title with a wide picture
- `pressState`: One sentence that inks in while scrolling
- `pressFan`: Swatch book (services open like colour cards)
- `pressSheets`: Prints that pile up (big pictures)
- `pressCards`: Loose sheets (mission, vision, values)
- `pressFollow`: Words beside a picture that follows them
- `pressContact`: Tear-off ticket contact (WhatsApp, call, form)

**Site style: On the street** (7)
- `streetGate`: Walk in through your name
- `streetHero`: Full-screen picture with a giant title
- `streetRoad`: Pictures along a road (rolls sideways)
- `streetList`: Giant list of services
- `streetFull`: Full screens, one after the other (about, mission, vision)
- `streetPanels`: Tall panels that open wide
- `streetContact`: Giant contact lines (WhatsApp, call, form)

**Site style: On the table** (10)
- `tableAsk`: I need help with… (visitors pick a need)
- `tableDoors`: Two doors (each side of your company with its services)
- `tableDesk`: Photos on the table (visitors move and tidy them)
- `tableTalk`: Conversation (questions and answers as chat)
- `tableStack`: Piled cards (big cards that stack while scrolling)
- `tableHero`: Words beside a soft shape
- `tableContact`: Chat contact (WhatsApp, call, form as bubbles)
- `tableTry`: Your name on it (visitors type, the picture shows it)
- `tablePick`: Pick one (the picture follows the choice)
- `tableLine`: Photo steps (one after the other)

**Site style: On screen** (7)
- `screenOpen`: Turning cube of your pictures
- `screenIntro`: A frame that opens into a full scene
- `screenServices`: Picture tiles that open
- `screenDetail`: Services as scenes of a film
- `screenWork`: Frames that open like curtains
- `screenCards`: Cards in a spotlight (mission, vision, values)
- `screenContact`: Contact beside an open form

**Site style: On show** (7)
- `showOpen`: Giant title behind a 3D model
- `showIntro`: Title in a soft panel with a model or picture
- `showServices`: Services with a 3D model beside them
- `showDetail`: Product tiles
- `showWork`: Pictures standing on shelves
- `showCards`: Rounded colour cards (mission, vision, values)
- `showContact`: Soft contact panel (WhatsApp, call, form)

**Site style: On the wall** (7)
- `wallOpen`: A poster that breaks into your services
- `wallIntro`: Title among blocks of colour
- `wallServices`: Services that fall into place
- `wallDetail`: Chequerboard of pictures and words
- `wallWork`: Posters sliding past each other
- `wallCards`: Three posters (mission, vision, values)
- `wallContact`: Contact as big colour blocks

**Site style: On the cover** (7)
- `coverOpen`: Magazine cover
- `coverIntro`: Article opening (large title, text in columns)
- `coverServices`: Contents page of your services
- `coverDetail`: Services as magazine spreads
- `coverWork`: Pictures laid out like a magazine
- `coverCards`: Three columns (mission, vision, values)
- `coverContact`: Postcard contact (WhatsApp, call, form)

**Building tools** (2)
- `freeLayout`: Free layout (place anything anywhere)
- `block`: Saved section (linked)

**Ready-made sections.** More than 220 templates are made from these types, with sample words in both languages. Some fill themselves from the services tree. There are also page starters, recipes (several sections at once) and 13 ready pop-ups.

---

## 8. The studio, area by area

| Area | Tabs |
|---|---|
| **Site map** | Every page with its sections; *What opens what* (links, orphans, problems) |
| **Pages and content** | Pages, Pop-ups, Step buttons (flows) · Services and categories, Solution finder · Products, Print order forms, Catalogues · News and articles · Site basics (name, languages and numbers, Branches, Google and sharing, Print prices), Import from a file |
| **Writing help** | AI writer, Service facts for AI, Approved wording, Replace everywhere, Saved AI texts |
| **Clients and messages** | Clients and deals (people, board), Messages, Wish lists, Presentations, Portfolio PDF |
| **Design** | Whole look, Da Vinci, Colours, Text and icons, Sections, Cards and buttons, Pictures, Carousels, Header, logo and menus, Motion, Studio options |
| **Saved sections and carousels** | Saved sections, My carousels (with Swipe pictures and PDF) |
| **Library** | All files, Free stock photos, Product mockups, Icon library |
| **Social** | Make a post, Videos (templates, maker), Calendar and saved, Campaigns (builder, results), Social settings |
| **Site care** | Site check (Health check, Missing texts, Missing pictures), Backups and versions, Other sites, Client hosting |
| **Dish of the Day** | The team board |
| **Team** (owner) | People, Permissions, Who changed what |

### Getting around
- **The trail** at the top shows where you are; every step is a button.
- **Quick mode** (the house): forgiving search in both languages, tiles for daily jobs, recent and pinned places.
- **How do I…?**: about 65 common jobs, each with steps and *Take me there*.
- **Workspaces** (Design, Content, Creative, Marketing, Sales, Site) show only that work's tabs.
- **Find** on a tab; folding groups; rare settings in a closed *Advanced* box; studio text size.
- **On a phone:** bottom bar, one editor at a time, short rows, the preview kept at the top, tap the grip before dragging.

### Editing
- **Live preview**: a floating or docked window with the draft, at computer or phone width.
- **Edit on page**: tap anything in the preview and edit it in a panel. Add, move, hide, duplicate and delete there too. The panel shows **where each setting comes from**.
- **Background box**: colour, picture or pattern for a section, all its cards or one card.
- **Try before you pick**: lists of looks show a floating preview first.
- **Four ways to a new page**: plan it with me (guided, no AI), from a service, a ready starter, a page by Da Vinci. Or blank.
- **Complete page templates** on top of New page: home, service, pop-up, about, contact, offer and project, in the look the site already has.
- **Test page**: try a new section or carousel on a page only the studio sees, then put it on a real page or throw it away. **Real names**: everything new is asked for a proper name.
- **"Newer design" mark**: an older section that could wear a newer design says so; compare, then update one or several at once.
- **Bulk work**: several sections, pages or posts at once. **Replace with another…** swaps a page or pop-up and every link to it.

### Building from the services
- **Create from services** makes a page, pop-up, carousel or section that keeps following the tree.
- **Build from a category** fills a carousel, list, gallery, flow or pop-up with a chosen number of items.
- **Automatic pictures** fill places from a category, labels, or only pictures marked *For the website*.

### Library tools
Upload from any picker, folders and labels, duplicates, picture editor (crop, turn, enhance), photo looks, cut-outs, watermark copies, subtitles, mock-ups on the user's own product photos, free stock search, and an icon set of 367 (255 line icons, 112 two-tone) with search in English and Arabic.

### Site care
- **Debug mode** (switched on in Site basics or the ⋯ menu, for one browser): on the site itself, every section says where its words, pictures and look come from and what to fix, with a button to each place; a bar lists the page's problems and the sections not shown, with the reason. Visitors never see it.
- **Health check**: broken links, missing pictures, alt text and Arabic, unreachable pages, big files, unmarked pictures.
- **Missing texts**: every visitor text that lacks a language, with *Write with AI* and *Go there*.
- **Backups**: versions, snapshots, one-file download.

---

## 9. Design, looks and motion

**The chain.** Design (whole site) → page or pop-up → section → one item. Empty follows the level above.

| Tool | What it does |
|---|---|
| **Palettes** (17), palette from a photo, fine-tune | Colours for dark **and** light mode together, with contrast checks |
| **Where each colour goes** | A sample site; tap a part to see and change its colour |
| **Ready-made styles** (7) | Colours, fonts, shapes and motion in one press |
| **Title and text scale** | Sizes for the whole site that shrink smoothly on phones |
| **Card look, button look, corners, padding** | Site, page or section |
| **Section edges, backgrounds, shapes** | Wave, slant, torn paper, CMYK and more; textures, patterns, gradients |
| **Page rhythm, page themes** | Calm, bold or editorial pages; 14 themes, seven of them the site styles below |
| **Photo looks and frames, soft edges** | Blend, glow, black and white, duotone, frosted frame, cut-out, shapes |
| **3D objects in one colour** | All models take one tone |

### The seven site styles
Whole looks with their own opening, services, detail, work, cards and contact, header, fonts and pop-ups. A page can move from one to another and keep its words. *Use one style on all pages* converts the site, and *Back to the standard look* undoes it.

| Style | Feels like | Good for |
|---|---|---|
| **On press** | White paper, inks, big titles | Print and production |
| **On the street** | Dark, huge, sideways roads | Signage, outdoor, events |
| **On the table** | Round, friendly, things to drag | Agency side, client needs |
| **On screen** | Dark and cinematic | Film, photography, design |
| **On show** | Soft launch with 3D products | Displays, packaging, giveaways |
| **On the wall** | Loud colour blocks | Campaigns, offers |
| **On the cover** | A printed magazine | Corporate clients, case studies |

Ordinary sections also have **Modern designs** (`sec.fresh`), chosen section by section, so older pages never change by themselves.

### 3D
- **47 ready models**: products (roll-up, acrylic wall plaque, booth, bag, box, mug, van, sign…), eight objects for agency services, shapes, and four illustrated machines.
- The user's own **artwork** goes on each surface; a visitor can see **their own logo** on it, and the logo stays on their device.
- Uploads: `.glb`, without Draco or Meshopt compression.

### Print effects and digital scenes
- **Print the webpage, CMYK reveal, Print and cut, Binding**: a short effect over finished, real content. They play in view, with the scroll or on a press, with Skip and Play again.
- **Content factory, Knowledge hub, Connected ecosystem, Physical to digital, Update once**: concept drawings for the agency side. Each says it is a concept, because none of them is connected to anything.

### Motion
One **motion level** for the site or a page (static, subtle, standard, cinematic); entrances and exits; **page changes** (seven covers between pages, off by default); smooth scrolling; text arrivals. Content never waits for an animation: after a short time it is shown anyway.

---

## 10. AI, voice and automatic design

### AI writing
Through the `ai-write` function. Order: **Gemini** (2.5 Flash or Flash-Lite), then **Groq**, **OpenRouter** (free models), **Mistral**. Backups need their own free keys. Limits: 150 requests a day and 8 a minute for each editor.

What it can use: the notes in the AI writer, the box and its neighbours, the **service facts** (brief, links, notes), reference websites, and **approved wording**, which is also checked afterwards. A missing fact becomes *[To be supplied by Dorma]*. Nothing changes until the editor accepts it.

Jobs: write, improve, shorten, lengthen, translate, describe a picture; fill everything missing on a place or the whole site; Arabic for the whole site; service texts; full articles with topics; slide ideas; captions per network.

### Da Vinci
The one name for new designs. Mostly the studio's **own rules**, free and without limits:
- **On the page**: three new designs for the section, flow or pop-up tapped, at three levels: *Close to mine*, *Fresh*, *Wild*.
- **Design → Da Vinci**: makes sections, carousels, flows, whole pages and page styles. Only an idea, a picture or a link uses the free AI.
- It draws on everything the studio has, plus a **collection** of 29 designs Omar chose, and shows three of different kinds each time. It also makes video looks.
- **Make a whole website**: ten questions, three home pages to choose from, a page list, then a separate draft site.
  One company, or every company on one site.
- **Thumbs up and down** under every design: up keeps it as a template that fills from a service, down means nothing like it again (Design → Da Vinci → What you don't like).
- **By voice**: "Da Vinci" or «دافنشي» redesigns the part in view.

The *Use Claude (paid)* box is visible but locked: nothing behind it is built.

### Voice
Dictation in any text box; spoken commands in English and Arabic; print prices by voice. It uses the browser's own speech service (Chrome, Edge and Safari work best).

---

## 11. Social, carousels and video

- **Make a post**: one screen. Pick what it is about; it makes pictures at every network's size, captions in both languages, an optional short video, and a calendar entry.
- **Greetings for occasions** (in Make a post): New Year, the Eids, Ramadan, Christmas and more, as pictures and a short video, with a message to send to clients and no website link. The big number can count up, for example 2000 to 2027.
- **My carousels**: a carousel made on its own from a template, with a **timeline** (drag how long each slide stays, when words appear). Use it on pages (linked or copied), as a video, or as swipe pictures and a PDF.
- **Make a video of a carousel**: films it exactly as it plays, frame by frame, with 3D and timing. Chrome or Edge only, up to 3 minutes.
- **Video templates** (four steps, wide and portrait in one press) and **Video maker** (ad templates, looks, stickers, logo opening, closing message, music, **voiceover** recorded or uploaded for each slide, or one recording over several slides, subtitles). Music comes only from the user's own uploads.
- **Tall videos** keep the lowest third free of words and logo, where Shorts and Reels put their own buttons (can be switched off).
- **Calendar**: plan, rhythm days, status.
- **Post now**: sends one entry to Facebook, Instagram or LinkedIn through a free Buffer account. The calendar does not post by itself.
- **Campaign builder** makes a landing page, a news post and calendar entries from one brief, all as drafts. **Campaign results** counts visits and enquiries for tagged links.

---

## 12. Print ordering and pricing

Two separate things, with separate prices.

**For visitors: print order forms.** One form per product (business cards, flyers, booklets, folders, stickers, large prints and more). As tick boxes, or **in 3D**: one question at a time beside a model that shows the answer (size beside a person, pages, folds, finishing, quantity).
- **Rules** say what goes with what: pages in steps for a binding, choices that can't be combined and why, the visitor's own size.
- **Instant price** is optional per product. The rates are private (`print_rates`); a visitor only receives the price of one job. A choice without a rate shows *We'll send you a price*.
- Requests arrive in Messages with the choices, and keep the rules and prices they were priced with.
- Also: paper sizes guide, paper types, finishes, large print materials, a project brief form and *What are you planning?*.

**For the team: the print price calculator.** Costs of papers, presses, finishing, binding and materials (`print_costs`), margin, VAT and discounts. It picks the cheapest press, shows every cost line, and never guesses a missing cost: it waits and names it. Works by voice in both languages. Costs can be filled in as a Markdown file. **Never put costs in the site settings or this repository: both are public.**

---

## 13. Clients and sales

- **Messages**: everything sent from the site's forms, with filters and CSV.
- **Clients and deals**: people and leads, and a board from *new* to *won* or *lost*, filled from messages, wish lists and presentations.
- **Presentations** (`#for/<code>`): a small private site for one client, open to anyone with the link or only to that client's sign-in. Kinds: proposal, price offer (quotation with VAT and PDF), catalogue, showcase, other. An open counter shows interest.
- **Catalogues and wish lists**: chosen products for a page or a client; picks come back as a list. No payments anywhere.
- **Your logo on the products**: visitors see their logo on giveaways, in their own browser.
- **Portfolio PDF and company profile**: made from the services and photos marked as Dorma's own work. A4 or square, English, Arabic or both, for screen or for the print shop (bleed and cut marks). A machine or project without real facts prints *to be added*. Each PDF has a purpose (quick introduction, selected works, one service, sales presentation, full, company profile), can start from a kind of business, and can be white label for a partner agency.
- **Client sign-ins** (`#client`): a client sees only the presentations shared with them.

---

## 14. More than one website

Each other site is a row in `sites` with its **own** document: pages, look, categories, Library list and Publish. Categories and Libraries are separate; an owner can choose to show some of Dorma's folders on another site without copying the files (for now, to save space). The team, the Inbox and the stored files are shared.

Ways to make one:
1. **Five ready kits**, each in its own site style: company (On the street), shop (On show), restaurant (On the cover), clinic (On the table), portfolio (On screen).
2. **Copy a site**, or a kit saved from one.
3. **Da Vinci → Make a whole website**.

Kit text to replace is in [square brackets]; Publish warns while any is left. A published site gets `…/Dorma/site/<id>/` with its own static pages.

**Client hosting** builds a site for a client's own hosting (a ZIP, or an FTP or SFTP upload; it carries an `.htaccess` for cPanel hosting). It still reads its content from this Supabase project. A build with the client's own database is planned, not built.

**Sites that exist now**

| Id | What | State |
|---|---|---|
| (none) | Dorma Advertising | Published |
| `the-wayout` | An English-only site for The WayOut Tel | Published |
| `dorma-da-vinci` | A seven-page version of Dorma, made as a trial | Draft |
| `dorma-agency` | A separate site for the agency side | Draft |

---

## 15. Team, roles and the team board

**Roles** are lists of areas, each at None, View, Edit or Publish. The **database** checks every change. Areas: text and pictures; pages and outline; saved sections, flows, pop-ups and icons; blog; shop; design; library; presentations; clients and leads; print costs; Dish of the Day; social; inbox; AI writing; site care.

People sign in with an email or a username. The owner sees who changed what, and can undo a round of edits.

**Dish of the Day (طبق اليوم)** is the team's own task board, in Arabic: one plate per person, each task on exactly one plate, with status, chat, files, sounds and guest upload links. An account with only this role reaches the board and nothing else. A **guest** account can only add files, and always ends.

---

## 16. Languages, accessibility and weak devices

- Every visitor text has English and Arabic. Arabic mirrors the layout and uses its own font. A site can also run in one language.
- **Reduced motion** is respected everywhere: the finished picture and all words show at once.
- 3D has a still picture as fallback (no WebGL, weak phone, data saving, pre-rendered pages).
- Effects cover real content, so search engines and screen readers read it.
- Words on coloured or photo backgrounds are switched to dark or light to stay readable.

---

## 17. Security and privacy

- **The repository is public**, and so is the live settings document. Nothing private may go in either one.
- The key in `src/config.ts` is the public *publishable* key. It can only do what the row level security rules allow.
- Secret keys live only in Supabase secrets and GitHub secrets.
- Visitors can send a message but never read one.
- Uploaded SVGs are cleaned of scripts and links. Text is never turned into HTML.
- On Google's free tier, what is sent to the AI may be used by Google. Don't send confidential text.
- *Coming soon* hides the site from visitors and Google, but someone technical could still read the published settings with the public key.

---

## 18. Limits, keys and set-up

| Item | Limit |
|---|---|
| Supabase database | 500 MB |
| Supabase storage | 1 GB in total, 25 MB a file |
| Supabase pause | After about a week idle; the daily ping prevents it |
| AI | 150 requests a day and 8 a minute per editor, plus Google's own free limits |
| Free Supabase projects | 2 per account |
| Buffer free plan | 3 connected pages |

**Supabase secrets**

| Secret | For | Needed? |
|---|---|---|
| `GEMINI_API_KEY` | AI | Yes, for AI |
| `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `MISTRAL_API_KEY` | AI backups | Optional |
| `GEMINI_MODEL`, `GROQ_MODEL`, `OPENROUTER_MODEL`, `MISTRAL_MODEL`, `AI_DAILY_LIMIT`, `AI_MINUTE_LIMIT` | Other models and limits | Optional |
| `PEXELS_API_KEY`, `PIXABAY_API_KEY`, `UNSPLASH_ACCESS_KEY` | Stock photos | Any one |
| `DORMA_GITHUB_TOKEN` | Rebuild on Publish, client hosting | Optional (set) |

**GitHub secrets:** `SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`. The Buffer key is pasted in the studio and kept in a table no account can read.

---

## 19. Working on the code

```bash
npm ci
npm run dev                    # the studio is at /#admin
VITE_OFFLINE=1 npm run dev     # without Supabase: saves in this browser only
npm test                       # vitest
npm run build                  # type check and build into dist/
```

| Place | What |
|---|---|
| `src/main.ts` | Start and routing |
| `src/studio/data.js` | Defaults, option lists, `SECTION_TYPES`, `normalize()` |
| `src/studio/site.js` | Draws the public site |
| `src/studio/admin.js` | The studio: tabs, areas, field editors |
| `src/studio/store.ts` | Everything that talks to Supabase |
| `src/studio/blocks.js` | Ready-made sections, page starters, pop-ups |
| `*model.js`, `*rules.js` and other DOM-free files | Pure logic with tests |
| `*site.js` / `*panel.js` | What visitors see / what editors see, per feature |
| `supabase/` | Migrations, functions, SQL tests |
| `scripts/prerender.mjs` | Static pages |

**Adding a feature, in short:** put the rules in a DOM-free file with a test; add defaults in `normalize()`; draw it in a `*site.js` file; add its fields to the studio; check English and Arabic at phone width; update the manual, this guide and the handoff.

---

## 20. Rules that must be kept

1. **Free only.** No paid services, no heavy frameworks.
2. **Everything is controlled from the studio**, in plain English for non-technical people.
3. **Bilingual** visitor text, checked in both languages on a phone.
4. **Never invent** clients, results, prices or numbers. Dorma prints; it does not sell paper.
5. **Existing pages never change** because of a new feature. New looks are chosen.
6. **One showpiece per page.** Flows tell a story; they are not slide navigation.
7. Studio words: *saved section*, *pop-up*, *small line above the title*, *site default*.
8. **Deleting always asks first.** Omar decides on deletions one by one.
9. **Each site has its own** categories and Library.
10. **Ask before big new ideas. Merge and publish only when Omar says so.**
11. The admin manual PDF is rebuilt only when Omar asks.

---

## 21. Known gaps and things not tried

- **Real devices:** the newest parts (3D order forms, print effects, digital scenes, phone studio changes, price by voice) were tested in a simulated browser, not on a real iPhone or Android phone.
- **Post now** has not been tried with a real Buffer account. **Client hosting** has never been run.
- Some AI jobs added in late December have not been tried against the real Gemini service.
- Page changes, print effects, digital scenes and the 3D sections are built but **not used on any live page** yet.
- The calendar does not post by itself. There are no email alerts for new messages.
- Videos made of carousels need Chrome or Edge.
- The PDFs use RGB colours; the print shop converts them.

What comes next is in [`future-plans.md`](future-plans.md).

---

## 22. Glossary

| Word | Meaning |
|---|---|
| **Studio** | The editing side, at `/#admin` |
| **Draft / Live / Publish** | What editors change / what visitors see / copying one to the other |
| **Section** | One horizontal part of a page |
| **Saved section** (*block* in the code) | A section kept for reuse |
| **Pop-up** (*modal* in the code) | A window a button opens |
| **Flow** | Step buttons that tell a story |
| **Services tree** | The one list of services, up to four levels |
| **Client need** | What a client wants to do, linked to services |
| **For the website** | A mark on pictures that may appear on the site |
| **Site style** | One of seven whole looks |
| **Da Vinci** | The studio's maker of new designs; also a voice word |
| **Kit** | A ready small website to start another site from |
| **Spotlight page** | A temporary page with dates |
| **Plate** | One person's place on the team board |
| **RLS** | Row level security: the database's own rules on who can read and write |
