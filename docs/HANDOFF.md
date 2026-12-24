# Dorma handoff: read this first

A short note for any new Claude session (any account) picking up Dorma work. Last updated **24 Dec 2026**. Start with **Future plans at a glance** below; the long lists after it are the detail.
Update the "Recently done" and "Pending" lists whenever a PR merges or a plan changes, and keep the copy in the
project files (`dorma/handoff.md`) the same as this file.

For how the code is laid out, see [`CLAUDE.md`](../CLAUDE.md). For the editor's view, see [`docs/admin-manual.md`](admin-manual.md).

## How the system fits together

| Part | What it does |
| --- | --- |
| **GitHub** `omarhamad1974/dorma` (public) | All code. `main` is live. Work on a branch, open a PR, merge only when Omar says so. |
| **GitHub Actions** | `pages.yml`: tests, build, pre-renders static pages (`scripts/prerender.mjs`) and deploys GitHub Pages on every push to `main`, on a 15-min schedule, and on demand. `supabase.yml`: checks migrations on PRs, applies them and deploys edge functions on merge. `keep-alive.yml`: pings Supabase so the free project doesn't pause. `deliver.yml`: client hosting ZIP/FTP (never run yet). |
| **Rebuild on Publish** | Publish calls the `rebuild` edge function, which starts `pages.yml` with the Supabase secret `DORMA_GITHUB_TOKEN` (fine-grained token, Actions read/write on Dorma only). Set up by Omar on 17 Dec; the public site now updates about 3 min after Publish. |
| **Supabase** `uhytsroauemdkuanwdoh` (Frankfurt, free plan) | The whole site is one JSON settings document: `site_config` (draft + live) for Dorma, table `sites` for other sites (`?site=<id>`). Storage bucket `media` holds almost all pictures and videos. Edge functions: `ai-write` (free Gemini), `deliver`, `rebuild`, `social-post`, `stock-search`, `team`. Schema changes only as new numbered migrations (latest `0029`). |
| **GitHub Pages** | https://omarhamad1974.github.io/Dorma/ (studio at `/#admin`). Pages source must stay **GitHub Actions** (switching it to a branch once gave a white screen). Visitors first get the pre-rendered copy + `site-data.json`, then fresh content from Supabase if it answers within about 1.5 s. |
| **Draft sync** | Phone + PC editing: every draft save checks a revision number (`rev`), edits from two devices are merged, and Publish checks what is already live first (migrations 0024/0025, PR #159). |

**Where things live:** code on GitHub; text, settings, services tree, categories and Library list in Supabase;
pictures in Supabase Storage (588 files, 228 MB of the free 1 GB), plus 20 Unsplash hotlinks. Built-in logos are
served from Supabase with GitHub copies as fallback (PR #163). `public/library/` has 10 empty category folders that
Omar wants to keep for later.

## Future plans at a glance (23 Dec 2026)

Short list of everything still open. Nothing here is approved to build unless the row says so; ask Omar first.

**Waiting on Omar (his side)**

| Item | What he needs to do |
| --- | --- |
| Try the new AI tools | Write a first real article (News and articles → Create an article with AI), slide ideas and a voiceover, and say how they compare with ChatGPT. Optional: add `MISTRAL_API_KEY` in Supabase as the last free backup writer. Check his ElevenLabs plan allows commercial use. |
| Post now to Facebook, Instagram, LinkedIn | Step 1 built (23 Dec, he chose Buffer's free plan). He makes a free Buffer account, connects the three pages, and pastes a key in Social settings → Connections. Next, approved in the plan: step 2 the calendar posts by itself (off per post unless switched on, pause-all switch), step 3 carousels, videos and the LinkedIn PDF. Not tried against the real Buffer yet. |
| Print order forms | Draft is set up (ten products, page `order-print`). He enters his own rates, switches on "Show an instant price" per product, then Publishes. |
| Giveaways page | Draft page `giveaways` is ready but the shop has 0 products. Once he adds products, link the need "giveaways" to the page and decide on the menu. |
| Clean start leftovers | Group B (223 stored files not in any Library: show him the list first, storage deletes can't be undone) and group D. 18 services have no picture marked For the website. Arabic service names await his check. |
| Two-tone service icons | Built (PR 212); he presses *Two-tone icons for your services…* after seeing the preview. |

**Parked by Omar (do later, only when he says)**

| Item | Note |
| --- | --- |
| Move Dorma's site to his cPanel hosting (dorma-adv.com) | On hold (23 Dec). Steps were given; gaps: no `.htaccess` in the build, no automatic re-upload after Publish. GitHub Pages stays as backup. |
| Make the repo private | Only after the cPanel move works **and** he is on a paid GitHub plan (free Pages needs a public repo). Keep it public until then. |
| Client's own database (Final build) | Separate Supabase per client with their data moved across. Free plan allows 2 projects per account. |
| Client hosting package upgrade | Content as files on the host, "Test on my PC" launcher, leave the studio out, optional JSON history on GitHub. Offered 17 Dec, no choice yet. |
| Preview before you pick, stage 2 | On hold (23 Dec, Omar: "put stage 2 in the plan but hold for now"). The same floating preview for header and menu styles, animations, pop-up styles and step buttons (flows). Stage 1 is built (`trymodel.js`, `trypanel.js`). |

**Planned ideas, not approved yet**

| Item | Note |
| --- | --- |
| Full security review | Offered 23 Dec, not answered. Known weak spots: public repo; published settings are readable with the public key. |
| Solution finder phases 2 and 3 | Site search, Solutions page + menu, Health check warnings; then needs in carousels and service pages, import/export, counting. |
| Publishing you can trust (ChatGPT brief phase 1) | T03 keep the last good static pages when pre-render fails; T04 clear Publish steps. Marked **Do** but not started. |
| Picture editor phase 2 | Same enhance on several pictures; edit before upload with resize. |
| Giveaways and print extras | One quote list for both, supplier price request from a list, branding method per line, date and occasion, logos from client sign-ins. |
| AI writing recipes | One short recipe per kind of box (rules + EN + AR example). Parked. |
| Plan a page with me, phase B | Type one sentence and free Gemini picks the answers. |
| Studio tidy leftovers | Review 2 items 4–7 (Buttons and icons tab, Pages tab start, fewer sidebar areas, Voice control in Studio options); header button doesn't follow Button look. |
| Media | 222 unused files (73 MB) to delete from a list he ticks; copy the 20 Unsplash hotlinks into Supabase (undecided); later an image/video server or Cloudflare R2. |
| Service page template | One-page service template (banner, pictures/video, work gallery with hearts, favourites → WhatsApp). Mock-up only. |
| "Later" items from the ChatGPT brief | See the table near the end (browser tests, backups with pictures, phone picture sizes, selective publishing, portfolio records, approvals, production tracking…). |

## Recently done (Dec 2026)
- **Company branches** (24 Dec, Omar: "allow entering the company branches and address and map for each branch"): Site basics → Branches (`cfg.branches`) and the section `branches` (cards with a map each, or a list beside one large map). Google's free embed with no key; the address, coordinates or the Embed a map code place the pin. Omar still has to type his real branches. `branches.js`, `branchsite.js`, `branchpanel.js`.
- **Preview before you pick, stage 1** (23 Dec, Omar: see how a card look would look before choosing it, close to the list or floating, no scrolling): lists of looks open as drawn tiles with a floating preview of the site beside them (top of the screen on phones); nothing is saved until Use this. Covers card look, corners, padding, descriptions and hover, button look, heading styles, picture shapes, frames, soft edges and photo looks, section edges and backgrounds, page rhythm, palettes, ready-made styles, page themes and Site at a glance; site, page and section level. `trymodel.js`, `trypanel.js`, `typepick.js` `live`.
- **Studio names and levels, round 3** (23 Dec, Omar: "a clear path when something needs to be changed"; he approved all eight suggestions): Design tabs named by what you see (Whole look, Colours, Text and icons, Sections, Cards and buttons, Pictures, Header/logo/menus, Motion, Studio options), the same names on the folds inside every section, a sample page to tap (`changemap.js`), headings over the tabs of Pages and content (`TAB_HEADS`), the header button beside the header, one word per thing (pop-up, small line above the title, site default). Icon lists fold to one line until needed; the Library has a category drop-down with "6 of 24 for the website" (`catdrop.js`, `libcount.js`) and S/M/L pictures. Data keys unchanged; old names still work in studio search.
- **Arabic title lines and header width** (23 Dec, Omar): `theme.type.arLine` (1.3, Design → Text → Titles → Arabic titles) = line height of every Arabic title, `--ar-line`; English titles unchanged. PR 230: the phone header always fits the screen (it was 4px too wide in Arabic and showed a strip beside the carousel).
- **Quick background** (23 Dec, Omar: section colour, card colour and background image must be easier to reach): one **Background** box (Section / All cards / This card: colour, picture or video, pattern) first in Edit on page, on the bar over the tapped part, and at the top of every section in Pages, pop-ups and blocks. New: a section's own picture (`sec.bgPic`), card colours and pictures (`sec.cardBg`, `item.cardBg`, `sec.cardOwn[serviceId]`), words that adapt (`toneVars`). `quickbg.js`, `quickbgsite.js`, `quickbgpanel.js`, `tests/quickbg.test.ts`. More options → Look keeps only the moving effect and shapes.
- **Articles, slide ideas, video voiceover** (23 Dec, Omar approved all three, articles first, and OKed merging each when done; plan: https://claude.ai/artifact/VsgP5MqADABW87WSxcHqis). **Step 1 done:** Create an article writes his ChatGPT template (`layout:'headings'`: the AI answers in parts, `articlewrite.ts flattenParts` turns them into `## ` / `- ` blocks), tags, Arabic in the same press, **Suggest topics** (ai-write action `articleTopics`), article lengths (`ai.lengths.artShort/artMedium/artLong`), `ai.articleModel` (Flash), Mistral as the last free backup (`MISTRAL_API_KEY`, not added yet). Not compared with ChatGPT yet. **Step 2 done:** Slide ideas card on every hero carousel (`slideideas.js`, `slideideaspanel.js`, ai-write action `slideIdeas`; ideas join as hidden slides with Undo). **Step 3 done:** voiceover in Video maker and Video templates (`voiceover.js` rules, `voicesound.js` mix, `voicepanel.js` card): a sentence and a voice file per scene, EN and AR apart, many files at once by number, scene length follows the voice, music ducks under it, timing per video or per scene. Voices are made outside the studio (ElevenLabs); its free plan has no commercial licence, so Omar should check his plan. **Next:** hear from Omar how the first real articles, slide ideas and voices turn out.
- **Spotlight pages** (23 Dec, Omar: make the Coming soon page a general temporary page for seasons and big ads, with dates; he chose the name): a page with `page.spot` (`spotlight.js` pure rules, `spotsite.js` cover section `spotCover` and bars, `spotpanel.js` studio card, `spotbuild.js` static files). Modes instead / before, dates, how often, one at a time; checked on every page load (`store.ts route`, `spotGate`), the team always sees the site (`seesSite`). `spot.hide` (Coming soon) also replaces the static pages and `site-data.json` with a stripped copy (`spotCopy`) and asks Google not to list the site. The first version (`cfg.site.holding`, PR 221 and 222, same day) moves in through `moveHolding` in `normalize`. Why it exists: Omar's client had the link and saw the work in progress. Limit: the published settings row in Supabase stays readable with the public key, so it hides the site from people, not from a developer who queries the database.
- **Print order forms with instant prices** (23 Dec, Omar: a form per product type, and prices entered in the studio give an instant quote): `printforms.js`, `printformsite.js`, `printformspanel.js`, migration `0028_print_forms.sql`. Products in `cfg.shop.print`; private rates in table `print_rates`, never in the public settings. Ten standard products from general knowledge, no prices: Omar enters his own. Plan and options: https://claude.ai/artifact/JpZg547gyV4qiytid7ZKhp. Dorma does not sell paper: keep wording about printed products. Later ideas, not approved: one quote list shared with giveaways, turning a request into a price request.
- **Logo on the products** (23 Dec, Omar, for the giveaways journey): every product in the chosen categories goes through one logo setup with our logo as the example (`cfg.shop.logo`, `cfg.mockups.photos[].ready`); visitors without a sign-in then see their own logo in that place (kept in their browser, no uploads). Not set up = off the site. `normalize` now keeps `cfg.mockups`: it used to drop it, so Product mockups settings were lost on reload. Not approved yet: branding method per line, date and occasion on the list, supplier price request from a list, logos from client sign-ins.
- **WhatsApp icon on WhatsApp buttons** (23 Dec, Omar): every button that opens WhatsApp shows the logo by itself; Design → Buttons → WhatsApp icon (own colour / WhatsApp green / off, `motion.deco.waIcon`). `waicon.js`, `tests/waicon.test.ts`.
- **Paper guide placed on the site** (23 Dec, Omar): one page `page-1` (sizes, nine papers, envelopes), a small `paperSizes` section on Home before News, and a "Which size and paper?" card in the print pop-ups. Code: `asknote.js`/`asksite.js` (the picked size or paper is written into WhatsApp/email or a brief form), `materials.js` `PAPER_LOOKS` (drawn papers when there is no photo) + one section button, `svcguide.js` (`c.guide`/`c.guideOff` on a service, inherited below). `tests/asknote.test.ts`, `tests/svcguide.test.ts`. The Ask buttons on `page-1` open the quote page (`quote`); the brief form shows the picked size or paper from its first step (`st.asked` in `briefsite.js`) and keeps it in the notes. **Dorma prints, it does not sell paper** (Omar, 23 Dec): every guide text and button talks about a print job ("Ask about printing on this paper", "Print on: Kraft paper", "Print size: A4"; `itemWord` on both sections).
- **Two-tone service icons** (23 Dec, Omar): 112 new built-in icons (21 drawn for Dorma: offset press, UV lamp, wrapped van, booth, sleeve, laser…; 91 Phosphor duotone, MIT), ids `d2-…`, one fitting each of the 38 entries of the services tree. Services list → *Two-tone icons for your services…* previews old → new, tick, Undo. Not applied to the live or draft data by the PR; Omar presses it (or asks) after seeing them.
- **Words on the slides** (23 Dec, Omar): Hero carousel text position (start/centre/end), flow position, height on the picture (bottom/middle/top), flow beside the text in two columns, hide title/subtitle/paragraph; for the carousel and per slide. `herowords.js`.
- **Select several posts** (23 Dec, Omar): News and articles → tick posts, then delete, duplicate, publish or unpublish together (`postbulk.js`, `postbulkpanel.js`), like Pages → Select several pages.
- **Sliding logos follow their category** (23 Dec, Omar): on a Logo wall or Moving strip, building from a category now sets `source:'library'` (it used to copy that day's marked logos as fixed items); the category box says how many show and how many the "Only marked" choice leaves out, with a Mark button (`smartfill.js logoCount`, `smartpanel.js logoRow`). Switching a section's Look to Custom no longer wipes its Style (a scrolling row became a grid): `secstyle.js`. The scrolling row loops without a gap with few logos and in Arabic. Drafts saved before this lost the word: pick Style → Scrolling row again.
- **Section background "stuck" on paper** (22 Dec, Omar): Home carried its own `page.backdrop` (paper) from the Calm paper page theme, which rightly beats the site's. The site picker and Site at a glance now list such places (`overrides.js` kind `backdrop`) with **Use the site's background everywhere** (`backdrops.js followSiteBackdrop`; heroes keep theirs). `tests/backdrops.test.ts`.
- **"Only marked" covers hand-picked pictures** (22 Dec, Omar chose it on a decision card): `markfill.js holdUnmarked` runs in `renderSite` after `applySmart` (on a copy): unmarked picks on pages, pop-ups, blocks and flows become a marked one of the same kind from their category, or empty; exceptions listed at the top of the file (hand-added logos, News covers, products, presentations). Health rows `img:held:<id>`. `tests/markfill.test.ts`.
- **Where each slide's picture comes from** (22 Dec, Omar: temporary label to know a carousel picture's category and For the website mark): switch in Hero slides, `piclabels.js` (pure, localStorage `dorma.picLabels`, not in the site settings) + `piclabelsite.js picLabel` (null unless preview or `Store.canEdit`), used by the hero carousel, `slider3d.js` and `newsviews.js newsSlider`. `tests/piclabels.test.ts`.
- **Roomier margins on social posts** (22 Dec, Omar: logo and text stuck to the edges): one rule `maker.js edgeMargins(W,H,space)` for logo, words, stickers and pictures in every design of `makerart.js`; setting `edgeSpace` (.5 to 2, slider "Space around the edges") in Post pictures, One click, Carousel posts and Video maker; long words shrink (`words` `fit`) or the colour panel grows instead of running into the margin; Library shows social files whole (`.whole`), not cropped. Files already saved keep their old margins until remade.
- **Studio stays inside the phone screen** (22 Dec, Omar: it sometimes went off canvas): `phonefit.css` (imported last in `phonenav.js`): rows wrap, grid columns may shrink, `.adm-main` clips sideways, text boxes are at least 16px so an iPhone doesn't zoom in on them. When adding a studio row of buttons or a `1fr` grid, check it at 320 and 375px.
- **Service buttons per service + Edit on page for tree cards and automatic pop-ups** (21 Dec, Omar): `svcbuttons.js` (`c.moreBtn`, `c.pageBtn` hide/words), `pageedit.js renderService` opens on a tap on a tree card, its More button or anything in an `_svc-` pop-up (needs edit on Services and categories); same fields in `catpanel.js` Its pop-up and page. Service pop-ups card (bottom button, site CTA) moved to Pages and content → Pop-ups (`admin.js servicePopupsCard`).
- **Where studio features live, rounds 1 and 2** (21 Dec, Omar answered one question at a time; memory note `dorma-studio-places-review`): Icon library → Library; Other sites + Client hosting → Site care (Sites and hosting area gone, `studiolook.js` keeps its colour); Google and sharing joins Site basics (combo `basics`); Studio options → Design; Social combos `post` (+ Post pictures) and `plan` (Calendar and saved); Team stays its own area. Round 2: one **New page** window (`admin.js openNewPage`: Plan it with me / From a service / Ready-made starter / Surprise me, Blank page), replacing the Pages tab buttons and the ＋ New Page options; **Other looks** in Edit on page with levels Close to mine / Surprise / Wild (`lookslevel.js atLevel`/`restyleAt`, localStorage `dorma.lookLevel`, used by `pageedit.js` and `designscene.js`; magic word unchanged); service texts only in Missing texts → Services (`langpanel.js openServiceTexts`/`serviceTextsLink`; the check table and Write every service are folds there, links in Services and categories and Service references); combo `deals` **Clients and deals** (People = clients, Board = pipeline); Palettes moved from Design → Colours to Design → Styles (after Site at a glance and the Styles card); name labels switch only in Design → Studio options. No data keys changed; permissions (`roles.js PANEL_AREA`) unchanged.
- **Paper sizes guide + Paper types** (21 Dec, Omar: centimetres main, mm/inches optional; paper types 1-8 + 12 of the offered list, no weights): new section `paperSizes` (papersizes.js/papersizesite.js), templates, page starters and recipes; `paper-types` is a Materials explorer template. Also fixed `.qf-trap` (spam-trap label at left:-10000px made every Arabic page with a form scroll sideways).
- **Plan a page with me** (21 Dec, Omar approved phase A only): guided page builder, rules only (pageplan.js). Phase B (type one sentence, free Gemini picks the answers) NOT approved; ask first. Plan doc: https://claude.ai/artifact/Wk5nJeiGXHEfDkXhfSZ7oF. Offered for new pages only (not "What's missing on this page?").
- **Only "For the website" pictures** (21 Dec, Omar): `motion.deco.picsMarked` gains `strict` ("Only marked, never others": `preferMarked` returns marked ones even when none, `markAllows` skips an unmarked hand-set service cover and Build-from-category cover, `hasPictures` counts marked only). Health check now has one row per unmarked picture/video the site shows (`img:unmarked:<id>`, usage from the rendered site incl. Auto pictures and the services tree), with Fix it + **Mark it For the website** (`x.mark` in `carepanel.js`), and `img:nomarks` when the setting is on but nothing is marked. `tests/webmark.test.ts`.
- **Real cause of the glued labels** (21 Dec): the link pattern `[Label](target)` rejected spaces in the target, so `[Photography & Videography | …](service:Photography & Videography)` did not match, and the whole line became the button text (stray `[`, `](service:…)`). Patterns in `mdslides.parseFlowLine` and `mdimport.buttonOf` now accept spaces. Tests in `tests/bilabel.test.ts`.
- **Bilingual label fix** (21 Dec): `splitBilingual` in new `bilabel.js` (bar with or without spaces, full-width bar, Arabic-first swap) used by `mdslides.labelValue` and `mdimport.labelOf`; before, only ` | ` with spaces on both sides split, so `Label|عربي` landed whole in the English field. `tests/bilabel.test.ts`.
- **Slides import: every Flow line is a button** (`parseFlowLine(line,{plainButton:true})`; the flows import still makes plain lines text) and `service:` buttons carry the service's `c.icon` when it exists in `cfg.icons`.
- **Slides import `service:` button target** (20 Dec): `[Label](service:<id or name>)` -> `resolveService` (mdslides.js) -> `serviceAction(cfg,c)` (servicesfill.js: its page, or `{modal,_svc-<id>}` when the service opens a pop-up first or has no page). `applyServicesTree` now also adds the automatic pop-up for any flow button that targets `_svc-<id>`. Preview warnings in mdimport.js. Tests in tests/mdslides.test.ts.
- **Picture on phones** (20 Dec): slide `mobileMedia` and carousel `defaultMobileMedia` (data.js fields, usage scan in the media walker), rendered in `site.js` (second `<img class=pic-phone>` beside `.pic-desk`, swapped by CSS at max-width 760px in styles.css; images only, so a hidden video never loads), slides import key `Phone image:` (mdslides.js, preview warning in mdimport.js, template note). Cut-out slides and photo-look glow still use the normal picture only.
- **Focus point on pictures and videos** (20 Dec): `media[].fx/fy` (0 to 1) now apply to images and uploaded videos as CSS `object-position` via `focusCss` in `focus.js`, used by `mediaNode` in `core.js`; sliders in the Library detail (admin.js, next to the scene ones). No crop zoom for pictures. Next planned: optional **Picture on phones** per carousel slide and a carousel default (not built yet). `tests/focus.test.ts`.
- **Flow defaults** (20 Dec): new flows (`makeFlow` in admin.js), imported flows (`mdimport.js`) and slide flows (`mdslides.js`) now start with separator "none" and `makeFlow` has two Button items. Existing flows and the starter flows in `content.js` are unchanged. Carousel: `hideSlideSub` / `hideSlideText` ("on every slide") in `extras.js hideParts` and `langcheck.js partHidden`.
- **Slides import: `Image: category:<id or name>`** (20 Dec): `pickFromCategory` in `mdslides.js` (newest picture of the category family, `preferMarked`, `taken` set so repeats take the next one), warnings in `mdimport.js buildSlides`, template `public/templates/carousel-slides.md` has a 4th example slide. Tests in `tests/mdslides.test.ts`.
- **For the website mark** (20 Dec): `media[].forSite` (toggle in the Library detail, bulk buttons, ✓ Site tile badge, filter `LIB.mark`), pure helpers in `webmark.js` (`preferMarked` used by `smartfill.rulePool`, `servicesfill.picsOf/coverOf`), site setting `motion.deco.picsMarked:"only"` (Design → Pictures), health line `img:unmarked`. `tests/webmark.test.ts`.
- **Page or pop-up per service** (20 Dec): `c.opens` (""/page/popup) on a service (catpanel.js), `page.svcOpens` / `modal.svcOpens` (`pageOpensCard` in pagewide.js), section `ownChoice:'ignore'`; resolved by `opensFor(sectionLinkTo, c, sec, force)` in `servicesfill.js` (section ignore > page > service > section). Automatic service pop-up's bottom button now needs its page to exist. `tests/sitehide.test.ts`.
- **Regrouped settings** (21 Dec): the "Pictures for the website" rule moved from Design → Pictures to the top of the Library (Design keeps a link); the Design card "Service pop-ups" holds the bottom button and the call to action; a service's "When someone taps this service" and call-to-action choice sit under "Its pop-up and page" in its row; the Carousels slide import and "Import from a file" link to each other. Only moved UI, no data keys changed.
- **Sub-services in automatic pop-ups** (21 Dec): the pop-up's `_svct-` Services section now has `direct: true`; `treeGroups` then lists the services directly under the start at any depth. Before, a service three levels down (company › group › service) showed itself as the only card. `tests/popcta.test.ts`.
- **Call to action in automatic service pop-ups** (21 Dec): `src/studio/popcta.js` (`popCtaShown`, `popCtaContent`, `popCtaSection`): `servicePopup` appends a `cta` section (`_svcc-<id>`). On/off: `c.popCta` ("on"/"off") on a service or any category above it, else `motion.deco.popCta` ("on"). Words: `c.popCtaOwn` {title,text,button}, else `cfg.site.popCta`, else built in; button falls back to `cfg.site.cta`. UI: Design → Spacing and layout card, and `catpanel.js` service details. `tests/popcta.test.ts`.
- **Site-wide hide switches** (20 Dec): Design → Spacing and layout → cards "Eyebrows and titles" and "Service pop-ups" (21 Dec: split and regrouped; later on 21 Dec, Omar: Service pop-ups moved to Pages and content → Pop-ups under Every pop-up, `admin.js servicePopupsCard`): `motion.deco.eyebrowsOff` / `galleryTitles` (heading of gallery and slider3d sections, `withoutGalleryTitle`) / `modalMore` ("hide"), helpers `siteEyebrowsHidden` / `modalMoreHidden` in `eyebrows.js`, used in `site.js` (`buildSection` hideParts, `fillModal` kicker and More button) and `langcheck.js`. No per-page "show again" yet. `tests/sitehide.test.ts`. Also fixed 5 type errors in `tests/pictureedit.test.ts` that made `npm run build` (and so the Pages deploy) fail.
- **Picture editor in the Library** (19 Dec, uploaded by Omar): `pictureedit.js` (rules), `picturepanel.js` (screen), `picture.css`; crop, turn/flip, enhance, Save as a copy or Replace. Phase 2 (several pictures at once, edit before upload) not built.
- **How do I…?** (19 Dec): `howto.js` list of ~30 common jobs (steps + `go.panel`), sheet `openHowto` in `phonenav.js` (Quick mode row, Quick search shows matches first), **?** button in the top bar (`admin.js updateTop`), `howto.css`. `tests/howto.test.ts` fails if an answer points at a tab id missing from `PANELS`. When a tab is renamed, update `howto.js`. Pending: AI "ask a question" on top of the list; Arabic wording.
- Publish timer (19 Dec): `pubtime.js` + `Store.pubLog` (store.ts `publishDraft`, localStorage `dorma.pubLog`), "How long Publish takes" in Site basics → Google and sharing, "Went live in …" toast. Use it to decide whether splitting site data is worth it (advice appears above 1.5 MB). `tests/pubtime.test.ts`.
- Write every service: **Only the services I pick** (tick list, `writePlan` `which:'pick'` + `ids`, `svcrefsui.js`; test in `tests/svcrefs.test.ts`).
- Hero carousel height (Height presets + exact px, `carouselHeight` in `banner.js`, `.hc-short`; `tests/carouselheight.test.ts`).
- **Studio tidy, review 2, items 1–3** (18 Dec): (1) one-row head on computers: trail + status + New… + Preview menu (Live preview / whole draft / live site) + Publish + ⋯ menu (Reload fresh, Site map); tab names on one sideways-scrolling row beside Find/Advanced/Aa (Open all/Close all inside Find); sticky head 290px → ~100px at 1280×720 (`admin.js previewMenu/moreMenu/tabStrip`, CSS "One-row studio head"). (2) Section editor words first: Number only when numbering is on, Name in the studio + Save as block + Category and auto pictures in the "Name, link and category" fold, Timing in Look, closed Advanced rows behind one "Show N advanced setting groups" line per fold (`secFields`, `advFoot`). (3) Site check → Missing pictures / Missing texts: one short row per place, picker or boxes open on Choose a picture / Type it; single-picture places share an "Other places" card. Review 2 items 4–7 not built (Buttons+Icons tab, Pages tab start, fewer sidebar areas, Voice control to Studio options).
- Card padding works on every kind of card (no more Compact making some cards bigger) + **Card padding on phones** (`cardSpacePhone`, `cardpad.js`, `--cpk`); feature lists on a card look keep room round their icon. PR #195 merged 18 Dec. Section gap on computers (~280px at Normal) left to Omar's Design → Sections spacing.
- AI runs that write many places no longer hang (`aicall.js`): every function call has a 160 s limit and a Stop that cancels at once; busy/slow answers retry once, the minute limit waits with a countdown; a failed place is skipped, not the whole run; Fill missing → "Try again for the ones left". Used by fillpanel, svcrefsui, servicecheckpanel, sitearabicpanel, pagewide.

- Magic word ("Bingo"): voice or button, 3 designs made, 1 swapped in with Undo, levels section/block/carousel/flow/pop-up/page/title/cards/buttons (`magicword.js`, `pageedit.js magic`, `voice.js` ear). Carousel designs are thin.
- #157 Check every service's texts (EN/AR) · #158 categories behave the same everywhere
- #159 Safe phone + PC editing (merge edits, Publish check, Reload fresh)
- #160 Palette from photo/logo, card + button looks, 7 Moods · #161 Title and text scale
- #162 Quick Form · WhatsApp · Call on every button, the site's own numbers in one place
- #163 Built-in logos served from Supabase
- Omar's own uploads on 17 Dec (direct to `main`): conflict loop guard + "Start fresh from the latest", 25 s time limit on Supabase calls, Surprise me "Wild" level, card arrangements (staggered/collage/tilted/overlap)
- Card and layout tools (Omar's zips, 15–17 Dec): card look/corners/padding (global, page, section, block), equal height + start/centre/end alignment, five wide-screen Services layouts, Desktop and tablet layout (heading column, bento, tablet columns), "Replace with another…" for a page or pop-up, source drop-downs in Create posts / One click / Video maker / Post pictures, short descriptions on cards (site, page, section, one service)
- Picture labels (Library): label pictures, bulk "Label…", and "Only pictures labelled…" in every Auto pictures rule (falls back to the category when nothing is labelled); news/blog excerpt switch; per-service "Hide this short line"; **Page rhythm** (Calm / Bold / Editorial per page). Uploaded 17 Dec as one zip
- Rebuild token `DORMA_GITHUB_TOKEN` set (17 Dec)
- ChatGPT brief phase 4 (Easier studio, PR #170, merged 17 Dec): A01 workspaces in Quick mode + sidebar, A02 "Where each setting comes from" in Edit on page
- ChatGPT brief phase 5 (Design, PR after #170): D05 motion levels + content never waits, D02 section backgrounds library, D03 page themes
- Photo looks (blend, glows, frosted frame, black and white, duotone, cut-out subject): PR #167, merged 17 Dec
- **Missing texts** (Writing help, 17 Dec, Omar: "build all three, merge each"): #178 one list of missing English / Arabic / empty boxes with exact Go there and Write with AI per box; #179 "Fill everything that is missing" (English first, then Arabic, whole site or one place) + Services view (style and word ranges for every service writer, Write everything missing, Write with AI / Again with a note / Undo per text). #179 also fixed Fill missing content's English step (broken since #155). Not yet tried with real Gemini answers.
- **Design tidy, one place per setting** (18 Dec, Omar chose "all 8 in one PR"): Section backgrounds card (colour + strength dark/light, still pattern, moving effect, shapes) and a section's More options → Background group; Cards and corners card in Spacing and layout; button look only in Buttons; strengths next to their colours (not in Fine-tune); type-scale hides old size sliders; one width list with Exact…; Moods + Saved styles = one Styles card; old `decoGlobal` removed. Same data keys, no migration. **PR #181, merged 18 Dec.**
- **Hero templates like Omar's references** (18 Dec, PR #191 merged): picture frames (pill, arch, circle, blob, leaf) in Free layout and per section, sparkle/star/dots/blob shapes, word badges, cut-out boxes; Hero carousel picture beside the words in a big circle, slide bars, Swipe button; ready Free layout designs with phone versions + a dark hero carousel template.
- **7 more templates + special cases** (18 Dec, PR after #191, Omar pre-approved the merge): service at a glance (+ Create from services → page at a glance), materials showcase, project story strip, campaign landing, 4 Free layout posters, trust band, seasonal offer pop-up; thank-you, coming soon and event landing starters.
- **AI writer → Lengths and style** (18 Dec, PR #182, merged): English and Arabic word ranges for service short/detailed descriptions and carousel slide title/paragraph, sent by every AI writer; service style/note/general moved there from Missing texts.
- **Studio settings reorganisation, items 1–5** (18 Dec, PR #183): Site at a glance (Design → Styles), pages open on their sections with one "This page's look" card, section More options in 3 folds (Link and flow / Layout / Look), Hero slides → Every carousel, Brand and languages → Site basics (first in Pages and content, with Google and shared links).
- **Case study and Pricing or packages page starters** (18 Dec, PR #189, merged): ＋ New… → Page. Facts only Dorma can give read "[To be supplied by Dorma]" / "[تُضاف من قِبل دورما]"; packages say "Price on request". Templates `case-*`, `cta-similar`, `pricing-*`, `faq-pricing`; starters may set hero words (`starterHero`).

- **Social files out of the main Library** (18 Dec, PR #192, merged): files Social saves (label `social`, or category `social-media` and below; music excepted) are left out of the Library view, every picker and Auto pictures (`socialfiles.js`, `libFilter({social,look})`, `rulePool`, `catbuild`) until "Show social files" is ticked or the social category is opened. Social → Saved unchanged.

## Pending plans and open ideas

- **Solution finder** (23 Dec). Phase 1 = the Client needs tab, the By need / By service section and Request a quote (approved by Omar). After the merge the Home section, the ten needs and the quote page go into the draft for him to review; the hero carousel stays exactly as it is. Phase 2 (site search, Solutions page, Health check warnings) and phase 3 (needs in carousels and service pages, import/export, counting) wait for his go.

| Item | Status |
| --- | --- |
| **Picture editor in the Library** (Omar asked 19 Dec; **phase 1 built 19 Dec**, phase 2 pending) | Free, in the browser (canvas), no AI. Phase 1 (done): open a picture in the Library → crop (free, 16:9, 4:3, 1:1, 9:16, 4:5), rotate/flip, enhance (brightness, contrast, saturation, warmth, sharpness, Auto enhance, Reset), live preview, **Save as a copy** (default) or Replace (asks first). Phase 2 (pending): apply the same enhance to several pictures, and "Edit before upload" with a resize option (e.g. longest side 2400 px). Notes: pictures only, not videos; shrink very large photos (over ~12 MP) to a working size first; respect phone camera rotation (EXIF); copies appear next to the original and **Used in** still works; the Library's existing focus point / crop zoom and the logo-copy step (watermark) are the models to reuse. |
| **Studio settings reorganisation** (18 Dec) | Review of 65 tabs, 11 suggestions (Claude Doc "Studio settings: what to move for fewer clicks"). Items 1–5 merged in PR #183: Site at a glance (`glance.js`, `glancepanel.js`), page editor opens on Sections + one "This page's look" card, section More options in 3 folds (Link and flow / Layout / Look), Hero slides → Every carousel, Brand and languages → Site basics in Pages and content. Items 6–11 merged in PR #185 (18 Dec): pop-ups/flows in Pages and content with Every pop-up / Every flow, shared tabs with chips (`tabcombos.js`: Site check, Messages in Clients and messages, Price requests, Header and contact buttons, Make a post, Videos, Campaigns), Library folders edited only in Library. Not done: the small tidy-ups (Import tab, My studio menu). |
| **AI writing recipes** (Omar, 18 Dec) | Parked idea, **not started; build only when Omar asks.** One recipe per kind of box (service short and detailed description, carousel slide title, and so on): rules + one approved English example + one Modern Standard Arabic example for Egyptian buyers. Edited in Writing help → AI writer → Recipes, sent with every AI request (free Gemini); keep recipes short so prompts stay small. Builds on Lengths and style (`ailengths.js`, PR #182), which already sets the word ranges per kind of box. |
| **Client hosting, packaging upgrade** | Omar asked (17 Dec). Offered: (1) content source choice: live from Supabase or files on the host (content + pictures packed in, refreshed on Publish); (2) "Test on my PC" double-click launcher in the ZIP; (3) switch to leave the studio out; (4) optional JSON history on GitHub (off, repo is public). **Waiting for Omar's choice.** |
| **Client hosting, Final build** | Own Supabase for a client + data move. Not built; steps listed in the studio (`deliver.js FINAL_BUILD_STEPS`). |
| **More sites, stage 2** | AI fills a kit's `[placeholders]` from the brand text. Not asked yet. Stage 1 + 3 are live. |
| **Categories leftovers** | News page rows per category still match exactly (not sub-categories). Stage 5 one-page service template (banner, pictures/video, work gallery with hearts, favourites → WhatsApp) mock-up made, not built. |
| **Page rhythm / labels leftovers** | Page rhythm is per page only (no site-wide default, not in Copy look). Layout settings (`desk`) are per section only: not in Copy look, no page or global default. Labels are plain `tags`: no list of allowed labels yet; Photo grids keep their strict *Only tag*. |
| **Header button** | Doesn't follow the new Button look yet (small gap from #160). |
| **Unused media** | 222 files (73 MB) in Supabase not used anywhere. Plan: a list Omar ticks himself before anything is deleted. |
| **Unsplash** | 20 pictures are hotlinked (Unsplash's rule). Possible option to copy them into Supabase. Not decided. |
| **Design ideas 2, 4–8** (17 Dec list) | 2 Font pairings: Don't do (Omar). 4 Section backgrounds, 7 Page themes, 8 Free layout: built (#171, #172). 5 Scroll effects per element and 6 Hover effects library: not started; ask first. |
| **Video / image server** | Later idea: move videos (and maybe images) to an image/video server or Cloudflare R2. Pictures are stored as a path plus one base address, so a move mostly means copying files and changing that address and the upload target. |
| **Multi-device leftovers** | Social plan and presentations are last-write-wins for some fields; extra sites' "Keep mine" makes no backup copy. |

## ChatGPT brief phases 4–6: where the build stands (thread "Build studio and design phases 4 to 6")

Omar asked (17 Dec) for phases 4, then 5, then 6, one PR each, merged after each phase once checks pass.
Then (17 Dec evening) Omar asked for phase 3, then phase 2, merged after each.

| Phase | State | Files |
| --- | --- | --- |
| **3** S01 sales pipeline · C09 campaign results | **Merged** (#174) | Migration `0026_sales_pipeline.sql` (`deals`, `campaign_visits`, `count_visit`, `send_tagged`, `campaign_results`, `enquiries/wishlists.campaign`); `pipeline.js`, `pipelinepanel.js`, `campaigntags.js`, `campaignresultspanel.js`. S01 was planned after V02: a phase 2 brief (enquiry kind `brief`) needs no pipeline change, `fromEnquiry` already names it "Project brief". |
| **2a** V02 brief form (no uploads) · V01 what are you planning | **Merged** (#175) | Migration `0027_project_briefs.sql` (`enquiries.kind` adds `brief`, column `brief jsonb`, `submit_enquiry` stores it). `brief.js` (pure: services offered, questions per service, `briefPayload`), `briefsite.js` (sections `brief` and `planner`), `brief.css`. Planner tiles hand picked services to the brief form (sessionStorage `dorma.briefPick` / event `dorma:brief`). Briefs arrive in Inbox (filter Project briefs) and go to the Sales pipeline as "Project brief". |
| **2b** C04 related items · V04 materials explorer | **Merged** (#176) | Sections `related` (You may also like: hand picks, then services/pages/news/products sharing the page's category, `related.js`) and `materials` (filter chips from "Good for", facts as Label: value, services, button; `materials.js`); site `relatedsite.js` + `related.css`. Content is Omar's own: the starter has one empty material. |

Phase 1 (T03, T04) is not asked for yet.

| Phase | State | Files (see CLAUDE.md for details) |
| --- | --- | --- |
| **4** A01 workspaces · A02 where each setting comes from | **Merged** (#170) | `workspaces.js`, `quickmodel.js` extra tiles, `admin.js drawSide`, `settingsource.js`, `sourcepanel.js` |
| **5** D05 motion levels · D02 section backgrounds · D03 page themes | **Merged** (#171) | `motionlevel.js`, `motionlevelsite.js`, `backdrops.js`, `backdropsite.js`, `pagethemes.js`, `designphase5panel.js`; `settingsource.js` has chains for them |
| **6a** A03 free layout editor (Omar: free layout first, own PR) | **Merged** (#172) | `freelayout.js` (pure rules), `freelayoutsite.js`, `freelayout.css`, `freelayoutpanel.js` + `.css`; section type `freeLayout`, field kind `freeLayout` in admin.js `F` |
| **6b** C01 campaign builder | **Merged** (#173) | `campaign.js` (pure), `campaignpanel.js`, `campaign.css`; tab `campaigns` in the Social area and the Marketing workspace, `cfg.campaigns` |

**Phase 6 plan (to continue later if this thread stops):**
- **C01 Campaign builder** (one PR): a tab "Campaign builder" in the Social area (and the Marketing workspace in `workspaces.js`). One brief: a service from the tree, goal, who it is for, offer or message (never invented numbers), dates, languages. Pure model `campaign.js` (plan of pieces, `cfg.campaigns` list with id/name/brief/pieces/status), UI `campaignpanel.js`. Pieces reuse what exists: landing page (`servicesfill.js pageFromCategory`), news article (blank post + ai-write), captions per platform (Social One click / AI captions), carousel post, video template (Social → Video templates). Everything is made as drafts on a review list (Keep / Drop each, one Undo) before it joins the site; pieces carry the campaign id (and C09 link tags if phase 3 built them). Free Gemini only.
- **A03 Free layout editor** (stage 1 built as 6a; Tablet/Phone "Lay out the rest for me" = `layOutRest` and circle/ring shapes fix added after; Omar chose to keep the computer layout as the base, not mobile-first; later stages: per-box animation, use inside pop-ups, Save as a block from the editor): a new section type `freeLayout` (`SECTION_TYPES` in data.js, renderer in a `freelayoutsite.js`): boxes (text, picture, button, shape, icon) placed on a CSS grid (12 columns computers, 6 tablets, 4 phones), each box with column/row/span per screen size, snap to the grid, overlap with an order (z). Pure rules in `freelayout.js` (place, move, resize, clamp, fill phone layout from desktop). Studio editor `freelayoutpanel.js`: drag/resize on a grid with snap (use `dragarm.js` on touch), screen size switch, "Save as a block". Bilingual text, RTL mirrors columns. Later stages: per-box animation, use inside pop-ups.

**Upload hazard (happened 17 Dec):** Omar uploads files from zips by hand. A zip built from an old copy of `admin.js`, `site.js` or `docs/admin-manual.md` overwrites newer work (it reverted about 1,000 lines and many features once). Always build from a fresh clone of `main` just before making the zip, send only the files you changed, and re-check `main` after Omar uploads.

## ChatGPT brief (17 Dec): Omar's do / don't do

ChatGPT's review of Dorma (A01–A06, V01–V06, S01–S03, C01–C09, D01–D05, T01–T10 + live-site problems) was checked
against the code and sorted easy / medium / hard in [`chatgpt-brief-review.md`](chatgpt-brief-review.md).
Omar decides item by item; build nothing until the item says **Do**.

| Item | Decision | Note |
| --- | --- | --- |
| Live-site fixes ("New page" in menu, "Sings" typo, دورما in English text, empty header quote label) | **Omar fixes himself** | Data only; no code needed |
| A06 Launch checklist in Health check (easy) | Skipped (undecided) | |
| C05 Saved picture sets in the Library (easy) | **Don't do** | |
| C06 Picture source and licence notes (easy) | **Don't do** | |
| C08 Old content reminder (easy) | **Don't do** | |
| D01 EN + AR font pairings (easy; was design idea 2) | **Don't do** | |
| T02 Page speed reports (easy) | **Don't do** | |
| T07 Financial proposal PDFs to a private bucket (medium) | Later | Today they sit in the public `media` bucket |
| T03 Keep the last good static pages when pre-render fails (medium) | **Do** | Build after the list is done |
| T04 Clear Publish steps (saved → published → building → live) (medium) | **Do** | Build after the list is done |
| T01 Automatic browser tests (medium) | Later | |
| T05 Backups that include pictures and videos (ZIP download) (medium) | Later | |
| T06 Phone/tablet picture sizes made on upload (medium) | Later | Supabase image resizing is paid; do it on upload |
| T10 Recover interrupted work (medium) | Later | |
| A01 Workspaces in Quick mode (Design, Content, Creative, Marketing, Sales, Site) (medium) | **Do** | Build after the list is done |
| A02 Where each setting comes from + Reset to inherited, in Edit on page (medium) | **Do** | Build after the list is done |
| A05 Draft vs live side by side + restore one section (medium) | Later | |
| V01 "What are you planning?" needs → services, from the services tree (medium) | **Do** | Build after the list is done |
| V02 Guided project brief form, EN/AR, per-service questions, to Inbox (medium) | **Do, no file uploads** | Build after the list is done |
| V03 Public site search box (medium) | Later | |
| V04 Materials and finishes explorer section (medium) | **Do** | Content (photos, texts) from Omar; never invent claims |
| V06 Visitors save services/ideas and send as one enquiry (medium) | Later | |
| C02/D04 Design suggestions that fit the content (medium) | Skipped (undecided) | |
| C03 Separate phone and desktop crop per picture (medium) | Skipped (undecided) | |
| C04 Related items across services, news, products (suggested from categories + by hand) (medium) | **Do** | Build after the list is done |
| C07 Video maker queue/progress/less memory on phones (medium) | Later | |
| C09 Campaign results: tagged links, visits and enquiries per tag, own free counter (medium) | **Do** | Real numbers only; needs a migration |
| D02 Section backgrounds library: textures, patterns, gradients, halftone (medium; design idea 4) | **Do** | Build after the list is done |
| D03 Page themes, one page only, Undo + Back to site style (medium; design idea 7) | **Do** | Build on Page rhythm and Moods, don't duplicate |
| D05 Motion levels (Static/Subtle/Standard/Cinematic) + reduced motion, content never waits for animation (medium) | **Do** | Build after the list is done |
| A03 Free layout editor per screen size, CSS grid, snap, save as block (hard; design idea 8) | **Do** | Big: build in stages |
| A04 Selective publishing (hard) | Later | |
| V05 Portfolio projects as one record (hard) | Later | |
| S01 One sales pipeline (Inbox, leads, wish lists, price requests, quotes) (hard) | **Do** | After V02; new table + migration |
| S02 Client approvals of quotes and artwork (hard) | Later | Needs S01 and T07 first |
| S03 Production tracking (hard) | Later | After S01 |
| C01 Campaign builder: one brief → page, article, captions, carousel, video, review before keeping (hard) | **Do** | Reuse existing tools; pairs with C09 tags |
| T08 Each client on their own Supabase (Final build) (hard) | Later | Free plan = 2 projects per account |
| T09 Versioned site kits (hard) | Later | |

### Build plan for the "Do" items (Omar asked for phases, 17 Dec)

Start each phase only after Omar says go. Phases 2–6 merged 17 Dec (#170–#176, see the table above); phase 1 not started. Each phase = one or two small PRs.

| Phase | Items | Why this order |
| --- | --- | --- |
| **1 · Publishing you can trust** | T03 keep last good static pages · T04 clear Publish steps | Small, protect everything that follows |
| **2 · More and better enquiries** | V02 guided brief form (no uploads) · V01 "What are you planning?" · C04 related items · V04 materials explorer | Visitor side first; V02 feeds the pipeline in phase 3. V04 needs Omar's photos and texts |
| **3 · Sales** | S01 one sales pipeline · C09 campaign results | S01 needs V02; C09's link tags show where each deal came from |
| **4 · Easier studio** | A01 workspaces · A02 where each setting comes from | A01's Sales workspace can include the phase 3 pipeline |
| **5 · Design** | D05 motion levels · D02 section backgrounds · D03 page themes | D03 combines D02 backgrounds and D05 motion into page looks |
| **6 · Big builds** | C01 campaign builder · A03 free layout editor | C01 uses C09 tags and V01/C04; A03 is the largest and riskiest, done in stages |

## Standing rules from Omar

- **Free only.** No paid services or heavy frameworks; free tiers and free libraries.
- **Ask before starting big new ideas.** Small fixes can go ahead.
- **Merge only when Omar says so** ("merge all" / "merge when done" = yes for that work).
- **Bilingual:** visitor text is `{ en, ar }`; Arabic is RTL with the Arabic font. Check both on phone width.
- Everything is controlled from the studio, in plain English for non-technical editors; deletions go through `askConfirm`.
- **Colours named in words** next to swatches; simple one-press palettes.
- Each site has its **own** categories and Library; never share them.
- Never invent clients, results or numbers in site content.
- **Admin manual:** keep `docs/admin-manual.md` updated; do **not** rebuild the PDF unless Omar asks.
- An open studio tab can save over changes made elsewhere: after any direct data change, tell Omar to reload.
- Never commit secrets; the key in `src/config.ts` is the public publishable key.
