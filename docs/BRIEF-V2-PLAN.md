# Brief v2 (27 Dec 2026): where each task goes

Omar's brief "Dorma Claude brief v2, 27 Dec": print effects, 3D models, digital scenes, the Agency site and the company
profile. One pull request per task. **Each phase stops at a gate: Omar looks on his phone, in English and Arabic, and says go.**

## His answers (27 Dec)
- **Binding:** perfect binding (glued spine) and stapling. Hard cover and wire are not confirmed, so the ready forms leave them out.
- **Print and cut:** offered. The material is not confirmed, so 3.3 must not name one.
- **Offset and digital:** rates are entered in the team's calculator. Visitors see no comparison for now.
- **Knowledge base:** one short mention on the Agency page, as a private concept for companies. No technical detail, nothing built. The Phase 4 scenes only tell the story.
- Still open: which bindings need fours (built as stapled 4, glued 2, both can be changed), machine list and photos, the Agency's one-colour mark, checking "25 years" and "150+ employees" before print, which optional sections (Phase 7).

## Where each task goes
| Task | Extends | New |
|---|---|---|
| 1.1 Print form gaps | `printforms.js`, `printformsite.js`, `printbuilder.js`, `printsize.js`, `printformspanel.js`, `inboxpanel.js` | `printrules.js`, migration `0035_print_rules.sql` |
| 2.1 Models 11 to 39 | `readymodels.js`, `public/library/3d-models/`, `tests/models3d.test.ts` | 26 files from the "Models and Assets" zip (two parts, 27 Dec). 35, 36, 37 left out: `agency-laptop`, `agency-phone`, `agency-camera` do that job |
| 3.1 Print the webpage | `styletypes.js` (fields, blank), `blocks.js` (template), `site.js` | `effectbase.js` (progress, Skip, Replay, still version), `printreveal.js` + site and CSS files. CSS/SVG printer, no 3D |
| 3.2 CMYK reveal | base of 3.1; colour plates as in `dotschange.js` | `cmykreveal.js`, drawn by `effectart.js` |
| 3.3 Print and cut | base of 3.1; `core.js sanitizeSvg` for an uploaded outline | `cutreveal.js`, drawn by `effectart.js`; `cutoutline.js` in the studio. Says "contour cutting" |
| 3.4 Binding | base of 3.1 | `bindreveal.js`, drawn by `effectart.js`. Stapled and glued only |
| 4.1 to 4.5 Digital scenes | base of 3.1; models through `modelStage` (one 3D view at a time) | `digiscenes.js` (rules) + `digiscenesite.js`. Drawn in HTML and CSS, with pictures of the agency models, no WebGL. Labelled as a concept, no promise of automatic posting |
| 5.1 Agency site | Site care → Sites and kits. **A draft already exists:** site `dorma-agency`, 11 pages, made by Da Vinci. Change that one, don't start another | Wording and the Phase 4 scenes |
| 6.1 Company profile | `portfolio.js`, `portfoliodoc.js`, `portfoliopanel.js` | Square format, two palettes, new page types |
| 7 Optional sections | base of 3.1 | Only the ones he picks |

## State
- Phase 0: this note.
- Phase 1: merged (PR #274, 27 Dec) on his OK. In his draft, wire and hard cover are hidden and the page rules, own sizes and share link are on; live follows when he publishes. The visitor forms have **no prices yet** (`print_rates` is empty): his costs are in the calculator (`print_costs`), which visitors never see.
- Phase 2: merged (PR #276, 27 Dec) on his OK. 26 models added (44 ready ones now). The catalogue file was not in the zips, so the names and captions are ours. The automatic choice of a model by a service's name is unchanged.
- Phase 3.1: merged (PR #275, 27 Dec) on his OK. New section type `printReveal`; shared base `effectbase.js` (rules) and `effectsite.js` (runs it). 
- Phases 3.2 to 3.4: merged (PR #278, 27 Dec) on his OK. `cmykReveal`, `cutReveal`, `bindReveal`, all drawn by `effectart.js`.
- Phase 4.1: `sceneFactory` (Content factory) merged (PR #279, 27 Dec) on his OK.
- Phases 4.2 to 4.5: `sceneHub`, `sceneEcosystem`, `scenePhysical`, `sceneUpdate` (`digistories.js`) merged (PR #280, 27 Dec) on his OK.
- Phase 5.1: the draft site `dorma-agency` has the charcoal and champagne look, the ecosystem on its home page and four new pages (Create and Design, Digital Solutions, Beyond websites, Content workflow). The name is typed text until the Agency's own mark arrives. Selected work and Client feedback stand on the home page, hidden and empty; the numbers (years, team, clients) are hidden until he confirms them. The draft before this is in Site care → Backups of that site (`sites.other_copy`) and in project files `studio/agency-site/`. Nothing published. New for it: 3D objects in one colour (`modeltone.js`). The code for it is merged (PR #281, 27 Dec) on his OK; the draft stays unpublished.
- Phase 6.1: merged (PR #283, 27 Dec) on his OK, after he saw the PDFs. Company profile inside Portfolio PDF: two templates (`inks`, `agency`), square pages, new parts, both languages in one file. Machine names, photos and figures are his to fill in; until then the pages say "to be added".
- Phase 7: **closed 27 Dec** ("Merge, then close out"). No optional section (7.1) was picked, so none is built; ask him which before starting one.

## Close-out (27 Dec)
How to turn each part on and off, for Omar: https://claude.ai/artifact/QEtDxcdZcyppYQdRZs37M7 . None of the new sections is on a live page; the Agency site is a draft.

**Not tried:** a real phone, Safari and iPhone, a screen reader, the profile printed on paper or opened in Illustrator. The Arabic wording and model names have not been read by him.

**Waits for him:** publishing the main site (the live print form still offers wire and hard cover until then); stapled in fours and glued in twos; visitor prices (`print_rates` is empty); machine list, photos and figures; 3 to 6 real projects; the numbers (20 or 25 years, 150+, 100+); the Agency's one-colour mark; "Make own copies" in the Agency site's Library before it is published.
