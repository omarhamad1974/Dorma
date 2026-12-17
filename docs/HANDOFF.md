# Dorma handoff: read this first

A short note for any new Claude session (any account) picking up Dorma work. Last updated **17 Dec 2026**.
Update the "Recently done" and "Pending" lists whenever a PR merges or a plan changes, and keep the copy in the
project files (`dorma/handoff.md`) the same as this file.

For how the code is laid out, see [`CLAUDE.md`](../CLAUDE.md). For the editor's view, see [`docs/admin-manual.md`](admin-manual.md).

## How the system fits together

| Part | What it does |
| --- | --- |
| **GitHub** `omarhamad1974/dorma` (public) | All code. `main` is live. Work on a branch, open a PR, merge only when Omar says so. |
| **GitHub Actions** | `pages.yml`: tests, build, pre-renders static pages (`scripts/prerender.mjs`) and deploys GitHub Pages on every push to `main`, on a 15-min schedule, and on demand. `supabase.yml`: checks migrations on PRs, applies them and deploys edge functions on merge. `keep-alive.yml`: pings Supabase so the free project doesn't pause. `deliver.yml`: client hosting ZIP/FTP (never run yet). |
| **Rebuild on Publish** | Publish calls the `rebuild` edge function, which starts `pages.yml` with the Supabase secret `DORMA_GITHUB_TOKEN` (fine-grained token, Actions read/write on Dorma only). Set up by Omar on 17 Dec; the public site now updates about 3 min after Publish. |
| **Supabase** `uhytsroauemdkuanwdoh` (Frankfurt, free plan) | The whole site is one JSON settings document: `site_config` (draft + live) for Dorma, table `sites` for other sites (`?site=<id>`). Storage bucket `media` holds almost all pictures and videos. Edge functions: `ai-write` (free Gemini), `deliver`, `rebuild`, `stock-search`, `team`. Schema changes only as new numbered migrations (latest `0025`). |
| **GitHub Pages** | https://omarhamad1974.github.io/Dorma/ (studio at `/#admin`). Pages source must stay **GitHub Actions** (switching it to a branch once gave a white screen). Visitors first get the pre-rendered copy + `site-data.json`, then fresh content from Supabase if it answers within about 1.5 s. |
| **Draft sync** | Phone + PC editing: every draft save checks a revision number (`rev`), edits from two devices are merged, and Publish checks what is already live first (migrations 0024/0025, PR #159). |

**Where things live:** code on GitHub; text, settings, services tree, categories and Library list in Supabase;
pictures in Supabase Storage (588 files, 228 MB of the free 1 GB), plus 20 Unsplash hotlinks. Built-in logos are
served from Supabase with GitHub copies as fallback (PR #163). `public/library/` has 10 empty category folders that
Omar wants to keep for later.

## Recently done (Dec 2026)

- #157 Check every service's texts (EN/AR) · #158 categories behave the same everywhere
- #159 Safe phone + PC editing (merge edits, Publish check, Reload fresh)
- #160 Palette from photo/logo, card + button looks, 7 Moods · #161 Title and text scale
- #162 Quick Form · WhatsApp · Call on every button, the site's own numbers in one place
- #163 Built-in logos served from Supabase
- Omar's own uploads on 17 Dec (direct to `main`): conflict loop guard + "Start fresh from the latest", 25 s time limit on Supabase calls, Surprise me "Wild" level, card arrangements (staggered/collage/tilted/overlap)
- Rebuild token `DORMA_GITHUB_TOKEN` set (17 Dec)
- #167 Photo looks (blend, glows, frosted frame, black and white, duotone, cut-out subject)

## Pending plans and open ideas

| Item | Status |
| --- | --- |
| **Draft save bug** (rev 0 → every save refused, "changed on another device" loop) | Draft fixed by SQL on 17 Dec. Code fix in **PR #164**, waiting for Omar's OK to merge. Tell Omar to close and reopen every studio window after. |
| **Client hosting, packaging upgrade** | Omar asked (17 Dec). Offered: (1) content source choice: live from Supabase or files on the host (content + pictures packed in, refreshed on Publish); (2) "Test on my PC" double-click launcher in the ZIP; (3) switch to leave the studio out; (4) optional JSON history on GitHub (off, repo is public). **Waiting for Omar's choice.** |
| **Client hosting, Final build** | Own Supabase for a client + data move. Not built; steps listed in the studio (`deliver.js FINAL_BUILD_STEPS`). |
| **More sites, stage 2** | AI fills a kit's `[placeholders]` from the brand text. Not asked yet. Stage 1 + 3 are live. |
| **Categories leftovers** | News page rows per category still match exactly (not sub-categories). Stage 5 one-page service template (banner, pictures/video, work gallery with hearts, favourites → WhatsApp) mock-up made, not built. |
| **Header button** | Doesn't follow the new Button look yet (small gap from #160). |
| **Unused media** | 222 files (73 MB) in Supabase not used anywhere. Plan: a list Omar ticks himself before anything is deleted. |
| **Unsplash** | 20 pictures are hotlinked (Unsplash's rule). Possible option to copy them into Supabase. Not decided. |
| **Design ideas 2, 4–8** (17 Dec list) | 2 Font pairings EN+AR · 4 Section backgrounds (textures, patterns, gradients, halftone) · 5 Scroll effects per element · 6 Hover effects library · 7 Page themes · 8 Free layout grid. Not started; ask Omar first. |
| **Video / image server** | Later idea: move videos (and maybe images) to an image/video server or Cloudflare R2. Pictures are stored as a path plus one base address, so a move mostly means copying files and changing that address and the upload target. |
| **Multi-device leftovers** | Social plan and presentations are last-write-wins for some fields; extra sites' "Keep mine" makes no backup copy. |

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

Start each phase only after Omar says go. Each phase = one or two small PRs.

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
