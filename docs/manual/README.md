# Illustrated admin manual (PDF)

The large-print, illustrated studio manual is built from these files. The finished PDF is
`docs/admin-manual.pdf`, next to `docs/admin-manual.md` (the plain-text version of the same content).
Both are also copied to the project files as `dorma/admin-manual.pdf` and `dorma/admin-manual.md`.
**Whenever the manual changes, update both and keep them in step.**

## Rebuild

1. Install and start the studio: `npm ci`, `node scripts/library-index.mjs`, then `npx vite --port 5174`.
2. Take the screenshots: from `docs/manual/screenshots/`, run `node c1.cjs`, `node c1b.cjs`, … `node c20.cjs`
   (they can run side by side). `mock.cjs` answers every Supabase call with sample data (a signed-in owner
   with every right, sample team members, roles and change log, two sample Inbox messages, sample versions
   and keep-alive pings, the AI and Find photos services as "ready"), so no real data is read or changed.
   Pictures go to `screenshots/shots/` (not kept in the repository).
   - `c40cfg.mjs` and `c40.cjs` (run `npx vite-node c40cfg.mjs`, then `node c40.cjs`; first put a few pictures at `public/library/print|gifts|brand/zz-sample-*.jpg` and delete them afterwards): Content → Categories (the list with main and sub-categories, What is in each category), a section's Category and auto pictures, Auto from category on one picture, and the Print page with its auto-filled cards.
   - `c45cfg.mjs` and `c45.cjs` (run `npx vite-node c45cfg.mjs`, then `node c45.cjs`; first put a few pictures at `public/library/events|content|brand/zz-sample-*.jpg` and delete them afterwards): Site care → Sites and kits (the list, the New site wizard's four steps, the new site's studio with Live preview, Words to replace, the Publish reminder) and the new site on a computer and an Arabic phone. Shots 290-299.
   - `c44.cjs`: the *Delete or keep?* pop-up (a section's Remove on a computer and a phone, and removing a category that is still used). Shots 280-282.
   - `c41.cjs`: Content → Language check (the list, a filled row, the yellow outlines in the live preview) and the large editor's formatting bar and preview on a computer and a phone (it empties some Arabic and one English in the sample draft first; nothing is saved). Shots 240-244.
   - `c30.cjs`: Content → AI glossary (terms, names from the site, closing lines, Check a text) and the glossary notes in the AI window (the sample AI answer uses another spelling of Booth Production and a never-use word; the sample entries are not saved).
   - `c28cfg.mjs` and `c28.cjs` (run `npx vite-node c28cfg.mjs`, then `node c28.cjs`): breadcrumbs (computer, phone and Arabic, in a page and a modal), the page banner (picture and colour), name labels on the site and the studio cards for all three.
   - `c27cfg.mjs`, `c27.cjs` and `c27s.cjs` (run `npx vite-node c27cfg.mjs`, then `node c27.cjs` and `node c27s.cjs`): the Shop sections and wish list on the site (computer, phone, Arabic, with eight placeholder "Sample product" items) and Content → Shop, a Shop section's settings and Clients → Wish lists; copy its site shots to `extra/p-shop-*.jpg`.
   - `c26cfg.mjs`, `c26.cjs` and `c26s.cjs` (run `npx vite-node c26cfg.mjs`, then `CFG=news-demo.json node c26.cjs` and `c26s.cjs`): the news slider, the News page layout and an article's related posts (computer, phone, Arabic; `FX=wipe` etc. for another effect) and the Blog tab and section settings; copy them to `extra/p-news-*.jpg`.
   - `c25cfg.mjs`, `c25.cjs` and `c25s.cjs` (run `npx vite-node c25cfg.mjs`, then `node c25.cjs` and `node c25s.cjs`): more templates and ready-made modals (the ＋ gallery's topic buttons, ＋ New → Ready-made modal, the nine modals, and the new templates on the site in English and in Arabic on a phone). For Before and after, first put two pictures at `public/library/zz-shots/before.jpg` and `after.jpg` (any pictures; delete them afterwards). Copy its site shots to `extra/p-tpl-*.jpg`.
   - `c23cfg.mjs`, `c23.cjs` and `c23s.cjs` (run `npx vite-node c23cfg.mjs`, then `CFG=media-demo.json node c23.cjs` and `c23s.cjs`): picture and text widths, Image sizes, Video and Services on the site and in the studio; copy its site shots to `extra/p-media-*.jpg`. `c22.cjs`: dropdown lists and area colours (the closed and open list, area colours, the Aa switches, List on the left, phone). `c15.cjs`: Blocks (tab, template picker, one block, save as block, linked place, the ＋ gallery with saved blocks). `c16.cjs`: Building pages faster (＋ between sections, the gallery, Move menu, Edit on page). `c24.cjs`: eyebrows and Arabic for the whole page or modal (the card, eyebrows hidden in Live preview, the Arabic result, Outline, a modal; the sample AI answers with the page's own Arabic, emptied first). `c21.cjs` and `c21p.cjs`: add and delete while you preview (level chips, the bar on the page, + Add section here, Undo; computer and phone). `c17.cjs`: section menu (copy and paste look, earlier versions), Select several, recipes, Undo and Redo, page look. `c18.cjs`: modal builder (sections below a Type 1 modal, its preview, ＋ New modal from a button, attached modal). `c20.cjs`: price offers (New price offer, the Price offer card, Offer settings, the online offer on computer, phone and in Arabic, and the printable offer). `c19.cjs`: Titles and title icons, Captions, a Library item's Caption on the site, a section's icon position, a carousel's own title, and the site with an icon below its title. `c12.cjs`: Team, Clients, Video maker, Post pictures, news scheduling, Library categories,
     Main and Advanced, the trail, Start and What changed. `c13.cjs`: the phone screens. `c14.cjs`: sign-in,
     top bar and one Library picture.
3. From `docs/manual/`, run `python3 prep.py`: it turns the screenshots into `img/*.jpg`, copies the pictures in
   `extra/` (taken during feature work: service pictures, text and icon colours, the client's site) and the
   logo, and makes the phone trio.
4. Edit the text in `content.py` (helpers: `ch`, `sec`, `sub`, `p`, `steps`, `bullets`, `tip`, `warn`, `fig`, `table`, `gloss`).
   Update the edition date in `build.py`.
5. Build: `python3 build.py && node pdf.cjs && python3 pages.py && python3 build.py final && node pdf.cjs`.
   The second pass fills the page numbers in the contents. Copy `manual.pdf` to `docs/admin-manual.pdf`.
