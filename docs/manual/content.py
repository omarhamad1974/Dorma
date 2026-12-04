# -*- coding: utf-8 -*-
"""Content of the illustrated Dorma studio manual. build.py turns this into HTML and then a PDF.
Helpers: ch(title, intro) starts a chapter on a new page; sec(title) a section; p(text); steps([...]);
bullets([...]); tip(text); warn(text); fig(image, caption, legend=[...]); where(path)."""

DOC = []
def ch(title, intro=""): DOC.append(("ch", title, intro))
def sec(title): DOC.append(("sec", title))
def sub(title): DOC.append(("sub", title))
def p(t): DOC.append(("p", t))
def where(t): DOC.append(("where", t))
def steps(items): DOC.append(("steps", items))
def bullets(items): DOC.append(("bullets", items))
def tip(t): DOC.append(("tip", t))
def warn(t): DOC.append(("warn", t))
def fig(img, cap, legend=None, w=100): DOC.append(("fig", img, cap, legend or [], w))
def brk(): DOC.append(("brk",))
def table(rows, head=None): DOC.append(("table", rows, head))
def gloss(items): DOC.append(("gloss", items))

# ------------------------------------------------------------------ QUICK START
ch("Quick start", "The five things you will do every time you work on the site.")
steps([
  "<b>Open the studio.</b> Go to the site address and add <code>#admin</code> at the end, for example <code>omarhamad1974.github.io/Dorma/#admin</code>. Sign in with your editor email and password.",
  "<b>Pick a tab on the left</b> (Content, Design, Library…), then a sub-tab along the top (Pages, Carousels, Blog…).",
  "<b>Make your change.</b> There is no Save button. Every change is saved to the <b>draft</b> by itself, and the top bar says <b>Draft saved</b>.",
  "<b>Check it.</b> Press <b>Live preview</b> to see the draft next to the studio while you work, or <b>Preview draft</b> to look at the whole draft site.",
  "<b>Press Publish.</b> Only now do visitors see your changes. If anything goes wrong, Site care → Backups can put any earlier version back.",
])
fig("03-topbar", "The top bar: the buttons you will use most.", [
  "<b>＋ New…</b> adds a page, section, flow, modal or post from anywhere.",
  "<b>View site</b> goes back to the public site, on the page you came from.",
  "<b>Outline</b> shows the whole site on one screen.",
  "<b>Live preview</b> opens a small window with the draft, updating as you type.",
  "<b>Preview draft</b> shows the whole draft site (visitors don't see it).",
  "<b>Publish</b> makes the draft live. It lights up when the draft differs from the live site.",
])
tip("The golden rule: <b>Draft → Preview → Publish</b>. Nothing you do in the studio reaches visitors until you press Publish (Clients, presentations, Inbox, Social and Team are the exceptions: they save straight away and are never part of the public site).")
warn("Download a backup file every month and before big changes: <b>Site care → Backups → Download backup</b>.")

# ------------------------------------------------------------------ 1 GETTING STARTED
ch("Getting started", "Signing in, finding your way around the studio, and making it comfortable to read.")
sec("Signing in")
fig("01-signin", "The studio sign-in page.", [
  "Type your <b>email</b>.", "Type your <b>password</b>.", "Press <b>Sign in</b>.",
], w=62)
steps([
  "Open the site and add <code>#admin</code> to the address.",
  "Enter your editor email and password, then press <b>Sign in</b>.",
  "The studio opens on the last tab you used.",
])
bullets([
  "Only people on the studio's <b>team</b> can open it. The owner adds people under <b>Team → People</b> (see the chapter Team, roles and change log). If you see <i>This account isn't an editor</i>, ask the owner to add you.",
  "Each person sees only the tabs their <b>role</b> allows. The pictures in this manual show the owner's view, with every tab.",
  "Your name appears at the bottom of the side menu (<b>Signed in as …</b>), with <b>Sign out</b> under it.",
  "When you are signed in, the public site can show a small <b>Studio</b> button in its header that only you can see. Switch it on under <b>Design → Site and titles → Brand and header</b> and press Publish.",
])

sec("The studio at a glance")
fig("02-overview", "The studio screen.", [
  "<b>Side menu</b>: the main tabs (Outline, Content, Clients, Inbox, Design, Blocks, flows and modals, Library, Social, Site care, Team). A yellow number shows unread messages, new presentation opens or edits waiting for approval.",
  "<b>Sub-tabs</b> of the tab you are in.",
  "<b>Status</b>: Draft saved, Saving…, and whether the live site is up to date.",
  "<b>Reading tools</b>: Find, Open all, Close all and text size.",
  "<b>List</b> of items (pages, carousels, posts…): a dropdown row above the editor. Click it to choose another one, or use ‹ › to step through them.",
  "<b>Editor</b> for the selected item, in folding groups.",
])
table([
  ["Outline", "Site outline, Connections"],
  ["Content", "Pages, Carousels, Blog, Import, AI writing, AI glossary, AI archive"],
  ["Clients", "Clients and leads, Presentations"],
  ["Inbox", "Messages, Form settings"],
  ["Design", "Global style, Colours and type, Logo, Animation, Site and titles, Phone bottom menu"],
  ["Blocks, flows and modals", "Blocks, Flows, Modals, Icons"],
  ["Library", "Library, Missing images, Find photos"],
  ["Social", "Create posts, Calendar, Video maker, Post pictures, Saved, Social settings"],
  ["Site care", "Health check, Search and sharing, Backups"],
  ["Team (owner only)", "People, Roles, Change log"],
], head=["Tab", "Sub-tabs"])
tip("Most settings follow one chain: <b>Global style → the item → one slide or one item</b>. Leave a field empty (or set it to <i>Global</i>) to follow the level above. Pick <i>Custom</i> to give one thing its own look.")
p("Every \"pick a type\" choice (section type, ＋ New, background effect, animation, modal type and so on) opens a <b>visual picker</b> with a small drawing or a moving preview of each option.")

sec("Draft, preview and publish")
bullets([
  "Every change saves to the <b>draft</b> on its own. The top bar says <b>Draft saved</b>, and <b>Draft differs from live</b> when you have something to publish.",
  "<b>Preview draft</b> shows the draft site. In Pages it opens the page you have selected. Visitors do not see it.",
  "<b>Publish</b> makes the draft live straight away. Every Publish is kept in <b>Site care → Backups</b> (the last 30 by default).",
  "Made a mistake after publishing? Open <b>Site care → Backups</b>, press <b>Put in draft</b> on an older version, check it, then Publish.",
])

sec("Always knowing where you are")
p("The studio has many settings, so it always shows where you are and how to get back.")
fig("63-trail", "The trail at the top of every screen.", [
  "<b>The house</b> opens <b>Start</b>: search, pinned and recent places, and every area.",
  "<b>Each step is a button.</b> Tap Pages to go back to the top of the tab, a page name to pick another page, a section to go back to it. The highlighted last step is where you are now.",
  "<b>The star</b> pins this place, so it is one tap away on Start.",
  "<b>What changed?</b> appears when the draft differs from the live site.",
])
fig("65-start", "Start: one search for the whole studio, your pinned and recent places, and every area.", w=80)
bullets([
  "Search finds tabs (try <i>font</i>, <i>email</i>, <i>backup</i>), pages, sections by any word in them (English or Arabic), modals, flows and flow items, blog posts and library pictures. Tap a result to go straight there.",
  "Pinned and recent places are kept on this browser only.",
])
fig("64-whatchanged", "What changed: every edit that is not live yet. Tap one to go to it, or press Publish.", w=80)
sub("Edit on page, from the live preview")
p("Open the <b>Live preview</b> (the <b>Preview</b> button on a phone) and tap <b>Edit on page</b> in its bar, then tap any text or picture on the page. A side panel opens with exactly that box (see the chapter <b>Building pages faster</b>). <b>Full editor</b> in the panel opens the usual editor instead.")
p("<b>Full editor</b> (and the header, menu and footer, which have no side panel) opens the editor for what you tapped, with the matching box blinking yellow. Start also has <b>Edit on page</b>.")

sec("On a phone")
fig("p-phone-trio", "On a phone: one editor at a time with Done (left), More (middle) and Start (right).", w=100)
bullets([
  "<b>Bottom bar, in thumb reach:</b> <b>Outline, Content, Design, Library</b> and <b>More</b>. More holds Clients, Inbox, Blocks, flows and modals, Social, Site care, Team, ＋ New, Start and search, View site, Preview draft, the light or dark studio and Sign out.",
  "<b>One editor at a time:</b> when you open a section, slide or item, it fills the screen and everything else hides. Tap <b>Done</b> (bottom left) when you finish and you go back to where you were.",
  "<b>Up to …</b> (bottom left, when no editor is open) goes up one level: from an item back to its list, from a section back to the page.",
  "<b>Tap the dots, then drag:</b> on a phone or tablet nothing moves while you scroll. Tap the dots on the left of the section, slide, item, page or category you want to move: it lights up with <i>Ready to move</i>, and only then can you drag it by the dots. Tap anywhere else (or the dots again) to stop. With a mouse you can drag straight away.",
  "<b>Save and publish status</b> is always at the bottom: <i>Saving…</i>, <i>Live is up to date</i> or <i>3 changes not live · Publish</i>. Tap it to see what changed.",
  "<b>Start opens first</b> when you open the studio on a phone, so you can search or pick a recent place.",
])
fig("p-drag-ready", "On a phone: the first section was tapped, so it is ready to move; the others stay put while you scroll.", w=45)
tip("Prefer to see the whole list, or skip Start? Switch <b>One editor at a time</b> or <b>Open the Start screen first</b> off under <b>More → On this phone</b>.")

sec("Live preview while you edit")
fig("04-livepreview", "Live preview docked beside the studio.", [
  "<b>Computer or phone width</b>.",
  "<b>Follow what I edit</b>: on, the preview jumps to what you are editing; off, it stays put and you can click around like a visitor.",
  "<b>Reload</b> the preview from scratch.",
  "<b>Dock</b> beside the studio (screens 1200 px and wider) or float it again.",
  "<b>Minimise</b> to just its bar (or double-click the bar).",
  "<b>Close</b> the preview.",
])
steps([
  "Press <b>Live preview</b> in the top bar. A small window opens with the <b>draft</b> site.",
  "Edit as usual. About half a second after each change the window updates.",
  "Drag the bar to move it, drag the bottom-right corner to resize it, or dock it on the right and drag its left edge to change the width.",
])
bullets([
  "It follows what you edit: in Pages it shows the selected page and jumps to a section when you click that section's editor; in Carousels it shows the carousel's page; in Blog the selected post; in Modals it opens the selected modal.",
  "On a phone, a <b>Preview</b> button at the bottom right opens it as a sheet from the bottom.",
  "Its place, size and settings are remembered on this browser only. While it is closed or minimised it does nothing, so the studio stays fast.",
])

sec("Find, folding groups and text size")
p("Next to the sub-tab names there is a small toolbar. It only changes how the studio looks for you, in this browser. Visitors never see it.")
fig("05-find", "Find (or press the / key) searches the groups and settings on the tab.", w=80)
bullets([
  "<b>Groups fold open and closed.</b> Every box with a title is a group. Tap its title or arrow. The studio remembers each choice. Groups most people seldom use start closed.",
  "<b>Open all / Close all</b> open or close every group on the tab.",
  "<b>Main and Advanced settings:</b> the settings you change most are shown first. The ones most people seldom touch (phone sizes, delays, fonts, blur, strengths…) sit in a closed line at the end of the group called <b>Advanced · N settings</b>. Rarely used groups of a tab sit in a closed <b>Advanced groups</b> box at the bottom.",
  "<b>Find</b> (or press <b>/</b>) lists the groups so you can jump to one, and searches setting names, items and groups as you type. Pick a result and the studio opens it, scrolls to it and makes it blink once.",
  "<b>Colour bands:</b> groups alternate in tone with a coloured edge (blue, yellow, magenta, cyan), and the item you have open has a highlighted border.",
  "<b>Long lists page:</b> the lists of pages, modals, flows, posts… show 12 at a time when opened, with a filter box once there are more than 8. The Library shows 48 pictures per page. <b>Show all</b> shows everything.",
])
fig("62-advanced", "Main settings first, the rest in a closed Advanced line.", [
  "<b>Advanced · 7 settings: …</b> Tap it to open the rarer settings of this group.",
  "The <b>Advanced</b> button in the toolbar opens every Advanced box on every tab (remembered on this browser). Tap it again to close them.",
])
tip("<b>Find</b> also finds settings inside closed Advanced boxes, and opens them for you.")
fig("06-textsize", "Studio text size: from 90% up to 200%.", w=62)
steps([
  "Press <b>A+</b> to make all studio text bigger, or <b>A−</b> to make it smaller.",
  "Or tap <b>Aa</b> and pick a size from the list (Small 90% to Huge 200%).",
])
tip("Text size and <b>Dark mode / Light mode</b> (bottom of the side menu) are saved on this browser only. They never change the public site.")

sec("Dropdown lists and area colours")
p("The lists of pages, carousels, posts, blocks, flows, modals, clients and presentations open as a <b>dropdown</b> above the editor, so the editor uses the full width and you never scroll past a long list.")
fig("140-list-dropdown", "Pages, with the page list closed into one row.", [
  "<b>The row</b> shows the page you are editing, its kind and where it is in the list (<i>1 of 20</i>). Click it to open the list.",
  "<b>‹ ›</b> step to the previous or next page without opening the list.",
  "<b>The coloured stripe</b> along the top of the studio, the tab and the group edges show which area you are in: here Content, in blue.",
])
fig("141-list-open", "The list open, with its filter box.", [
  "<b>Type to filter.</b> Press Enter to open the first match, or the arrow keys to move down the list. Esc or a click anywhere else closes it.",
])
bullets([
  "<b>＋ New page</b> (New flow, New modal…) is at the bottom of the open list.",
  "Everything else works as before: reorder, hide, duplicate and delete sections, Find, folding groups and the drag dots.",
  "On a phone the list is the same row; it opens over the editor.",
])
fig("142-area-blocks", "Each area has its own colour: Blocks, flows and modals in green.", w=90)
table([
  ["Outline", "Slate"], ["Content", "Blue"], ["Clients", "Teal"], ["Inbox", "Orange"], ["Design", "Violet"],
  ["Blocks, flows and modals", "Green"], ["Library", "Yellow"], ["Social", "Pink"], ["Site care", "Cyan"], ["Team", "Bronze"],
], head=["Area", "Colour"])
fig("144-look-switches", "Tap Aa in the toolbar: how lists show, and the area colours.", w=62)
steps([
  "Tap <b>Aa</b> in the small toolbar next to the sub-tabs.",
  "Under <b>Lists of pages, modals, flows, blocks…</b> pick <b>Dropdown</b> or <b>List on the left</b> (the old list beside the editor, on computer screens; phones always use the dropdown).",
  "Under <b>Colour for each studio area</b> pick <b>On</b> or <b>Off</b> (one accent colour everywhere).",
])
fig("146-side-list", "List on the left, if you prefer it.", w=90)
tip("Both choices are saved on this browser only, like the text size. The colours work in the light and the dark studio.")

# ------------------------------------------------------------------ 2 OUTLINE

sec("Info icons and text sizes")
p("Long descriptions no longer fill the screen. Each one now sits behind a small <b>i</b>, next to the group title or the setting's name. The sizes of the words tell you what you are looking at: <b>group titles</b> are the biggest, then <b>item names</b> (a section, a slide), then the small capitals of each <b>setting</b>, and the <b>details</b> are smallest.")
fig("220-info-field", "Tap the i next to a setting.", [
  "<b>The i</b> next to the setting's name. Tap it (or click it) to read what the setting does.",
  "<b>Changes:</b> says exactly what this setting affects: here <i>only this page</i>. On Global style it says <i>the whole site</i>; in a section, <i>only this section</i>; in a flow, <i>this flow everywhere it is used</i>; on a saved block, <i>every linked copy</i>.",
])
fig("221-info-tab", "At the top of a tab: the first words of the description, and the rest behind the i.", w=80)
fig("222-info-section", "Inside a section, the i says the change stays in this section.", w=90)
bullets([
  "A long note in brackets after a setting's name (for example <i>Hide the breadcrumbs in this modal (Design → Site and titles → Breadcrumbs sets them for all)</i>) moves behind an i too, so the name stays short.",
  "Short hints (a few words) stay as they are, under the box.",
  "Tap the i again, press <b>Esc</b> or tap anywhere else to close it.",
])
fig("224-aa-descriptions", "Tap Aa in the toolbar: Long descriptions.", w=62)
tip("Prefer to read everything at once? Tap <b>Aa → Long descriptions → Shown in full</b>. Every description is written out again under its setting, on this browser only.")

ch("Outline and Connections", "The whole site on one screen, and a map of what opens what.")
sec("Site outline")
where("Outline → Site outline (or the Outline button in the top bar)")
fig("07-outline", "Every page in menu order, with its sections in the order visitors see them.", [
  "<b>Open all / Close all</b> pages.",
  "<b>Drag the dots</b> (or use the arrows) to reorder pages and sections. Page order is also the menu order.",
  "<b>In menu / Not in menu</b> for pages; <b>Shown / Hidden</b> for sections.",
  "<b>Jump to design</b> opens that page or section in Content → Pages (hero carousels open in Carousels).",
  "<b>＋ Add section</b> opens the visual picker and adds the section at the end of the page.",
])
bullets([
  "The line at the top counts pages, pages in the menu, sections and hidden sections.",
  "The <b>eye</b> previews a page, the <b>two squares</b> duplicate it (the copy gets its own address and stays out of the menu), the <b>cross</b> removes it. The home page can't be removed.",
  "Drag a section onto another open page to move it there. Duplicate puts a copy right below.",
  "<b>＋ Add page</b> at the bottom adds a page from a template (Page, Service page, Catalog page, Article page) or a <b>page starter</b> made of ready blocks (Portfolio, About, Services, Questions, Landing page).",
  "<b>Not live yet</b> marks pages and sections that are in the draft but not published.",
])
tip("Removing asks first, and tells you if any buttons link to that page or section. After any change in Outline, an <b>Undo</b> button appears at the top.")
sec("Connections: what opens what")
where("Outline → Connections")
fig("08-connections", "Every menu link, button, card and flow item, and what it opens.", [
  "<b>What opens what</b>: grouped by page, then modals, then flows.",
  "<b>What opens this</b>: pick a page, modal, flow or post and see everything that opens it.",
  "<b>Problems</b>: links that lead nowhere, buttons with nothing chosen, odd web addresses, and things nothing opens.",
  "<b>Search</b> by any word: a button label, a page or modal name, a flow.",
  "<b>Open</b> goes to the thing it leads to. <b>Edit here</b> opens the button or item itself.",
])
fig("08b-problems", "The Problems view. Here: blog posts that no button opens.")
bullets([
  "When a section shows a flow, that flow's items are listed right under it, so you can follow a chain like <i>Home → hero carousel → flow → Printing button → Printing modal</i>.",
  "Hidden sections and items are still listed, marked <i>hidden</i>.",
])

# ------------------------------------------------------------------ 3 PAGES
ch("Pages and sections", "Each page is a stack of sections. Add, reorder, hide, duplicate and fill them in.")
where("Content → Pages")
sec("Pages")
steps([
  "Pick a page in the dropdown above the editor (or press <b>New page</b> at the bottom of the open list).",
  "In <b>Page</b>, set its <b>address</b> (lowercase letters, numbers and hyphens), its <b>title</b> in English and Arabic, its <b>layout</b> (Cinematic, Index, Console) and <b>Show in menu</b>.",
  "<b>Header on this page</b> lets one page have its own header colours.",
  "Press <b>Preview page</b> to see it.",
])
sec("Sections")
fig("09-sections", "The section list of a page.", [
  "<b>Drag the dots</b> to reorder (or tap the dots and press the arrow keys).",
  "<b>Shown / Hidden</b>: hidden sections stay saved but visitors don't see them.",
  "<b>Duplicate</b> the section.",
  "<b>Section menu</b> (three dots): move up, down, to the top or bottom, or to another page or modal; copy and paste a look; earlier versions.",
  "<b>Remove</b> the section.",
  "Click the <b>name</b> to open the section and edit it.",
])
steps([
  "Point between two sections (on a phone, tap the small <b>＋</b>) and press <b>＋ Add here</b>. At the end of the list, press <b>＋ Add a section or block</b>.",
  "Pick a ready-made template, one of your saved blocks or a plain section type. It goes in at exactly that spot and opens.",
  "Fill in the text, pictures and buttons. The live preview jumps to the new section.",
])
fig("11-typepicker", "The gallery behind every ＋: saved blocks, ready-made templates and plain sections, each with a small drawing.")
p("<b>Section types:</b> Hero, Hero carousel, Banner, Chapters, Numbers, About, Clients, Card grid, Accordion, Timeline, Flow strip, Wide banner, Division, Call to action, Feature list, Testimonials, Quote request form, Contact form, Catalog, Blog posts, Text article, Image (one picture), Video (YouTube), Services, Logo.")
sec("Inside a section")
fig("10-section-open", "An open section: English on the left, Arabic on the right.", [
  "The <b>open section</b>. Click its bar again to close it.",
  "The <b>AI</b> button beside a text box (see the chapter Write with AI).",
])
bullets([
  "All text, pictures and buttons, and what each button does: <b>open a modal</b>, <b>go to a page</b> (and a section on it), <b>open a post or article</b>, <b>go to a slide</b>, or <b>open a link</b>.",
  "An empty button label hides the button.",
  "Pictures are picked from the Library with <b>Change from library</b> (see the Library chapter).",
])
sec("More options")
fig("13-moreoptions", "More options: label, flow, background effect, look and animation.", ["Open <b>More options</b> under the section's own settings."])
bullets([
  "<b>Label</b>: a name so any button can jump to this section (its link is <code>#page/label</code>).",
  "<b>Flow under this section</b>: any flow, as a row, tabs or reveal panels.",
  "<b>Background effect</b>: an animated drawing behind the section (it only runs while the section is on screen), with its colours, strength, speed and a veil so text stays readable.",
  "<b>Look</b> (spacing, width, background, title font and colours) and <b>Animation</b> (entrance, exit, picture reveal).",
])

sec("Icon, text, logo and button")
fig("12-extras", "Icon, text, logo and button: the extras every section has.", ["Open <b>Icon, text, logo and button</b>."])
bullets([
  "<b>Icon by the title</b>: pick an icon, then Before, After, Above or Below the title, its size (1 = as tall as the title), colour and animation (Pop in, Spin in, Draw its lines, Rise, Float, Pulse, Glow, Swing). On Arabic pages \"before\" is on the right.",
  "Cards, accordion rows, chapters, linked items, catalog items and slides each have their own <b>Icon by the title</b>, <b>Icon position</b>, <b>Icon size</b>, <b>Icon size on phones</b> and <b>Icon colour</b> (open the item). Empty follows the section, then Global style.",
  "<b>Icons and pictures on the items</b>: <b>Item icon size</b> (and on phones) for every item in the section at once.",
  "<b>Hide parts</b>: Hide the subtitle, Hide the title, Hide the text. Hidden text stays saved, so switching it off brings it back.",
  "<b>Logo in this section</b>: any logo version, its <b>height</b> and <b>height on phones</b>, its <b>Place</b> (above or below the content, or pinned to the top-left, top-right, bottom-left or bottom-right corner of the section), its alignment (start, centre or end), <b>Move sideways</b> and <b>Move up or down</b> in px for fine tuning, the distance from the corner when pinned (Advanced), an entrance, a movement that keeps going, a delay and an optional click action. On Arabic pages left and right mirror.",
  "<b>Button (call to action)</b>: optional line above it, size (Small to Extra large), style (Site button, Solid accent, Outline, Glowing ring, Text with an arrow), place, alignment, entrance, movement and delay.",
  "<b>Heading style and cards</b>: Gradient, Shimmer, Glow, Outline letters, Marker highlight, Underline draws in, CMYK print offset; how the heading arrives; and what cards do under the pointer (Lift, Glow, 3D tilt, Picture zooms, Accent border, Light sweeps across).",
])
fig("113-section-icon", "A section's icon: position and size. <b>Global (…)</b> follows Design → Global style → Titles and title icons.", [
  "<b>Position</b>: Global, Before, After, Above or Below the title.",
  "<b>Size compared with the title</b>: empty follows the global size."], w=85)
tip("The icon's size, position and colour for the whole site are under <b>Design → Global style → Titles and title icons</b>; heading styles, icon animation and card hover under <b>Headings, icons and cards</b>. Carousels have the same options under <b>Content → Carousels → Icon, logo, button and title style</b>.")
sec("A picture on each service")
where("Content → Pages → a Division section (the service lists) → open an item")
fig("p-svc-item", "A linked item (one service) with its picture, place, size and colour filter.", w=80)
steps([
  "Open the item and go to <b>Picture (optional)</b>. Press <b>Change from library</b> and pick a picture.",
  "Choose the <b>Picture place</b>: <b>Under the title</b> (the default: the picture sits between the service's name and its short line), After the text (beside it), Before the text, Under the text, or Behind the whole item (as a background).",
  "Set the <b>Picture size in px</b> (its width, or the item's height when it is behind), and a size for phones.",
])
bullets([
  "Behind the item, a <b>dark shade</b> keeps the text readable (0 = none, 0.95 = almost black) and the text turns white.",
  "<b>Colour filter over the picture</b>: the Dorma presets or your own colour or gradient. <i>As set in the Library</i> keeps the picture's own filter.",
  "<b>Hide on the site</b> keeps the picture chosen but hides it; <b>Remove image</b> takes it off. On Arabic pages the picture and shade mirror to the other side.",
  "The Division section sets the default place, size, phone size and shade for all its items; the site-wide defaults are in <b>Design → Global style → Headings, icons and cards</b>.",
])
fig("p-svc-site", "Service pictures on the site.", w=90)
p("Every service in the Agency, Print & Production and Production lists has its own icon by its name and a picture under its name, and opens its own page (the service page with its sub-services and a quote form). Change any of them by opening the service in its list: <b>Icon by the title</b>, <b>Picture (optional)</b> and <b>Action</b> (Open a page → the service page).")
fig("p-svc-title", "Services with an icon and a picture under the title (English and Arabic).", w=95)
table([["Creative & Design","Idea"],["Photography, Video & Music","Camera"],["Digital Marketing & Social Media","Marketing (new)"],["Websites & Mobile Apps","Screen"],["Event & Activation Logistics, Events Management","Events (new)"],
  ["Printing & Finishing","Print"],["Giveaways","Gift"],["Packaging","Packaging"],["Signage & Displays","Signage"],["In-Store Branding","Store"],["Booth Production","Booth"],["Custom Fabrication","Fabrication"],["Event & Activation Accessories","Roll-up stand (new)"],["Production (category)","Production (new)"]],
  head=["Service","Icon"])
sec("Image and Logo sections")
bullets([
  "<b>Photo only</b>: one Library picture with a <b>mask</b> (Rounded, Pill, Arch, Circle, Hexagon, Diamond, Slanted bottom, Cut corners, Leaf, Soft blob, Frame, fades, Soft oval, Wave, Diagonal stripes, Halftone dots, or <b>Inside a word</b>, where the photo shows through big letters), opacity, height, width, alignment, Fill or Show the whole photo, blur, black and white, slow zoom, movement with the scroll, its own colour filter and an optional caption.",
  "<b>Logo</b>: the logo on its own, any version and height (and height on phones), aligned start, centre or end, nudged sideways or up and down in px, with an entrance, a movement and an optional click action.",
])

sec("Breadcrumbs")
where("Design → Site and titles → Breadcrumbs · Pages → a page · Modals → a modal")
p("A small trail under the header shows visitors where they are: <b>Home › Print &amp; Production › Printing &amp; Finishing</b>. In a modal it ends with the modal: <b>Home › Agency › Creative &amp; Design</b>. Each step is a link; in a modal, the page link closes the modal first. Arabic pages show the trail right to left, with the Arabic names.")
fig("200-desk-crumbs-hero", "Breadcrumbs under the header, over a hero.", w=95)
fig("208-studio-crumbs", "Design → Site and titles → Breadcrumbs.", [
  "<b>Show breadcrumbs on the pages</b> and <b>in modals</b>: the switches for the whole site.",
  "<b>Also on the home page</b>: off by default (there the trail would only say Home).",
  "<b>End with the name of the page or modal you are on</b>.",
  "<b>Name of the first link</b> in English and Arabic, and the mark <b>between the links</b> (chevron, slash, dot or arrow).",
], w=70)
bullets([
  "<b>Parent page in the breadcrumbs</b> (Pages → a page): put a page under another one, for example Printing &amp; Finishing under Print &amp; Production. Blog posts sit under the News page by themselves.",
  "<b>Hide the breadcrumbs on this page</b> (Pages → a page) and <b>Hide the breadcrumbs in this modal</b> (Modals → a modal) switch them off for one place.",
])
fig("203-phone-ar-modal-crumbs", "A modal on a phone in Arabic: the trail reads right to left.", w=45)
sec("A banner instead of the hero")
where("Content → Pages → a page → Top of the page")
p("A page can start with the full <b>Hero</b>, with a shorter <b>Banner</b>, or with nothing special. A banner is a band with a picture or a plain colour, a title, an optional subtitle and button, and its own height.")
steps([
  "Open the page and pick <b>Top of the page → Banner</b>. A banner is added at the top with the hero's words and picture, and the hero is <b>hidden, not deleted</b>.",
  "Open the banner (the first section) and set its <b>title</b>, <b>subtitle</b>, <b>button</b>, <b>background picture</b> (or leave it empty for a <b>background colour</b>), <b>text colour</b>, <b>darken the picture</b>, <b>height</b> (small, medium, large, or an exact height in px) and <b>align the words</b>.",
  "To go back, pick <b>Top of the page → Hero</b>: the same hero comes back and the banner is hidden. <b>Nothing</b> hides both.",
])
fig("201-desk-banner-picture", "A banner with a picture, a subtitle and a button.", w=95)
fig("202-desk-banner-colour", "A small banner in a plain colour (Dorma blue).", w=95)
tip("The banner is also a section in the ＋ gallery (Banner), so you can add one anywhere. In a light colour, the header and breadcrumbs over it turn dark by themselves.")
sec("Name labels: find anything on the site")
where("Site care → Health check, or Design → Site and titles → Name labels on the site")
p("A help for finding things. Switch on <b>Show name labels on the site</b>: the live site shows a small tag on every <b>section</b>, saved <b>block</b>, <b>flow</b> and <b>modal</b>, and a bar at the bottom with the <b>page</b>. Tap a tag and the studio opens on that thing, with the section already open.")
fig("204-desk-labels", "Name labels on the site: sections (yellow), flows (blue), the page bar at the bottom.", w=95)
fig("206-desk-labels-modal", "In a modal: the modal's own tag (pink) and the breadcrumbs.", w=80)
bullets([
  "<b>Only you see them</b>: they show only on the browser where you switched them on, and only while you are signed in. Visitors never see them, and nothing is published.",
  "<b>Hide names</b> in the bar at the bottom turns them off again.",
  "Each tag shows the <b>kind</b> (the section type, Carousel, Block, Flow, Modal, Page), the <b>name it is saved with in the studio</b> (the same name as in the studio's lists and in Outline) and, in small grey letters, its <b>saved id</b> (for example <i>h-about</i>).",
  "<b>Tap a tag</b> and the studio opens on that thing, ready to rename: the cursor is already in its <b>Name in the studio</b> box (for a page or post, its title), which glows for a moment. Change the name, or go on to edit or change anything else there.",
])
fig("207-desk-label-opened", "After tapping a section's tag: the section is open and its name box is ready.", w=95)
p("Every section and carousel now has a <b>Name in the studio</b> box at the top of its settings. Only editors see this name: in the studio's lists, in Outline and on the name labels. Leave it empty to use the section's title (shown in grey in the box). Flows, modals and saved blocks already had their own name.")
fig("223-section-name", "A section's Name in the studio, at the top of its settings.", w=90)
fig("209-studio-labels", "The switch in the studio.", w=70)

# ------------------------------------------------------------------ 4 CAROUSELS
ch("Carousels and slides", "The big picture carousels at the top of pages. Each slide tells its own story.")
where("Content → Carousels")
fig("14b-slide", "A carousel's slides. Open a slide to edit its picture, texts, flow and timing.")
steps([
  "Pick the carousel in the dropdown above the editor (it shows the page it is on).",
  "Open a slide by clicking its name. Drag to reorder, or use the duplicate and hide buttons on its bar.",
  "Set the <b>background image</b>, <b>eyebrow</b>, <b>title</b> and <b>short paragraph</b> in English and Arabic.",
  "Choose <b>this slide's flow</b> (the buttons under the text). Empty uses the carousel's default.",
])
bullets([
  "<b>Seconds on screen has no maximum</b>, so a slide can act like a page. Or turn on <b>Stay on this slide until the visitor moves on</b>.",
  "<b>Move to next slide automatically</b> can be turned off per carousel.",
  "Each slide can have its own colours, title font, size and weight, and image filter (set <i>This slide's colours, title and filter</i> to Custom), and its own timing. The carousel has the same under <i>Colours, title and filter for this carousel</i>.",
  "Default timing: title at 0 s, paragraph at 0.5 s, flow at 1.5 s, flow items 0.2 s apart (<b>Gap between flow items</b>).",
  "Transition, seconds per slide, slow zoom and slide colours for every carousel are under <b>Design → Global style → Every carousel and slide</b>. The title's font, size, weight and colour for every carousel are in <b>Titles and title icons</b>.",
])
fig("114-carousel-title", "A carousel's own title font and weight (Colours, title and filter → Custom).", ["<b>Title font</b>", "<b>Title weight</b>"], w=85)
fig("14-carousels", "Image filter for every carousel, with Dorma presets.")
tip("Flows never move slides. Each slide tells its own story. <b>Replay the flow animation on every slide</b> replays it even when slides share a flow.")

# ------------------------------------------------------------------ 5 FLOWS MODALS ICONS
ch("Blocks", "Parts of a page you make once from a template and use on any page: photo grids, cards, picture and text, questions and more.")
where("Blocks, flows and modals → Blocks")
p("A <b>block</b> is a ready-made part of a page. You never start from an empty box: every block starts from a <b>template</b> with sample words and a sensible look, and you change the words and pictures. Save it once, then place it on as many pages (or modals) as you like.")
fig("80-blocks-templates", "The Blocks tab and the template picker, with a drawing of each template.")
sec("Start a block from a template")
steps([
  "Open <b>Blocks, flows and modals → Blocks</b> and press <b>＋ New block from a template…</b> (or use <b>＋ New… → Block</b> in the top bar).",
  "Pick a template. Search the list if you know the name.",
  "Give the block a <b>name</b> (only the team sees it), a <b>group</b> and an optional <b>note</b>.",
  "Under <b>Content and look</b>, change the words in English and Arabic, the pictures and the look. <b>Icon, text, logo and button</b> and the heading styles work as on any section.",
  "Press <b>Show in Live preview</b> to see the block on its own, exactly as visitors will. Switch the preview to phone width to check phones.",
])
table([
  ["Photos", "Photo grid with filters, Masonry photo wall, Mosaic (one big photo)"],
  ["Cards and lists", "Three cards, Four cards with icons, Picture cards (text over the picture), Cards with filter buttons, Feature list"],
  ["Picture and text", "Picture left, text right; Text left, picture right; Large picture with a short text; Text article; One photo (mask and filter)"],
  ["Questions", "Questions and answers; Questions in two columns, with search; Accordion with pictures"],
  ["People and logos", "Team, Logo wall, Scrolling logos, Testimonials"],
  ["Numbers and steps", "Steps (how it works), Steps as cards, Numbers band"],
  ["Calls to action", "Heading and button, Logo (size and position), Contact form"],
], head=["Group", "Templates"])
fig("81-block", "One block: preview, where it is used, and placing it.", [
  "<b>Show in Live preview</b>.", "<b>Place linked</b> on the page or modal chosen beside it.", "<b>Place a copy</b> instead.",
])
sec("Linked or copy")
bullets([
  "<b>Linked</b>: the page shows the saved block. Edit the block once and every linked place changes. Each place keeps its own <b>Shown / Hidden</b> switch and its own label (anchor).",
  "<b>Copy</b>: the page gets its own copy. Changing it later does not change the block or other pages.",
  "<b>Used on</b> lists every page and modal that shows the block, with an <b>Open</b> button for each.",
  "<b>Duplicate</b> makes a second block to change on its own. <b>Delete</b> asks first; every linked place is turned into a copy, so no page loses its content.",
])
sec("Save any section as a block")
fig("82-saveblock", "Any section on a page can become a block.", [
  "<b>Save as block</b>: keeps the section here and saves a copy as a new block.",
  "<b>Save and link here</b>: saves it as a block and this place now shows the block, linked.",
])
fig("83-linked", "A linked place on a page.", [
  "<b>Edit the block</b> opens it in the Blocks tab.", "<b>Unlink: make it a copy here</b> turns this place into an ordinary section.",
])
sec("Add a block to a page")
fig("84-addrow", "Press ＋ between two sections (or ＋ Add a section or block at the end). Your saved blocks are at the top of the gallery.", [
  "<b>My saved blocks</b> shows only your blocks.", "<b>Linked</b> places the block itself,", "<b>Copy</b> gives this page its own copy.",
])
p("Ready-made templates are in the same gallery: a pick adds a new section from that template, right there.")
tip("Starting a whole page? <b>＋ New… → Page</b> has <b>page starters</b>: Portfolio, About, Services, Questions, Landing, Event, Contact and Team page. Each comes with a hero and ready blocks to fill in.")
sec("What the new sections can do")
bullets([
  "<b>Photo grid</b>: fills itself from Library categories (new uploads appear on their own, newest first) or from photos you pick. <b>Filter buttons</b> by Library category or tag, with an <b>All</b> button. Grid, Masonry or Mosaic, columns on computers and phones, gap, picture shape, captions, and <b>click to enlarge</b> with arrows, swipe and the Esc key.",
  "<b>Cards</b>: 2 to 6 columns, Plain, Boxed, Picture behind or Outline, picture or icon on top, a button per card or the whole card clickable, optional filter buttons from each card's tag.",
  "<b>Picture and text</b>: picture left or right (mirrored on Arabic pages), how much space the picture takes, bullet points and a button.",
  "<b>Questions and answers</b>: one or two columns, first open or all closed, one or many open at a time, an optional search box. Answers are written for search engines too (FAQ data) unless you switch it off.",
  "<b>Team</b>, <b>Logo wall</b> (grid or scrolling, grey until hovered), <b>Steps</b> (line or cards) and <b>Numbers band</b>.",
  "Every item has <b>Hide</b> and <b>Duplicate</b>; every section has the usual look, animation and timing settings, and follows <b>Global style</b>.",
])
fig("p-blocks-grid", "A photo grid on the site, filtered to one Library category.", w=90)
fig("p-blocks-lightbox", "Click a photo to enlarge it. Arrows, swipe or the keyboard move between photos.", w=90)
fig("p-blocks-phone-ar", "The same grid on a phone, in Arabic: filters and columns follow the right-to-left layout.", w=40)
warn("Team roles: blocks belong to the area <b>Blocks, flows, modals and icons</b>. Someone with only <b>Text and pictures</b> rights can still change the words and pictures inside a block.")

ch("Images, videos and services", "Picture and text widths, an Image section with sizes, YouTube videos and a Services block you can place anywhere.")
where("Content → Pages → a page → Sections, or ＋ between two sections")
sec("How wide the picture is next to the text")
p("Sections with a picture beside the text (<b>Image and text</b>, <b>Chapters</b>, <b>Division</b> and <b>About</b>) have <b>Picture and text widths</b>. Pick how much of the row the picture takes: <b>1/3</b>, <b>2/5</b>, <b>half</b>, <b>3/5</b> or <b>2/3</b>. Chapters, Division and About also have <b>As designed</b>, the look they had before.")
bullets([
  "On phones the picture and the text always stack, one above the other, whatever you pick.",
  "On tablets a 1/3 picture becomes 2/5 so it does not get too thin.",
  "On Arabic pages the row mirrors on its own: the picture side follows the reading direction.",
])
fig("154-split-setting", "Image and text: Picture and text widths, under Picture side.")
fig("p-media-third", "On the site: the picture takes a third of the row, the text two thirds.", w=90)
sec("Image section (one picture, any size)")
p("The section called <b>Image</b> (it was called Photo only) shows one Library picture on its own. Add it anywhere with ＋ and pick <b>Image, medium</b>, <b>Image, small</b>, <b>Image, full width</b> or <b>Image, page width</b>.")
bullets([
  "<b>Size</b>: Small (a third of the page), Medium (half), Large (two thirds), Page width, or Full (edge to edge of the screen).",
  "<b>Full width on phones</b> (on by default): small and medium pictures fill the phone's width, so they stay easy to see.",
  "<b>On click</b> (optional): the picture opens a page, a modal or a link.",
  "Everything it had before still works: height and shape, masks, align, fit, opacity, blur, black and white, slow zoom, parallax, colour filter and caption.",
])
fig("156-image-size", "An Image section's settings: Size, Full width on phones and On click.")
sec("Video section, from YouTube")
p("Press ＋ where you want it and pick <b>YouTube video</b>, <b>YouTube video with a heading</b> or <b>YouTube Short (tall)</b>. Then paste the video's address from YouTube into <b>YouTube link</b>: the address bar, the Share link (youtu.be/…), a Shorts link or even the whole Embed code all work. A time in the link (…?t=90) becomes the start time.")
bullets([
  "<b>Size</b> and <b>Align</b> as for pictures: small, medium, large, page width or full. The video never gets taller than the screen.",
  "<b>Shape</b>: Wide 16:9 (most videos), Classic 4:3, Square, Tall 9:16 for Shorts, or Cinema 21:9.",
  "<b>Cover picture</b>: what shows before it plays. Leave it empty to use YouTube's own picture, or pick one from the Library.",
  "<b>Words on the play button</b>, <b>Start at (seconds)</b>, <b>Start with the sound off</b>, <b>Play again when it ends</b>, <b>Rounded corners</b>, an optional heading, short paragraph and caption, in English and Arabic.",
  "Fast and private: the page shows only the cover and a play button. YouTube's player loads when the visitor presses play, from youtube-nocookie.com (YouTube's privacy mode, no tracking cookies before playing). It is free, with no account or key.",
  "A section with no link, or with a link that is not a YouTube video, shows a note in the studio preview and nothing to visitors.",
])
fig("150-gallery-video", "The ＋ gallery: type video to find the three video starts.")
fig("153-video-settings", "A Video section: YouTube link, heading in English and Arabic, Size, Align and Shape.")
fig("p-media-video", "On the site: the cover and play button. Pressing play starts the video in place.", w=90)
sec("Services block")
p("<b>Services</b> shows your service groups (Dorma Agency, Print & Production) with their services. Each service opens its own page; each group has a <b>More</b> button that opens the group's modal. The ready-made starts are already filled with Dorma's services in English and Arabic.")
steps([
  "Press ＋ where you want it and type <b>services</b>. Pick <b>Services: two columns</b>, <b>Services as cards</b> or <b>Services: one big tile per group</b>.",
  "To use the same list on many pages, save it once as a block (<b>Save and link here</b>), then add it from <b>My saved blocks</b> anywhere else. Change a service once and every page changes.",
  "Under <b>Groups</b>, change a group's name, short line, icon, picture and button. Under each group's <b>Services</b>, change the names, short lines, icons, pictures and what each one opens.",
  "Tick <b>Sub-service</b> on a service to show it under the one above it (for example Signage, Booths and Giveaways under Production).",
])
bullets([
  "<b>Layout</b>: <b>Columns</b> (one panel per group, services as rows with arrows), <b>Cards</b> (a heading per group, a card per service, sub-services as small links on their card) or <b>Group tiles</b> (one tall picture tile per group with its services; the tile opens the group's More).",
  "<b>Show each service's short line</b>, <b>Show icons</b>, <b>Show pictures</b> switch those parts on or off for the whole section.",
  "Hide a group or a service with its eye button. Arabic pages mirror the layout and the arrows.",
])
fig("151-gallery-services", "The three ready-made Services starts in the ＋ gallery.")
fig("155-services-settings", "A Services section: layout, what to show, and the groups with their services.")
fig("p-media-services", "Services in columns on the site.", w=90)
fig("p-media-services-ar", "The same block on a phone, in Arabic.", w=40)
fig("p-media-tiles", "Group tiles with pictures.", w=90)
tip("All of these show in <b>Live preview</b> and in the <b>Outline</b> like any other section, and can be saved as blocks.")

ch("More templates and ready-made modals", "Sixty-one ready-made sections in English and Arabic, sorted by topic, and nine whole pop-ups you make in one tap.")
where("＋ between two sections (pages and modals), Blocks, flows and modals → Blocks and Modals, and ＋ New in the top bar")
sec("Find a template by topic")
p("The ＋ gallery now has a second row of small buttons under <b>All</b>, <b>Ready-made</b>, <b>Recipes</b> and <b>Plain sections</b>. Each is a topic: press <b>Offers and packages</b> and only those show; press <b>Every topic</b> to see them all again. Typing in the search box still works on top of the topic.")
fig("180-gallery-topics", "The ＋ gallery with the topic buttons (1). Every template has its own small drawing.")
fig("181-gallery-offers", "The topic Offers and packages: Packages, Offer band and Offers as picture cards.")
sec("What is new")
p("Every template comes filled with sample words in <b>English and Arabic</b>, so an Arabic page never shows English placeholders. The words say what goes where. None of them invents a client, a figure or a result: replace them with real ones, or hide the parts you don't use.")
table([
  ["Intros and headers", "Page header with a picture · Full-screen opening · Short statement with highlighted words · Division intro (picture, text, linked services)"],
  ["Photos", "Latest work (six newest photos) · Before and after"],
  ["Services", "Service detail (picture, what's included, quote button) · What's included (icons) · Service write-up (headings ready)"],
  ["Cards and lists", "Latest news (three newest)"],
  ["Questions", "Printing questions · Agency questions"],
  ["People and clients", "Team, round photos · Client logo strip · Testimonials (three, to fill in)"],
  ["Numbers and steps", "Print job steps · Project steps · Our story (milestones) · Numbers band (since 2000)"],
  ["Offers and packages", "Packages (three options) · Offer band · Offers as picture cards"],
  ["Calls to action and forms", "Request a quote band · Talk to us (text link) · Quote request form"],
], head=["Topic", "New templates"])
p("The older templates (Three cards, Steps, Questions and answers, Team and the rest) now have Arabic sample words too.")
fig("p-tpl-service", "Service detail: picture, a short text, what's included and Request a quote.", w=90)
fig("p-tpl-before-after", "Before and after: two pictures side by side with a label each.", w=90)
fig("p-tpl-packages", "Packages: three boxed options, each with Ask for this (opens the quote form).", w=90)
fig("p-tpl-steps-print", "Print job steps: artwork, proof, print, finishing, delivery.", w=90)
fig("p-tpl-phone-ar", "On a phone in Arabic: page header, service detail, packages and printing questions, all right to left.")
sec("Numbers that are years")
p("The <b>Numbers band (since 2000)</b> starts with the year Dorma was founded. The other three figures start at 0 on purpose: put in real numbers, or hide them with their eye button. Each figure now has <b>It's a year</b>, so 2000 shows as 2000 (not 2,000) and counts up from a few years before.")
fig("p-tpl-stats", "Numbers band (since 2000), before the real figures are filled in.", w=90)
sec("Ready-made modals: a whole pop-up in one tap")
steps([
  "Open <b>Blocks, flows and modals → Modals</b> and press <b>＋ New</b> (or use <b>＋ New</b> in the top bar, or the <b>＋ New</b> next to any button set to <b>Open modal</b>).",
  "Pick <b>Ready-made modal (service, gallery, video, quote…)…</b>.",
  "Pick one of the nine: Service detail, Project gallery, Video, Quote request, Contact, Offer, Questions, Before and after, About us.",
  "The modal is made with all its sections, named after it (for example <i>Service detail (modal)</i>). Change the words and pictures, and add or remove parts with ＋. From a button, it is attached at once.",
])
fig("184-new-modal-menu", "＋ New: Ready-made modal (1).")
fig("185-ready-modals", "The nine ready-made modals, each drawn as the parts it holds.")
fig("p-tpl-modal", "The Service detail pop-up on the site.", w=90)
tip("Templates are also block starts: <b>Blocks → ＋ New block from a template</b> lists the same 61, sorted by the same topics. Make a block once (for example a Request a quote band) and place it linked on every page.")

ch("Building pages faster", "Add any section or block exactly where you want it, reorder in one tap, and change words and pictures right on the page.")
where("Content → Pages → Sections, and Blocks, flows and modals → Modals (every modal type)")
sec("Add a section exactly where you want it")
fig("90-plus-line", "The section list, folded to one line per section.", [
  "<b>＋ Add here</b> appears on the line between two sections when you point at it (on a phone the small ＋ is always there).",
  "<b>Section menu</b> (three dots): move up, down, to the top or bottom, or to another page or modal; copy and paste a look; earlier versions.",
  "<b>Drag the dots</b> to reorder. Tap the dots and press the up or down arrow key to move one place at a time.",
])
steps([
  "Press <b>Fold all</b> above the list to see every section as one line.",
  "Point at the gap where the new section should go and press <b>＋ Add here</b>. Above the first section adds at the top; <b>＋ Add a section or block</b> under the list adds at the end.",
  "The gallery opens. The line under its title says where the pick will go, for example <i>Between “About us” and “Services”</i>.",
  "Pick something. It goes in at that spot, opens for editing, and the live preview jumps to it.",
])
fig("91-gallery", "The gallery: one place for everything you can add.", [
  "<b>Search</b>: type a word (photos, cards, questions, team, form…).",
  "<b>Show</b>: All, Ready-made, My saved blocks, Plain sections.",
  "<b>Where</b> the pick will go.",
])
bullets([
  "<b>Used lately</b> (at the top) keeps your last six picks on this browser.",
  "<b>My saved blocks</b>: each has <b>Linked</b> (shows the block; edit it once, every place changes) and <b>Copy</b> (this page gets its own).",
  "<b>Ready-made</b>: the block templates (photo grids, cards, picture and text, questions, team, logos, steps, calls to action) with sample words to replace.",
  "<b>Recipes</b>: several sections in one go, for example <i>Services run: cards, steps, questions</i> or <i>Quote run: steps, quote request form</i>. They go in together, in order, at the spot you chose.",
  "<b>Plain sections</b>: every section type with its usual settings.",
  "In a modal the gallery leaves out the Hero carousel, which can only go on a page.",
])
fig("92-gallery-search", "Searching: every word must match; names first.", w=90)
fig("101-recipes", "Recipes: a run of sections added together. Each tile shows its first parts.", w=90)
sec("Reorder in one tap")
fig("93-move-menu", "The section menu (the three dots on each section).")
bullets([
  "<b>Move up</b>, <b>Move down</b>, <b>To the top</b>, <b>To the bottom</b>.",
  "<b>Move to another page or modal…</b> takes the section off this page and adds it at the end of the one you pick (modals can't take a carousel). Open that page to put it in place.",
  "The moved section flashes, and the live preview shows it.",
  "Dragging still works. While you drag, the ＋ lines hide.",
])
sec("Copy and paste a look")
p("Make one section look right, then give the same look to others. A <b>look</b> is the section's own colours and sizes, its animation and picture effects, background effect, heading style, icon placement and timing. Words, pictures and buttons are never copied.")
fig("97-section-menu", "The section menu: Copy look, Paste look and Earlier versions.", [
  "<b>Copy look</b> from this section.", "<b>Paste look from “…”</b> on this section.", "<b>Earlier versions…</b> of this section.",
])
bullets([
  "<b>Paste look on every section here</b> gives the whole page (or modal) that look at once. Linked blocks and carousels are left as they are.",
  "The copied look stays on this browser, so you can paste it on another page, or in another tab.",
  "Parts the copied section left on <b>Use global</b> go back to the global style on the section you paste to.",
  "Pages: <b>Copy page look</b> and <b>Paste page look</b> in the <b>Page</b> box copy the layout, the page's own text and icon colours and its own header.",
])
fig("102-page-look", "Copy page look and Paste page look.", w=90)
sec("Select several sections")
fig("99-select-several", "Select several: tick sections, then act on all of them.", [
  "Tick a section (or tap its bar).", "The bar for the picked sections.",
])
bullets([
  "Press <b>Select several</b> above the list. Each section gets a tick box; tapping a section's bar ticks it instead of opening it.",
  "<b>All</b> / <b>None</b>, <b>Hide</b>, <b>Show</b>, <b>Duplicate</b> (each copy right below its original), <b>To the top</b>, <b>To the bottom</b> (they stay in their order).",
  "<b>Move to…</b> another page or modal (they go to its end).",
  "<b>Paste look</b> (when you copied one), <b>Save as blocks</b> (the sections stay here; the blocks appear under My saved blocks in the ＋ gallery), <b>Remove</b> (asks first).",
  "Press <b>Done</b> to go back to the normal list.",
])
fig("p103-phone-select", "Select several on a phone.", w=40)
sec("Undo, Redo and earlier versions")
fig("100-undo", "Undo and Redo, on the right of the toolbar under the tabs.", w=30)
bullets([
  "<b>Undo</b> steps back through every change in the studio since you opened it: words, pictures, adding, moving, hiding, pasting a look, anything. <b>Redo</b> steps forward again.",
  "Keyboard: <b>Ctrl+Z</b> (Mac: Cmd+Z) to undo, <b>Ctrl+Shift+Z</b> or <b>Ctrl+Y</b> to redo. Inside a text box these keys undo your typing instead, as usual.",
  "Typing is grouped: a pause of about a second makes one step. Each click (add, move, hide…) is a step of its own.",
  "The history lasts until you reload or leave the studio. Older work is in <b>Site care → Backups</b>.",
])
fig("98-versions", "Earlier versions of one section.", w=90)
steps([
  "Open the section menu (three dots) and press <b>Earlier versions…</b>.",
  "The list shows how the section looked earlier in this visit (with the time), and <b>As published</b> (what visitors see now), with what is different from now.",
  "Press <b>Restore this version</b>. Only this section changes; the rest of the page stays as it is. Undo brings the newer one back.",
])

sec("Edit on page")
p("Change words and pictures by tapping them on the page itself, in the live preview.")
fig("94-edit-on-page", "Edit on page: tap a heading in the preview and its box opens beside it.", [
  "<b>Edit on page</b> in the live preview bar.",
  "The box you tapped, already selected, in English and Arabic.",
  "<b>All words and pictures in this section</b>: every other box of that section.",
  "Move the section up or down, or open the <b>Full editor</b>.",
])
steps([
  "Open the <b>Live preview</b> and press <b>Edit on page</b>. A yellow line says <i>Tap any text or picture to change it</i>.",
  "Tap a heading, a paragraph, a button or a picture. A panel opens beside the preview with that box, ready to type in. A picture opens its picture box: <b>Change from library</b> picks another.",
  "Type. The preview updates a moment later.",
  "Tap something else on the page and the panel switches to it. Close the panel (✕ or Esc) to stop.",
])
bullets([
  "If the tap was near but not on the box you wanted, open <b>All words and pictures in this section</b>.",
  "A <b>linked saved block</b> says so in the panel: changes go to the block, on every page that shows it.",
  "Flow buttons open the flow item. The header, menu and footer open their own editor in Design.",
  "On a phone the panel is a sheet over the lower half of the preview.",
])
fig("p-quick-phone", "On a phone: ＋ between sections (left), the gallery (middle) and Edit on page (right).", w=100)
warn("Team roles: someone with <b>Text and pictures</b> rights only sees the words and pictures in the panel; adding, moving and hiding need the Pages (or Modals) area. Someone with View only gets the full editor, read only.")

sec("Add and delete while you preview")
p("With <b>Edit on page</b> on, you can also add, copy, hide and delete things right in the preview: a whole section (or a placed block), a card, row, slide or flow item inside it, or a single part such as a heading, a paragraph, a button or an optional picture.")
fig("130-preview-parts", "Tap a part: choose how much to change, then Add, Duplicate, Hide or Delete. The same buttons sit on the page.", [
  "<b>Change:</b> the part you tapped, the card or row it sits in, and the whole section. The blue one is picked.",
  "What you can do with the picked one. The same buttons show on a small dark bar on the page, next to the blue outline.",
])
steps([
  "Turn on <b>Edit on page</b> and tap the thing you want to change, for example the heading of a card.",
  "In the panel under <b>Change:</b>, pick how much: the heading alone, the card (it starts on the card), or the <b>Section</b>. The preview outlines it in blue.",
  "Press an action, in the panel or on the bar on the page: <b>Add</b> (a new empty card or row right after this one, or a section <b>Add above</b> / <b>Add below</b> from the gallery), <b>Duplicate</b>, <b>Hide</b> or <b>Delete</b>.",
  "<b>Delete</b> asks once more: the button turns red and says <i>Tap again to delete</i>. Tap it again within a few seconds.",
  "A note at the bottom says what changed, with <b>Undo</b>. Undo (or Ctrl+Z, or the Undo arrow in the studio) puts it back exactly as it was.",
])
fig("131-preview-delete", "Deleting a section: the red button asks for a second tap.", w=100)
sub("Add a section anywhere on the page")
p("While Edit on page is on, a <b>+ Add section here</b> button sits on every line between two sections, and after the last one. Tap it, pick from the gallery (your saved blocks, ready-made templates, recipes and plain sections), and the new section goes in at exactly that spot and opens in the panel. It also works inside an open modal.")
fig("133-add-here", "+ Add section here, on the line between two sections in the preview.", w=100)
bullets([
  "<b>Hiding a heading, subtitle or paragraph</b> keeps its words: it switches on <b>Hide the title</b> (or subtitle, or text) in the section's Icon, text, logo and button settings, where you can switch it back.",
  "<b>Removing a button</b> empties its words, which hides it. <b>Removing other words</b> empties that box. A picture a section needs can't be removed; pick another picture instead.",
  "<b>Hide</b> on a card or slide hides it from visitors; it stays in the settings with its Shown / Hidden switch.",
  "In a <b>linked saved block</b>, changing a card or part changes the block itself, on every page that shows it (the panel says so). Deleting the section only takes the block off this page.",
  "On a phone the panel is a sheet over the lower half; the preview moves the picked part into the part you can see, with its bar.",
])
fig("p-preview-parts", "On a phone: the bar on the picked card, with the panel below.", w=55)
warn("Team roles: adding, duplicating, hiding and deleting need edit rights (not Text and pictures only) for that area: Pages, Modals, Flows, or Blocks for a part of a linked block. People without them don't see these buttons or the + Add section here lines.")

ch("Flows, modals and icons", "The rows of buttons under titles, the pop-up panels, and the icon set.")
sec("Flows")
where("Blocks, flows and modals → Flows")
fig("15-flows", "A flow with its live preview.", [
  "<b>The list of flows</b>: open it to pick another flow, or press <b>New flow</b> at its bottom.", "<b>Replay animation</b> in the preview.",
])
bullets([
  "A flow is a row of items: <b>Button</b>, <b>Text</b>, <b>Icon</b>, <b>Animated note</b> or <b>Custom SVG</b>. Each item can have an action.",
  "<b>How the items behave</b>: <b>Row</b> (each item runs its own action), <b>Tabs</b> (items switch the visible panel) or <b>Reveal</b> (each item reveals its own part of the section).",
  "<b>Animation and timing</b>: Use global, or Custom: animate the whole flow or each item in turn, the animation (Rise, Fade, Scale, Blur, Slide, Flip, Pop, None), duration, gap and start delay. Each item can also animate on its own.",
  "Use a flow from any section (More options → Flow under this section), any slide or a Type 3 modal.",
])
fig("p-flow-colours", "Flow button colours: the button, its text and its icon.", w=85)
p("<b>Button colours</b> for a flow (or for every flow in Global style → Every flow): the button's fill and border, its text and its icon. One item can still have its own colours when you open it. Empty follows the level above.")
sec("Modals")
where("Blocks, flows and modals → Modals")
fig("16-modals", "A modal: its content, type and preview.", ["<b>Preview modal</b>.", "<b>Type</b>, from a visual picker."])
bullets([
  "Five types: <b>1 Media</b> (one picture or video with a caption), <b>2 Gallery</b>, <b>3 Flow</b>, <b>4 Service list</b>, and <b>5 Sections</b> (made only of sections).",
  "Edit the text, pictures, flow, look, animation, timing and the <b>More</b> button.",
  "Open a modal from any flow item, card or button with the action <b>Open modal</b>.",
])
sub("Service pop-ups: categories with a picture and links")
fig("p-svc-modal", "The Print & Production pop-up: two categories side by side, each with its picture, brief and links.", w=90)
bullets([
  "A <b>Type 4 Service list</b> modal has a <b>Layout</b>: <b>List beside the modal picture</b> (as before) or <b>Categories side by side</b> (each category with its own picture, no modal picture).",
  "Each service or category has a <b>Title</b>, an optional <b>Picture under the title</b> (from the Library, with Hide on the site), a <b>Brief</b>, <b>Services under it</b> (each with its own title and On click, usually Go to page) and a <b>Link</b>.",
  "The title and the picture open the Link too, so the whole category is clickable. Leave the Link's button text empty to hide the button and keep the title as the link.",
  "On phones the categories stack. In Arabic the columns and arrows mirror.",
])
fig("p-svc-modal-ar", "The same pop-up in Arabic.", w=90)
tip("The site uses two of these: <b>Printing &amp; Production</b> (Printing &amp; Finishing, and Production with Signage &amp; Display Units, Booth Design &amp; Production and Giveaways) and <b>Dorma Agency</b> (Creative &amp; Design, Digital Marketing, Events Management). The Home flow opens them. Production has its own page, <b>Production</b>.")
fig("p-svc-modal-agency", "The Dorma Agency pop-up.", w=90)
sub("The Dorma logo in every modal")
p("Every modal shows the Dorma logo at the left of its header (right in Arabic). Its version and size are set once under <b>Design → Logo → Modal header</b>; a modal can switch it off for itself with <b>Hide the Dorma logo in this modal's header</b>.")
sub("Building a modal from blocks")
p("Every modal type can hold sections and saved blocks, the same ones you use on pages: a form, questions and answers, logos, cards, a call to action. In Types 1 to 4 they come below the modal's own picture, gallery, flow or services; a Type 5 modal is made only of them.")
fig("103-modal-sections", "A Type 1 modal with a Questions section added below its picture.", [
  "<b>Sections below the picture</b> (the card is named after the type).",
  "<b>＋ Add a section or block</b>: the same gallery as on pages.",
])
bullets([
  "Use <b>＋</b> between sections or <b>＋ Add a section or block</b> at the end. Ready-made parts, recipes, plain sections and <b>My saved blocks</b> (linked or a copy) are all there. Only the Hero carousel is left out.",
  "Drag, the section menu (three dots), <b>Select several</b>, <b>Copy look</b> and <b>Earlier versions</b> work exactly as on a page.",
  "Give a section a <b>label</b> (More options) and a button can open the modal straight at it (<b>Go to</b> under the button's modal).",
  "<b>＋ New modal from blocks or a type…</b> at the top of the Modals tab, and <b>Modal built from blocks…</b> in the top bar's <b>＋ New</b> menu, start a modal from a gallery pick in one step.",
  "The list of modals shows <i>Type 1 + 2 sections</i> when a modal holds sections.",
])
fig("104-modal-preview", "The same modal on the site: its picture and text, then the questions below.", w=80)
sub("Attaching a modal to a button")
p("Any button, card, flow item or menu link with the action <b>Open modal</b> gets a modal list, a <b>＋ New</b> menu and an edit button, so you can make and attach a modal without leaving the page you are on.")
fig("105-button-new-modal", "A button set to Open modal, with its ＋ New menu open.", [
  "The modal list: each modal with its type and how many sections it holds.",
  "<b>From a block, ready-made part or recipe…</b>: opens the gallery; the pick becomes a new modal.",
])
steps([
  "Set the button's action to <b>Open modal</b>.",
  "Pick a modal from the dropdown above the editor, or press <b>＋ New</b>: <b>From a block, ready-made part or recipe…</b> opens the ＋ gallery, or pick one of the five types to start empty.",
  "The new modal is made and attached to the button straight away. Its name is the pick's name with <i>(modal)</i>; rename it under Modals.",
  "Press the pencil (<b>Edit this modal</b>) to open it under Modals and add more.",
])
fig("106-button-attached", "The new modal is attached; the pencil opens it.", [
  "The new modal, already chosen.", "<b>Edit this modal</b>.",
])
tip("A <b>Contact run</b> or <b>Quote run</b> recipe makes a ready pop-up form in one tap: questions, then the form.")
sec("Icons")
where("Blocks, flows and modals → Icons")
fig("17-icons", "The icon set.", ["<b>New icon</b>: paste SVG code."])
p("Icons are used in flows, buttons, titles and text items. Paste any SVG code; scripts, links and styles are removed automatically. Icons draw in the current text colour.")
sub("Adding icons and SVG files")
bullets([
  "<b>Upload SVG files</b>: choose or drop one or many files. A file holding many icons (a sprite) becomes one icon per part. Names come from the file names. You can also paste SVG code.",
  "<b>Free icon sets</b>: search in English, tick the sets (Lucide, Tabler, Phosphor, Material Design, Material Symbols, Remix, Simple Icons for brand logos), tap the icons, then <b>Add</b>. They are copied into the site. All are open licences (ISC, MIT, Apache 2.0, CC0), free on a business website.",
  "<b>Colours</b>: <b>Use the site's icon colour</b> (recommended) or <b>Keep the original colours</b> (logos).",
  "<b>Group</b>: Contact, Brands… Uploads go to <b>Uploaded</b>, free icons to their set's name.",
  "Every SVG is cleaned: scripts, links, events, pictures and text removed, styles turned into plain colours, ids made unique, size removed. Files that are not SVG, have no shapes or are over 150 KB are refused with the reason.",
  "Under every icon picker: <b>Find an icon</b> (when there are more than 24) and <b>＋ More icons</b>, which opens the same upload and search; the first icon added is picked.",
])

# ------------------------------------------------------------------ 6 BLOG IMPORT
ch("Blog and Import", "Writing posts, and bringing lots of content in at once from a file.")
sec("Blog")
where("Content → Blog")
fig("18-blog", "A blog post.", ["<b>The list of posts</b>: open it to pick another post, or press <b>New post</b> at its bottom.", "<b>Preview post</b>."])
steps([
  "Press <b>New post</b> at the bottom of the open list, or pick a post in the dropdown.",
  "Fill in the <b>address</b>, <b>title</b>, <b>date</b>, <b>category</b>, author, tags, a short summary for the list and a cover picture.",
  "Write the body with simple formatting: <code>## Heading</code>, <code>- list</code>, <code>**bold**</code>, links, and pictures from the Library.",
  "Tick <b>Published (visible to visitors)</b> when it is ready, then Publish the site.",
])
tip("Unticked posts are drafts: they only show in Preview draft. Published posts appear on every page that has a <b>Blog posts</b> section, newest first.")
p("<b>Kind:</b> each post is a <b>Blog article</b> or <b>News</b>. A Blog posts section can show news and articles, news only or articles only (Pages → the section → Show), so a News section and a Blog section can sit on different pages.")
sec("Scheduling news")
fig("60-blog-when", "When it shows: a post that appears and goes by itself.", [
  "<b>Show from</b>: the post stays hidden until this date and time.",
  "<b>Hide after</b> (optional): it comes down by itself, for news that goes out of date.",
  "<b>Plan a social post for that day</b> adds it to Social → Calendar.",
])
steps([
  "Set <b>Show from</b> to a future date and time.",
  "Switch on <b>Published</b>.",
  "Press <b>Publish</b> once. The post appears on the site by itself at that time: nothing has to run and nobody has to be online.",
])
bullets([
  "<b>Coming up</b> at the top of the Blog tab lists scheduled posts, soonest first. The list shows <i>Scheduled 3 Dec 09:00</i>, <i>Draft</i> or <i>Taken down</i>.",
  "Times are in your computer's time zone. <b>Preview draft</b> shows scheduled posts as if their time had come.",
])
warn("A scheduled post is already in the published site data, so a technical person could find it early. Don't schedule anything secret.")
sec("News slider and News page")
p("A <b>Blog posts</b> section has four styles (Pages → the section → <b>Style</b>): <b>Cards</b>, <b>List</b>, <b>Slider with effects</b> (made for the Home page) and <b>News page</b> (the featured story with the latest beside it, then a row per category).")
fig("p-news-slider", "The news slider on the Home page: one story at a time, its category and date, the title, the summary and a glowing Read the story button. The story titles along the bottom jump to a story; the thin line at the top shows the time left.", w=95)
fig("p-news-buttons", "Content → Blog: two buttons set both up in one press each.", ["<b>Add a news slider to Home</b>: puts a slider on the home page. A section there labelled <i>news</i> is hidden (not deleted) and the slider takes its place and heading.", "<b>Use the News page layout</b> on the page that lists your posts."])
steps([
  "Open <b>Content → Blog</b> and press <b>Add a news slider to Home</b>.",
  "Press <b>Use the News page layout on …</b> (it names your News page).",
  "Optional: open a post and switch on <b>Featured</b> to make it the big story on the News page.",
  "Press <b>Publish</b>.",
])
fig("p-news-settings", "The settings of a Blog posts section (Pages → the page → Blog posts). Everything that starts with <i>Slider:</i> is for the Slider style; <i>News page:</i> for the News page style.", [
  "<b>Style</b>: Cards, List, Slider with effects or News page.",
  "<b>Slider: which stories</b>: newest, Featured first, or only Featured. <b>Most posts to show</b> sets how many (5 if empty).",
  "<b>Slider: effect between stories</b>: fade with slow zoom, slide across, zoom through, wipe reveal, blinds, or mix (a different one each time).",
  "<b>Slider: seconds on each story</b> and <b>Move on by itself</b>. It also stops while the mouse is over it, and visitors can pause it.",
])
bullets([
  "<b>Advanced</b> (in the same box): effect length, height (short, medium, tall), arrows and pause button, story titles along the bottom, the summary, the <b>See all</b> button (goes to the News page).",
  "On phones visitors swipe between stories. In Arabic everything mirrors: the text sits on the right and the swipe and arrows go the other way.",
  "People who ask their device for less motion get a plain fade and no automatic moving.",
])
fig("p-news-slider-ar", "The same slider on a phone, in Arabic.", w=40)
fig("p-news-page-top", "The News page layout: the featured story (the newest post marked Featured, or simply the newest) with the Latest column beside it.", w=95)
fig("p-news-page-rows", "Below it: the category buttons (as a flow) and a row per category, so related posts sit together. Posts that don't fit a row show as a short list of earlier posts.", w=80)
fig("p-news-featured", "A post's Featured switch (Content → Blog → the post).")
bullets([
  "<b>News page: stories in the Latest column</b> (4), <b>a row per category</b> (on) and <b>stories in each category row</b> (3) are under Advanced. Every post appears once on the page.",
  "<b>Most posts to show</b>: empty or 0 shows every post on the News page.",
  "On phones the Latest column goes under the featured story and each category row slides sideways.",
])
fig("p-news-related", "The end of every article: related posts (same category first, then shared tags) and the previous and next story.", w=90)
tip("<b>Article pages: related posts at the end</b> (Advanced, on the News page's section) sets how many related posts show; 0 hides them. The ＋ gallery has a <b>News</b> group with these sections ready to add anywhere: News slider, Featured stories slider, News page layout and Latest three posts as cards, plus a <b>News page</b> page starter.")
sec("Import from a file")
where("Content → Import (and the Import buttons on each tab)")
fig("19-import", "Import: pick a template, fill it in, bring it in.")
steps([
  "Open <b>Templates</b> and download the one you need (carousel slides, pages and sections, blog posts, flows, modals, library items, colours, icons). Each one is a filled-in example.",
  "Fill it in with any text editor. Keep the notes at the top; they are skipped.",
  "Pick the file. The studio shows a <b>preview</b> of everything before anything changes.",
  "Confirm. The import only changes the draft: Publish when you're happy.",
])

# ------------------------------------------------------------------ 6b SHOP
ch("Shop and wish lists", "Products with prices, types and minimum orders, five ways to show them, and wish lists visitors send you.")
p("This is not a checkout and takes no payments. Visitors choose products and quantities and send a <b>wish list</b>; you answer with a quote. Products are added once and can show in any number of Shop sections.")
sec("Products")
where("Content → Shop")
fig("200-shop-tab", "Content → Shop. At the top, every place a Shop section shows products, each a link to it.", ["<b>New product</b> (at the bottom of the open list).", "<b>Add 4 sample products</b>: marked as samples, they show only in Preview draft, so you can try the layouts before your real products are in."])
steps([
  "Press <b>New product</b> and write its <b>name</b>, a <b>short line</b> for the card and the <b>full description</b> for its pop-up (in English and Arabic side by side). <code>## Heading</code> and <code>- list</code> work in the description.",
  "Pick its <b>type</b> (make the types under <b>Product types</b> below) and, if you like, a <b>code</b>.",
  "Fill in the <b>price from</b> and <b>up to</b> (the same or empty for one price), the <b>unit</b> (piece, box of 100…) and the optional <b>minimum order (MOQ)</b>. Leave the price empty for <i>Price on request</i>, or write your own words (On request, incl. printing).",
  "Press <b>Add photos and videos from the Library</b>. The first one is the card picture; reorder with ‹ ›. Paste <b>YouTube links</b> too: they show after the photos.",
  "Publish. Products, like everything on the site, go live with Publish.",
])
fig("201-shop-product-price", "Price and minimum order. <b>Hide this product's price everywhere</b> keeps one product's price private while others show.")
fig("202-shop-product-media", "Photos and videos: the card picture first, then the rest, then YouTube videos.")
tip("<b>Hidden</b> takes a product off the site without deleting it. <b>Sample</b> products show only in Preview draft and can never be sent in a wish list. <b>Duplicate</b> copies a product to make a similar one; <b>Earlier</b> and <b>Later</b> set the order.")
sec("Types, prices and the wish list")
fig("203-shop-types-prices", "Product types (visitors filter by them) and prices.", [
  "<b>Currency</b>: shown before every price (AED, SAR, USD…).",
  "<b>Show prices on the site</b>: on or off for the whole site. Each Shop section can override it, and each product can hide its own.",
  "<b>Price ranges</b> for the price filter. Leave none and the site makes up to four from your prices, in round numbers.",
])
fig("204-shop-wish-settings", "The wish list: on or off, whether visitors without a client sign-in may send one, its name, the line at the top and the thank-you message (English and Arabic).")
sec("A Shop section")
p("Add one with <b>＋</b> on any page or in a modal, under <b>Shop and products</b>, or save one as a block to reuse it. Five templates: <b>grid with filters on top</b>, <b>list with filters on the side</b>, <b>large cards</b>, <b>compact catalogue</b> (rows, like a price list) and a <b>featured strip</b> (one sliding row). A <b>Shop page</b> page starter makes a whole page.")
fig("205-shop-section", "A Shop section's settings (Pages → the page → Shop).", [
  "<b>Products</b>: every product, only some types, or products you pick (in the order you tick them).",
  "<b>Layout</b>, <b>Filters</b> (above, on the side, none), <b>Search box</b>, columns and picture shape.",
  "<b>Prices</b>: the site setting, show, or hide, for this section only.",
  "Show or hide each product's type, minimum order and short line; the order (as in Content → Shop, by name, by price); the most to show; and whether visitors can add to their wish list here.",
])
fig("206-shop-gallery", "The ＋ gallery's Shop and products group.")
sec("What visitors see")
fig("p-shop-grid", "Grid with filters on top: type buttons, a price range list, a search box and the number of products. Each card has its picture, type, name, short line, price, minimum order, a quantity box and <b>Add to wish list</b>.", w=95)
fig("p-shop-side", "List with the filters on the side (on the right in Arabic).", w=95)
fig("p-shop-compact", "Compact catalogue: one row per product.", w=95)
fig("p-shop-product", "A product's pop-up: every photo and video (YouTube plays only when pressed), the short line, price, minimum order, type and code, quantity, <b>Add to wish list</b> and the full description.", w=95)
fig("p-shop-wishlist", "The wish list: a heart button with the number of products stays in the corner; it opens this panel. Change quantities, remove products, add a note, then <b>Send wish list</b> with a name and an email or phone. Clients signed in at <code>#client</code> send it straight, under their name.", w=95)
fig("p-shop-phone-ar", "On a phone, in Arabic: the cards, the product pop-up and the wish list.", w=95)
bullets([
  "The quantity can never be less than the product's minimum order. The database checks it again when the list arrives.",
  "The list waits in the visitor's browser until they send it. A signed-in client's list is also kept in their account, so it waits on any device, and you can see it while they are still choosing.",
  "Names and prices in a sent list come from the published products, never from the visitor's browser.",
  "Search engines get each shown product's name, picture and type, and its price range when prices show and a currency is set (Content → Shop → Wish list card has the switch).",
])
sec("Wish lists")
where("Clients → Wish lists")
fig("207-wishlists", "A wish list. The Clients tab shows a number for each new one.", ["<b>Make a lead from this</b>: adds the sender to Clients and leads with their name, email, phone and company, and links the list to them. Or link it to an existing client or lead.", "<b>Print</b> (or save as PDF).", "<b>Export CSV</b> for Excel (or <b>Export these as CSV</b> above the list for many)."])
bullets([
  "<b>Status</b>: New, Seen (set by itself when you open it), Quoted, Closed. <b>Still choosing</b> is a signed-in client's list they haven't sent yet.",
  "Views: To answer, New, Still choosing, Quoted or closed, All.",
  "<b>Studio note</b>: only the team sees it. Each client's page (Clients and leads) lists their wish lists too.",
  "Who can see wish lists is the <b>Clients and leads</b> area of a role; who can change products is the new <b>Shop</b> area.",
])

# ------------------------------------------------------------------ 7 DESIGN
ch("Design", "The look of the whole site: global style, colours and type, logo, animation, site settings.")
sec("Global style")
where("Design → Global style")
fig("20-globalstyle", "Global style with its live preview.")
bullets([
  "One place for the look of everything at once: text and accent colours, header, menu, image filter, every flow, every carousel and slide, every section, every modal, headings, icons and cards, pictures, section entrance and exit, and light and dark mode.",
  "Each item follows these settings unless you set it to <b>Custom</b> where you edit it.",
])
fig("20b-savedstyles", "Saved styles: keep the whole look under a name and switch back to it later.")
steps([
  "Type a name in <b>Saved styles</b> and press <b>Save current style</b>.",
  "To switch, press <b>Apply</b> next to a saved style. <b>Update</b> saves the current settings into it.",
])
tip("Applying a style never changes items set to Custom.")
sec("Text and icon colours")
where("Design → Global style → Text and icons")
fig("p-text-icons", "Text and icons for the whole site.", w=90)
bullets([
  "For the whole site: <b>Subtitles</b> (the small line above titles), <b>Paragraph text</b> and <b>Icons</b> (title icons, card and service icons, and the icons on flow buttons), plus the sizes of short paragraphs and body text. Empty colours keep the designed look. Title fonts, sizes, weights and colours are in <b>Titles and title icons</b> (next).",
  "<b>A page</b> can use its own: <b>Pages → the page → Text and icons on this page → Custom</b>.",
  "<b>A modal</b> can use its own: <b>Modals → Look → Custom</b>.",
  "<b>A section</b> can use its own: <b>More options → Look → Custom</b>. Its icon colour is <b>Icon, text, logo and button → Colour</b>, which colours every icon in that section.",
  "<b>Light mode</b> has its own subtitle, paragraph and icon colours (Global style → Light and dark mode → Advanced).",
])
tip("The nearest one wins: <b>item → section → page or modal → global</b>. <b>Make every page use the global text and icons</b> switches all pages back without losing their values.")
fig("p-modal-look", "A modal's own text and icon colours (Modals → Look → Custom).", w=70)
sec("Titles and title icons")
where("Design → Global style → Titles and title icons")
fig("110-titles-card", "One place for carousel titles, section titles and the icon by a title.", [
  "<b>Carousel and hero titles</b>: font, size, weight and colour.",
  "<b>Section titles</b>: font, size, weight and colour.",
  "<b>Icon by a title</b>: size compared with the title, position and colour.",
  "<b>Arabic titles</b>: where Arabic titles start."], w=90)
bullets([
  "<b>Carousel and hero titles</b>: the big titles on carousel slides and heroes. <b>Font</b> (empty = the Headings font from Colours and type), <b>Size</b> (1 = as designed), <b>Weight</b> (Light to Extra bold; empty = same as section titles) and <b>Colour</b>.",
  "<b>Section titles</b>: the title of every other section. <b>Font</b>, <b>Size</b>, <b>Weight</b> and <b>Colour</b>. The weight and colour also apply to card and modal titles.",
  "<b>Icon by a title</b>: for the icon a section or carousel slide shows by its title. <b>Size compared with the title</b> (1 = as tall as the title, 0.5 = half), <b>Position</b> (Before, After, Above or Below the title), <b>Colour</b> (empty = the Icons colour), and under Advanced the <b>Size on phones</b>.",
  "<b>A carousel or one slide</b> can use its own title font, size and weight: <b>Content → Carousels → Colours, title and filter for this carousel → Custom</b> (a slide: <b>This slide's colours, title and filter</b>).",
  "<b>Arabic titles</b>: <b>Always on the right</b> (the default) puts every Arabic title, card, list, pop-up and presentation title on the right, also in sections set to centre or end, and also when the title starts with an English word or a number. <b>Follow the section</b> lets centred sections centre their Arabic titles again.",
  "<b>A section</b> can use its own title font, weight, size and colour: <b>More options → Look → Custom</b>. Its icon's size, position and colour are under <b>Icon, text, logo and button</b>; left empty, they follow these global settings.",
])
fig("116-site-icon-below", "On the site: a section title with its icon below it, in Semibold.", w=80)
tip("The nearest one wins: <b>slide → carousel → global</b> for carousel titles, and <b>section → global</b> for section titles and their icons.")
sec("Captions")
where("Design → Global style → Captions")
fig("111-captions-card", "Show or hide the caption with every picture and video.", ["<b>Captions with pictures and videos</b>: Show or Hide."], w=80)
bullets([
  "Hides (or shows) the short line under pictures and videos everywhere: chapters, wide banners, Photo only, Image and text, photo grids, the enlarged photo, modals and pictures in blog posts. The words stay saved, so you can show them again.",
  "<b>One picture or video</b> can choose its own: <b>Library → the item → Caption on the site</b>: <b>Site default</b>, <b>Always show</b> or <b>Always hide</b>.",
  "A section's <b>Hide the subtitle</b> still hides a banner's or Photo only's caption, and a photo grid's own <b>Captions</b> setting (On hover, Under each photo, None) still applies.",
])
sec("Image colour overlays")
fig("25-imagefilter", "Image filter: a colour or gradient over every picture, with Dorma presets.")
bullets([
  "<b>Design → Global style → Image filter</b>: pick a Dorma preset (Blue tint, Blue mono, Yellow glow, Blue to yellow, Blue fade, Night fade, Spotlight, Magenta to blue) or your own overlay, its strength, a dark shade on heroes, brightness and film grain.",
  "Override it for one picture under <b>Library → the picture → Colour overlay</b>, for every carousel, or for one slide.",
])
sec("Colours and type")
where("Design → Colours and type")
fig("21-colours", "Palettes, My colours and the type preview.")
bullets([
  "<b>Palettes</b>: one click sets the main colours. <b>Save current colours as a palette</b> keeps yours.",
  "<b>My colours</b>: your named colours (Dorma blue, yellow, magenta…). They show as small dots next to every colour picker in the studio, so one click applies them. Give each one a <b>name</b> and a <b>description</b> of what it is for (the third box, <i>What it is for</i>).",
  "Background colours, and the fonts and sizes for titles, subtitles, body, labels, Arabic and handwriting.",
])
fig("225-my-colours", "My colours: colour, hex code, name and what it is for.", w=70)
fig("227-colour-panel", "The colour panel: My colours with each name and description.", w=55)
bullets([
  "In the colour panel (open it from any colour box), <b>My colours</b> lists each saved colour with its name, hex code and description. Tap one to use it.",
  "Point at one of the small dots next to a colour box to see its name and description.",
  "Under a colour box, the studio says which saved colour it uses, for example <b>Dorma blue · Buttons, links and the Agency pages</b>.",
])
fig("226-colour-named", "Under a colour box: the saved colour in use and what it is for.", w=50)
sec("Logo")
where("Design → Logo")
fig("22-logo", "Which logo version shows where, and how big.")
bullets([
  "White, colour, <b>silver</b> and <b>all-white</b> logo, plus your own SVG versions (silver: finish, gradient angle and Shine). The all-white logo paints every part white, the stripes too, through the shape of another version (Made from).",
  "For each place (header, full-screen menu, footer, page loader, <b>modal header</b>): the version on dark and light backgrounds, the <b>Size</b> (Small, Medium, Large, or Exact for your own height in px) and the height on phones.",
  "A logo block in any section (Icon, text, logo and button → Logo in this section) and the Logo section have the same <b>Size</b>: Small, Medium, Large or an exact height.",
  "When you have the real SVG logo, add it here and use it as the white or colour logo; it then shows everywhere, and the loader's Draw animation works.",
])
sec("Animation")
where("Design → Animation")
fig("23-animation", "Overall speed, easing, title reveal, sections on scroll, button glow and modals.")
bullets([
  "<b>Overall speed</b> and <b>Easing</b> set the character of all motion.",
  "<b>Title reveal</b>, <b>Sections on scroll</b>, <b>Count numbers up</b>, <b>Mouse parallax on heroes</b>.",
  "<b>Button glow</b> (0 turns it off). <b>Modals</b>: opening and closing style.",
])
p("The appendix <b>Animation and effects, part by part</b> lists every effect and where it is set.")
sec("Site and titles")
where("Design → Site and titles")
fig("24-site", "Brand and header, forms and enquiries.")
bullets([
  "<b>Brand and header</b>: brand name, footer text, home page, the editor-only <b>Studio button</b> in the site header, and the header button (label, and what it opens).",
  "<b>Forms and enquiries</b>: where messages go, the thank-you message and Dorma's email (same as Inbox → Form settings).",
  "<b>Languages and numbering</b>, the page <b>Loader</b> (Reveal, Draw (needs an SVG logo) or Pulse), <b>Page titles</b>, and copying or pasting all settings as text.",
])

sec("Phone bottom menu")
where("Design → Phone bottom menu")
p("Buttons that stay at the bottom of the screen while visitors scroll, like an app. Off until you switch it on.")
bullets([
  "<b>Show it</b>: on or off, <b>Screens</b> (phones, phones and tablets, every screen), hide the header's menu button where the bar shows (when the bar has a Menu button), pages without the bar, and (Advanced) client presentations.",
  "<b>Phone preview</b> beside it, in English or Arabic, with anything left to fix.",
  "<b>Buttons</b> (up to 6, 4 or 5 read best): words in English and Arabic, icon, <b>What it does</b>, <b>Make this button stand out</b>, own colour. <b>Start from</b> gives a ready set.",
  "<b>What it does</b>: any action, plus <b>Call a phone number</b>, <b>WhatsApp chat</b> (optional message), <b>Send an email</b> (optional subject), <b>Open the site menu</b> and <b>Back to the top</b>. These work on every button on the site.",
  "<b>Look</b>: shape (bar, floating strip, pill), words or icons only, colours, the standing-out button (raised circle or filled, glow), sizes; Advanced: line, blur, shadow, how it arrives, slide away while scrolling down.",
])
tip("The page keeps room under the footer for the bar, and the wish list button moves above it. Health check and Connections include its buttons while it is on.")

# ------------------------------------------------------------------ 8 ARABIC
ch("Arabic and English", "Running the site in English, Arabic or both.")
where("Design → Site and titles → Languages and numbering")
fig("24b-languages", "Languages and numbering.")
steps([
  "Choose <b>Site languages</b>: English, Arabic, or English and Arabic.",
  "With both, choose the <b>language for first-time visitors</b>. A switch in the header lets visitors change language, and the site remembers their choice.",
  "Publish.",
])
bullets([
  "When Arabic is on, every text box in the studio shows <b>English and Arabic side by side</b>. The Arabic box is right-to-left.",
  "A language left empty shows the other language's text.",
  "Arabic pages are laid out right to left; things set to \"before\" (for example an icon) go on the right.",
  "Arabic titles always start on the right, everywhere on the site, in pop-ups, on the ready-made pages and in presentations (<b>Design → Global style → Titles and title icons → Arabic titles</b>).",
  "Numbering (01, 02, counters, steps and badges) is off by default; switch it on here if you want it.",
  "<b>Site care → Health check → Arabic text</b> lists every text that has no Arabic yet.",
])
tip("The AI button can draft the Arabic (or the English) for you. It is a suggestion: read it and fix it before you press <b>Use this</b>.")

sec("Eyebrows and Arabic for the whole page")
where("Content → Pages → a page (and Blocks, flows and modals → Modals → a modal) → Eyebrows and Arabic for the whole page")
p("One card, right under the page's own settings, works on everything on the page at once. Modals have the same card.")
fig("170-pagewide-card", "Eyebrows and Arabic for the whole page.", [
  "<b>Hide all eyebrows on this page</b>: one switch for every eyebrow on the page.",
  "<b>Fill the Arabic from the English</b>: translates every filled English box on the page with Write with AI.",
  "<b>Also replace Arabic that is already filled</b>: off, Arabic you already have is kept.",
])
sub("Hide all eyebrows")
p("The switch hides every eyebrow on the page or modal, with its number: each section's eyebrow, each carousel slide's eyebrow, each card's small label and, in a modal, its small label. The words stay saved, so switching it off shows them all again.")
fig("171-eyebrows-preview", "With the switch on, Live preview shows the page without its eyebrows at once.", w=100)
bullets([
  "Live preview and the static pages made on Publish follow it.",
  "<b>Outline</b> shows <b>Eyebrows</b> or <b>Eyebrows hidden</b> on each page. Tap it to switch.",
  "One section or slide can still hide its own eyebrow (Icon, text, logo and button → Hide the subtitle).",
])
fig("174-outline-eyebrows", "Outline: Eyebrows hidden on the Agency page.", ["Tap to show or hide every eyebrow on that page."], w=100)
sub("Fill the Arabic from the English")
steps([
  "Check the line above the button: how many English boxes will get Arabic, how many already in Arabic are kept, and how many AI requests it uses (a page of about 20 boxes is one).",
  "Leave <b>Also replace Arabic that is already filled</b> off to keep the Arabic you have. Turn it on only to write all the Arabic again.",
  "Press <b>Fill the Arabic from the English</b>. A safety copy of the draft goes to Site care → Backups first. A bar shows the batches; <b>Stop after this batch</b> stops part way.",
  "Read the result: how many boxes were filled, <b>What was filled</b> (English and Arabic side by side), and anything left for you.",
  "Not happy? Press <b>Undo: put the page back as it was</b>. Happy? Press <b>Done</b>, check the Arabic in Live preview, then Publish.",
])
fig("173-arabic-filled", "After filling: the summary, Undo and what was filled.", ["Undo puts every box of the page back exactly as it was."])
bullets([
  "Names of clients, brands and people, numbers, links, email addresses and pictures in the text stay as they are. The AI only translates: it never adds clients, results or claims.",
  "A box whose link or picture would change, or whose answer isn't Arabic, is left alone and listed. A box whose numbers look different is filled and listed under <b>Check the numbers</b>.",
  "Linked saved blocks are shared with other pages, so they are skipped: translate them under Blocks. Flows have their own words under Flows.",
  "It uses the same free Gemini service and daily allowance as the AI button (Content → AI writing must say Ready).",
])
fig("175-modal-card", "The same card on a modal: Hide all eyebrows on this modal, and its Arabic.", w=80)
tip("Turning Arabic on for the site (Design → Site and titles → Languages) is what shows the Arabic side; on an English-only site the card says so instead of offering the button.")

# ------------------------------------------------------------------ 9 LIBRARY
ch("Library", "Every picture, video, background and article in one place, sorted into categories.")
where("Library → Library")
fig("26-library", "The Library.", [
  "<b>Check GitHub for new files</b> after adding files on GitHub.",
  "<b>Add by link</b>: a picture or video that lives elsewhere (a direct link, YouTube or Vimeo).",
  "<b>New items go into</b>: the category for uploads (required).",
  "<b>Select several</b> to move, hide or delete many at once.",
  "<b>Possible duplicates</b>: same size, name or link.",
  "<b>Sort</b>: newest first by default; also oldest, name, size, category.",
])
sec("Categories")
fig("61-lib-categories", "Edit categories, right in the Library.", [
  "<b>Edit categories</b> (the last button on the category strip) opens the editor; <b>Done editing</b> closes it.",
  "<b>Add category</b>: type a name and press it (or Enter).",
  "<b>Shown / Hidden</b> tucks a category away from the strip, menus and pickers.",
])
bullets([
  "<b>Rename</b>: change the English name, and the Arabic beside it. Only the name people see changes; the grey id under it never changes, so every picture on the site keeps working.",
  "<b>Reorder</b>: drag the dots, or use the up and down arrows. The strip, menus and pickers follow this order.",
  "<b>Remove</b>: an empty category goes after you confirm. One with pictures in it asks where they should go, moves them, then removes it. <b>Undo remove</b> puts it back (until you reload the studio).",
  "No GitHub step is needed. A GitHub folder is only needed if you add files to the category on GitHub yourself.",
  "Category changes are part of the draft: press <b>Publish</b> to make them live.",
])
sec("Adding pictures")
steps([
  "Choose the category under <b>New items go into</b>.",
  "Press <b>Quick upload (Supabase)</b> and pick the files. Big photos are optimized first (see below). Tick <b>Keep originals</b> to skip that once.",
  "Or press <b>Add by link</b> to use a picture or video from another site, or <b>Find photos</b> for free stock photos.",
  "Files kept on GitHub: add them in the <code>public/library/</code> folders on GitHub (the studio opens the right page under <b>Add files on GitHub</b>), wait about two minutes, then press <b>Check GitHub for new files</b>.",
])
bullets([
  "<b>PDFs</b>: upload them with Quick upload (they are not changed or compressed), add one with <b>Add by link</b> (type <i>PDF</i>), or put them in a GitHub library folder. The <b>PDFs</b> filter shows them; each tile shows <i>PDF · pages · size</i>. A PDF can have a <b>cover picture</b> and a <b>title and short line</b> clients see. Use PDFs in presentation <b>References</b> and in buttons (<i>Open a document</i>).",
  "<b>Music</b>: MP3, M4A, WAV or OGG files, uploaded with Quick upload (or from Social → Video maker → Upload music). They go in the <b>Music</b> filter. Only music you have the right to use.",
])
warn("Size limits on the free plan: up to <b>25 MB per file</b>, and all uploads share <b>1 GB</b>. Keep PDFs under 5 MB so they open quickly on phones (export a \"reduced size\" PDF). For a very large brochure, put it on Google Drive and use <b>Add by link</b>.")
fig("28-optimizing", "Picture optimizing: pictures are made lighter in your browser before they are stored.")
bullets([
  "Longest side (2400 px is sharp on large screens), quality (0.85 looks the same as the original) and format (WebP is smallest).",
  "Pictures with transparency (logos, cut-outs) stay PNG. GIFs, SVGs and videos are never changed.",
  "<b>Optimize files for GitHub</b> does the same to files you will upload on GitHub yourself.",
])
sec("Editing one picture")
fig("27-libitem", "Click a picture to edit it.")
fig("112-library-caption", "Caption on the site: this item's own choice.", ["<b>Caption on the site</b>"], w=80)
bullets([
  "<b>Name</b>, <b>category</b> (required), <b>tags</b>, and the <b>focus point</b> and crop zoom (what stays in view when the picture is cropped).",
  "<b>SEO</b>: a readable file name (<b>Rename file</b>; GitHub files are copied to Supabase under the new name), and alt text, title, caption and description in English and Arabic. The AI can <b>describe the picture</b> for you.",
  "<b>Caption on the site</b>: Site default, Always show or Always hide, for this picture or video only (the site default is in Design → Global style → Captions).",
  "<b>Colour overlay</b> for this picture only.",
  "<b>Used in</b> lists every place on the site that shows it. <b>Hide from library</b> or <b>Delete</b>.",
])
sec("Moving, tidying and duplicates")
bullets([
  "<b>Move</b>: drag pictures onto a category at the top, or tick several with <b>Select several</b> and press Move, Hide or Delete.",
  "<b>Possible duplicates</b> shows pictures with the same size, name or link; keep the one that's used and delete the other.",
  "<b>Read missing sizes</b> fills in sizes for older uploads and links, so sorting by size and finding duplicates covers them.",
  "The Library always opens <b>newest first</b>. Other orders in the Sort menu last for that visit.",
])
sec("Missing images and Fill missing")
where("Library → Missing images")
fig("29-missing", "Every empty slot, placeholder or broken picture on the site.", [
  "<b>Fill missing from category</b>: fills empty slots with unused pictures from the right category, with a preview and Undo.",
  "<b>Go there</b> opens that place in the studio.",
  "<b>Change from library</b> picks a picture right here.",
])
sec("Picking a picture: unused first")
fig("31-picker", "The picture picker opens on pictures not used on the site yet.", ["<b>Not used yet</b>, Already used, All images."])
p("Every picture picker in the studio opens on <b>pictures not used on the site yet</b>, newest first, in the right category. Filter by category, search by name, and switch the thumbnail size (S, M, L).")
sec("Find photos")
where("Library → Find photos")
fig("30-findphotos", "Find free photos from Pexels, Pixabay and Unsplash.")
steps([
  "Choose the category beside <b>Find photos</b> for photos you add.",
  "Describe the picture in English or Arabic, and optionally its look and feel.",
  "Leave <b>Let AI choose the search words</b> ticked to let the AI turn it into good search words (and suggest others under <b>Also try</b>).",
  "Press <b>Find photos</b>. Tap a photo to see it large with its photographer, licence and size.",
  "Press <b>Add</b> to put it in the Library with its name, alt text, tags and credit, or <b>Reject</b> to hide it from later searches.",
])
bullets([
  "One-time setup: a free key from Pexels, Pixabay or Unsplash (any one is enough), added in Supabase → Edge Functions → Secrets. The steps and Copy buttons are on the tab.",
  "Pexels and Pixabay photos are copied into your Library and optimized; Unsplash photos stay on Unsplash (their rule).",
  "Free limits: Pexels about 200 searches an hour, Pixabay 100 a minute, Unsplash 50 an hour.",
])

# ------------------------------------------------------------------ 10 AI
ch("Write with AI", "Drafting, improving, shortening and translating text, in English and Arabic side by side.")
sec("The AI button")
fig("32-aidialog", "The Write with AI window.", [
  "Choose what to do: <b>Write new</b>, <b>Improve</b>, <b>Shorten</b>, <b>Translate</b> or <b>From archive</b>.",
  "Say in a few words what it should say (or what to change).",
  "<b>Style and references</b>: tune the length, tone and purpose.",
  "<b>Use this</b> puts the text in the box. Nothing changes before that.",
], w=80)
steps([
  "Press the small <b>AI</b> button in the corner of any text box (titles, paragraphs, lists, posts, buttons, Library alt text and SEO).",
  "Pick an action and type a short brief.",
  "Press the yellow button (<b>Write</b>, <b>Improve</b>…). English and Arabic appear side by side.",
  "Edit the suggestion if you like, untick a language to keep what you had, then press <b>Use this</b>. It saves like any edit; visitors see it after Publish.",
])
warn("The AI uses only real facts: your notes, the box itself and the boxes around it. It never makes up clients, projects, numbers or results. Where a fact is missing it writes <b>[To be supplied by Dorma]</b>. Always read it before you publish.")
bullets([
  "<b>Use general industry knowledge</b> (on by default): the AI may explain general topics, such as how offset and digital printing differ. Facts about Dorma still come only from your site and notes. Untick it when the text must stick to what the site says.",
  "<b>Describe the picture</b> (Library → a picture → SEO): writes alt text, title, caption and description from the picture itself.",
])
sec("Style and references")
fig("33-aistyle", "Style and references, opened.", w=80)
bullets([
  "<b>Preset</b>: Social media post, Service page, Technical guide, or your own. <b>Save as preset</b> keeps the current choices.",
  "<b>Length</b> (fits the box, short, medium, long, or an exact number of words), <b>Tone</b>, <b>Purpose</b>, <b>Formality</b>, <b>Reading level</b>, <b>Sentences</b>, <b>Arabic style</b> and <b>Call to action</b>, plus <b>Audience</b> and <b>Extra instructions</b>.",
  "<b>Reference websites</b>: tick saved websites or paste a link (up to 3). The AI reads those pages for facts and terms, writes in its own words, and never presents another company's clients or numbers as Dorma's.",
])
sec("AI writing settings")
where("Content → AI writing")
fig("34-aitab", "The AI writing tab: status, setup, settings, notes and presets.")
bullets([
  "<b>Status</b>: Ready, or what is missing, and how many of today's 150 requests you have used.",
  "<b>Settings</b>: AI buttons on or off, general knowledge on by default, and the model (<b>Flash</b> for better writing, <b>Flash-Lite</b> for more free uses).",
  "<b>What the AI should know</b> (brand notes), Arabic notes, words to avoid, the <b>Default style</b>, <b>Saved styles</b>, <b>Reference websites</b> and a <b>Try it</b> box.",
])
p("<b>One-time setup</b> (also shown step by step on the tab):")
steps([
  "Open <b>Google AI Studio → API keys</b> (aistudio.google.com/app/apikey), press <b>Create API key</b> and copy it. No billing needed.",
  "Open <b>Supabase → Edge Functions → Secrets</b>, add a secret named <code>GEMINI_API_KEY</code> with the key as its value, and save.",
  "In the studio press <b>Check again</b>. It should say <b>Ready</b>.",
])
warn("On Google's free tier, Google may use what you send to improve its services. Don't paste private or confidential information into the AI window.")
sec("AI glossary: your approved wording")
where("Content → AI glossary")
p("Your dictionary for everything the AI writes or translates: service names, brand names, printing and finishing terms, words never to use, closing lines and tone. Every AI request carries it, and when the text comes back the studio checks it: other spellings of an approved name, and never-use words that have a replacement, are swapped for you; anything else is listed so you can fix it before you use it.")
fig("230-glossary-terms", "Terms and names.", ["Search in English or Arabic, and filter by group or rule.", "<b>Add a term</b> puts a new one at the top.", "The <b>rule</b>: Always use this wording, Never translate, or Never use.", "For a never-use word, what to write instead: it is swapped automatically."])
table([
  ["<b>Always use this wording</b>", "The AI writes exactly this English and this Arabic. Other spellings you list (e.g. <i>Stand Building</i>, <i>بناء الأجنحة</i>) are swapped for the approved one."],
  ["<b>Never translate</b>", "Stays in Latin letters in the Arabic too (brand and product names such as Pantone)."],
  ["<b>Never use</b>", "The AI must not write it. With <b>Write this instead</b> it is swapped; without, it is listed for you to reword."],
], ["Rule", "What it does"])
p("It starts with Dorma and the service names exactly as the site writes them. <b>Find names on the site</b> lists page and service names that are on the site in both languages but not in the glossary yet.")
fig("231-glossary-site", "Names on the site that are not in the glossary yet.", w=80)
fig("232-glossary-closings", "Closing lines, in English and Arabic, with where each one is used.", w=90)
bullets([
  "<b>Closing lines</b>: the endings and sign-offs you approve. The AI uses one of yours word for word (only when the text needs an ending, on every longer text, or never) and never makes up another. Titles, labels and buttons never get one.",
  "<b>Tone and wording notes</b>: anything else it should follow every time, for example <i>Say \"clients\", not \"customers\"</i>.",
  "<b>Settings</b>: the glossary on or off, and what happens when the text comes back: fix and list (recommended), only list, or don't check.",
  "If AI writing has <b>Words to avoid</b>, <b>Copy them into the glossary as Never use</b> moves them over.",
])
fig("234-glossary-ai-window", "In the AI window: what the glossary fixed, with Keep the AI's own wording to undo it.", ["<b>AI glossary</b>: each change, in English (EN) or Arabic (AR), fixed or to check."], w=80)
p("<b>Arabic for this page or modal</b> fixes the Arabic the same way before writing it in, and lists the changes under <b>AI glossary</b> in its result.")
fig("233-glossary-check", "Check a text: paste any text and see what the glossary would fix. It uses no AI requests.", w=90)
tip("<b>Import and export</b>: Export spreadsheet (CSV) opens in Excel or Google Sheets to edit many terms at once; Import a file reads it back. Rows with the same English or Arabic update the existing term, new rows are added, nothing is deleted. Export backup (JSON) keeps a full copy.")
sec("Voice control")
where("Any text box, the Voice button at the bottom left, and Content → AI writing → Voice control")
fig("p-voice-dictate", "Dictating into a title: the mic turns red and what you say appears under the box, then is typed in.", w=90)
bullets([
  "<b>Dictate</b>: click in a text box, press the small <b>mic</b> in its corner (or <b>Alt+M</b>) and speak. Arabic boxes listen in Arabic, English boxes in English. Say <b>comma</b>, <b>full stop</b>, <b>new line</b> (<b>فاصلة</b>، <b>نقطة</b>، <b>سطر جديد</b>) for punctuation. Press the mic again or <b>Esc</b> to stop.",
  "<b>Commands</b>: press <b>Voice</b> (or <b>Alt+V</b>) and speak. <b>EN / ع</b> switches the language; <b>i</b> shows examples; you can also type a command.",
  "Free and unlimited: \u201cUndo\u201d, \u201cRedo\u201d, \u201cOpen the About page\u201d, \u201cOpen outline\u201d, \u201cLive preview\u201d, \u201cPreview draft\u201d, \u201cPublish\u201d, «تراجع»، «انشر».",
  "Changes planned by AI (one Write with AI request each): \u201cChange the title to Print that sells\u201d, \u201cTurn off autoplay\u201d, \u201cHide the third section\u201d, \u201cTranslate the intro into Arabic\u201d.",
])
fig("p-voice-publish", "Every change is listed first. Publish always asks: say \u201cyes\u201d or \u201cno\u201d, or tap.", w=70)
tip("Moving around runs straight away. Changes wait for your \u201cyes\u201d (or a tap), and Publish always asks, even when confirmations are turned off. Undo and Site care → Backups bring things back.")
fig("p-voice-settings", "Content → AI writing → Voice control.", w=90)
bullets([
  "<b>Voice control</b> on or off, <b>AI commands</b> on or off, <b>Before a change</b> (ask every time, or only before Publish), <b>Read the answers aloud</b>, and the <b>English</b> and <b>Arabic voice</b> (accent).",
  "Chrome and Edge work best, Safari works, Firefox has no speech recognition (type commands instead). The first time, press <b>Allow</b> for the microphone. Nothing is recorded or stored.",
])
sec("AI archive")
where("Content → AI archive")
fig("35-aiarchive", "Saved AI texts, ready to reuse.")
bullets([
  "<b>Save to archive</b> in the AI window keeps any text with its brief and style.",
  "Search and filter by tag; edit or <b>Copy</b> the text; <b>Add to Social calendar</b> as a drafted post on the platform and date you pick; or delete it.",
  "<b>Write something new with AI</b> writes text that isn't tied to a box (for example a LinkedIn post) straight into the archive.",
  "To use an archived text in a box, open the box's AI window and choose <b>From archive</b>.",
])

# ------------------------------------------------------------------ 11 CLIENTS AND PRESENTATIONS
ch("Clients and presentations", "The people you work with, and small websites made for one client, in the site's look.")
p("Everything on the <b>Clients</b> tab saves as soon as you change it (no Publish needed) and is kept in the studio database, never in the public site, so nobody can list your clients.")
sec("Clients and leads")
where("Clients → Clients and leads")
fig("53-client", "A client: name, status, logo and where they came from.", [
  "<b>New client</b>: someone you work with.",
  "<b>New lead</b>: someone you may work with.",
  "Show <b>All</b>, only <b>Clients</b> or only <b>Leads</b>.",
])
steps([
  "Press <b>New client</b> or <b>New lead</b>.",
  "Type the <b>name in English and Arabic</b>, choose the <b>status</b> (Active, In talks, Paused, Past) and pick their <b>logo</b> from the Library, with a white tile behind colour or dark logos.",
  "Fill in the <b>contact details</b>: contact person and job title, email, phone, WhatsApp, website, address. Buttons under them email, call or open WhatsApp.",
  "Under <b>Services</b>, tick what they <b>use</b> now and what they <b>may want</b>. Add <b>Notes</b> for the team (the client never sees them).",
])
sec("Presentations for a client, and sign-ins")
fig("55-client-pres", "A client's presentations and sign-ins.", [
  "<b>New presentation for them</b>: starts switched off, with their name, logo and the services they may want, and opens only for their sign-ins.",
  "<b>Add sign-in</b>: a username and password for this client.",
  "<b>Another password</b> suggests a different password before you add it.",
])
steps([
  "Under <b>Sign-ins</b>, keep or change the suggested <b>username</b> and <b>password</b>, then press <b>Add sign-in</b>.",
  "A ready-to-send message appears (English and Arabic, following the site's languages) with the link <code>…/#client</code>, the username and the password. Press <b>Copy the message</b> and send it by email or WhatsApp.",
])
warn("The password is shown <b>only then</b>. It is stored scrambled, so nobody, not even you, can read it later. If the client loses it, press <b>New password</b>: they are signed out everywhere and you get a new message to send.")
bullets([
  "<b>Turn off</b> stops a sign-in at once; <b>Remove</b> deletes it. After five wrong passwords a sign-in pauses for 15 minutes.",
  "<b>What the client sees:</b> at <code>…/#client</code> they sign in and get a page with their name and logo and the <b>live</b> presentations linked to them. They never see other clients or anything in the studio. Their opens are counted as theirs.",
])
fig("p-portal", "The client sign-in page at …/#client.", w=80)

sec("Making a presentation")
where("Clients → Presentations")
p("A presentation is a small website for one client or lead: a <b>proposal</b>, a specific <b>offer</b> (with or without prices), a <b>showcase</b> of work, or anything else. (They used to be called proposals; old links keep working.)")
steps([
  "Press <b>New presentation</b> (or <b>New presentation for them</b> on a client's page).",
  "Under <b>Client</b>, pick the client or lead (their name and logo fill in), or type a name and pick a logo. Choose <b>What it is</b>: Proposal, Offer, Showcase or Other.",
  "Under <b>Services</b>, tick the pages to include. Reorder with the arrows, write a <b>note for this client</b>, and untick sections they don't need.",
  "Under <b>Brief</b>, pick a template and adjust the letter for this client. Check the <b>Signature</b>.",
  "Add <b>References</b> and, if you like, a <b>Price offer</b> table or a <b>Financial proposal</b> PDF.",
  "Under <b>Link and status</b>, set the status to <b>Live</b> and send the link.",
])
fig("36-prop-link", "Link and status.", [
  "<b>Copy link</b>, <b>Open</b>, or <b>Preview with draft</b>.",
  "<b>PDF (English)</b> / <b>PDF (Arabic)</b>.",
  "<b>Status</b>: Live, Off or Archived.",
])
bullets([
  "<b>Who can open it</b>: <b>Anyone with the link</b> (a link like <code>…/#for/acme-k7p2</code>), or <b>Only the client's sign-ins</b>: someone without a sign-in gets a sign-in form first, and only that client's sign-ins open it.",
  "<b>Live</b> = the link works; <b>Off</b> = the client sees \"no longer available\"; <b>Archived</b> = off and moved to the Archived list. <b>Expires on</b> stops the link the day after that date. Search engines never list sign-in-only presentations.",
  "<b>Opens</b>: how many times the client opened it and when. Your own opens are not counted. <b>New opens</b> show as a yellow number on Clients and Presentations.",
  "<b>Duplicate for another client</b> copies the services, texts and work, clears the client and switches the copy off.",
])
sec("Version: Live or Frozen")
bullets([
  "<b>Live</b> (default) follows the published site: improve a service page, publish, and the presentation shows it.",
  "<b>Freeze this version</b> keeps a copy of the service pages, pictures, modals and flows as they are published now, so later edits don't change what the client agreed to.",
  "<b>Update the frozen copy</b> takes a fresh copy; <b>Go back to live</b> follows the site again. The brief, signature, client details and words stay editable while frozen.",
])
sec("Brief and templates")
fig("37-prop-brief", "The brief, with placeholders and a live preview.", ["<b>Use template</b>.", "<b>Insert</b> buttons put a placeholder where the cursor is."])
bullets([
  "Words in square brackets are filled in for you: <code>[client name]</code>, <code>[date]</code>, <code>[services]</code>, <code>[sender name]</code> and <code>[company]</code> (in Arabic also <code>[اسم العميل]</code>, <code>[التاريخ]</code>, <code>[الخدمات]</code>, <code>[اسم المرسل]</code>, <code>[الشركة]</code>).",
  "The preview shows the brief with the client's real name. A bracket the studio doesn't know is flagged in yellow.",
  "Simple formatting works: <code>**bold**</code>, <code>- list</code>, an empty line between paragraphs.",
])
fig("40-prop-templates", "Templates and signature: your saved briefs.")
bullets([
  "<b>New template</b>, give it a name (only you see it), write it in English and Arabic, <b>Make default</b>, <b>Duplicate</b> or <b>Remove</b>. <b>Preview with</b> shows a template with a real client's name.",
  "Changing a template never changes presentations that already used it.",
  "Below the templates are the <b>signature defaults</b>: sender name, company and where the signature goes.",
])
sec("Services and signature")
fig("38-prop-services", "Services in the presentation, each with a note for this client.")
fig("39-prop-signature", "The signature: Kind regards, the sender name, and Dorma Advertising or Dorma Production.")
bullets([
  "<b>Sign as</b> Dorma Advertising or Dorma Production. <b>Where it goes</b>: at the end of the overview, or under the brief like a letter. <b>Save as my default</b> keeps the choice for new presentations.",
])
sec("References and reference groups")
fig("38b-prop-refs", "References in a presentation: groups of past work.", [
  "Choose a <b>saved group</b>…",
  "…and press <b>Add group</b>.",
  "Or start an <b>Empty group</b> just for this client.",
])
bullets([
  "Groups are shown on the overview after the services: pictures, videos (uploaded, YouTube or Vimeo), <b>PDFs</b> and video links. Add as many as you like and reorder them with the arrows.",
  "Each group's <b>Heading</b> is <b>Its own title</b> (for example \"Signage References\") or <b>The general title</b> (\"References\"). Groups in a row with the general title share one heading.",
  "The presentation keeps its own copy. When the saved group changes later, a yellow note offers <b>Update from the saved group</b>. <b>Save as a reference group</b> keeps a group you built here for other presentations.",
  "On the site, pictures and videos open in a viewer (arrows or swipe), and PDFs open in the visitor's own PDF reader with their page count and size.",
])
fig("40b-ref-groups", "Reference groups: make a group once, reuse it in any presentation.", [
  "<b>New reference group</b>.",
  "<b>Add from Library</b>: pictures, videos, PDFs and articles.",
  "<b>Add video link</b>: paste a YouTube, Vimeo or other video link.",
])
bullets([
  "Give each group a <b>name</b> (only you see it), the <b>title the client sees</b> in English and Arabic, and an optional short line.",
  "<b>Archive</b> groups you rarely use (they can still be added). <b>Duplicate</b>, <b>Delete</b> (presentations keep their copies). <b>Used in</b> lists the presentations that show the group.",
])
fig("p-site-refs", "References on the client's site.", w=90)
sec("Financial proposal")
fig("38c-prop-financial", "One optional PDF with your prices.", ["<b>Upload PDF</b>, or paste a link and press <b>Use link</b>."])
bullets([
  "Uploaded financial PDFs get a hard-to-guess address and stay out of the Library, so only people who can open the presentation can find them.",
  "Give it a title (empty = \"Financial proposal\") and an optional note such as \"Prices valid for 30 days\".",
  "The client sees a highlighted band near the end of the overview with an <b>Open the PDF</b> button, and a <i>Financial proposal</i> link in the top band. It also has its own page in the printable version.",
  "<b>Replace</b> swaps the file; <b>Remove</b> deletes it. Duplicating a presentation leaves the financial PDF out of the copy.",
])
fig("p-site-financial", "The financial proposal band on the client's site.", w=90)
sec("Price offers (quotations)")
where("Clients → Presentations → New price offer")
p("A <b>price offer</b> is a presentation with a table of items and prices: pictures, a description, the quantity and the unit price before tax. The studio works out each line, the total before VAT, the VAT (14% unless you change it) and the total including VAT, and shows the offer date and how long it is valid. You send it as a <b>private link</b>, as a <b>PDF</b>, or both.")
fig("120-offer-new", "New price offer: choose who it is for.", [
  "<b>New price offer</b> (top of Presentations).",
  "<b>An existing client or lead</b>: their name and logo fill in, and the offer is listed on their page.",
  "<b>A new client</b>: type the name in English and Arabic. They are added to Clients and leads.",
  "<b>General</b>: no client name, for a price list you send to several people.",
  "<b>Create the offer</b>. It starts switched off, so you can check it first.",
])
steps([
  "Press <b>New price offer</b>, choose who it is for and press <b>Create the offer</b>.",
  "Check the <b>Offer date</b> and <b>Valid for</b> (days). The studio shows the <b>valid until</b> date.",
  "Fill in item 1: pictures, description, quantity, unit price before VAT. Press <b>Add item</b> for each further item.",
  "Write or choose the <b>Payment terms</b> and any <b>Notes</b>.",
  "Press <b>Make it live and copy the link</b>, and/or open <b>PDF (English)</b> / <b>PDF (Arabic)</b> and save it.",
])
fig("121-offer-settings", "The offer's settings.", [
  "<b>Offer date</b>: shown on the offer and used for the validity.",
  "<b>Valid for</b> (days): the client sees <i>Valid until 31 December 2026 (Valid for 30 days)</i>. 0 hides it. Tick <b>Switch the link off after the validity date</b> to stop the link the day after.",
  "<b>VAT rate</b>: 14% by default. Untick <b>Add VAT</b> for an offer without VAT.",
])
bullets([
  "<b>Offer number</b> (optional), for example <i>Q-2026-014</i>. With a start set in <b>Offer settings</b>, new offers are numbered by themselves.",
  "<b>Currency</b> (EGP / ج.م by default) is shown after every amount. <b>Heading</b> (empty = \"Price offer\") and a short line under it are optional.",
])
fig("122-offer-items", "Items: as many as you need.", [
  "<b>Add pictures from the Library</b>: one or more per item.",
  "<b>Upload pictures</b>: from your computer or phone. They are made smaller and added to the Library for you.",
  "<b>Line total</b>: quantity × unit price, worked out as you type.",
])
bullets([
  "The <b>first line</b> of a description is shown in bold, the next lines under it (for example sizes and materials). Write it in English and Arabic.",
  "Quantities can have decimals (2.5 m²). Each item has ↑ ↓ to reorder, <b>Duplicate</b> and <b>Remove</b>.",
])
fig("123-offer-totals", "Totals, payment terms and notes.", [
  "<b>Total before VAT</b>, <b>VAT</b> and <b>Total including VAT</b>, updated as you type. A yellow note warns about items without a price.",
  "<b>Save as a preset</b> keeps your payment terms or notes to reuse. Pick a saved one and press <b>Use</b>.",
])
fig("124-offer-send", "Send it: private link, PDF or both.", [
  "<b>Make it live and copy the link</b>: the link (like <code>…/#for/acme-k7p2</code>) is copied, ready for email or WhatsApp. It is hard to guess. For more privacy set <b>Who can open it</b> to <b>Only the client's sign-ins</b>.",
  "<b>PDF (English)</b> / <b>PDF (Arabic)</b>: opens the printable offer. Press <b>Save as PDF</b>.",
])
fig("125-offer-kit", "Offer settings: defaults and saved payment terms and notes.", [
  "<b>Offer numbers start with</b> (for example Q-) and the <b>Next number</b>.",
  "<b>New preset</b>: payment terms or notes to reuse. <b>Make default</b> puts one on every new offer.",
])
bullets([
  "Defaults for new offers: currency, VAT rate and how many days they are valid. Changing them never changes offers you already made.",
  "Any presentation (a proposal too) can have a price table: open its <b>Price offer</b> card and press <b>Add a price table</b>. <b>Hide the price table</b> keeps the items for later.",
  "On a client's page (Clients and leads) there is also <b>New price offer for them</b>.",
  "The presentations list shows each offer's number of items and total, for example <i>3 items · 64,296.00 EGP incl. VAT</i>.",
])
fig("126-offer-site", "The online offer: date, validity, the items in alternating colours, the totals, payment terms and notes.", w=95)
fig("127-offer-phone", "On a phone each item becomes a card.", w=45)
fig("128-offer-site-ar", "In Arabic, right to left.", w=95)
fig("129-offer-pdf", "The printable offer (A4): a short header, then the table with a blue header row and striped rows.", w=75)
tip("Pictures in the table open large when the client taps them. In the PDF the table's header row repeats on every page and an item is never cut in two.")

sec("What the client sees")
fig("41-prop-site", "The presentation site: the client's name in large type, and a menu with only their services.")
fig("42-prop-pdf", "The printable PDF version (A4, white).", w=80)
bullets([
  "<b>Overview page</b>: Dorma and client logos, the date, \"Prepared for\" with the client's name, your headline, the brief, a card per service, references, the financial proposal, related work and the contact button.",
  "<b>PDF</b>: press <b>Save as PDF</b> and choose <i>Save as PDF</i> in the print window. The client also gets a <b>Save as PDF</b> link in the header (switch it off under <i>Languages, notes and copies</i>).",
  "<b>Request a Quote</b> sends the message to the Inbox, marked <i>Proposal</i> with the client's name.",
])

# ------------------------------------------------------------------ 12 INBOX
ch("Inbox and the contact form", "Messages people send from the site's forms.")
sec("Messages")
where("Inbox → Messages")
fig("43-inbox", "The Inbox with a message open. (The messages shown are samples.)", [
  "<b>Reply by email</b> opens your email app with a reply ready.",
  "<b>Archive</b> moves it to Archived.",
  "<b>Export CSV</b> downloads the messages as a spreadsheet.",
])
bullets([
  "Messages come from the <b>Contact form</b> section, the <b>Quote request form</b>, the <b>Request a Quote</b> modal and presentations.",
  "Unread messages are bold with a yellow dot, and their number shows on the Inbox tab. Click one to read it.",
  "Views: Inbox, Unread, Archived, All. Filter by type and search names, emails, companies and text. Tick several to mark, archive or delete them together.",
  "<b>Copy</b>, <b>Mark unread</b> and <b>Delete</b> (for good). The CSV opens in Excel with Arabic intact.",
])
sec("Form settings")
where("Inbox → Form settings")
fig("44-formsettings", "Where messages go and what visitors see after sending.")
bullets([
  "Messages go to the <b>Studio Inbox</b> (recommended) or the <b>visitor's email app</b> (nothing is saved).",
  "The <b>thank-you message</b> in English and Arabic, and <b>Dorma's email</b> (used when the Inbox can't be reached and on printable presentations). Publish to apply.",
  "<b>Spam protection</b> is built in: a hidden field bots fill in, a minimum of 2.5 seconds to fill the form, and limits per visitor, per email and per day.",
  "To add a contact form: <b>Pages → Add section → Contact form</b>.",
])
tip("Only signed-in editors can read messages. New messages show in the studio only; email alerts are not set up yet.")

# ------------------------------------------------------------------ 13 SOCIAL
ch("Social", "Ready-to-copy posts from the site's own words, short videos, post pictures and a posting calendar.")
sec("Create posts")
where("Social → Create posts")
fig("45-social-create", "Pick any page, section, post, catalog item or flow on the left.")
steps([
  "Pick something from the site in the list on the left (search and filter by kind and topic).",
  "Check the suggested <b>picture</b> and the <b>hashtag sets</b>.",
  "For each platform (<b>LinkedIn, Facebook Page, Instagram</b>) the studio writes the post in English and Arabic. Edit anything, then press <b>Copy</b>.",
  "Choose the picture size and press <b>Save picture</b> to download it as a JPG cropped for that platform.",
  "Press <b>Add to calendar</b> to plan it.",
])
fig("45b-social-post", "A LinkedIn post in English and Arabic, with the picture cropped to size.")
warn("The Social tab does not post for you. Copy the text, save the picture and post it yourself on LinkedIn, Facebook or Instagram.")
sec("Calendar")
where("Social → Calendar")
fig("46-calendar", "The posting plan, filled from the weekly rhythm.")
bullets([
  "The weekly rhythm (Social settings) marks the days. <b>Fill empty rhythm days</b> adds suggestions from the site, or press <b>Suggest a post</b> on one day.",
  "Mark each post planned, drafted, scheduled or posted, and add the link to the live post. <b>Copy EN</b> copies the text.",
])
sec("Video maker")
where("Social → Video maker")
fig("56-video", "A short video from a few services, with its preview.", [
  "<b>1. Services</b>: each service becomes a slide with its picture and title.",
  "Reorder slides with the <b>arrows</b>.",
])
steps([
  "<b>Services:</b> press <b>Add services</b> and tick three to six (services, pages, sections or posts). Change any slide's title, show or hide its line of text, or change its picture.",
  "<b>Look:</b> pick the size, language, slide layout, how slides arrive and the colours.",
  "<b>Logo and opening:</b> which logo, how it opens (fade and grow, wipe across, CMYK stripes, drop and bounce, draw the lines then fill for an SVG logo), and a line under it.",
  "<b>Length:</b> <b>From the slides</b> (seconds per slide) or <b>Set the length</b> (5 to 180 seconds).",
  "<b>Closing message:</b> a message, a second line (website, phone or call to action), the logo and an optional picture.",
  "<b>Music:</b> only tracks you uploaded to the Library. Volume, start point and fade out.",
  "<b>Make the video.</b> It plays once in real time while it records, so keep the tab open and in front.",
])
fig("57-video-look", "Look: size, slide layout and how slides arrive.", [
  "<b>Vertical 9:16</b> for Reels, Stories and TikTok; <b>Portrait 4:5</b>; <b>Square</b>; <b>Landscape 16:9</b> for LinkedIn, Facebook and YouTube.",
  "<b>Slide layout</b>: full picture, colour band, split, framed or big words.",
  "<b>How slides arrive</b>: slow zoom, slide in, soft fade, CMYK stripes, rise up.",
])
fig("58-video-make", "Make the video, then save or download it.", ["<b>Make the video</b>."])
bullets([
  "When it is done, watch it, then <b>Save to the Library and archive</b> (category <i>Social media</i>) or <b>Download</b>.",
  "Chrome 126+, Edge and Safari save <b>MP4</b>, which every network takes. Older browsers save WebM (not accepted by Instagram).",
])
warn("Only use music you have the right to use: networks mute or remove videos with music they can't clear.")
sec("Post pictures")
where("Social → Post pictures")
fig("59-postpics", "One design, a picture for each network at its own size.", [
  "<b>Start from</b> something on the site (it fills the title, text, picture and captions), or write your own words.",
  "Each <b>network</b> gets its own picture.",
  "Its <b>template</b> (full picture, colour band, split, framed, big words, quote card), size and logo spot, remembered for next time.",
  "<b>Save to the Library and archive</b>, or download a JPG or PNG.",
])
bullets([
  "Choose the colours, logo and logo size, and which networks (LinkedIn, Facebook Page, Instagram).",
  "Captions for each network and language are written from the site's text (<b>Write the captions from these words</b>) or with the <b>AI</b> button. Edit them, then <b>Copy</b>.",
])
sec("Saved")
where("Social → Saved")
bullets([
  "Every video and post picture you saved, newest first.",
  "<b>Open again</b> loads its settings so you can change it and make a new version. <b>Download</b>, copy the <b>Caption</b>, <b>Plan it</b> (adds it to the calendar on the next rhythm day) or <b>Remove</b> (the file stays in the Library).",
])
sec("Social settings")
where("Social → Social settings")
fig("47-socialsettings", "Tone, template, hashtags and call to action per platform.")
p("Platforms on or off, tone and template per platform, call to action, hashtags, carousel slides, the weekly rhythm, and the site address posts link back to (change it when the site gets its own domain). The plan is saved for editors only and never published.")

# ------------------------------------------------------------------ 14 SITE CARE
ch("Site care", "Keeping the site healthy, findable, backed up and awake.")
sec("Health check")
where("Site care → Health check")
fig("48-health", "Site connection and backups, at the top of the Health check.")
bullets([
  "<b>Keep-alive</b>: the free Supabase plan pauses a project after about a week without use. A GitHub job pings the database every day. <i>Awake</i> means the last ping came in the last two days. If pings stop, press <b>Open on GitHub</b> and <b>Enable workflow</b> there. <b>Ping now</b> wakes it by hand.",
  "<b>Database size</b>: how much of the free 500 MB is used.",
  "<b>Backup file</b>: when a backup file was last downloaded on this computer.",
])
fig("48b-health-list", "What needs attention, checked in the draft.", ["<b>Fix it</b> opens the place in the studio.", "<b>Ignore</b> hides a row you're happy with."])
bullets([
  "The tiles count <b>Broken</b> (visitors hit a problem), <b>To fix</b> and <b>Good to know</b>; tap one to see only that level. <b>Show ignored</b> brings hidden rows back.",
  "Checks: broken links and buttons, missing pictures, alt text, Arabic text, pages nobody can reach, large files (over 1.5 MB), settings, hidden things, unused library items, and <b>Check outside links</b>.",
])
sec("Search and sharing (static pages)")
where("Site care → Search and sharing")
p("After every Publish the site is also saved as <b>ready-made static pages</b>: one per page, per published blog post and per language (Arabic pages are at <code>…/Dorma/ar/…</code>), plus a <b>sitemap</b> for search engines and a <b>copy of the content</b>. Visitors still see each Publish straight away; the static pages follow a few minutes later. They give each page its own address, title, text and picture in Google and in shared links (WhatsApp, LinkedIn, X), open even without JavaScript, and keep the site showing its real content if the database is slow or paused.")
fig("p-seo-status", "Whether the static pages show your last Publish.", ["<b>Update now</b>: start a build straight away.", "<b>Builds on GitHub</b>: every build and its result."])
bullets([
  "<b>Up to date</b> means the static pages show your last Publish. <b>Waiting for the next build</b> means a newer Publish is on its way: a check runs every 15 minutes and builds when there is something new, or when a blog post's <b>Show from</b> or <b>Hide after</b> time has passed.",
  "<b>Update now</b> starts a build at once (about 3 minutes). It needs a one-time setup, shown when you press it the first time: a GitHub token saved in Supabase as <code>DORMA_GITHUB_TOKEN</code>. Without it nothing is missing, it just waits for the 15-minute check.",
  "If a build ever fails, the site goes out without static pages and works exactly as before. GitHub emails the owner.",
])
fig("p-seo-settings", "Settings for the whole site.", w=90)
bullets([
  "<b>Build static pages after every Publish</b> and <b>Keep a copy of the content with the site</b>: both on by default.",
  "<b>Site address</b>: change it only if the site moves to its own domain.",
  "<b>Site description</b> and <b>Share picture</b>: used for the home page and for any page without its own.",
])
fig("p-seo-pages", "One page: how it looks in a search result, and its own settings.", w=90)
bullets([
  "Every page and published blog post, with <b>In search</b> or <b>Not in search</b> and why. Pages nothing on the site opens (old versions, for example) are left out automatically.",
  "<b>Search engines</b>: Automatic, Always include or Leave out. <b>Description</b> (empty: the page's first paragraph) and <b>Share picture</b> (empty: its first picture), in English and Arabic.",
  "Client presentations and client sign-ins are never built or listed: they stay private.",
])
tip("Changes here go live with <b>Publish</b>, like everything else, and reach the static pages with the next build.")
sec("Backups and versions")
where("Site care → Backups")
fig("49-backups", "Backup file and version history.", [
  "<b>Download backup</b>: one file with everything.", "<b>Bring back from a file</b>.", "<b>Save a snapshot now</b>.", "<b>Put in draft</b>: bring an older version back.",
])
bullets([
  "<b>Download backup</b>: the draft, the live site, the Social plan and the presentations in one file (clients and their sign-ins are not in it). Pictures and videos stay in the Library; the file keeps their names.",
  "<b>Bring back from a file</b>: the studio shows what's in the file, then <b>Put it in the draft</b> (a safety copy of the current draft is saved first). You can also replace the Social plan and add back deleted presentations.",
  "<b>Version history</b>: every Publish, every snapshot and every safety copy. For each: a name, <b>Pin</b> (never removed), <b>Compare with the draft</b>, <b>Download</b>, <b>Put in draft</b> and <b>Delete</b>.",
  "<b>Versions to keep</b>: 5 to 100 (30 by default).",
])
steps([
  "To undo a bad publish: press <b>Put in draft</b> on the version you want.",
  "Check it with <b>Preview draft</b>.",
  "Press <b>Publish</b>.",
])

# ------------------------------------------------------------------ TEAM
ch("Team, roles and change log", "Hand parts of the studio to other people, each with exactly the rights they need. Only the owner sees this tab.")
p("The database checks every change, so a person can never do more than their role allows, even outside the studio.")
sec("People")
where("Team → People")
fig("50-team-people", "Everyone who can use the studio, with their role.", [
  "<b>Role</b>: change it any time.",
  "<b>New password</b> gives you a new ready-to-send message for that person.",
  "<b>Add a person</b>.",
])
steps([
  "Under <b>Add a person</b>, type their <b>email</b>, a <b>name</b> and pick a <b>role</b>.",
  "Choose <b>I set a password and send it</b> (most reliable: a ready-to-send message is copied for you) or <b>Email them an invite link</b> (Supabase sends a few invites per hour on the free plan).",
  "Press <b>Add to the team</b>, and send them the message.",
])
bullets([
  "The <b>On / Off</b> switch stops someone at once. <b>Remove</b> takes them off the team.",
  "You can't remove or demote yourself, and there is always at least one owner.",
])
sec("Roles")
where("Team → Roles")
fig("51-team-roles", "A role is a level for each area of the studio.", [
  "Pick a <b>role</b> to change it.",
  "<b>New role</b>.",
  "For each area: <b>None</b>, <b>View</b> (can look), <b>Edit</b> (can change the draft) or <b>Publish</b> (can also make it live).",
])
bullets([
  "Areas: Text and pictures, Pages and outline, Flows, modals and icons, Blog, Shop, Design, Library, Presentations, Clients and leads, Social, Inbox, AI writing, Site care.",
  "Built-in roles to start from: <i>Content editor</i> (text, pictures and blog, publishes; no design or outline), <i>Library helper</i>, <i>Social and presentations</i> and <i>Viewer</i>. Change them, <b>Duplicate</b> one, or make a <b>New role</b>. <i>Owner</i> is fixed.",
  "Tabs a role can't view are hidden. With <b>View</b>, everything is visible but greyed. With <b>Text and pictures</b> but not <b>Pages and outline</b>, the Pages tab shows only words and pictures (no adding, removing, moving or section settings).",
  "A change outside the role is refused, and the draft goes back to how it was.",
])
sec("Send for approval and the change log")
where("Team → Change log")
fig("52-changelog", "Who changed what, and edits waiting for approval.", [
  "<b>Review and publish</b> edits someone sent for approval.",
  "<b>Undo</b> puts the draft back to just before that person's round of edits.",
])
bullets([
  "Someone who can edit but not publish sees <b>Send for approval</b> instead of Publish. You get a number on <b>Team → Change log</b>: look at the changes (Preview draft, What changed) and publish them yourself, or <b>Dismiss</b>.",
  "The change log lists who changed which areas and when (one line per person per 15 minutes of editing), publishes and requests.",
  "Before each round of edits by someone else, a copy of the draft is saved, so <b>Undo</b> works. A safety copy of the current draft is kept first, in Site care → Backups.",
])

# ------------------------------------------------------------------ 15 CANNOT
ch("What needs help outside the studio", "These need a code change, or a change in GitHub or Supabase. Ask for them as a new task.")
bullets([
  "<b>New kinds of things</b>: new section types, background effects, animations, modal types, flow behaviours, or fonts beyond the lists offered.",
  "<b>The studio itself</b>: its tabs, fields and layout.",
  "<b>Areas of a role</b>: the list of areas a role can have (Text and pictures, Design, Library…) is fixed; new areas need a code change.",
  "<b>Library files on GitHub</b>: adding files to <code>public/library/</code>, new category folders and deleting files is done on GitHub (the studio opens the right page). GitHub takes up to 25 MB per file.",
  "<b>Email alerts</b> for new messages or presentation opens: they need an email service and a small server function. Until then, watch the Inbox and Clients badges.",
  "<b>The Gemini key and AI limits</b>: the key is a Supabase secret; the daily limit per editor is a Supabase setting (<code>AI_DAILY_LIMIT</code>).",
  "<b>Hosting, domain and Supabase plan</b>: the site runs on GitHub Pages and the free Supabase plan. If Supabase ever pauses, restore it in the Supabase dashboard. GitHub turns scheduled jobs (the keep-alive and the 15-minute static-pages check) off after 60 days without changes to the repository: open Actions on GitHub and press <b>Enable workflow</b>.",
  "<b>Posting to social media</b>: the Social tab prepares posts, pictures and videos; you post them yourself.",
])

# ------------------------------------------------------------------ APPENDIX ANIMATION
ch("Appendix: animation and effects", "Where each effect is set. Set it once for everything in Design → Global style and Design → Animation; change one thing by opening it and picking Custom.")
table([
  ["Timing (who appears when)", "Seconds from when the slide, section or modal starts; lower comes first. On Hero, Hero carousel and each slide, Timeline, Flow strip, Division and Modals."],
  ["Carousel slides", "Global style → Every carousel and slide: transition (Light wipe, Crossfade, Slide, Zoom through), seconds per slide, slow zoom, filter and colours. Override per carousel and slide in Content → Carousels."],
  ["Titles", "Animation → Title reveal: Letter by letter, Word by word, Fade up, Blur in."],
  ["Flows", "Global style → Every flow, or Flows → Animation and timing: Rise, Fade, Scale, Blur, Slide, Flip, Pop, None; duration, gap, start delay. Each item can animate on its own."],
  ["Buttons", "Animation → Button glow (0 = off)."],
  ["Sections on scroll", "Global style → Section entrance and exit, or a section's More options → Animation. Entrance: Rise, Fade, Scale up, Zoom in, Blur, Slide, Tilt, Skew, Wipe, Circle opens, Open from the centre, Each part in turn. Exit: Fade, Shrink, Blur, Parallax, Darken, Fold back, Slide away."],
  ["Titles and title icons", "Global style → Titles and title icons (font, size, weight, colour; icon size, position, colour), or a carousel's, slide's or section's own."],
  ["Headings, icons, logo, buttons", "Global style → Headings, icons and cards, or a section's Icon, text, logo and button. Heading styles and entrances, icon animations, logo and button entrances and movements, card hover."],
  ["Pictures", "Global style → Pictures: masks, reveals and hover. Reveal as it scrolls in (Wipe, Circle, Curtain, Blinds, Tiles, CMYK print pass…), a shape kept on the picture, and pointer effects."],
  ["Colour filters", "Global style → Image filter; override per Library item, carousel or slide."],
  ["Background effects", "Global style → Every section → Background effect, or a section's More options. 26 effects; colours, strength, speed, amount, size, direction, mouse reaction and a veil."],
  ["Modals", "Global style → Every modal, Animation → Modals, or one modal's Animation. Opening (Scan line, Fade, Scale up, Circle from the click, Curtain, CMYK print pass…) and closing."],
  ["Menu", "Global style → Header and Menu: link style, hover, full-screen menu opening, how links arrive, background, logo."],
  ["Logo and loader", "Logo → Silver logo (Shine); Site and titles → Loader: Reveal, Draw (needs SVG) or Pulse."],
  ["Light and dark mode", "Global style → Light and dark mode: what visitors start in, the sun and moon switch, light mode colours."],
  ["Overall feel", "Animation → Overall speed, Easing, Mouse parallax on heroes."],
], head=["Part of the site", "Where and what"])
tip("Visitors who prefer reduced motion see all of these at rest. Always check with Preview draft before you Publish.")

# ------------------------------------------------------------------ GLOSSARY
ch("Glossary", "Words used in the studio and in this manual.")
gloss([
  ("AI glossary", "Your approved wording for AI text (Content → AI glossary): names to always write the same way, names never translated, words never to use, closing lines and tone. The studio checks every AI answer against it."),
  ("Wish list", "Products and quantities a visitor chooses in a Shop section and sends you (Clients → Wish lists). Not a checkout: no payment."),
  ("MOQ", "Minimum order quantity: the smallest number a visitor can ask for of one product."),
  ("Draft", "Your working copy of the site. Every change saves here by itself. Visitors don't see it."),
  ("Live site", "What visitors see. It changes only when you press Publish."),
  ("＋ Add here", "The line between two sections. It opens the gallery of saved blocks, ready-made templates and section types, and adds your pick exactly there."),
  ("Look (copy and paste)", "A section's own colours, sizes, animation, effects, heading style, icon placement and timing, without its words or pictures."),
  ("Recipe", "Several sections added together from the ＋ gallery, in order."),
  ("Edit on page", "A button in the live preview bar. Tap text or a picture on the page and its box opens in a panel beside the preview. You can also add, duplicate, hide and delete sections, cards and parts there, with Undo."),
  ("Publish", "Copies the draft to the live site. Every publish is kept as a version."),
  ("Preview draft", "Shows the whole draft site in the browser, without publishing."),
  ("Live preview", "A small window beside the studio that shows the draft and updates as you edit."),
  ("Page", "One address on the site (for example #agency), made of sections."),
  ("Section", "One block of a page: a hero, a card grid, a call to action, a photo…"),
  ("Breadcrumbs", "The small Home › Page trail under the header, and Home › Page › Modal in a modal."),
  ("Banner", "A shorter band at the top of a page instead of the hero: a picture or colour, a title, a subtitle and a button."),
  ("Name labels", "Tags on the live site naming each page, section, block, flow and modal, each opening it in the studio. Only for you, on your browser."),
  ("Hero carousel", "The large picture slideshow at the top of a page. Each picture is a slide."),
  ("Slide", "One screen of a carousel, with its own picture, texts, flow and timing."),
  ("Flow", "A row of buttons, text or icons under a title, separated by small marks. It can behave as a row, tabs or reveal panels."),
  ("Modal", "A panel that opens over the page when a visitor clicks something."),
  ("Label", "A short name for a section, so buttons can jump to it (#page/label)."),
  ("Global style", "The look for the whole site. Items follow it unless set to Custom."),
  ("Custom", "Gives one item its own setting instead of following Global style."),
  ("Library", "All pictures, videos, articles and scenes, sorted into categories."),
  ("Placeholder", "A generated picture that holds a place until a real photo is added."),
  ("Alt text", "A short description of a picture, read by screen readers and search engines."),
  ("SEO", "Search engine optimisation: names and descriptions that help search engines understand the site."),
  ("Overlay / filter", "A colour or gradient laid over pictures."),
  ("RTL", "Right to left, the direction Arabic is written in."),
  ("Client / lead", "Someone you work with (client) or may work with (lead), kept in Clients and leads. Never shown on the public site."),
  ("Presentation", "A small website for one client or lead at #for/client-code: a proposal, an offer, a showcase or anything else. (Called a proposal before.)"),
  ("Client sign-in", "A username and password you give a client, so they can open their presentations at #client."),
  ("Reference group", "A saved set of past work (pictures, videos, PDFs) you can add to any presentation."),
  ("Frozen", "A presentation that keeps a fixed copy of its service pages instead of following the site."),
  ("Role", "What a person on the team may do in each area: None, View, Edit or Publish."),
  ("Change log", "The list of who changed what and when, with Undo for each round of edits."),
  ("Send for approval", "What someone who can edit but not publish presses instead of Publish."),
  ("Advanced", "The closed line at the end of a group with the settings most people seldom change."),
  ("Trail", "The row at the top of the studio that shows where you are; each step is a button."),
  ("Snapshot", "A version of the draft saved by hand in Backups, without publishing."),
  ("Backup file", "One file on your computer with the draft, live site, Social plan and presentations."),
  ("Keep-alive", "A daily GitHub job that stops the free Supabase project from pausing."),
  ("Supabase", "The online database that stores the site settings, uploads, messages, clients and presentations."),
  ("GitHub", "Where the site's code and some library files are kept, and from where the site is published."),
  ("Gemini", "Google's AI service used by Write with AI, on its free plan."),
  ("Edge function / secret", "A small server program in Supabase, and a private key stored there (for example GEMINI_API_KEY)."),
  ("WebP", "A picture format that is smaller than JPG at the same quality."),
])
