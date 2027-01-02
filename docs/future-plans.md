# Dorma: future plans

What we are doing next, and what we decided not to do. Written so that a person or another AI system can read it without knowing the history.

State of things on **31 December 2026** (code up to pull request #323). What the system is today is in [`dorma-system-full.md`](dorma-system-full.md). How to use it is in [`admin-manual.md`](admin-manual.md).

**How to read this file**

| Group | Meaning |
|---|---|
| [1. Where this is going](#1-where-this-is-going) | The long-term goal |
| [2. Agreed, still to build](#2-agreed-still-to-build) | Omar agreed to it. Each merge and each publish still needs his word |
| [3. Waiting on Omar](#3-waiting-on-omar) | Built. It needs information, a test or a decision from him |
| [4. Ideas, not approved](#4-ideas-not-approved) | Do not build before he says yes |
| [5. Parked](#5-parked) | He wants it, but later. Do not start it by yourself |
| [6. Decided against, or removed](#6-decided-against-or-removed) | Do not suggest these again without a new reason |
| [7. Still to be tested](#7-still-to-be-tested) | Built, but not proven on real devices or accounts |

---

## Dorma X (approved 2 Jan 2027)

Dorma X is the global system: categories, services, Library, references, sentences, wording and templates. It has its own separate address. Dorma and The Wayout are client sites beside it; a site takes what it chooses and keeps its own local resources. The goal: websites and blogs that update with as few AI tokens as possible.

Omar's rules for the build: phase by phase, merge each one when it is done and tell him, update the handoff and `CLAUDE.md` each time. Deletions need his yes first. On 2 Jan he added: merge each phase by itself and go on with the remaining ones, and tell him when each starts and ends. Order: 8, then 10 and 5, then 6, 7 and 9.

| Phase | What | State |
|---|---|---|
| Tidy | Hide 46 ready sections and 30 page starters that repeat others | Done 2 Jan |
| 1 | Company fact sheet per site; the AI writes as the site's own company | Done 2 Jan. Two sheets are written, for Dorma Print & Production and for Dorma Agency; they go in with phase 4, after Omar reads them |
| 2 | Dorma X gets its own private place and address, starting as a cleaned copy of Dorma's global parts | Done 2 Jan. Omar presses Set up Dorma X |
| 3 | Sites take categories, services, references, sentences and Library folders from it, or make their own copy; `{company}` becomes the site's name | Done 2 Jan. First real use: The Wayout, when Omar chooses |
| 4 | Two fresh sites, **Dorma Print & Production** and **Dorma Agency**, built from the fact sheets; each names the other as its trusted partner. The old Dorma website and `dorma-copy` go afterwards (Omar, 2 Jan) | Sites built and the studio can bring them in from files (New site from a file). Omar chose on 2 Jan: the new Print & Production site replaces Dorma, the copy is deleted. He brought both in and deleted the copy himself (seen 2 Jan 14:13 UTC). Waiting for him: look at them, then press **Make it the main website** next to Print & Production and Publish. The old Dorma row holds the Library files, clients, presentations, Social and the team board, so its pages are replaced, never the row deleted |
| 8 | One plan for a whole website: a guided form in the studio, or the same questions as a file to fill in outside (.md or .json); either one builds a draft site | Done 2 Jan, moved ahead of 5 to 7 by Omar. `siteplan.js` |
| 10 | Reference finder: a free AI proposes references per service or category with their sources, the admin picks; general knowledge on or off and a choice of AI (free, or Claude) on each step; the same for pillars, topics and articles | **Done** 2 Jan. The free AI names pages it knows and the studio opens each one; Wikipedia search; real web search goes through a file for Claude or ChatGPT, because Google's free search may not be used to collect links |
| 5 | Content pillars per company | **Done** 2 Jan. A plan for each site (`0038`); pillars from the free AI, a file, a ready set or another company's plan; topics from the free AI |
| 6 | Blog pipeline: blog page and Home part in new sites, articles keep their service, approval in one go | Done 2 Jan: Content plan → Articles, Add the blog page |
| 7 | One place for any .md file; marks on texts whose facts changed | **Done** 2 Jan: Import from a file → Any file; Missing texts → Needs an update. All phases are done |
| 9 | Carousel lines, voiceover, music and video tools on every site | Done 2 Jan (`0039`); Post now and Campaigns stay Dorma only |

Left out on purpose: a Library photo search by category (he dropped it, 2 Jan). Free web search through Gemini works only on 2.5 Flash-Lite (500 a day, checked 2 Jan).

## The service as the source everywhere (approved 27 Dec 2026)

Part 1 (carousels, videos, folders with texts) and part 2 (sections, cards, flows, pages, photo grids, backgrounds, saved settings) and part 3 (Make a whole website: style first, how deep, About sections to tick, pages that keep following their service; Video templates ask the two questions; Make a post from a folder with its own words) are built. Still open:
- The ready site kits start with no services tree, so they have nothing to follow yet.
- Questions and answers per service: parked by Omar.

## Content pillars and divisions (Phase 1 approved 27 Dec 2026)

Built: the Content plan tab (divisions, pillars, topics, .md files in, review and approval). Texts are written outside by an AI from the file the studio makes; Omar chose this.
- Also built: a division (Print, Agency, both) on Library files, all starting unsorted, and copying files into the Agency site's own Library. Sorting the files is Omar's.
- Phase 2, built 29 Dec (`contentsend.js`): an approved article becomes an unpublished draft in News and articles, an approved social text goes to the calendar. Not yet tried with a real approved text. The Agency site has no articles page yet.
- Phase 3, not started: a calendar per division, where a topic was used, results.

## Sharing Dorma's Library with other sites (first version approved 31 Dec 2026)

Omar: "Eventually every site will keep its own library but for now let's make it shared upon choice to save space." So sharing is a choice per site and temporary; the long-term rule stays that every site has its own Library and folders.

- **First version** (`sharedlib.js`): the owner of another site picks Dorma folders, view only, and the normal pickers show them; new sites can start on Dorma's files; Dorma never deletes a file another site uses.
- **Not in it, only if he asks:** connected folders filling sections by themselves, suggested folders in Make a whole website, sharing between two other sites, access per folder in the database (every studio editor can already read Dorma's draft).
- **To end it for a site:** its Library → Make own copies.
- Waits for his OK: clearing the files left behind by six deleted sites (about 106 MB on 31 Dec), and Koko's copies that equal Dorma's (113 MB).

## 1. Where this is going

Dorma began as the website of Dorma Advertising, an agency and printing company in Egypt. It has become a **studio that makes websites**: pages, looks, pictures, 3D, social posts, videos, price forms and client documents, all controlled by people who don't write code.

- **The focus since 25 December is the studio itself**, more than the content of Dorma's own website.
- **The long-term goal:** a client fills in one form, the studio makes a first version of their website, the client comments, and the studio makes the second version, with as little hand work as possible. *Make a whole website* (Design → Da Vinci) is the first part. It works from a brief of ten questions, or from one plan filled in here or in a file (`siteplan.js`, 2 Jan), without AI. The client filling it in on a page of their own and commenting is still to build.
- **What stays true:** free services only, light static pages, English and Arabic, and nothing invented about clients, results or numbers.

---

## 2. Agreed, still to build

| Plan | What is done | What comes next | What it needs |
|---|---|---|---|
| **The separate agency website** (`dorma-agency`) | A full draft: 15 pages, plus a Work page with three projects | See the list below | Omar's answers, then his word to publish |
| **Posting to Facebook, Instagram and LinkedIn from the studio** | Step 1: *Post now*, through Buffer's free plan | Step 2: the calendar posts by itself. It is off for each post until switched on, with one switch to pause everything. Step 3: carousels, videos and the LinkedIn PDF | Omar's free Buffer account with the three pages connected, and step 1 working |
| **Da Vinci with paid Claude** | The free version works. The *Use Claude (paid)* box is on the screen, but locked | Better designs from an idea or a picture, with the cost shown before each press and a monthly limit | An Anthropic API account with credit. The key is kept in Supabase only. Send it the likes and dislikes too (`askBody` already has them) |
| **ChatGPT batch 3** (order approved 31 Dec: *Build all, show me each stage*) | Stage 1: the website openings (W09 to W12) and picture or video inside giant words (S09), `openings.js`. Stage 2: a post layout with the title on top of a full picture (P01 to P03), and the Card dealer carousel (C12). Stage 3: the Puzzle look of the checklist (F12) and the Gearbox flow (F11). Stage 4: Rolling billboard (C10) and Scratch to reveal (S12) | Nothing of the four stages. For later, only on his word: S10, S11, C11, F09, F10, P04 | All four built and merged on his card tap of 31 Dec. Everything generic: words, steps and pieces come from the site's own services |
| **Publishing you can trust** | Built 29 and 30 Dec: the last good static pages stay when making new ones fails, and the studio shows Saved, Published, Building, Live | Only a check: watch one real Publish reach *Live* | Omar's next Publish |

### The agency website: what is left

- **Websites on the Work page.** There is **one website for now** (www.adamshearman.org). It goes on by itself, and **Omar will send the other links later**. Each new one gets its pictures and a short line.
- Settle the "made by" and credit wording on the three projects, and get permission to show them. **This must be done before publishing.**
- Choose the final name (it is "Dorma Agency" for now) and add the agency's one-colour logo.
- Titles for the five videos, and sharper originals of some project photos.
- Press *Make own copies* in its Library, so its pictures no longer depend on Dorma's folder.

---

## 3. Waiting on Omar

**Printing and prices**

| Item | What is needed |
|---|---|
| Rules on the order form | Confirm that stapled booklets go up in 4 pages and glued ones in 2. This was assumed |
| Instant prices for visitors | Enter the selling rates and switch on the instant price for each product. Until then the forms take requests without a price |
| Print price calculator | Replace the estimated costs with real ones, set the margin and VAT, and check it against a few past jobs |
| Price by voice | Try it on a phone |
| 3D order forms | Decide whether the live order page and the Paper guide change to the 3D look |
| *Print request form* (a saved section) | It is on the Paper guide only. Omar will say when to use it on the printing services |

**Content**

| Item | What is needed |
|---|---|
| Company profile (PDF) | The list of machines with photos and facts, and three to six real projects |
| Giveaways page | The page is ready but has no products. Add them, link the page to the client need, and decide on the menu |
| Branches | The real addresses, phone numbers and map links |
| Services | Pictures for the services that have none marked *For the website*, and a check of the Arabic service names |
| 3D models | A check of the Arabic names |
| Two-tone service icons | Press *Two-tone icons for your services…* if he likes the look |
| Photos labelled "Dorma work" | Sort them under the right services |

**Decisions and reviews**

| Item | What is needed |
|---|---|
| Trial website `dorma-da-vinci` | Publish it, move some of its pages into the main site, or leave it |
| Studio map | He has a list of every screen with a code and may send a new order for them |
| AI articles, slide ideas and voiceover | Try them and say how they compare with ChatGPT. A free Mistral key can be added as one more backup writer |
| Clean start | A list of stored files that no Library uses. He sees the list first, because deleting them can't be undone |
| New print effects and digital scenes | They are ready but not on any live page. He chooses where they go |
| Optional extra sections of the brief of 27 December | None was picked, so none is built. Ask him which before starting one |

---

## 4. Ideas, not approved

**Websites made with less hand work**
- **Website maker, next** (testing notes of 31 Dec): headlines taken from the services and saved sentences, and more openings for On screen and On the street.
- **16 motion templates** for carousels and videos: try Booth Assembly first.
- **Client brief form to a finished site**: the client fills in the form, version 1 is made, the client comments, version 2 follows.
- **AI fills a ready kit** from the client's own text, in place of the [square brackets].
- **Plan a page with me, phase B**: type one sentence and the free AI picks the answers.
- **A one-page service template**: banner, pictures or video, a gallery with hearts, and favourites sent by WhatsApp. There is a mock-up only.

**Content and marketing**
- **Solution finder, phase 2**: search on the website, a Solutions page with its menu, and warnings in the Health check. **Phase 3**: needs inside carousels and service pages, import and export, and counting.
- **Email alerts** for new messages. This needs a free account with an email service.

**Ordering and pricing**
- One quote list for giveaways and print, with the branding method on each line, the date and the occasion.
- Use the price calculator to fill the visitors' instant prices, giveaways and price offers.

**The studio**
- **A full security review.**
- **Picture editor, phase 2**: the same correction on several pictures at once, and edit before upload.
- **Tidying left from the reviews**: fewer areas in the side menu, buttons and icons together, and the header button following the Button look.
- Ask a question in *How do I…?* and get an answer from the AI.

**Design and motion**
- Effects while scrolling for one element, and a library of hover effects.
- Free layout: movement for each box, and use inside pop-ups.
- Page rhythm and layout settings for the whole site, not only for one page or section.
- Carousels: remove the weakest 3D slider styles, merge four video templates that look alike, and add new endings.

**Files**
- Delete about 220 unused files (73 MB) from a list that Omar ticks.
- Copy the 20 pictures that still load from Unsplash into our own storage.

---

## 5. Parked

| Plan | Why it waits |
|---|---|
| **Two versions of every picture**, small for the website and high quality for print. The print PDF would pick the high one by itself | Check the storage first: the free plan has 1 GB for everything |
| **Move Dorma's website to its own hosting** (dorma-adv.com) | On hold. The build must also be sent to the host automatically after each Publish. GitHub Pages stays as a backup |
| **Make the code private** | Only after that move, and with a paid GitHub plan |
| **A separate database for a client** | Comes with the first client who needs it. The free plan allows two projects |
| **Better package for client hosting**: content as files on the host, a test on your own computer, and a version without the studio | Offered, not chosen yet |
| **Three ways of editing in the studio** (Simple, Design, Expert) | From his ChatGPT files of 31 Dec (S5). Omar, 31 Dec: skip for now, consider later. Quick mode, workspaces and the Advanced boxes cover part of it |
| **A dashboard for each project**: one screen with what is ready, waiting and missing | From the same files (S10). Omar, 31 Dec: skip for now, consider later |
| **Preview before you pick, stage 2**: menus, animations, pop-ups and flows | On hold |
| **Skills from GitHub for Claude** (ready instructions it follows while working on Dorma) | Reviewed 2 Jan, none installed: the studio's own rules already cover most of them. Taken from it: the Arabic phrase list in the AI writer. Possible later: one accessibility check (`addyosmani/web-quality-skills`) before the two new sites go live |
| **AI writing recipes**: rules and an approved example for each kind of text box | Build only when asked |
| **A video and image server**, or Cloudflare R2 | When storage or traffic asks for it |

**From his ChatGPT files of 31 December.** Omar, 31 Dec: put these in the future plans for now. The files are in the project files, `dorma/chatgpt-ideas-2026-12-31/`; the codes are theirs. S5 and S10 are in the table above. Built already (PR 312): PDF purposes, kinds of business, white label (P1, P2) and two repairs. Suggested order:

1. **Site map as a checklist** (S3), with the same checks shown before Publish (S6): how ready each page is, and every warning opens the exact place.
2. **Portfolio PDF for the phone (9:16) and for a screen (16:9)** (P3), with a choice of file size and quality (P6).
3. **Portfolio PDF: a layout for each page**, and Da Vinci for its pages (P4).
4. **Building assistant** (S4): a short list for the page being made, with *Fix next issue*.
5. **Section navigator** (S8): the page's sections always in view, with small pictures.
6. **New PDF designs** (P5): three at most, Minimal, Full Frame and Catalogue. The other suggested ones are too close to what is there.
7. **Small additions to what the studio already has:** the opening behaviour in plain words beside a button (S1), *Why is this hidden?* (S2), linked uses counted apart from copies (S7), favourites when adding a section (S9), *Apply to similar sections* and *Mark as reviewed* (S11).

**From his ChatGPT batch 3 (31 December).** Files in the project files, `dorma/chatgpt-ideas-2026-12-31/batch-3/`. Not in the four approved stages, to decide later: S10, S11, C11, F09, F10 and P04 (needs a matching line drawing). C09, the vinyl record, was rejected. Also to do for a generic system: some older ready sections still start with words about Dorma (the *about* sentence, for example).

**From his ChatGPT file with 35 visuals (31 December).** Files in the project files, `dorma/chatgpt-ideas-2026-12-31/35-visuals/`; the codes are theirs. Omar chose the voice-over, the tall video rule and eight visuals (S01, S08, F02, F04, F06, C01, C04, C07). All of these are built (PR #315 to #318). The rest waits:

- **To decide later** (Omar, 31 Dec): a decision tree (F01), a quiz (F07) and a page that talks like a conversation (W07). The three would share one small engine for questions and answers.
- **The easier ones:** phone buttons (S02, mostly there), S03, S05, S07, C03, C06, a newspaper page (W06), a gallery page (W04) and a mosaic page (W08). S06 compares offset with digital printing, which Omar said is not for now.
- **More work each:** S04, F03, F08, C05, W01, W02, W05.
- **Only with new artwork or photos:** orbit (F05), printing machine (C02), panorama (C08), blueprint page (W03) and the drawn videos (V01 to V03).

**From the ChatGPT brief of 17 December, marked "later":** automatic browser tests, backups that include pictures, picture sizes for phones, private storage for financial PDFs, publishing one page alone, comparing the draft with the live site, search for visitors, project records, client approvals, and production tracking. The codes and details are in [`HANDOFF.md`](HANDOFF.md).

---

## 6. Decided against, or removed

- **Price requests** (sending a request to one team member for a price): removed on 27 December, never used.
- **Font pairings**, and a few other items of the ChatGPT brief that are marked *Don't do* in [`HANDOFF.md`](HANDOFF.md).
- **The "Bingo" magic word and the Surprise me window**: replaced by Da Vinci.
- **Comparing offset with digital** in front of visitors: not for now.
- **Wire binding and hard covers** on the order form: not confirmed as offered, so they are hidden.
- **Cutting videos to the beat of the music**: not built.
- **Paid services**: none, except paid Claude for Da Vinci if Omar opens the account.

**Looked at and kept:** client sign-ins, the Campaign builder and its results, the five ready site kits, and the empty Library folders.

---

## 7. Still to be tested

- Real iPhones and Android phones, and Safari: the 3D forms, print effects, digital scenes, price by voice and the studio on a phone.
- A screen reader.
- Post now with a real Buffer account, and client hosting on a real host.
- Saving a carousel video to the Library while signed in.
- The newest AI jobs with the real AI service.
- The PDFs on paper and opened in Illustrator.

---

## Rules for whoever continues

1. Ask Omar before a big new idea. Merge and publish only when he says so.
2. Nothing is deleted without his yes, one item at a time.
3. When something unused may still be useful, offer to update it before offering to delete it.
4. Never put costs, passwords, keys or private client details in the code or in these files: they are public.
5. When a plan is finished or changes, update this file and [`HANDOFF.md`](HANDOFF.md), and keep the copies in the project files the same.
