# Dorma: guide for working in this repo

Static animated site plus an editing studio (`/#admin`). Vite + plain TS/JS, GSAP, SortableJS, Supabase (free plan, no paid services). The whole site is ONE JSON settings document rendered in the browser; the studio edits a draft and Publish copies it to live.

## Commands
- `npm test` (vitest, `tests/*.test.ts`, ~5s). Run one file: `npx vitest run tests/navmodel.test.ts`.
- `npm run build` (also runs `tsc --noEmit`). `npm run dev`; `VITE_OFFLINE=1 npm run dev` works without Supabase (browser storage).
- Pure logic lives in DOM-free modules so tests can import it (e.g. `navmodel.js`, `outlinemodel.js`, `voicemodel.js`, the exported helpers of `comfort.js`). Add tests there for new logic.

## Where things live
| Path | What |
| --- | --- |
| `src/main.ts` | Boot: load live settings, route by hash (`#home`, `#admin`…). |
| `src/studio/data.js` | `STARTER` template, `OPT` option lists, `SECTION_TYPES`, `normalize()` (fills gaps in older saves: add defaults for every new key here). |
| `src/studio/site.js` | Public site renderer (sections, carousel, modals). Feature renderers are `*site.js` (`shopsite.js`, `blocksite.js`, `rfqsite.js`…). |
| `src/studio/admin.js` | Studio shell: `PANELS` (tab key → label), `GROUPS` (studio areas), the panel map near line 275 (`key: panelFn`), `fieldsFor(obj, [[key, kind, label, opts]])`. Big panels live in `*panel.js` files. |
| `src/studio/store.ts` | Supabase: load, autosave, publish, sign-in, uploads, per-site storage. |
| `src/studio/core.js` | Shared helpers, theme, media, flows, button actions. |
| `src/studio/navmodel.js` + `searchtext.js` | Studio search (phone Start, voice) and forgiving matching (Fuse.js, Arabic folding). `comfort.js` = Find on a tab, folding groups, text size. |
| `src/studio/servicelook.js` | One icon + colour per service: the service tree entry is the one record (`c.icon`, `c.color`; old `page.service` moves there in `normalize` via `moveLooksToTree`; `serviceRecords`), `site.serviceLook`, applied in `renderSite` to items, flows and pop-ups that open the service. Edited in Pages and content → Services and categories (the old Services tab redirects there). |
| `src/studio/oldservices.js` | Old hand-typed service lists (typed Services sections, type 4 pop-ups, hand-marked pages): `oldServiceLists`, `switchToTree`, `removeOld` (pop-ups only when nothing opens them), `linkPageToTree`. Card in `smartpanel.js`. |
| `src/studio/cataloguepanel.js` + `catalogueoffer.js` | Catalogues (`cfg.catalogues`, model in `shop.js`): Shop sections with source `catalogue`, presentations of kind `catalogue` keep a snapshot in `data.catalogue.snap`; client selections come back via `wishlist_send` with `for` (migration 0022). |
| `src/studio/libcats.js` + `catpanel.js` + `servicetree.js` | One category tree (`cfg.categories`, `c.parent`): a main category with `kind:'service'` starts the services tree (3 levels: company › service group › service), others have 2. `inCategory`/`catFamily` take every level below; `shownCategories` lists the tree in order. `servicetree.js` = Dorma's one-press tree plan with Undo. `servicesfill.js`: Services sections and Hero carousels (one slide per service, button flows `_svcf-…`) with `source:'tree'` fill from the tree in `renderSite` (before `applySmart`; automatic pop-ups `_svc-<id>`), `makeFromCategory` (one "Make from this" dialog in `catpanel.js`: page/pop-up/carousel/section, `linkTo` page/popup/here, design) built on `pageFromCategory`/`modalFromCategory`/`carouselFromCategory`; `linkTo:'here'` opens a panel under the cards (`mediasections.js`); Categories shows two lists (Services, Library folders) via `categoryEditor({only})`; Services designs: `SERVICE_LAYOUTS` in `mediasections.js`; category `text`/`cover` feed the cards. `sentencebank.js`: per-category sentences `c.lines` (borrowed from the parent when empty) for tree carousels (`sec.lineFrom`), hand-made slides (`slide.bankLine` auto/id, `applyBankLines` in `renderSite`) and video template subtitles. `serviceoff.js`: a service category with `off:true` (Hidden for now) and everything under it leave the site in `renderSite` and `buildPlan` (pages, pop-ups, links to them, sections, products). |
| `src/studio/catbuild.js` | Build from a category ("Build it from <category>? How many" in `smartpanel.js buildRow`, flows' `flowCatBox` in admin.js): `buildEntries` (pictures spread over sub-categories + words from picture title/caption, category name, sentence bank), `buildFromCategory` for carousels, list sections, gallery, single pictures, flows, pop-ups; Services sections switch to `source:'tree'`. Default (`smartfill.js autoRule`): a part with a category (own or page's) fills pictures it needs, and placeholder scenes, unless `autoPics.off`. |
| `src/studio/replacemodel.js` + `replacepanel.js` | Writing help → Replace everywhere: find/replace a word or sentence in all visitor text (Arabic-aware via `ai-write/glossary.ts` matching), one Undo, saves an avoid entry to `cfg.glossary`. |
| `src/studio/langcheck.js` + `langpanel.js`, `sitearabic.js` + `sitearabicpanel.js` | Writing help → Missing translations: `siteTexts` lists every visitor text once, `languageGaps` the ones missing a language. "Arabic for the whole site" (fill missing / update all) reuses `translate.js` batches + ai-write `translateBatch`; Update-all resume in localStorage `dorma.arabicAll.<site>`. |
| `src/studio/restyle.js` + `designscene.js` + `designpicker.js` | Show 3 other designs: pick designs (restyle), build each preview's copy of the draft (designscene), the side-by-side picker of small live previews (designpicker). Opened from Edit on page (`pageedit.js`) and Site map rows (`outline.js` → `Admin.otherDesigns`). |
| `src/studio/surprise.js` + `surprisepanel.js` | Surprise me (no AI): rule-based mixes (moods, `dress`, `makeSection/Carousel/Flow/Page`, `siteSigs` to avoid what the site has) from a category, page or sample words; previews reuse `designpicker.js` (`noNow`); `useSurprise` adds the pick. Opened from ＋ New… and the Pages tab. |
| `src/studio/wabutton.js` + `wabuttonsite.js` + `wapanel.js` | Design → WhatsApp button: floating round chat button (`cfg.waButton`), rules pure in `wabutton.js`, steps aside for the phone bottom menu (`bottombar.js`). |
| `src/studio/edges.js` + `edgesite.js` | Section edge shapes (wave, curve, slant, zigzag, torn, CMYK): pure shapes and site/section resolution in `edges.js`, CSS mask + overlap on the site in `edgesite.js`. Keys `theme.sections.edge*`, `sec.edgeTop/edgeBottom/edgeSize/edgeFlip`. |
| `src/studio/motionlibs.js` + `smoothscroll.js`, `textsplit.js`, `shapesite.js`, `viewer.js`, `slider3d.js`, `lottiesite.js`, `hero3d.js` | Free libraries, rules pure in `motionlibs.js`: Lenis smooth scroll (`motion.smooth`), GSAP SplitText paragraphs (`motion.textIn`, title "lines"), MorphSVG/DrawSVG shapes and lines (`theme.sections.shape…/line…`, per section), PhotoSwipe viewer (`motion.viewer`), Swiper section `slider3d`, Lottie (Library kind `lottie`, section `lottie`), OGL section `hero3d`. Heavy ones load with `import()` only when used. |
| `src/studio/feather.js` | Picture soft edges (feathering): 14 styles + amount, pure. Site `motion.imageFx.feather/featherSize`, section `sec.imgfx.feather/featherSize`, one picture `m.feather/featherSize` (Library). Applied in `motionfx.js` `imageFx` via the box's `data-mid`; heroes excluded. |
| `src/studio/deviceupload.js` | "Upload from this device" in every picker (`deviceUploadButton` + `uploadImagesToLibrary(files,{kinds,category})` in admin.js, also inside `libBrowser`). Default category `unclassified` (`UNCLASSIFIED` in data.js, added by `normalize`, can't be removed). |
| `src/studio/hidebuttons.js` | "Hide the buttons" (section, item, slide, CTA block): pure; used by `site.js` buildSection, `langcheck.js`, `health.js` locate (also connections), `previewparts.js`. Item switches added to `SECTION_TYPES` by `addButtonSwitches`. |
| `src/studio/iconpack.js` + `iconpackdata.js` | Built-in icons (Tabler, MIT, ~255 for print/advertising work, ids `d-<name>`, EN/AR words): `matchIcons` (forgiving search used by every icon picker via `iconpanel.js filterIcons`), `ensureIcon` copies a picked one into `cfg.icons` (the live site only reads `cfg.icons`), `suggestIcon`/`giveServiceIcons` for the services tree. Data is generated: edit `scripts/iconpack-spec.txt`, run `scripts/iconpack.mjs`. |
| `src/studio/colourmap.js` + `colourmapui.js` | Design → Colours → Where each colour goes: sample site in dark + light side by side, each colour role (`ROLES`: theme key per mode, what an empty one follows), `painters` (part → role), hover/tap outlines and labels, colour wheel per role (`colorPanel` with `onClose`). |
| `src/studio/palettes.js` + `palettespanel.js` | Design → Colours → Palettes: ready-made palettes for dark AND light (page, section + strength, panel, header, title, text, pop = accent), colour words (`colourWords`), contrast checks, automatic hover (`hoverFor` → `--hover`, `theme.hover` / `theme.light.hover`), matching colours, Fine-tune sliders (`theme.paletteBase/paletteTune`, `theme.light.sectionAlpha`), section shade (`sec.style.bgBase/bgShade`). Undo kept in the panel. |
| `src/studio/confirmdlg.js` | `askConfirm({ msg, yes })`: the only confirm dialog (never `window.confirm`). |
| `src/studio/roles.js` | Team roles and per-area permissions (`Store.perms`). |
| `supabase/migrations/` | Numbered SQL (`00NN_name.sql`), RLS in each. SQL tests in `supabase/tests/`. |
| `supabase/functions/` | Edge functions (Deno): `ai-write` (Gemini), `deliver`, `rebuild`, `stock-search`, `team`. |
| `scripts/` | `prerender.mjs` (static pages on Publish), `library-index.mjs` (lists `public/library/`), `sites.mjs`. |
| `public/library/` | Media library files (categorised). `public/templates/`, `public/brand/`. |
| `docs/admin-manual.md` | Editor manual. Update the MD when a studio feature changes; do NOT rebuild the PDF unless asked. |

## Rules for new work
- Every feature is fully controlled from the studio (no hard-coded content, colours or timings). Rare settings get `{adv:true}` so they sit in the closed Advanced box.
- Text visitors see is bilingual `{ en, ar }`; Arabic is RTL and uses the Arabic font. Check both languages on phone width.
- Each site has its own data: `Store.siteId` is `''` for Dorma, else another site (`?site=<id>`, table `sites`). Never share categories or Library between sites.
- Studio wording is plain English for non-technical editors; deletions go through `askConfirm`.
- Keep it light and static: no new paid services, no heavy frameworks. Free-tier libraries only.
- Never invent clients, results or numbers in site content.

## Deploy
- Merge to `main` → GitHub Actions: `pages.yml` builds and publishes GitHub Pages (Pages source must stay "GitHub Actions"; it also runs every 15 min for pre-rendered pages); `supabase.yml` checks migrations on a PR and on merge pushes them and deploys edge functions.
- Supabase project ref `uhytsroauemdkuanwdoh` (Frankfurt, free plan, pauses when idle; `keep-alive.yml` pings it). Do schema changes as a new migration file, not by hand. The browser key in `src/config.ts` is the public publishable key; never commit service keys or passwords.
- Work on a branch and open a PR; `main` is live.
