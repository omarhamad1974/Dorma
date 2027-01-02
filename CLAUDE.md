# Dorma: guide for working in this repo

Static animated site plus an editing studio (`/#admin`). Vite + plain TS/JS, GSAP, SortableJS, Supabase (free plan, no paid services). The whole site is ONE JSON settings document rendered in the browser; the studio edits a draft and Publish copies it to live.

**Start here:** read the top of [`docs/HANDOFF.md`](docs/HANDOFF.md) first (*Start here* and *How the system fits together*), then search the rest of it for your subject: it is long, don't read it whole. Update it, and [`docs/future-plans.md`](docs/future-plans.md) (the list of plans), when a PR merges or a plan changes. The whole system explained: [`docs/dorma-system-full.md`](docs/dorma-system-full.md).

## Commands
- `npm test` (vitest, `tests/*.test.ts`, ~5s). Run one file: `npx vitest run tests/navmodel.test.ts`.
- `npm run build` (also runs `tsc --noEmit`). `npm run dev`; `VITE_OFFLINE=1 npm run dev` works without Supabase (browser storage).
- Pure logic lives in DOM-free modules so tests can import it (e.g. `navmodel.js`, `outlinemodel.js`, `voicemodel.js`, the exported helpers of `comfort.js`). Add tests there for new logic.

## Where things live
| Path | What |
| --- | --- |
| `src/main.ts` | Boot: load live settings, route by hash (`#home`, `#admin`…). |
| `src/studio/data.js` | `STARTER` template, `OPT` option lists, `SECTION_TYPES`, `normalize()` (fills gaps in older saves: add defaults for every new key here). |
| `src/studio/site.js` | Public site renderer (sections, carousel, modals). Feature renderers are `*site.js` (`shopsite.js`, `blocksite.js`…). |
| `src/studio/admin.js` | Studio shell: `PANELS` (tab key → label), `GROUPS` (studio areas), the panel map near line 275 (`key: panelFn`), `fieldsFor(obj, [[key, kind, label, opts]])`. Big panels live in `*panel.js` files. |
| `src/studio/store.ts` | Supabase: load, autosave, publish, sign-in, uploads, per-site storage. |
| `src/studio/core.js` | Shared helpers, theme, media, flows, button actions. |
| `src/studio/navmodel.js` + `searchtext.js` | Studio search (phone Start, voice) and forgiving matching (Fuse.js, Arabic folding). `comfort.js` = Find on a tab, folding groups, text size. |
| `src/studio/confirmdlg.js` | `askConfirm({ msg, yes })`: the only confirm dialog (never `window.confirm`). |
| `src/studio/roles.js` | Team roles and per-area permissions (`Store.perms`). |
| `supabase/migrations/` | Numbered SQL (`00NN_name.sql`), RLS in each. SQL tests in `supabase/tests/`. |
| `supabase/functions/` | Edge functions (Deno): `ai-write` (Gemini), `deliver`, `dish-drop` (guest uploads), `rebuild`, `stock-search`, `team`. |
| `scripts/` | `prerender.mjs` (static pages on Publish), `library-index.mjs` (lists `public/library/`), `sites.mjs`. |
| `public/library/` | Media library files (categorised). `public/templates/`. |
| `public/brand/` | Built-in Dorma logos. Served from Supabase Storage `media/brand/` (`config.ts` `BRAND_BASE`, `seo.js` `BRAND_LOGO_URL`, loader `<img>` in `index.html`); `supabase.yml` uploads this folder there on merge, and these copies are the fallback when Supabase can't be reached (`brandFallback`). |
| `docs/admin-manual.md` | Editor manual. Update the MD when a studio feature changes; MD only: do NOT generate the PDF until Omar asks, and never put it in the repo. |

### The code map (read only the part you need)
Every other part has a row in `docs/map/`: its files, data keys, rules and test. **Before you change or add to a part, read its row.** The quick way is by file or setting name: `grep -rn "wabutton" docs/map`. Read a whole area file only when the work covers that area.

| File | Covers |
| --- | --- |
| [`sites.md`](docs/map/sites.md) | **Dorma X, other sites, new sites and hosting**: Dorma X, parts taken from it, a new site from a file, kits, Dorma's folders on another site, company fact sheet and facts, client hosting |
| [`services.md`](docs/map/services.md) | **Services, categories and client needs**: the services tree, one category list, filling parts from a service, how a service opens, icons and buttons of a service, service texts, needs and solution finder |
| [`writing.md`](docs/map/writing.md) | **Writing, translation and AI**: AI writer, lengths, references, missing texts, Arabic for the whole site, replace everywhere, articles, slide ideas, requests that never hang |
| [`design.md`](docs/map/design.md) | **Design: colours, text, cards, backgrounds, motion**: palettes, moods, type scale, card and button look, backgrounds, edges, photo looks, page themes, the seven site styles, modern designs, motion levels, page changes, 3D in one colour |
| [`sections.md`](docs/map/sections.md) | **Sections and pages**: ready sections and templates, free layout, checklist, openings, hotspots, scratch, honeycomb, specs, related, branches, bundles, search box, page planner, concepts, page starters, spotlight pages |
| [`carousels.md`](docs/map/carousels.md) | **Carousels and slides**: hero carousel, steps on the slide, words on slides, walk through a hall, 3D object on a carousel, My carousels, saved settings, filming a carousel, slides with one chosen slide, picture labels |
| [`models-effects.md`](docs/map/models-effects.md) | **3D models, print effects and digital scenes**: turn3d, ready models and artwork, sections of 3D models, dots and screens, print reveal, CMYK, cut and bind effects, digital scenes, video in a phone |
| [`davinci.md`](docs/map/davinci.md) | **Da Vinci and the website maker**: new designs, magic word, levels, the collection, thumbs up and down, mixing engine, Make a whole website |
| [`social.md`](docs/map/social.md) | **Social, video and voice**: Make a post, greetings, calendar and undo, content plan, campaigns, posting through Buffer, video looks, Video maker, voiceover, recording, margins and free lowest third |
| [`library.md`](docs/map/library.md) | **Library and pictures**: labels, For the website mark, auto covers, focus point, picture editing, upload, subtitles, drop-down and counts |
| [`clients-print.md`](docs/map/clients-print.md) | **Shop, print and clients**: products, catalogues, visitor's logo, print order forms and rules, choosing print in 3D, price calculator and voice, paper sizes, project brief, sales pipeline, Portfolio PDF, Dish of the Day |
| [`studio.md`](docs/map/studio.md) | **Studio shell, drafts and publishing**: phone layout, tabs and workspaces, How do I, one draft on several devices, Publish steps and timer, Debug mode, Test page, real names, smaller parts |

New part, or a part that changed: write its row in the area file, **not here**. This file is loaded in every session, so keep it short; only a rule that touches all work belongs here.

### Easy to get wrong anywhere
- Site settings are public. Prices, costs, rates, client names and the content plan live in their own tables, never in the settings or this repo.
- A new table or database function stays closed to board-only members and guests: `can()` / `is_editor()`, never a bare `editors` check (`clients-print.md`, Dish of the Day).
- Read a section's style word with `styleKind(sec)`, never `sec.style === '…'` (`design.md`).
- GSAP owns `transform` on animated parts and pop-up panels: use `top` or margin in CSS.
- Lists of the site's pages skip the Test page (`isTest`) and Spotlight pages (`isSpot`); products use `productLive`, never `!p.hidden`.
- AI prompts never contain a company's name (`companyFor`, `whoFor`); runs of several requests go through `aicall.js`.
- Anything new that gets a name asks through `askName`; anything that jumps to a box calls `openAround(el)` first; a button that opens WhatsApp uses `waIcon`.
- A new look, design, section type or setting is usually registered in a list (`POOL`, `FAMILIES`, `CHAINS`, `SELF`, `ONE`/`MANY`, `GLANCE_ROWS`, `PHONE_FOLDS`…): its row names the list.

## Rules for new work
- Studio words: **saved section** (never block; data keys stay `blocks`), **pop-up** (never modal), **small line above the title** (never eyebrow), **site default** (never global), **step buttons (flows)**. Section folds (`sectionExtras`) use the Design tab names.
- Every feature is fully controlled from the studio (no hard-coded content, colours or timings). Rare settings get `{adv:true}` so they sit in the closed Advanced box.
- Text visitors see is bilingual `{ en, ar }`; Arabic is RTL and uses the Arabic font. Check both languages on phone width.
- Each site has its own data, its own Content plan and its own Social plan: `Store.siteId` is `''` for Dorma, `dorma-x` for the shared system (no website), else another site (`?site=<id>`, table `sites`). Never share categories or Library between sites, except Dorma's folders that a site's owner chose (`sharedlib.js`) and what it took from Dorma X (`fromsystem.js`).
- Studio wording is plain English for non-technical editors; deletions go through `askConfirm`.
- Keep it light and static: no new paid services, no heavy frameworks. Free-tier libraries only.
- Never invent clients, results or numbers in site content.

## Deploy
- Merge to `main` → GitHub Actions: `pages.yml` builds and publishes GitHub Pages (Pages source must stay "GitHub Actions"; it also runs every 15 min for pre-rendered pages); `supabase.yml` checks migrations on a PR and on merge pushes them and deploys edge functions.
- Supabase project ref `uhytsroauemdkuanwdoh` (Frankfurt, free plan, pauses when idle; `keep-alive.yml` pings it). Do schema changes as a new migration file, not by hand. The browser key in `src/config.ts` is the public publishable key; never commit service keys or passwords.
- Work on a branch and open a PR; `main` is live.
