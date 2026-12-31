# Dorma pages and sections

How to use this file:

1. Every block starts with a line of three dashes: ---
2. A block that starts with "Page:" makes a new page. Every "Section:" block after it adds
   a section to that page, in order, until the next Page block.
3. Sections at the top, before any Page block, go to the page you pick in the studio
   (handy for adding a few sections to a page you already have).
4. In the studio, open Content › Import, choose "Pages and sections", and pick this file.
   You will see every page and section before anything changes.

Page lines:

- Page: the page title (shown in the menu). Page (Arabic): if needed.
- Address: the end of the page's link (#agency). Empty makes it from the title.
- Layout: Cinematic, Index or Console.
- Menu: yes to show it in the menu.

Section lines:

- Section: the section type. One of: Hero carousel, Hero, Banner, Division, Chapters, Numbers, About, Clients,
  Card grid, Accordion, Timeline, Flow strip, Wide banner, Call to action, Blog posts, Text article,
  Feature list, Testimonials, Quote request form, Contact form, Catalog, Image (Photo only), Video, Services, Shop, Your picks, Logo, Photo grid,
  Cards, Image and text, Questions and answers, Team, Logo wall, Steps, Saved block.
- Saved block: the name of a block made in the studio (Blocks, flows and modals → Blocks). It is placed linked:
  edit it once under Blocks and every page that shows it changes.
- Hidden: yes adds the section hidden (you can show it later with one tap in Pages).
- Any text line can have an Arabic twin on its own line: "Title (Arabic): …".
- Images: a file path (exhibitions/booth-01.jpg), a name as shown in the Library, or an https:// link.
- Flow: the name of a flow, or the flow's items listed underneath (see flows.md).
- Buttons: [Label](target). Targets: modal:name, page:address, post:address, slide:2, https://…
- Lists (chapters, linked items, cards, rows, figures, clients, slides): one item per line starting with "- ",
  and that item's own lines indented by two spaces under it.
- Timing and colour settings are set in the studio after the import.
- Icons by titles, Hide the subtitle / title / text, and the logo and button blocks of any section are set
  in the studio (Pages → section → Icon, text, logo and button). Cards and rows also take
  "Hide the subtitle: yes" and "Hide the text: yes".

The example below shows every section type. Delete the ones you don't need.
Everything above the first --- line is ignored.

---
Page: Exhibitions
Page (Arabic):
Address: exhibitions
Layout: Cinematic
Menu: yes

---
Section: Hero
Number: 01
Eyebrow: Exhibitions & Booths
Title: Turn your space into a brand experience
Short paragraph: Concept, construction, graphics, displays and presentation materials, connected around your objectives.
Height: Tall
Background image: Placeholder · City
Flow:
- [See our booths](modal:md-booths)
- [Talk to us](modal:md-quote)

---
Section: Banner
Hidden: yes
Eyebrow: Exhibitions & Booths
Title: Booths that stop people
Subtitle: A shorter band at the top of a page, instead of the hero.
Button: [Talk to us](modal:md-quote)
Background picture: Placeholder · City
Height: Medium (about 400 px)
Align the words: Start

---
Section: Hero carousel
Default image: Placeholder · Nebula
Move to next slide automatically: yes
Show counter and timecode: yes
Slides:
- Title: Put your brand where people experience it
  Eyebrow: Exhibitions
  Short paragraph: Booth concepts, construction, graphics and displays.
  Background image: Placeholder · City
  Stay on this slide: no
  Flow:
  - [See our booths](modal:md-booths)
  - [Talk to us](page:contact)
- Title: Give your idea a clear direction
  Eyebrow: Agency
  Short paragraph: Creative concepts, brand storytelling, logo and visual identity.

---
Section: About
Number: 02
Eyebrow: Why it matters
Statement: Your booth should help visitors understand *who you are* and why they should stop.
Image: Placeholder · Ridges
Link: [More about the Agency](page:agency)

---
Section: Division
Number: 01
Eyebrow: Dorma Print & Production
Title: Turn the idea into things people can see and hold.
Short paragraph: Printed materials, giveaways, packaging, and booths.
Button: [Agency services](modal:md-agency-services)
Image on the right: no
Linked items:
- Title: Printing Services
  Brief: Digital, offset, large format, and UV printing.
  On click: page:printing
- Title: Booth Construction
  Brief: From an allocated space to a considered presence.
  On click: page:booths
Image: Placeholder · City

---
Section: Chapters
Chapters:
- Title: We have a space at an exhibition. How do we make it count?
  Text: We connect the concept, construction, graphics, displays, and presentation materials.
  Bullet points:
  - Booth design and build
  - Graphics and displays
  Caption items:
  - Concept
  - Build
  More button: [See our booths](modal:md-booths)
  Image: Placeholder · Ridges

---
Section: Numbers
Number: 03
Eyebrow: Dorma at a glance
Style: Meters
Figures:
- Label: Years since 2000
  Value: 26
  Meter: 65
- Label: Divisions
  Value: 2
  Meter: 30

---
Section: Clients
Number: 04
Eyebrow: Selected clients
Style: Logo grid
Clients:
- Name: [Client name]
  Sector: [Sector]
  Since: [Year]
  Work: [What we did]

---
Section: Card grid
Heading: Different materials. A consistent identity.
Show tag filters as a flow: yes
Cards:
- Title: Print & Packaging
  Code: PR-01
  Tag: Print
  Text: Digital and offset printing, large-format printing, labels and packaging.
  On click: modal:md-giveaways
  Image: Placeholder · Ridges detail
- Title: Signage & Brand Applications
  Code: SG-02
  Tag: Signage
  Text: Indoor and outdoor signage, illuminated signs, vehicle branding.

---
Section: Accordion
Number: 05
Eyebrow: Two divisions
Rows:
- Title: Agency
  Tags: Concepts, Design, Content
  Text: Develop the idea, shape the message, and plan the experience.
  More button: [Explore the Agency](page:agency)
  Image: Placeholder · Ridges detail

---
Section: Timeline
Number: 06
Eyebrow: How we bring it together
Statement: Every brief has its own audience, priorities, and practical considerations.
Timeline flow: Default process flow

---
Section: Flow strip
Eyebrow: Explore
Heading: Where would you like to start?
Flow:
- [Agency](page:agency)
- [Printing & Production](page:production)

---
Section: Wide banner
Caption items:
- Concept
- Construction
- Finish
Image: Placeholder · Ocean motion

---
Section: Blog posts
Heading: Latest from the production floor
Only this category: Exhibitions & Booths
Most posts to show: 6
Show category filters as a flow: no
Style: Cards

---
Section: Text article
Eyebrow: Guide
Heading: Planning your stand
Text:
A clear brief saves time on every stage that follows.

## Before you start

- Who do you want to meet?
- What should happen at the stand?

---
Section: Feature list
Eyebrow: Booth Production
Heading: Services
Columns: 3
Items:
- Booth design and 3D visualization
- Custom booths
- Reusable modular booths

---
Section: Testimonials
Eyebrow: Sample testimonials
Quotes:
- Quote: The booth was ready before the doors opened.
  Name: Sample client
  Role or company: Sample testimonial

---
Section: Quote request form
Heading: Request a Quote
Service: Booth Production

---
Section: Contact form
Eyebrow: Contact
Heading: Send us a message
Heading (Arabic): أرسل لنا رسالة

---
Section: Catalog
Heading: Business Giveaways & Packages
Short paragraph: Browse individual items and packages.
Filter names:
- Item Type
- Package Type
- Price Range

---
Section: Call to action
Heading: What are you planning next? Let's bring it to life.
Button: [Contact Dorma](modal:md-quote)
Button size: Large
Button style: Site button
Align: Start

---
Section: Image
Photo: Placeholder · Ocean motion
Mask shape: Arch
Opacity: 0.85
Height: Wide 16:9
Size: Medium
Align: Centre
Black and white: no
Moves with the scroll: 12

---
Section: Video
YouTube link: https://www.youtube.com/watch?v=aqz-KE-bpKQ
Heading: See how we work
Size: Large
Shape: Wide 16:9
Caption under the video:
- Behind the scenes

---
Section: Shop
Eyebrow: Shop
Heading: Our products
Layout: Grid of cards
Filters: Above the products

---
Section: Your picks
Heading: Your picks
Title when nothing is picked: Nothing picked yet
Text when nothing is picked: Tap the heart on anything you like.

---
Section: Services
Eyebrow: Services
Heading: What we do
Layout: Columns
Groups:
- Group name: Dorma Agency
  Group button, e.g. More: [More](modal:md-agency-services)
- Group name: Print & Production
  Group button, e.g. More: [More](modal:md-nbqje7)

---
Section: Logo
Height in px: 140
Align: Centre
Entrance: Pop
Keeps moving: Light sweeps across

---
Section: Photo grid
Heading: Our work
Photos: Fills itself from Library categories
Library categories:
- Exhibitions
Filter buttons: By Library category
Layout: Even grid
Columns: 4
Columns on phones: 2
Click a photo to enlarge it: yes

---
Section: Cards
Eyebrow: Services
Heading: What we offer
Columns: 3
Card style: Boxed
Cards:
- Heading: Booth design
  Text: Concepts and 3D visuals before anything is built.
  Button: [See booths](page:booths)
- Heading: Printing
  Text: Digital, offset and large format.

---
Section: Image and text
Eyebrow: How we work
Heading: One team from idea to installation
Text: We plan, design, print and build, so *nothing is lost* between steps.
Bullet points:
- Concept and design
- Production and printing
Button: [Talk to us](modal:md-quote)
Picture or video: Placeholder · Ridges
Picture side: Picture on the right
Picture and text widths: Picture 1/3

---
Section: Questions and answers
Heading: Questions and answers
Questions:
- Question: How early should we start planning a booth?
  Answer: Write the answer here.
- Question: Can you deliver outside the city?
  Answer: Write the answer here.
Allow several answers open at once: no

---
Section: Team
Heading: Our team
Shape: Portrait
People:
- Name: [Name]
  Role: [Role]

---
Section: Logo wall
Heading: Trusted by
Style: Grid
Logo height in px: 48
Grey until the pointer is on it: yes

---
Section: Tabs
Eyebrow: Dorma Agency
Heading: What we do
Tab style: Underline
Move to the next tab every … seconds (0 = only when clicked): 7
Tabs:
- Tab name: Creative & Design
  Text: Brand identities, campaigns and print-ready artwork.
  Button: [Explore](page:creative-design)
- Tab name: Digital Marketing
  Text: Content and campaigns for social media and the web.
  Button: [Explore](page:digital-marketing)

---
Section: Before and after
Heading: What changed
Before picture: Placeholder · Ocean motion
After picture: Placeholder · Ridges
Handle moves: Sideways
Size: Large
Align: Centre

---
Section: Moving strip
Look: Outlined words
Between items: Star
Speed: Slow
Items:
- Words: Branding
- Words: Printing
- Words: Signage
- Words: Booths

---
Section: Tile grid
Heading: Featured work
Columns: 4
Tiles:
- Size: Large (2 × 2)
  Heading: Booths
- Size: Small (1 × 1)
  Heading: Signage
- Size: Wide (2 × 1)
  Heading: Giveaways

---
Section: 3D slider
Heading: Our work
Effect: Coverflow (pictures turn towards you)
Slides: Pictures from Library categories (fills itself)

---
Section: 3D object on scroll
The object: Product box

---
Section: 3D opening (one large model)
Title: Built to be noticed
Layout: A very large title behind the model

---
Section: 3D model gallery (pick one to turn it)
Heading: Our products in 3D

---
Section: 3D tour (points to tap on a model)
Heading: Look around the booth

---
Section: 3D service menu (your services, each with a model)
Heading: What we make

---
Section: Animation
Heading: Ideas that move
Words: Beside it, animation at the end

---
Section: 3D hero
Title: Printed to be seen
Effect: Waving print sheet
Height: Tall

---
Section: Project brief form
Heading: Tell us about your project
Ask the quantity: yes
Ask when they need it: yes

---
Section: Print order forms
Heading: Order your printing

---
Section: Solution finder
Heading: What can we help you with?

---
Section: What are you planning?
Heading: What are you planning?
Occasions:
- Occasion: An exhibition
- Occasion: A new shop or office

---
Section: You may also like
Eyebrow: See also
Heading: You may also like

---
Section: Materials and finishes explorer
Heading: Materials and finishes
Materials:
- Material: Material name

---
Section: Coming soon
Small line above the title: Limited time
Title: Your offer here
Text under it: One clear line about the offer.
Words on the WhatsApp button: Ask about this offer
Show the last day: yes

---
Section: Branches
Heading: Our branches

---
Section: Prints itself
Title at the end: It ends in your hands

---
Section: Very big title with a wide picture
Title: Say it in one line

---
Section: One sentence that inks in while scrolling
The sentence: One team, one roof

---
Section: Swatch book
Heading: Say it in one line

---
Section: Prints that pile up
Heading: Say it in one line

---
Section: Loose sheets
Heading: Say it in one line

---
Section: Words beside a picture that follows them
Title at the top: Say it in one line

---
Section: Tear-off ticket contact
Heading: Say it in one line

---
Section: Walk in through your name
Title at the end: Be seen

---
Section: Full-screen picture with a giant title
Title: Say it in one line

---
Section: Pictures along a road
Heading: Say it in one line

---
Section: Giant list of services
Heading: Say it in one line

---
Section: Full screens, one after the other
Heading: Say it in one line

---
Section: Tall panels that open wide
Heading: Say it in one line

---
Section: Giant contact lines
Heading: Say it in one line

---
Section: Turning cube of your pictures
Title: Say it in one line

---
Section: A frame that opens into a full scene
Title: Say it in one line

---
Section: Picture tiles that open
Heading: Say it in one line

---
Section: Services as scenes of a film
Heading: Say it in one line

---
Section: Frames that open like curtains
Heading: Say it in one line

---
Section: Cards in a spotlight
Heading: Say it in one line

---
Section: Contact beside an open form
Heading: Say it in one line

---
Section: Giant title behind a 3D model
Title: Say it in one line

---
Section: Title in a soft panel with a model or picture
Title: Say it in one line

---
Section: Services with a 3D model beside them
Heading: Say it in one line

---
Section: Product tiles
Heading: Say it in one line

---
Section: Pictures standing on shelves
Heading: Say it in one line

---
Section: Rounded colour cards
Heading: Say it in one line

---
Section: Soft contact panel
Heading: Say it in one line

---
Section: A poster that breaks into your services
Title: Say it in one line

---
Section: Title among blocks of colour
Title: Say it in one line

---
Section: Services that fall into place
Heading: Say it in one line

---
Section: Chequerboard of pictures and words
Heading: Say it in one line

---
Section: Posters sliding past each other
Heading: Say it in one line

---
Section: Three posters
Heading: Say it in one line

---
Section: Contact as big colour blocks
Heading: Say it in one line

---
Section: Magazine cover
Title: Say it in one line

---
Section: Article opening
Title: Say it in one line

---
Section: Contents page of your services
Heading: Say it in one line

---
Section: Services as magazine spreads
Heading: Say it in one line

---
Section: Pictures laid out like a magazine
Heading: Say it in one line

---
Section: Three columns
Heading: Say it in one line

---
Section: Postcard contact
Heading: Say it in one line

---
Section: Carousel in the page's style
Heading: Say it in one line

---
Section: Opening made of moving dots
Title: Say it in one line

---
Section: Your work on a computer, tablet and phone
Title: Say it in one line

---
Section: Printed cards that reveal
Heading: Say it in one line

---
Section: Print the webpage
Title: From your screen to paper

---
Section: CMYK reveal
Title: Four inks, every colour

---
Section: Print and cut
Title: Cut to any shape

---
Section: Binding
Title: From loose sheets to a booklet

---
Section: Content factory
Title: One idea. Every format.
Ideas:
- New collection
- Join our event

---
Section: Knowledge hub
Title: Say it once, in one place

---
Section: Connected ecosystem
Title: One business. One digital ecosystem.

---
Section: Physical to digital
Title: Print that keeps talking

---
Section: Update once
Title: Change it once

---
Section: I need help with
Start of the title: I need help with

---
Section: Two doors
Heading over the doors: Two teams, one roof

---
Section: Photos on the table
Heading: Go on, move things around

---
Section: Conversation
Heading: Who are we?

---
Section: Piled cards
Heading: What we do

---
Section: Soft shape
Title: Say it in one line

---
Section: Chat contact
Heading: So, what are you planning?

---
Section: Your name on it
Heading: Your name on it

---
Section: Pick one
Heading: Which one suits you?

---
Section: Photo steps
Heading: How it is made

---
Section: Video in a phone
Title: See us at work
YouTube link: https://www.youtube.com/shorts/dQw4w9WgXcQ

---
Section: Moving dots that become a video
Title: Watch how it is made
YouTube link: https://www.youtube.com/shorts/dQw4w9WgXcQ

---
Section: Paper sizes guide
Eyebrow: Paper sizes
Heading: Which size do you need?

---
Section: Free layout
Eyebrow: Free layout
Heading: Place anything anywhere

---
Section: Steps
Heading: How it works
Style: Numbered line
Steps:
- Title: Brief
  Text: Tell us what you need.
- Title: Design
  Text: We share ideas and samples.
- Title: Deliver
  Text: On site, on time.

---
Section: Checklist to an enquiry
Heading: What do you need?

---
Section: Photo with points to tap
Heading: Look closer
Text: Tap a point to see what we design and make.

---
Section: Scratch to reveal
Heading: Scratch and see
Text: Something is waiting under the foil.

---
Section: Magnifying glass over a photo
Heading: The finish up close

---
Section: Specifications
Heading: Specifications

---
Section: Sets and bundles
Heading: Sets

---
Section: Search box
Heading: Search

---
Section: Open board of projects
Heading: Our work, spread out

---
Section: Picture or video inside giant words

---
Section: Tunnel of posters
Heading: Walk through what we do

---
Section: Glass cards over a soft scene
Heading: What can we do for you?
