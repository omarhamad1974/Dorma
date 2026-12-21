# ChatGPT brief: what we already have, and how hard the rest is

Checked against the code on `main` (17 Dec 2026, after PR #167) and the live site data in Supabase.

**Have** = already there · **Part** = some of it is there · **New** = not there yet
**Easy** = a day or less · **Medium** = a few days · **Hard** = a week or more, touches many parts
**Cost:** nothing needs a paid service. Items marked ⚠ have a free-plan limit to watch.

## Live site problems (checked in the live data today)

| Problem | Found? | Fix | Effort |
| --- | --- | --- | --- |
| "New page" in the menu | **Yes**, one page called "New page" is in the menu | Rename or take it out of the menu; new pages start out of the menu; Health check warns | Easy |
| "Directional Sings" typo | **Yes** | Correct to "Signs" | Easy |
| Arabic name دورما inside English text | **Yes**, about 57 English texts | Replace everywhere (already in the studio) + a check for Arabic letters in English | Easy |
| No Request a Quote button in the header | The button exists, but its label is **empty** on the live site, so it is hidden | Type a label (EN + AR) | Easy |
| Sample headings / testimonial on Home | 4 "testimonial" mentions in the live data; needs a look | Remove samples; Health check warns about sample text | Easy |
| Arabic slides show English subtitles | Not checked yet | Check flags text copied unchanged into Arabic | Easy |
| Hero slides share one generic subtitle | Not checked yet | Use each service's sentence bank (already built) | Easy |
| Hero fills the whole first screen | Design choice | Add a "compact hero" height option | Easy |

## Admin

| ID | Idea | Now | Effort | Note |
| --- | --- | --- | --- | --- |
| A01 | Workspaces (Design, Content, Creative, Marketing, Sales, Site) | Part: Quick mode tiles, studio areas, roles | Medium | |
| A02 | "Where does this setting come from" inspector | Part: Site style / Custom badges, Reset to site style | Medium | |
| A03 | Free layout editor (drag, resize, overlap) | Part: bento, split, card arrangements | Hard | Same as your design idea 8 |
| A04 | Publish only one page or a few changes | New | Hard | Risky with linked blocks, services, design |
| A05 | See draft vs live side by side, restore one section | Part: backups with a text compare, section versions for this visit | Medium | |
| A06 | Launch checklist before Publish | Part: Health check, Missing translations, Publish check | Easy | Add the checks from the table above |

## Visitors

| ID | Idea | Now | Effort | Note |
| --- | --- | --- | --- | --- |
| V01 | "What are you planning?" (exhibition, new store, gifts…) | New | Medium | Built from the services tree |
| V02 | Guided project brief form | Part: Quick Form, Inbox, price requests | Medium (Hard with file uploads) | ⚠ uploads use the free 1 GB storage |
| V03 | Search box on the public site | Part: the forgiving EN/AR search exists in the studio only | Medium | |
| V04 | Materials and finishes explorer | New | Medium | Content must come from you |
| V05 | Portfolio projects (one record used everywhere) | Part: Library, categories, galleries | Hard | |
| V06 | Visitor saves services/ideas, sends as an enquiry | Part: wish lists for products, catalogues | Medium | |

## Sales

| ID | Idea | Now | Effort | Note |
| --- | --- | --- | --- | --- |
| S01 | One sales pipeline (enquiry → price → quote → won/lost) | Part: Inbox, clients/leads, price requests, presentations, offers, all separate | Hard | |
| S02 | Client approves quotes and artwork online | Part: client sign-ins, presentations, catalogue picks | Hard | |
| S03 | Production tracking | New | Hard | After S01 |

## Creative and marketing

| ID | Idea | Now | Effort | Note |
| --- | --- | --- | --- | --- |
| C01 | Campaign builder (page + article + posts + video from one brief) | Part: One click social, Create from services, Fill missing, video templates | Hard | |
| C02 | Suggest designs that fit the content | Part: Show 3 other designs, Surprise me | Medium | Same as D04 |
| C03 | Separate phone and desktop crop for a picture | New | Medium | |
| C04 | Related items across services, news, products | Part: category tree, related posts | Medium | |
| C05 | Saved picture sets (for a client, campaign…) | Part: Library categories, used/unused filter | Easy | |
| C06 | Picture source and licence notes | Part: Find photos keeps some source info | Easy | |
| C07 | Video maker: queue, progress, less memory on phones | Part: Cancel exists | Medium | |
| C08 | Old content reminder (past dates, old articles) | New | Easy | |
| C09 | Campaign results (clicks → enquiries) | Part: presentation open counter only | Medium | Free: own counting, no paid analytics |

## Design

| ID | Idea | Now | Effort | Note |
| --- | --- | --- | --- | --- |
| D01 | English + Arabic font pairings | Part: Moods carry fonts | Easy | Your design idea 2 |
| D02 | Section backgrounds (textures, patterns, halftone) | Part: a few patterns | Medium | Your design idea 4 |
| D03 | Page themes | Part: page card look, site-wide Moods | Medium | Your design idea 7 |
| D04 | Layout suggestions that fit the content | Part: Show 3 other designs, Surprise me | Medium | Same as C02 |
| D05 | Motion levels (Static → Cinematic), reduced motion | Part: reduced motion is respected in places | Medium | |

## Technical

| ID | Idea | Now | Effort | Note |
| --- | --- | --- | --- | --- |
| T01 | Automatic browser tests (phone/tablet/desktop, EN/AR) | Part: ~1,200 logic tests, no browser tests | Medium | Free on GitHub for a public repo |
| T02 | Page speed reports | New | Easy | Free (Lighthouse) |
| T03 | Keep the last good static pages if a build fails | Part: today a failed pre-render deploys without static pages | Medium | |
| T04 | Clear publish steps (saved → published → built → live) | Part: rebuild on Publish, notices | Medium | |
| T05 | Backups that include pictures and videos | Part: JSON backups only | Medium | ⚠ download as a ZIP, not stored in Supabase (1 GB) |
| T06 | Right picture size per screen | Part: optimizing on upload, lazy loading | Medium | ⚠ Supabase's own image resizing is paid; make sizes on upload instead (free) |
| T07 | Private client documents | Part: price request files are private; **financial proposal PDFs sit in the public media bucket** | Medium | Worth doing |
| T08 | Each client on their own Supabase | New (planned "Final build") | Hard | ⚠ free plan = 2 projects per account; clients would need their own free account |
| T09 | Versioned site kits with opt-in upgrades | New | Hard | |
| T10 | Recover interrupted work | Part: autosave, merge between devices | Medium | |

## Build plan for the "Do" items (Omar asked for phases, 17 Dec)

Start each phase only after Omar says go. Each phase = one or two small PRs.

| Phase | Items | Why this order |
| --- | --- | --- |
| **1 · Publishing you can trust** | T03 keep last good static pages · T04 clear Publish steps | Small, protect everything that follows |
| **2 · More and better enquiries** | V02 guided brief form (no uploads) · V01 "What are you planning?" · C04 related items · V04 materials explorer | Visitor side first; V02 feeds the pipeline in phase 3. V04 needs Omar's photos and texts |
| **3 · Sales** | S01 one sales pipeline · C09 campaign results | S01 needs V02; C09's link tags show where each deal came from |
| **4 · Easier studio** | A01 workspaces · A02 where each setting comes from | A01's Sales workspace can include the phase 3 pipeline |
| **5 · Design** | D05 motion levels · D02 section backgrounds · D03 page themes | D03 combines D02 backgrounds and D05 motion into page looks |
| **6 · Big builds** | C01 campaign builder · A03 free layout editor | C01 uses C09 tags and V01/C04; A03 is the largest and riskiest, done in stages |
