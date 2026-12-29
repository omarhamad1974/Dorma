Dorma handoff: read this first
A short note for any new Claude session (any account) picking up Dorma work. Last updated 29 Dec 2026. What the system is: dorma-system-full.md. What comes next: future-plans.md, the one current list of plans; the long lists below are the detail. Update the "Recently done" and "Pending" lists whenever a PR merges or a plan changes, and keep the copy in the project files (dorma/handoff.md) the same as this file.
For how the code is laid out, see CLAUDE.md. For the editor's view, see docs/admin-manual.md.
How the system fits together
Part
What it does
GitHub omarhamad1974/dorma (public)
All code. main is live. Work on a branch, open a PR, merge only when Omar says so.
GitHub Actions
pages.yml: tests, build, pre-renders static pages (scripts/prerender.mjs) and deploys GitHub Pages on every push to main, on a 15-min schedule, and on demand. supabase.yml: checks migrations on PRs, applies them and deploys edge functions on merge. keep-alive.yml: pings Supabase so the free project doesn't pause. deliver.yml: client hosting ZIP/FTP (never run yet).
Rebuild on Publish
Publish calls the rebuild edge function, which starts pages.yml with the Supabase secret DORMA_GITHUB_TOKEN (fine-grained token, Actions read/write on Dorma only). Set up by Omar on 17 Dec; the public site now updates about 3 min after Publish.
Supabase uhytsroauemdkuanwdoh (Frankfurt, free plan)
The whole site is one JSON settings document: site_config (draft + live) for Dorma, table sites for other sites (?site=<id>). Storage bucket media holds almost all pictures and videos. Edge functions: ai-write (free Gemini), deliver, dish-drop, rebuild, social-post, stock-search, team. Schema changes only as new numbered migrations (latest 0036).
GitHub Pages
https://omarhamad1974.github.io/Dorma/ (studio at /#admin). Pages source must stay GitHub Actions (switching it to a branch once gave a white screen). Visitors first get the pre-rendered copy + site-data.json, then fresh content from Supabase if it answers within about 1.5 s.
Draft sync
Phone + PC editing: every draft save checks a revision number (rev), edits from two devices are merged, and Publish checks what is already live first (migrations 0024/0025, PR #159).

Where things live: code on GitHub; text, settings, services tree, categories and Library list in Supabase; pictures in Supabase Storage (588 files, 228 MB of the free 1 GB), plus 20 Unsplash hotlinks. Built-in logos are served from Supabase with GitHub copies as fallback (PR #163). public/library/ has 10 empty category folders that Omar wants to keep for later.
Future plans at a glance
Moved to its own file on 27 Dec: future-plans.md (agreed, waiting on Omar, ideas not approved, parked, decided against, still to be tested). Nothing there is approved to build unless it says so; ask Omar first.
Code notes that belong to those plans:
Two versions of every picture: Keep originals at upload stores one file only today. Hook: portfoliopanel.js savePdf (jpeg(abs(mediaUrl(…)))) and dpiAt for the quality notes.
Preview before you pick, stage 2: stage 1 is trymodel.js, trypanel.js.
Move to cPanel: no .htaccess in the build until PR #238 is merged, and no automatic re-upload after Publish.
Clean start leftovers: group B (223 stored files not in any Library) and group D. Storage deletes can't be undone: show Omar the list first.
Recently done (Dec 2026)
Company facts (29 Dec, Omar: "Yes build"; the company record from the page concept gaps): Site basics → Company facts (site.facts), a Numbers figure reads one with item.fact (companyfacts.js, synced in normalize and touch). Existing figures are not linked until chosen. tests/companyfacts.test.ts written, not run here (no vitest): run npm test and npm run build before merging. Next gaps: sector record, then a configurator beyond print.
Page concepts, phase 1 (28 Dec, Omar's Page Concept catalogue + technical specification; thin layer on the existing planner confirmed by Omar as the way to build it, not the spec's separate engine): New page → Plan it with me → first question → Or a page concept: 17 recipes (Corporate Story in three voices) made only of ready sections, same ticking, moving, swapping and Undo as any planned page; the page keeps page.concept {id, version}. A concept tile says in one line what the catalogue asks for that Dorma does not have yet (gap). Files: concepts.js, small changes to pageplan.js and pageplanpanel.js, tests/concepts.test.ts. Audit against the code: before/after slider (beforeAfter), bento, case study, flows, 3D tour, shop filters, finder, print forms and the Materials explorer's large picture with facts already exist. First gap built: the Specifications section (specs, specs.js, specssite.js, templates specs-rows and specs-cards): label and value rows or cards, only finished rows are shown. Second gap built: Sets and bundles (bundles, bundles.js, bundlesite.js, template bundles-cards): a curated set with what is in it, an optional price line in the editor's own words, and a button that sends the set's name and reference with the enquiry (Set: Welcome kit (welcome-kit)). Third gap built: the public Search box (siteSearch, sitesearch.js, sitesearchsite.js, template site-search): one box over articles, services with a page and menu pages (products optional), English and Arabic at once with a typo-tolerant second pass; the index is built from the settings, nothing is copied, and Fuse loads only when a visitor types. Still missing and marked gap: a sector record (Industry), a configurator beyond print (Build your product); one shared company record (Corporate Story) is unverified. Note for the search box: a page is found by its title and the headings and short texts of its sections, so thin pages are hard to find. Not built: the spec's registry, JSON import/export, Arabic concept names. Tests written but not run here (no network to install vitest): run npm test and npm run build before merging. Company record: built 29 Dec (Company facts, above). Next gaps, in this order: sector record, a configurator beyond print.
Video maker: Start a new video (27 Dec, Omar found it odd that it opened on a carousel): the first card says what the open video was made from; a new one starts from a service or folder, a carousel or flow, or own pictures, and the one before can be brought back (newvideo.js). Before it, the Content plan's Bring in a file now moves to its result on phones (PR #299).
Content plan (27 Dec, Omar's content pillars brief, Phase 1): Social → Content plan. Two divisions, 16 pillars, topics and their texts in both languages, brought in from .md files an outside AI writes, reviewed and approved piece by piece. Private tables (migration 0036). Library files carry a division and can be copied into another site (mediadivision.js). Next: approved texts into articles and the calendar (Phase 2).
Phone menu on On show and On screen (27 Dec): the open menu was trapped inside the blurred header; the blur moved to .site-head::before (tests/headerblur.test.ts).
The documents rewritten (27 Dec, Omar asked for complete MD files he can share with any system): admin-manual.md checked against the current studio, dorma-system-full.md (new here, written from the code) and future-plans.md (new). The manual's PDF was left alone, as he asked.
Big and moving flows (27 Dec, Omar: "Yes do this" to refreshing the older flow designs): Circle, Step path, Vertical timeline and Tabs get a large look with pictures (flowshow.js), beside the simple one. Merged as PR #282 after he saw the film ("Please merge pr282"). Older flows change only when he switches them (one by one or Every flow → Look of every flow). Left from the carousel review: stop offering the 3D slider's cube and flip and the Reveal flow, merge four look-alike video templates, new video endings.
Brief v2: print effects, 3D models, digital scenes, Agency site, company profile (27 Dec, closed, all of it merged; no optional section picked): the plan, his answers and the state are in BRIEF-V2-PLAN.md. Phase 1, print order forms: pages in fours or twos for each binding, the cover counted or not, a size of their own in mm, the reason on a choice that can't be made, a link that saves or shares the choices, and each request keeps the prices and choices it was priced with (printrules.js, migration 0035). The ready forms offer stapled and glued only. Phase 1 merged as PR #274 and his draft forms are set (wire and hard cover hidden, not deleted). Phase 3.1, Print the webpage (printReveal), merged (PR #275): a CSS printer prints a part of a page over its real content (base: effectbase.js, effectsite.js). Phase 2 (27 Dec): 26 more ready 3D models in the Library category 3D models (products, shapes, four illustrated machines). Merged as PR #276. Phases 3.2 to 3.4 (27 Dec): CMYK reveal, Print and cut, Binding (effectart.js), merged as PR #278. Phase 4.1, the Content factory scene (digiscenes.js), merged as PR #279. The other four scenes (4.2 to 4.5, digistories.js) merged as PR #280. Phase 5, the Agency draft site (dorma-agency): new look and four new pages saved in the draft, nothing published. Phase 6, the company profile, merged as PR #283. What was not tried and what waits for him: "Close-out" in the plan file. How to turn each part on and off: https://claude.ai/artifact/QEtDxcdZcyppYQdRZs37M7
The five ready site kits rebuilt (27 Dec, Omar's tap "Update all five"): Company, Shop, Restaurant, Clinic and Portfolio each wear their own site style with a page change (kitsready.js). Two plain 3D models (paper bag, gift box) carry no logo, so a client's site never shows Dorma's. The Wayout (made from the old company kit) is not changed. Also fixed: the last picture of On screen "Services as scenes" stayed behind the sections under it.
Price requests removed from the studio (27 Dec, Omar's tap; never used): both tabs, the #rfq page, the tile and the "Pricing only" role in Team. The database parts of migration 0015 (table rfqs, bucket, functions, role) stay, empty. He keeps Campaign builder and results.
Old templates clean-up (27 Dec, Omar chose "All of it"; review: https://claude.ai/artifact/2VBBiQ4Pk6uGSXhkUDanw9): 13 ready sections deleted, 37 moved to the modern design (eleven new designs in fresh.js: poster, open, pads, stage, doors, front, desk, ideas, next, samples, read), dead "Request a quote" buttons now find the site's own form, parts about services fill from the tree (templatefit.js). Pages already made keep their look. Old pages, sections and products are deleted from Dorma's draft one by one on his yes, each with a pinned backup.
The service is the source of everything (27 Dec, Omar approved): every tool asks "Which service?" and "How deep?", then takes its name, texts, pictures, 3D model and voice. A card follows its section, a section its page; the nearest choice wins. A Library folder works the same without levels. Built first: New carousel and Video from a service or folder (servicesource.js, servicepick.js), a voice kept with each service (c.voice), voiceover in Make a video, folders with their own texts. Then sections, cards, flows, pages and backgrounds (followservice.js, followui.js): choosing a service swaps samples and what it wrote before, never the editor's own; what a service lacks stays empty and shows To fill in the studio. Saved settings for carousels and videos, pictures per service (carouselsets.js). The website maker starts with the style, asks how deep the pages go, and its pages keep following their service (adoptService). Video templates ask the same two questions. Next: see future-plans.md.
Make a video of a carousel (27 Dec, Omar said yes to the test video): My carousels → a carousel → Make a video: shape, language, logo, music; filmed frame by frame as it plays, saved to the Library, captions and a day. Chrome and Edge only. Code map: CLAUDE.md row carouselfilmpanel.js.
Make a post (27 Dec, Omar tapped "Yes, put it live"): one screen instead of One click, Single post and Post pictures; old tab links and saved pictures open it, older saved choices are kept. Went live after he saw it. Code map: CLAUDE.md row onepost.js.
My carousels (27 Dec, Omar chose "Yes, both, Carousels first"): Saved sections and carousels → My carousels. Named carousels started from a template, a timeline, linked or copied onto pages, used for videos and swipe posts with captions and a calendar day. Replaces Social → Ads only carousels and Carousel posts (saved data unchanged). Next, approved: (1) a video that looks like the carousel, one test shown to Omar first; (2) one Post screen instead of One click, Single post and Post pictures. Code map: CLAUDE.md row "My carousels".
Less scrolling on the phone studio (27 Dec, Omar's ask by voice): on phones each service is one line with its icon and opens in closed parts, Video maker and Video templates keep the preview at the top with slides closed to one line, long tabs start with their groups closed (phonefolds.js), palettes, moods, styles and templates sit in one row to swipe, and only the trail stays at the top. Ads only carousels and the post makers were left to the Carousels area work. Not tested on a real iPhone.
Showy Hero carousel, look 1 of 3: printed dots + steps that change the slide (27 Dec, Omar chose "All three looks", picked per carousel, each shown to him before it goes live). Trial page with all looks: https://claude.ai/artifact/EtZsTkc1mvHvjoJiaXigxJ. Look 2, the 3D object (one object that stays with a pose per slide or step, or one per slide or step from the services), is in carouselobject.js (PR 269, live). Look 3, the walk through a hall, is in walkhall.js (PR 272, live on his OK 27 Dec). The same looks become templates in the planned Carousels area (another thread owns that area, the timeline screen and video export; stepslides.js timeline/momentAt and dotschange.js draw(p) are made for it). Also from the review, not started: stop offering the 3D slider's cube and flip and the Reveal flow, merge four look-alike video templates, new video endings.
Work page of the Agency draft (27 Dec): site dorma-agency, draft only: pages work, work-pyramids, work-fao, work-films, "Selected work" on Home, five YouTube videos of Omar's, one website (adamshearman.org, section agw-27). Photos in public/library/agency-work/. Before publishing that site: Omar settles the "Made by" line on the three projects (agw-2, agw-9, agw-16) and the permissions. Script: project files studio/agency-site/work.py.
Make a whole website (26 Dec, second of the three approved steps for "Da Vinci makes a whole website"): Design → Da Vinci → card on top. A brief of ten questions, three home pages, page list, then a separate draft site. Free, no AI. Three agency home pages sent to Omar as a preview on 26 Dec. Omar picked the first (the changing object, show.change.0) and the full site was saved as its own draft on 26 Dec: sites id dorma-agency, open at /?site=dorma-agency#admin, not published (needs his word). Its pictures still sit in Dorma's folder until he presses the studio's button for own copies; a Work page waits for 3 to 6 real agency projects. Code map: CLAUDE.md row "Make a whole website".
Eight 3D objects for the agency's services (26 Dec, first of three steps Omar approved for "Da Vinci makes a whole website", plan: https://claude.ai/artifact/MfvPxBCst5GmQh7TBT2M1D): pencil, speech bubbles, camera, megaphone, laptop, phone, clapperboard, magnifier, made by our own script (scripts/agency-models.mjs). Each agency service finds its object by name, three ready sections, "Only from side to side" turning. Next: the website maker in Design → Da Vinci (brief of ten questions → three home pages → full site as a draft), then the agency site itself. Each goes live only on his OK.
One Da Vinci (26 Dec, Omar chose "Yes, all three steps", each step goes live once checked; plan https://claude.ai/artifact/4h3w73rN9e2kvcYEAJ1jGp). Step 1 (PR 262, merged): Edit on page and Site map have ONE Da Vinci button (it replaced Other looks and Da Vinci!), three designs side by side from every design the studio has (magicstyles.js designsAt), levels Close to mine / Fresh / Wild; Bingo retired (magicword.js RETIRED). Step 2 (PR 263): Design → Da Vinci makes sections, carousels, flows, whole pages and page styles at the same three levels, from an idea, a picture or a link (davincimix.js; the mixing engine is still surprise.js); the Surprise me window, its menu entries and cfg.surpriseRefs are gone, the video maker's button is "Mix the effects". Not tried yet against real Gemini: a link in the tab. Step 3: previews tidied: Full page is the one name for the draft over the whole window (was Preview draft / whole draft / Preview page), How your site looks is one card on Whole look and one line in the Preview menu, the small Preview card on Whole look is gone.
Print price by voice (27 Dec, approved by Omar "both ways"): on Price a job he says the job in English or Arabic, or it asks for what is missing one question at a time, then reads the price back; changes by voice too. Browser speech only, no AI, nothing guessed, only his own lists. Files printspeech.js, printvoice.js, printvoicepanel.js. Tested with a pretend microphone; still to check on his phone with real speech (Arabic paper names, whether iPhone listens by itself after each question). Words that are misheard go in the lists at the top of printvoice.js.
Print price calculator (26 Dec, Omar: offset and digital first, large prints per m² by material in the same build; prices only for him and people he allows): Pages and content → Site basics → Print prices (where Omar asked for it). Costs sit in the private table print_costs (migration 0034, permission area costs), never in the site settings, and never go in this public repo. Margin is a percentage added to cost, VAT on or off, no cost is ever guessed. He fills in an MD file (writeCosts/readCosts) with a date and reads it back; older lists are kept. Next, ask first: check against past jobs when he sends them, fill the instant prices of Print order forms from it, giveaways, price offers. Clients see none of these prices until he has checked them.
Use my site colours, 3D size on phones, 3D model box (27 Dec, Omar: "The 3"): one button takes only the own colours off a section, page or pop-up; every 3D section has a phone size; a Free layout can hold a 3D model.
Da Vinci thumbs up and down (27 Dec, Omar by voice: some designs he wants to keep for the future, some he never wants to see the like of; merge when done, unless there are questions): two thumbs under every design (Da Vinci tab, Edit on page, Site map, website maker). Up = a template, davincikeep.js; it is filled from the page's service when used (pourMix, called by keptSection: the one place to follow a service). Down = its ingredients in cfg.davinci.no, taste.js; makers skip what is alike. The list and the way back: Design → Da Vinci → What you don't like. The free AI gets a few short lines (avoidLines) and shorter lists (trimChoices); paid Claude should get the same body when it is built.
Da Vinci maker (PR 259, merged 26 Dec, Omar: "free for now, with a check box if I want to use Claude Paid"): Design → Da Vinci makes new section designs and page styles, three at a time, and keeps the ones he likes in cfg.davinci (＋ Add section → Made by Da Vinci, Page theme, Plan a page with me, the magic word). Free: the studio's own rules, or free Gemini when he writes an idea or adds a picture (ai-write action davinci, never tried against real Gemini before merge). Plan: https://claude.ai/artifact/MxpxRwEMKVDDnA2nkrG2ns. Next, approved but needs his Anthropic API key with credit: the "Use Claude (paid)" checkbox is on the screen but locked. To build: key in Supabase secrets only, a spend table with a monthly limit, the expected cost shown before each press.
Choosing print in 3D (26 Dec, Omar: a visual way for clients to say what they need instead of a form, for all products, and in the templates): order forms, paper sizes, large print sizes, paper types, finishing and large print materials get a 3D look (look:'3d' on the section; older sections stay as they were until he switches them). 13 ready sections, 2 ready pages, an eleventh standard product (Banners and large prints). Requests and prices unchanged, no migration. Code: printvisual.js and the files named with it in CLAUDE.md. Next: he tries it, then the page order-print and the Paper guide page can be switched to 3D if he says so. The price calculator (sheet, area and unit pricing on shared cost tables) is a plan only, not approved: https://claude.ai/artifact/UtspHkXHjBiLna9GXmkPU8. Playable preview of the 3D sections: https://claude.ai/artifact/3qF8fyk4gRKP3TL12UkHj9.
Da Vinci voice word (26 Dec, Omar: say "davinciii" for the section in view, "davinciii page" for the page): the magic word now picks from the modern designs, the seven site styles and the moving and 3D parts (magicstyles.js), and Da Vinci is a built-in word beside Bingo. Also fixed: pictures on cards had no height in On screen, On show and On the cover.
Two video sections for the homepage (26 Dec, Omar: his YouTube Short should not look like a typical player): stylePhoneVideo (in a phone) and styleDotsVideo (dots form the logo or a word, then become the video), three ready designs under Video. YouTube link or Library video, our own pause and sound buttons. videoshow.js. Not placed on any page yet. One showpiece per page.
Company profile PDF (27 Dec, brief v2 Phase 6, merged as PR #283): New company profile and New Agency profile in Portfolio PDF. A4 landscape or square, English, Arabic or both, pages for what we do, machines, workflow, case studies. Older portfolios print exactly as before. Needs from him: machine list with photos and figures, 3 to 6 real projects. See BRIEF-V2-PLAN.md.
Portfolio PDF (PR 254, 26 Dec, Omar approved three templates: "Three is fine"): Clients → Portfolio PDF makes a client portfolio from the services tree and photos labelled "Dorma work". Rows in proposals with data.kind: 'portfolio', no migration. Saved through the browser's print window; print shop version with 3 mm bleed and cut marks (portfolio.js, portfoliodoc.js, portfoliopanel.js). Open: 95 "Dorma work" photos are not filed under a service yet (offered to sort them, no answer), and five service groups have no work photos.
Dorma Da Vinci (26 Dec, Omar asked for a full website "based on what you know"): a separate site, ?site=dorma-da-vinci#admin, made from a copy of Dorma's settings so Dorma's own draft and live pages are untouched. Seven menu pages (Home, Services, Print & Production, Agency, Displays & Stands with a catalogue, About, Notebook) + the quote page, EN and AR. New for it in the code: Shop section hearts (wishLook), "Say nothing about prices", the Your picks section (picks), and a fix for the 3D object hanging over the next section. Builder and settings: project files studio/da-vinci/. Not published; publishing it, or moving its pages to Dorma, needs his word.
"Block" is now "saved section" (27 Dec, Omar chose the word: page → section → element; "we'll cancel the name of the block"). Only studio words changed: the data keys stay cfg.blocks, type:"block", blockId, panel blockLib. With it: the preview opens by itself in Saved sections (livepreview.js auto), a flow beside the picture in Image and text (flowId, flowOnly), and Free layout boxes for flows, button groups, a logo and saved sections, sliders included (insidebox.js). Never write "block" in the studio again.
Studio upgrade from Omar's ChatGPT material (approved 26 Dec, built in four phases, each merged by itself so he can check the direction; plan: https://claude.ai/artifact/C5Acr5bV79wgiKDB9ASyC7). Agreed: Dorma's blue, magenta and yellow, orange as a palette to choose; "150+ employees" is correct; existing pages never change; one showpiece per page; OGL only, no second 3D library. All phases built 26 Dec: motion sections (PR #251) and the last one, new designs for the old templates: 30 ordinary ready sections open with a Modern design (sec.fresh), Numbers band uses Giant numbers, nine near-copies are no longer offered (folded), ten oldest page starters rebuilt, five new full pages (Print & Production home, Agency home, Exhibitions, Product collection, Campaign bold). Pages made before are unchanged; the setting can be switched on for them section by section.
Phase 1, 3D models (26 Dec): ten ready models in the Library category "3D models", own artwork on each surface (Library item or one section), a copy per client, clear acrylic, standing angles, brighter artwork (readymodels.js, modelpanel.js).
Phase 2, 3D sections (26 Dec): 3D opening, 3D model gallery, 3D tour with points, 3D service menu (each service has a "3D model" setting, else one that fits its name), a different model per stop in 3D object on scroll, and "Let visitors see their logo on it" (the logo stays on their device). Eight ready designs in Add a section. modelsections.js, modelstage.js, modelsite.js. Not used on any page yet.
Four more site styles (26 Dec, Omar: "use what we have to add it in the page looks sites style adding to the 3 existing ones", 3 to 5 more, covering services, cards, carousels): On screen, On show, On the wall, On the cover. Seven parts each with the same jobs (opening, page opening, services, detail, pictures, cards, contact), three ready pages each, plus one carousel (styleSlides) that follows any of the seven styles. Pages move between all seven with their words. Phase 3's poster that breaks, image portal, falling blocks and picture cube live in them. No new library. Not used on any page yet.
Phase 3, three moving sections (26 Dec): opening made of moving dots (word, logo, picture), work on device screens, printed cards that reveal. They follow the page's style (motionparts.js, motionsite.js). Not used on any page yet.
Phase 4: 31 old section templates get new designs, 9 near-copies fold into others, ten oldest page starters rebuilt, five new full pages (check first what the four new styles already cover). Keep the ids used by pageplan.js and pagetools.js.
طبق اليوم / Dish of the Day (25 Dec): the team's own board for Omar, Ahmed and Shaban, in the studio (blue طبق اليوم button in the top bar and at the top of Quick mode) and alone at /#dish. One plate per person, each task on exactly one plate, colour by status, chat, links, files on the task (Library optional), priority, photos, notifications and sounds. Arabic only for now: every English word is written, ENGLISH_ON in dish.js shows the language button. Guest upload links (#drop/<token>, function dish-drop) reach one task's folder only, end by themselves and can be switched off; guests' files wait hidden in the Library until approved. New team role Dish of the Day. No AI in it, by Omar's wish. Notices reach a person only while the studio is open in a tab (no push server). Not built, not asked for: voice notes, phone push. Notification sounds (25 Dec): Omar uploads short clips in the board (Plates button → Sounds): one for any notification, one per kind, one per task (dish_sounds, 0033).
Accounts (25 Dec, migration 0032): sign in with a username until real emails come (Omar sets and changes them in Team → People). Omar's rule: these accounts reach only the board, as a separate small app. The three work on general tasks: files stay on the task, and adding one to the Library is a choice; for guests the Library is the default. Temporary guest accounts can only add images or links to a category or Unclassified, and always end. Owner can see the board as each person. People: Omar, Ahmed Abu Makarim, Ahmed Shaban.
3D object on scroll (25 Dec, second half of Build both): a section where a box, bag, can, mug, book, poster, turntable video or .glb model turns and changes sides as visitors scroll (turn3d.js). OGL, already in the project; no new library or service. PR 240 (page changes) and 241 (3D object) merged 25 Dec. Android greyed out .glb files in the file picker (Omar, 25 Dec): upload boxes that take models have no filter on touch screens and check the file after picking (deviceupload.js). Migration 0030 lets the media bucket take .glb files.
Page changes (25 Dec, Omar liked the page-to-page transitions of landonorris.com and picked Build both: page changes first, then a "3D object on scroll" section as its own PR): Design → Motion → Page changes, seven styles, one page can have its own; off until he chooses one (pagechange.js). No Rive: its free plan adds a splash screen. Feel only, never their colours or assets.
Three site styles in the studio (25 Dec, Omar: "I want them both to be built to be able to choose from easily from the back end"): On press and On the street join On the table. 15 new sections, own header, titles and pop-ups; chooser in Design → Whole look (new page in a style, or move a page with its words and pictures), also in New page and a page's Page theme. No new libraries or services: only heavier weights from Google Fonts. Settings only; nothing on the live site changes until a page uses one.
One style on all pages (25 Dec, Omar's card: "Yes, and convert the main parts"): styleall.js turns standard openings, services and closing contacts into the chosen style on every ticked page; the standard part stays in sec.std, the page's look in page.stdLook, so Back to the standard look works later. A Hero carousel becomes one opening from its first slide.
"On the table" page look (25 Dec, Omar: the site is flat, he wants a creative, untraditional one; he picked this from three playable styles): a page theme with its own ten sections, header, fonts and pop-up look, plus four kinds of service pop-up (before/after, pick one, name on it, steps). tablemodel.js, tablesite.js, table.css. The live pages are not changed: he applies it page by page. Long-term goal behind it: one client brief form → site v1 → v2 (next step, not started). Photos on the site are temporary, so nothing calls them Dorma's work and photo names are off.
Edit on page on phones: no more stacked windows (24 Dec, Omar: stuck scrolling with three windows over each other): the preview fills the phone screen and the studio behind it does not scroll; the panel has three heights (pesheet.js: small, half, tall) and scrolls as one; the action bar on the page is not drawn on phones (quiet in the level message). Computers unchanged.
Carousels are sections (24 Dec, Omar: "treat carousels as the rest of the site items", no jumping to a separate tab): the Hero slides tab is gone; a Hero carousel opens on its page with its slides first and the same folds as other sections (carouselfields.js, carouselBody in admin.js). What every carousel shares moved to Design → Carousels. Search, Go there, Site map, Full editor, name labels and old pinned places open it on its page (placeNow). Still different: a carousel can't go in a pop-up or be saved as a block from its menu.
Company branches (24 Dec, Omar: "allow entering the company branches and address and map for each branch"): Site basics → Branches (cfg.branches) and the section branches (cards with a map each, or a list beside one large map). Google's free embed with no key; the address, coordinates or the Embed a map code place the pin. Omar still has to type his real branches. branches.js, branchsite.js, branchpanel.js.
Preview before you pick, stage 1 (23 Dec, Omar: see how a card look would look before choosing it, close to the list or floating, no scrolling): lists of looks open as drawn tiles with a floating preview of the site beside them (top of the screen on phones); nothing is saved until Use this. Covers card look, corners, padding, descriptions and hover, button look, heading styles, picture shapes, frames, soft edges and photo looks, section edges and backgrounds, page rhythm, palettes, ready-made styles, page themes and Site at a glance; site, page and section level. trymodel.js, trypanel.js, typepick.js live.
Studio names and levels, round 3 (23 Dec, Omar: "a clear path when something needs to be changed"; he approved all eight suggestions): Design tabs named by what you see (Whole look, Colours, Text and icons, Sections, Cards and buttons, Pictures, Header/logo/menus, Motion, Studio options), the same names on the folds inside every section, a sample page to tap (changemap.js), headings over the tabs of Pages and content (TAB_HEADS), the header button beside the header, one word per thing (pop-up, small line above the title, site default). Icon lists fold to one line until needed; the Library has a category drop-down with "6 of 24 for the website" (catdrop.js, libcount.js) and S/M/L pictures. Data keys unchanged; old names still work in studio search.
Arabic title lines and header width (23 Dec, Omar): theme.type.arLine (1.3, Design → Text → Titles → Arabic titles) = line height of every Arabic title, --ar-line; English titles unchanged. PR 230: the phone header always fits the screen (it was 4px too wide in Arabic and showed a strip beside the carousel).
Quick background (23 Dec, Omar: section colour, card colour and background image must be easier to reach): one Background box (Section / All cards / This card: colour, picture or video, pattern) first in Edit on page, on the bar over the tapped part, and at the top of every section in Pages, pop-ups and blocks. New: a section's own picture (sec.bgPic), card colours and pictures (sec.cardBg, item.cardBg, sec.cardOwn[serviceId]), words that adapt (toneVars). quickbg.js, quickbgsite.js, quickbgpanel.js, tests/quickbg.test.ts. More options → Look keeps only the moving effect and shapes.
Articles, slide ideas, video voiceover (23 Dec, Omar approved all three, articles first, and OKed merging each when done; plan: https://claude.ai/artifact/VsgP5MqADABW87WSxcHqis). Step 1 (PR 262, merged): Create an article writes his ChatGPT template (layout:'headings': the AI answers in parts, articlewrite.ts flattenParts turns them into ##  / -  blocks), tags, Arabic in the same press, Suggest topics (ai-write action articleTopics), article lengths (ai.lengths.artShort/artMedium/artLong), ai.articleModel (Flash), Mistral as the last free backup (MISTRAL_API_KEY, not added yet). Not compared with ChatGPT yet. Step 2 done: Slide ideas card on every hero carousel (slideideas.js, slideideaspanel.js, ai-write action slideIdeas; ideas join as hidden slides with Undo). Step 3 done: voiceover in Video maker and Video templates (voiceover.js rules, voicesound.js mix, voicepanel.js card): a sentence and a voice file per scene, EN and AR apart, many files at once by number, scene length follows the voice, music ducks under it, timing per video or per scene. Voices are recorded in the studio (Record button, 26 Dec, recorder.js, also for the sounds of Dish of the Day) or made outside it (ElevenLabs); its free plan has no commercial licence, so Omar should check his plan. Next: hear from Omar how the first real articles, slide ideas and voices turn out.
Spotlight pages (23 Dec, Omar: make the Coming soon page a general temporary page for seasons and big ads, with dates; he chose the name): a page with page.spot (spotlight.js pure rules, spotsite.js cover section spotCover and bars, spotpanel.js studio card, spotbuild.js static files). Modes instead / before, dates, how often, one at a time; checked on every page load (store.ts route, spotGate), the team always sees the site (seesSite). spot.hide (Coming soon) also replaces the static pages and site-data.json with a stripped copy (spotCopy) and asks Google not to list the site. The first version (cfg.site.holding, PR 221 and 222, same day) moves in through moveHolding in normalize. Why it exists: Omar's client had the link and saw the work in progress. Limit: the published settings row in Supabase stays readable with the public key, so it hides the site from people, not from a developer who queries the database.
Print order forms with instant prices (23 Dec, Omar: a form per product type, and prices entered in the studio give an instant quote): printforms.js, printformsite.js, printformspanel.js, migration 0028_print_forms.sql. Products in cfg.shop.print; private rates in table print_rates, never in the public settings. Ten standard products from general knowledge, no prices: Omar enters his own. Plan and options: https://claude.ai/artifact/JpZg547gyV4qiytid7ZKhp. Dorma does not sell paper: keep wording about printed products. Later ideas, not approved: one quote list shared with giveaways, turning a request into a price request.
Logo on the products (23 Dec, Omar, for the giveaways journey): every product in the chosen categories goes through one logo setup with our logo as the example (cfg.shop.logo, cfg.mockups.photos[].ready); visitors without a sign-in then see their own logo in that place (kept in their browser, no uploads). Not set up = off the site. normalize now keeps cfg.mockups: it used to drop it, so Product mockups settings were lost on reload. Not approved yet: branding method per line, date and occasion on the list, supplier price request from a list, logos from client sign-ins.
WhatsApp icon on WhatsApp buttons (23 Dec, Omar): every button that opens WhatsApp shows the logo by itself; Design → Buttons → WhatsApp icon (own colour / WhatsApp green / off, motion.deco.waIcon). waicon.js, tests/waicon.test.ts.
Paper guide placed on the site (23 Dec, Omar): one page page-1 (sizes, nine papers, envelopes), a small paperSizes section on Home before News, and a "Which size and paper?" card in the print pop-ups. Code: asknote.js/asksite.js (the picked size or paper is written into WhatsApp/email or a brief form), materials.js PAPER_LOOKS (drawn papers when there is no photo) + one section button, svcguide.js (c.guide/c.guideOff on a service, inherited below). tests/asknote.test.ts, tests/svcguide.test.ts. The Ask buttons on page-1 open the quote page (quote); the brief form shows the picked size or paper from its first step (st.asked in briefsite.js) and keeps it in the notes. Dorma prints, it does not sell paper (Omar, 23 Dec): every guide text and button talks about a print job ("Ask about printing on this paper", "Print on: Kraft paper", "Print size: A4"; itemWord on both sections).
Two-tone service icons (23 Dec, Omar): 112 new built-in icons (21 drawn for Dorma: offset press, UV lamp, wrapped van, booth, sleeve, laser…; 91 Phosphor duotone, MIT), ids d2-…, one fitting each of the 38 entries of the services tree. Services list → Two-tone icons for your services… previews old → new, tick, Undo. Not applied to the live or draft data by the PR; Omar presses it (or asks) after seeing them.
Words on the slides (23 Dec, Omar): Hero carousel text position (start/centre/end), flow position, height on the picture (bottom/middle/top), flow beside the text in two columns, hide title/subtitle/paragraph; for the carousel and per slide. herowords.js.
Select several posts (23 Dec, Omar): News and articles → tick posts, then delete, duplicate, publish or unpublish together (postbulk.js, postbulkpanel.js), like Pages → Select several pages.
Sliding logos follow their category (23 Dec, Omar): on a Logo wall or Moving strip, building from a category now sets source:'library' (it used to copy that day's marked logos as fixed items); the category box says how many show and how many the "Only marked" choice leaves out, with a Mark button (smartfill.js logoCount, smartpanel.js logoRow). Switching a section's Look to Custom no longer wipes its Style (a scrolling row became a grid): secstyle.js. The scrolling row loops without a gap with few logos and in Arabic. Drafts saved before this lost the word: pick Style → Scrolling row again.
Section background "stuck" on paper (22 Dec, Omar): Home carried its own page.backdrop (paper) from the Calm paper page theme, which rightly beats the site's. The site picker and Site at a glance now list such places (overrides.js kind backdrop) with Use the site's background everywhere (backdrops.js followSiteBackdrop; heroes keep theirs). tests/backdrops.test.ts.
"Only marked" covers hand-picked pictures (22 Dec, Omar chose it on a decision card): markfill.js holdUnmarked runs in renderSite after applySmart (on a copy): unmarked picks on pages, pop-ups, blocks and flows become a marked one of the same kind from their category, or empty; exceptions listed at the top of the file (hand-added logos, News covers, products, presentations). Health rows img:held:<id>. tests/markfill.test.ts.
Where each slide's picture comes from (22 Dec, Omar: temporary label to know a carousel picture's category and For the website mark): switch in Design → Carousels, piclabels.js (pure, localStorage dorma.picLabels, not in the site settings) + piclabelsite.js picLabel (null unless preview or Store.canEdit), used by the hero carousel, slider3d.js and newsviews.js newsSlider. tests/piclabels.test.ts.
Roomier margins on social posts (22 Dec, Omar: logo and text stuck to the edges): one rule maker.js edgeMargins(W,H,space) for logo, words, stickers and pictures in every design of makerart.js; setting edgeSpace (.5 to 2, slider "Space around the edges") in Post pictures, One click, Carousel posts and Video maker; long words shrink (words fit) or the colour panel grows instead of running into the margin; Library shows social files whole (.whole), not cropped. Files already saved keep their old margins until remade.
Studio stays inside the phone screen (22 Dec, Omar: it sometimes went off canvas): phonefit.css (imported last in phonenav.js): rows wrap, grid columns may shrink, .adm-main clips sideways, text boxes are at least 16px so an iPhone doesn't zoom in on them. When adding a studio row of buttons or a 1fr grid, check it at 320 and 375px.
Service buttons per service + Edit on page for tree cards and automatic pop-ups (21 Dec, Omar): svcbuttons.js (c.moreBtn, c.pageBtn hide/words), pageedit.js renderService opens on a tap on a tree card, its More button or anything in an _svc- pop-up (needs edit on Services and categories); same fields in catpanel.js Its pop-up and page. Service pop-ups card (bottom button, site CTA) moved to Pages and content → Pop-ups (admin.js servicePopupsCard).
Where studio features live, rounds 1 and 2 (21 Dec, Omar answered one question at a time; memory note dorma-studio-places-review): Icon library → Library; Other sites + Client hosting → Site care (Sites and hosting area gone, studiolook.js keeps its colour); Google and sharing joins Site basics (combo basics); Studio options → Design; Social combos post (+ Post pictures) and plan (Calendar and saved); Team stays its own area. Round 2: one New page window (admin.js openNewPage: Plan it with me / From a service / Ready-made starter / Surprise me, Blank page), replacing the Pages tab buttons and the ＋ New Page options; Other looks in Edit on page with levels Close to mine / Surprise / Wild (lookslevel.js atLevel/restyleAt, localStorage dorma.lookLevel, used by pageedit.js and designscene.js; magic word unchanged); service texts only in Missing texts → Services (langpanel.js openServiceTexts/serviceTextsLink; the check table and Write every service are folds there, links in Services and categories and Service references); combo deals Clients and deals (People = clients, Board = pipeline); Palettes moved from Design → Colours to Design → Styles (after Site at a glance and the Styles card); name labels switch only in Design → Studio options. No data keys changed; permissions (roles.js PANEL_AREA) unchanged.
Paper sizes guide + Paper types (21 Dec, Omar: centimetres main, mm/inches optional; paper types 1-8 + 12 of the offered list, no weights): new section paperSizes (papersizes.js/papersizesite.js), templates, page starters and recipes; paper-types is a Materials explorer template. Also fixed .qf-trap (spam-trap label at left:-10000px made every Arabic page with a form scroll sideways).
Plan a page with me (21 Dec, Omar approved phase A only): guided page builder, rules only (pageplan.js). Phase B (type one sentence, free Gemini picks the answers) NOT approved; ask first. Plan doc: https://claude.ai/artifact/Wk5nJeiGXHEfDkXhfSZ7oF. Offered for new pages only (not "What's missing on this page?").
Only "For the website" pictures (21 Dec, Omar): motion.deco.picsMarked gains strict ("Only marked, never others": preferMarked returns marked ones even when none, markAllows skips an unmarked hand-set service cover and Build-from-category cover, hasPictures counts marked only). Health check now has one row per unmarked picture/video the site shows (img:unmarked:<id>, usage from the rendered site incl. Auto pictures and the services tree), with Fix it + Mark it For the website (x.mark in carepanel.js), and img:nomarks when the setting is on but nothing is marked. tests/webmark.test.ts.
Real cause of the glued labels (21 Dec): the link pattern [Label](target) rejected spaces in the target, so [Photography & Videography | …](service:Photography & Videography) did not match, and the whole line became the button text (stray [, ](service:…)). Patterns in mdslides.parseFlowLine and mdimport.buttonOf now accept spaces. Tests in tests/bilabel.test.ts.
Bilingual label fix (21 Dec): splitBilingual in new bilabel.js (bar with or without spaces, full-width bar, Arabic-first swap) used by mdslides.labelValue and mdimport.labelOf; before, only | with spaces on both sides split, so Label|عربي landed whole in the English field. tests/bilabel.test.ts.
Slides import: every Flow line is a button (parseFlowLine(line,{plainButton:true}); the flows import still makes plain lines text) and service: buttons carry the service's c.icon when it exists in cfg.icons.
Slides import service: button target (20 Dec): [Label](service:<id or name>) -> resolveService (mdslides.js) -> serviceAction(cfg,c) (servicesfill.js: its page, or {modal,_svc-<id>} when the service opens a pop-up first or has no page). applyServicesTree now also adds the automatic pop-up for any flow button that targets _svc-<id>. Preview warnings in mdimport.js. Tests in tests/mdslides.test.ts.
Picture on phones (20 Dec): slide mobileMedia and carousel defaultMobileMedia (data.js fields, usage scan in the media walker), rendered in site.js (second <img class=pic-phone> beside .pic-desk, swapped by CSS at max-width 760px in styles.css; images only, so a hidden video never loads), slides import key Phone image: (mdslides.js, preview warning in mdimport.js, template note). Cut-out slides and photo-look glow still use the normal picture only.
Focus point on pictures and videos (20 Dec): media[].fx/fy (0 to 1) now apply to images and uploaded videos as CSS object-position via focusCss in focus.js, used by mediaNode in core.js; sliders in the Library detail (admin.js, next to the scene ones). No crop zoom for pictures. Next planned: optional Picture on phones per carousel slide and a carousel default (not built yet). tests/focus.test.ts.
Flow defaults (20 Dec): new flows (makeFlow in admin.js), imported flows (mdimport.js) and slide flows (mdslides.js) now start with separator "none" and makeFlow has two Button items. Existing flows and the starter flows in content.js are unchanged. Carousel: hideSlideSub / hideSlideText ("on every slide") in extras.js hideParts and langcheck.js partHidden.
Slides import: Image: category:<id or name> (20 Dec): pickFromCategory in mdslides.js (newest picture of the category family, preferMarked, taken set so repeats take the next one), warnings in mdimport.js buildSlides, template public/templates/carousel-slides.md has a 4th example slide. Tests in tests/mdslides.test.ts.
For the website mark (20 Dec): media[].forSite (toggle in the Library detail, bulk buttons, ✓ Site tile badge, filter LIB.mark), pure helpers in webmark.js (preferMarked used by smartfill.rulePool, servicesfill.picsOf/coverOf), site setting motion.deco.picsMarked:"only" (Design → Pictures), health line img:unmarked. tests/webmark.test.ts.
Page or pop-up per service (20 Dec): c.opens (""/page/popup) on a service (catpanel.js), page.svcOpens / modal.svcOpens (pageOpensCard in pagewide.js), section ownChoice:'ignore'; resolved by opensFor(sectionLinkTo, c, sec, force) in servicesfill.js (section ignore > page > service > section). Automatic service pop-up's bottom button now needs its page to exist. tests/sitehide.test.ts.
Regrouped settings (21 Dec): the "Pictures for the website" rule moved from Design → Pictures to the top of the Library (Design keeps a link); the Design card "Service pop-ups" holds the bottom button and the call to action; a service's "When someone taps this service" and call-to-action choice sit under "Its pop-up and page" in its row; the Carousels slide import and "Import from a file" link to each other. Only moved UI, no data keys changed.
Sub-services in automatic pop-ups (21 Dec): the pop-up's _svct- Services section now has direct: true; treeGroups then lists the services directly under the start at any depth. Before, a service three levels down (company › group › service) showed itself as the only card. tests/popcta.test.ts.
Call to action in automatic service pop-ups (21 Dec): src/studio/popcta.js (popCtaShown, popCtaContent, popCtaSection): servicePopup appends a cta section (_svcc-<id>). On/off: c.popCta ("on"/"off") on a service or any category above it, else motion.deco.popCta ("on"). Words: c.popCtaOwn {title,text,button}, else cfg.site.popCta, else built in; button falls back to cfg.site.cta. UI: Design → Spacing and layout card, and catpanel.js service details. tests/popcta.test.ts.
Site-wide hide switches (20 Dec): Design → Spacing and layout → cards "Eyebrows and titles" and "Service pop-ups" (21 Dec: split and regrouped; later on 21 Dec, Omar: Service pop-ups moved to Pages and content → Pop-ups under Every pop-up, admin.js servicePopupsCard): motion.deco.eyebrowsOff / galleryTitles (heading of gallery and slider3d sections, withoutGalleryTitle) / modalMore ("hide"), helpers siteEyebrowsHidden / modalMoreHidden in eyebrows.js, used in site.js (buildSection hideParts, fillModal kicker and More button) and langcheck.js. No per-page "show again" yet. tests/sitehide.test.ts. Also fixed 5 type errors in tests/pictureedit.test.ts that made npm run build (and so the Pages deploy) fail.
Picture editor in the Library (19 Dec, uploaded by Omar): pictureedit.js (rules), picturepanel.js (screen), picture.css; crop, turn/flip, enhance, Save as a copy or Replace. Phase 2 (several pictures at once, edit before upload) not built.
How do I…? (19 Dec): howto.js list of ~30 common jobs (steps + go.panel), sheet openHowto in phonenav.js (Quick mode row, Quick search shows matches first), ? button in the top bar (admin.js updateTop), howto.css. tests/howto.test.ts fails if an answer points at a tab id missing from PANELS. When a tab is renamed, update howto.js. Pending: AI "ask a question" on top of the list; Arabic wording.
Publish timer (19 Dec): pubtime.js + Store.pubLog (store.ts publishDraft, localStorage dorma.pubLog), "How long Publish takes" in Site basics → Google and sharing, "Went live in …" toast. Use it to decide whether splitting site data is worth it (advice appears above 1.5 MB). tests/pubtime.test.ts.
Write every service: Only the services I pick (tick list, writePlan which:'pick' + ids, svcrefsui.js; test in tests/svcrefs.test.ts).
Hero carousel height (Height presets + exact px, carouselHeight in banner.js, .hc-short; tests/carouselheight.test.ts).
Studio tidy, review 2, items 1–3 (18 Dec): (1) one-row head on computers: trail + status + New… + Preview menu (Live preview / whole draft / live site) + Publish + ⋯ menu (Reload fresh, Site map); tab names on one sideways-scrolling row beside Find/Advanced/Aa (Open all/Close all inside Find); sticky head 290px → ~100px at 1280×720 (admin.js previewMenu/moreMenu/tabStrip, CSS "One-row studio head"). (2) Section editor words first: Number only when numbering is on, Name in the studio + Save as block + Category and auto pictures in the "Name, link and category" fold, Timing in Look, closed Advanced rows behind one "Show N advanced setting groups" line per fold (secFields, advFoot). (3) Site check → Missing pictures / Missing texts: one short row per place, picker or boxes open on Choose a picture / Type it; single-picture places share an "Other places" card. Review 2 items 4–7 not built (Buttons+Icons tab, Pages tab start, fewer sidebar areas, Voice control to Studio options).
Card padding works on every kind of card (no more Compact making some cards bigger) + Card padding on phones (cardSpacePhone, cardpad.js, --cpk); feature lists on a card look keep room round their icon. PR #195 merged 18 Dec. Section gap on computers (~280px at Normal) left to Omar's Design → Sections spacing.
AI runs that write many places no longer hang (aicall.js): every function call has a 160 s limit and a Stop that cancels at once; busy/slow answers retry once, the minute limit waits with a countdown; a failed place is skipped, not the whole run; Fill missing → "Try again for the ones left". Used by fillpanel, svcrefsui, servicecheckpanel, sitearabicpanel, pagewide.
Magic word ("Bingo"): voice or button, 3 designs made, 1 swapped in with Undo, levels section/block/carousel/flow/pop-up/page/title/cards/buttons (magicword.js, pageedit.js magic, voice.js ear). Carousel designs are thin.
#157 Check every service's texts (EN/AR) · #158 categories behave the same everywhere
#159 Safe phone + PC editing (merge edits, Publish check, Reload fresh)
#160 Palette from photo/logo, card + button looks, 7 Moods · #161 Title and text scale
#162 Quick Form · WhatsApp · Call on every button, the site's own numbers in one place
#163 Built-in logos served from Supabase
Omar's own uploads on 17 Dec (direct to main): conflict loop guard + "Start fresh from the latest", 25 s time limit on Supabase calls, Surprise me "Wild" level, card arrangements (staggered/collage/tilted/overlap)
Card and layout tools (Omar's zips, 15–17 Dec): card look/corners/padding (global, page, section, block), equal height + start/centre/end alignment, five wide-screen Services layouts, Desktop and tablet layout (heading column, bento, tablet columns), "Replace with another…" for a page or pop-up, source drop-downs in Create posts / One click / Video maker / Post pictures, short descriptions on cards (site, page, section, one service)
Picture labels (Library): label pictures, bulk "Label…", and "Only pictures labelled…" in every Auto pictures rule (falls back to the category when nothing is labelled); news/blog excerpt switch; per-service "Hide this short line"; Page rhythm (Calm / Bold / Editorial per page). Uploaded 17 Dec as one zip
Rebuild token DORMA_GITHUB_TOKEN set (17 Dec)
ChatGPT brief phase 4 (Easier studio, PR #170, merged 17 Dec): A01 workspaces in Quick mode + sidebar, A02 "Where each setting comes from" in Edit on page
ChatGPT brief phase 5 (Design, PR after #170): D05 motion levels + content never waits, D02 section backgrounds library, D03 page themes
Photo looks (blend, glows, frosted frame, black and white, duotone, cut-out subject): PR #167, merged 17 Dec
Missing texts (Writing help, 17 Dec, Omar: "build all three, merge each"): #178 one list of missing English / Arabic / empty boxes with exact Go there and Write with AI per box; #179 "Fill everything that is missing" (English first, then Arabic, whole site or one place) + Services view (style and word ranges for every service writer, Write everything missing, Write with AI / Again with a note / Undo per text). #179 also fixed Fill missing content's English step (broken since #155). Not yet tried with real Gemini answers.
Design tidy, one place per setting (18 Dec, Omar chose "all 8 in one PR"): Section backgrounds card (colour + strength dark/light, still pattern, moving effect, shapes) and a section's More options → Background group; Cards and corners card in Spacing and layout; button look only in Buttons; strengths next to their colours (not in Fine-tune); type-scale hides old size sliders; one width list with Exact…; Moods + Saved styles = one Styles card; old decoGlobal removed. Same data keys, no migration. PR #181, merged 18 Dec.
Hero templates like Omar's references (18 Dec, PR #191 merged): picture frames (pill, arch, circle, blob, leaf) in Free layout and per section, sparkle/star/dots/blob shapes, word badges, cut-out boxes; Hero carousel picture beside the words in a big circle, slide bars, Swipe button; ready Free layout designs with phone versions + a dark hero carousel template.
7 more templates + special cases (18 Dec, PR after #191, Omar pre-approved the merge): service at a glance (+ Create from services → page at a glance), materials showcase, project story strip, campaign landing, 4 Free layout posters, trust band, seasonal offer pop-up; thank-you, coming soon and event landing starters.
AI writer → Lengths and style (18 Dec, PR #182, merged): English and Arabic word ranges for service short/detailed descriptions and carousel slide title/paragraph, sent by every AI writer; service style/note/general moved there from Missing texts.
Studio settings reorganisation, items 1–5 (18 Dec, PR #183): Site at a glance (Design → Styles), pages open on their sections with one "This page's look" card, section More options in 3 folds (Link and flow / Layout / Look), Hero slides → Every carousel, Brand and languages → Site basics (first in Pages and content, with Google and shared links).
Case study and Pricing or packages page starters (18 Dec, PR #189, merged): ＋ New… → Page. Facts only Dorma can give read "[To be supplied by Dorma]" / "[تُضاف من قِبل دورما]"; packages say "Price on request". Templates case-*, cta-similar, pricing-*, faq-pricing; starters may set hero words (starterHero).
Social files out of the main Library (18 Dec, PR #192, merged): files Social saves (label social, or category social-media and below; music excepted) are left out of the Library view, every picker and Auto pictures (socialfiles.js, libFilter({social,look}), rulePool, catbuild) until "Show social files" is ticked or the social category is opened. Social → Saved unchanged.
Pending plans and open ideas
Solution finder (23 Dec). Phase 1 = the Client needs tab, the By need / By service section and Request a quote (approved by Omar). After the merge the Home section, the ten needs and the quote page go into the draft for him to review; the hero carousel stays exactly as it is. Phase 2 (site search, Solutions page, Health check warnings) and phase 3 (needs in carousels and service pages, import/export, counting) wait for his go.
Item
Status
More websites for the Agency's Work page (Omar, 27 Dec: "will add the rest later .. put it in the plan")
The first one, adamshearman.org, is in the draft. When he sends more links: add each to the Websites part of page work on site dorma-agency (computer and phone screenshots; each host needs his yes on the network card), and ask what Dorma did on each. With three or more, turn the part into a row of sites. Still to come from him as well: titles for the five videos, sharper originals of the Google stand and the FAO stage.
Picture editor in the Library (Omar asked 19 Dec; phase 1 built 19 Dec, phase 2 pending)
Free, in the browser (canvas), no AI. Phase 1 (done): open a picture in the Library → crop (free, 16:9, 4:3, 1:1, 9:16, 4:5), rotate/flip, enhance (brightness, contrast, saturation, warmth, sharpness, Auto enhance, Reset), live preview, Save as a copy (default) or Replace (asks first). Phase 2 (pending): apply the same enhance to several pictures, and "Edit before upload" with a resize option (e.g. longest side 2400 px). Notes: pictures only, not videos; shrink very large photos (over ~12 MP) to a working size first; respect phone camera rotation (EXIF); copies appear next to the original and Used in still works; the Library's existing focus point / crop zoom and the logo-copy step (watermark) are the models to reuse.
Studio settings reorganisation (18 Dec)
Review of 65 tabs, 11 suggestions (Claude Doc "Studio settings: what to move for fewer clicks"). Items 1–5 merged in PR #183: Site at a glance (glance.js, glancepanel.js), page editor opens on Sections + one "This page's look" card, section More options in 3 folds (Link and flow / Layout / Look), Hero slides → Every carousel, Brand and languages → Site basics in Pages and content. Items 6–11 merged in PR #185 (18 Dec): pop-ups/flows in Pages and content with Every pop-up / Every flow, shared tabs with chips (tabcombos.js: Site check, Messages in Clients and messages, Price requests, Header and contact buttons, Make a post, Videos, Campaigns), Library folders edited only in Library. Not done: the small tidy-ups (Import tab, My studio menu).
AI writing recipes (Omar, 18 Dec)
Parked idea, not started; build only when Omar asks. One recipe per kind of box (service short and detailed description, carousel slide title, and so on): rules + one approved English example + one Modern Standard Arabic example for Egyptian buyers. Edited in Writing help → AI writer → Recipes, sent with every AI request (free Gemini); keep recipes short so prompts stay small. Builds on Lengths and style (ailengths.js, PR #182), which already sets the word ranges per kind of box.
Client hosting, packaging upgrade
Omar asked (17 Dec). Offered: (1) content source choice: live from Supabase or files on the host (content + pictures packed in, refreshed on Publish); (2) "Test on my PC" double-click launcher in the ZIP; (3) switch to leave the studio out; (4) optional JSON history on GitHub (off, repo is public). Waiting for Omar's choice.
Client hosting, Final build
Own Supabase for a client + data move. Not built; steps listed in the studio (deliver.js FINAL_BUILD_STEPS).
More sites, stage 2
AI fills a kit's [placeholders] from the brand text. Not asked yet. Stage 1 + 3 are live.
Categories leftovers
News page rows per category still match exactly (not sub-categories). Stage 5 one-page service template (banner, pictures/video, work gallery with hearts, favourites → WhatsApp) mock-up made, not built.
Page rhythm / labels leftovers
Page rhythm is per page only (no site-wide default, not in Copy look). Layout settings (desk) are per section only: not in Copy look, no page or global default. Labels are plain tags: no list of allowed labels yet; Photo grids keep their strict Only tag.
Header button
Doesn't follow the new Button look yet (small gap from #160).
Unused media
222 files (73 MB) in Supabase not used anywhere. Plan: a list Omar ticks himself before anything is deleted.
Unsplash
20 pictures are hotlinked (Unsplash's rule). Possible option to copy them into Supabase. Not decided.
Design ideas 2, 4–8 (17 Dec list)
2 Font pairings: Don't do (Omar). 4 Section backgrounds, 7 Page themes, 8 Free layout: built (#171, #172). 5 Scroll effects per element and 6 Hover effects library: not started; ask first.
Video / image server
Later idea: move videos (and maybe images) to an image/video server or Cloudflare R2. Pictures are stored as a path plus one base address, so a move mostly means copying files and changing that address and the upload target.
Multi-device leftovers
Social plan and presentations are last-write-wins for some fields; extra sites' "Keep mine" makes no backup copy.

ChatGPT brief phases 4–6: where the build stands (thread "Build studio and design phases 4 to 6")
Omar asked (17 Dec) for phases 4, then 5, then 6, one PR each, merged after each phase once checks pass. Then (17 Dec evening) Omar asked for phase 3, then phase 2, merged after each.
Phase
State
Files
3 S01 sales pipeline · C09 campaign results
Merged (#174)
Migration 0026_sales_pipeline.sql (deals, campaign_visits, count_visit, send_tagged, campaign_results, enquiries/wishlists.campaign); pipeline.js, pipelinepanel.js, campaigntags.js, campaignresultspanel.js. S01 was planned after V02: a phase 2 brief (enquiry kind brief) needs no pipeline change, fromEnquiry already names it "Project brief".
2a V02 brief form (no uploads) · V01 what are you planning
Merged (#175)
Migration 0027_project_briefs.sql (enquiries.kind adds brief, column brief jsonb, submit_enquiry stores it). brief.js (pure: services offered, questions per service, briefPayload), briefsite.js (sections brief and planner), brief.css. Planner tiles hand picked services to the brief form (sessionStorage dorma.briefPick / event dorma:brief). Briefs arrive in Inbox (filter Project briefs) and go to the Sales pipeline as "Project brief".
2b C04 related items · V04 materials explorer
Merged (#176)
Sections related (You may also like: hand picks, then services/pages/news/products sharing the page's category, related.js) and materials (filter chips from "Good for", facts as Label: value, services, button; materials.js); site relatedsite.js + related.css. Content is Omar's own: the starter has one empty material.

Phase 1 (T03, T04) is not asked for yet.
Phase
State
Files (see CLAUDE.md for details)
4 A01 workspaces · A02 where each setting comes from
Merged (#170)
workspaces.js, quickmodel.js extra tiles, admin.js drawSide, settingsource.js, sourcepanel.js
5 D05 motion levels · D02 section backgrounds · D03 page themes
Merged (#171)
motionlevel.js, motionlevelsite.js, backdrops.js, backdropsite.js, pagethemes.js, designphase5panel.js; settingsource.js has chains for them
6a A03 free layout editor (Omar: free layout first, own PR)
Merged (#172)
freelayout.js (pure rules), freelayoutsite.js, freelayout.css, freelayoutpanel.js + .css; section type freeLayout, field kind freeLayout in admin.js F
6b C01 campaign builder
Merged (#173)
campaign.js (pure), campaignpanel.js, campaign.css; tab campaigns in the Social area and the Marketing workspace, cfg.campaigns

Phase 6 plan (to continue later if this thread stops):
C01 Campaign builder (one PR): a tab "Campaign builder" in the Social area (and the Marketing workspace in workspaces.js). One brief: a service from the tree, goal, who it is for, offer or message (never invented numbers), dates, languages. Pure model campaign.js (plan of pieces, cfg.campaigns list with id/name/brief/pieces/status), UI campaignpanel.js. Pieces reuse what exists: landing page (servicesfill.js pageFromCategory), news article (blank post + ai-write), captions per platform (Social One click / AI captions), carousel post, video template (Social → Video templates). Everything is made as drafts on a review list (Keep / Drop each, one Undo) before it joins the site; pieces carry the campaign id (and C09 link tags if phase 3 built them). Free Gemini only.
A03 Free layout editor (stage 1 built as 6a; Tablet/Phone "Lay out the rest for me" = layOutRest and circle/ring shapes fix added after; Omar chose to keep the computer layout as the base, not mobile-first; later stages: per-box animation, use inside pop-ups, Save as a block from the editor): a new section type freeLayout (SECTION_TYPES in data.js, renderer in a freelayoutsite.js): boxes (text, picture, button, shape, icon) placed on a CSS grid (12 columns computers, 6 tablets, 4 phones), each box with column/row/span per screen size, snap to the grid, overlap with an order (z). Pure rules in freelayout.js (place, move, resize, clamp, fill phone layout from desktop). Studio editor freelayoutpanel.js: drag/resize on a grid with snap (use dragarm.js on touch), screen size switch, "Save as a block". Bilingual text, RTL mirrors columns. Later stages: per-box animation, use inside pop-ups.
Upload hazard (happened 17 Dec): Omar uploads files from zips by hand. A zip built from an old copy of admin.js, site.js or docs/admin-manual.md overwrites newer work (it reverted about 1,000 lines and many features once). Always build from a fresh clone of main just before making the zip, send only the files you changed, and re-check main after Omar uploads.
ChatGPT brief (17 Dec): Omar's do / don't do
ChatGPT's review of Dorma (A01–A06, V01–V06, S01–S03, C01–C09, D01–D05, T01–T10 + live-site problems) was checked against the code and sorted easy / medium / hard in chatgpt-brief-review.md. Omar decides item by item; build nothing until the item says Do.
Item
Decision
Note
Live-site fixes ("New page" in menu, "Sings" typo, دورما in English text, empty header quote label)
Omar fixes himself
Data only; no code needed
A06 Launch checklist in Health check (easy)
Skipped (undecided)


C05 Saved picture sets in the Library (easy)
Don't do


C06 Picture source and licence notes (easy)
Don't do


C08 Old content reminder (easy)
Don't do


D01 EN + AR font pairings (easy; was design idea 2)
Don't do


T02 Page speed reports (easy)
Don't do


T07 Financial proposal PDFs to a private bucket (medium)
Later
Today they sit in the public media bucket
T03 Keep the last good static pages when pre-render fails (medium)
Do
Build after the list is done
T04 Clear Publish steps (saved → published → building → live) (medium)
Do
Build after the list is done
T01 Automatic browser tests (medium)
Later


T05 Backups that include pictures and videos (ZIP download) (medium)
Later


T06 Phone/tablet picture sizes made on upload (medium)
Later
Supabase image resizing is paid; do it on upload
T10 Recover interrupted work (medium)
Later


A01 Workspaces in Quick mode (Design, Content, Creative, Marketing, Sales, Site) (medium)
Do
Build after the list is done
A02 Where each setting comes from + Reset to inherited, in Edit on page (medium)
Do
Build after the list is done
A05 Draft vs live side by side + restore one section (medium)
Later


V01 "What are you planning?" needs → services, from the services tree (medium)
Do
Build after the list is done
V02 Guided project brief form, EN/AR, per-service questions, to Inbox (medium)
Do, no file uploads
Build after the list is done
V03 Public site search box (medium)
Later → built 28 Dec
siteSearch section, with page concepts phase 1; tests not run yet
V04 Materials and finishes explorer section (medium)
Do
Content (photos, texts) from Omar; never invent claims
V06 Visitors save services/ideas and send as one enquiry (medium)
Later


C02/D04 Design suggestions that fit the content (medium)
Skipped (undecided)


C03 Separate phone and desktop crop per picture (medium)
Skipped (undecided)


C04 Related items across services, news, products (suggested from categories + by hand) (medium)
Do
Build after the list is done
C07 Video maker queue/progress/less memory on phones (medium)
Later


C09 Campaign results: tagged links, visits and enquiries per tag, own free counter (medium)
Do
Real numbers only; needs a migration
D02 Section backgrounds library: textures, patterns, gradients, halftone (medium; design idea 4)
Do
Build after the list is done
D03 Page themes, one page only, Undo + Back to site style (medium; design idea 7)
Do
Build on Page rhythm and Moods, don't duplicate
D05 Motion levels (Static/Subtle/Standard/Cinematic) + reduced motion, content never waits for animation (medium)
Do
Build after the list is done
A03 Free layout editor per screen size, CSS grid, snap, save as block (hard; design idea 8)
Do
Big: build in stages
A04 Selective publishing (hard)
Later


V05 Portfolio projects as one record (hard)
Later


S01 One sales pipeline (Inbox, leads, wish lists, price requests, quotes) (hard)
Do
After V02; new table + migration
S02 Client approvals of quotes and artwork (hard)
Later
Needs S01 and T07 first
S03 Production tracking (hard)
Later
After S01
C01 Campaign builder: one brief → page, article, captions, carousel, video, review before keeping (hard)
Do
Reuse existing tools; pairs with C09 tags
T08 Each client on their own Supabase (Final build) (hard)
Later
Free plan = 2 projects per account
T09 Versioned site kits (hard)
Later



Build plan for the "Do" items (Omar asked for phases, 17 Dec)
Start each phase only after Omar says go. Phases 2–6 merged 17 Dec (#170–#176, see the table above); phase 1 not started. Each phase = one or two small PRs.
Phase
Items
Why this order
1 · Publishing you can trust
T03 keep last good static pages · T04 clear Publish steps
Small, protect everything that follows
2 · More and better enquiries
V02 guided brief form (no uploads) · V01 "What are you planning?" · C04 related items · V04 materials explorer
Visitor side first; V02 feeds the pipeline in phase 3. V04 needs Omar's photos and texts
3 · Sales
S01 one sales pipeline · C09 campaign results
S01 needs V02; C09's link tags show where each deal came from
4 · Easier studio
A01 workspaces · A02 where each setting comes from
A01's Sales workspace can include the phase 3 pipeline
5 · Design
D05 motion levels · D02 section backgrounds · D03 page themes
D03 combines D02 backgrounds and D05 motion into page looks
6 · Big builds
C01 campaign builder · A03 free layout editor
C01 uses C09 tags and V01/C04; A03 is the largest and riskiest, done in stages

Standing rules from Omar
Free only. No paid services or heavy frameworks; free tiers and free libraries.
Ask before starting big new ideas. Small fixes can go ahead.
Merge only when Omar says so ("merge all" / "merge when done" = yes for that work).
Bilingual: visitor text is { en, ar }; Arabic is RTL with the Arabic font. Check both on phone width.
Everything is controlled from the studio, in plain English for non-technical editors; deletions go through askConfirm.
Colours named in words next to swatches; simple one-press palettes.
Each site has its own categories and Library; never share them.
Never invent clients, results or numbers in site content.
Admin manual: keep docs/admin-manual.md updated; do not rebuild the PDF unless Omar asks.
An open studio tab can save over changes made elsewhere: after any direct data change, tell Omar to reload.
Never commit secrets; the key in src/config.ts is the public publishable key.
Ready pages, Phase A (28 Dec): readypages.js (recipes, pure), readypanel.js (＋ New page → Ready pages: pick a page, then the site's own look or one of the seven styles), public/404.html. Nine pages: Questions and answers, Thank you, Page not found, Team, Clients and partners, Testimonials, Our work, How we work, Downloads. Dropped on purpose: Careers, Privacy, Terms, Certificates and awards. Pages start out of the menu; the three trust pages keep [To be supplied by Dorma] and the studio says what to add. A page cannot be kept out of Publish: it goes live with the next Publish, so leave the trust pages alone until they are filled or delete them. The 404 file uses system fonts (it is stand-alone); colours and the brand name come from the published site-data.json when it exists. Not tried in a real browser or on GitHub Pages. Plan: Dorma pages and styles plan - 28 Dec.
Ready pages, Phase B (28 Dec): most of it already existed (page tiles in Page theme = Change style; Use one style on all pages; per-style site colours + font:'site'). Added: PLAN_STEPS/READY_STEPS/stepsFor in pageplan.js and the Plan a page window offers the 9 ready pages under "Or a standard page" (then only a look step, then makeReady); siteDefaultFor/isSiteDefault in stylekit.js and a button "Use the site default colours and title font" in every style's colours and titles (stylespanel.js styleFields). tests/phaseb.test.ts. Not tried in a real browser.
