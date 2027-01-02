import { addBlog, blogState } from './blogline';
import { OPEN } from './openstate';
import { styleKind, lookStyle } from './secstyle';
import { factSheetCard } from './factsheetui';
import { syncFacts } from './companyfacts';
import { showKind } from './flowshowmodel';
import { flowShow } from './flowshow';
import { carouselFolds, carouselPlace, placeNow } from './carouselfields';
import { doneLine } from "./pubtime";
import { watchPublish, publishRow } from './pubwatch';
import { openColourMap } from './colourmapui';
import { subtitlesCard } from './subspanel';
import { palettesCard, fineTuneCard, matchingCard } from './palettespanel';
import { backgroundBox } from './quickbgpanel';
import { moodsParts } from './moodspanel';
import { PALETTES as OLD_PALETTES } from './palettes';
import { LIBRARY_BASE, REPO_BRANCH, REPO_URL } from '../config';
import { setSiteMode, libraryUrl, mediaUrl, modelThumb, flowBlock, hexOk, iconSvg, LANGS, isTx, plain, setDocLang, TIMING_PARTS, $, $$, ARROW_SVG, applyTheme, categoryLabel, clone, esc, fmtDate, h, libPathOk, mediaBox, mediaNode, overlayCss, overlayEl, renderFlow, revealTitle, sanitizeSvg, uid, LOGO_PLACES, cleanLogoSvg, logoNode, logoFor } from './core';
import { gsap } from 'gsap';
import { hiddenBy, insteadNow, isSpot } from './spotlight';
import { spotCard, spotPics, spotTiles, spotWord } from './spotpanel'; // Spotlight pages: a temporary page instead of the site or before it
import { Store, Social, loadSocial, scheduleSocialSave, Badges, loadBadges, draftDiffers, loadDraft, media, normalize, publishDraft, publishCheck, route, scheduleSave, startDraftWatch, signIn, signOut, signedInEmail, cantPublish, requestApproval, listSites, copyFilesToSite, filesOnOtherSites, DormaLib } from './store';
import { takeFile, takenFrom, fromDorma, storedFiles } from './sharedlib';
import { SYSTEM_NAME, SYSTEM_TABS, isSystem } from './dormax';
import { kindTab } from './anyfile';
import { anyFileBox, goSee } from './anyfilepanel';
import { followDormaX } from './fromsystempanel';
import { sharing, dormaView, readDorma, dormaFoldersCard, sourceSwitch, dormaWait } from './sharedlibpanel';
import { boardOnlyPerms, loginName, panelLevel, wordsOnly, WORD_KEYS, areaName } from './roles';
import { panelTeam, panelRoles, panelChangeLog } from './teampanel';
import { Site, closeModal, disposePage, openModal } from './site';
import { IMPORTERS, buildIcons } from './mdimport';
import { widthLabel, WIDTHS, clampWidth, widthChoice, pickWidth } from './sectionwidth';
import { LIGHT_DORMA, ITEM_ICON, A, OPT, OV_PRESETS, SECTION_BLANK, SECTION_TYPES, STARTER, snapshotStyle, applyStyle, resetOverrides, defaultCategory, ensureCategory, mediaSlots, mediaUsage, slotCategory } from './data';
import { decoParts, itemTextFields, ITEM_POS, pageCardLook } from './decoeditor';
import { overridePlaces } from './overrides';
import { siteEdges, edgesFor, edgeWords, STRIPE_DEFAULTS } from './edges';
import { serviceRecords, serviceLookSettings } from './servicelook';
import { colourAllServices } from './iconsource';
import { DECO_DEFAULTS } from './extras';
import Sortable from 'sortablejs';
import { armedSortable } from './dragarm.js';
import { loaderLogo, markHtml, previewLoader } from '../loader';
import { optimizeImage, uploadSettings, fmtBytes, UPLOAD_FORMATS, MAX_UPLOAD_BYTES } from './optimize';
import { LIBRARY_ACCEPT, isModelFile, libraryRefuses, modelAccept, uploadAccept, uploadKind, videoUploadType, uploadCategory, uploadDoneText } from './deviceupload';
import { labelKey } from './jump';
import { PDF_MAX_BYTES, PDF_BIG_BYTES, pdfPages } from './proposalrefs';
import { borrowedMedia, makeOwnCopies, SORTS, sortMedia, findDuplicates, bytesOf, fileNameOf, extOf, seoSlug, renamedAssetPath, parseMediaLink, linkOk, planFill } from './libtools';
import { FX, FX_OPTIONS, FX_DEFAULTS, fxPreview } from './fx';
import { previewImage, previewSection, previewModal } from './motionfx';
import { featherFor } from './feather';
import { photoLookSiteCard, photoLookSectionFields, photoLookCard } from './photolookpanel'; // photo looks: blend, glow, black and white, duotone, frosted frame, cut-out
import { photoLookFor, PHOTO_TONES, PHOTO_BLENDS, PHOTO_GLOWS, PHOTO_GLASS } from './photolook';
import { paintLook } from './photolooksite';
import { panelSocialCal, panelSocialSet } from './socialpanel';
import { panelPost, openPost } from './postpanel';
import { panelCarousel, openCarousel } from './carouselpanel';
import { savedParts, savedPanel } from './adcarousels';
import { panelCarouselLib, saveFromPage } from './carousellibpanel';
import { panelVideo, panelSaved } from './makerpanel';
import { panelVideoTemplates } from './vtpanel';
import { watermarkCard, watermarkMany } from './watermarkpanel';
import { canWatermark } from './watermark';
import { pictureEditCard } from './picturepanel';
import { canEditPicture } from './pictureedit';
import { panelMockups, mockupCard } from './mockuppanel';
import { POST_KINDS, postState, kindOf as postKind, byNewest, upcoming, toLocalInput, fromLocalInput, untilText } from './schedule';
import { typePicker, kindOf, registerLists, registerList, setTileLook } from './typepick';
import { FAMILIES } from './trymodel';
import { openTry, stopTry, tileLook, tryField } from './trypanel';
import { panelOutline, OIC } from './outline';
import { tabSay } from './tabinfo';
import { panelConnections } from './connpanel';
import { STYLE_PAGE } from './styleguide';
import { mountLivePreview, sectionInView } from './livepreview';
import { applyStudioLook, stepItem } from './studiolook';
import './studiolook.css';
import { applyStudioText, comfortTools, mountComfort, closePop, openPop, revealEl, pager, pageInfo, advOn, advSummary } from './comfort';
import { aiButton, aiEnabled, panelAI, panelArchive, toText, fromText } from './ai';
import { panelGlossary } from './glossarypanel';
import { panelSvcRefs } from './svcrefsui';
import { slideIdeasCard } from "./slideideaspanel";
import { articleCard, articleSectionsCard } from './articlepanel';
import { mountVoice } from './voice';
import { DESCRIBE_KEYS } from './aitext';
import { panelProposals } from './proposalpanel';
import { panelPortfolio } from './portfoliopanel';
import { panelClients } from './clientpanel';
import { panelShop } from './shoppanel';
import { panelCatalogues } from './cataloguepanel';
import { catalogueName } from './shop';
import { panelWishlists } from './wishpanel';
import { panelPrintCosts } from './printcostpanel';
import { panelHealth, panelBackups } from './carepanel';
import { panelSeo, shareCard } from './seopanel';
import { panelDeliver } from './deliverpanel';
import { panelSites, siteSwitcher, startWizard } from './sitespanel';
import { publishWarning } from './sitekits';
import { panelStock } from './stock';
import { categoryEditor, createFromServices, hasServices } from './catpanel';
import { openPagePlan } from './pageplanpanel';
import { panelDaVinci, openDaVinci } from './davincipanel';
import { myPages } from './davincikeep';
import { autoPopupOk } from './servicesfill';
import { panelNeeds } from './needspanel';
import { panelBranches } from './branchpanel';
import { panelPrintForms } from './printformspanel';
import { addStandard } from './printforms';
import { pickedCategory, serviceTop, watchServices } from './followui';
import { panelCategories, smartBox, buildRow, slotAuto } from './smartpanel';
import { typeChips, typeGroup, inTypeGroup, badgeFor, fmtDuration, needsDuration } from './libkinds.js';
// Pages and content → Services and categories, auto pictures (smartfill.js)
import { folderCategory, folderWanted, shownCategories, isSubCategory, inCategory, levelMark, catDepth, catChain, isServiceCat } from './libcats';
import { panelInbox, panelInboxSettings } from './inboxpanel';
import { mountWayfinding } from './phonenav';
import { contactStatus, siteContacts, siteTarget } from './contact';
import { formPlaces, placeLabel, quickKind, applyQuick, formModal } from './ctaquick';
import { panelBottomBar } from './barpanel';
import { panelWaButton } from './wapanel';
import { isLottieName, looksLottie, SMOOTH_FEELS, TEXT_IN, SHAPE_KINDS, LINE_KINDS, SHAPE_SIDES, VIEWER_KINDS, SHAPE_DEFAULTS } from './motionlibs';
import { iconAdder, iconSearchBox, filterIcons, groupOf as iconGroupOf } from './iconpanel';
import { ensureIcon, packNotInSite, matchIcons } from './iconpack';
import { panelBlocks, placementBody, placementTitle, saveAsBlockBar, newSaved } from './blockpanel';
import { FRESH_OPTIONS } from './fresh';
import { addBlock, PAGE_STARTERS, shownStarters, starterSections, starterHero, shownTemplates, MODAL_TEMPLATES, setTemplateFit } from './blocks';
import { fitTemplate } from './templatefit';
import { openQuickAdd, gapButton, moveButton, keyboardMoves, shortName } from './quickadd';
import { insertAt } from './pagetools';
import { makeDraftHistory, replaceInPlace, undoScope, undoTargets, planBefore } from './history';
import { sectionMenuItems, bulkBar, pageLookButtons, undoTools } from './sectiontools';
import { pagesBulkButton, pagesBulkCard } from './pagebulkpanel';
import { postsBulkButton, postsBulkCard } from './postbulkpanel';
import { lookBadge, openLook, siteColoursButton, customPlacesCard, undoToast } from './sitestylepanel';
import { lookStatus } from './sitestyle';
import { mountPageEdit } from './pageedit';
import { askDraftConflict } from './conflictdlg';
import { reloadFresh, openLiveFresh, watchStudioVersion, staticCopyLag } from './studiofresh';
import { changeList } from './navmodel';
import { pageWideCard, pageOpensCard } from './pagewide';
import { fillCard, fillButton } from './fillpanel';
import { richBar, markKeys } from './richedit';
import { RICH_KEYS } from './richtext';
import { panelLangCheck } from './langpanel';
import { panelReplace } from './replacepanel';
import './richedit.css';
import './studiofresh.css';
import { CRUMB_SEPS } from './crumbs';
import { topKind, switchTop } from './banner';
import { labelsOn, setLabelsOn, takeStudioGo, studioSectionName, autoSectionName } from './namelabels';
import { debugOn, setDebug } from './debugswitch'; // debug mode: debugmode.js, debugsite.js
import { askConfirm } from './confirmdlg';
import { allLabels, addLabel, labelMany } from './labels';
import { picLabelsOn, setPicLabels } from './piclabels'; // Design → Carousels → Show each picture's category
import { DIVISIONS, divisionFilter, setDivision } from './mediadivision';
import { isMarked, markMany, markFilter, strictMarked } from './webmark';
import { postCovers } from './smartfill';
import { withoutSocial, countSocial, isSocialFile, socialCats } from './socialfiles';
import { RHYTHMS } from './rhythm';
import { openReplace } from './relinkdlg';
import { scaleCard, scaleBadge } from './typescalepanel';
import { glanceCard } from './glancepanel';
import { TONE_OPTIONS } from './modeltone';
import { changeMapCard } from './changemappanel';
import { categoryDrop, DRAG_TYPE } from './catdrop';
import { LIB_SIZES, clearFilters, filtersOn, libSize, markCounts, markWords, setLibSize, sizePx } from './libcount';
import { tabRow, comboOf, partsShown, tabHeads } from './tabcombos';
import { scaleOn } from './typescale';
import { WORKSPACES, workspaceOf, groupsForWorkspace } from './workspaces';
import { applyPageTheme } from './pagethemes';
import { STYLES } from './stylekit';
import { starterDrawing } from './typepick';
import { siteStylesCard, makeStylePage } from './stylespanel';
import { askName } from './askname'; // real names for everything new (names.js)
import { nameIssue, addressFrom, titleWith, sectionSuggest, setAddress, uniqueName } from './names';
import { isTest } from './testpage'; // the Test page: try something new full screen
import { openTest, testBar, tryIt } from './testpagebar';
import { namesToFix } from './namespanel';
import { newerLine, newerMark } from './newerui'; // sections with a newer design (newerdesign.js)
import { readyTiles } from './readypanel';
import { mainTiles, openMain } from './maintemplatespanel'; // the seven complete templates (maintemplates.js)
import { MAIN_TEMPLATES } from './maintemplates';
import { pageChangeCard } from './pagechangepanel';
import { glbIssue, isModelName, modelParts } from './turn3d';
import { modelCard, artworkRows } from './modelpanel';
import { modelShot } from './modelview';
import { isReadyRef, settleModel } from './modelsections';
import { modelPlaces } from './modelplaces';
import { photoPlaces } from './photoplaces';
import { cutOutline } from './cutoutline';
import { MODELS_CATEGORY, MODELS_LABEL, addReadyModels, missingReady, readyItem, readyModel } from './readymodels';
import { motionLevelCard, backdropPicker, pageThemeCard } from './designphase5panel';
import { followSiteBackdrop } from './backdrops';
import { freeLayoutEditor } from './freelayoutpanel';
import { FRAMES, NO_FRAME_TYPES } from './frames';
import { panelCampaigns } from './campaignpanel';
import { panelPipeline } from './pipelinepanel';
import { panelContentPlan } from './contentplanpanel';
import { panelDish, boardOnly, dishBadge } from './dishboard';
import { panelCampaignResults } from './campaignresultspanel';
import { markField, markCard, revealBox } from './reveal';
import { sameFacts, startFacts, watchFacts } from './freshness';

/* ================= ADMIN STUDIO ================= */
const IC={
  fresh:'<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  site:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/></svg>',
  theme:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21a3 3 0 0 1 0-6h2"/></svg>',
  motion:'<svg viewBox="0 0 24 24"><path d="M3 12c3-6 6-6 9 0s6 6 9 0"/></svg>',
  media:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 6"/></svg>',
  icons:'<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M6 6l12 12M18 6 6 18"/></svg>',
  flows:'<svg viewBox="0 0 24 24"><rect x="2" y="9" width="6" height="6" rx="3"/><rect x="16" y="9" width="6" height="6" rx="3"/><path d="M10 12h.01M12 12h.01M14 12h.01"/></svg>',
  modals:'<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16M15 7h2"/></svg>',
  pages:'<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/></svg>',
  blog:'<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5z"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  plus:'<svg viewBox="0 0 16 16"><path d="M8 3v10M3 8h10"/></svg>',
  eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  up:'<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  x:'<svg viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg>',
  grip:'<svg viewBox="0 0 16 16"><circle cx="5" cy="4" r="1.3"/><circle cx="11" cy="4" r="1.3"/><circle cx="5" cy="8" r="1.3"/><circle cx="11" cy="8" r="1.3"/><circle cx="5" cy="12" r="1.3"/><circle cx="11" cy="12" r="1.3"/></svg>',
  carousels:'<svg viewBox="0 0 24 24"><rect x="6" y="5" width="12" height="14" rx="2"/><path d="M3 8v8M21 8v8"/></svg>',
  copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  eyeOff:'<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path d="M3 3l18 18"/></svg>',
  sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon:'<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
  down:'<svg viewBox="0 0 24 24"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg>',
  expand:'<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
  upload:'<svg viewBox="0 0 24 24"><path d="M12 16V4M6 9l6-6 6 6M5 20h14"/></svg>',
  social:'<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 10.9 15.8 7.1M8.2 13.1l7.6 3.8"/></svg>',
  pv:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2"/><rect x="11" y="10" width="8" height="5" rx="1"/><path d="M8 21h8"/></svg>',
  care:'<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.3-9.4C1.4 8.1 3.6 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.6 0 5.8 3.6 4.5 7.1C19.5 16.4 12 21 12 21z"/><path d="M3.5 12.5h4l1.7-3 2.6 6 1.9-3h6.8"/></svg>',
  inbox:'<svg viewBox="0 0 24 24"><path d="M3 13l2.6-7.2A2 2 0 0 1 7.5 4.5h9a2 2 0 0 1 1.9 1.3L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/></svg>',
  replay:'<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/></svg>',
  clients:'<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18"/></svg>',
  team:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.5 3-5.5 6-5.5s5.4 2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.4.3 4 2 4.5 4.9"/></svg>'
};
const PANELS=[["style","Whole look"],["davinci","Da Vinci"],["theme","Colours"],["text","Text"],["iconLook","Icons"],["buttons","Buttons"],["pictures","Pictures"],["layout","Sections"],["cards","Cards"],["headerMenu","Header and menu"],["motion","Motion"],["site","Site basics"],["branches","Branches"],["bottomBar","Phone bottom menu"],["waButton","WhatsApp button"],["logo","Logo"],["media","All files"],["missing","Missing pictures"],["stock","Free stock photos"],["mockups","Product mockups"],["icons","Icon library"],["blockLib","Saved sections"],["flows","Step buttons (flows)"],["modals","Pop-ups"],["pages","Pages"],["categories","Services and categories"],["needs","Solution finder"],["printForms","Print order forms"],["carousels","Carousels"],["blog","News and articles"],["import","Import from a file"],["ai","AI writer"],["glossary","Approved wording"],["svcRefs","Service facts for AI"],["replace","Replace everywhere"],["langcheck","Missing texts"],["aiArchive","Saved AI texts"],["pipeline","Sales pipeline"],["proposals","Presentations"],["portfolio","Portfolio PDF"],["clients","Clients and leads"],["wishlists","Wish lists"],["printCosts","Print price calculator"],["shop","Products"],["catalogues","Catalogues"],["contentPlan","Content plan"],["campaigns","Campaign builder"],["campaignResults","Campaign results"],["social","Make a post"],["carouselLib","My carousels"],["socialCarousel","Swipe pictures and PDF"],["socialCal","Posting calendar"],["socialTemplates","Video template"],["socialVideo","Video"],["socialSaved","Saved work"],["socialSet","Social settings"],["health","Health check"],["seo","Google and sharing"],["deliver","Client hosting"],["sites","Other sites"],["backups","Backups and versions"],["inbox","Messages"],["inboxSet","Contact form settings"],["studioOpts","Studio options"]];
/* Four main tabs; each holds related sub-tabs. The studio remembers the last sub-tab of each group. */
const GROUPS=[["content","Pages and content","pages",["pages","modals","flows","categories","needs","shop","printForms","catalogues","blog","site","branches","seo","printCosts","import"]],["writing","Writing help","writing",["ai","svcRefs","glossary","replace","aiArchive"]],["clients","Clients and messages","clients",["clients","pipeline","inbox","inboxSet","wishlists","proposals","portfolio"]],["design","Design","theme",["style","davinci","theme","text","iconLook","layout","cards","buttons","pictures","carousels","headerMenu","logo","bottomBar","waButton","motion","studioOpts"]],["blocks","Saved sections and carousels","flows",["blockLib","carouselLib","socialCarousel"]],["media","Library","media",["media","stock","mockups","icons"]],["social","Social","social",["social","contentPlan","socialTemplates","socialVideo","socialCal","socialSaved","campaigns","campaignResults","socialSet"]],["care","Site care","care",["health","langcheck","missing","backups","sites","deliver"]]]; // 21 Dec (Omar): Icon library in Library, Sites and hosting in Site care, Google and sharing with Site basics, Studio options in Design
/* Outline: the whole site as a tree of pages and sections (src/studio/outline.js), and Connections: what opens what (connpanel.js). First in the sidebar, and a button just before Live preview. */
PANELS.push(["outline","Site map"],["connections","What opens what"]); GROUPS.unshift(["outline","Site map","outline",["outline","connections"]]); IC.outline=OIC.outline;
PANELS.push(["dish","Dish of the Day"]); GROUPS.push(["dish","Dish of the Day","dish",["dish"]]); IC.dish='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/></svg>'; // the team board (dishboard.js)
PANELS.push(["team","People"],["roles","Permissions"],["changelog","Who changed what"]); GROUPS.push(["team","Team","team",["team","roles","changelog"]]);
/* What the signed-in account may see: a tab is shown when its area is at least View (roles.js, enforced by the database). */
/* Another site (?site=…): the tabs that belong to Dorma's business or to Dorma's own address stay with Dorma. */
const DORMA_ONLY=new Set(["backups","seo","deliver","proposals","portfolio","clients","wishlists","pipeline","dish","campaigns","campaignResults","team","roles","changelog","aiArchive"]);
/* Dorma X (dormax.js) is not a website: only the tabs of shared parts, nothing to publish or to view. */
const inSystem=()=>isSystem(Store.siteId);
const tabOk=k=>panelLevel(Store.perms,k)!=="none"&&!(inSystem()&&!SYSTEM_TABS.has(k))&&!(Store.siteId&&DORMA_ONLY.has(k));
const groupsShown=()=>GROUPS.map(g=>[g[0],g[1],g[2],g[3].filter(tabOk)]).filter(g=>g[3].length);
/* Workspaces (workspaces.js): the sidebar and the tabs can show one kind of work only. Per person, in this browser. */
const WS_KEY="dorma.workspace";
const workspace=()=>{ let v=""; try { v=localStorage.getItem(WS_KEY)||""; } catch { /* storage blocked */ } return workspaceOf(v)?v:""; };
function setWorkspace(id){ try { if (workspaceOf(id)) localStorage.setItem(WS_KEY,id); else localStorage.removeItem(WS_KEY); } catch { /* storage blocked */ } drawSide(); openPanel(Admin.panel); }
const groupsInWs=()=>groupsForWorkspace(groupsShown(),workspace(),Admin.panel);
const canMake=()=>!inSystem()&&(panelLevel(Store.perms,"outline")==="edit"||panelLevel(Store.perms,"outline")==="publish"||["edit","publish"].includes(Store.perms&&Store.perms.blocks));
const firstTab=()=>(groupsShown()[0]||[0,0,0,["pages"]])[3][0];
const groupOf=k=>GROUPS.find(g=>g[3].includes(k))||GROUPS[0];
const lastSub={}, lastPart={}; // the last part opened in each shared tab (tabcombos.js)
/* Studio light or dark mode: a per-person preference kept in this browser; until one is chosen it follows the device. */
const studioMode=()=>{ let v=""; try { v=localStorage.getItem("dorma.studioMode")||""; } catch { /* storage blocked */ } return v==="light"||v==="dark"?v:(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"); };
function setStudioMode(m){ try { localStorage.setItem("dorma.studioMode",m); } catch { /* storage blocked */ }
  const a=$(".adm"); if (a) a.classList.toggle("light",m==="light"); document.documentElement.style.colorScheme=m; const b=$("#admMode"); if (b) b.innerHTML=(m==="light"?IC.moon+"Dark mode":IC.sun+"Light mode"); }
setTemplateFit((sec,tid)=>{ ((sec&&sec.items)||[]).forEach(x=>{ if (x&&/^d2?-/.test(x.icon||"")) ensureIcon(Store.draft,x.icon); }); return fitTemplate(Store.draft,sec,tid); }); // its built-in icons join the site's icons; new ready parts use this site's own services and quote page
const Admin={ panel:"pages", sel:{}, refresh:null, dishOnly:false, liveChanged(){ updateTop(); } };
let assetsApi=null;
let LP=null; // the floating live preview (livepreview.js)
let CF=null; // reading comfort: folding groups, Find, text size (comfort.js)
let PE=null; // Edit on page: the side panel for what was tapped in the live preview (pageedit.js)
let VC=null; // voice control: dictation mics and spoken commands (voice.js)
let WF=null; // wayfinding: you-are-here trail, phone bottom bar, Start, What changed (phonenav.js)

function toast(msg){ const t=h("div",{class:"toast",role:"status",text:msg}); document.body.append(t); gsap.fromTo(t,{y:20,autoAlpha:0},{y:0,autoAlpha:1,duration:.3}); setTimeout(()=>gsap.to(t,{autoAlpha:0,duration:.3,onComplete:()=>t.remove()}),2400); }
function touch(opts={}){ syncFacts(Store.draft); watchFacts(Store.draft); scheduleSave(); if (opts.theme) applyTheme(Store.draft); if (Admin.refresh) Admin.refresh(); updateTop(); noteChange(); watchServices(); }
/* ---------- Undo and Redo (history.js): a step is taken a moment after the last change ---------- */
/* The site draft and the social plan each have their own history; undoScope (history.js) says which one the open tab uses. */
let HIST=null, histT=0, UT=null, PLAN=null, planT=0, planQuiet=false, tabSince=0;
function noteChange(){ clearTimeout(histT);
  const step=()=>{ if (HIST) HIST.commit(); if (UT) UT._sync(); };
  if (typing(document.activeElement)) histT=setTimeout(step,700); else step(); } // typing groups into one step; a click is a step of its own
/* the social plan: changes are steps too, but what a screen fills in while it is drawn is not */
function notePlan(what){
  if (what==="elsewhere"){ clearTimeout(planT); if (PLAN) PLAN.reset(); if (UT) UT._sync(); return; } // another device's posts are never undone from here
  if (!PLAN) return;
  if (what==="drawn"){ clearTimeout(planT); planQuiet=false; PLAN.settle(); if (UT) UT._sync(); return; }
  if (planQuiet) return; clearTimeout(planT);
  const step=()=>{ PLAN.commit(); if (UT) UT._sync(); };
  if (typing(document.activeElement)) planT=setTimeout(step,700); else step(); }
function watchPlan(){ Social.watch=notePlan; void loadSocial().then(()=>{ if (PLAN&&PLAN._for===Social.data) return;
  PLAN=makeDraftHistory({read:()=>Social.data,write:v=>replaceInPlace(Social.data,planBefore(v,Social.data))},{limit:30}); PLAN._for=Social.data; PLAN.reset(); if (UT) UT._sync(); }).catch(()=>{ /* Social says so itself */ }); }
/** scope: what the press is for; an open Edit on page panel is always about the site. */
const undoNow=(dir,scope=PE&&PE.isOpen()?"site":undoScope(Admin.panel))=>undoTargets(scope,{site:HIST,plan:PLAN},dir,tabSince);
function stepHistory(dir,scope){
  if (!HIST) return; clearTimeout(histT); clearTimeout(planT); HIST.commit(); if (PLAN&&!planQuiet) PLAN.commit();
  const list=undoNow(dir,scope), moved=list.map(x=>dir<0?x.undo():x.redo()).some(Boolean);
  if (!moved){ toast(dir<0?"Nothing to undo here.":"Nothing to redo here."); if (UT) UT._sync(); return; }
  if (PE) PE.close(true);
  const site=list.includes(HIST), plan=list.includes(PLAN);
  if (site){ applyTheme(Store.draft); scheduleSave(); }
  if (plan){ planQuiet=true; scheduleSocialSave(); }
  startFacts(Store.draft); const y=scrollY; openPanel(Admin.panel); if (plan) planQuiet=undoScope(Admin.panel)!=="site"; // until the tab is drawn again
  requestAnimationFrame(()=>scrollTo(0,y));
  clearTimeout(histT); HIST.settle(); if (UT) UT._sync();
  updateTop(); toast(dir<0?"Undone.":"Redone.");
}
const typing=el=>!!el&&(el.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
let undoKeys=false;
function watchUndoKeys(){ if (undoKeys) return; undoKeys=true;
  document.addEventListener("keydown",e=>{ if (!document.querySelector(".adm")||!(e.ctrlKey||e.metaKey)||e.altKey) return; const k=e.key.toLowerCase();
    if (k!=="z"&&k!=="y") return; if (typing(document.activeElement)) return; // in a text box the browser's own undo works on the words
    e.preventDefault(); stepHistory(k==="y"||e.shiftKey?1:-1); }); }

let renderTok=0;
/* An account for the team board alone: the board, sound, news and Sign out. No draft is loaded and no studio is built. */
function renderBoard(app){
  const cfg=Store.live||normalize(null); app.textContent=""; Store.draft=null; Store.listeners=[]; clearInterval(badgeTimer);
  applyTheme(cfg); setDocLang("ar"); document.title="طبق اليوم";
  const body=h("div",{class:"adm-body",id:"admBody"});
  app.append(h("div",{class:"adm dsh-only dsh-app"},h("main",{class:"adm-main",id:"main"},body)));
  panelDish(body,{signOut:async()=>{ await signOut(); route(); }});
}
async function renderAdmin(){
  const tok=++renderTok; setDocLang("en");
  disposePage(); closeModal(true);
  const app=$("#app");
  applyStudioText();
  if (Store.mode==="db"&&boardOnlyPerms(Store.perms)){ Admin.dishOnly=true; Admin.panel="dish"; renderBoard(app); return; } // an account for the team board alone (roles.js)
  if (Store.guest){ void import("./dishdrop").then(m=>m.renderGuest()); return; } // a temporary guest: only the upload page
  if (!Store.canEdit){ app.textContent=""; app.append(Store.session?notEditor():signInForm()); return; }
  try { await loadDraft(); }
  catch(e){ app.textContent=""; app.append(h("div",{class:"adm-missing-site",style:"padding:40px;max-width:640px"},h("h1",{text:"This site isn't here"}),
    h("p",{text:(e&&e.message)||"The site couldn't be opened."}),h("p",{},h("a",{class:"btn primary",href:location.pathname+"#admin",text:"Open Dorma's studio"})))); return; }
  if (!HIST||HIST._for!==Store.draft){ HIST=makeDraftHistory({read:()=>Store.draft,write:v=>replaceInPlace(Store.draft,v)}); HIST._for=Store.draft; HIST.reset(); Admin.hist=HIST; }
  if (tabOk("social")) watchPlan();
  watchUndoKeys();
  if (tok!==renderTok) return; // a newer render started while the draft was loading
  app.textContent="";
  assetsApi=media();
  applyTheme(Store.draft); document.title="Studio · "+(inSystem()?SYSTEM_NAME:plain(Store.draft.site.brand)||"Site");
  const side=h("nav",{class:"adm-side","aria-label":"Studio sections"},h("a",{class:"brand",href:"#"+Store.draft.site.homePage},h("span",{class:"mark"}),"Studio"),
    siteSwitcher(wiz=>{ if (wiz) startWizard(); openPanel(tabOk("sites")?"sites":firstTab()); })); // which site this studio edits (sitespanel.js)
  const mnav=h("div",{class:"adm-mobile-nav"});
  Store.onRefused=msg=>{ toast(msg); void renderAdmin(); };
  /* the draft can change from another device: an out-of-date window loads the newer one, or asks when it has unsaved changes (draftsync.js) */
  Store.onConflict=()=>{ updateTop(); askDraftConflict({done:m=>{ toast(m); void renderAdmin(); }}); };
  Store.onRemote=()=>{ void renderAdmin(); }; // the banner (drawNotice) says where the newer draft came from
  Store.onNotice=()=>{ drawNotice(); updateTop(); };
  startDraftWatch(); void followDormaX(); // texts of Dorma X that changed since (fromsystempanel.js)
  watchStudioVersion(()=>{ Admin.newerStudio=true; drawNotice(); });
  if (!tabOk(Admin.panel)) Admin.panel=firstTab();
  side.append(h("div",{class:"adm-ws"}),h("div",{class:"adm-areas"}));
  groupsShown().forEach(([g,l,,subs])=>{
    mnav.append(h("button",{type:"button","data-g":g,text:l,onclick:()=>openPanel(lastSub[g]||subs[0])}));
  });
  side.append(h("div",{class:"grow"}),h("p",{class:"mono",style:"padding:0 10px;line-height:1.6;overflow-wrap:anywhere",html:Store.mode==="db"?"Signed in as<br>"+esc(loginName(signedInEmail()))+(Store.isOwner?"":"<br><span class=\"role-tag\">Limited role</span>"):"Saved in this<br>browser only"}),
    h("button",{type:"button",id:"admMode",onclick:()=>setStudioMode(studioMode()==="light"?"dark":"light")}),
    Store.mode==="db"?h("button",{type:"button",html:IC.x+"Sign out",onclick:async()=>{ await signOut(); route(); }}):"");
  const top=h("div",{class:"adm-top",id:"admTop"});
  const body=h("div",{class:"adm-body",id:"admBody"}), sub=h("div",{class:"adm-subtabs",id:"admSub"});
  app.append(h("div",{class:"adm"},side,h("div",{class:"adm-main"},h("div",{class:"adm-head"},top,h("div",{id:"admNotice"}),mnav,sub),body)));
  drawNotice();
  drawSide();
  setStudioMode(studioMode());
  if (CF) CF.stop(); CF=mountComfort($(".adm"),{body:()=>$("#admBody"),panel:()=>Admin.panel});
  if (PE) PE.close(true);
  /* Edit on page: a tap in the live preview opens a side panel with that text or picture (pageedit.js); "Open full editor" there uses Wayfinding's goPick */
  PE=mountPageEdit($(".adm"),{lp:()=>LP,goPick:d=>WF&&WF.goPick(d),flowFields:flowItemSchema});
  LP=mountLivePreview($(".adm"),{noPages:inSystem(),draft:()=>Store.draft,where:()=>({panel:Admin.panel,sel:Admin.sel}),onChange:()=>updateTop(),onPick:d=>PE.open(d),onPickEnd:()=>PE.close(),onAct:a=>PE.act(a),onAddAt:g=>PE.addAt(g),pickGaps:()=>PE.gaps(),secInView,fullPage:t=>previewDraft(t),onGoto:k=>{ if (k&&PANELS.some(p=>p[0]===k)&&tabOk(k)) openPanel(k); }});
  Admin.undo=scope=>stepHistory(-1,scope); // Edit on page: the Undo on its toasts
  Admin.focusSec=id=>LP&&LP.focus(id);
  Admin.otherDesigns=(at,onDone)=>PE&&PE.designsFor(at,onDone); // Site map: Da Vinci on a section row (pageedit.js picker)
  Admin.lpMarks=(list,focus)=>LP&&LP.marks&&LP.marks(list,focus); // Language check: outline parts missing a language in the preview
  Admin.tryLive=build=>{ if (!LP||!LP.isOpen()) return; if (build) LP.override({build}); else if (Admin.tryOn) LP.override(null); Admin.tryOn=!!build; }; // a choice being tried (trypanel.js) also shows in the open Live preview
  if (WF) WF.stop();
  WF=mountWayfinding($(".adm"),{panels:PANELS.filter(p=>tabOk(p[0])),groups:groupsShown(),workspace,setWorkspace,system:inSystem(),cantPublish,requestApproval:()=>askApproval(),admin:Admin,store:{Store,draftDiffers},openPanel,lastSub:g=>lastSub[g],toast,viewSite,previewDraft,newMenu:canMake()?newMenu:null,
    publish:()=>doPublish(),
    fresh:()=>freshMenu(),
    preview:()=>LP&&LP.pick(),badges:()=>Badges,
    newPost:()=>{ const p=blankPost(Store.draft,"news"); Admin.sel.blog=p.id; touch(); openPanel("blog"); toast("New news post made. Write its title and text, then tick Published."); },
    toggleMode:()=>setStudioMode(studioMode()==="light"?"dark":"light"),modeLabel:()=>studioMode()==="light"?"Dark studio":"Light studio",
    signOut:Store.mode==="db"?async()=>{ await signOut(); route(); }:null});
  if (VC) VC.stop();
  VC=mountVoice($(".adm"),{openPanel,magic:(l,o)=>PE&&PE.magic?PE.magic(l,o):{ok:false,say:"Edit on page is not ready yet."},maker:o=>openDaVinci(o),admin:Admin,wf:()=>WF,lp:()=>LP,undo:()=>stepHistory(-1),redo:()=>stepHistory(1),preview:previewDraft,toast,panels:PANELS.filter(p=>tabOk(p[0])),groups:groupsShown(),
    publish:async()=>{ if (cantPublish().length){ await askApproval(""); return; } await doPublish(); }});
  Store.listeners=[updateTop,()=>LP&&LP.changed()];
  Admin.autoLive=(on,force)=>LP&&LP.auto(on,force); // Saved sections: the preview opens by itself (livepreview.js auto)
  Admin.openLive=()=>{ if (!LP) return; if (!LP.isOpen()) LP.toggle(); else LP.panelChanged(); }; // Blocks → Preview
  Admin.preview=previewDraft; Admin.tryNew=tryNew; Site.testBar=testBar; // the Test page (testpagebar.js)
  openPanel(Admin.panel);
  if (location.hash!=="#dish") WF.firstOpen(); // #dish opens on the team board, nothing over it
  backFromPreview();
  { const g=takeStudioGo(); if (g) setTimeout(()=>{ if (WF) WF.go(g); if (g.service) setTimeout(()=>Admin.revealService&&Admin.revealService(g.service),200); },60); } // a name label on the site was tapped (namelabelsite.js)
  watchBadges();
}
/* The sidebar's areas, for the workspace chosen (or every area), and the Workspace picker above them. */
function drawSide(){
  const box=$(".adm-side .adm-areas"), wsBox=$(".adm-side .adm-ws"); if (!box||!wsBox) return;
  const ws=workspace(), W=workspaceOf(ws);
  const sel=h("select",{"aria-label":"Workspace: show only the tabs for one kind of work",title:W?W.say:"Every area of the studio"},
    h("option",{value:"",text:"Everything"}),...WORKSPACES.map(w=>h("option",{value:w.id,text:w.label,selected:w.id===ws?true:null})));
  sel.addEventListener("change",()=>setWorkspace(sel.value));
  wsBox.textContent=""; wsBox.append(h("label",{class:"adm-ws-l"},h("span",{text:"Workspace"}),sel));
  if (W) wsBox.append(h("small",{class:"adm-ws-say",text:W.say}));
  box.textContent="";
  groupsInWs().forEach(([g,l,icon,subs])=>{
    box.append(h("button",{type:"button","data-g":g,html:IC[icon]+esc(l),onclick:()=>openPanel(subs.includes(lastSub[g])?lastSub[g]:subs[0])}));
  });
  const G=groupOf(Admin.panel); $$(".adm-side button[data-g]").forEach(b=>b.classList.toggle("on",b.dataset.g===G[0]));
  drawBadges();
}
function updateTop(){
  const top=$("#admTop"); if (!top) return;
  const st=Store.status, label={saved:"Draft saved",pending:"Unsaved changes",saving:"Saving…",error:Store.statusMsg||"Couldn't save",published:"Published",conflict:Store.statusMsg||"Changed on another device"}[st]||"Draft saved";
  const diff=draftDiffers();
  top.textContent="";
  top.append(...[h("h1",{},h("span",{class:"crumb",text:groupOf(Admin.panel)[1]}),(PANELS.find(p=>p[0]===Admin.panel)||[])[1]||"Studio"),
    inSystem()?h("span",{class:"sk-tag",title:"These parts are shared by your sites. Nothing here is a website and nothing is published.",text:SYSTEM_NAME+" · shared parts"}):Store.siteId?h("span",{class:"sk-tag",title:"You are editing another site, not Dorma. Switch sites at the top of the side bar.",text:"Site: "+((Store.siteInfo&&Store.siteInfo.name)||Store.siteId)}):null,
    h("span",{class:"status "+(st==="saving"||st==="pending"?"saving":st==="error"||st==="conflict"?"err":Store.mode==="local"?"local":""),role:st==="conflict"?"button":"status",tabindex:st==="conflict"?"0":null,style:st==="conflict"?"cursor:pointer":null,title:st==="conflict"?"Choose what to do with the draft from another device":null,onclick:st==="conflict"?()=>Store.onConflict&&Store.onConflict():null},h("i"),label),
    diff?h("button",{class:"mono wf-diff",type:"button",style:"color:var(--warn)",title:"The draft differs from the live site. See what changed since the last Publish",html:"<span class=\"nl\">Not live yet · </span>What changed?",onclick:()=>WF&&WF.openChanges()}):inSystem()?null:h("span",{class:"mono",text:"Live is up to date"}),
    tabOk("dish")&&Admin.panel!=="dish"?h("button",{class:"btn dish-btn",type:"button",title:"Dish of the Day: the team's board","aria-label":"Dish of the Day",html:IC.dish+'<span lang="ar">طبق اليوم</span>',onclick:()=>openPanel("dish")}):null, // the team board, one press away
    canMake()?newMenu():null,
    inSystem()?null:previewMenu(),
    inSystem()?null:diff&&cantPublish().length?h("button",{class:"btn primary",type:"button",html:IC.up+"Send for approval",title:"Your role can't publish "+cantPublish().map(areaName).join(", ")+". The owner is told and publishes it.",onclick:()=>askApproval()}):
    h("button",{class:"btn primary",type:"button",disabled:!diff,html:IC.up+"Publish",onclick:()=>doPublish()}),
    WF?h("button",{class:"btn",type:"button",title:"How do I…? Common jobs in a few steps","aria-label":"How do I…?",text:"?",onclick:()=>WF.openHowto()}):null,
    moreMenu()].filter(Boolean)); // an empty slot (null) would show as the word "null"
  if (WF) WF.statusChanged();
  drawBadges();
}
/* The top bar keeps one row: Preview and More open small menus with the less used buttons (Site map is in the side bar,
   Create from services in New…). */
function topMenu(btn,rows){
  btn.setAttribute("aria-haspopup","menu"); btn.setAttribute("aria-expanded","false");
  btn.addEventListener("click",()=>{ const list=h("div",{class:"top-menu",role:"menu"},...rows().filter(Boolean).map(([icon,label,say,fn,on])=>
    h("button",{type:"button",role:"menuitem",class:on?"on":null,onclick:()=>{ closePop(); fn(); }},h("span",{class:"tm-ic",html:icon}),h("span",{},h("b",{text:label}),say?h("small",{text:say}):null))));
    openPop(btn,list,"pop-top"); });
  return btn;
}
/* On computers the tab names stay on one line: the row scrolls sideways (mouse wheel too), fades at a hidden end,
   and the open tab is scrolled into view. */
function tabStrip(tabs){
  const sync=()=>{ tabs.classList.toggle("more-l",tabs.scrollLeft>2); tabs.classList.toggle("more-r",tabs.scrollLeft+tabs.clientWidth<tabs.scrollWidth-2); };
  tabs.addEventListener("scroll",sync,{passive:true});
  tabs.addEventListener("wheel",e=>{ if (tabs.scrollWidth<=tabs.clientWidth+2||Math.abs(e.deltaX)>=Math.abs(e.deltaY)) return; e.preventDefault(); tabs.scrollLeft+=e.deltaY; },{passive:false});
  requestAnimationFrame(()=>{ const on=tabs.querySelector("button.on");
    if (on&&tabs.scrollWidth>tabs.clientWidth){ const l=on.offsetLeft-tabs.offsetLeft, r=l+on.offsetWidth; if (l<tabs.scrollLeft||r>tabs.scrollLeft+tabs.clientWidth) tabs.scrollLeft=Math.max(0,l-40); }
    sync(); });
}
function previewMenu(){
  const on=!!(LP&&LP.isOpen());
  return topMenu(h("button",{class:"btn top-pv"+(on?" on":""),type:"button",title:"Live preview window, the full page, how your site looks, or the live site",html:IC.pv+"<span>Preview</span>"}),()=>[
    [IC.pv,on?"Close the live preview":"Live preview","A small window with the draft that updates as you edit",()=>{ if (LP) LP.toggle(); updateTop(); },on],
    [IC.eye,"Full page","The draft site over the whole window. Back to studio brings you back",()=>previewDraft()],
    [IC.pv,"How your site looks","Every default at work on one sample page",showLook],
    [IC.site,"View the live site","Back to the live site, on the page you came from",viewSite]]);
}
function moreMenu(){
  return topMenu(h("button",{class:"btn top-more",type:"button",title:"More: reload fresh, site map","aria-label":"More",html:"<span aria-hidden=\"true\">⋯</span>"}),()=>[
    [IC.fresh,"Reload fresh","Load the studio or the live site straight from the server",()=>freshMenu()],
    inSystem()?null:[IC.outline,"Site map","The whole site as pages and sections",()=>openPanel("outline")],
    inSystem()?null:[IC.pv,debugOn()?"Turn debug mode off":"Debug mode",debugOn()?"The site shows without the debug cards again":"See on the page where everything comes from and what to fix. Only you see it",()=>{ if (debugOn()){ setDebug(false); toast("Debug mode off."); if (Admin.panel==="site") openPanel("site"); } else { setDebug(true); previewDraft(); } }]]);
}
/* The "Visitors see …" line can be hidden, per site and Spotlight page, on this device. */
const spotLineKey=()=>"dorma.spotLine"+(Store.siteId?"."+Store.siteId:"");
const spotLineHidden=()=>{ try { return localStorage.getItem(spotLineKey())||""; } catch { return ""; } };
function setSpotLineHidden(id){ try { if (id) localStorage.setItem(spotLineKey(),id); else localStorage.removeItem(spotLineKey()); } catch { /* storage blocked */ } }
/* The line under the top bar: the draft or the live site changed on another device, or a newer studio is out. */
function drawNotice(){
  const el=$("#admNotice"); if (!el) return;
  el.textContent=""; el.className="";
  const n=Store.notice, rows=[];
  if (Admin.newerStudio) rows.push(h("div",{class:"adm-notice warn",role:"status"},h("span",{text:"A newer version of the studio is ready. Reload to use it, so this window saves with the latest safety checks."}),
    h("button",{class:"btn sm primary",type:"button",text:"Reload now",onclick:()=>{ void reloadFresh(); }})));
  if (n) rows.push(h("div",{class:"adm-notice"+(n.kind==="published"?" info":""),role:"status"},h("span",{text:n.text}),
    h("button",{class:"btn sm",type:"button",text:"OK",onclick:()=>{ Store.notice=null; drawNotice(); }})));
  const pr=publishRow(drawNotice); if (pr) rows.push(pr);
  const sp=insteadNow(Store.live); if (Store.live&&!sp) setSpotLineHidden(""); // switched off: the next time tells again
  if (sp&&spotLineHidden()!==sp.id) rows.push(h("div",{class:"adm-notice info spot-line",role:"status"},h("span",{text:"Visitors see “"+(plain(sp.title)||sp.id)+"” instead of the site."}),
    tabOk("pages")&&Store.draft&&Store.draft.pages.some(p=>p.id===sp.id)?h("button",{class:"btn sm",type:"button",text:"Change",onclick:()=>{ Admin.sel.pages=sp.id; openPanel("pages"); }}):null,
    h("button",{class:"btn sm",type:"button",text:"Hide",title:"Hide this line on this device","aria-label":"Hide this line",onclick:()=>{ setSpotLineHidden(sp.id); drawNotice(); toast("Line hidden on this device. Pages → Spotlight pages still shows what visitors see."); }})));
  if (rows.length){ el.className="adm-notices"; el.append(...rows); }
}
/* Reload fresh: the studio again from the server, or the live site in a new tab (studiofresh.js). */
function freshMenu(){
  askConfirm({title:"Reload fresh",titleAr:"إعادة تحميل جديدة",msg:"Load the studio again straight from the server. Your changes are saved first, and nothing old kept by this browser is used.\nOr open the live site the same way, to see exactly what visitors get.",
    yesLabel:"Reload the studio",noLabel:"Close",yes:()=>{ void reloadFresh(); },
    extra:h("button",{class:"btn",type:"button",text:"Open the live site fresh",onclick:()=>{ void liveFresh(); }})});
}
async function liveFresh(){
  openLiveFresh(Store.draft&&Store.draft.site&&Store.draft.site.homePage||"");
  const lag=await staticCopyLag();
  if (lag) toast("The quick copy of the site is from "+lag.copy+", the last Publish from "+lag.live+". Visitors on a slow connection may see the older one until the copy is rebuilt.");
}
/* Publish: first a check at the press (store.ts publishCheck): nothing new → say so; changes from another window or
   device, or a Publish made elsewhere → show what goes live and where it came from; only this window's changes → go. */
async function doPublish(opened=false){
  if (inSystem()){ toast("Dorma X is not a website, so there is nothing to publish. Your changes are saved."); return; }
  Store.pubStart=Date.now();
  const chk=await publishCheck();
  updateTop();
  if (!chk) return; // could not save, or the "Changed on another device" window is open
  if (chk.plan==="nothing"){
    askConfirm({title:"Nothing new to publish",titleAr:"لا شيء جديد للنشر",msg:"This draft is already live"+(chk.liveFrom?" (published "+chk.liveFrom+").":".")+"\nNothing was published again.",
      yesLabel:"Open the live site fresh",noLabel:"OK",yes:()=>{ void liveFresh(); }});
    return;
  }
  /* An older version or a pasted copy can turn a page that keeps the site private off without anyone noticing */
  const hid=hiddenBy(Store.live);
  if (hid&&!hiddenBy(Store.draft)&&!opened){
    askConfirm({title:"Open the site to everyone?",titleAr:"فتح الموقع للجميع؟",msg:"The site is private now, behind “"+(plain(hid.title)||hid.id)+"”, and not in this draft. After Publish visitors can see the real site.",yesLabel:"Publish and open the site",noLabel:"Not now",yes:()=>{ void doPublish(true); }});
    return;
  }
  if (chk.plan==="ask"){
    const list=changeList(Store.draft,Store.live), lines=[];
    if (chk.liveElsewhere) lines.push("The live site was published "+chk.liveFrom+", after this window opened.");
    if (chk.draftFrom&&!/^(in this window|at )/.test(chk.draftFrom)) lines.push("The last change to this draft was saved "+chk.draftFrom+".");
    else if (chk.tookOthers) lines.push("This draft includes changes made in another window or on another device.");
    else lines.push("Check what goes live before publishing.");
    lines.push(list.length===1?"1 change will go live:":list.length+" changes will go live:");
    askConfirm({title:"Publish these changes?",titleAr:"نشر هذه التغييرات؟",msg:lines.join("\n"),yesLabel:"Publish",noLabel:"Not now",yes:()=>{ void publishNow(); },
      extra:h("ul",{class:"pub-list"},...list.slice(0,8).map(c=>h("li",{text:c.what+" · "+c.where})),list.length>8?h("li",{text:"…and "+(list.length-8)+" more (What changed? shows them all)"}):null)});
    return;
  }
  await publishNow();
}
/* Publish, after a reminder when a site made from a kit still has words in [brackets] (sitekits.js). */
async function publishNow(){
  const go=async()=>{ if (await publishDraft()) { if (Store.mode==="db"&&!Store.siteId) void watchPublish(drawNotice); toast((Store.siteId?"Published. Visitors of this site now see this version.":insteadNow(Store.draft)?"Published. Visitors see “"+(plain(insteadNow(Store.draft).title)||"the Spotlight page")+"”, the signed-in team sees this version.":"Published. Visitors now see this version.")+" "+doneLine(Store.pubLog[Store.pubLog.length-1])); updateTop(); drawNotice(); if (Admin.panel==="site"||Admin.panel==="pages"&&Store.draft.pages.some(p=>p.id===Admin.sel.pages&&isSpot(p))) openPanel(Admin.panel); } };
  const n=publishWarning(Store.draft), nn=namesToFix().length;
  if (!n&&!nn){ await go(); return; }
  let close=null;
  if (!n){ /* parts without a real name: a reminder only, Publish still goes ahead */
    close=askConfirm({title:"Some names are missing",titleAr:"أسماء ناقصة",msg:nn+(nn===1?" part of the site has":" parts of the site have")+" no real name, so "+(nn===1?"it is":"they are")+" easy to lose. Visitors don’t see this. You can publish now and fix it later.",yesLabel:"Publish",noLabel:"Not yet",
      extra:h("button",{type:"button",class:"btn sm",text:"See the list",onclick:()=>{ if (close) close(); openPanel(tabOk("health")?"health":"pages"); }}),yes:()=>{ void go(); }}); return; }
  close=askConfirm({msg:n+(n===1?" placeholder word in [brackets] is":" placeholder words in [brackets] are")+" still on this site. Visitors would see them as written.",yesLabel:"Publish anyway",noLabel:"Not yet",
    extra:h("button",{type:"button",class:"btn sm",text:"See the list",onclick:()=>{ if (close) close(); openPanel(tabOk("sites")?"sites":"pages"); }}),yes:()=>{ void go(); }});
}
async function askApproval(note){
  if (note==null) note=window.prompt("A short note for the owner (optional): what did you change?","")||"";
  if (await requestApproval(note)) toast("Sent. The owner sees your changes and publishes them."); else toast("Couldn't send it. Check your connection and try again.");
}
/** Back to the live site, on the page the editor came from (or the home page). */
function viewSite(){
  let id=""; try { id=sessionStorage.getItem("dorma.lastPage")||""; } catch { /* storage blocked */ }
  const pages=(Store.live||Store.draft).pages||[];
  location.hash=id&&id!=="admin"&&(pages.some(p=>p.id===id)||/^post\//.test(id))?id:((Store.live||Store.draft).site.homePage||"home");
}
/** Full screen draft preview. With t (the phone Preview button's "Full page": { page, sec } being edited) it opens that page
    at that section, and Back to studio reopens the same section editor where it was. */
function previewDraft(t){
  Site.preview=true;
  const at=t&&typeof t==="object"&&t.page?t:null;
  const target=at?at.page:Admin.panel==="pages"&&Admin.sel.pages?Admin.sel.pages:Store.draft.site.homePage;
  Site.goSec=at&&at.sec?at.sec:"";
  /* remember the section editor and how far into it the editor had scrolled, for Back to studio */
  Admin.backAt=null;
  if (at&&at.sec&&Admin.panel==="pages"){ const c=$('#admBody .sub-item[data-sec="'+CSS.escape(at.sec)+'"]'); if (c&&!c.classList.contains("closed")) Admin.backAt={page:Admin.sel.pages,sec:at.sec,off:scrollY-(c.getBoundingClientRect().top+scrollY)}; }
  if (location.hash.slice(1)===target) route(); else location.hash=target;
}
/** Back to studio after the full page preview: the same section editor open, at the same place in it. */
function backFromPreview(){
  const b=Admin.backAt; Admin.backAt=null; if (!b||Admin.panel!=="pages"||Admin.sel.pages!==b.page||!WF) return;
  WF.go({panel:"pages",sel:b.page,section:b.sec});
  setTimeout(()=>{ const c=$('#admBody .sub-item[data-sec="'+CSS.escape(b.sec)+'"]'); if (c&&!c.classList.contains("closed")) scrollTo(0,Math.max(0,c.getBoundingClientRect().top+scrollY+b.off)); },220);
}
/** The section editor on screen (Pages tab), for the phone Preview button: the preview starts there. */
function secInView(){
  if (Admin.panel!=="pages") return "";
  const head=[...document.querySelectorAll(".adm-head,.wf-crumbs")].find(e=>getComputedStyle(e).position==="sticky"), dock=$(".wf-dock"), top=Math.max(0,head?head.getBoundingClientRect().bottom:0);
  const db=dock&&dock.offsetParent?dock.getBoundingClientRect().top:innerHeight;
  const cards=$$("#admBody .sub-item[data-sec]").filter(c=>!c.parentElement.closest(".sub-item[data-sec]")).map(c=>{ const r=c.getBoundingClientRect(); return {id:c.dataset.sec,top:r.top,bottom:r.bottom,open:!c.classList.contains("closed")}; });
  return sectionInView(cards,top,Math.min(innerHeight,db));
}
function openPanel(k){
  if (k==="services") k="categories"; // the services are the tree in Categories now (one record per service)
  if (k==="socialAds"){ k="carouselLib"; if (Admin.sel.socialAds) Admin.sel.carouselLib=Admin.sel.socialAds; } // Ads only carousels became My carousels
  if (k==="socialQuick"||k==="socialImage") k="social"; // One click, Single post and Post pictures are one screen: Make a post
  /* a carousel is edited on its page; "carousels" alone is Design → Carousels */
  if (k==="carousels"&&Admin.sel.carousels){ const at=carouselPlace(Store.draft,Admin.sel.carousels); Admin.sel.carousels=null; if (at){ k=at.panel; Admin.sel.pages=at.sel; Admin.openSec=at.section; } }
  if (!PANELS.some(p=>p[0]===k)) k="pages";
  if (!tabOk(k)) k=firstTab();
  const left=Admin.panel!==k; sameFacts(Store.draft); // a draft just opened: texts are compared with its facts from here on
  if (left){ // leaving a screen: it starts clean next time (a link that picks something sets it after this, or for another screen)
    if (Admin.panel==="blockLib"||Admin.panel==="carouselLib") delete Admin.sel[Admin.panel];
    if (Admin.panel==="socialVideo") OPEN.video=false;
    if (Admin.panel==="socialTemplates") OPEN.vt=false; }
  if (cpClose) cpClose(); stopPreviews(); stopTry(); setTileLook(tileLook(Store.draft)); if (k!=="langcheck"&&Admin.lpMarks) Admin.lpMarks(null); if (left||!tabSince) tabSince=Date.now(); if (PLAN&&!planQuiet) PLAN.commit(); Admin.panel=k; Admin.refresh=null; if (k!=="dish") boardOnly(false); else if (Admin.dishOnly){ Admin.dishOnly=false; boardOnly(true); } const G=groupOf(k); lastSub[G[0]]=k;
  $$(".adm-side button[data-g],.adm-mobile-nav button[data-g]").forEach(b=>b.classList.toggle("on",b.dataset.g===G[0]));
  applyStudioLook($(".adm"),G[0]); // area colour and list style (studiolook.js)
  closePop();
  const sub=$("#admSub"); if (sub){ sub.textContent="";
    const tabs=h("span",{class:"tabs",role:"tablist"}); sub.append(tabs);
    const wsTabs=(groupsForWorkspace([G],workspace(),k)[0]||G)[3];
    /* tabs that do one job together show as one tab (tabcombos.js); chips inside it switch between the parts */
    const heads=tabHeads(G[0],tabRow(wsTabs,tabOk,lastPart)); tabs.classList.toggle("tab-heads",heads.length>1); // small headings over a long row (Pages and content)
    heads.forEach(([head,row])=>{ const box=heads.length>1?h("span",{class:"tab-head",role:"presentation"},h("small",{text:head})):tabs; if (box!==tabs) tabs.append(box);
      row.forEach(t=>{ const on=t.keys.includes(k), lbl=t.label||(PANELS.find(p=>p[0]===t.key)||[])[1];
        box.append(h("button",{type:"button",role:"tab","data-k":t.key,"aria-selected":on?"true":"false",class:on?"on":"",text:lbl,title:(t.combo?t.combo.say:tabSay(t.key))||null,onclick:()=>openPanel(t.key)})); }); });
    tabStrip(tabs);
    /* the parts of a shared tab, as chips under the tab row (outside the body, which some panels redraw) */
    const combo=comboOf(k), parts=partsShown(combo,tabOk);
    if (combo&&!combo.quiet&&parts.length>1){ lastPart[combo.id]=k;
      sub.append(h("div",{class:"tab-parts",role:"group","aria-label":combo.label},...parts.map(([p,l])=>h("button",{type:"button",class:"chip"+(p===k?" on":""),"aria-pressed":String(p===k),text:l,onclick:()=>openPanel(p)})))); }
    sub.append(comfortTools({body:()=>$("#admBody"),panel:()=>Admin.panel}));
    UT=undoTools({undo:()=>stepHistory(-1),redo:()=>stepHistory(1),can:()=>({undo:!!undoNow(-1).length,redo:!!undoNow(1).length})}); sub.append(UT); }
  const body=$("#admBody"); if (!body) return; body.textContent=""; body.className="adm-body p-"+k; disposePage();
  /* Limited roles: View only, or words and pictures only, on this tab. The database refuses anything else anyway. */
  const lv=panelLevel(Store.perms,k), wo=wordsOnly(Store.perms,k); Admin.wordsOnly=wo; Admin.readOnly=lv==="view";
  const adm=$(".adm"); if (adm){ adm.classList.toggle("ro",Admin.readOnly); adm.classList.toggle("words-only",wo); }
  if (Admin.readOnly) body.append(h("p",{class:"role-note",html:IC.eye+"<span>Your role can look at this but not change it.</span>"}));
  else if (wo) body.append(h("p",{class:"role-note",html:IC.pages+"<span>You can change the words and pictures here. Adding, removing, moving or restyling sections is for the owner.</span>"}));
  if (tabSay(k)) body.append(h("p",{class:"tab-say",text:tabSay(k)})); // what this tab is for, in one line (tabinfo.js)
  if (Admin.autoLive) Admin.autoLive(k==="blockLib"&&!!Admin.sel.blockLib);
  if (k==="outline"||k==="connections"){ (k==="outline"?panelOutline:panelConnections)(body); updateTop(); scrollTo(0,0); if (LP) LP.panelChanged(); drawBadges(); if (WF) WF.panelChanged(); return; }
  if (k==="style") body.append(lookCard());
  ({dish:panelDish,davinci:panelDaVinci,portfolio:panelPortfolio,contentPlan:panelContentPlan,campaigns:panelCampaigns,pipeline:panelPipeline,campaignResults:panelCampaignResults,style:panelStyle,text:panelText,iconLook:panelIconLook,buttons:panelButtons,pictures:panelPictures,layout:panelLayout,cards:panelCards,headerMenu:panelHeaderMenu,logo:panelLogo,site:panelSite,bottomBar:panelBottomBar,waButton:panelWaButton,theme:panelTheme,motion:panelMotion,media:panelMedia,missing:panelMissing,stock:panelStock,mockups:panelMockups,icons:panelIcons,blockLib:panelBlocks,flows:panelFlows,modals:panelModals,pages:panelPages,categories:panelCategories,needs:panelNeeds,branches:panelBranches,printForms:panelPrintForms,carousels:panelCarousels,blog:panelBlog,import:panelImport,ai:panelAI,glossary:panelGlossary,svcRefs:panelSvcRefs,replace:panelReplace,langcheck:panelLangCheck,aiArchive:panelArchive,proposals:panelProposals,clients:panelClients,printCosts:panelPrintCosts,wishlists:panelWishlists,shop:panelShop,catalogues:panelCatalogues,social:panelPost,socialCal:panelSocialCal,socialSet:panelSocialSet,socialTemplates:panelVideoTemplates,socialVideo:panelVideo,socialSaved:panelSaved,socialCarousel:panelCarousel,carouselLib:panelCarouselLib,team:panelTeam,roles:panelRoles,changelog:panelChangeLog,health:panelHealth,seo:panelSeo,deliver:panelDeliver,sites:panelSites,backups:body=>{ panelBackups(body); body.append(draftToolsCard("backups")); },studioOpts:panelStudioOpts,inbox:panelInbox,inboxSet:b=>panelInboxSettings(b,formsCard)})[k](body);
  updateTop(); scrollTo(0,0); if (LP) LP.panelChanged(); drawBadges(); if (WF) WF.panelChanged();
}
/* Badges: unread messages on Inbox, proposal opens nobody has looked at on Content and Proposals.
   Checked when the studio opens, every two minutes while it is open and visible, and after each change. */
function drawBadges(){
  const put=(el,n,what)=>{ if (!el) return; const old=el.querySelector(".adm-badge"); if (old) old.replaceWith(); if (n>0) el.append(h("span",{class:"adm-badge","aria-label":n+" "+what,title:n+" "+what,text:n>99?"99+":String(n)})); };
  $$(".adm-side button[data-g=inbox],.adm-mobile-nav button[data-g=inbox]").forEach(b=>put(b,Badges.unread,"unread"));
  $$(".adm-side button[data-g=clients],.adm-mobile-nav button[data-g=clients]").forEach(b=>put(b,Badges.unread+Badges.newOpens+Badges.wishes,Badges.unread?"new messages, wish lists and presentation opens":Badges.wishes?"new wish lists and presentation opens":"new presentation opens"));
  $$(".adm-top .dish-btn,.adm-side button[data-g=dish],.adm-mobile-nav button[data-g=dish]").forEach(b=>put(b,Badges.dish,"new on the team board"));
  $$(".adm-side button[data-g=team],.adm-mobile-nav button[data-g=team]").forEach(b=>put(b,Badges.requests,"waiting for approval"));
  $$("#admSub .tabs button").forEach(b=>{ const t=b.dataset.k; if (t==="inbox") put(b,Badges.unread,"unread"); else if (t==="proposals") put(b,Badges.newOpens,"new opens"); else if (t==="wishlists") put(b,Badges.wishes,"new wish lists"); else if (t==="changelog") put(b,Badges.requests,"waiting for approval"); });
}
let badgeTimer=0;
function watchBadges(){
  Badges.listeners=[drawBadges]; void loadBadges();
  const dishNews=()=>{ if (Admin.panel!=="dish") void dishBadge().then(n=>{ Badges.dish=n; drawBadges(); }); else { Badges.dish=0; drawBadges(); } }; setTimeout(dishNews,4000);
  clearInterval(badgeTimer);
  badgeTimer=setInterval(()=>{ if (!$(".adm")) { clearInterval(badgeTimer); return; } if (document.visibilityState==="visible") void loadBadges(); dishNews(); },120e3);
}

/* ---------- generic field engine ---------- */
/* Bilingual entry: when the site has Arabic, every text box shows English and Arabic side by side.
   Settings that are not shown to visitors as text (ids, slugs, links, studio names, library files, the loader) stay single. */
const MONO_KEYS=new Set(["siteUrl","id","slug","name","path","url","target","code","homePage","logo","logoLight","image","anchor","quoteEmail","section","videos","sku","currency","number"]);
const MEDIA_KINDS=new Set(["image","video","scene","article","pdf"]);
function bilingual(obj,key,kind){
  const D=Store.draft; if (!D || D.site.languages==="en" || !D.site.languages) return false;
  if (!["text","area","strings","prose"].includes(kind) || MONO_KEYS.has(key) || Array.isArray(obj)) return false;
  return !(obj===D.loader || obj===D.ai || obj===D.site.facts || (obj===D.company&&!isTx(obj[key])) || obj===D.site.contact || obj===D.glossary || (obj && MEDIA_KINDS.has(obj.kind)) || (D.icons||[]).includes(obj)); // icon names and groups are studio words
}
/** A saved colour's hover text: name, what it is for, hex. */
const swatchTitle=s=>[s.name||"My colour",s.note,s.hex].filter(Boolean).join(" · ");
/** Under a colour box: the saved colour in use, with its description ("Dorma blue · buttons and links"). */
function drawNamed(el,hex){ el.textContent=""; const v=String(hex||"").toLowerCase(); if (!hexOk(v)) return;
  const s=((Store.draft&&Store.draft.theme.swatches)||[]).find(x=>String(x.hex||"").toLowerCase()===v&&(x.name||x.note)); if (!s) return;
  el.append(h("i",{style:"background:"+v}),h("b",{text:s.name||"My colour"})); if (s.note) el.append(h("span",{text:" · "+s.note})); }
/** One field for obj[key]. Marked for "Go there" (reveal.js), so Missing texts can open this exact box. */
function F(obj,key,kind,label,opts={},onChange=()=>{}){ const el=F0(obj,key,kind,label,opts,onChange); if (!opts.lang) markField(obj,key,el); if (opts.rename) keepRealName(el,obj,key); return el; }
/* A good name can't be changed into one that says nothing: leaving the box brings the old one back (names.js). A section may be left without a name of its own. */
function keepRealName(el,obj,key){
  let was="", good=false;
  el.addEventListener("focusin",e=>{ if (e.target.matches("input[type=text],textarea")){ was=e.target.value; good=!nameIssue(obj[key]); } });
  el.addEventListener("change",e=>{ const t=e.target; if (!t.matches("input[type=text],textarea")) return; const bad=nameIssue(obj[key]); if (!bad||(mayBeEmpty(obj)&&!plain(obj[key]).trim())) return;
    if (good&&was!==t.value){ t.value=was; t.dispatchEvent(new Event("input",{bubbles:true})); toast(bad+" The old name is back."); } else toast(bad); });
}
const mayBeEmpty=obj=>!!obj&&!!SECTION_TYPES[obj.type]&&!(Store.draft.adCarousels||[]).includes(obj);
function F0(obj,key,kind,label,opts={},onChange=()=>{}){
  if (key==="style"&&kind==="select"&&obj.style&&typeof obj.style==="object"){ obj=obj.style; key="kind"; } // a section's Style word, kept inside its own Look (secstyle.js)
  if (Admin.wordsOnly&&!opts.lang&&!WORD_KEYS.has(key)&&!MEDIA_KINDS.has(kind)) return h("div",{class:"field",hidden:true});
  if (!opts.lang && bilingual(obj,key,kind)) return biField(obj,key,kind,label,opts,onChange);
  if (!opts.lang && isTx(obj[key])){ // English-only site: edit the English text and keep any Arabic already written
    const v=obj[key], tmp={x:v.en??""}; return withAi(F(tmp,"x",kind,label,{...opts,rich:opts.rich??RICH_KEYS.has(key),lang:"en",noAi:true},(nv)=>{ obj[key]=blankTx(v.ar)?nv:{en:nv,ar:v.ar}; onChange(obj[key],key); }),obj,key,kind,label,opts,onChange,["en"]);
  }
  const D=Store.draft, wrap=h("div",{class:"field"+(opts.wide?" wide":"")}), id=uid("f");
  const lab=h("label",{for:id,text:label}); wrap.append(lab);
  const set=(v,extra)=>{ obj[key]=v; onChange(v,key); touch(extra); };
  switch(kind){
    case "text": case "number": {
      const i=h("input",{id,type:kind==="number"?"number":"text",value:obj[key]??"",step:opts.step||"any"});
      if (opts.placeholder) i.placeholder=opts.placeholder; if (opts.min!=null) i.min=opts.min;
      i.addEventListener("input",()=>set(kind==="number"?(i.value===""?(opts.optional?"":0):+i.value):i.value)); wrap.append(i); break; }
    case "area": case "code": {
      const t=h("textarea",{id,class:kind==="code"?"code":"",spellcheck:kind==="code"?"false":"true"}); t.value=obj[key]??"";
      t.addEventListener("input",()=>set(t.value)); wrap.append(expandable(t,opts.groupLabel?opts.groupLabel+" · "+label:label,{rich:kind==="area"&&(opts.rich??RICH_KEYS.has(key))})); break; }
    case "strings": {
      const t=h("textarea",{id,rows:3}); t.value=(obj[key]||[]).join("\n");
      t.addEventListener("input",()=>set(t.value.split("\n").map(s=>s.trim()).filter(Boolean))); wrap.append(expandable(t,opts.groupLabel?opts.groupLabel+" · "+label:label)); break; }
    case "range": {
      /* opts.same: another setting this one follows until it is moved (the size on phones follows the size) */
      const same=opts.same, free=()=>!!same&&!(obj[key]>0), val=()=>free()?obj[same]??1:obj[key]??0;
      const i=h("input",{id,type:"range",min:opts.min??0,max:opts.max??1,step:opts.step??.01,value:val()}), o=h("output",{text:free()?"Same":obj[key]});
      const back=same?h("button",{type:"button",class:"btn sm ghost",text:"Same as on computers",hidden:free()||null,onclick:()=>{ set(""); i.value=val(); o.textContent="Same"; back.hidden=true; }}):null;
      i.addEventListener("input",()=>{ o.textContent=i.value; if (back) back.hidden=false; set(+i.value,opts.theme?{theme:true}:undefined); }); wrap.append(rangeRow(i,o,label)); if (back) wrap.append(back); break; }
    case "color": {
      /* opts.optional: the value may be empty, meaning "follow the global / site colour" (opts.fallback shows which). */
      const opt=!!opts.optional, val=()=>hexOk(obj[key])?obj[key]:"", fb=()=>{ const f=typeof opts.fallback==="function"?opts.fallback():opts.fallback; return hexOk(f)?f:"#000000"; };
      /* the swatch opens the colour wheel; the hex box takes a typed code */
      const c=h("button",{id,type:"button",class:"cp-swatch",title:"Open the colour wheel","aria-label":"Colour wheel for "+label}), t=h("input",{type:"text",placeholder:opt?(opts.placeholder||"Site default"):"","aria-label":label+" hex",style:"width:96px"});
      let row=null;
      const named=h("span",{class:"cp-named"});
      const sync=()=>{ c.style.background=val()||fb(); t.value=val(); if (row) row.classList.toggle("inherit",opt&&!val()); drawNamed(named,val()); };
      const put=v=>{ set(v,{theme:true}); sync(); };
      c.addEventListener("click",()=>colorPanel(c,{value:val()||fb(),title:label,onPick:put}));
      t.addEventListener("change",()=>{ const v=t.value.trim(); if (opt&&v==="") put(""); else if (hexOk(v)) put(v.toLowerCase()); else sync(); });
      const pick=null;
      const mine=h("div",{class:"my-sw"}); (D.theme.swatches||[]).filter(s=>hexOk(s.hex)).forEach(s=>mine.append(h("button",{type:"button",title:swatchTitle(s),"aria-label":"Use "+(s.name||s.hex)+(s.note?", "+s.note:""),style:"background:"+s.hex,
        onclick:()=>put(s.hex.toLowerCase())})));
      const reset=opt?h("button",{type:"button",class:"cp-global",text:opts.globalLabel||"Use site default",title:"Clear this colour so it follows the site style",onclick:()=>put("")}):null;
      row=h("div",{class:"color-row"},c,t,pick,mine.children.length?mine:null,reset); sync();
      wrap.append(row,named); break; }
    case "select": {
      const s=h("select",{id}); (opts.options||[]).forEach(o=>{ const [v,l]=Array.isArray(o)?o:[o,o]; const op=h("option",{value:v,text:l}); if (String(obj[key])===String(v)) op.selected=true; s.append(op); });
      s.addEventListener("change",()=>{ const v=(opts.options||[]).map(o=>Array.isArray(o)?o[0]:o).find(v=>String(v)===s.value); set(v,opts.theme?{theme:true}:undefined); });
      /* lists of types (effects, animations, layouts…) open a visual picker with a preview of each choice */
      const pk=opts.preview===false?"":opts.preview||kindOf(opts.options);
      /* looks (cards, buttons, titles, pictures, edges…): each choice shows in the floating preview before it is picked (trypanel.js) */
      const live=pk&&FAMILIES[pk]&&opts.live!==false?tryField(obj,key,FAMILIES[pk],pk,opts.options):null; if (live) live.start=openTry;
      wrap.append(pk?typePicker(s,{kind:pk,fx:fxTile,live}):s); break; }
    case "toggle": {
      wrap.textContent=""; const i=h("input",{id,type:"checkbox"}); i.checked=!!obj[key];
      i.addEventListener("change",()=>set(i.checked,opts.theme?{theme:true}:undefined)); wrap.append(h("label",{class:"toggle",for:id},i,label)); break; }
    case "flow": case "modal": case "page": {
      const list=kind==="flow"?D.flows:kind==="modal"?D.modals:D.pages.filter(p=>!isTest(p));
      const s=h("select",{id},h("option",{value:"",text:"None"})); list.forEach(x=>{ const op=h("option",{value:x.id,text:plain(x.name)||plain(x.title)||x.id}); if (obj[key]===x.id) op.selected=true; s.append(op); });
      s.addEventListener("change",()=>set(s.value));
      if (kind==="flow" && !opts.noCreate){
        /* make a flow right here, or jump to the one picked */
        const mk=h("button",{class:"btn sm",type:"button",html:IC.plus+"New",title:"Make a new flow and use it here",onclick:()=>askName({what:"flow",suggest:(plain(obj.title)||plain(obj.name)||"")&&(plain(obj.name)||plain(obj.title)).slice(0,48)+" steps",taken:D.flows.map(x=>x.name),yes:name=>{ const f=makeFlow(D,name); s.append(h("option",{value:f.id,text:f.name})); s.value=f.id; set(f.id); toast("“"+name+"” made and picked. Add its items under Flows (Edit)."); }})});
        const ed=h("button",{class:"btn sm",type:"button",text:"Edit",title:"Open this flow under Flows",onclick:()=>{ if (!obj[key]){ toast("Pick a flow first."); return; } Admin.sel.flows=obj[key]; openPanel("flows"); }});
        wrap.append(h("div",{class:"pick-row"},s,mk,ed));
      } else wrap.append(s); break; }
    /* several Library categories at once (Photo grid → Fills itself) */
    case "categories": { lab.removeAttribute("for"); wrap.classList.add("wide"); obj[key]=Array.isArray(obj[key])?obj[key]:[];
      const box=h("div",{class:"cat-checks",role:"group","aria-label":label});
      shownCategories(D,"").filter(c=>!opts.services||isServiceCat(D,c.id)).forEach(c=>{ const n=opts.services?-1:(D.media||[]).filter(m=>m&&inCategory(D,m.category,c.id)&&(m.kind==="image"||m.kind==="video")).length; const i=h("input",{type:"checkbox"}); i.checked=obj[key].includes(c.id);
        i.addEventListener("change",()=>{ const a=obj[key].filter(x=>x!==c.id); if (i.checked) a.push(c.id); set(a); });
        const d=catDepth(D,c.id); box.append(h("label",{class:"toggle cat-check"+(d?" is-sub":""),style:d>1?"margin-inline-start:"+(18*d)+"px":""},i,(d?"› ":"")+plain(c.label)+(n<0?"":" ("+n+")"))); });
      if (opts.services&&!box.children.length) box.append(h("span",{class:"hint",text:"No services yet: add them in Pages and content → Services and categories."}));
      wrap.append(box,opts.services||opts.noHint?"":h("span",{class:"hint",text:"None ticked: the section's category (or its page's), else every picture in the Library."})); break; }
    /* a saved section (Saved sections) */
    case "block": { const s=h("select",{id},h("option",{value:"",text:"Choose a saved section"})); (D.blocks||[]).forEach(b=>{ const o=h("option",{value:b.id,text:plain(b.name)||b.id}); if (obj[key]===b.id) o.selected=true; s.append(o); });
      s.addEventListener("change",()=>set(s.value)); wrap.append(s); break; }
    case "bankLine": { const s=h("select",{id}); s.append(h("option",{value:"",text:"No: the paragraph typed above"}),h("option",{value:"auto",text:"Automatic: a different sentence per slide"}));
      shownCategories(Store.draft,"").forEach(c=>{ const ls=(c.lines||[]).filter(l=>l&&!l.hidden&&(plain(l.text)||"").trim()); if (!ls.length) return;
        const g=h("optgroup",{label:levelMark(Store.draft,c)+plain(c.label)}); ls.forEach(l=>g.append(h("option",{value:l.id,text:(plain(l.text)||"").slice(0,90),selected:obj[key]===l.id}))); s.append(g); });
      s.value=obj[key]||""; if (s.value!==(obj[key]||"")) s.value=""; s.addEventListener("change",()=>set(s.value)); wrap.append(s); break; }
    case "category": { const s=categorySelect(obj[key]||"",v=>{ if (Admin.hist&&key==="category") Admin.hist.commit(); set(v); if (key==="category") pickedCategory(obj); },{allLabel:opts.emptyLabel||(opts.allowAll?"All categories":"No category"),required:!!opts.required,services:!!opts.services}); s.id=id; wrap.append(s); break; }
    case "date": { const i=h("input",{id,type:"date",value:obj[key]||""}); i.addEventListener("change",()=>set(i.value)); wrap.append(i); break; }
    case "prose": wrap.classList.add("wide"); wrap.append(proseField(obj,key,id,v=>set(v),opts.groupLabel?opts.groupLabel+" · "+label:label)); break;
    case "media": { /* a section's main image can also be hidden without removing it (section.mediaHidden) */
      const secImg=key==="media"&&obj&&typeof obj.type==="string"&&SECTION_TYPES[obj.type]?{hideKey:"mediaHidden"}:{};
      if (isReadyRef(obj[key])){ obj[key]=settleModel(D,obj[key],()=>uid("m")); touch(); } // a ready design names a 3D model by its file: from here on it is the Library's
      wrap.append(mediaPicker(obj,key,{...opts,...secImg},()=>{ onChange(obj[key]); touch(); })); lab.removeAttribute("for"); break; }
    case "icon": wrap.append(iconPicker(obj,key,()=>{ onChange(obj[key]); touch(); })); lab.removeAttribute("for"); break;
    case "action": { obj[key]=obj[key]||A(); wrap.append(actionEditor(obj[key],()=>{ onChange(obj[key]); touch(); })); lab.removeAttribute("for"); break; }
    case "button": { obj[key]=obj[key]||{label:"",action:A()}; const b=obj[key];
      const lf=F(b,"label","text","Label (empty hides it)",{},()=>onChange(b)); lf.classList.add("wide");
      wrap.append(lf,actionEditor(b.action=b.action||A(),()=>{ onChange(b); touch(); })); wrap.classList.add("wide"); break; }
    case "timing": { lab.removeAttribute("for"); wrap.classList.add("wide"); obj[key]=obj[key]&&typeof obj[key]==="object"?obj[key]:{}; const T=obj[key];
      const g=h("div",{class:"timing-grid"});
      (opts.parts||[]).forEach(([k,def])=>{ const i=h("input",{type:"number",min:0,step:k==="duration"?.5:.05,value:T[k]??"",placeholder:def==null?"Auto":String(def),"aria-label":TIMING_PARTS[k]+" (seconds)"});
        i.addEventListener("input",()=>{ if (i.value==="") delete T[k]; else T[k]=Math.max(0,+i.value); onChange(T,key); touch(); });
        g.append(h("label",{class:"timing-cell"},h("span",{text:TIMING_PARTS[k]}),i)); });
      wrap.append(g); if (!opts.hint) wrap.append(h("span",{class:"hint",text:"Seconds from when this comes into view. Empty uses the default shown. Lower numbers come first, so you can change the order."})); break; }
    case "spotPics": { lab.removeAttribute("for"); wrap.classList.add("wide"); wrap.append(spotPics(obj,key,()=>{ onChange(obj[key],key); touch(); })); break; }
    case "freeLayout": { lab.removeAttribute("for"); wrap.classList.add("wide"); obj[key]=Array.isArray(obj[key])?obj[key]:[]; wrap.append(freeLayoutEditor(obj,{onChange:()=>{ onChange(obj[key],key); touch(); }})); break; }
    case "modelArt": { /* pictures on the chosen 3D model, for this section only (modelpanel.js) */
      lab.removeAttribute("for"); wrap.classList.add("wide"); const slot=h("div"); wrap.append(slot); let was=null;
      const draw=()=>{ const id=obj[opts.from||"model"]||""; if (id===was) return; was=id; const m=id&&D.media.find(x=>x.id===id);
        slot.replaceChildren(m?artworkRows(D,m,obj,{ inherited:true, picker:modelPicker, colour:(c,cb)=>F(c,"color","color","Colour around it",{},cb), onChange:()=>{ onChange(obj[key],key); touch(); } }):h("p",{class:"hint",text:"Choose a 3D model first."})); };
      draw(); queueMicrotask(()=>{ const g=wrap.closest(".fields"); if (g) ["change","click"].forEach(n=>g.addEventListener(n,()=>setTimeout(draw))); }); break; }
    case "cutOutline": { lab.removeAttribute("for"); wrap.classList.add("wide"); wrap.append(cutOutline(obj,key,()=>{ onChange(obj[key],key); touch(); })); break; } // the outline of a sticker, from an SVG file (cutoutline.js)
    case "modelPlaces": { /* where the points of a 3D tour stand: tap the model (modelplaces.js) */
      lab.removeAttribute("for"); wrap.classList.add("wide"); wrap.append(modelPlaces(D,obj,{ from:opts.from||"model", list:opts.list||"points", onChange:()=>{ onChange(obj[opts.list||"points"],opts.list||"points"); touch(); } })); break; }
    case "photoPlaces": { lab.removeAttribute("for"); wrap.classList.add("wide"); wrap.append(photoPlaces(D,obj,{ from:opts.from, list:opts.list, own:!!opts.own, onChange:()=>{ onChange(obj[opts.list],opts.list); touch(); } })); break; } // points on a photo: tap the place (photoplaces.js)
    case "list": { lab.removeAttribute("for"); wrap.classList.add("wide"); wrap.append(listEditor(obj,key,opts,onChange)); break; }
    case "look": { lab.removeAttribute("for"); wrap.classList.add("wide"); wrap.append(lookEditor(obj,key,opts,onChange)); break; }
    /* a colour filter of its own, or "as set in the Library" (Photo only sections) */
    case "overlay": { lab.removeAttribute("for"); wrap.classList.add("wide"); if (!obj[key]||typeof obj[key]!=="object") obj[key]={mode:"default"};
      wrap.append(overlayEditor(obj,key,{allowDefault:true,preview:true,defaultLabel:"As set in the Library",onChange:()=>onChange(obj[key],key)})); break; }
    /* any logo version (Design → Header, logo and menus → Logo), including silver and added versions */
    /* Shop sections: which product types, or which products (Pages and content → Products) */
    case "productTypes": case "products": { lab.removeAttribute("for"); wrap.classList.add("wide"); obj[key]=Array.isArray(obj[key])?obj[key]:[];
      const list=kind==="productTypes"?shownCategories(D,"").filter(c=>c.id&&(!c.hidden||obj[key].includes(c.id))).map(c=>[c.id,levelMark(D,c)+(plain(c.label)||c.id)]):(D.products||[]).map(p=>[p.id,(plain(p.title)||"Untitled product")+(p.sample?" (sample)":"")+(p.hidden?" (hidden)":"")]);
      const box=h("div",{class:"cat-checks",role:"group","aria-label":label});
      list.forEach(([v,l])=>{ const i=h("input",{type:"checkbox"}); i.checked=obj[key].includes(v);
        i.addEventListener("change",()=>{ const a=obj[key].filter(x=>x!==v); if (i.checked) a.push(v); set(a); });
        box.append(h("label",{class:"toggle cat-check"},i,l)); });
      wrap.append(box,h("span",{class:"hint"},list.length?"":(kind==="productTypes"?"No categories yet. ":"No products yet. "),h("button",{type:"button",class:"linkish",text:kind==="productTypes"?"Open Pages and content → Services and categories":"Open Pages and content → Products",onclick:()=>openPanel(kind==="productTypes"?"categories":"shop")})));
      break; }
    /* Print order forms: every product, or one (Pages and content → Print order forms) */
    case "printProduct": { if (obj[key]&&!Admin.readOnly&&!(((D.shop||{}).print||{}).products||[]).some(p=>p.id===obj[key])&&addStandard(D,[obj[key]])) touch(); // a ready section that names a standard product adds it
      const s=h("select",{id}); s.append(h("option",{value:"",text:"Every product, as cards to choose from"}));
      (((D.shop||{}).print||{}).products||[]).forEach(p=>{ const o=h("option",{value:p.id,text:"Only "+(plain(p.title)||p.id)+(p.hidden?" (hidden)":"")}); if (obj[key]===p.id) o.selected=true; s.append(o); });
      s.addEventListener("change",()=>set(s.value)); wrap.append(s,h("span",{class:"hint"},h("button",{type:"button",class:"linkish",text:"Open Print order forms",onclick:()=>openPanel("printForms")}))); break; }
    /* Branches section: every branch, or the ticked ones (Site basics → Branches) */
    case "branches": { lab.removeAttribute("for"); wrap.classList.add("wide"); obj[key]=Array.isArray(obj[key])?obj[key]:[];
      const box=h("div",{class:"cat-checks",role:"group","aria-label":label});
      (D.branches||[]).forEach(b=>{ const i=h("input",{type:"checkbox"}); i.checked=obj[key].includes(b.id);
        i.addEventListener("change",()=>{ const a=obj[key].filter(x=>x!==b.id); if (i.checked) a.push(b.id); set(a); });
        box.append(h("label",{class:"toggle cat-check"},i,(plain(b.title)||"New branch")+(b.hidden?" (hidden)":""))); });
      wrap.append(box,h("span",{class:"hint"},(D.branches||[]).length?"None ticked: every branch. ":"No branches yet. ",h("button",{type:"button",class:"linkish",text:"Open Site basics → Branches",onclick:()=>openPanel("branches")}))); break; }
    /* I need help with…: which client needs (Pages and content → Solution finder) */
    case "needs": { lab.removeAttribute("for"); wrap.classList.add("wide"); obj[key]=Array.isArray(obj[key])?obj[key]:[];
      const box=h("div",{class:"cat-checks",role:"group","aria-label":label});
      (D.needs||[]).forEach(n=>{ const i=h("input",{type:"checkbox"}); i.checked=obj[key].includes(n.id);
        i.addEventListener("change",()=>{ const a=obj[key].filter(x=>x!==n.id); if (i.checked) a.push(n.id); set(a); });
        box.append(h("label",{class:"toggle cat-check"},i,(plain(n.title)||"New need")+(n.hidden?" (hidden)":""))); });
      wrap.append(box,h("span",{class:"hint"},(D.needs||[]).length?"None ticked: every need. ":"No needs yet. ",h("button",{type:"button",class:"linkish",text:"Open Solution finder",onclick:()=>openPanel("needs")}))); break; }
    /* Shop sections: which catalogue (Pages and content → Catalogues) */
    case "catalogue": { const s=h("select",{id}); s.append(h("option",{value:"",text:(D.catalogues||[]).length?"Choose a catalogue":"No catalogues yet"}));
      (D.catalogues||[]).forEach(c=>{ const o=h("option",{value:c.id,text:catalogueName(c)+" ("+(c.items||[]).length+")"}); if (obj[key]===c.id) o.selected=true; s.append(o); });
      s.addEventListener("change",()=>set(s.value)); wrap.append(s,h("span",{class:"hint"},h("button",{type:"button",class:"linkish",text:"Open Pages and content → Catalogues",onclick:()=>openPanel("catalogues")}))); break; }
    case "logoVersion": { const s=h("select",{id}); logoVersionOptions(D).forEach(([v,l])=>{ const o=h("option",{value:v,text:l}); if ((obj[key]||"auto")===v) o.selected=true; s.append(o); });
      s.addEventListener("change",()=>set(s.value)); wrap.append(s); break; }
  }
  if (opts.hint) wrap.append(h("span",{class:"hint",text:opts.hint}));
  if (!opts.lang) withAi(wrap,obj,key,kind,label,opts,onChange,[(Store.draft&&Store.draft.site.languages)==="ar"?"ar":"en"]);
  return wrap;
}
/* ---------- Write with AI (ai.js): a small AI button in the corner of text boxes ----------
   It reads and writes the setting itself, then redraws the field, so the box shows the text that was used. */
const AI_KINDS=new Set(["text","area","prose","strings"]);
function aiAllowed(obj,key,kind,opts){
  const D=Store.draft; if (!D || !aiEnabled() || opts.noAi || !AI_KINDS.has(kind) || MONO_KEYS.has(key) || !obj || Array.isArray(obj)) return false;
  if (obj===D.loader || obj===D.ai || obj===D.glossary) return false;
  return !(MEDIA_KINDS.has(obj.kind) && !DESCRIBE_KEYS.includes(key));
}
function withAi(wrap,obj,key,kind,label,opts,onChange,langs){
  if (!aiAllowed(obj,key,kind,opts)) return wrap;
  const get=()=>{ const v=obj[key]; return isTx(v)?{en:toText(v.en,kind),ar:toText(v.ar,kind)}:{[langs[0]]:toText(v,kind)}; };
  const set=val=>{
    const v=obj[key], two=langs.length>1;
    if (two||isTx(v)){ const cur=isTx(v)?v:{en:v??(kind==="strings"?[]:""),ar:kind==="strings"?[]:""}, nx={en:cur.en,ar:cur.ar};
      Object.keys(val).forEach(l=>{ nx[l]=fromText(val[l],kind); });
      obj[key]=!two&&blankTx(nx.ar)?nx.en:nx; }
    else obj[key]=fromText(val[langs[0]]??"",kind);
    const nw=F(obj,key,kind,label,opts,onChange); wrap.replaceWith(nw); onChange(obj[key],key); touch();
  };
  const image=()=>obj.kind==="image"?mediaUrl(obj)||null:null;
  wrap.classList.add("has-ai");
  wrap.append(aiButton({label,group:opts.groupLabel||"",kind,key,langs,get,set,image,root:wrap,obj}));
  return wrap;
}
const blankTx=x=>x==null||x===""||(Array.isArray(x)&&!x.length);
/* ---------- text boxes: an expand button opens the box full screen for comfortable writing ----------
   The same textarea moves into the full-screen view, so typing, the caret and autosave carry on as they were. */
function expandable(t,label,{rich=false}={}){
  const box=h("div",{class:"ta-box"+(rich?" is-rich":"")});
  const btn=h("button",{type:"button",class:"ta-max",title:rich?"Open the large editor (bold, titles, bullets…)":"Expand to write comfortably","aria-label":"Expand "+label,"aria-expanded":"false",html:IC.expand});
  const done=h("button",{type:"button",class:"btn sm primary",text:"Done"});
  const head=h("div",{class:"ta-head"},h("span",{class:"ta-title",text:label}),done);
  const onKey=e=>{ if (e.key==="Escape"){ e.preventDefault(); close(); } };
  const rb=rich?richBar(t):null; if (rich) markKeys(t);
  function open(){ const a=t.selectionStart, b=t.selectionEnd; box.classList.add("is-max"); document.documentElement.classList.add("ta-lock"); btn.setAttribute("aria-expanded","true");
    addEventListener("keydown",onKey); t.focus({preventScroll:true}); try { t.setSelectionRange(a,b); } catch { /* not a text box */ } if (rb) rb.sync(); }
  function close(){ box.classList.remove("is-max"); document.documentElement.classList.remove("ta-lock"); btn.setAttribute("aria-expanded","false");
    removeEventListener("keydown",onKey); t.focus({preventScroll:true}); box.scrollIntoView({block:"nearest"}); }
  btn.addEventListener("click",open); done.addEventListener("click",close);
  if (rb) box.append(head,rb.bar,h("div",{class:"ta-body"},t,rb.preview),btn); else box.append(head,t,btn);
  return box;
}
/* ---------- sliders: on touch screens a slider must be tapped first, so scrolling past it never changes it ----------
   The tapped slider stays active (with − and + for fine steps) until you tap somewhere else or leave it for a while. */
const coarse=()=>typeof matchMedia==="function"&&matchMedia("(pointer:coarse)").matches;
let activeRange=null, rangeIdle=0;
function releaseRange(){ clearTimeout(rangeIdle); if (activeRange) activeRange.classList.remove("on"); activeRange=null; }
function pokeRange(){ clearTimeout(rangeIdle); rangeIdle=setTimeout(releaseRange,15000); }
if (typeof document!=="undefined") document.addEventListener("pointerdown",e=>{ if (activeRange && !activeRange.contains(e.target)) releaseRange(); },true);
/* a focused number box ignores the mouse wheel, so scrolling the page never changes a value */
if (typeof document!=="undefined") document.addEventListener("wheel",e=>{ const a=document.activeElement; if (a&&a.type==="number"&&a===e.target&&a.closest(".adm")) a.blur(); },{passive:true});
function rangeRow(i,o,label){
  const row=h("div",{class:"range-row"});
  const step=k=>{ const st=+i.step||1, v=Math.min(+i.max,Math.max(+i.min,+i.value+k*st)); i.value=String(+v.toFixed(4)); i.dispatchEvent(new Event("input",{bubbles:true})); pokeRange(); };
  const minus=h("button",{type:"button",class:"rg-step",text:"−","aria-label":"Lower "+label,onclick:()=>step(-1)}), plus=h("button",{type:"button",class:"rg-step",text:"+","aria-label":"Raise "+label,onclick:()=>step(1)});
  row.append(minus,i,plus,o,h("span",{class:"rg-tap","aria-hidden":"true",text:"Tap to adjust"}));
  row.addEventListener("click",e=>{ if (!coarse() || row.classList.contains("on")) return; e.preventDefault(); releaseRange(); activeRange=row; row.classList.add("on"); pokeRange(); });
  i.addEventListener("input",pokeRange);
  return row;
}
function biField(obj,key,kind,label,opts,onChange){
  let v=obj[key];
  /* a list of words where each line has both languages ([{en,ar},…], e.g. modal captions made from the portfolio) shows as two lists */
  if (kind==="strings" && Array.isArray(v) && v.some(isTx)) v={en:v.map(x=>isTx(x)?x.en||"":String(x??"")),ar:v.map(x=>isTx(x)?x.ar||"":"")};
  const cur={en:isTx(v)?(v.en??(kind==="strings"?[]:"")):(v??(kind==="strings"?[]:"")), ar:isTx(v)?(v.ar??(kind==="strings"?[]:"")):(kind==="strings"?[]:"")};
  const wrap=h("div",{class:"field bi wide"},h("span",{class:"bi-label",text:label}));
  const row=h("div",{class:"bi-row"});
  ["en","ar"].forEach(l=>{ const tmp={x:cur[l]};
    const f=F(tmp,"x",kind,l==="en"?"English":"العربية",{...opts,rich:opts.rich??RICH_KEYS.has(key),wide:false,hint:l==="en"?opts.hint:"",lang:l,groupLabel:label},nv=>{ cur[l]=nv; obj[key]={en:cur.en,ar:cur.ar}; onChange(obj[key],key); });
    f.classList.add("bi-"+l); if (l==="ar") $$("input,textarea",f).forEach(i=>{ i.dir="rtl"; i.lang="ar"; });
    row.append(f); });
  wrap.append(row);
  return withAi(wrap,obj,key,kind,label,opts,onChange,["en","ar"]);
}
/* Fields marked {adv:true} go into a closed "Advanced" box at the end of the group (Main and Advanced; the toolbar switch opens them all). */
function fieldsFor(obj,schema,onChange){ const g=h("div",{class:"fields"}), adv=[], whens=[]; // o.when(obj): the setting only shows while it applies
  schema.filter(Boolean).forEach(([k,kind,l,o])=>{ const el=F(obj,k,kind,l,o||{},onChange); if (o&&o.rename) el.dataset.rename="1"; if (o&&o.when) whens.push([el,o.when]); if (o&&o.adv) adv.push([el,l]); else g.append(el); });
  if (adv.length) g.append(advBox(adv.map(a=>a[1]),h("div",{class:"fields"},...adv.map(a=>a[0]))));
  if (whens.length){ const show=()=>whens.forEach(([el,when])=>{ el.style.display=when(obj)?"":"none"; }); show(); g.addEventListener("change",()=>queueMicrotask(show)); }
  return g; }
/** A closed box of advanced settings (labels: the setting names shown in its summary). */
function advBox(labels,...kids){ const d=h("details",{class:"adv"},h("summary",{},h("span",{text:advSummary(labels)})),...kids); d.open=advOn(); return d; }
/** Rarely used groups at the end of a tab, closed until asked for. */
function advGroup(...cards){ cards=cards.filter(Boolean); if (!cards.length) return null;
  const names=cards.map(c=>{ const t=c.querySelector("h2"); return t?t.textContent.trim():""; });
  const d=h("details",{class:"adv-groups"},h("summary",{},h("b",{text:"Advanced groups"}),h("span",{text:" · "+names.join(", ")})),h("div",{class:"adv-groups-body"},...cards)); d.open=advOn(); return d; }
function actionEditor(a,onChange){
  const D=Store.draft, row=h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"});
  const type=h("select",{"aria-label":"Action"}); OPT.actions.forEach(([v,l])=>{ const o=h("option",{value:v,text:l}); if (a.type===v) o.selected=true; type.append(o); });
  const tgt=h("span",{style:"flex:1;min-width:140px;display:flex;gap:6px;align-items:center"});
  const secSel=h("span",{class:"act-sec"});
  /* "Go to section": a labelled section inside the page or modal; the button travels to it with an animation */
  const drawSec=()=>{ secSel.textContent=""; if (a.type!=="page"&&a.type!=="modal"){ delete a.section; return; }
    const L=sectionLabels(D,a.type,a.target); if (!L.length && !a.section) return;
    const s=h("select",{"aria-label":"Section inside it",title:"Travel to a labelled section inside it"},h("option",{value:"",text:a.type==="page"?"Top of the page":"Start of the pop-up"}));
    L.forEach(([v,l])=>{ const o=h("option",{value:v,text:"Go to: "+l}); if (a.section===v) o.selected=true; s.append(o); });
    if (a.section && !L.some(x=>x[0]===a.section)) s.append(h("option",{value:a.section,text:"Go to: "+a.section+" (label not found)",selected:true}));
    s.addEventListener("change",()=>{ if (s.value) a.section=s.value; else delete a.section; onChange(); }); secSel.append(s); styleIn(secSel); };
  const styleIn=el=>$$("select,input",el).forEach(x=>x.style.cssText+=";padding:9px 11px;border-radius:7px;border:1px solid var(--faint);background:var(--field-bg);color:var(--fg)");
  const drawTarget=()=>{ tgt.textContent=""; secSel.textContent=""; if (a.type!=="page"&&a.type!=="modal") delete a.section;
    if (a.type==="modal"||a.type==="page"||a.type==="post"||a.type==="doc"){ const s=h("select",{"aria-label":"Target",style:"width:100%"}); const opts={modal:D.modals,page:D.pages.filter(p=>!isTest(p)),post:D.posts,doc:D.media.filter(m=>m.kind==="article"||m.kind==="pdf")}[a.type]; opts.forEach(x=>{ const o=h("option",{value:x.id,text:(plain(x.name)||plain(x.title)||plain(x.label)||x.id)+(a.type==="modal"?" · Type "+x.type+((x.sections||[]).length?" · "+x.sections.length+" sections":""):"")}); if (a.target===x.id) o.selected=true; s.append(o); });
      if (a.type==="modal"&&autoPopupOk(D,a.target)) s.prepend(h("option",{value:a.target,selected:true,text:"Automatic pop-up of “"+(plain((D.categories.find(c=>"_svc-"+c.id===a.target)||{}).label)||"the service")+"”"}));
      /* nothing chosen, or it was deleted: say so. The first of the list is never shown (or saved) as if someone chose it */
      if (![...s.options].some(o=>o.selected&&o.value===a.target)||!a.target){ const w={modal:"pop-up",page:"page",post:"article",doc:"document"}[a.type]; s.prepend(h("option",{value:"",selected:true,disabled:true,text:a.target?"Deleted "+w+" (“"+a.target+"”): choose another":"Choose a "+w.replace("article","news article")+"…"})); s.selectedIndex=0; s.classList.add("act-none"); }
      s.addEventListener("change",()=>{ s.classList.remove("act-none"); a.target=s.value; delete a.section; drawSec(); onChange(); }); tgt.append(s);
      const made=n=>{ a.target=n.id; delete a.section; drawTarget(); onChange(); touch(); };
      if (a.type==="modal"){
        /* a new modal for this button, of any type or built from the ＋ gallery of blocks, attached right away */
        tgt.append(newModalMenu(D,m=>{ made(m); toast("New pop-up made and attached: "+(plain(m.name)||plain(m.title))+". Edit it with ✎ or under Pop-ups."); }));
        if (a.target && D.modals.some(m=>m.id===a.target)) tgt.append(h("button",{class:"btn sm",type:"button",html:IC.edit,"aria-label":"Edit this pop-up",title:"Edit this pop-up (under Pop-ups)",onclick:()=>{ Admin.sel.modals=a.target; openPanel("modals"); }}));
      } else if (a.type==="page") tgt.append(h("button",{class:"btn sm",type:"button",html:IC.plus+"New",title:"Make a new page and open it from here",onclick:()=>{
        askPage(D,"blank",n=>{ made(n); toast("New page made: "+plain(n.title)+". Edit it under Pages."); }); }}));
      drawSec(); }
    else if (a.type==="call"||a.type==="whatsapp"||a.type==="email"){ /* contact.js: a number or address, and an optional message or subject */
      const em=a.type==="email", own=siteTarget(D,a.type), i=h("input",{type:em?"email":"tel",value:a.target||"",placeholder:own?(em?"Site's email: ":"Site's number: ")+own:(em?"name@company.com":"+971 50 123 4567"),title:"Empty uses the site's own "+(em?"email":"number")+" (Site basics → Your phone, WhatsApp and email). Type one here for this button only.","aria-label":em?"Email address":"Phone number with country code",style:"width:100%"});
      const ok=h("span",{class:"hint",style:"margin:0;white-space:nowrap"}); const chk=()=>{ const [st,n]=contactStatus(a,D); ok.textContent=st==="ok"?(String(a.target||"").trim()?"✓":"✓ site's"):n==="No phone number"||n==="No email address"?n+" (set the site's under Site basics)":n; ok.style.color=st==="ok"?"var(--good,#5fd38d)":"var(--warn,#f0b44c)"; };
      i.addEventListener("input",()=>{ a.target=i.value.trim(); chk(); onChange(); }); tgt.append(i,ok); chk();
      if (a.type!=="call"){ const m=h("input",{type:"text",value:a.message||"",placeholder:em?"Subject (optional)":"Message already typed for them (optional)","aria-label":em?"Email subject":"WhatsApp message",style:"flex-basis:100%;width:100%"});
        m.addEventListener("input",()=>{ if (m.value.trim()) a.message=m.value; else delete a.message; onChange(); }); tgt.style.flexWrap="wrap"; tgt.append(m); } }
    else if (a.type==="slide"||a.type==="url"){ const i=h("input",{type:a.type==="slide"?"number":"text",value:a.target||"",placeholder:a.type==="url"?"https://…":"Slide number","aria-label":"Target",style:"width:100%"}); i.addEventListener("input",()=>{ a.target=i.value; onChange(); }); tgt.append(i); }
  };
  type.addEventListener("change",()=>{ a.type=type.value; a.target=""; delete a.section; delete a.message; drawTarget(); onChange(); });
  $$("select:not(.chip),input",row).forEach(x=>x.style.cssText+=";padding:9px 11px;border-radius:7px;border:1px solid var(--faint);background:rgba(0,0,0,.25)");
  /* Quick choices (ctaquick.js): Form · WhatsApp · Call. WhatsApp and Call use the site's own number unless one is typed below. */
  const quick=h("div",{class:"act-quick",role:"group","aria-label":"Quick choices",style:"flex-basis:100%;display:flex;flex-wrap:wrap;gap:6px;align-items:center"});
  const drawQuick=()=>{ quick.textContent=""; const on=quickKind(a,D), places=formPlaces(D);
    const set=(kind,place)=>{ applyQuick(a,kind,place); type.value=a.type; type._tpSync?.(); drawTarget(); styleIn(tgt); drawQuick(); onChange(); };
    const form=h("select",{class:"chip"+(on==="form"?" on":""),style:"width:auto;flex:0 1 auto;max-width:240px","aria-label":"Open a form",title:"Open a pop-up or page that holds a form"},h("option",{value:"",text:on==="form"?"✓ Form":"Form…"}));
    places.forEach((p,i)=>form.append(h("option",{value:String(i),text:placeLabel(p)})));
    form.append(h("optgroup",{label:"No form yet?"},h("option",{value:"new:quote",text:"＋ New quote request pop-up"}),h("option",{value:"new:contact",text:"＋ New contact form pop-up"})));
    form.addEventListener("change",()=>{ const v=form.value; form.value=""; if (!v) return;
      if (v.startsWith("new:")){ const m=formModal(v.slice(4),uid,t=>SECTION_BLANK[t]()); D.modals.push(m); touch(); set("form",{type:"modal",target:m.id,section:""}); toast("New pop-up made with a form and attached: "+plain(m.name)+". Edit it with ✎ or under Pop-ups."); return; }
      set("form",places[+v]); });
    const site=siteContacts(D);
    const chip=(kind,label,num)=>h("button",{type:"button",class:"chip"+(on===kind?" on":""),"aria-pressed":String(on===kind),title:num?"Uses the site's number "+num+" (type another one below for this button only)":"Set the site's number under Site basics, or type one below",onclick:()=>set(kind),text:(on===kind?"✓ ":"")+label});
    quick.append(h("span",{style:"font-size:.8rem;color:var(--muted)",text:"Quick:"}),form,chip("whatsapp","WhatsApp",site.whatsapp),chip("call","Call",site.phone)); };
  row.append(quick,type,tgt,secSel); drawTarget(); drawQuick();
  type.addEventListener("change",()=>drawQuick());
  setTimeout(()=>$$("select:not(.chip),input",row).forEach(x=>x.style.cssText+=";padding:9px 11px;border-radius:7px;border:1px solid var(--faint);background:var(--field-bg);color:var(--fg)"));
  return row;
}
function mediaThumb(id){ const n=mediaNode(Store.draft,id,{w:240,hh:180,thumb:true}); return n||h("span",{text:"Missing"}); }
/* Image picker. The field shows the current image large and clear, with a + that opens the library on the same category
   as that image (filters and search still work). Thumbnail size is remembered per browser; filters are shared by every picker. */
/* Every picker opens on "Not used yet" so each library picture tends to be used once; the admin can switch to Used or All. */
const PICK={ cat:"", q:"", use:"unused", kind:"", social:false, src:"" }; // src "dorma" = Dorma's folders (sharedlib.js)
const PICK_USE=[["unused","Not used yet"],["used","Already used"],["all","All images"]];
/* Library download: the file is read first, because a plain link to another address (Supabase) only opens it. */
const canDownload=m=>!!(m&&!m.embed&&m.kind!=="article"&&m.kind!=="scene"&&mediaUrl(m));
async function downloadItem(m){
  const url=mediaUrl(m);
  try {
    const res=await fetch(url); if (!res.ok) throw new Error(String(res.status)); const blob=await res.blob();
    let name=url.split(/[?#]/)[0].split("/").pop()||"file"; try { name=decodeURIComponent(name); } catch { /* keep */ }
    if (!/\.[a-z0-9]{2,5}$/i.test(name)){ const x=(blob.type.split("/")[1]||"").split(/[+;]/)[0]; if (x) name+="."+(x==="jpeg"?"jpg":x); }
    const a=h("a",{href:URL.createObjectURL(blob),download:name}); document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  } catch { window.open(url,"_blank","noopener"); toast("This file is on another site that doesn't allow downloading from here. It opened in a new tab: save it from there."); }
}
const usedText=places=>"Used in "+places.length+(places.length===1?" place":" places")+":\n"+places.slice(0,8).join("\n")+(places.length>8?"\n…":"");
const PICK_SIZES=[["s","Small",56],["m","Medium",84],["l","Large",130]];
const pickSize=()=>{ try { const v=localStorage.getItem("dorma.pickSize"); return PICK_SIZES.some(z=>z[0]===v)?v:"m"; } catch { return "m"; } };
function setPickSize(v){ try { localStorage.setItem("dorma.pickSize",v); } catch { /* storage blocked */ } }
const KIND_NAME={ image:"Image", video:"Video", scene:"Placeholder scene", article:"Article", pdf:"PDF", audio:"Music", lottie:"Animation (Lottie)", model:"3D model" };
/** What is wrong with the image a field points at, in words ("" when it is fine). */
function mediaState(id){ const D=Store.draft; if (!id) return "empty"; const m=D.media.find(x=>x.id===id); if (!m) return "missing"; if (m.kind==="scene") return "placeholder"; if (libMissing(m)) return "file"; return ""; }
const STATE_TEXT={ empty:"No image yet", missing:"Picked image was removed from the library", placeholder:"Placeholder: replace with a real photo", file:"File not found on GitHub" };
/** Library browser: filters, thumbnails, and either one pick (onPick) or several (multi, onAdd). */
function libBrowser({ current="", multi=false, onPick, onAdd, onClose, addLabel="Add", kinds=["image","video","scene","lottie"], noun="images", upload=true, itemName="", only="" }={}){
  /* S = whose files show: this site's own, or the folders of Dorma's Library it uses (view only; a pick gets its record here) */
  const D=Store.draft, shared=only==="dorma"||(!only&&sharing()), none={media:[],categories:[]}, inDorma=()=>only==="dorma"||(shared&&PICK.src==="dorma");
  let S=D; const curHere=D.media.find(m=>m.id===current); if (fromDorma(curHere)){ PICK.cat=""; if (shared) PICK.src="dorma"; }
  const setSource=()=>{ S=inDorma()?dormaView()||none:D; if (PICK.cat&&!S.categories.some(c=>c&&c.id===PICK.cat)) PICK.cat=""; };
  const outer=h("div",{class:"media-pick-wrap"}), g=h("div",{class:"media-pick"}), countEl=h("span",{class:"media-pick-count"}), chosen=[];
  let usage=mediaUsage(D);
  const readUsage=()=>{ usage=mediaUsage(D); if (S!==D){ const own=usage; usage=new Map(); takenFrom(D).forEach((m,id)=>{ if (own.has(m.id)) usage.set(id,own.get(m.id)); }); } };
  const isCur=m=>S===D?m.id===current:fromDorma(curHere)&&curHere.from.id===m.id;
  const byUse=list=>PICK.use==="all"?list:list.filter(m=>(PICK.use==="used")===usage.has(m.id)||(multi?false:isCur(m))); // the current picture always stays in view
  const pool=()=>byUse(libFilter(S.media,{kinds,social:PICK.social,look:PICK.cat,cfg:S}));
  const use=h("div",{class:"media-pick-use",role:"group","aria-label":"Show"});
  const drawUse=()=>{ use.textContent=""; const all=libFilter(S.media,{kinds,social:PICK.social,look:PICK.cat,cfg:S}), nUsed=all.filter(m=>usage.has(m.id)).length;
    const n={unused:all.length-nUsed,used:nUsed,all:all.length};
    PICK_USE.forEach(([v,l])=>use.append(h("button",{type:"button",class:PICK.use===v?"on":"","aria-pressed":String(PICK.use===v),title:{unused:"Pictures not on any page, section, carousel, flow, pop-up or post yet",used:"Pictures already placed somewhere on the site",all:"Everything in the library"}[v],onclick:()=>{ PICK.use=v; draw(); }},l+" ",h("b",{text:String(n[v])})))); };
  const applySize=v=>{ const z=PICK_SIZES.find(x=>x[0]===v)||PICK_SIZES[0]; g.style.setProperty("--pick",z[2]+"px"); g.dataset.size=z[0]; };
  const cats=h("select",{"aria-label":"Category"});
  const fillCats=()=>{ cats.textContent=""; const every=byUse(libFilter(S.media,{kinds,social:true,cfg:S})); cats.append(h("option",{value:"",text:"All categories ("+withoutSocial(S,every,{show:PICK.social}).length+")"}));
    shownCategories(S,PICK.cat).forEach(c=>{ const n=withoutSocial(S,every,{show:PICK.social,cat:c.id}).filter(m=>inCategory(S,m.category,c.id)).length; /* the social category still lists, so it can be opened on purpose */ if (!n && PICK.cat!==c.id) return; const o=h("option",{value:c.id,text:levelMark(S,c)+plain(c.label)+" ("+n+")"}); if (c.id===PICK.cat) o.selected=true; cats.append(o); });
    if (cats.value!==PICK.cat) PICK.cat=cats.value; };
  cats.addEventListener("change",()=>{ PICK.cat=cats.value; draw(); });
  const q=h("input",{type:"search",placeholder:"Search name or tag","aria-label":"Search images",value:PICK.q}); q.addEventListener("input",()=>{ PICK.q=q.value; draw(); });
  const sizes=h("div",{class:"media-pick-size",role:"group","aria-label":"Thumbnail size"});
  const drawSizes=()=>{ sizes.textContent=""; const cur=pickSize(); PICK_SIZES.forEach(([v,l])=>sizes.append(h("button",{type:"button",class:cur===v?"on":"",text:v.toUpperCase(),title:l+" thumbnails","aria-label":l+" thumbnails","aria-pressed":String(cur===v),onclick:()=>{ setPickSize(v); applySize(v); drawSizes(); }}))); };
  const addBtn=multi?h("button",{class:"btn sm primary",type:"button",disabled:true,onclick:()=>{ if (chosen.length) onAdd(chosen.map(id=>typeof id==="string"?id:takeFile(D,id).id)); }}):null; // chosen holds this site's ids, or Dorma's own items
  const syncAdd=()=>{ if (!addBtn) return; addBtn.disabled=!chosen.length; addBtn.innerHTML=IC.plus+(chosen.length?addLabel+" ("+chosen.length+")":"Pick one or more "+noun); };
  const types=h("div",{class:"lib-kinds media-pick-types",role:"group","aria-label":"Type"});
  const drawTypes=()=>{ types.textContent=""; const chips=typeChips(pool(),PICK.kind);
    types.hidden=chips.length<3&&!PICK.kind; if (types.hidden) return; // only one type here: nothing to choose
    chips.forEach(c=>types.append(h("button",{type:"button",class:"chip type-chip t-"+(c.v||"all")+(c.on?" on":""),"aria-pressed":String(c.on),onclick:()=>{ PICK.kind=c.v; draw(); }},
      h("span",{class:"tc-ic","aria-hidden":"true",html:c.v?KIND_ICON[c.v]:""}),c.label+" ",h("b",{text:String(c.n)})))); };
  /* Upload from this device: into the chosen category, then straight into the slot (one pick) or added here (several) */
  if (upload){ const upKinds=kinds.filter(k=>k!=="scene"); let upCat=uploadCategory({pickCat:PICK.cat,newCat:NEWCAT.id,categories:D.categories});
    const sel=categorySelect(upCat,v=>{ upCat=v; },{required:true}); sel.setAttribute("aria-label","Category for uploads");
    if (upKinds.length) outer.append(h("div",{class:"media-pick-up"},deviceUploadButton({ kinds:upKinds, multi, getCategory:()=>upCat, cls:"btn sm primary",
      onDone:added=>{ toast(uploadDoneText(added.length,{multi,itemName})); if (multi) onAdd(added.map(m=>m.id)); else onPick(added[0]); } }),
      h("span",{class:"mono",text:"into"}),sel)); }
  /* Social's own files are left out until asked for (or the social category is opened) */
  const nSocial=countSocial(D,libFilter(D.media,{kinds,social:true}));
  const socialT=nSocial?h("label",{class:"toggle",title:"Videos, post pictures and swipe pictures made in Social. They're kept out of the pickers so they don't end up on the site by mistake."},h("input",{type:"checkbox",checked:PICK.social,onchange:e=>{ PICK.social=e.target.checked; draw(); }}),"Show social files ("+nSocial+")"):null;
  const srcBox=shared&&!only?h("div"):null;
  const drawSrc=()=>{ if (!srcBox) return; const v=dormaView(); srcBox.replaceChildren(sourceSwitch(PICK.src,{site:libFilter(D.media,{kinds}).length,dorma:v?libFilter(v.media,{kinds,cfg:v}).length:null},v2=>{ PICK.src=v2; PICK.cat=""; draw(); })); };
  const fromDormaNow=async force=>{ if (force){ DormaLib.error=""; draw(); } await readDorma(force); if (outer.isConnected||force) draw(); };
  outer.append(...(srcBox?[srcBox]:[]),use,types,h("div",{class:"media-pick-filters"},cats,q,sizes,socialT,countEl));
  const draw=()=>{ g.textContent=""; setSource(); readUsage(); drawSrc(); drawUse(); fillCats(); PICK.kind=typeGroup(PICK.kind); drawTypes();
    const all=pool(), found=sortMedia(libFilter(all,{cat:PICK.cat,q:PICK.q,social:true,cfg:S}).filter(m=>inTypeGroup(m,PICK.kind)),"newest",{index:libIndex}), list=[...found.filter(m=>m.kind!=="scene"),...found.filter(m=>m.kind==="scene")]; // newest first; real photos first, placeholders last
    countEl.textContent=list.length===all.length?all.length+" items":list.length+" of "+all.length;
    list.forEach(m=>{ const key=S===D?m.id:m, n=S===D?chosen.indexOf(m.id):chosen.findIndex(x=>typeof x!=="string"&&x.id===m.id), on=multi?n>=0:isCur(m), places=usage.get(m.id)||[];
      const b=h("button",{type:"button",class:(on?"on":"")+(m.kind==="scene"?" is-ph":"")+(places.length?" is-used":" is-free"),title:plain(m.label)+(m.kind==="scene"?" (placeholder)":"")+"\n"+(places.length?usedText(places):"Not used anywhere yet"),"aria-label":plain(m.label)+(places.length?", used in "+places.length+(places.length===1?" place":" places"):", not used yet"),"aria-pressed":String(on)},isDoc(m)?docThumb(m):S===D?mediaThumb(m.id):mediaNode(S,m.id,{w:240,hh:180,thumb:true})||h("span",{text:"Missing"}),h("span",{text:plain(m.label)}),kindBadge(m),
        S===D&&shared&&fromDorma(m)?h("em",{class:"shl-tag",text:"Dorma"}):null,places.length?h("em",{class:"pick-used",text:places.length>1?"Used ×"+places.length:"Used"}):h("em",{class:"pick-free",text:"New"}),multi&&on?h("i",{class:"pick-n",text:String(n+1)}):null);
      b.addEventListener("click",()=>{ if (!multi){ onPick(S===D?m:takeFile(D,m)); return; } if (n>=0) chosen.splice(n,1); else chosen.push(key); syncAdd(); draw(); }); g.append(b); });
    if (!list.filter(m=>!isCur(m)).length) g.append(inDorma()&&!dormaView()?dormaWait(()=>{ void fromDormaNow(true); }):h("p",{class:"media-pick-empty"},PICK.use==="unused"?"Every picture here is already used somewhere. ":"Nothing matches. Try another category or clear the search. ",
      PICK.use!=="all"?h("button",{class:"btn sm",type:"button",text:"Show all images",onclick:()=>{ PICK.use="all"; draw(); }}):null)); };
  applySize(pickSize()); drawSizes(); syncAdd(); draw(); if (shared) void fromDormaNow(false); outer.append(h("div",{class:"media-pick-scroll"},g));
  outer.append(h("div",{class:"mp-foot"},addBtn,onClose?h("button",{class:"btn sm",type:"button",text:multi?"Cancel":"Close",onclick:onClose}):null));
  return outer;
}
/** The picker for one surface of a 3D model: slot.media, pictures only. */
const modelPicker=(slot,cb)=>mediaPicker(slot,"media",{kinds:["image"],noun:"pictures",allowNone:true,noAuto:true},cb);
function mediaPicker(obj,key,opts,onChange){
  const D=Store.draft, outer=h("div",{class:"mp"}), cur=h("div",{class:"mp-cur"}), drawer=h("div",{class:"mp-drawer",hidden:true});
  let open=false;
  const close=()=>{ open=false; drawer.hidden=true; drawer.textContent=""; drawCur(); };
  const toggle=()=>{ if (open){ close(); return; } open=true;
    const c=slotCategory(D,obj[key]); if (c) PICK.cat=c; else if (opts.cat) PICK.cat=opts.cat; PICK.q=""; PICK.use="unused"; PICK.kind=""; PICK.social=false;
    drawer.textContent=""; drawer.append(libBrowser({ ...(opts.kinds?{kinds:opts.kinds,noun:opts.noun||"items"}:{}), current:obj[key], onPick:m=>{ obj[key]=m.id; if (!Array.isArray(obj)) delete obj[key+"Auto"]; onChange(); close(); }, onClose:close })); drawer.hidden=false; drawCur(); };
  /* Upload from this device straight into this slot (the Library keeps it, in the slot's category) */
  const upBtn=()=>deviceUploadButton({ kinds:(opts.kinds||["image","video","lottie"]).filter(k=>k!=="scene"), getCategory:()=>slotCategory(D,obj[key])||opts.cat||"",
    onDone:added=>{ obj[key]=added[0].id; if (!Array.isArray(obj)) delete obj[key+"Auto"]; toast(uploadDoneText(1)); onChange(); close(); } });
  const drawCur=()=>{ cur.textContent=""; const id=obj[key], m=id?D.media.find(x=>x.id===id):null, st=mediaState(id);
    /* Auto from the category (smartpanel.js): the site picks this picture itself */
    const au=opts.noAuto?null:slotAuto(obj,key,()=>{ onChange(); drawCur(); });
    if (au&&au.on){ cur.append(h("div",{class:"mp-pv auto",title:"Picked by the site from the category"},h("span",{class:"mp-empty",text:"Auto"})),h("div",{class:"mp-info"},au.info,
      h("div",{class:"mp-actions"},h("button",{class:"btn sm",type:"button",html:IC.plus+"Pick one by hand instead",onclick:toggle}),upBtn()))); return; }
    const pv=h("button",{type:"button",class:"mp-pv"+(m?"":" empty")+(st?" st-"+st:""),title:"Choose from the library","aria-label":(m?"Change "+plain(m.label):"Choose an image")+" from the library","aria-expanded":String(open)});
    pv.addEventListener("click",toggle); if (opts.hideKey&&obj[opts.hideKey]) pv.classList.add("is-hidden");
    if (m){ pv.append(m.kind==="article"||m.kind==="model"?docThumb(m):(mediaNode(D,m.id,{w:640,hh:360})||h("span",{class:"mp-empty",text:"Can't show this file"}))); const ov=m.kind==="article"||m.kind==="model"?null:overlayEl(D,m.id); if (ov) pv.append(ov); }
    else pv.append(h("span",{class:"mp-empty",text:id?"Missing":"No image"}));
    pv.append(h("span",{class:"mp-plus",html:open?IC.x:IC.plus,"aria-hidden":"true"}));
    const info=h("div",{class:"mp-info"},
      h("b",{text:m?plain(m.label):id?"Missing image":"No image yet"}),
      h("small",{text:m?[KIND_NAME[m.kind]||m.kind,categoryLabel(D,m.category)].filter(Boolean).join(" · "):"Press + to pick one from the library"}),
      st&&st!=="empty"?h("span",{class:"mp-flag",text:STATE_TEXT[st]}):null,
      h("div",{class:"mp-actions"},
        h("button",{class:"btn sm"+(open?"":" primary"),type:"button",html:(open?IC.x:IC.plus)+(open?"Close library":m?"Change from library":"Choose from library"),"aria-expanded":String(open),onclick:toggle}),
        upBtn(),
        id?h("button",{class:"btn sm",type:"button",text:"Remove image",title:"Take this image out (the library keeps the file)",onclick:()=>{ obj[key]=""; onChange(); close(); }}):null,
        opts.hideKey&&id?h("button",{class:"btn sm"+(obj[opts.hideKey]?" primary":""),type:"button",text:obj[opts.hideKey]?"Hidden on the site · Show it":"Hide on the site",title:"Keep the image picked but don't show it to visitors",onclick:()=>{ obj[opts.hideKey]=!obj[opts.hideKey]; onChange(); drawCur(); }}):null,
        m?h("button",{class:"btn sm",type:"button",text:"Open in Library",title:"Edit its name, category and overlay",onclick:()=>{ Admin.sel.media=m.id; LIB.cat=""; LIB.kind=""; LIB.q=""; openPanel("media"); }}):null,
        au?au.button:null));
    cur.append(pv,info); };
  drawCur(); outer.append(cur,drawer); return outer;
}
function iconPicker(obj,key,onChange){
  /* every icon in Store.draft.icons; a search and group filter once the list is long; "＋ More icons" uploads SVG files or finds free icons (iconpanel.js) */
  /* folded: the icon it has now and a Change button; the icons themselves only open when they are needed */
  const outer=h("div",{class:"icon-pick-wrap"}), now=h("div",{class:"icon-now"}), panel=h("div",{class:"icon-pick-wrap",hidden:true}), g=h("div",{class:"icon-pick"}), top=h("div",{class:"icon-pick-top"}), st={q:"",group:""}; let adder=null;
  const all=()=>Store.draft.icons||[];
  const picked=()=>{ g.textContent=""; panel.hidden=true; drawNow(); onChange(); }; // chosen: fold again, so the page below comes back
  const draw=()=>{ g.textContent=""; g.append(h("button",{type:"button",class:!obj[key]?"on":"",title:"No icon","aria-label":"No icon",text:"–",onclick:()=>{ obj[key]=""; picked(); }}));
    const list=filterIcons(all(),st), cur=all().find(ic=>ic.id===obj[key]);
    if (cur && !list.includes(cur)) list.unshift(cur); // the picked icon stays in view
    list.forEach(ic=>{ const b=h("button",{type:"button",class:obj[key]===ic.id?"on":"",title:ic.label+(ic.group?" · "+ic.group:""),"aria-label":ic.label,html:sanitizeSvg(ic.svg)}); b.addEventListener("click",()=>{ obj[key]=ic.id; picked(); }); g.append(b); });
    /* typing a word also finds the built-in icons (iconpack.js); picking one copies it into the site's icons */
    const extra=st.q.trim()?matchIcons(packNotInSite(Store.draft),st.q).slice(0,48):[];
    extra.forEach(p=>{ const b=h("button",{type:"button",class:"pack",title:p.label+" · built-in · "+p.group,"aria-label":p.label+" (built-in)",html:sanitizeSvg(p.svg)}); b.addEventListener("click",()=>{ ensureIcon(Store.draft,p.id); obj[key]=p.id; touch(); picked(); }); g.append(b); });
    if (!list.length&&!extra.length) g.append(h("span",{class:"hint",style:"margin:0;align-self:center",text:st.q.trim()?"No icon matches. Try another word, or add one with ＋ More icons.":"No icons in this group."})); };
  const more=h("button",{type:"button",class:"btn sm icon-more","aria-expanded":"false",html:IC.plus+"More icons",title:"Upload SVG files or find free icons",onclick:()=>{
    if (adder){ adder.remove(); adder=null; more.setAttribute("aria-expanded","false"); return; }
    adder=iconAdder(ids=>{ if (ids[0]){ obj[key]=ids[0]; st.q=""; st.group=""; drawTop(); picked(); } },{compact:true}); panel.append(adder); more.setAttribute("aria-expanded","true"); }});
  const drawTop=()=>{ top.textContent=""; top.append(iconSearchBox(st,Store.draft,draw)); top.append(more); }; // the search also reaches the built-in icons, so it always shows
  const drawNow=()=>{ now.textContent=""; const cur=all().find(ic=>ic.id===obj[key]), openNow=!panel.hidden;
    now.append(h("span",{class:"in-sw","aria-hidden":"true",html:cur?sanitizeSvg(cur.svg):"–"}),h("span",{text:cur?cur.label:"No icon"}),
      h("button",{type:"button",class:"btn sm","aria-expanded":String(openNow),text:openNow?"Close the icons":cur?"Change icon":"Choose an icon",onclick:()=>{ panel.hidden=!panel.hidden; if (!panel.hidden&&!g.firstChild){ drawTop(); draw(); } drawNow(); }}),
      cur&&!openNow?h("button",{type:"button",class:"btn sm",text:"No icon",onclick:()=>{ obj[key]=""; g.textContent=""; drawNow(); onChange(); }}):""); };
  panel.append(top,g); drawNow(); outer.append(now,panel); return outer;
}
/* sortable list of sub-objects, each collapsible */
function listEditor(obj,key,opts,onChange){
  const arr=obj[key]=obj[key]||[], box=h("div",{class:"sub-list"});
  /* Lists whose items carry a picture (slides, chapters, catalog items, cards…) show it on each row and can be filled from the library in one go */
  const mf=(opts.fields||[]).find(f=>f[1]==="media"), mk=mf&&mf[0];
  const thumb=mk?it=>{ const st=mediaState(it[mk]); return it[mk]&&st!=="missing"?h("span",{class:"sub-thumb"+(st?" st-"+st:""),title:st?STATE_TEXT[st]:""},mediaThumb(it[mk])):h("span",{class:"sub-thumb st-"+(st||"empty"),title:STATE_TEXT[st||"empty"],html:IC.plus}); }:null;
  const addFromLib=()=>{ const tray=h("div",{class:"lib-tray"});
    const c=slotCategory(Store.draft,(arr.find(it=>it&&slotCategory(Store.draft,it[mk]))||{})[mk]); if (c) PICK.cat=c; PICK.q=""; PICK.use="unused"; PICK.kind=""; PICK.social=false; const mo=(mf&&mf[3])||{}; if (mo.kinds) PICK.use="";
    tray.append(h("p",{class:"hint",style:"margin:0",text:"Pick the pictures in the order you want them. Each one becomes a new "+(opts.itemName||"item")+" at the end of the list."}),
      libBrowser({ multi:true, ...(mo.kinds?{kinds:mo.kinds,noun:mo.noun}:{}), itemName:opts.itemName||"item", addLabel:"Add as "+(opts.itemName||"item")+"s", onClose:()=>tray.remove(), onAdd:ids=>{
        ids.forEach(id=>{ const it=opts.blank?opts.blank():{}; it[mk]=id; arr.push(it); }); draw(); onChange(); touch();
        toast(ids.length===1?"Added 1 "+(opts.itemName||"item")+" from the library.":"Added "+ids.length+" "+(opts.itemName||"item")+"s from the library."); } }));
    return tray; };
  const draw=()=>{ box.textContent="";
    arr.forEach((it,i)=>box.append(subCard(it,{title:()=>(opts.titleOf?opts.titleOf(it):plain(it[opts.title]))||"Item "+(i+1),kind:opts.kindLabel?opts.kindLabel(it):"",open:false,thumb:thumb?()=>thumb(it):null,
      onToggleHidden:opts.hideable?()=>{ it.hidden=!it.hidden; onChange(); touch(); }:null,
      body:()=>fieldsFor(it,opts.fields,onChange),onRemove:()=>{ arr.splice(i,1); draw(); onChange(); touch(); },
      onDuplicate:()=>{ arr.splice(i+1,0,clone(it)); draw(); box.children[i+1]?._open?.(); onChange(); touch(); }})));
    const addRow=h("div",{class:"sub-add"},h("button",{class:"btn sm",type:"button",html:IC.plus+"Add",onclick:()=>{ arr.push(opts.blank?opts.blank():{}); draw(); const last=box.querySelectorAll(".sub-item"); last.length&&last[last.length-1]._open?.(); onChange(); touch(); }}),
      mk?h("button",{class:"btn sm primary",type:"button",html:IC.plus+"Add from library",title:"Pick several pictures; each becomes a new "+(opts.itemName||"item"),onclick:e=>{ const r=e.currentTarget.parentNode; if (r.nextSibling&&r.nextSibling.classList?.contains("lib-tray")){ r.nextSibling.remove(); return; } r.after(addFromLib()); }}):null);
    box.append(addRow);
    sortable(box,arr,()=>{ draw(); onChange(); touch(); }); };
  draw(); return box;
}
function subCard(item,{title,kind,body,onRemove,open,onDuplicate,onToggleHidden,thumb}){
  const card=h("div",{class:"sub-item"+(open?"":" closed")+(item&&item.hidden?" is-hidden":"")}), t=h("span",{class:"t",text:title()});
  /* Shown / Hidden switch: one tap, and the state is written on it */
  const hideBtn=onToggleHidden?h("button",{class:"vis-pill",type:"button"}):null;
  const syncHide=()=>{ if (!hideBtn) return; const hid=!!item.hidden; card.classList.toggle("is-hidden",hid); hideBtn.innerHTML=(hid?IC.eyeOff:IC.eye)+"<span>"+(hid?"Hidden":"Shown")+"</span>";
    hideBtn.setAttribute("aria-label",hid?"Hidden from visitors. Tap to show it":"Shown to visitors. Tap to hide it"); hideBtn.title=hid?"Hidden from visitors. Tap to show":"Shown to visitors. Tap to hide"; hideBtn.setAttribute("aria-pressed",hid?"true":"false"); };
  if (hideBtn){ hideBtn.addEventListener("click",e=>{ e.stopPropagation(); onToggleHidden(); syncHide(); }); syncHide(); card._syncHide=syncHide; }
  let th=thumb?thumb():null; const syncThumb=()=>{ if (!thumb) return; const n=thumb(); th.replaceWith(n); th=n; };
  const head=h("div",{class:"sub-head"},h("span",{class:"handle",html:IC.grip,"aria-hidden":"true"}),th,kind?h("span",{class:"k",text:kind}):null,t,
    hideBtn,
    onDuplicate?h("button",{class:"x",type:"button","aria-label":"Duplicate",title:"Duplicate",html:IC.copy,onclick:e=>{ e.stopPropagation(); onDuplicate(); }}):null,
    h("button",{class:"x",type:"button","aria-label":"Remove",title:"Remove",html:IC.x,onclick:e=>{ e.stopPropagation(); { const nm=textOf(title()).trim(), kd=typeof kind==="string"?kind.trim():""; confirmInline(card,(nm?"Remove “"+(nm.length>60?nm.slice(0,59)+"…":nm)+"”?":"Remove this item?")+(kd?"\n"+kd:""),onRemove); } }}));
  let built=false; const b=h("div",{class:"sub-body"});
  const build=()=>{ if (built) return; built=true; b.append(body()); b.addEventListener("input",()=>{ t.textContent=title(); }); b.addEventListener("change",()=>{ t.textContent=title(); }); b.addEventListener("click",()=>setTimeout(syncThumb)); };
  head.addEventListener("click",e=>{ if (e.target.closest(".handle")) return; card.classList.toggle("closed"); if (!card.classList.contains("closed")) build(); });
  if (open) build();
  card.append(head,b); card._open=()=>{ card.classList.remove("closed"); build(); }; markCard(item,card);
  return card;
}
/* Every "delete or keep?" question opens as a pop-up in the middle of the screen (confirmdlg.js), so it is seen
   without scrolling. The anchor is kept in the signature for the callers; the pop-up no longer needs it. */
function confirmInline(anchor,msg,yes,yesLabel="Remove"){
  return askConfirm({msg,yes,yesLabel});
}
function sortable(box,arr,onMove){
  if (!Sortable) return;
  armedSortable(box,{handle:".handle",draggable:".sub-item",animation:180,ghostClass:"sortable-ghost",onEnd(e){ if (e.oldIndex===e.newIndex) return; const [m]=arr.splice(e.oldIndex,1); arr.splice(e.newIndex,0,m); onMove(); }});
}
function card(title,...kids){ return h("section",{class:"card-a"},h("h2",{},title),...kids); }
/* Long lists on the left page in 12s, with a filter box once there are more than 8.
   On a phone the list folds into one row showing the item being edited; tap it to choose another. */
const LIST_PAGE=12, MD={};
const textOf=x=>x==null?"":typeof x==="object"&&x.nodeType?x.textContent:plain(x);
function masterDetail(body,{items,selKey,label,kind,group,onAdd,addLabel,detail,blank=false}){
  const st=MD[selKey]=MD[selKey]||{page:0,q:"",all:false};
  /* The list is a dropdown (studiolook.js): one row with the item being edited, ‹ › to step through, and the list opens below it.
     With "List on the left" chosen (wide screens only) it shows as before, beside the editor. */
  const list=h("div",{class:"list md-list md-dd",role:"list"}), det=h("div",{class:"md-det",style:"display:flex;flex-direction:column;gap:20px;min-width:0"});
  const head=h("button",{class:"md-head",type:"button","aria-expanded":"false","aria-haspopup":"listbox",title:"Choose another one"}), rows=h("div",{class:"md-rows"}), pg=h("div",{class:"md-pager"}), addSlot=h("div",{class:"md-add"});
  const find=h("input",{type:"search",class:"md-find",placeholder:"Filter this list…","aria-label":"Filter this list",value:st.q});
  const drop=h("div",{class:"md-drop"},find,rows,pg,addSlot);
  const stepBtn=(dir,lbl)=>h("button",{type:"button",class:"md-step",title:lbl,"aria-label":lbl,html:dir<0?"&#8249;":"&#8250;",onclick:()=>{ const n=stepItem(shown().map(x=>x.id),Admin.sel[selKey],dir); if (n!=null) choose(n); }});
  const prev=stepBtn(-1,"Previous"), next=stepBtn(1,"Next");
  find.addEventListener("input",()=>{ st.q=find.value; st.page=0; drawList(); });
  const setOpen=o=>{ list.classList.toggle("open",o); head.setAttribute("aria-expanded",String(o));
    if (o) requestAnimationFrame(()=>{ if (!find.hidden) find.focus({preventScroll:true}); else (rows.querySelector(".li.on")||rows.querySelector(".li"))?.focus({preventScroll:true}); }); };
  list._close=()=>setOpen(false);
  head.addEventListener("click",()=>setOpen(!list.classList.contains("open")));
  find.addEventListener("keydown",e=>{ if (e.key==="Enter"){ const f=rows.querySelector(".li"); if (f){ e.preventDefault(); f.click(); } } });
  list.append(head,prev,next,drop);
  const cols=h("div",{class:"cols md-cols"},list,det);
  const shown=()=>{ const q=st.q.trim().toLowerCase(); return q?items().filter(x=>(textOf(label(x))+" "+(kind?textOf(kind(x)):"")).toLowerCase().includes(q)):items(); };
  const choose=id=>{ Admin.sel[selKey]=id; setOpen(false); draw();
    /* coming back up to the editor's top when the choice was made from far down the page */
    const top=cols.getBoundingClientRect().top; if (top<0) scrollTo({top:scrollY+top-parseFloat(getComputedStyle(cols).getPropertyValue("--adm-stick")||0)-8}); };
  /* Editing a name only redraws the list on the left. The detail is built once per selection,
     so a text box being typed in is never replaced (that is what used to drop the focus). */
  const drawList=()=>{ rows.textContent=""; pg.textContent=""; addSlot.textContent="";
    const all=items(), sh=shown(), I=pageInfo(sh.length,LIST_PAGE,st.page); st.page=I.page;
    find.hidden=all.length<=8&&!st.q;
    const cur=all.find(x=>x.id===Admin.sel[selKey]);
    head.textContent=""; head.append(...[h("span",{class:"md-cur",text:cur?textOf(label(cur)):"Choose…"}),cur&&kind&&textOf(kind(cur))!==textOf(label(cur))?h("span",{class:"md-kind",text:textOf(kind(cur))}):null,h("small",{title:"Where this one is in the list",text:cur?(all.indexOf(cur)+1)+" of "+all.length:all.length+(all.length===1?" item":" items")}),h("i",{"aria-hidden":"true"})].filter(Boolean));
    prev.disabled=next.disabled=all.length<2;
    let grp=""; // group(x): a small heading where the group changes (Pages → Spotlight pages)
    (st.all?sh:sh.slice(I.start,I.end)).forEach(x=>{ const g=group?group(x):""; if (g!==grp){ grp=g; if (g) rows.append(h("p",{class:"md-group",text:g})); } rows.append(h("button",{class:"li"+(x.id===Admin.sel[selKey]?" on":""),type:"button","aria-current":x.id===Admin.sel[selKey]?"true":null,onclick:()=>choose(x.id)},label(x),kind?h("small",{text:kind(x)}):null)); });
    if (!sh.length) rows.append(h("p",{class:"md-none",text:"Nothing matches “"+st.q+"”."}));
    const p=pager({total:sh.length,size:LIST_PAGE,page:st.page,all:st.all,compact:true,noun:"items",onPage:n=>{ st.page=n; drawList(); },onAll:v=>{ st.all=v; drawList(); }}); if (p) pg.append(p);
    if (onAdd) addSlot.append(h("button",{class:"btn sm",type:"button",style:"margin-top:6px",html:IC.plus+esc(addLabel),onclick:()=>{ const done=n=>{ if (!n) return; st.q=""; find.value=""; touch(); choose(n.id); }; done(onAdd(done)); }}));
  };
  const draw=()=>{
    if (!items().some(x=>x.id===Admin.sel[selKey])) Admin.sel[selKey]=blank?undefined:items()[0]?.id; // blank: nothing is open until it is picked
    const i=shown().findIndex(x=>x.id===Admin.sel[selKey]); if (i>=0) st.page=Math.floor(i/LIST_PAGE); // keep the item being edited in view
    drawList(); det.textContent=""; const cur=items().find(x=>x.id===Admin.sel[selKey]); if (cur) det.append(...[].concat(detail(cur,drawList)).filter(Boolean));
  };
  body.append(cols); draw(); return draw;
}
function idOk(v,list,self){ return /^[a-z][a-z0-9-]{1,30}$/.test(v) && !["admin","settings","sidebar","customize","upgrade","downloads"].includes(v) && !list.some(x=>x!==self&&x.id===v); }

/* Contact and quote request forms: where messages go, the thank-you line and Dorma's email. */
function formsCard(D){
  if (!D.site.forms||typeof D.site.forms!=="object") D.site.forms={mode:"inbox",thanks:{en:"",ar:""}};
  const unread=Badges.unread?" ("+Badges.unread+" unread)":"";
  return card("Forms and enquiries",h("p",{class:"adm-intro",style:"margin:0"},"Contact and quote request forms (service pages, catalogs, the Request a Quote pop-up and proposals) save each message to ",
      h("button",{type:"button",class:"linkish",text:"Inbox"+unread,onclick:()=>openPanel("inbox")}),". Nobody else can read them. If the Inbox can't be reached, the visitor's email app opens with the message instead, addressed to the email below. Publish to apply."),
    fieldsFor(D.site.forms,[["mode","select","Messages from the site's forms go to",{options:[["inbox","Studio Inbox (recommended)"],["email","The visitor's email app (nothing is saved)"]]}],["thanks","area","Thank-you message after sending",{wide:true,rows:2}]]),
    fieldsFor(D.site,[["quoteEmail","text","Dorma's email (email app fallback, and shown on printable proposals)",{placeholder:"name@company.com"}]]));
}
/* Site basics → Your phone, WhatsApp and email (cfg.site.contact): every Call / WhatsApp / email button with nothing typed uses these (contact.js siteContacts). */
/* Site basics → where the Coming soon page went (23 Dec): it is a Spotlight page in the Pages list */
function spotLinkCard(D){
  const list=D.pages.filter(isSpot), open=p=>{ Admin.sel.pages=p.id; openPanel("pages"); };
  return card("Coming soon and other Spotlight pages",h("p",{class:"adm-intro",style:"margin:0",text:"A temporary page visitors see instead of the site or before it: Coming soon, a seasonal greeting, a big offer. They are edited in Pages, at the top of the list."}),
    h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},...list.map(p=>h("button",{type:"button",class:"btn sm",text:(plain(p.title)||p.id)+" · "+spotWord(p),onclick:()=>open(p)})),
      h("button",{type:"button",class:"btn sm",html:IC.plus+"New Spotlight page",onclick:()=>openNewPage("spot")})));
}
function contactCard(D){
  if (!D.site.contact||typeof D.site.contact!=="object") D.site.contact={phone:"",whatsapp:"",email:""};
  const now=siteContacts(D), got=h("p",{class:"act-uses",style:"margin:8px 0 0;font-size:.85rem;color:var(--muted)"});
  const say=()=>{ const n=siteContacts(Store.draft); got.textContent="Buttons use now: Call "+(n.phone||"(none)")+" · WhatsApp "+(n.whatsapp||"(none)")+" · Email "+(n.email||"(none)"); };
  const f=fieldsFor(D.site.contact,[["phone","text","Phone number for Call buttons",{noAi:true,placeholder:now.phone||"+971 50 123 4567"}],["whatsapp","text","WhatsApp number (empty = the phone number)",{noAi:true,placeholder:now.whatsapp||"+971 50 123 4567"}],["email","text","Email for email buttons",{noAi:true,placeholder:now.email||"name@company.com"}]],()=>say());
  say();
  return card("Your phone, WhatsApp and email",h("p",{class:"adm-intro",style:"margin:0"},"Type them once here. Every button set to Call, WhatsApp or Send an email with no number of its own uses these, so changing a number here changes it everywhere. Empty ones use the phone bottom menu's, the WhatsApp button's and the forms' email. Publish to apply."),f,got);
}

/* ---------- panels ---------- */
/* Pages and content → Site basics → Breadcrumbs (crumbs.js): the trail at the top of every page and modal */
function crumbsCard(D){
  if (!D.site.crumbs||typeof D.site.crumbs!=="object") D.site.crumbs={show:true,inModals:true,onHome:false,current:true,homeLabel:"",sep:"chevron"};
  return card("Breadcrumbs",h("p",{class:"adm-intro",style:"margin:0",text:"A small trail at the top of every page (Home › Services) and every pop-up (Home › Services › the pop-up). Arabic pages show it right to left. A page or a pop-up can hide it for itself (Pages → a page, Pop-ups → a pop-up), and a page can name a parent page to sit under."}),
    fieldsFor(D.site.crumbs,[["show","toggle","Show breadcrumbs on the pages"],["inModals","toggle","Show breadcrumbs in pop-ups"],["onHome","toggle","Also on the home page (just the first link)"],
      ["current","toggle","End with the name of the page or pop-up you are on"],["homeLabel","text","Name of the first link (empty: Home / الرئيسية)"],["sep","select","Between the links",{options:CRUMB_SEPS,preview:false}]]));
}
/* Name labels: a per-browser debugging aid (namelabels.js). Only this browser, only while signed in; visitors never see them. */
function nameLabelsCard(){
  const i=h("input",{type:"checkbox",id:uid("f")}); i.checked=labelsOn();
  i.addEventListener("change",()=>{ setLabelsOn(i.checked); toast(i.checked?"Name labels on. Open the site to see them.":"Name labels off."); });
  return card("Name labels on the site (for finding things)",h("p",{class:"adm-intro",style:"margin:0",text:"Shows a small tag on the live site with the name of the page and of every section, saved section, flow and pop-up. Tap a tag to open that thing here in the studio. Only you see them: they appear on this browser, while you are signed in, and never for visitors. Nothing is published."}),
    seeTab("To also see where words, pictures and settings come from, use Debug mode in","site","Site basics"),
    h("div",{class:"fields"},h("div",{class:"field"},h("label",{class:"toggle",for:i.id},i,"Show name labels on the site (this browser only)"))),
    h("div",{},h("button",{class:"btn sm",type:"button",html:IC.site+"Open the site with labels",onclick:()=>{ setLabelsOn(true); i.checked=true; viewSite(); }})));
}
/* Debug mode: one switch for this browser (debugmode.js has what it finds, debugsite.js draws it on the site). */
function debugCard(){
  const i=h("input",{type:"checkbox",id:uid("f")}); i.checked=debugOn();
  i.addEventListener("change",()=>{ setDebug(i.checked); toast(i.checked?"Debug mode on. Open the draft or the live site to use it.":"Debug mode off."); });
  const open=(go)=>()=>{ setDebug(true); go(); };
  return card("Debug mode",h("p",{class:"adm-intro",style:"margin:0",text:"Puts a tag on every section of the site. Tap a tag to see where its words, pictures and look come from, what needs fixing, and a button to each place in the studio. The bar at the bottom lists the page's problems and the sections visitors don't see, and why. Only you see it: on this browser, while you are signed in. Nothing is published."}),
    h("div",{class:"fields"},h("div",{class:"field"},h("label",{class:"toggle",for:i.id},i,"Debug mode (this browser only)"))),
    h("div",{class:"row-tools"},h("button",{class:"btn sm",type:"button",html:IC.eye+"Open the draft",onclick:open(()=>previewDraft())}),h("button",{class:"btn sm",type:"button",html:IC.site+"Open the live site",onclick:open(viewSite)})));
}
/* The Da Vinci button on the page (pageedit.js, magicstyles.js designsAt): on/off for everyone who edits, and whether a section may become another kind */
function otherDesignsCard(D){
  const o=D.site.otherDesigns=D.site.otherDesigns&&typeof D.site.otherDesigns==="object"?D.site.otherDesigns:{};
  if (o.on===undefined) o.on=true; if (o.mix===undefined) o.mix=true;
  return card("Da Vinci on the page",h("p",{class:"adm-intro",style:"margin:0",text:"In the live preview's Edit on page, tap a section, flow or pop-up and press Da Vinci (also on every section in Site map). It shows three other designs for it, with the same words in English and Arabic, pictures and links. Use one, or press Three more. Saying “Da Vinci” picks one for you at once. Nothing changes until you use one, and Undo puts it back. Visitors never see this."}),
    fieldsFor(o,[["on","toggle","Da Vinci button in Edit on page and Site map"],["mix","toggle","Also offer other kinds of section",{hint:"Only kinds that can show all its words and pictures, for example cards to steps, or a picture with text to a page header. Off: cards stay cards."}]]));
}
/* Pages → a page → Top of the page: the full hero, a shorter banner, or nothing (banner.js switchTop hides the other one, never deletes it) */
function topOfPage(p){
  const now=topKind(p), s=h("select",{id:uid("f")},[["hero","Hero (full picture or carousel)"],["banner","Banner (a shorter band: picture or colour, title, short line, button)"],["none","Nothing (the page starts with its first section)"]].map(([v,l])=>h("option",{value:v,text:l,selected:v===now})));
  s.addEventListener("change",()=>{ const r=switchTop(p,s.value,type=>({id:uid("s"),type,...SECTION_BLANK[type]()}));
    if (!r.changed) return; touch(); openPanel("pages");
    toast(s.value==="banner"?(r.made?"Banner added at the top. The hero is hidden, not deleted: switch back any time.":"The banner is back at the top. The hero is hidden."):s.value==="hero"?(r.made?"Hero added at the top. The banner is hidden.":"The hero is back at the top. The banner is hidden."):"The top section is hidden. The page starts with its next section."); });
  return h("div",{class:"field wide"},h("label",{for:s.id,text:"Top of the page"}),s,h("span",{class:"hint",text:"Edit the banner or hero itself in Sections below (it is the first one)."}));
}
function panelSite(body){
  const D=Store.draft;
  body.append(h("p",{class:"adm-intro",text:"The words and facts every page uses: the brand name, home page, footer, your phone, WhatsApp and email, the languages, breadcrumbs and what Google and shared links show. Each page's name in the menu is set on the page itself (Pages and content → Pages, or Site map). How the site looks is under Design."}));
  body.append(card("Brand and home page",fieldsFor(D.site,[["brand","text","Brand name"],["footer","text","Footer text"],["homePage","page","Home page"],["showStudioLink","toggle","Studio button in the site header (only you see it, when signed in on that browser; publish to apply)"]]),
    seeTab("The header button's words and link are under","headerMenu","Design → Header, logo and menus")));
  body.append(card("Languages and numbering",h("p",{class:"adm-intro",text:"Choose the languages visitors can read. With both, a switch in the header lets them change language. When Arabic is on, every text box in the studio shows English and Arabic side by side. A language left empty shows the other language's text."}),
    fieldsFor(D.site,[["languages","select","Site languages",{options:[["en","English only"],["ar","Arabic only"],["both","English and Arabic"]]}],["defaultLang","select","Language for first-time visitors",{options:[["en","English"],["ar","العربية"]]}],["showNumbers","toggle","Show numbering (01, 02… counters, steps and badges)"]],(v,k)=>{ if (k==="languages") openPanel("site"); })));
  body.append(debugCard());
  if (tabOk("pages")) body.append(spotLinkCard(D));
  body.append(contactCard(D));
  body.append(factSheetCard(D,()=>openPanel("site")));
  if (tabOk("branches")) body.append(card("Branches",h("p",{class:"adm-intro",style:"margin:0"},"More than one place? Give each branch its own address, phone, hours and map in ",h("button",{type:"button",class:"linkish",text:"Branches"+((D.branches||[]).length?" ("+D.branches.length+")":""),onclick:()=>openPanel("branches")}),".")));
  body.append(crumbsCard(D));
  if (tabOk("seo")) body.append(shareCard(D,()=>openPanel("seo"))); // static pages and link previews are built for Dorma only
  /* Other sites have no Backups tab, so the draft tools stay here for them. */
  if (Store.siteId) body.append(draftToolsCard("site"));
  body.append(card("Moved from this tab",h("p",{class:"adm-intro",style:"margin:0"},"Looking for something that used to be here? ",
    ...[["Header button","headerMenu"],["Logo and loading screen","logo"],["Forms and enquiries","inboxSet"],["Name labels and Da Vinci on the page","studioOpts"],["Page names in the menu","outline"]].filter(([,k])=>tabOk(k)).flatMap(([t,k],i)=>[i?" · ":"",h("button",{type:"button",class:"linkish",text:t,onclick:()=>openPanel(k)})]),
    !Store.siteId&&tabOk("backups")?[" · ",h("button",{type:"button",class:"linkish",text:"Copy settings and reset",onclick:()=>openPanel("backups")})]:null)));
}
/* Design → Studio options: helpers that change only the studio (name labels on the site, Da Vinci on the page). */
function panelStudioOpts(body){
  body.append(nameLabelsCard());
  body.append(otherDesignsCard(Store.draft));
}
/** Copy the settings as text, paste them back, discard the draft or start again (Site care → Backups and versions). */
function draftToolsCard(back){
  let area;
  const again=()=>openPanel(back);
  return card("Copy settings as text",h("p",{class:"adm-intro"},"Copy every setting as text, or paste settings to replace the draft. You can also throw away the draft changes, or start again from the starter template."),
    h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},
      h("button",{class:"btn",type:"button",text:"Copy settings",onclick:async()=>{ const s=JSON.stringify(Store.draft); try { await navigator.clipboard.writeText(s); toast("Settings copied"); } catch(e){ area.value=s; area.select(); toast("Select all and copy the text below"); } }}),
      h("button",{class:"btn",type:"button",text:"Replace draft with pasted settings",onclick:()=>{ try { const c=JSON.parse(area.value); Store.draft=normalize(c); touch({theme:true}); toast("Draft replaced"); again(); } catch(e){ toast("That text isn't a valid settings backup."); } }}),
      h("button",{class:"btn",type:"button",text:"Discard draft changes",onclick:e=>confirmInline(e.currentTarget.parentNode,"Go back to the live version?",()=>{ Store.draft=clone(Store.live); touch({theme:true}); again(); })}),
      h("button",{class:"btn danger",type:"button",text:"Reset to starter template",onclick:e=>confirmInline(e.currentTarget.parentNode,"Replace the draft with the starter template?",()=>{ Store.draft=clone(STARTER); touch({theme:true}); again(); })})),
    (area=h("textarea",{class:"code","aria-label":"Settings text",rows:4,style:"width:100%;padding:10px;border-radius:7px;border:1px solid var(--faint);background:var(--field-bg);font-family:var(--mono);font-size:.74rem"})));
}
/* ---------- Design → Header, logo and menus → Logo ----------
   Versions (white, colour, silver, added SVGs or library images) and the places that use them, each with a version for
   dark and light backgrounds and its own size on computers and phones. Data: cfg.site.logos (see core.js logoFor). */
const LOGO_PLACE_INFO={
  header:{title:"Header",intro:"The logo at the top of every page.",tones:[["dark","On dark pages"],["light","On light pages (light mode)"],["hero","Over a hero image or carousel"]],size:["height","Height (px)",16,120]},
  menu:{title:"Full-screen menu",intro:"At the bottom of the menu that opens from the menu button. It follows the header: dark or light.",tones:[["dark","On the dark menu"],["light","On the light menu"]],size:["height","Height (px)",16,140]},
  footer:{title:"Footer",intro:"An optional logo at the bottom of every page, above the footer text.",tones:[["dark","On dark pages"],["light","On light pages"]],size:["height","Height (px)",16,160]},
  loader:{title:"Page loader",intro:"Shown while the site loads, when Loader → Show is set to Logo image. Its background and animation are under Logo → Loading screen.",tones:[["dark","On the dark background"],["light","On the white background"]],size:["width","Width (px)",80,480]},
  modal:{title:"Pop-up header",intro:"At the top of every pop-up, before its small label.",tones:[["dark","On dark pop-ups"],["light","On light pop-ups (light mode)"]],size:["height","Height (px)",14,80]}
};
const LOGO_SIZE_OPTS=[["","Exact size (below)"],["s","Small"],["m","Medium"],["l","Large"]];
function logoVersionOptions(D,{auto=true,silver=true}={}){
  const L=D.site.logos;
  return [...(auto?[["auto","Automatic (white on dark, colour on light)"]]:[]),["white","White logo"],["colour","Colour logo"],...(silver?[["silver","Silver logo"],["allwhite","All-white logo"]]:[]),
    ...L.versions.map(v=>[v.id,(v.name||"Added version")+(v.svg?" (SVG)":"")])];
}
const LOGO_BG={dark:"Dark",light:"Light",hero:"Over a picture"};
function logoPreview(D,place,tones){
  const box=h("div",{class:"logo-prev"});
  tones.forEach(([t])=>{ const n=logoNode(D,place,t,{alt:""});
    if (place==="loader"){ const sz=logoFor(D,"loader",t).size; n.style.width=`min(${sz}px,100%)`; n.querySelector("img").style.cssText="width:100%;height:auto"; } // the loader is sized by width
    box.append(h("div",{class:"lp lp-"+t},n,h("small",{text:LOGO_BG[t]}))); });
  return box;
}
function versionPreview(D,id){
  const box=h("div",{class:"logo-prev"}); const tmp={site:{...D.site,logos:{...D.site.logos,places:{...D.site.logos.places,header:{dark:id,light:id,hero:id,height:40}}}},media:D.media};
  ["dark","light"].forEach(t=>box.append(h("div",{class:"lp lp-"+t},logoNode(tmp,"header",t,{alt:""}),h("small",{text:LOGO_BG[t]}))));
  return box;
}
function panelLogo(body){
  const D=Store.draft, L=D.site.logos, S=L.silver;
  const redraw=()=>openPanel("logo");
  const keepScroll=fn=>()=>{ const y=scrollY; fn(); requestAnimationFrame(()=>scrollTo(0,y)); };
  body.append(h("p",{class:"adm-intro",text:"Every version of the logo and where each one shows. Pick a version for dark and light backgrounds in each place, and set its size on computers and phones. The silver version is made from another version, so it works with the PNG logo now and with an SVG once you add one."}));

  /* --- one press: the white logo on every dark place, the colour logo on every light one --- */
  const vName=k=>{ const v=L.versions.find(x=>x.id===L[k]); return v?(v.name||"Added version")+(v.svg?" (SVG)":""):"the built-in "+(k==="white"?"white":"colour")+" logo"; };
  const allAuto=LOGO_PLACES.every(k=>LOGO_PLACE_INFO[k].tones.every(([t])=>(L.places[k][t]||"auto")==="auto"));
  body.append(card("White on dark, colour on light",h("p",{class:"adm-intro",style:"margin:0",text:`White logo: ${vName("white")}. Colour logo: ${vName("colour")}. Change them under Versions below.`}),
    h("p",{class:"hint",style:"margin:0",text:allAuto?"Every place already shows the white logo on dark and the colour logo on light.":"Some places use their own version (for example silver). One press sets every place to Automatic."}),
    h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},h("button",{class:"btn sm"+(allAuto?"":" primary"),type:"button",text:"Use white on dark and colour on light everywhere",
      onclick:e=>confirmInline(e.currentTarget.parentNode,"Set the header, menu, footer, loader and pop-up logos to Automatic?",()=>{ LOGO_PLACES.forEach(k=>LOGO_PLACE_INFO[k].tones.forEach(([t])=>{ L.places[k][t]="auto"; })); touch(); toast("White on dark, colour on light, everywhere."); keepScroll(redraw)(); },"Set")}))));

  /* --- where each version shows --- */
  const places=h("div",{class:"logo-places"});
  LOGO_PLACES.forEach(k=>{
    const I=LOGO_PLACE_INFO[k], P=L.places[k], prev=h("div");
    const draw=()=>prev.replaceChildren(logoPreview(D,k,I.tones));
    const opts=logoVersionOptions(D);
    const schema=[...(k==="footer"?[["show","toggle","Show a logo in the footer"]]:k==="modal"?[["show","toggle","Show the logo in every pop-up header"]]:[]),
      ...I.tones.map(([t,l])=>[t,"select",l,{options:t==="hero"?[["auto","Same as on dark pages"],...opts.slice(1)]:opts}]),
      ["sizeName","select","Size",{options:LOGO_SIZE_OPTS}],[I.size[0],"range",I.size[1]+(P.sizeName?" (used when Size is Exact)":""),{min:I.size[2],max:I.size[3],step:1}],["phone","range",(I.size[0]==="width"?"Width":"Height")+" on phones (0 = same)",{min:0,max:I.size[3],step:1}]];
    const extra=k==="header"?fieldsFor(D.site,[["logoMode","select","Header shows",{options:[["image","Logo image"],["text","Brand name as text"]]}]]):k==="menu"?fieldsFor(D.theme.menu,[["logoBottom","toggle","Logo at the bottom of the menu"]]):null;
    draw();
    places.append(card(I.title,h("p",{class:"adm-intro",style:"margin:0",text:I.intro}),prev,extra,fieldsFor(P,schema,draw),
      k==="loader"?h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},h("button",{class:"btn",type:"button",text:"Preview loader",onclick:()=>previewLoader(D)}),h("button",{class:"btn",type:"button",text:"Loader settings",onclick:()=>openPanel("site")})):null));
  });
  body.append(h("h2",{class:"logo-h",text:"Where each version shows"}),places);

  /* --- versions --- */
  body.append(h("h2",{class:"logo-h",text:"Versions"}));
  const added=()=>[["","Built-in Dorma logo, or the library image below"],...L.versions.map(v=>[v.id,v.name||"Added version"])];
  body.append(card("White logo",h("p",{class:"adm-intro",style:"margin:0",text:"For dark backgrounds. Use an added SVG version, a library image, or leave both empty for the built-in white Dorma logo."}),versionPreview(D,"white"),
    fieldsFor(L,[["white","select","Use this version",{options:added()}]],keepScroll(redraw)),
    L.white?null:fieldsFor(D.site,[["logo","media","Library image (None uses the built-in white logo)",{allowNone:true}]],keepScroll(redraw))));
  body.append(card("Colour logo",h("p",{class:"adm-intro",style:"margin:0",text:"For light backgrounds (light mode, the white loader). Use an added SVG version, a library image, or leave both empty for the built-in blue Dorma logo."}),versionPreview(D,"colour"),
    fieldsFor(L,[["colour","select","Use this version",{options:added()}]],keepScroll(redraw)),
    L.colour?null:fieldsFor(D.site,[["logoLight","media","Library image (None uses the built-in colour logo)",{allowNone:true}]],keepScroll(redraw))));
  const sPrev=h("div"), sDraw=()=>sPrev.replaceChildren(versionPreview(D,"silver"));
  const custom=h("div",{hidden:S.preset!=="custom"},fieldsFor(S,[["dark","color","Shadow colour"],["light","color","Highlight colour"]],sDraw));
  sDraw();
  body.append(card("Silver logo",h("p",{class:"adm-intro",style:"margin:0",text:"A brushed-silver gradient painted through the shape of another version, for dark sections, the menu or the loader. Pick it in any place above. With an SVG, the edges stay sharp at every size."}),sPrev,
    fieldsFor(S,[["from","select","Made from",{options:logoVersionOptions(D,{auto:false,silver:false})}],["preset","select","Finish",{options:[["classic","Classic silver"],["bright","Bright platinum"],["steel","Dark steel"],["custom","My colours"]]}],
      ["angle","range","Gradient angle (°)",{min:0,max:180,step:1}],["shine","select","Shine",{options:[["none","None"],["once","One sweep when it appears"],["loop","Sweeps now and then"]]}],["shineTime","range","Time between sweeps (seconds)",{min:2,max:12,step:.5}]],
      (v,k)=>{ if (k==="preset") custom.hidden=S.preset!=="custom"; sDraw(); }),custom));
  L.mono=L.mono||{from:"white"};
  const wPrev=h("div"), wDraw=()=>wPrev.replaceChildren(versionPreview(D,"allwhite"));
  wDraw();
  body.append(card("All-white logo",h("p",{class:"adm-intro",style:"margin:0",text:"Every part of the logo in plain white, the coloured stripes too, for photos and strong colours. It is painted through the shape of another version, so it works with the PNG logo now and stays sharp once you add the SVG. Pick it in any place above or in a section’s logo."}),wPrev,
    fieldsFor(L.mono,[["from","select","Made from",{options:logoVersionOptions(D,{auto:false,silver:false})}]],wDraw)));

  /* --- added versions --- */
  const file=h("input",{type:"file",accept:".svg,image/svg+xml",multiple:true,hidden:true});
  file.addEventListener("change",async()=>{ const fs=[...(file.files||[])]; let n=0;
    for (const f of fs){ const svg=cleanLogoSvg(await f.text()); if (!svg){ toast(f.name+" isn't a valid SVG."); continue; }
      L.versions.push({id:uid("lv"),name:f.name.replace(/\.svg$/i,"").replace(/[-_]+/g," "),svg,image:""}); n++; }
    file.value=""; if (n){ touch(); toast(n===1?"SVG added. Pick it in a place above, or use it as the white or colour logo.":`${n} SVGs added.`); keepScroll(redraw)(); } });
  const list=h("div",{class:"sub-list"});
  L.versions.forEach((v,i)=>{
    const vp=h("div"), vd=()=>vp.replaceChildren(versionPreview(D,v.id));
    const code=h("div",{class:"fields"},F(v,"svg","code","SVG code",{wide:true,hint:"Paste the SVG from your design app, or upload the file. Clear it to use a library image instead."},()=>{ const c=cleanLogoSvg(v.svg); if (v.svg&&c){ v.svg=c; } vd(); }));
    const uses=[L.white===v.id?"white logo":"",L.colour===v.id?"colour logo":"",S.from===v.id?"silver":"",...LOGO_PLACES.filter(k=>Object.values(L.places[k]).includes(v.id)).map(k=>LOGO_PLACE_INFO[k].title.toLowerCase())].filter(Boolean);
    list.append(subCard(v,{title:()=>v.name||"Added version",kind:v.svg?"SVG":"Image",open:false,thumb:()=>{ const n=logoNode({site:{logos:{...L,places:{header:{dark:v.id}}}},media:D.media},"header","dark"); n.classList.add("lp-thumb"); return n; },
      onRemove:()=>{ L.versions.splice(i,1); [ "white","colour"].forEach(k=>{ if (L[k]===v.id) L[k]=""; }); if (S.from===v.id) S.from="white";
        LOGO_PLACES.forEach(k=>Object.keys(L.places[k]).forEach(t=>{ if (L.places[k][t]===v.id) L.places[k][t]="auto"; })); touch(); keepScroll(redraw)(); },
      body:()=>{ vd(); return h("div",{style:"display:flex;flex-direction:column;gap:14px"},vp,
        h("p",{class:"hint",style:"margin:0",text:uses.length?"Used as: "+uses.join(", "):"Not used yet. Pick it in a place above, or below."}),
        fieldsFor(v,[["name","text","Name"]]),code,
        v.svg?null:fieldsFor(v,[["image","media","Library image",{allowNone:true}]],vd),
        h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},
          h("button",{class:"btn sm",type:"button",text:"Use as white logo",onclick:()=>{ L.white=v.id; touch(); toast("Now the white logo everywhere it's used."); keepScroll(redraw)(); }}),
          h("button",{class:"btn sm",type:"button",text:"Use as colour logo",onclick:()=>{ L.colour=v.id; touch(); toast("Now the colour logo everywhere it's used."); keepScroll(redraw)(); }}),
          h("button",{class:"btn sm",type:"button",text:"Make silver from it",onclick:()=>{ S.from=v.id; touch(); toast("The silver logo is now made from this version."); keepScroll(redraw)(); }}))); }}));
  });
  body.append(card("Added versions",h("p",{class:"adm-intro",style:"margin:0",text:"Upload SVG files of the logo (for example white, colour, the mark alone or a stacked version), or add a library image. Each one can be used in any place above, as the white or colour logo, or as the shape for the silver logo."}),
    list.children.length?list:h("p",{class:"hint",style:"margin:0",text:"No added versions yet. The built-in PNG logos are used until you add one."}),
    h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},
      h("button",{class:"btn primary",type:"button",html:IC.upload+"Upload SVG",onclick:()=>file.click()}),
      h("button",{class:"btn",type:"button",html:IC.plus+"Add a library image",onclick:()=>{ L.versions.push({id:uid("lv"),name:"Logo version "+(L.versions.length+1),svg:"",image:""}); touch(); keepScroll(redraw)(); }}),file)));
  body.append(loaderCard()); // the loading screen sits with the logo it shows
}
function loaderCard(){
  const D=Store.draft, L=D.loader;
  const thumb=h("div",{class:"ld-thumb"}), note=h("span",{class:"hint"});
  const redraw=()=>{ const bad=L.logo && !sanitizeSvg(L.logo); note.textContent=bad?"That text isn't a valid SVG, so the wordmark is shown instead.":""; thumb.dataset.bg=L.bg; thumb.innerHTML=markHtml({...L,logo:bad?"":L.logo},loaderLogo(L,D)); };
  const file=h("input",{type:"file",accept:".svg,image/svg+xml",hidden:true});
  file.addEventListener("change",async()=>{ const f=file.files&&file.files[0]; if (!f) return; const txt=await f.text(); if (!sanitizeSvg(txt)){ toast("That file isn't a valid SVG."); return; } L.logo=txt; L.mark="svg"; touch(); openPanel("logo"); });
  const c=card("Loading screen",
    h("p",{class:"adm-intro",text:"Shown while the site loads. By default it uses the white logo on the dark site background (choose the version under Design → Header, logo and menus → Logo). You can also show a typed wordmark, or an SVG logo (needed for the Draw animation). Visitors see your published choice from their second visit; the very first visit shows the white Dorma logo."}),
    thumb,
    fieldsFor(L,[["enabled","toggle","Show the loader"],["mark","select","Show",{options:[["image","Logo image"],["wordmark","Typed wordmark"],["svg","SVG logo"]]}],["bg","select","Background",{options:[["theme","Site background (dark)"],["light","White (uses the colour logo)"]]}],["style","select","Animation",{options:[["reveal","Reveal: logo wipes in, colour line sweeps"],["draw","Draw: outlines draw, then fill"],["pulse","Pulse: soft glow"]]}],["exit","select","Exit",{options:[["wipe","Wipe up"],["fade","Fade"]]}],["minTime","range","Minimum time on screen (seconds)",{min:0,max:4,step:.1}],["text","text","Wordmark"],["sub","text","Line under the wordmark (not shown with a logo image)"]],redraw),
    h("p",{class:"hint",style:"margin:0"},"The logo version and its size on each background are set above, under Where each version shows."),
    h("div",{class:"fields"},F(L,"logo","code","Logo SVG (optional, replaces the wordmark)",{wide:true,hint:"Paste SVG code, or upload a file. Simple outlined shapes work best with the Draw animation."},redraw)),
    h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},
      h("button",{class:"btn",type:"button",text:"Upload SVG logo",onclick:()=>file.click()}),
      h("button",{class:"btn primary",type:"button",text:"Preview loader",onclick:()=>previewLoader(D)}),file),note);
  redraw(); return c;
}
function signInForm(){
  const ar=Admin.dishOnly, t=(en,a)=>ar?a:en; // #dish, the team board, is in Arabic
  const email=h("input",{type:"text",autocomplete:"username",autocapitalize:"none",spellcheck:"false",dir:"ltr",required:true,id:"si-email"}), pw=h("input",{type:"password",autocomplete:"current-password",required:true,id:"si-pw"});
  const msg=h("p",{class:"mono",role:"alert",style:"color:var(--bad);min-height:1.2em"}), go=h("button",{class:"btn primary",type:"submit",html:t("Sign in","دخول")+(ar?"":ARROW_SVG)});
  const form=h("form",{class:"signin",dir:ar?"rtl":null,lang:ar?"ar":null},h("span",{class:"mark"}),h("h1",{class:"h3",text:t("Studio sign-in","طبق اليوم")}),h("p",{class:"lede",text:t("Only editors can open the studio.","سجّل الدخول بحسابك في فريق دورما.")}),
    h("label",{for:"si-email",text:t("Email or username","اسم المستخدم أو البريد الإلكتروني")}),email,h("label",{for:"si-pw",text:t("Password","كلمة المرور")}),pw,msg,go,
    h("a",{class:"more",href:"#"+(Store.live?.site.homePage||"home"),html:t("Back to the site"+ARROW_SVG,"العودة إلى الموقع")}));
  form.addEventListener("submit",async e=>{ e.preventDefault(); go.disabled=true; msg.textContent=""; const err=await signIn(email.value.trim(),pw.value); go.disabled=false; if (err){ msg.textContent=t(err,/match an account/.test(err)?"اسم المستخدم أو كلمة المرور غير صحيحة.":"تعذّر الدخول. تحقّق من الاتصال وحاول مرة أخرى."); return; } route(); });
  return h("div",{class:"denied"},form);
}
function notEditor(){
  return h("div",{class:"denied"},h("div",{},h("span",{class:"mark"}),h("h1",{class:"h3",text:"This account isn't an editor"}),
    h("p",{class:"lede",text:"You're signed in as "+loginName(signedInEmail())+". Ask the site owner to add you as an editor, then reload this page."}),
    h("div",{style:"display:flex;gap:12px;flex-wrap:wrap;justify-content:center"},
      h("button",{class:"btn",type:"button",text:"Sign out",onclick:async()=>{ await signOut(); route(); }}),
      h("a",{class:"more",href:"#"+(Store.live?.site.homePage||"home"),html:"Back to the site"+ARROW_SVG}))));
}
/* Old dark-only palettes, kept as a list for older code; Design → Whole look → Palettes now uses palettes.js (dark AND light). */
const PALETTES=OLD_PALETTES.map(p=>[p.name,p.dark.pop,p.dark.page,p.dark.panel,p.dark.text]);
function panelTheme(body){
  const T=Store.draft.theme;
  T.myPalettes=Array.isArray(T.myPalettes)?T.myPalettes:[]; T.swatches=Array.isArray(T.swatches)?T.swatches:[];
  /* My colours: named swatches shown next to every colour picker in the studio */
  const myBox=h("div",{class:"my-colours"});
  const drawMine=()=>{ myBox.textContent="";
    T.swatches.forEach((s,i)=>{ const c=h("button",{type:"button",class:"cp-swatch",title:"Open the colour wheel","aria-label":"Change "+(s.name||"colour"),style:"background:"+(hexOk(s.hex)?s.hex:"#000000")}), x=h("input",{type:"text",value:s.hex||"","aria-label":"Hex code",style:"width:96px"}), n=h("input",{type:"text",value:s.name||"",placeholder:"Name","aria-label":"Colour name"}), d=h("input",{type:"text",class:"my-note",value:s.note||"",placeholder:"What it is for (e.g. buttons, Print pages)","aria-label":"Description of this colour"});
      c.addEventListener("click",()=>colorPanel(c,{value:hexOk(s.hex)?s.hex:"#000000",title:s.name||"My colour",onPick:hex=>{ s.hex=x.value=hex; c.style.background=hex; scheduleSave(); }}));
      x.addEventListener("change",()=>{ if (/^#[\da-f]{6}$/i.test(x.value.trim())){ s.hex=x.value.trim().toLowerCase(); c.style.background=s.hex; touch(); } else x.value=s.hex; }); n.addEventListener("input",()=>{ s.name=n.value; touch(); }); d.addEventListener("input",()=>{ s.note=d.value; touch(); });
      myBox.append(h("div",{class:"my-row"},c,x,n,d,h("button",{class:"x",type:"button","aria-label":"Remove colour",title:"Remove",html:IC.x,onclick:()=>{ T.swatches.splice(i,1); touch(); drawMine(); }}))); });
    myBox.append(h("button",{class:"btn sm",type:"button",style:"align-self:flex-start",html:IC.plus+"Add colour",title:"Pick a colour from the panel to add it",onclick:e=>colorPanel(e.currentTarget,{value:T.accent,title:"Add a colour",addMode:true,onPick:hex=>{
      if (!T.swatches.some(s=>(s.hex||"").toLowerCase()===hex)){ T.swatches.push({name:"",hex}); touch(); } drawMine(); }})})); };
  drawMine();
  const prev=h("div",{class:"preview-box"}); const drawPrev=()=>{ prev.textContent=""; const d=h("div",{class:"txt",style:"gap:14px"},h("p",{class:"eyebrow",html:"<b>01</b> Preview"}),h("h3",{class:"display",style:"font-size:clamp(2rem,4vw,3.4rem)",text:"See further than the map"}),h("p",{class:"lede",text:"Body text in the chosen font and muted colour."}));
    const fl=renderFlow(Store.draft,(Store.draft.flows[0]||{}).id); if (fl){ fl.setActive(0,{fill:true}); d.append(fl.el); } d.append(h("button",{class:"more",type:"button",html:"More"+ARROW_SVG})); prev.append(d,h("span",{class:"lbl-a",text:"Live preview"})); };
  Admin.refresh=drawPrev; drawPrev();
  styleDefaults(Store.draft);
  body.append(h("p",{class:"adm-intro",text:"Fine colour editing for the site, dark and light mode. Ready-made palettes and Palette from a photo are in Styles. A thing's own colours sit with it: icons under Icons, buttons under Buttons, the header under Header and menu, picture filters under Pictures."}),
    seeTab("Want a whole new set of colours in one press?","style","Design → Whole look → Palettes"),
    fineTuneCard(),
    colourMapCard(),
    card("Preview",prev),
    matchingCard(),
    card(h("span",{class:"grow"},"My colours"),importLink("colours","Import colours"),h("p",{class:"adm-intro",style:"margin:0",text:"Your own named colours. They show next to every colour picker in the studio (colours, overlays, everywhere), so one click applies them. Write what each one is for: the colour panel shows the name and description, and every colour box says which saved colour it uses."}),myBox),
    ...coloursCards(Store.draft));
}
/* ================= DESIGN: one tab per topic =================
   Styles (preview, saved styles) · Colours · Text · Icons · Buttons and flows · Pictures · Sections ·
   Header and menu · Motion. Every global look setting lives in exactly one of these tabs. Under a setting that
   pages, sections, modals, flows, carousels, services or Library items can override, "Overridden in N places · Show"
   lists those places with Go there (overrides.js). The data keys are the same as before (theme.*, motion.*). */
function styleDefaults(D){
  const T=D.theme, M=D.motion;
  T.sections={pad:1,width:1320,bg:"",bgAlpha:0,titleSize:1,subSize:1,...(T.sections||{})}; T.sections.bgfx={...FX_DEFAULTS,...(T.sections.bgfx||{})};
  T.sections={...SHAPE_DEFAULTS,edgeTop:"none",edgeBottom:"none",edgeSize:70,edgeFlip:false,edgePhone:.6,...T.sections}; if (!Array.isArray(T.sections.edgeStripes)||T.sections.edgeStripes.length!==3) T.sections.edgeStripes=STRIPE_DEFAULTS.slice();
  M.imageFx={reveal:"none",dir:"left",duration:1.2,color:"",shape:"none",hover:"none",feather:"none",featherSize:35,...(M.imageFx||{})}; M.sectionFx={in:"none",out:"none",duration:1,...(M.sectionFx||{})}; if (!M.modalClose) M.modalClose="auto";
  D.colorMode={default:"auto",toggle:true,...(D.colorMode||{})}; T.menu={mode:"auto",linkStyle:"underline",hover:"fade",upper:false,size:1,gap:30,open:"fade",items:"rise",align:"start",itemSize:1,numbers:false,bg:"",bgAlpha:.96,blur:12,fx:"none",logoBottom:true,logo:"",note:"",...(T.menu||{})}; T.light={ink:"#f4f6fb",panel:"#ffffff",fg:"#0b1630",heading:"",accent:"#0072bc",sectionBg:"",sectionAlpha:1,headerBg:"",heroHeader:"light",...(T.light||{})};
  T.modals={width:980,bg:"",bgAlpha:.88,corners:true,scan:true,blur:4,dim:.3,titleSize:1,...(T.modals||{})};
  T.header={bg:"#040915",bgAlpha:0,text:"",link:"",accent:"",...(T.header||{})}; T.flow={...(T.flow||{})}; T.slide={...(T.slide||{})}; T.type=T.type||{};
  M.flow={mode:"items",preset:"rise",duration:.8,stagger:.06,delay:0,...(M.flow||{})}; M.slideTiming={...(M.slideTiming||{})}; D.styles=Array.isArray(D.styles)?D.styles:[];
  M.deco={...DECO_DEFAULTS,...(M.deco||{})}; if (T.captions!=="hide") T.captions="show";
}
/** "Overridden in N places · Show": the places that use their own value instead of the setting above it. */
function ovHint(kind,{what="their own"}={}){
  const list=overridePlaces(Store.draft,kind); if (!list.length) return null;
  const n=list.length, ul=h("ul",{class:"ov-list"});
  list.slice(0,80).forEach(x=>ul.append(h("li",{},h("span",{text:x.label}),h("button",{class:"btn sm",type:"button",text:"Go there",onclick:()=>goToSlot({panel:x.panel,sel:x.sel,section:x.section})}))));
  return h("details",{class:"ov-hint"},h("summary",{},h("b",{text:n+(n===1?" place uses ":" places use ")+what}),h("span",{text:" instead · Show"})),ul,
    kind==="backdrop"?h("button",{class:"btn sm",type:"button",style:"margin-top:8px",text:"Use the site's background everywhere",title:"Pages and sections drop their own pattern or texture and follow the site's choice. Heroes, carousels and photos keep theirs.",
      onclick:()=>{ if (Admin.hist) Admin.hist.commit(); followSiteBackdrop(Store.draft); touch({theme:true}); openPanel(Admin.panel); undoToast("Every page and section now follows the site's background."); }}):null);
}
/** A short line pointing to another Design tab. */
const seeTab=(text,key,label)=>h("p",{class:"hint",style:"margin:0"},text+" ",h("button",{type:"button",class:"linkish",text:label,onclick:()=>openPanel(key)}),".");
/** Settings for every pop-up and every flow live at the top of their own tab (Pages and content); Design points there. */
const seeEvery=(text,key,tab)=>h("p",{class:"hint",style:"margin:0"},text+" are set once in ",h("button",{type:"button",class:"linkish",text:"Pages and content → "+tab+" → Every "+(key==="modals"?"pop-up":"flow"),onclick:()=>{ Admin.sel[key]=null; openPanel(key); }}),".");
/** Settings for every carousel live in Design → Carousels ("Every carousel"). */
const seeCarousels=text=>h("p",{class:"hint",style:"margin:0"},text+" are set once for every carousel in ",h("button",{type:"button",class:"linkish",text:"Design → Carousels → Every carousel",onclick:()=>{ Admin.sel.carousels=null; openPanel("carousels"); }}),".");
const col=(o,k,label,fb,more={})=>F(o,k,"color",label,{optional:true,globalLabel:"Use designed",placeholder:"Designed",fallback:fb,...more});
const rngT=(o,k,label,min,max)=>F(o,k,"range",label,{min,max,step:.05,theme:true});
const selT=(o,k,label,options)=>F(o,k,"select",label,{options,theme:true});
const sub=t=>h("p",{class:"deco-h",style:"margin:6px 0 0",text:t});

/* ---------- Styles: preview and saved styles ---------- */
function panelStyle(body){
  const D=Store.draft; styleDefaults(D);
  const list=h("div",{class:"styles-list"});
  const drawList=()=>{ list.textContent="";
    if (!D.styles.length) list.append(h("p",{class:"hint",style:"margin:0",text:"No saved styles yet."}));
    D.styles.forEach((st,i)=>{ const t=st.theme||{}, chips=[t.ink,t.panel,t.accent,t.fg,t.heading,(t.header||{}).bg,(t.imageOverlay||{}).c1].filter(hexOk);
      const nm=h("input",{type:"text",value:st.name||"","aria-label":"Style name"}); nm.addEventListener("input",()=>{ st.name=nm.value; scheduleSave(); });
      const row=h("div",{class:"style-row"},h("span",{class:"chips","aria-hidden":"true"},...chips.map(c=>h("i",{style:"background:"+c}))),nm,
        h("small",{class:"mono",text:st.savedAt?fmtDate(st.savedAt.slice(0,10)):"Starter"}),
        h("button",{class:"btn sm primary",type:"button",text:"Apply",onclick:()=>confirmInline(row,"Apply \""+(st.name||"this style")+"\"? It replaces the site style. Flows and slides set to Custom keep their own look.",()=>{ applyStyle(D,st); touch({theme:true}); openPanel("style"); toast("Style applied. Publish to show it to visitors."); },"Apply")}),
        h("button",{class:"btn sm",type:"button",text:"Update",title:"Save the current site style into this one",onclick:()=>confirmInline(row,"Overwrite \""+(st.name||"this style")+"\" with the current site style?",()=>{ Object.assign(st,snapshotStyle(D,st.name),{id:st.id}); scheduleSave(); drawList(); toast("Style updated."); },"Overwrite")}),
        h("button",{class:"x",type:"button","aria-label":"Delete style "+(st.name||""),title:"Delete",html:IC.x,onclick:()=>confirmInline(row,"Delete this saved style?",()=>{ D.styles.splice(i,1); scheduleSave(); drawList(); },"Delete")}));
      list.append(row); }); };
  drawList();
  const nmNew=h("input",{type:"text",placeholder:"Style name, e.g. Dorma night","aria-label":"Name for the new style",style:"max-width:260px"});
  const saveRow=h("div",{class:"style-save",style:"display:flex;gap:8px;flex-wrap:wrap"},nmNew,h("button",{class:"btn sm",type:"button",html:IC.plus+"Save current style",onclick:()=>{
    D.styles.push(snapshotStyle(D,nmNew.value.trim()||"My style "+(D.styles.length+1))); nmNew.value=""; scheduleSave(); drawList(); toast("Style saved."); }}));
  body.append(
    h("p",{class:"adm-intro",text:"The look of the whole site, one topic per tab. Every page, section, flow, carousel and pop-up follows these settings unless it uses its own; each tab says where that happens."}),
    siteStylesCard(),
    changeMapCard(),
    glanceCard(ovHint),
    card("Styles",h("p",{class:"adm-intro",style:"margin:0",text:"A style changes the whole look in one press: colours for dark and light mode, fonts for English and Arabic, card and button looks, corners, section edges and how things move. Your words and pictures stay as they are, and pages, sections and items set to their own look keep it. Afterwards you can still change any part in the other Design tabs."}),
      sub("Ready-made styles"),...moodsParts(),
      sub("Your saved styles"),h("p",{class:"hint",style:"margin:0",text:"Save the look you have now to come back to it later. A saved style keeps every Design setting (colours, text, icons, buttons, pictures, spacing, header, motion)."}),list,saveRow),
    palettesCard(),
    (()=>{ const wrap=h("div",{}), draw=()=>{ wrap.textContent=""; wrap.append(customPlacesCard(draw)); }; draw(); return card("Site style or custom",h("p",{class:"adm-intro",style:"margin:0",text:"Pages, pop-ups and sections show a Site style or Custom badge in the studio. Here is every place that uses its own look."}),wrap); })());
}

/* ---------- Colours ---------- */
function coloursCards(D){
  const T=D.theme, ty=T.type;
  return [
    card("Page and accent",h("p",{class:"adm-intro",style:"margin:0",text:"The colours everything else starts from (dark mode). Icons, buttons, the header and picture filters have their own tabs."}),
      fieldsFor(T,[["ink","color","Page background"],["panel","color","Panels and cards"],["accent","color","Accent (buttons, glow, highlights)"],["fg","color","Base text (menus, buttons, labels)"],
        ["lineOpacity","range","Line strength",{min:.04,max:.4,step:.01,theme:true,adv:true}],["mutedOpacity","range","Secondary text strength",{min:.3,max:1,step:.01,theme:true,adv:true}]],()=>touch({theme:true}))),
    card("Text colours",h("p",{class:"adm-intro",style:"margin:0",text:"Headings, the small line above titles and paragraph text. Empty keeps the designed look."}),
      h("div",{class:"fields"},
        F(T,"heading","color","Headings (also cards and pop-ups)",{optional:true,globalLabel:"Same as text",placeholder:"Text",fallback:()=>T.fg}),
        col(ty,"subColor","Small line above titles",()=>T.fg),col(ty,"textColor","Paragraph text",()=>T.fg)),
      ovHint("textLook",{what:"their own text colours or sizes"})),
    card("Carousels and heroes",seeCarousels("Text colours on carousel and hero pictures")),
    card("Light and dark mode",h("p",{class:"adm-intro",style:"margin:0",text:"Everything above is the dark mode. Visitors can switch with the sun and moon button in the header. Heroes and carousels stay dark in light mode because their text sits on pictures."}),
      fieldsFor(D.colorMode,[["default","select","Visitors start in",{options:OPT.colorModes}],["toggle","toggle","Show the switch in the header"]]),
      sub("Light mode colours"),
      fieldsFor(T.light,[["ink","color","Page background"],["panel","color","Panels and pop-ups"],["fg","color","Text"],["accent","color","Accent (buttons, glow, highlights)"],["heading","color","Headings",{optional:true,placeholder:"Text",globalLabel:"Same as text",fallback:()=>T.light.fg,adv:true}],
        ["heroHeader","select","Header over a hero or carousel",{options:[["dark","Dark, with the white logo (like the hero)"],["light","Light, with the colour logo"]]}],["headerBg","color","Header background",{optional:true,placeholder:"Page",globalLabel:"Same as the page",fallback:()=>T.light.ink,adv:true}],
        ["sub","color","Small lines above titles",{optional:true,placeholder:"Designed",globalLabel:"Use designed",fallback:()=>T.light.fg,adv:true}],["text","color","Paragraph text",{optional:true,placeholder:"Designed",globalLabel:"Use designed",fallback:()=>T.light.fg,adv:true}]],()=>touch({theme:true})),
      seeTab("The section colour for light mode is under","layout","Sections → Section backgrounds"),
      h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},h("button",{type:"button",class:"btn sm",text:"Use Dorma light colours",title:"Navy text on white, Dorma blue headings, buttons and icons",
        onclick:e=>confirmInline(e.currentTarget.parentNode,"Replace the light mode colours with Dorma's?",()=>{ Object.assign(T.light,clone(LIGHT_DORMA)); touch({theme:true}); toast("Dorma light colours in place."); const y=scrollY; openPanel(Admin.panel); requestAnimationFrame(()=>scrollTo(0,y)); },"Replace")})),
      seeTab("The icon colour in light mode is under","iconLook","Icons"),
      h("p",{class:"hint",style:"margin:0"},"Not sure what a colour changes? ",h("button",{type:"button",class:"linkish",text:"See where each colour goes",onclick:()=>openColourMap()}),"."),
      h("p",{class:"hint",style:"margin:0"},h("button",{type:"button",class:"linkish",text:"Preview the site in light mode",onclick:()=>{ setSiteMode("light"); previewDraft(); }}),"."))];
}

/* ---------- Text ---------- */
function panelText(body){
  const D=Store.draft; styleDefaults(D); const T=D.theme, ty=T.type, G=D.motion.deco;
  const fonts=lbl=>[["",lbl],...OPT.fonts], sc=scaleOn(D);
  body.append(h("p",{class:"adm-intro",text:"Fonts and sizes for every word on the site. Colours of text are under Colours. Any page (Pages → Text and icons on this page), pop-up (Pop-ups → Look) or section (Text and icons) can use its own."}),
    scaleCard(),
    card("Fonts",fieldsFor(T,[["display","select","Titles and headings font",{options:OPT.fonts,theme:true}],["body","select","Body font",{options:OPT.fonts,theme:true}],["mono","select","Labels font",{options:OPT.monos,theme:true}]]),
      fieldsFor(ty,[["arabic","select","Arabic text font",{options:OPT.arabicFonts,theme:true}],["labelFont","select","Small lines and labels font",{options:[["","Same as labels font"],...OPT.fonts,...OPT.monos],theme:true,adv:true}],
        ["subFont","select","Short paragraphs font",{options:[["","Same as body"],...OPT.fonts],theme:true,adv:true}],["hand","select","Handwriting (animated notes)",{options:OPT.handFonts,theme:true,adv:true}],["handAr","select","Arabic handwriting (animated notes)",{options:OPT.handArFonts,theme:true,adv:true}]])),
    card("Titles",sc?h("p",{class:"hint",style:"margin:0",text:"The title and text scale above sets every size now, so only fonts and weights are here. Choose \"As designed\" to set sizes one by one again."}):null,
      sub("Carousel and hero titles"),
      h("div",{class:"fields"},selT(ty,"titleFont","Font",fonts("Headings font ("+(T.display||"Sora")+")")),sc?null:rngT(ty,"titleSize","Size (1 = as designed)",.5,1.6),selT(ty,"titleWeight","Weight",[["","Same as section titles"],...OPT.weights])),
      sub("Section titles"),
      h("div",{class:"fields"},selT(ty,"headingFont","Font",fonts("Headings font ("+(T.display||"Sora")+")")),sc?null:rngT(ty,"headingSize","Size (1 = as designed)",.5,1.6),selT(ty,"headingWeight","Weight (also cards and pop-ups)",OPT.weights),
        sc?null:F(T.modals,"titleSize","range","Pop-up title size",{min:.5,max:1.6,step:.05,theme:true})),
      fieldsFor(G,[["headStyle","select","Heading decoration",{options:OPT.headStyles}]],()=>touch({theme:true})),
      sub("Arabic titles"),
      h("div",{class:"fields"},selT(ty,"arTitles","Where Arabic titles start",[["","Always on the right"],["follow","Follow the section"]]),rngT(ty,"arLine","Space between the lines (1.3 = recommended)",1,2)),
      ovHint("slides",{what:"their own carousel titles"})),
    ...(sc?[]:[card("Text sizes",h("div",{class:"fields"},rngT(ty,"subSize","Short paragraphs under titles",.7,1.6),rngT(ty,"bodySize","Body text",.7,1.5),rngT(ty,"labelSize","Small lines and labels",.7,1.6)),
      ovHint("textLook",{what:"their own text sizes or colours"}))]));
}

/* ---------- Icons ---------- */
function panelIconLook(body){
  const D=Store.draft; styleDefaults(D); const T=D.theme, G=D.motion.deco, M=D.motion;
  if (!D.site.serviceLook||typeof D.site.serviceLook!=="object") D.site.serviceLook=serviceLookSettings(D);
  const site=()=>hexOk(T.iconColor)?T.iconColor:T.accent;
  /* services: one colour each, here and in Pages and content → Services */
  const svc=h("div",{class:"dz-svc"});
  const drawSvc=()=>{ svc.textContent=""; const mine=serviceRecords(D);
    if (!mine.length){ svc.append(h("p",{class:"hint",style:"margin:0"},"No services yet. Make the services tree under ",h("button",{type:"button",class:"linkish",text:"Pages and content → Services and categories",onclick:()=>openPanel("categories")}),".")); return; }
    mine.forEach(r=>{ const o=r.holder, sw=h("span",{class:"svc-sw","aria-hidden":"true",html:o.icon?iconSvg(D,o.icon):""}); sw.style.color=o.color||site();
      svc.append(h("div",{class:"dz-svc-row"+(r.cat&&catDepth(D,r.cat)?" lv"+catDepth(D,r.cat):"")},sw,h("b",{text:plain(r.name)||r.page||r.cat}),
        F(o,"color","color","Colour",{optional:true,placeholder:"Site icon colour",globalLabel:"Use site icon colour",fallback:site},()=>{ sw.style.color=o.color||site(); }))); }); };
  drawSvc();
  const allSame=h("button",{class:"btn sm",type:"button",text:"Give every service the site icon colour",title:"Clears each service's own colour, so every service follows Every icon above",onclick:()=>askConfirm({msg:"Clear the colour of every service, so they all use the site icon colour? You can give one its own colour again later.",yesLabel:"Clear colours",noLabel:"Keep",
    yes:()=>{ const n=colourAllServices(D,""); touch(); drawSvc(); toast(n?n+" services follow the site icon colour now.":"Every service already follows it."); }})});
  body.append(h("p",{class:"adm-intro",text:"Every icon setting in one place. Tip: in Live preview, Edit on page, tap any icon to change its colour right there and see where its colour comes from."}),
    card("Colour",h("p",{class:"adm-intro",style:"margin:0",text:"One colour for every icon: titles, cards, rows, services and flow buttons. Change it here and every icon follows, except the places listed under it."}),
      h("div",{class:"fields"},
        F(T,"iconColor","color","Every icon (dark mode)",{optional:true,globalLabel:"Use accent",placeholder:"Accent",fallback:()=>T.accent}),
        F(T.light,"icon","color","Every icon (light mode)",{optional:true,placeholder:"Accent",globalLabel:"Use accent",fallback:()=>T.light.accent})),
      ovHint("iconColour",{what:"their own icon colour"}),
      advBox(["Only icons by titles","Only icons on list items","Only icons on flow buttons"],h("div",{class:"fields"},
        F(G,"iconColor","color","Only icons by titles",{optional:true,placeholder:"Every icon",globalLabel:"Same as every icon",fallback:site}),
        F(G,"itemIconColor","color","Only icons on list items (cards, rows, services)",{optional:true,placeholder:"Every icon",globalLabel:"Same as every icon",fallback:site}),
        F(T.flow,"icon","color","Only icons on flow buttons",{optional:true,placeholder:"Every icon",globalLabel:"Same as every icon",fallback:site})))),
    card(h("span",{class:"grow"},"Your services"),h("p",{class:"adm-intro",style:"margin:0",text:"Each service keeps one icon and one colour everywhere it shows, and its colour comes before every setting above. Empty follows Every icon. Change icons on each service in Pages and content → Services and categories."}),
      svc,h("div",{class:"row-tools"},allSame,h("button",{class:"btn sm",type:"button",text:"Open Pages and content → Services and categories",onclick:()=>openPanel("categories")}))),
    card("Size, place and movement",
      sub("Icon by a title (sections and carousel slides)"),
      fieldsFor(G,[["iconSize","range","Size compared with the title (1 = as tall as the title)",{min:.3,max:4,step:.05}],["iconPos","select","Place",{options:OPT.iconPos}],["iconPhone","number","Size on phones (empty = same)",{optional:true,min:.2,step:.05,placeholder:"Same",adv:true}]],()=>touch({theme:true})),
      sub("Icons on cards, rows and linked items"),
      fieldsFor(G,[["itemIconSize","range","Size (1 = as tall as the item's title)",{min:.3,max:8,step:.05}],["itemIconPos","select","Place",{options:[["","As set on each item (before the title)"],...ITEM_POS],preview:false}],
        ["itemIconPhone","number","Size on phones (empty = same)",{optional:true,min:.2,step:.1,placeholder:"Same",adv:true}]],()=>touch({theme:true})),
      sub("Movement"),
      fieldsFor(G,[["iconAnim","select","Icon animation",{options:OPT.iconAnim}]],()=>touch({theme:true})),
      ovHint("decoLook",{what:"their own icon size, place or animation"})),
    card("Icon library",h("p",{class:"hint",style:"margin:0"},"Upload your own SVG icons or pick free ones under ",h("button",{type:"button",class:"linkish",text:"Library → Icon library",onclick:()=>openPanel("icons")}),".")));
}

/* ---------- Buttons and flows ---------- */
function panelButtons(body){
  const D=Store.draft; styleDefaults(D); const T=D.theme, M=D.motion, cnt=styleCounts(D);
  body.append(h("p",{class:"adm-intro",text:"The look of every button. Icon colours are under Icons."}),
    card("Buttons",(()=>{ M.deco={...M.deco}; return fieldsFor(M.deco,[["btnLook","select","Button look (main, call-to-action and flow buttons in every section)",{options:OPT.btnLook,hint:"Lifted, Print style and Plain pill do not glow. A page or one section can use its own: Pages → section → Cards and buttons."}],["waIcon","select","WhatsApp icon on buttons that open WhatsApp",{options:OPT.waIcon,hint:"Added by itself beside the words of every button that opens a WhatsApp chat, so visitors know where it goes. A flow item with an icon of its own keeps that one."}]],()=>touch({theme:true})); })(),
      fieldsFor(M,[["buttonGlow","range","Button glow (0 = off)",{min:0,max:1,step:.05,theme:true}]]),ovHint("decoLook",{what:"their own button look"}),seeTab("Buttons use the pop colour from","theme","Colours")),
    card("Flow buttons",seeEvery("Flow button colours","flows","Flows")));
}
const resetFlows=()=>h("button",{class:"btn sm",type:"button",text:"Make every flow use the site style",onclick:e=>confirmInline(e.currentTarget,"Switch them all to Use site default? Their custom values are kept, so you can switch one back.",()=>{ const n=resetOverrides(Store.draft,{flows:true,slides:false}); touch({theme:true}); openPanel(Admin.panel); toast(n?n+" switched to the site style.":"Everything already follows the site style."); },"Switch")});
const resetSlides=()=>h("button",{class:"btn sm",type:"button",text:"Make every carousel and slide use the site style",onclick:e=>confirmInline(e.currentTarget,"Switch them all to Use site default? Their custom values are kept, so you can switch one back.",()=>{ const n=resetOverrides(Store.draft,{flows:false,slides:true}); touch({theme:true}); openPanel(Admin.panel); toast(n?n+" switched to the site style.":"Everything already follows the site style."); },"Switch")});

/* ---------- Pictures ---------- */
function panelPictures(body){
  const D=Store.draft; styleDefaults(D); const T=D.theme, M=D.motion, G=M.deco;
  body.append(h("p",{class:"adm-intro",text:"Everything about pictures and videos: the colour filter, captions, how pictures appear and the pictures on linked items."}),
    card("Pictures for the website",seeTab("Which pictures the automatic ones may use is set at the top of the","media","Library")),
    card("Image filter",h("p",{class:"adm-intro",style:"margin:0",text:"A colour or gradient over every image and video. Any Library item, carousel or slide can turn it off or use its own."}),
      overlayEditor(T,"imageOverlay",{preview:true}),
      fieldsFor(T,[["overlayIntensity","range","Filter strength on every image (0 = off)",{min:0,max:1.5,step:.05,theme:true}],["overlay","range","Dark shade on heroes",{min:0,max:1.4,step:.01,theme:true,adv:true}],["imageBrightness","range","Image brightness",{min:.3,max:1.1,step:.01,theme:true,adv:true}],["grain","toggle","Film grain on heroes",{theme:true,adv:true}]])),
    card("Carousel filter",seeCarousels("The filter on the home carousel and any other carousel")),
    card("Captions",h("p",{class:"adm-intro",style:"margin:0",text:"The short line under a picture or video (chapters, banners, Photo only, Image and text, photo grids, the enlarged photo, pop-ups and blog posts). Hiding keeps the words saved."}),
      fieldsFor(T,[["captions","select","Captions with pictures and videos",{options:[["show","Show"],["hide","Hide"]],theme:true}]],()=>touch({theme:true})),ovHint("captions",{what:"their own caption choice"})),
    card("3D objects",h("p",{class:"adm-intro",style:"margin:0",text:"Your 3D models as they came, or all of them in shades of one colour, for a calm site in two or three colours. Artwork and logos put on a model keep their colours. The Library always shows a model as it came."}),
      fieldsFor(T,[["modelTone","select","Colours of 3D objects",{options:TONE_OPTIONS,theme:true,preview:false}],["modelToneColor","color","The one colour (empty = the pop colour)",{theme:true,when:o=>o.modelTone==="site"}]],()=>touch({theme:true}))),
    card("Enlarged photos",h("p",{class:"adm-intro",style:"margin:0",text:"What opens when a visitor clicks a picture in a photo grid or a 3D slider. The full-screen viewer lets them swipe, pinch or double-tap to zoom, and use the arrow keys. A set with videos opens in the simple one."}),
      fieldsFor(M,[["viewer","select","Viewer",{options:VIEWER_KINDS,preview:false}],["viewerBg","color","Background colour"],["viewerAlpha","range","Background strength",{min:.3,max:1,step:.02}],
        ["viewerCount","toggle","Show the count (3 / 12)"],["viewerZoom","range","Zoom on double-tap (2 = twice the size)",{min:1,max:4,step:.25,adv:true}]])),
    card("Masks, soft edges, reveals and hover",h("p",{class:"adm-intro",style:"margin:0",text:"Every picture in sections and pop-ups (not the full-screen hero backgrounds). Reveal plays once as the picture scrolls in; the shape and soft edges stay on. A section can choose its own (Pictures), and one picture can have its own soft edges everywhere it shows (Library → the picture → Soft edges)."}),
      imageFxEditor(M.imageFx,{global:true}),ovHint("imageFx",{what:"their own picture effects"})),
    photoLookSiteCard(),
    seeTab("The pictures on cards and linked items are under","cards","Cards"));
}

/* the site's own words for the call to action in automatic service pop-ups (popcta.js) */
function popCtaSite(D){ D.site=D.site||{}; const o=D.site.popCta; if (!o||typeof o!=="object") D.site.popCta={title:{en:"",ar:""},text:{en:"",ar:""},button:{label:"",action:A()}}; return D.site.popCta; }
/** Pages and content → Pop-ups → Service pop-ups (moved from Design → Sections, 21 Dec, Omar): the bottom button
    of every pop-up and the call to action of the automatic service pop-ups. */
function servicePopupsCard(D){ const G=D.motion.deco;
  return card("Service pop-ups",h("p",{class:"adm-intro",style:"margin:0",text:"The automatic pop-ups of the services (their pictures and sub-services). The bottom button and the call to action can be set for the whole site here. A category or a single service can choose its own call to action, and where a service opens (its page, or a pop-up first) is set in Services and categories → its row → Its pop-up and page. The most specific choice wins."}),
    fieldsFor(G,[["modalMore","select","Button at the bottom of pop-ups (e.g. See the service)",{options:OPT.modalMore,aka:["hide pop-up button","hide see the service","hide modal button","pop-up more button"],hint:"Hide on every pop-up, including the automatic service pop-ups."}],
      ["popCta","select","Call to action at the bottom of service pop-ups",{options:OPT.popCta,aka:["cta in pop-ups","call to action modal","request a quote in pop-up","button at the bottom of service pop-up"]}]]),
    fieldsFor(popCtaSite(D),[["title","text","Call to action heading (empty uses: Have a project in mind?)",{wide:true}],["text","area","Short line under the heading (optional)",{wide:true}],["button","button","Button (empty uses the button in the site header)"]]),
    seeTab("A service's own call to action is in","categories","Services and categories"));
}
/* ---------- Sections ---------- */
function panelLayout(body){
  const D=Store.draft; styleDefaults(D); const T=D.theme, G=D.motion.deco, M=D.motion;
  body.append(h("p",{class:"adm-intro",text:"Everything about the big parts a page is made of: the room around them, what is behind them, their edges, their titles and how they arrive. Any page or section can use its own."}),
    card("Spacing and width",fieldsFor(T.sections,[["pad","select","Spacing above and below",{options:OPT.pads,theme:true}],["padPhone","select","Spacing on phones",{options:[["","Same as above"],...OPT.padsPhone],theme:true}],["padTop","select","Space above sections",{options:[["","All of the spacing"],...OPT.padSides],theme:true,adv:true}],["padBottom","select","Space below sections",{options:[["","All of the spacing"],...OPT.padSides],theme:true,adv:true}]]),
      widthField(T.sections,{hint:"How wide the content of every section may get on a big screen. Phones are not changed. A section can use its own width (its Look → Custom)."}),
      ovHint("sectionLook",{what:"their own look"})),
    sectionBackgroundsCard(D),
    card("Titles of sections",h("p",{class:"adm-intro",style:"margin:0",text:"Two switches for the whole site. Hiding keeps every word saved, so switching back shows them again. A page or pop-up can also hide its own small lines (Pages and content → Pages or Pop-ups), and a section can hide its own small line."}),
      fieldsFor(G,[["eyebrowsOff","select","Small line above titles",{options:OPT.siteEyebrows,aka:["hide eyebrows","hide subtitles","hide all eyebrows","no eyebrows"],hint:"Hide on the whole site: sections, carousel slides, card labels and the small label in pop-ups."}],
        ["galleryTitles","select","Titles of photo galleries (e.g. Our work / من أعمالنا)",{options:OPT.galleryTitles,aka:["hide our work","hide من أعمالنا","hide gallery title","no gallery heading"],hint:"Hide the heading of every Photo grid and 3D slider, on pages and in pop-ups. A section can still hide its own title (Text and icons → Hide the title)."}]])),
    card("Section edges",h("p",{class:"adm-intro",style:"margin:0",text:"The top and bottom edge of every section: straight, or a wave, curve, slant, zigzag, torn paper or CMYK stripe edge. The shape shows where two sections look different (a background colour, a picture or a background effect). Each section can choose its own under Background and edges."}),
      fieldsFor(T.sections,[["edgeTop","select","Top edge",{options:OPT.edgeShapes,theme:true}],["edgeBottom","select","Bottom edge",{options:OPT.edgeShapes,theme:true}],
        ["edgeSize","number","Height in px",{min:10,max:400,step:5,theme:true}],["edgeFlip","toggle","Mirror left to right (Arabic pages are mirrored too)",{theme:true}],
        ["edgePhone","range","Height on phones (1 = same as computers)",{min:.2,max:1,step:.05,theme:true,adv:true}],
        ["lines","toggle","Lines between sections",{theme:true,aka:["divider lines","section lines","separator lines"],hint:"Off (the default): no thin line above the footer or under the hero carousel text; the edge shapes above separate the sections."}]],()=>touch({theme:true})),
      advBox(["CMYK stripe colours"],h("p",{class:"hint",style:"margin:0",text:"The three bands of the CMYK stripe edge, closest to the edge first."}),
        fieldsFor(T.sections.edgeStripes,[[0,"color","First band (cyan)"],[1,"color","Second band (magenta)"],[2,"color","Third band (yellow)"]],()=>touch({theme:true}))),
      ovHint("sectionEdges",{what:"their own edge shapes"})),
    card("How sections arrive",h("p",{class:"adm-intro",style:"margin:0",text:"The whole section's entrance and exit, and how the words and pictures inside it arrive."}),
      fieldsFor(M,[["scrollReveal","select","Words and pictures inside a section",{options:OPT.scrollReveal}]]),
      sectionAnimEditor(M.sectionFx,{global:true}),ovHint("sectionAnim",{what:"their own entrance or exit"})),
    card("Carousels, pop-ups and step buttons",h("p",{class:"hint",style:"margin:0",text:"These three have their own whole-site settings."}),
      seeCarousels("Timing, colours and filter of slides"),seeEvery("The width, panel colour, blur and corner marks of pop-ups","modals","Pop-ups"),seeEvery("Colours and animation of step buttons","flows","Step buttons (flows)")));
}
/** Design → Sections → Section backgrounds: every layer behind the sections in one card
    (colour and strength for dark and light, still pattern, moving effect, moving shapes and lines). */
function sectionBackgroundsCard(D){
  const T=D.theme, S=T.sections, L=T.light;
  return card("Section backgrounds",h("p",{class:"adm-intro",style:"margin:0",text:"Everything behind every section's content, from the bottom layer up: a colour, a still pattern, a moving effect, and moving shapes and lines. A page (Pages → Page theme) or a section (Background, at the top of the section) can use its own. Heroes, carousels, banners, photos and videos only get a pattern they choose themselves. Palettes under Colours fill in the colours here in one press."}),
    sub("Colour"),
    fieldsFor(S,[["bg","color","Section colour (dark mode)",{optional:true,placeholder:"None",globalLabel:"None",fallback:()=>T.ink}],["bgAlpha","range","Strength in dark mode (0 = see-through, the page shows)",{min:0,max:1,step:.05,theme:true}]],()=>touch({theme:true})),
    fieldsFor(L,[["sectionBg","color","Section colour (light mode)",{optional:true,placeholder:"Page",globalLabel:"Same as the page",fallback:()=>L.ink}],["sectionAlpha","range","Strength in light mode",{min:0,max:1,step:.05,theme:true}]],()=>touch({theme:true})),
    h("p",{class:"hint",style:"margin:0",text:"The dark mode's section colour is not used in light mode. Leave the light one empty to show the page colour."}),
    sub("Still pattern or texture"),
    h("p",{class:"hint",style:"margin:0",text:"A texture, pattern, gradient or halftone. Nothing moves and nothing downloads."}),
    backdropPicker(S,"backdrop",{mode:"site"}),ovHint("backdrop",{what:"their own pattern or texture"}),
    sub("Moving effect"),
    h("p",{class:"hint",style:"margin:0",text:"An animated background for every section that has none of its own. It runs only while the section is on screen."}),
    fxEditor(S.bgfx,{global:true}),ovHint("sectionFx",{what:"their own background effect"}),
    sub("Moving shapes and lines"),
    h("p",{class:"hint",style:"margin:0",text:"A soft shape that keeps slowly changing, and a line down the side that draws itself as visitors scroll. Visitors who ask their phone for less motion see them still."}),
    fieldsFor(S,[["shape","select","Moving shape",{options:SHAPE_KINDS,theme:true,preview:false}],["shapeSide","select","Shape sits",{options:SHAPE_SIDES,theme:true,preview:false}],
      ["shapeColor","color","Shape colour (empty uses the accent)",{optional:true,placeholder:"Accent",globalLabel:"Accent",theme:true}],["shapeAlpha","range","Shape strength",{min:.05,max:1,step:.05,theme:true}],
      ["shapeSize","number","Shape size in px",{min:80,max:1200,step:20,theme:true,adv:true}],["shapeSpeed","range","Shape speed",{min:.2,max:4,step:.1,theme:true,adv:true}],
      ["line","select","Line that draws itself as you scroll",{options:LINE_KINDS,theme:true,preview:false}],["lineSide","select","Line sits",{options:SHAPE_SIDES,theme:true,preview:false}],
      ["lineColor","color","Line colour (empty uses the accent)",{optional:true,placeholder:"Accent",globalLabel:"Accent",theme:true}],["lineWidth","range","Line thickness (px)",{min:1,max:16,step:1,theme:true,adv:true}]],()=>touch({theme:true})));
}
/** Width on computers: one list of ready widths, with "Exact width in px…" opening a number box.
    `inherit` adds a first "follow the site" choice (one section). Saves holder.width as before (sectionwidth.js). */
function widthField(holder,{inherit=null,hint=""}={}){
  const wrap=h("div",{class:"field"}), id=uid("f");
  const sel=h("select",{id}), num=h("input",{type:"number",min:"640",max:"2400",step:"20","aria-label":"Exact width in px",style:"margin-top:6px"});
  const draw=()=>{ const cur=holder.width, now=widthChoice(cur); sel.textContent="";
    [...(inherit?[["",inherit]]:[]),...WIDTHS,["exact",now==="exact"?widthLabel(cur):"Exact width in px…"]].forEach(([v,l])=>sel.append(h("option",{value:String(v),text:l,selected:String(v)===now})));
    num.hidden=now!=="exact"; num.value=now==="exact"?String(clampWidth(cur)):""; };
  sel.addEventListener("change",()=>{ holder.width=pickWidth(sel.value,holder.width); draw(); touch({theme:true}); if (sel.value==="exact") num.focus(); });
  num.addEventListener("change",()=>{ if (num.value===""||isNaN(+num.value)) return; holder.width=clampWidth(num.value); draw(); touch({theme:true}); });
  draw();
  wrap.append(h("label",{for:id,text:"Width on computers"}),sel,num); if (hint) wrap.append(h("span",{class:"hint",text:hint}));
  return wrap;
}

/* ---------- Cards (Design → Cards and buttons): every whole-site card setting in one place ---------- */
function panelCards(body){
  const D=Store.draft; styleDefaults(D); const T=D.theme, G=D.motion.deco, M=D.motion;
  body.append(h("p",{class:"adm-intro",text:"Everything about the smaller boxes inside a section: cards, rows and linked items. A page or a section can use its own."}),
    card("Card look and corners",h("p",{class:"adm-intro",style:"margin:0",text:"Corner radius rounds every corner on the site: cards, pictures and buttons. Card corners, if you choose one, wins for cards only. "}),
      fieldsFor(T,[["radius","range","Corner radius (cards, pictures, buttons)",{min:0,max:16,step:1,theme:true}]]),
      fieldsFor(G,[["cardLook","select","Card look (surface)",{options:OPT.cardLook}],["cardRound","select","Card corners (empty follows the corner radius)",{options:OPT.cardRound}],["cardSpace","select","Card padding",{options:OPT.cardSpace,hint:"The room inside every kind of card: services, features, testimonials, news, boxed cards. As designed keeps each design's own padding."}],["cardSpacePhone","select","Card padding on phones",{options:OPT.cardSpacePhone,aka:["phone card padding","card padding phone","mobile padding"],hint:"Same as computers follows the choice above. Phones are narrow, so Compact or Tight leaves more room for the words."}],["cardDesc","select","Short descriptions on cards",{options:OPT.cardDesc}]],()=>touch({theme:true})),
      ovHint("decoLook",{what:"their own card look"}),seeTab("The button look is under","buttons","Buttons")),
    card("Words on cards and lists",h("p",{class:"adm-intro",style:"margin:0",text:"Service lists, linked items, cards, rows and accordions: the size of the group titles over Services lists, and the size and colour of each item's title and description."}),
      fieldsFor(G,[["groupTitleSize","number","Services: group title size, the company or group name over its services (1 = usual; empty = follows the heading size)",{optional:true,min:.5,step:.05,placeholder:"1"}],
        ["itemTitleSize","number","Item title size (1 = usual; empty = usual)",{optional:true,min:.5,step:.05,placeholder:"1"}],
        ["itemTextSize","number","Item description size (1 = usual; empty = usual)",{optional:true,min:.4,step:.05,placeholder:"1"}],
        ["itemTitleColor","color","Item title colour",{optional:true,placeholder:"Site default",globalLabel:"Site default"}]],()=>touch({theme:true})),
      ovHint("decoLook",{what:"their own heading, icon or list look"})),
    card("When the pointer is over a card",fieldsFor(G,[["cardHover","select","When the pointer is over a card or row",{options:OPT.cardHover}]],()=>touch({theme:true})),ovHint("decoLook",{what:"their own card hover"})),
    card("Pictures on cards and linked items",fieldsFor(G,[["itemImagePos","select","Place",{options:OPT.itemImagePos}],["itemImageSize","number","Size in px (width; behind the item: its height)",{min:40,step:10}],
      ["itemImagePhone","number","Size on phones in px (empty = same)",{optional:true,min:40,step:10,placeholder:"Same",adv:true}],["itemImageShade","range","Dark shade when behind the item",{min:0,max:.95,step:.05,adv:true}]],()=>touch({theme:true}))),
    card("Icons on cards",seeTab("The size, place and colour of icons on cards are under","iconLook","Icons")));
}

/* ---------- Header and menu ---------- */
function panelHeaderMenu(body){
  const D=Store.draft; styleDefaults(D); const T=D.theme;
  body.append(h("p",{class:"adm-intro",text:"The bar with the logo and menu at the top of every page, and the full-screen menu. The logo, the phone bottom menu and the WhatsApp button are the other parts of this tab. The brand name is under Site basics, and each page's menu name is on the page itself."}),
    card("Header button",h("p",{class:"adm-intro",style:"margin:0",text:"The button at the end of the header on every page. Automatic service pop-ups use it too when they have no button of their own."}),h("div",{class:"fields"},F(D.site,"cta","button","Header button"))),
    card("Header colours",headerFields(T.header),
      fieldsFor(T.slide,[["headerText","color","Header text over carousel slides",{optional:true,placeholder:"Header",globalLabel:"Use header",fallback:()=>hexOk(T.header.text)?T.header.text:T.fg}]],()=>touch({theme:true})),
      ovHint("headers",{what:"their own header colours"})),
    card("Header links",fieldsFor(T.menu,[["mode","select","Menu",{options:OPT.menuModes}],["linkStyle","select","Current page mark",{options:OPT.menuLinkStyles}],["hover","select","Hover",{options:OPT.menuHover}],["upper","toggle","Capital letters"],["size","range","Link size",{min:.7,max:1.6,step:.05}],["gap","range","Space between links (px)",{min:8,max:64,step:1}]])),
    card("Full-screen menu",fieldsFor(T.menu,[["open","select","Opening",{options:OPT.menuOpen}],["items","select","Links arrive",{options:OPT.menuItems}],["align","select","Align",{options:[["start","Start"],["center","Centre"]]}],["itemSize","range","Link size",{min:.6,max:1.8,step:.05}],["numbers","toggle","Numbers before links"],
        ["bg","color","Background",{optional:true,placeholder:"Page",globalLabel:"Use page background",fallback:()=>T.ink}],["bgAlpha","range","Background strength",{min:0,max:1,step:.02}],["blur","range","Blur behind (px)",{min:0,max:30,step:1}],
        ["fx","select","Animated background",{options:FX_OPTIONS}],["logoBottom","toggle","Logo at the bottom (version and size: Design → Header, logo and menus → Logo)"],["note","text","Line at the bottom (e.g. phone or tagline)"]]),
      h("p",{class:"hint",style:"margin:0",text:"Open Preview → Full page and press the menu button to see it (make the window narrow, or choose Menu button on every screen)."})));
}

/* ---------- Motion: every animation and timing ---------- */
function panelMotion(body){
  const D=Store.draft; styleDefaults(D); const M=D.motion, G=M.deco;
  const prev=h("div",{class:"preview-box",style:"flex-direction:column;align-items:flex-start;gap:18px"});
  const play=()=>{ prev.textContent=""; gsap.globalTimeline.timeScale(+M.speed||1); const t=h("h3",{class:"display",style:"font-size:clamp(2rem,4.5vw,3.6rem)"}); prev.append(t,h("span",{class:"lbl-a",text:"Title reveal"})); revealTitle(D,t,"Ship it into the light",.1);
    const fl=renderFlow(D,(D.flows[0]||{}).id); if (fl){ prev.append(fl.el); fl.play(.3); } };
  Admin.refresh=play; play();
  body.append(h("p",{class:"adm-intro",text:"Every animation on the site in one place, from the overall speed to how pop-ups open."}),
    motionLevelCard(M,card), pageChangeCard(M,card),
    card(h("span",{},"Preview"),prev,h("button",{class:"btn sm",type:"button",style:"align-self:flex-start",html:IC.replay+"Replay",onclick:play})),
    card("Overall",fieldsFor(M,[["speed","range","Overall speed",{min:.4,max:2,step:.05}],["ease","select","Easing",{options:OPT.ease}],["counters","toggle","Count numbers up"],["parallax","toggle","Mouse parallax on heroes"]])),
    card("Smooth scrolling",h("p",{class:"adm-intro",style:"margin:0",text:"Makes scrolling with a mouse wheel or trackpad glide softly to a stop, so storytelling sections feel calm and premium. Phones keep their own natural scrolling unless you turn it on for them too. Off for visitors who ask for less motion."}),
      fieldsFor(M,[["smooth","select","Smooth scrolling",{options:SMOOTH_FEELS,preview:false}],["smoothPhones","toggle","Also on phones and tablets (touch)",{adv:true}],["smoothWheel","range","Scroll distance per wheel turn (1 = normal)",{min:.4,max:2,step:.1,adv:true}]])),
    card("Titles",fieldsFor(M,[["titleReveal","select","Carousel and hero titles arrive",{options:OPT.titleReveal}]]),
      fieldsFor(G,[["headIn","select","Section titles arrive",{options:OPT.headIn}]],()=>touch({theme:true})),
      fieldsFor(M,[["textIn","select","Paragraphs arrive",{options:TEXT_IN,preview:false,hint:"Short paragraphs below the first screen, as they scroll in. Line by line follows how the words wrap on each screen; Arabic is never split into letters."}]])),
    card("Sections, cards, pictures and icons",seeTab("How sections arrive as you scroll is under","layout","Sections"),seeTab("What happens when the pointer is over a card is under","cards","Cards"),
      seeTab("Picture reveals and hover are under","pictures","Pictures"),seeTab("Icon animation is under","iconLook","Icons")),
    card("Flows",seeEvery("How flow buttons arrive","flows","Flows")),
    card("Carousels and slides",seeCarousels("Slide transition, seconds per slide, slow zoom and the timing of every slide")),
    card("Pop-ups",seeEvery("Opening and closing of every pop-up","modals","Pop-ups")));
}

/* ---------- colour overlay editor ----------
   Edits holder[key] = {mode, c1,a1, c2,a2, angle, blend}. With allowDefault, "default" follows the site-wide overlay. */
const OV_CUSTOM=["solid","linear","radial"];
function overlayEditor(holder,key,{allowDefault=false,preview=false,onChange=()=>{},defaultLabel="Site default",defaultHint=null}={}){
  const D=Store.draft, wrap=h("div",{class:"ov-edit"});
  const pv=preview?h("div",{class:"ph ov-prev"}):null;
  const sampleId=()=>{ const ids=[]; D.pages.forEach(p=>(p.sections||[]).forEach(sec=>{ (sec.slides||[]).forEach(x=>ids.push(x.media)); ids.push(sec.media); })); ids.push(...D.media.map(m=>m.id));
    return ids.find(id=>{ const m=id&&D.media.find(x=>x.id===id); return m&&m.kind!=="article"&&!m.hidden; }); };
  const drawPrev=()=>{ if (!pv) return; pv.textContent=""; const id=sampleId(); const n=id?mediaNode(D,id,{w:960,hh:540}):null; if (n) pv.append(n); const o=holder[key], ov=id?(o&&o.mode==="default"?overlayEl(D,id):overlayEl(D,id,o)):null; if (ov) pv.append(ov); pv.append(h("span",{class:"lbl-a",text:"Preview"})); };
  const swatch=(label,o,onclick,on)=>{ const css=overlayCss(o,{rtl:false});
    return h("button",{type:"button",class:on?"on":"",onclick},h("i",{style:`background:${css?css.background+",":""}linear-gradient(135deg,#3a4a66,#c9b48a)`}),label); };
  const same=(a,b)=>!!a&&!!b&&["mode","c1","a1","c2","a2","angle","blend"].every(k=>a.mode==="solid"&&(k==="c2"||k==="a2"||k==="angle")?true:String(a[k])===String(b[k]));
  const draw=()=>{ wrap.textContent="";
    if (!holder[key]||typeof holder[key]!=="object"||!holder[key].mode) holder[key]={mode:allowDefault?"default":"none"};
    const o=holder[key], set=v=>{ holder[key]=v; touch(); onChange(); draw(); };
    const sw=h("div",{class:"swatches ov-presets"});
    if (allowDefault) sw.append(swatch(defaultLabel,overlayOn(D.theme.imageOverlay),()=>set({mode:"default"}),o.mode==="default"));
    sw.append(swatch("None",null,()=>set({...o,mode:"none"}),o.mode==="none"));
    OV_PRESETS.forEach(([n,p])=>sw.append(swatch(n,p,()=>set(clone(p)),same(o,p))));
    const modes=(allowDefault?[["default",defaultLabel==="Site default"?"Use the site default":defaultLabel]]:[]).concat(OPT.overlayModes);
    wrap.append(h("p",{class:"hint",text:"Dorma presets"}),sw,fieldsFor(o,[["mode","select","Overlay",{options:modes}]],()=>{
      if (OV_CUSTOM.includes(o.mode)){ const b=D.theme.imageOverlay||{}; [["c1","#0072bc"],["a1",.55],["c2","#ffcb08"],["a2",.35],["angle",135],["blend","normal"]].forEach(([k,d])=>{ if (o[k]==null) o[k]=b[k]??d; }); }
      onChange(); draw(); }));
    if (OV_CUSTOM.includes(o.mode)){
      const grad=o.mode!=="solid", schema=[["c1","color",grad?"Start colour":"Colour"],["a1","range",grad?"Start strength":"Strength",{min:0,max:1,step:.01}]];
      if (grad) schema.push(["c2","color","End colour"],["a2","range","End strength",{min:0,max:1,step:.01}]);
      if (o.mode==="linear") schema.push(["angle","range","Direction in degrees (0 = start at the bottom, 90 = start at the left)",{min:0,max:360,step:5}]);
      schema.push(["blend","select","Blend mode",{options:OPT.blends}]);
      wrap.append(fieldsFor(o,schema,()=>{ onChange(); drawPrev(); }));
      if (o.mode==="linear") wrap.append(h("p",{class:"hint",text:"On Arabic pages the direction flips left to right, so a fade behind the text stays behind the text."}));
    } else if (o.mode==="default"){
      const site=overlayOn(D.theme.imageOverlay);
      wrap.append(h("p",{class:"hint",text:defaultHint||(site?"Follows the image filter in Design → Pictures.":"The site's image filter is off, so this item shows no overlay. Set one in Design → Pictures, or pick a preset here.")}));
    }
    if (pv) wrap.append(pv);
    drawPrev();
  };
  draw();
  return wrap;
}
const overlayOn=o=>o&&OV_CUSTOM.includes(o.mode)?o:null;
/* ---------- colour panel ----------
   A colour wheel: drag round the ring for the hue, and in the square for how strong and how bright it is.
   Under it, shades of the current colour from dark to light (one click picks a grade), its tints from grey to full,
   the hex code, My colours and the Dorma brand colours, and the colours used most recently.
   Picking applies the colour as you drag; "Add to My colours" keeps it in the palette shown next to every colour field. */
function hslHex(hh,s,l){ s/=100; l/=100; const k=n=>(n+hh/30)%12, a=s*Math.min(l,1-l), f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));
  return "#"+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join(""); }
function hexHsv(hex){ const n=parseInt(hex.slice(1),16), r=(n>>16&255)/255, g=(n>>8&255)/255, b=(n&255)/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), d=mx-mn;
  let hh=0; if (d){ hh=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; hh*=60; if (hh<0) hh+=360; }
  return {h:hh,s:mx?d/mx:0,v:mx}; }
function hsvHex(hh,s,v){ const f=n=>{ const k=(n+hh/60)%6; return v-v*s*Math.max(0,Math.min(k,4-k,1)); };
  return "#"+[f(5),f(3),f(1)].map(x=>Math.round(Math.max(0,Math.min(1,x))*255).toString(16).padStart(2,"0")).join(""); }
function hexHsl(hex){ const {h:hh,s,v}=hexHsv(hex), l=v*(1-s/2), sl=l===0||l===1?0:(v-l)/Math.min(l,1-l); return {h:hh,s:sl*100,l:l*100}; }
const CP_BRAND=[["Dorma blue","#0072bc"],["Dorma yellow","#ffcb08"],["Dorma magenta","#ed0677"],["Dorma cyan","#00aeef"],["Ink","#040915"],["Night panel","#0b1630"],["White","#ffffff"],["Black","#000000"]];
const RECENT_KEY="dorma.recentColours";
const recentColours=()=>{ try { const a=JSON.parse(localStorage.getItem(RECENT_KEY)||"[]"); return Array.isArray(a)?a.filter(hexOk).slice(0,10):[]; } catch { return []; } };
const rememberColour=hex=>{ try { localStorage.setItem(RECENT_KEY,JSON.stringify([hex,...recentColours().filter(x=>x!==hex)].slice(0,10))); } catch { /* storage blocked */ } };
let cpClose=null;
function colorPanel(anchor,{value="#ffffff",onPick=()=>{},title="Pick a colour",addMode=false,onClose=null}={}){
  if (cpClose) cpClose();
  const D=Store.draft, T=D.theme; T.swatches=Array.isArray(T.swatches)?T.swatches:[];
  let cur=hexOk(value)?value.toLowerCase():"#ffffff", hsv=hexHsv(cur);
  const start=cur;
  const panel=h("div",{class:"cpanel",role:"dialog","aria-label":title});
  /* wheel: hue ring + strength/brightness square */
  const ringKnob=h("i",{class:"cw-knob"}), sqKnob=h("i",{class:"cw-knob"});
  const ring=h("div",{class:"cw-ring",role:"slider","aria-label":"Hue","aria-valuemin":"0","aria-valuemax":"360",tabindex:"0"});
  const sq=h("div",{class:"cw-sq",role:"slider","aria-label":"Strength and brightness (arrow keys: left/right strength, up/down brightness)",tabindex:"0"},sqKnob);
  const wheel=h("div",{class:"cw"},ring,sq,ringKnob);
  const was=h("button",{type:"button",class:"cw-was",title:"Back to "+start,"aria-label":"Back to the starting colour",style:"background:"+start,onclick:()=>choose(start)}), now=h("span",{class:"cw-now"});
  const hx=h("input",{type:"text",value:cur,"aria-label":"Hex code",spellcheck:"false",maxlength:"7"});
  const shades=h("div",{class:"cp-grade","aria-label":"Shades"}), tints=h("div",{class:"cp-grade","aria-label":"Strength"});
  const marks=()=>$$(".cp-sw",panel).forEach(b=>b.classList.toggle("on",b.dataset.hex===cur));
  /* everything that shows the current colour */
  const paint=({fromHex=false,grades=true}={})=>{
    const a=hsv.h*Math.PI/180; ringKnob.style.left=(50+Math.cos(a)*44.5)+"%"; ringKnob.style.top=(50+Math.sin(a)*44.5)+"%";
    ringKnob.style.background=hsvHex(hsv.h,1,1); ring.setAttribute("aria-valuenow",String(Math.round(hsv.h)));
    sq.style.setProperty("--hue",hsvHex(hsv.h,1,1)); sqKnob.style.left=(hsv.s*100)+"%"; sqKnob.style.top=((1-hsv.v)*100)+"%"; sqKnob.style.background=cur;
    now.style.background=cur; if (!fromHex) hx.value=cur;
    if (grades) drawGrades(); marks(); };
  const drawGrades=()=>{ const {h:hh,s}=hexHsl(cur); shades.textContent=""; tints.textContent="";
    [8,16,26,36,46,56,66,76,86,94].forEach(l=>shades.append(sw(hslHex(Math.round(hh),Math.round(Math.max(s,8)),l),"Shade "+l+"%")));
    [0,12,24,36,48,60,72,84,100].forEach(k=>tints.append(sw(hsvHex(hsv.h,k/100,Math.max(hsv.v,.35)),"Strength "+k+"%"))); };
  const added=()=>{ rememberColour(cur); onPick(cur); close(); toast("Added to My colours."); };
  const apply=()=>{ if (!addMode) onPick(cur); };
  function choose(hex,{grades=true}={}){ cur=hex.toLowerCase(); hsv=hexHsv(cur); paint({grades}); if (addMode) added(); else { onPick(cur); rememberColour(cur); } }
  function sw(hex,name){ return h("button",{type:"button",class:"cp-sw","data-hex":hex.toLowerCase(),style:"background:"+hex,title:(name?name+" · ":"")+hex,"aria-label":(name||"Colour")+" "+hex,onclick:()=>choose(hex,{grades:!/^(Shade|Strength)/.test(name||"")})}); }
  /* dragging */
  const drag=(el,fn)=>{ el.addEventListener("pointerdown",e=>{ e.preventDefault(); el.setPointerCapture(e.pointerId); fn(e); el.focus({preventScroll:true});
    const mv=ev=>fn(ev), up=()=>{ el.removeEventListener("pointermove",mv); el.removeEventListener("pointerup",up); el.removeEventListener("pointercancel",up); if (!addMode) rememberColour(cur); drawGrades(); };
    el.addEventListener("pointermove",mv); el.addEventListener("pointerup",up); el.addEventListener("pointercancel",up); }); };
  drag(ring,e=>{ const r=ring.getBoundingClientRect(); let a=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)*180/Math.PI; if (a<0) a+=360;
    hsv.h=a; if (hsv.s<.05&&hsv.v>.95){ hsv.s=.8; hsv.v=.9; } cur=hsvHex(hsv.h,hsv.s,hsv.v); paint({grades:false}); apply(); });
  drag(sq,e=>{ const r=sq.getBoundingClientRect(); hsv.s=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); hsv.v=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));
    cur=hsvHex(hsv.h,hsv.s,hsv.v); paint({grades:false}); apply(); });
  ring.addEventListener("keydown",e=>{ const d={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5}[e.key]; if (d==null) return; e.preventDefault(); hsv.h=(hsv.h+d*(e.shiftKey?3:1)+360)%360; cur=hsvHex(hsv.h,hsv.s,hsv.v); paint(); apply(); });
  sq.addEventListener("keydown",e=>{ const k=e.shiftKey?.1:.02; if (e.key==="ArrowRight") hsv.s=Math.min(1,hsv.s+k); else if (e.key==="ArrowLeft") hsv.s=Math.max(0,hsv.s-k); else if (e.key==="ArrowUp") hsv.v=Math.min(1,hsv.v+k); else if (e.key==="ArrowDown") hsv.v=Math.max(0,hsv.v-k); else return;
    e.preventDefault(); cur=hsvHex(hsv.h,hsv.s,hsv.v); paint(); apply(); });
  hx.addEventListener("input",()=>{ let v=hx.value.trim().toLowerCase(); if (/^[\da-f]{6}$/.test(v)) v="#"+v; if (/^#[\da-f]{3}$/.test(v)) v="#"+v.slice(1).split("").map(c=>c+c).join("");
    if (hexOk(v)){ cur=v; hsv=hexHsv(cur); paint({fromHex:true}); apply(); } });
  hx.addEventListener("change",()=>{ hx.value=cur; if (!addMode) rememberColour(cur); });
  const mineRow=h("div",{class:"cp-row"});
  const drawMine=()=>{ mineRow.textContent=""; const ok=T.swatches.filter(s=>hexOk(s.hex));
    if (!ok.length) mineRow.append(h("span",{class:"hint",text:"None yet. Pick a colour and add it."}));
    ok.forEach(s=>{ const b=sw(s.hex,s.name); b.classList.add("cp-mine"); b.title=swatchTitle(s); b.setAttribute("aria-label",(s.name||"Colour")+(s.note?", "+s.note:"")+" "+s.hex);
      b.append(h("i",{style:"background:"+s.hex}),h("span",{class:"cp-mine-t"},h("b",{text:s.name||s.hex}),s.note?h("small",{text:s.note}):null,h("code",{text:s.hex}))); mineRow.append(b); });
    mineRow.classList.toggle("cp-mine-list",ok.length>0); marks(); };
  const brand=h("div",{class:"cp-row"}); CP_BRAND.forEach(([n,c])=>brand.append(sw(c,n)));
  const recent=recentColours(), recentRow=recent.length?h("div",{class:"cp-row"},...recent.map(c=>sw(c,"Recent"))):null;
  const addBtn=h("button",{class:"btn sm"+(addMode?" primary":""),type:"button",html:IC.plus+(addMode?"Add this colour":"Add to My colours"),onclick:()=>{
    if (addMode){ added(); return; }
    if (!T.swatches.some(s=>(s.hex||"").toLowerCase()===cur)){ T.swatches.push({name:"",hex:cur}); touch(); toast("Added to My colours."); } drawMine(); }});
  panel.append(h("div",{class:"cp-head"},h("strong",{text:title}),h("button",{class:"x",type:"button","aria-label":"Close",html:IC.x,onclick:()=>close()})),
    h("div",{class:"cw-top"},wheel,h("div",{class:"cw-side"},h("div",{class:"cw-cmp",title:"Starting colour and new colour"},was,now),h("label",{class:"cw-hex"},h("span",{class:"hint",text:"Hex"}),hx),addBtn,
      h("p",{class:"hint cw-tip",text:"Drag the ring for the colour, the square for strength (left to right) and brightness (top to bottom)."}))),
    h("p",{class:"hint",text:"Shades: dark to light"}),shades,h("p",{class:"hint",text:"Strength: grey to full colour"}),tints,
    h("p",{class:"hint",text:"My colours"}),mineRow,h("p",{class:"hint",text:"Dorma"}),brand,
    ...(recentRow?[h("p",{class:"hint",text:"Recent"}),recentRow]:[]));
  drawMine(); paint();
  const host=$(".adm")||document.body; host.append(panel);
  const place=()=>{ const r=anchor.getBoundingClientRect(), w=panel.offsetWidth, ph=panel.offsetHeight;
    const left=Math.min(Math.max(8,r.left),innerWidth-w-8); let top=r.bottom+6; if (top+ph>innerHeight-8) top=Math.max(8,r.top-ph-6);
    panel.style.left=left+"px"; panel.style.top=top+"px"; };
  place();
  const outside=e=>{ if (!panel.contains(e.target) && !anchor.contains(e.target)) close(); };
  const onKey=e=>{ if (e.key==="Escape"){ close(); anchor.focus(); } };
  function close(){ if (onClose&&panel.parentNode) setTimeout(onClose,0); panel.parentNode&&panel.parentNode.removeChild(panel); removeEventListener("pointerdown",outside,true); removeEventListener("keydown",onKey); removeEventListener("resize",place); removeEventListener("scroll",place,true); if (cpClose===close) cpClose=null; }
  addEventListener("pointerdown",outside,true); addEventListener("keydown",onKey); addEventListener("resize",place); addEventListener("scroll",place,true);
  cpClose=close; sq.focus({preventScroll:true});
}
/* ================= EFFECT EDITORS =================
   Background effects, picture masks, section entrance/exit and modal opening/closing, each with a live preview.
   The global editors set every value; a section's or modal's editor leaves a value empty to follow the global one. */
const PREVIEW_STOPS=new Set();
function stopPreviews(){ PREVIEW_STOPS.forEach(f=>{ try { f(); } catch(e){ /* already gone */ } }); PREVIEW_STOPS.clear(); }
/** Runs start(box) while box is on screen, and stops it when it scrolls away or the studio tab changes. */
function whileVisible(box,start){
  let stop=null; const off=()=>{ if (stop){ stop(); PREVIEW_STOPS.delete(off); stop=null; } };
  const on=()=>{ off(); stop=start()||(()=>{}); PREVIEW_STOPS.add(off); };
  const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?on():off()),{threshold:.05}); io.observe(box);
  return { restart:()=>{ if (stop) on(); } };
}
const debounce=(fn,ms=160)=>{ let t; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; };
const ownOnly=o=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>v!==""&&v!=null&&v!=="default"));
const fxName=v=>v==="none"?"None":(FX[v]||{}).label||v;
OPT.bgfx=FX_OPTIONS;
registerList(FRAMES,"frame"); Object.values(FRESH_OPTIONS).forEach(l=>registerList(l,"fresh")); registerList(RHYTHMS,"rhythm"); registerList(PHOTO_TONES,"photoTone"); registerList(PHOTO_BLENDS,"photoBlend"); registerList(PHOTO_GLOWS,"photoGlow"); registerList(PHOTO_GLASS,"photoGlass");
registerLists(OPT,{fxGroups:Object.fromEntries(Object.entries(FX).map(([k,v])=>[k,v.group]))});
/** Plays a background effect inside a picker tile. */
const fxTile=(box,type)=>fxPreview(box,{...FX_DEFAULTS,type,opacity:.85},{eyebrow:"Dorma"});
/** Background effect: type, colours and the controls that effect uses, with a live preview. */
function fxEditor(fx,{global=false,sec=null}={}){
  const D=Store.draft, T=D.theme, GF={...FX_DEFAULTS,...((T.sections||{}).bgfx||{})};
  const prev=h("div",{class:"fx-prev"},h("div",{class:"fx-prev-txt"},h("p",{class:"eyebrow",text:sec?plain(sec.eyebrow)||"Section":"Every section"}),h("strong",{text:sec?plain(sec.title)||"Section title":"Section title"}),h("span",{text:"Text stays readable over the effect."})));
  const eff=()=>global?{...FX_DEFAULTS,...fx}:{...GF,...ownOnly(fx)};
  const vis=whileVisible(prev,()=>fxPreview(prev,eff(),sec));
  const fields=h("div");
  const draw=()=>{ fields.textContent=""; const e=eff(), type=e.type, ctrl=(FX[type]||{}).ctrl||[], on=k=>ctrl.includes(k), G=global?"":"Site default";
    const sel=(opts)=>global?opts:[["","Site default"],...opts.filter(o=>o[0]!=="")];
    const amount=(k,label,min,max,step)=>global?[k,"range",label,{min,max,step}]:[k,"number",label+" (empty follows the site default)",{optional:true,min,step,placeholder:String(GF[k])}];
    const list=[["type","select","Background effect",{options:global?FX_OPTIONS:[["default","Use site default ("+fxName(GF.type||"none")+")"],...FX_OPTIONS]}]];
    if (type&&type!=="none"){
      list.push(["color","color","Effect colour",{optional:true,placeholder:global?"Accent":G,globalLabel:global?"Use accent":"Use site default",fallback:()=>hexOk(GF.color)?GF.color:T.accent}]);
      if (on("palette")) list.push(["palette","select","Colours",{options:sel(OPT.fxPalettes)}]);
      if (on("color2")&&e.palette==="two") list.push(["color2","color","Second colour",{optional:true,placeholder:global?"Dorma blue":G,globalLabel:global?"Use Dorma blue":"Use site default",fallback:()=>hexOk(GF.color2)?GF.color2:"#0072bc"}]);
      list.push(amount("opacity","Strength",0,1,.05),amount("speed","Speed (1 = normal)",.2,3,.1));
      if (on("density")) list.push(amount("density","Amount (how many shapes)",.3,2.5,.1));
      if (on("size")) list.push(amount("size","Size",.4,2.5,.1));
      if (on("dir")) list.push(["dir","select","Direction",{options:sel(OPT.fxDirs)}]);
      if (on("pos")) list.push(["pos","select","Where it gathers",{options:sel(OPT.fxPos)}]);
      if (on("pointer")) list.push(global?["pointer","toggle","Reacts to the mouse"]:["pointer","select","Reacts to the mouse",{options:[["","Site default"],[true,"Yes"],[false,"No"]]}]);
      list.push(["soften","select","Veil behind the text",{options:sel(OPT.fxSoften)}]);
    }
    fields.append(fieldsFor(fx,list,(v,k)=>{ if (k==="type"||k==="palette") draw(); restart(); }));
  };
  const restart=debounce(()=>vis.restart());
  draw();
  return h("div",{class:"fx-edit"},prev,fields);
}
/** A sample picture from the library for the previews. */
function samplePicture(D){ const m=(D.media||[]).find(x=>x&&x.kind==="image")||(D.media||[]).find(x=>x&&x.kind!=="article"); return mediaBox(D,m&&m.id,{ratio:1.6,res:640}); }
/** Pictures: reveal mask, direction, length, cover colour, kept shape and hover. */
function imageFxEditor(o,{global=false,feather=true}={}){
  const D=Store.draft, G={reveal:"none",dir:"left",duration:1.2,color:"",shape:"none",hover:"none",feather:"none",featherSize:35,...(D.motion.imageFx||{})};
  const sel=(opts,k)=>global?opts:[["","Site default ("+(((opts.find(x=>x[0]===G[k])||[])[1])||G[k])+")"],...opts];
  const box=h("div",{class:"img-prev"}), pic=samplePicture(D); box.append(pic);
  const eff=()=>global?{...G,...o}:{...G,...ownOnly(o)};
  const play=()=>previewImage(pic,eff());
  const fields=h("div");
  const draw=()=>{ fields.textContent=""; const e=eff(), cover=["blinds","shutters","tiles","curtain","cmyk"].includes(e.reveal), dirs=["wipe","diagonal","cmyk"].includes(e.reveal);
    const list=[["reveal","select","Reveal as it scrolls in",{options:sel(OPT.imageReveal,"reveal")}]];
    if (dirs) list.push(["dir","select","Opens from",{options:global?OPT.dirs4:[["","Site default"],...OPT.dirs4]}]);
    if (e.reveal&&e.reveal!=="none") list.push(global?["duration","range","Length (s)",{min:.3,max:3,step:.1}]:["duration","number","Length in seconds (empty follows the site default)",{optional:true,min:.2,step:.1,placeholder:String(G.duration)}]);
    if (cover) list.push(["color","color","Cover colour",{optional:true,placeholder:global?"Page background":"Site default",globalLabel:global?"Use page background":"Use site default",fallback:()=>D.theme.ink}]);
    list.push(["shape","select","Shape (mask kept on the picture)",{options:sel(OPT.imageShape,"shape")}],["hover","select","When the pointer is over it",{options:sel(OPT.imageHover,"hover")}],
      feather?["feather","select","Soft edges (feathering)",{options:sel(OPT.featherStyles,"feather")}]:null);
    if (feather&&e.feather&&e.feather!=="none") list.push(global?["featherSize","range","How much fades (5 = a thin edge, 100 = most of the picture)",{min:5,max:100,step:1}]
      :["featherSize","number","How much fades, 5 to 100 (empty follows the site default)",{optional:true,min:5,max:100,step:1,placeholder:String(G.featherSize)}]);
    fields.append(fieldsFor(o,list,(v,k)=>{ if (k==="reveal"||k==="feather") draw(); play(); })); };
  draw(); setTimeout(play,300);
  return h("div",{class:"fx-edit"},h("div",{class:"img-prev-wrap"},box,h("button",{class:"btn sm",type:"button",html:IC.replay+"Replay",onclick:play})),fields);
}
/** Library → one picture → Soft edges: wherever this picture shows on the site ("" follows the section and the site). */
function featherCard(m,onChange){
  const D=Store.draft, pic=mediaBox(D,m.id,{ratio:1.6,res:640}), box=h("div",{class:"img-prev"},pic), fields=h("div");
  const play=()=>{ const f=featherFor(D,null,m.id); previewImage(pic,{feather:f.style,featherSize:f.size}); };
  const draw=()=>{ fields.textContent=""; fields.append(fieldsFor(m,[["feather","select","Soft edges for this picture",{options:[["","As the section or site sets it"],...OPT.featherStyles]}],
    m.feather&&m.feather!=="none"?["featherSize","number","How much fades, 5 to 100 (empty = "+((D.motion.imageFx||{}).featherSize||35)+")",{optional:true,min:5,max:100,step:1}]:null],(v,k)=>{ if (k==="feather") draw(); play(); onChange(); })); };
  draw(); setTimeout(play,200);
  return card("Soft edges",h("p",{class:"adm-intro",style:"margin:0",text:"Fade the edges of this picture into the page, in every section and pop-up where it shows (not as a full-screen hero background). Pick None to keep it sharp even where the site uses soft edges."}),h("div",{class:"img-prev-wrap"},box),fields);
}
/** A section's picture frame (frames.js): pill, arch, circle, blob, leaf or square, with an optional thin outline. */
function frameFields(s){
  s.imgfx=s.imgfx&&typeof s.imgfx==="object"?s.imgfx:{};
  if (NO_FRAME_TYPES.has(s.type)) return null;
  return h("div",{class:"fx-edit"},h("p",{class:"hint",text:"Picture frame: give this section's pictures a shape (tall pill, arch, circle, soft blob, leaf). Full-screen pictures keep theirs."}),
    fieldsFor(s.imgfx,[["frame","select","Picture frame",{options:FRAMES,aka:["pill frame","arch frame","circle picture","blob","picture shape"]}],["frameLine","toggle","Thin outline around each picture"]],()=>touch()));
}
/** A section's soft edges for its pictures, with a live sample (empty follows Design → Pictures). */
function featherFields(s){
  const D=Store.draft, G={feather:"none",featherSize:35,...(D.motion.imageFx||{})}; s.imgfx=s.imgfx&&typeof s.imgfx==="object"?s.imgfx:{};
  const lab=(OPT.featherStyles.find(x=>x[0]===G.feather)||[])[1]||"None";
  const pic=samplePicture(D), box=h("div",{class:"img-prev"},pic), fields=h("div");
  const play=()=>previewImage(pic,{feather:s.imgfx.feather||G.feather,featherSize:s.imgfx.featherSize===""||s.imgfx.featherSize==null?G.featherSize:s.imgfx.featherSize});
  const draw=()=>{ fields.textContent=""; const on=(s.imgfx.feather||G.feather)!=="none";
    fields.append(fieldsFor(s.imgfx,[["feather","select","Soft edges on this section's pictures",{options:[["","Site default ("+lab+")"],...OPT.featherStyles]}],
      on?["featherSize","number","How much fades, 5 to 100 (empty follows the site)",{optional:true,min:5,max:100,step:1,placeholder:String(G.featherSize)}]:null],(v,k)=>{ if (k==="feather") draw(); play(); })); };
  draw(); setTimeout(play,200);
  return h("div",{class:"fx-edit"},h("p",{class:"hint",text:"Soft edges (feathering): fade this section's pictures into the page. A picture with its own soft edges in the Library keeps them."}),h("div",{class:"img-prev-wrap"},box),fields);
}
/** Section entrance (once, as it scrolls in) and exit (follows the scroll as it leaves). */
function sectionAnimEditor(o,{global=false}={}){
  const D=Store.draft, G={in:"none",out:"none",duration:1,...(D.motion.sectionFx||{})};
  const lab=(opts,v)=>(opts.find(x=>x[0]===v)||[])[1]||v;
  const mock=h("div",{class:"sec-mock"},h("i",{class:"l1"}),h("i",{class:"l2"}),h("i",{class:"l3"}),h("i",{class:"l4"}));
  const stage=h("div",{class:"sec-stage"},mock);
  const eff=()=>global?{...G,...o}:{...G,...ownOnly(o)};
  const play=()=>previewSection(mock,eff());
  const list=[["in","select","Entrance",{options:global?OPT.sectionIn:[["","Site default ("+lab(OPT.sectionIn,G.in)+")"],...OPT.sectionIn]}],
    ["out","select","Exit (as it scrolls away)",{options:global?OPT.sectionOut:[["","Site default ("+lab(OPT.sectionOut,G.out)+")"],...OPT.sectionOut]}],
    global?["duration","range","Entrance length (s)",{min:.3,max:2.5,step:.1}]:["duration","number","Entrance length in seconds (empty follows the site default)",{optional:true,min:.2,step:.1,placeholder:String(G.duration)}]];
  return h("div",{class:"fx-edit"},h("div",{class:"img-prev-wrap"},stage,h("button",{class:"btn sm",type:"button",html:IC.replay+"Replay entrance",onclick:play})),
    fieldsFor(o,list,(v,k)=>{ if (k!=="out") play(); }),h("p",{class:"hint",style:"margin:0",text:"The exit shows on the site as you scroll past the section. Sections on the first screen don't use the entrance, so the page is complete when it opens."}));
}
/** Modal opening and closing with a replay on a small sample panel. */
function modalAnimEditor(o,{global=false}={}){
  const D=Store.draft, M=D.motion, lab=(opts,v)=>(opts.find(x=>x[0]===v)||[])[1]||v;
  const keyOpen=global?"modalOpen":"open", keyClose=global?"modalClose":"close";
  const mini=h("div",{class:"md-mini"},h("span",{class:"scan"}),...["a","b","c","d"].map(c=>h("span",{class:"corner "+c})),h("b",{text:"Pop-up"}),h("p",{text:"Opening and closing"}));
  const stage=h("div",{class:"md-stage"},mini);
  const play=()=>previewModal(D,stage,(global?o[keyOpen]:o[keyOpen]||M.modalOpen)||"line",(global?o[keyClose]:o[keyClose]||M.modalClose)||"auto");
  const list=[[keyOpen,"select","Opening",{options:global?OPT.modalOpen:[["","Site default ("+lab(OPT.modalOpen,M.modalOpen||"line")+")"],...OPT.modalOpen]}],
    [keyClose,"select","Closing",{options:global?OPT.modalClose:[["","Site default ("+lab(OPT.modalClose,M.modalClose||"auto")+")"],...OPT.modalClose]}]];
  return h("div",{class:"fx-edit"},h("div",{class:"img-prev-wrap"},stage,h("button",{class:"btn sm",type:"button",html:IC.replay+"Replay",onclick:play})),fieldsFor(o,list,()=>play()));
}
/* ================= GLOBAL STYLE =================
   One layer for the look of the whole site: text and accent colours, header colours, the image filter, and the defaults
   every flow and carousel slide follows. Flows, carousels, slides and pages can switch to "Custom" where they are edited.
   The whole layer can be saved as a named style and applied again later. */
const goStyle=text=>h("div",{class:"go-style"},h("p",{class:"adm-intro",style:"margin:0",text}),h("button",{class:"btn sm",type:"button",html:IC.theme+"Open Design",onclick:()=>openPanel("style")}));
/** The Design tab a "Use global" switch points to, from the words of its "what". */
const gocTab=w=>/flow/.test(w)?"flows":/modal|pop-up/.test(w)?"modals":/animation/.test(w)?"motion":/section look/.test(w)?"layout":/header/.test(w)?"headerMenu":/text/.test(w)?"text":/slide|carousel/.test(w)?"carousels":"style";
/** "Use global" / "Custom" switch. The flag lives in holder.custom[key], or in holder[key][flag] when flag is given. */
/** A line with the Site style / Custom badge and a Look button (pages and modals). */
function lookLine(t,hint){ return h("div",{class:"ls-line"},lookBadge(t,{onChange:()=>openPanel(Admin.panel)}),h("button",{class:"btn sm",type:"button",text:"Make site default or reset…",onclick:()=>openLook(t,{onChange:()=>openPanel(Admin.panel)})}),siteColoursButton(t,()=>openPanel(Admin.panel)),h("span",{class:"hint",text:hint})); }
function globalOrCustom(holder,key,{what="settings",flag=null,body,onChange=()=>{}}){
  const get=()=>flag?!!(holder[key]&&holder[key][flag]):!!(holder.custom&&holder.custom[key]);
  const put=v=>{ if (flag){ if (key==="style") lookStyle(holder); else if (!holder[key]||typeof holder[key]!=="object") holder[key]={}; holder[key][flag]=v; } else { if (!holder.custom||typeof holder.custom!=="object") holder.custom={}; holder.custom[key]=v; } };
  const wrap=h("div",{class:"goc"});
  const draw=()=>{ wrap.textContent=""; const on=get(), opt=(v,l)=>h("button",{type:"button",role:"radio","aria-checked":String(on===v),class:on===v?"on":"",text:l,onclick:()=>{ if (on===v) return; put(v); onChange(); touch({theme:true}); draw(); }});
    wrap.append(h("div",{class:"seg",role:"radiogroup","aria-label":what},opt(false,"Use site default"),opt(true,"Custom")));
    if (on) wrap.append(...[].concat(body()));
    else wrap.append(h("p",{class:"hint",style:"margin:0"},`Follows the ${what}. `,h("button",{type:"button",class:"linkish",text:"Edit the site style",onclick:()=>openPanel(gocTab(what))})));
  };
  draw(); return wrap;
}
const ANIM_FIELDS=[["mode","select","Animate",{options:[["group","The whole flow at once"],["items","Each item in turn"]]}],["preset","select","Animation",{options:OPT.presets}],["duration","range","Duration (s)",{min:.1,max:3,step:.05,adv:true}],["stagger","range","Gap between items (s)",{min:0,max:.6,step:.01,adv:true}],["delay","range","Start delay (s)",{min:0,max:3,step:.05,adv:true}]];
const flowAnimFields=(anim,onChange)=>fieldsFor(anim,ANIM_FIELDS,onChange);
/** Flow colours. Global flow colours fall back to the site colours; a flow's own fall back to the global ones. */
function flowColorFields(c,onChange,{global=false,noIcon=false}={}){
  const T=Store.draft.theme, g=global?{}:(T.flow||{}), ph=global?"Site":"Site default", gl=global?"Use site":"Use site default";
  const fb=(k,site)=>()=>hexOk(g[k])?g[k]:site();
  const col=(k,label,site,more={})=>[k,"color",label,{optional:true,placeholder:ph,globalLabel:gl,fallback:fb(k,site),...more}];
  return fieldsFor(c,[col("text","Button text",()=>T.fg),col("bg","Button fill",()=>T.panel),col("border","Button outline",()=>T.fg),col("accent","Accent (active button and glow)",()=>T.accent),
    col("on","Text when active or under the pointer",()=>hexOk(c.text)?c.text:T.fg,{adv:true}),col("bgOn","Fill when active",()=>hexOk(c.accent)?c.accent:T.accent,{adv:true}),
    col("borderOn","Outline when active or under the pointer",()=>hexOk(c.accent)?c.accent:T.accent,{adv:true}),
    noIcon?null:col("icon","Icons on the buttons",()=>hexOk(T.iconColor)?T.iconColor:hexOk(c.text)?c.text:T.fg,{adv:true}),
    col("sep","Separators (the small dots)",()=>hexOk(c.text)?c.text:T.fg,{adv:true})],onChange);
}
/** Text and icon colours, sizes and fonts for one page or modal (every value optional: empty follows Global style → Text and icons). */
function textLookFields(o,{modal=false}={}){
  const T=Store.draft.theme, ty=T.type||{}, sz=modal?"titleSize":"headingSize", fn=modal?"titleFont":"headingFont";
  const col=(k,label,fb,more={})=>[k,"color",label,{optional:true,placeholder:"Site default",globalLabel:"Use site default",fallback:fb,...more}];
  return fieldsFor(o,[col("heading","Headings and titles",()=>hexOk(T.heading)?T.heading:T.fg),col("sub","Small line above titles",()=>hexOk(ty.subColor)?ty.subColor:T.fg),
    col("text","Paragraph text",()=>hexOk(ty.textColor)?ty.textColor:T.fg),col("icon","Icons (titles, items and flows)",()=>hexOk(T.iconColor)?T.iconColor:T.accent),
    [sz,"number","Heading size (1 = as designed)",{optional:true,min:.3,step:.05,placeholder:"Site default "+(modal?((T.modals||{}).titleSize??1):(ty.headingSize??1))}],
    ["subSize","number","Short paragraph size",{optional:true,min:.3,step:.05,placeholder:"Site default "+(ty.subSize??1)}],
    ["bodySize","number","Body text size",{optional:true,min:.3,step:.05,placeholder:"Site default "+(ty.bodySize??1),adv:true}],
    ["labelSize","number","Small line and label size",{optional:true,min:.3,step:.05,placeholder:"Site default "+(ty.labelSize??1),adv:true}],
    [fn,"select","Heading font",{options:[["","Site default"],...OPT.fonts],adv:true}],["bodyFont","select","Body font",{options:[["","Site default"],...OPT.fonts],adv:true}]],()=>touch());
}
/** Header colours. On a page, every value is optional and an empty one follows the global header. */
function headerFields(hd,{optional=false}={}){
  const T=Store.draft.theme, G=T.header||{}, ph=optional?"Site default":"Site", gl=optional?"Use site default":"Use site";
  const fb=(k,site)=>()=>optional&&hexOk(G[k])?G[k]:site();
  const f=[["bg","color","Background",{optional,placeholder:ph,globalLabel:gl,fallback:fb("bg",()=>T.ink)}],
    optional?["bgAlpha","number","Background strength (0 to 1, empty follows the site default)",{min:0,step:.05,optional:true,placeholder:String(G.bgAlpha??0)}]:["bgAlpha","range","Background strength (0 = see-through)",{min:0,max:1,step:.05,theme:true}],
    ["text","color","Logo and text",{optional:true,placeholder:ph,globalLabel:gl,fallback:fb("text",()=>T.fg)}],
    ["link","color","Menu links",{optional:true,placeholder:ph,globalLabel:gl,fallback:fb("link",()=>T.fg)}],
    ["accent","color","Current page underline",{optional:true,placeholder:ph,globalLabel:gl,fallback:fb("accent",()=>T.accent)}]];
  return fieldsFor(hd,f,()=>touch({theme:true}));
}
/** A carousel's or slide's own colours and image filter (holder[key] = {custom, title, text, accent, headerText, overlay, intensity, shade}). */
function lookEditor(obj,key,opts={},onChange=()=>{}){
  const slide=opts.level==="slide";
  return globalOrCustom(obj,key,{flag:"custom",what:slide?"carousel's colours, then the site default":"site default slide style",onChange:()=>onChange(obj[key],key),body:()=>{
    const L=obj[key], T=Store.draft.theme, S=T.slide||{}, ph="Site default";
    const fb=(k,site)=>()=>hexOk(S[k])?S[k]:site();
    const colours=fieldsFor(L,[["title","color","Title",{optional:true,placeholder:ph,fallback:fb("title",()=>hexOk(T.heading)?T.heading:T.fg)}],["text","color","Paragraph and small line",{optional:true,placeholder:ph,fallback:fb("text",()=>T.fg)}],
      ["accent","color","Accent (flow and glow)",{optional:true,placeholder:ph,fallback:fb("accent",()=>T.accent)}],["headerText","color","Header text while this shows",{optional:true,placeholder:ph,fallback:fb("headerText",()=>(T.header&&T.header.text)||T.fg)}],
      ["intensity","number","Colour filter strength (0 to 1.5, empty follows the site default)",{min:0,step:.05,optional:true,placeholder:String(T.overlayIntensity??1)}],
      ["shade","number","Dark shade (0 to 1.4, empty follows the site default)",{min:0,step:.05,optional:true,placeholder:String(T.overlay??1)}],
      ["titleFont","select","Title font",{options:[["",slide?"Carousel, then site default":"Site default"],...OPT.fonts]}],
      ["titleSize","number","Title size (1 = as designed)",{optional:true,min:.3,step:.05,placeholder:slide?"Carousel":"Site default "+((T.type||{}).titleSize??1)}],
      ["titleWeight","select","Title weight",{options:[["",slide?"Carousel, then site default":"Site default"],...OPT.weights]}]],onChange);
    return [colours,scaleBadge(obj,slide?"slide":"section"),h("p",{class:"hint",style:"margin:4px 0 0",text:"Image filter for this "+(slide?"slide":"carousel")+". Pick a preset or your own colours; \"Use the carousel filter\" follows "+(slide?"the carousel, then ":"")+"the filter for every carousel."}),
      overlayEditor(L,"overlay",{allowDefault:true,onChange,defaultLabel:"Use the carousel filter",defaultHint:"Follows "+(slide?"this carousel's filter when it has one, then ":"")+"the filter for every carousel (Design → Carousels)."})];
  }});
}
function styleCounts(D){
  const flows=(D.flows||[]).filter(f=>f.custom&&(f.custom.anim||f.custom.colors)).length;
  let slides=0; (D.pages||[]).forEach(p=>(p.sections||[]).forEach(s=>{ if (s.type!=="heroCarousel") return; if (s.look&&s.look.custom) slides++; (s.slides||[]).forEach(x=>{ if (x&&x.look&&x.look.custom) slides++; }); }));
  return {flows,slides};
}
/** The image filter for every carousel (the home carousel and any other). Slides and carousels set to Custom can use their own. */
function carouselFilterFields(){
  const T=Store.draft.theme; T.slide=T.slide&&typeof T.slide==="object"?T.slide:{};
  if (!T.slide.overlay||typeof T.slide.overlay!=="object") T.slide.overlay={mode:"default"};
  const box=h("div",{class:"ov-carousel"});
  box.append(overlayEditor(T.slide,"overlay",{allowDefault:true,preview:true,defaultLabel:"Same as every image",
      defaultHint:"Carousel pictures use the site's image filter (Design → Pictures → Image filter), or a picture's own filter from the Library. Pick a preset to give every carousel its own look."}),
    fieldsFor(T.slide,[["intensity","number","Filter strength on carousel slides (0 to 1.5, empty follows every image)",{min:0,step:.05,optional:true,placeholder:String(T.overlayIntensity??1)}]],()=>touch({theme:true})));
  return box;
}
function countOwn(D){ let sections=0, fx=0; const all=[...D.pages.flatMap(p=>p.sections||[]),...D.modals.flatMap(m=>m.sections||[])];
  all.forEach(x=>{ if (x&&x.style&&x.style.custom) sections++; if (x&&x.bgfx&&x.bgfx.type&&x.bgfx.type!=="default") fx++; }); return {sections,fx}; }
/** Where an icon is used (any setting holding its id), to warn before deleting. */
function iconUses(D,id){ let n=0; const walk=v=>{ if (Array.isArray(v)) v.forEach(walk); else if (v&&typeof v==="object") Object.keys(v).forEach(k=>{ if (typeof v[k]==="string"){ if (v[k]===id&&k!=="id") n++; } else walk(v[k]); }); };
  Object.keys(D).forEach(k=>{ if (k!=="icons") walk(D[k]); }); return n; }
const ICF={q:"",group:""};
function panelIcons(body){
  const D=Store.draft;
  body.append(h("p",{class:"adm-intro",text:"Icons for flows, buttons, titles, services and the phone bottom menu. Upload your own SVG files or pick free icons; everything is cleaned and drawn in the icon colour."}),h("div",{class:"imp-links"},importLink("icons","Import icons from a file")));
  const grid=h("div",{class:"lib-grid",style:"grid-template-columns:repeat(auto-fill,minmax(110px,1fr))"}), det=h("div"), filt=h("div");
  const addBox=h("details",{class:"card-a ia-card",open:D.icons.length<40},h("summary",{},h("h2",{style:"display:inline",text:"Add icons"})),
    iconAdder(ids=>{ if (ids[0]) Admin.sel.icons=ids[ids.length-1]; ICF.q=""; ICF.group=""; drawFilt(); draw(); }));
  const drawFilt=()=>{ filt.textContent=""; filt.append(iconSearchBox(ICF,D,draw)); };
  const draw=()=>{ grid.textContent=""; const list=filterIcons(D.icons,ICF); if (!D.icons.some(i=>i.id===Admin.sel.icons)) Admin.sel.icons=D.icons[0]?.id;
    list.forEach(ic=>grid.append(h("button",{class:"icon-tile"+(ic.id===Admin.sel.icons?" on":""),type:"button",title:iconGroupOf(ic),onclick:()=>{ Admin.sel.icons=ic.id; draw(); },html:sanitizeSvg(ic.svg)+`<span>${esc(ic.label)}</span>`})));
    if (!list.length) grid.append(h("p",{class:"hint",text:"No icon matches."}));
    grid.append(h("button",{class:"icon-tile",type:"button",html:IC.plus+"<span>New icon (code)</span>",onclick:()=>{ const n={id:uid("i"),label:"New icon",svg:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>',...(ICF.group&&ICF.group!=="Dorma"?{group:ICF.group}:{})}; D.icons.push(n); Admin.sel.icons=n.id; touch(); draw(); }}));
    det.textContent=""; const ic=D.icons.find(x=>x.id===Admin.sel.icons); if (!ic) return;
    const pv=h("div",{class:"preview-box",style:"gap:28px;justify-content:center"}); const redraw=()=>{ pv.textContent=""; const clean=sanitizeSvg(ic.svg);
      pv.append(clean?h("span",{class:"fi k-icon",html:`<span class="ic">${clean}</span>`}):h("span",{class:"mono",style:"color:var(--bad)",text:"This SVG couldn't be read"}), h("span",{class:"fi has-ic",html:`<span class="ic">${clean}</span>${esc(ic.label)}`})); };
    const uses=iconUses(D,ic.id), grp=iconGroupOf(ic), inGroup=D.icons.filter(x=>iconGroupOf(x)===grp);
    det.append(card("Edit icon",pv,fieldsFor(ic,[["label","text","Name"],["group","text","Group (empty = Dorma)",{placeholder:"Dorma"}],["svg","code","SVG code",{wide:true,hint:"Use a viewBox and stroke or fill shapes. Colour comes from the theme.",adv:true}]],()=>{ redraw(); draw2(); }),
      h("p",{class:"hint",style:"margin:0",text:(uses?"Used in "+uses+" place"+(uses===1?"":"s")+" on the site.":"Not used anywhere yet.")+(ic.source&&ic.source.includes(":")?" From the free set "+ic.source.split(":")[0]+(ic.licence?" ("+ic.licence+" licence)":"")+".":ic.source==="upload"?" Uploaded SVG.":"")}),
      h("div",{class:"pick-row"},
        h("button",{class:"btn danger sm",type:"button",text:"Delete icon",onclick:e=>confirmInline(e.currentTarget,uses?"This icon is used in "+uses+" place"+(uses===1?"":"s")+"; they will show no icon. Delete it?":"Delete this icon?",()=>{ D.icons.splice(D.icons.indexOf(ic),1); touch(); draw(); },"Delete")}),
        inGroup.length>1&&grp!=="Dorma"?h("button",{class:"btn sm",type:"button",text:"Delete the "+inGroup.length+" icons in "+grp,onclick:e=>{ const u=inGroup.reduce((n,x)=>n+iconUses(D,x.id),0);
          confirmInline(e.currentTarget,(u?u+" places use icons from this group and will show none. ":"")+"Delete all "+inGroup.length+" icons in "+grp+"?",()=>{ D.icons=D.icons.filter(x=>iconGroupOf(x)!==grp); ICF.group=""; touch(); drawFilt(); draw(); },"Delete"); }}):null)));
    redraw();
  };
  const draw2=()=>{ const on=grid.querySelector(".icon-tile.on"), ic=D.icons.find(x=>x.id===Admin.sel.icons); if (on&&ic) on.innerHTML=sanitizeSvg(ic.svg)+`<span>${esc(ic.label)}</span>`; };
  body.append(addBox,filt,grid,det); drawFilt(); draw();
}
/** Can this flow be big and moving, and is it now? (flowshowmodel.js) */
const flowCanShow=f=>!!showKind({motion:{deco:{flowLook:"show"}}},{...f,look:""}), flowIsBig=f=>!!showKind(Store.draft,f);
function flowItemSchema(it){
  const s=[["kind","select","Type",{options:OPT.kinds}],["label","text",it.kind==="icon"||it.kind==="svg"?"Label (screen readers and hover)":it.kind==="note"?"Words written by hand (e.g. analysing, challenge accepted)":"Label"]];
  if (it.kind==="button") s.push(["showIndex","toggle","Show number"]);
  if (it.kind==="note") s.push(["dots","toggle","Animated dots after the words (analysing…)"]);
  if (it.kind==="svg") s.push(["svg","code","SVG code",{wide:true}]);
  else s.push(["icon","icon",it.kind==="icon"?"Icon":it.kind==="note"?"Icon (draws itself; empty uses a pen)":"Icon before the text (optional)",{wide:true}],["ownIcon","toggle","Keep this icon here (not its service's icon)",{adv:true,hint:"When this item opens a service, it shows the service's icon and colour from Pages and content → Services. Switch this on to keep the icon set here."}]);
  s.push(["action","action","On click (in Tabs and Reveal flows, the panel's button runs this)",{wide:true}],["detail","area","Panel text (Tabs and Reveal flows, timelines, the Circle, Vertical timeline and Step path designs, and Type 3 pop-ups)",{wide:true}],
    ["ctaLabel","text","Panel button label (when the item has an action; empty shows Explore)"],["media","media","Picture (Tabs and Reveal flows, and the big look; empty uses the service it opens)",{wide:true,allowNone:true}]);
  return s;
}
function panelFlows(body){
  const D=Store.draft;
  body.append(h("p",{class:"adm-intro",text:"A flow is a row of items separated by small marks. Draw it from buttons, plain text, icons or your own SVG, then choose its design (a row, a circle, a vertical timeline or a step path) and how it animates: as one piece or item by item, with optional settings per item. Any page section or Type 3 pop-up can use a flow."}),h("div",{class:"imp-links"},importLink("flows","Import flows from a file")));
  body.append(everyFlowCard());
  masterDetail(body,{items:()=>D.flows,selKey:"flows",label:f=>f.name||f.id,kind:f=>f.items.length+" items",addLabel:"New flow",
    onAdd:done=>{ askName({what:"flow",taken:D.flows.map(x=>x.name),yes:n=>done(makeFlow(D,n))}); },
    detail:(f,redrawList)=>{
      const prev=h("div",{class:"preview-box fb-prev"}); const drawPrev=()=>{ prev.textContent=""; const show=f.display==="tabs"||f.display==="reveal";
        const say={onAction:()=>toast("In the site this runs the item's action.")}, big=flowShow(D,f.id,say); if (big){ prev.append(big.el,h("span",{class:"lbl-a",text:"Preview · click items"})); return; }
        const fl=show?flowBlock(D,f.id,say):renderFlow(D,f.id,{onItem:(i)=>fl.setActive(i,{fill:true})});
        if (fl){ if (!show) fl.setActive(0,{fill:true}); prev.append(fl.el); fl.play(0); } prev.append(h("span",{class:"lbl-a",text:"Preview · click items"})); };
      Admin.refresh=drawPrev; drawPrev();
      const items=h("div",{class:"sub-list"});
      const drawItems=()=>{ items.textContent="";
        f.items.forEach((it,i)=>{
          const c=subCard(it,{title:()=>it.label||"Untitled",kind:(OPT.kinds.find(k=>k[0]===it.kind)||[])[1],open:false,
            body:()=>{ const w=h("div",{style:"display:flex;flex-direction:column;gap:14px;padding-top:10px"});
              const drawBody=()=>{ w.textContent=""; w.append(fieldsFor(it,flowItemSchema(it),(v,k)=>{ if (k==="kind"){ drawBody(); $(".k",c).textContent=(OPT.kinds.find(x=>x[0]===it.kind)||[])[1]; } }));
                const own=h("div",{class:"fields"}); const tog={on:!!it.anim};
                own.append(F(tog,"on","toggle","Animate this item on its own",{},v=>{ it.anim=v?{preset:"pop",duration:.8,delay:0}:null; drawBody(); }));
                if (it.anim) own.append(...fieldsFor(it.anim,[["preset","select","Animation",{options:OPT.presets}],["duration","range","Duration (s)",{min:.1,max:3,step:.05}],["delay","range","Extra delay (s)",{min:0,max:3,step:.05}]]).children);
                w.append(own); };
              drawBody(); return w; },
            onRemove:()=>{ f.items.splice(i,1); drawItems(); touch(); }});
          items.append(c);
        });
        const add=h("div",{style:"display:flex;gap:8px;flex-wrap:wrap"}); OPT.kinds.forEach(([k,l])=>add.append(h("button",{class:"btn sm",type:"button",html:IC.plus+esc(l),onclick:()=>{
          f.items.push({id:uid("x"),kind:k,label:k==="icon"||k==="svg"?"Icon":k==="note"?"analysing":"New item",icon:k==="icon"?(D.icons[0]?.id||""):"",svg:k==="svg"?'<svg viewBox="0 0 24 24"><path d="M4 12h16M12 4v16"/></svg>':"",showIndex:k==="button",dots:k==="note",detail:"",action:A(),anim:null});
          drawItems(); items.children[items.children.length-2]?._open?.(); touch(); }})));
        items.append(add); sortable(items,f.items,()=>{ drawItems(); touch(); });
      };
      drawItems();
      return [
        card(h("span",{class:"grow"},"Preview"),prev,h("button",{class:"btn sm",type:"button",style:"align-self:flex-start",html:IC.replay+"Replay animation",onclick:drawPrev})),
        card("Flow settings",fieldsFor(f,[["name","text","Name in the studio",{rename:true}],["display","select","How the items behave",{options:OPT.flowDisplays,hint:"Row: each item runs its own action. Tabs: items switch the visible panel. Reveal: each item reveals its own part of the section. A section can override this where the flow is used."}],["design","select","Design",{options:OPT.flowDesigns,hint:"Row: items side by side. Circle: items around a centre. Vertical timeline: items down a line with their panel text. Step path: steps joined by a curved line. Colours, size and animation stay the same."}],
          ["look","select","Look",{options:OPT.flowLooks,when:o=>flowCanShow(o),aka:["big flow","flow with pictures","picture wheel","showy flow"],hint:"Big and moving: Circle becomes a turning wheel of pictures, Step path a wide road with a printed sheet travelling along it, Vertical timeline big steps with a picture that changes while scrolling, Tabs tall pictures that open wide. An item without a picture uses the one of the service it opens. Inside a Hero, a carousel, a pop-up or beside a picture, a flow stays simple."}],
          ["auto","number","Seconds on each item (big look, 0 waits for a tap; Gearbox: for Run)",{min:0,max:60,step:.5,when:o=>flowIsBig(o)&&showKind({motion:{deco:{flowLook:"show"}}},o)!=="story"}],["gearLook","select","Gearbox: the chosen gear",{options:[["","Brass"],["site","The site's colour"]],when:o=>o.design==="gears"&&flowIsBig(o)}],["picSide","select","Picture side on computers (big look)",{options:OPT.flowSides,when:o=>flowIsBig(o)&&["wheel","story"].includes(showKind({motion:{deco:{flowLook:"show"}}},o))}],
          ["size","select","Size",{options:OPT.sizes}],["separator","select","Separator (Row design)",{options:OPT.separators,adv:true}],
          ["center","text","Words in the middle (Circle: empty shows the item under the pointer; Honeycomb: empty leaves the middle out)",{wide:true,when:o=>!flowIsBig(o)||o.design==="comb"}],["spin","toggle","Circle turns slowly (stops when pointed at)",{when:o=>!flowIsBig(o)}],
          ["details","toggle","Show each item's panel text (Circle, Vertical timeline and Step path)"],["numbers","toggle","Number the steps (Step path and the big look)"]],(v,k)=>{ redrawList(); if (["display","size","separator","design","center","spin","details","numbers","look","auto","picSide","gearLook"].includes(k)) drawPrev(); })),
        card("Build from a category",flowCatBox(f)),
        card("Animation and timing",globalOrCustom(f,"anim",{what:"site default flow animation (Step buttons (flows) → Every flow)",onChange:drawPrev,body:()=>[flowAnimFields(f.anim=f.anim||{...D.motion.flow})]}),
          h("p",{class:"adm-intro",style:"font-size:.8rem",text:"Items with their own animation keep their settings in either mode when animating item by item."})),
        card("Button colours",globalOrCustom(f,"colors",{what:"site default flow button colours (Step buttons (flows) → Every flow)",onChange:drawPrev,body:()=>[flowColorFields(f.colors=f.colors||{},drawPrev)]})),
        card("Items · drag to reorder",items),
        h("div",{},h("button",{class:"btn danger sm",type:"button",text:"Delete flow",onclick:e=>confirmInline(e.currentTarget,"Delete this flow? Sections using it will show no flow.",()=>{ D.flows.splice(D.flows.indexOf(f),1); touch(); openPanel("flows"); })}))
      ];
    }});
}
/** A flow's category: pick one and it offers to build the items (names, short sentences, panel pictures) from it. */
function flowCatBox(f){
  const box=h("div",{class:"fields"}); let fresh=false;
  const draw=()=>{ box.textContent="";
    box.append(h("div",{class:"field"},h("label",{text:"Category"}),categorySelect(f.category||"",v=>{ if (Admin.hist) Admin.hist.commit(); if (v) f.category=v; else delete f.category; delete f.fillDepth; if (pickedCategory(f)) return; fresh=!!v; touch(); draw(); },{allLabel:"No category"}),
      h("span",{class:"hint",text:"Each item gets the name of a category under it (or of the picture's category), one of its short sentences as panel text, and a picture as panel image. Items that open a service open its page."})));
    if (f.category) box.append(buildRow(f,"flow",f.category,{fresh,onDone:()=>{ fresh=false; }})); };
  draw(); return box;
}
function panelModals(body){
  const D=Store.draft;
  body.append(h("p",{class:"adm-intro",text:"Type 1 shows one image or video with a caption. Type 2 shows a gallery of three. Type 3 adds a flow whose items reveal detail text. Type 4 lists services, each with a short brief and a link to its page. Type 5 is made only of sections. Every type can also hold sections below its own content (＋ adds them), and every type has a More button. Open a pop-up from any flow item, card or button with the action \"Open pop-up\", where you can also make a new one."}),
    h("div",{class:"imp-links"},newModalMenu(D,m=>{ Admin.sel.modals=m.id; touch(); openPanel("modals"); toast("New pop-up made. Attach it to any button: action Open pop-up."); },{label:"＋ New pop-up from sections or a type…"}),importLink("modals","Import pop-ups from a file")));
  body.append(everyPopupCard(), servicePopupsCard(D));
  masterDetail(body,{items:()=>D.modals,selKey:"modals",label:m=>m.name||m.title,kind:m=>"Type "+m.type+(m.type!==5&&(m.sections||[]).length?" + "+m.sections.length+" sections":"")+(lookStatus(D,{kind:"modal",modal:m}).custom?" · custom look":""),addLabel:"New pop-up",
    onAdd:done=>{ askPopup(D,1,done); },
    detail:(m,redrawList)=>{
      const mediaBoxEl=h("div");
      const drawMedia=()=>{ mediaBoxEl.textContent=""; const n=m.type===2?3:1; m.media=m.media||[]; while (m.media.length<n) m.media.push(D.media[m.media.length%D.media.length]?.id||"");
        const f=h("div",{class:"fields"}); for (let k=0;k<n;k++) f.append(F(m.media,k,"media",n>1?"Gallery item "+(k+1):"Image or video",{wide:true})); mediaBoxEl.append(f); };
      drawMedia();
      const base=[["name","text","Name in the studio",{rename:true}],["type","select","Type",{options:OPT.modalTypes}],["kicker","text","Small label"],["hideLogo","toggle","Hide the Dorma logo in this pop-up's header (Design → Header, logo and menus → Logo → Pop-up header sets it for all)"],["hideCrumbs","toggle","Hide the breadcrumbs in this pop-up (Pages and content → Site basics → Breadcrumbs sets them for all)"],["title","text","Title",{wide:true}],["text","area","Short paragraph",{wide:true}],["caption","strings",m.type===2?"Captions, one per gallery item":"Caption items, one per line (shown with the flow separators)",{wide:true}]];
      if (m.type===3) base.push(["flowId","flow","Flow inside the pop-up"]);
      if (m.type===4) base.push(...itemTextFields({...DECO_DEFAULTS,...((Store.draft.motion||{}).deco||{})})); if (m.type===4) base.push(["servicesLayout","select","Layout",{options:[["","List beside the pop-up picture"],["columns","Categories side by side (each with its own picture, no pop-up picture)"]]}],["services","list","Services or categories (each with a short brief and a link)",{ title:"title", hideable:true, fields:[["title","text","Title (a link when the link below has an action)"],["anchor","text","Label (buttons can open this pop-up at this service; empty uses the title)"],["image","media","Picture under the title (optional)",{wide:true,allowNone:true,hideKey:"imageHidden"}],["text","area","Brief",{wide:true}],["subs","list","Services under it (optional, each a link)",{ itemName:"service", title:"title", hideable:true, fields:[["title","text","Title"],["action","action","On click (e.g. go to its page)"]], blank:()=>({title:"New service",action:A()}) }],["link","button","Link (the title and picture open it too; empty button text hides the button)"],...ITEM_ICON.filter(f=>f[0]==="headIcon"||f[0]==="headIconPos")], blank:()=>({title:"New service",text:"",link:{label:"Learn more",action:A()}}) }]);
      if (m.type===5){ const i=base.findIndex(x=>x[0]==="caption"); if (i>=0) base.splice(i,1); }
      base.push(["timing","timing","Timing",{parts:m.type===3?[["eyebrow",.75],["title",.81],["text",.87],["flow",1],["detail",.93],["media",.99],["more",1.05]]:[["eyebrow",.75],["title",.81],["text",.87],["media",.93],["more",.99]],hint:"Seconds from when the pop-up starts opening. Empty uses the default shown. Lower numbers come first."}]);
      const lookFields=()=>[h("p",{class:"hint",style:"margin:0",text:"Text and icons in this pop-up (empty follows Design → Colours, and Text and icons)"}),textLookFields(m.look,{modal:true}),scaleBadge(m,"modal"),
        h("p",{class:"hint",style:"margin:0",text:"Panel"}),
        fieldsFor(m.look,[["width","number","Width in px (empty follows the site default)",{optional:true,min:420,step:20,placeholder:String((D.theme.modals||{}).width??980)}],["bg","color","Panel colour",{optional:true,placeholder:"Site default"}],["bgAlpha","range","Panel strength",{min:0,max:1,step:.02,adv:true}],
        ["blur","number","Blur behind the pop-up in px (empty follows the site default)",{optional:true,min:0,step:1,adv:true}],["dim","number","Page brightness behind (0 to 1, empty follows the site default)",{optional:true,min:0,step:.05,adv:true}],
        ["corners","select","Corner marks",{options:[["","Site default"],[true,"Show"],[false,"Hide"]],adv:true}],["scan","select","Scan lines",{options:[["","Site default"],[true,"Show"],[false,"Hide"]],adv:true}]])];
      return [
        card(h("span",{class:"grow"},"Content"),h("button",{class:"btn sm",type:"button",html:IC.eye+"Preview pop-up",onclick:()=>openModal(D,m.id)}),fieldsFor(m,base,(v,k)=>{ if (k==="type"){ openPanel("modals"); } else redrawList(); })),
        fillCard("modal",m,()=>openPanel("modals"),card),
        pageWideCard("modal",m,()=>openPanel("modals")),
        pageOpensCard("modal",m),
        m.type!==5?card("Media",mediaBoxEl):null,
        card("Category and auto pictures",smartBox(m,{kind:"modal",open:true})),
        card(h("span",{class:"grow"},m.type===5?"Sections inside this pop-up · ＋ to add anywhere, drag or Move to reorder":"Sections below the "+(["","picture","gallery","flow","services"][m.type]||"content")+" · ＋ to add sections, drag or Move to reorder"),
          h("p",{class:"adm-intro",style:"margin:0",text:m.type===5?"Any page section or saved section can go in a pop-up. Give a section a label (Name, link and category) and any button can open this pop-up straight at it.":"Optional. Any page section or saved section can follow this pop-up's own content: a form, questions, logos, a call to action. Give one a label (Name, link and category) and a button can open the pop-up straight at it."}),
          ...(sx=>[sx.newer,sx.visBar,sx.el])(sectionsEditor(m.sections=Array.isArray(m.sections)?m.sections:[],{inModal:true,host:"modal:"+m.id}))),
        card("Look",lookLine({kind:"modal",modal:m},"Site style when this pop-up and its sections follow Design."),globalOrCustom(m,"look",{flag:"custom",what:"site default pop-up look (Pop-ups → Every pop-up)",body:lookFields})),
        card("Animation",h("p",{class:"adm-intro",style:"margin:0",text:"How this pop-up opens and closes. Site default follows Pop-ups → Every pop-up."}),modalAnimEditor(m.anim=m.anim&&typeof m.anim==="object"?m.anim:{open:"",close:""})),
        card("More button",h("div",{class:"fields"},F(m,"more","button","More button"))),
        h("div",{class:"row-btns",style:"display:flex;gap:8px;flex-wrap:wrap"},h("button",{class:"btn sm",type:"button",text:"Replace with another…",title:"Send every button that opens this pop-up to another page or pop-up, then delete this one",onclick:()=>openReplace("modal",m.id)}),h("button",{class:"btn danger sm",type:"button",text:"Delete pop-up",onclick:e=>confirmInline(e.currentTarget,"Delete this pop-up?",()=>{ D.modals.splice(D.modals.indexOf(m),1); touch(); openPanel("modals"); })}))
      ];
    }});
}
const secTitle=s=>studioSectionName(s,SECTION_TYPES,savedParts(Store.draft)); // same words as the name labels on the site (namelabels.js)
/** "Name in the studio" for a section or carousel: the grey hint is the automatic name; the card title follows as you type. */
const secNameField=(s,onName)=>{ const f=F(s,"name","text","Name in the studio",{placeholder:autoSectionName(s,SECTION_TYPES),rename:true,hint:"Only editors see this name: in these lists, in Outline and on the name labels. Empty uses the title."},()=>onName&&onName()); f.dataset.rename="1"; f.classList.add("sec-name"); return f; };
/* ---------- importing content from Markdown files ----------
   Every content type has a template in public/templates/. Pick or paste a file, check the preview, then import.
   The preview runs the import on a copy of the draft, so it shows exactly what will change. */
const TPL=f=>`${import.meta.env.BASE_URL}templates/${f}`;
const IMP={ type:"slides" };
const impType=k=>IMPORTERS.find(t=>t.key===k)||IMPORTERS[0];
const IMP_GO={ slides:"pages", pages:"pages", posts:"blog", flows:"flows", modals:"modals", library:"media", colours:"theme", icons:"icons" };
/** A small button that opens Import with this content type picked. */
const importLink=(type,label="Import from a file")=>h("button",{class:"btn sm imp-link",type:"button",html:IC.upload+esc(label),title:"Import from a Markdown file, with a preview first",onclick:()=>{ IMP.type=type; IMP.jump=true; if (type==="pages"&&Admin.sel.pages) IMP.page=Admin.sel.pages; openPanel("import"); }});
const knownPaths=()=>libIndex?new Set(libIndex.files.map(f=>f.path)):null; // null: the file list couldn't be read, so every path is accepted
/** The import box. fixed: {carousel} locks it to one carousel's slides (used under Carousels). */
function importBox(type,{fixed=null,done=null,text=""}={}){
  const D=Store.draft, t=impType(type), box=h("div",{class:"imp-box"});
  const file=h("input",{type:"file",accept:".md,.markdown,.txt,text/markdown,text/plain",class:"imp-file","aria-label":"Markdown file"});
  const paste=h("textarea",{rows:8,class:"imp-paste",placeholder:"Or paste the Markdown here","aria-label":"Paste Markdown",spellcheck:"false"});
  const prev=h("div",{class:"imp-prev"}), result=h("div",{class:"imp-result"});
  const mode=h("select",{"aria-label":"How to import",class:"imp-mode"}); t.modes.forEach(([v,l])=>mode.append(h("option",{value:v,text:l})));
  const go=h("button",{class:"btn primary sm",type:"button",disabled:true,html:IC.up+"<span>Import</span>"});
  /* where it goes: a carousel for slides, a page for loose sections */
  let target=null;
  if (t.needs==="carousel" && !fixed){ const cars=D.pages.flatMap(p=>(p.sections||[]).filter(s=>s.type==="heroCarousel").map(s=>[s.id,(plain(p.title)||p.id)+" · "+secTitle(s)]));
    target=h("select",{"aria-label":"Carousel",class:"imp-mode"}); cars.forEach(([v,l])=>target.append(h("option",{value:v,text:"Add to: "+l}))); if (IMP.carousel&&cars.some(c=>c[0]===IMP.carousel)) target.value=IMP.carousel; }
  if (t.needs==="page"){ target=h("select",{"aria-label":"Page for loose sections",class:"imp-mode"}); D.pages.forEach(p=>target.append(h("option",{value:p.id,text:"Loose sections go to: "+(plain(p.title)||p.id)})));
    target.value=IMP.page&&D.pages.some(p=>p.id===IMP.page)?IMP.page:(Admin.sel.pages||D.site.homePage); }
  const opts=()=>({ mode:mode.value, knownPaths:knownPaths(), targetCarousel:fixed?fixed.carousel:(target&&t.needs==="carousel"?target.value:null), targetPage:target&&t.needs==="page"?target.value:null });
  const run=(cfg,text)=>t.key==="icons"?buildIcons(cfg,text,opts(),sanitizeSvg):t.build(cfg,text,opts());
  let last=null;
  const show=()=>{ const text=paste.value; prev.textContent=""; result.textContent="";
    if (!text.trim()){ go.disabled=true; go.lastChild.textContent="Import"; return; }
    const copy=clone(D), r=run(copy,text); last=r;
    r.warnings.forEach(w=>prev.append(h("p",{class:"imp-warn",text:w})));
    r.records.forEach(x=>{
      let thumb=null;
      if (x.swatches) thumb=h("div",{class:"imp-thumb imp-sw"},...x.swatches.slice(0,6).map(c=>h("i",{style:"background:"+c})));
      else if (x.svg) thumb=h("div",{class:"imp-thumb imp-svg",html:sanitizeSvg(x.svg)});
      else if (x.image!==undefined){ const n=x.image?mediaNode(copy,x.image,{w:240,hh:180}):null; thumb=h("div",{class:"imp-thumb"},n||h("span",{text:x.image?"New":"None"})); }
      prev.append(h("div",{class:"imp-row"+(x.sub?" sub":"")+(thumb?"":" no-thumb")},thumb,h("div",{class:"imp-txt"},
        h("small",{class:"mono",text:x.meta||""}),h("b",{text:x.title}),x.text?h("span",{class:"sub",text:String(x.text).slice(0,220)}):null,
        x.chips&&x.chips.length?h("div",{class:"imp-flow"},...x.chips.slice(0,12).map(c=>h("span",{class:"chip b",text:String(c)}))):null,
        ...(x.warnings||[]).map(w=>h("span",{class:"imp-warn",text:w})))));
    });
    const ok=r.records.length&&r.summary;
    go.disabled=!ok; go.lastChild.textContent=ok?"Import: "+r.summary:"Import";
    if (ok) prev.prepend(h("p",{class:"imp-sum",text:"Preview: "+r.summary+". Nothing changes until you press Import."})); };
  file.addEventListener("change",async()=>{ const f=file.files&&file.files[0]; if (!f) return; if (f.size>2e6){ prev.textContent="That file is too large. Split it into smaller files."; return; } paste.value=await f.text(); show(); });
  let tm=0; paste.addEventListener("input",()=>{ clearTimeout(tm); tm=setTimeout(show,250); });
  mode.addEventListener("change",show); if (target) target.addEventListener("change",()=>{ if (t.needs==="carousel") IMP.carousel=target.value; else IMP.page=target.value; show(); });
  go.addEventListener("click",()=>{ if (!last||!last.records.length) return;
    const doIt=()=>{ if (HIST) HIST.commit(); const before=new Set(D.pages.map(p=>p.id)), r=run(D,paste.value); touch({theme:t.key==="colours"}); if (HIST) HIST.commit(); const newPage=D.pages.find(p=>!before.has(p.id));
      toast("Imported: "+(r.summary||"nothing")+".");
      if (done) { done(); return; }
      paste.value=""; file.value=""; prev.textContent=""; go.disabled=true; go.lastChild.textContent="Import";
      result.textContent=""; result.append(h("p",{class:"imp-sum",text:"Imported: "+r.summary+". It is in the draft; publish when you're happy with it."}),
        h("button",{class:"btn sm",type:"button",text:"Open "+((PANELS.find(p=>p[0]===IMP_GO[t.key])||[])[1]||"it"),onclick:()=>{ if (t.key==="pages"){ const pg=newPage?newPage.id:opts().targetPage; if (pg) Admin.sel.pages=pg; } openPanel(IMP_GO[t.key]); }}),h("button",{class:"btn sm",type:"button",text:"Undo",onclick:()=>stepHistory(-1)})); goSee(result); };
    if (mode.value==="replace"||(t.key==="pages"&&mode.value==="update")) confirmInline(go,mode.value==="replace"?"Replace all slides in this carousel?":"Replace the sections of pages with the same address?",doIt,"Replace"); else doIt(); });
  box.append(h("div",{class:"imp-head"},h("p",{class:"adm-intro",style:"margin:0",text:t.about}),h("a",{class:"btn sm",href:TPL(t.file),download:t.file,html:IC.down+"Download template"})),
    h("div",{class:"imp-in"},file,paste),prev,h("div",{class:"imp-go"},target,mode,go),result);
  if (text){ paste.value=text; show(); }
  if (!libIndex) syncLibrary(true).then(()=>{ if (paste.value.trim()) show(); });
  return box;
}
function panelImport(body){
  body.append(h("p",{class:"adm-intro",text:"One place for every text file. You see what will change before anything does, and only the draft changes: publish when you're happy."}));
  /* what this site and this role can bring in: Dorma X has no pages or articles of its own */
  const may=k=>{ const tab=kindTab(k); return tab?tabOk(tab):(!inSystem()||["library","icons"].includes(k)); };
  const grid=h("div",{class:"tpl-grid"}), slot=h("div",{class:"af-slot"});
  const mine=IMPORTERS.filter(t=>may(t.key)); if (!mine.some(t=>t.key===IMP.type)) IMP.type=mine[0].key;
  const jump=()=>setTimeout(()=>goSee(slot.querySelector(".imp-head")),120);
  const draw=(text="")=>{ grid.textContent="";
    mine.forEach(t=>grid.append(h("div",{class:"tpl"+(t.key===IMP.type?" on":"")},
      h("button",{type:"button",class:"tpl-pick","aria-pressed":String(t.key===IMP.type),onclick:()=>{ IMP.type=t.key; draw(); }},h("b",{text:t.label}),h("span",{text:t.about})),
      h("a",{class:"tpl-dl",href:TPL(t.file),download:t.file,title:"Download "+t.file,"aria-label":"Download the "+t.label+" template",html:IC.down+"<span>"+esc(t.file)+"</span>"}))));
    slot.textContent=""; slot.append(card(h("span",{class:"grow"},"Import "+impType(IMP.type).label.toLowerCase()),importBox(IMP.type,{text}))); };
  body.append(card("Any file",anyFileBox({may,here:(type,text)=>{ IMP.type=type; draw(text); jump(); }})),card("Templates",h("p",{class:"adm-intro",style:"margin:0",text:"Pick what to import, or download its template. Each template explains every line and shows a filled-in example; keep the notes at the top, they are skipped."}),grid,inSystem()?null:seeTab("Slides can also be imported inside a carousel, under","carousels","Carousels (pick it, then Import slides)")),slot);
  draw(); if (IMP.jump){ IMP.jump=false; jump(); }
}
/* A carousel is a section like the others (carouselfields.js): its slides, then the same folds, right on its page. */
function carouselFieldSets(){
  const M=Store.draft.motion;
  // Timing boxes show the global slide timing in grey, so an empty box says what it will use.
  const G=M.slideTiming||{}, withGlobal=f=>f[1]!=="timing"?f:[f[0],f[1],f[2],{...f[3],parts:f[3].parts.map(([k,d])=>[k,k==="duration"?(+M.slideDuration||7):(G[k]??d)])}];
  return carouselFolds(SECTION_TYPES.heroCarousel.fields.map(f=>f[0]==="slides"?[f[0],f[1],f[2],{...f[3],fields:f[3].fields.map(withGlobal)}]:withGlobal(f)));
}
/** Everything about one carousel: on its page (Pages → the section) and in My carousels, where the timeline shows the slides (noSlides).
    again: draws it anew and leaves it open. onName: its name or first title changed. top: more rows for the last fold. */
function carouselBody(s,{again,onName=()=>{},top=[],actions=[],noSlides=false}){
  const K=carouselFieldSets(), tree=s.source==="tree", deco=decoParts(s,{G:Store.draft.motion.deco,carousel:true});
  if (s.autoplay===undefined) s.autoplay=true;
  if (s.dotSize===undefined) s.dotSize=1; if (s.objSize===undefined) s.objSize=1; if (s.objPhones===undefined) s.objPhones=true; ["hallGates","hallDots","hallMirror"].forEach(k=>{ if (s[k]===undefined) s[k]=true; }); // the sliders start at the designed size
  const fold=(title,sum,...kids)=>h("details",{class:"sec-more"},h("summary",{},h("b",{text:title}),h("span",{text:" · "+sum})),...kids.filter(Boolean));
  /* a card made elsewhere (Slide ideas), as a fold */
  const asFold=(c,sum)=>c?fold(c.querySelector("h2").textContent,sum,...[...c.children].slice(1)):null;
  const source=fold("Where the slides come from",tree?"your services tree, one slide per service":"made here",fieldsFor(s,K.source,(v,k)=>{ if (k==="source") again(); }));
  if (tree) source.open=true;
  const slides=K.slides[0], own=(list,rest)=>list.length?list.join(", ")+" (own)":rest, REST={text:"colours, title, filter over the pictures, icons",cards:"button here, hide the buttons",logo:"picture beside the words, default pictures, a logo here"};
  const W=deco.words(), folds={ text:fold("Text and icons",own(W.text,REST.text),fieldsFor(s,K.text),deco.text), cards:fold("Cards and buttons",own(W.cards,REST.cards),deco.cards), logo:fold("Pictures",own(W.logo,REST.logo),fieldsFor(s,K.pictures),deco.logo) };
  deco.on(w=>Object.keys(folds).forEach(k=>{ folds[k].querySelector(":scope > summary > span").textContent=" · "+own(w[k],REST[k]); }));
  const set=h("div",{class:"sec-more-set"},...[
    fold("Words on the slides","where the text and the flow sit, which lines show",h("p",{class:"hint",text:"For every slide. Open a slide above to change only that one."}),fieldsFor(s,K.words)),
    folds.text,folds.cards,folds.logo,
    fold("Motion","how pictures change, steps, timing, sound",fieldsFor(s,K.motion),seeCarousels("Slide transition, slow zoom and seconds per slide")),
    fold("3D object","an object that moves with the slides and steps",fieldsFor(s,K.object)),
    fold("Layout","height, arrows, dots and counter",fieldsFor(s,K.layout)),
    fold("Name, link and category",(top.length?"name in the studio, ":"")+"default flow, category and auto pictures",...top,fieldsFor(s,K.link),smartBox(s,{kind:"carousel",open:true}))
  ].map(advFoot));
  return h("div",{class:"sec-body"},
    actions.length?h("div",{class:"sec-fill",style:"gap:8px;flex-wrap:wrap"},...actions):null,
    tree?source:serviceTop(s),
    noSlides?null:h("div",{},tree?h("p",{class:"hint",style:"margin:0 0 6px",text:"Not used while the slides come from your services tree. They are kept here."}):null,F(s,"slides",slides[1],"Slides · drag to reorder",slides[3],()=>onName())),
    asFold(slideIdeasCard(s,again),"ready suggestions from your services"),
    noSlides?null:h("details",{class:"sec-more"},h("summary",{},h("b",{text:"Import slides from Markdown"}),h("span",{text:" · from a file"})),importBox("slides",{fixed:{carousel:s.id},done:again})),
    tree?null:source,set);
}
/** Pop-ups → Every pop-up: the look and the opening and closing of every pop-up, in one card. */
function everyPopupCard(){
  const D=Store.draft; styleDefaults(D); const T=D.theme, M=D.motion;
  const fold=(title,...kids)=>h("details",{class:"adv ec-fold"},h("summary",{text:title}),...kids);
  return card(h("span",{class:"grow"},"Every pop-up"),
    h("p",{class:"adm-intro",style:"margin:0",text:"Set once for every pop-up. One pop-up can still use its own (its Look and Animation below)."}),
    fold("Look",fieldsFor(T.modals,[["width","number","Width in px",{min:420,step:20,theme:true}],["bg","color","Panel colour",{optional:true,placeholder:"Panels",globalLabel:"Use panels",fallback:()=>T.panel}],["bgAlpha","range","Panel strength (0 = see-through)",{min:0,max:1,step:.02,theme:true}],
        ["blur","range","Blur behind (px)",{min:0,max:16,step:1,adv:true}],["dim","range","Page brightness behind",{min:0,max:1,step:.05,adv:true}],["corners","toggle","Corner marks",{adv:true}],["scan","toggle","Scan lines",{adv:true}]]),
      seeTab("The pop-up title size is under","text","Design → Text and icons → Text"),ovHint("modalLook",{what:"their own look"})),
    fold("Opening and closing",modalAnimEditor(M,{global:true}),ovHint("modalAnim",{what:"their own opening or closing"})));
}
/** Step buttons (flows) → Every flow: the colours of flow buttons and how flows arrive, in one card. */
function everyFlowCard(){
  const D=Store.draft; styleDefaults(D); const T=D.theme, M=D.motion, cnt=styleCounts(D);
  const fold=(title,...kids)=>h("details",{class:"adv ec-fold"},h("summary",{text:title}),...kids);
  return card(h("span",{class:"grow"},"Every flow"),
    h("p",{class:"adm-intro",style:"margin:0",text:cnt.flows?`Set once for every flow. ${cnt.flows} of ${D.flows.length} flows use their own colours or animation.`:`Set once for every flow. All ${D.flows.length} flows follow these.`}),
    fieldsFor(M.deco=M.deco||{},[["flowLook","select","Look of every flow",{options:OPT.flowSiteLooks,wide:true,aka:["big flows","flows with pictures"],hint:"Big and moving works for the Circle, Vertical timeline, Step path and Tabs flows. Rows stay as they are, and a flow with its own look keeps it."}]],()=>{ touch(); $$(".adm .fields").forEach(g=>g.dispatchEvent(new Event("change"))); /* the big look's own settings show up below */ }),
    fold("Button colours",flowColorFields(T.flow,()=>touch({theme:true}),{global:true,noIcon:true}),ovHint("flowColours",{what:"their own flow colours"}),cnt.flows?resetFlows():null),
    fold("How flows arrive",flowAnimFields(M.flow),ovHint("flowAnim",{what:"their own animation"})));
}
/** Design → Carousels → Every carousel: colours on the pictures, the filter, movement and the timing of every slide, in one card. */
function everyCarouselCard(){
  const D=Store.draft; styleDefaults(D); const T=D.theme, M=D.motion; T.slide=T.slide&&typeof T.slide==="object"?T.slide:{};
  const fold=(title,...kids)=>h("details",{class:"adv ec-fold"},h("summary",{text:title}),...kids);
  return card(h("span",{class:"grow"},"Every carousel"),
    h("p",{class:"adm-intro",style:"margin:0",text:"Set once for the home carousel and every other carousel. A carousel or one slide can still use its own, on its page."}),
    fold("Movement and timing",fieldsFor(M,[["transition","select","Slide transition",{options:OPT.transition}],["slideDuration","number","Seconds per slide (any length)",{min:1,step:.5}],["kenBurns","toggle","Slow cinematic zoom"],["kbZoom","range","Zoom amount",{min:1,max:1.4,step:.01,adv:true}],["kbDuration","range","Zoom duration (s)",{min:4,max:24,step:1,adv:true}]]),
      F(M,"slideTiming","timing","Timing for every slide",{parts:[["eyebrow",.05],["title",0],["text",.5],["flow",1.5],["stagger",.2],["first",4],["step",5],["change",1.5]],hint:"Seconds from when each slide starts. A carousel or a slide can override any of these where you edit it."})),
    fold("Text colours on the pictures",h("p",{class:"hint",style:"margin:0",text:"Empty follows the site's colours (Design → Colours)."}),
      fieldsFor(T.slide,[["title","color","Titles",{optional:true,placeholder:"Headings",globalLabel:"Same as section titles",fallback:()=>hexOk(T.heading)?T.heading:T.fg}],
        ["text","color","Paragraph and small line",{optional:true,placeholder:"Site",globalLabel:"Use site",fallback:()=>T.fg}],
        ["accent","color","Accent (flow and glow)",{optional:true,placeholder:"Site",globalLabel:"Use site",fallback:()=>T.accent}]],()=>touch({theme:true})),
      ovHint("slides",{what:"their own carousel colours"})),
    fold("Filter over the pictures",h("p",{class:"hint",style:"margin:0",text:"A colour or gradient over the pictures. To give one slide its own filter, open the slide on its page, set \"This slide's colours and filter\" to Custom and pick a preset."}),
      carouselFilterFields(),ovHint("slides",{what:"their own carousel filter or colours"}),styleCounts(D).slides?resetSlides():null));
}
/** Design → Carousels: what every carousel shares. One carousel and its slides are edited on its page, like any section. */
function panelCarousels(body){
  const D=Store.draft;
  const all=D.pages.flatMap(p=>(p.sections||[]).filter(s=>s.type==="heroCarousel").map(s=>({s,p})));
  body.append(everyCarouselCard());
  body.append(card("Your carousels",h("p",{class:"adm-intro",style:"margin:0",text:all.length?"Each carousel is a section on its page. Open it there to change its slides and its own settings.":"No carousels yet. Add a Hero carousel section to a page under Pages."}),
    ...all.map(({s,p})=>h("div",{style:"display:flex;gap:10px;justify-content:space-between;align-items:center;flex-wrap:wrap"},h("span",{},h("b",{text:secTitle(s)}),h("span",{class:"hint",text:" · "+(plain(p.title)||p.id)+" · "+(s.source==="tree"?"from your services":(s.slides||[]).length+((s.slides||[]).length===1?" slide":" slides"))+(s.hidden?" · hidden":"")})),
      h("button",{class:"btn sm",type:"button",html:IC.edit+"Edit on its page",onclick:()=>goToSlot({panel:"pages",sel:p.id,section:s.id})})))));
  body.append(card("Where the pictures come from",
    h("label",{class:"toggle"},h("input",{type:"checkbox",checked:picLabelsOn(),onchange:e=>setPicLabels(e.target.checked)}),"Show each picture's category on the slides"),
    h("p",{class:"hint",style:"margin:0",text:"A yellow label on every slide with the picture's Library category, its name, and whether it is marked For the website. Hero carousels, 3D sliders and the news slider show it, in the previews and on the live site while you are signed in. Visitors never see it. It is remembered on this device only, so there is nothing to publish."})));
}
function panelPages(body){
  const D=Store.draft;
  body.append(h("p",{class:"adm-intro",text:"Each page is a stack of sections. Pick a layout, add sections and drag them into order. Preview → Full page shows the page you have selected."}),h("div",{class:"imp-links"},importLink("pages","Import pages and sections from a file")));
  body.append(h("div",{class:"mk-cta"},h("button",{class:"btn primary",type:"button",html:IC.plus+"<span>New page</span>",onclick:()=>openNewPage()}),
    h("span",{class:"hint",text:"Six ways in one window: one of the seven site styles, plan it with me, from a service, a ready-made starter, a Spotlight page, or Da Vinci."})));
  body.append(h("div",{class:"mk-cta"},h("button",{class:"btn",type:"button",html:IC.eye+"<span>Try something new</span>",onclick:()=>tryNew()}),h("button",{class:"btn sm",type:"button",text:"Open the Test page",onclick:()=>openTest()}),
    h("span",{class:"hint",text:"Pick any section or carousel and see it full screen, on your phone too, on a page only you see. Then put it on a page, save it for later, or throw it away."})));
  const several=pagesBulkButton(()=>openPanel("pages"));
  if (several) body.append(h("div",{class:"mk-cta"},several,h("span",{class:"hint",text:"Tick many pages to delete, duplicate, or put in or out of the menu in one go."})));
  const bulk=pagesBulkCard(()=>openPanel("pages")); if (bulk){ body.append(bulk); return; }
  if (!D.pages.some(p=>p.id===Admin.sel.pages)) Admin.sel.pages=(D.pages.find(p=>p.id===D.site.homePage)||D.pages[0]||{}).id; // Spotlight pages come first in the list, the home page is what opens
  masterDetail(body,{items:()=>[...D.pages.filter(isTest),...D.pages.filter(isSpot),...D.pages.filter(p=>!isSpot(p)&&!isTest(p))],group:p=>isTest(p)?"Only you see it":isSpot(p)?"Spotlight pages (temporary)":D.pages.some(p=>isSpot(p)||isTest(p))?"Pages of the site":"",selKey:"pages",label:p=>plain(p.title)||p.id,kind:p=>{ if (isTest(p)) return "To try new sections, never published"; if (isSpot(p)) return "Spotlight · "+spotWord(p); const hid=(p.sections||[]).filter(s=>s.hidden).length; return (p.id===D.site.homePage?"Home":(OPT.layouts.find(l=>l[0]===p.layout)||[])[1])+(hid?" · "+hid+" hidden":"")+(lookStatus(D,{kind:"page",page:p}).custom?" · custom look":""); },addLabel:"New page",
    onAdd:done=>{ askPage(D,"blank",done); },
    detail:(p,redrawList)=>{
      const slug=h("input",{type:"text",value:p.id,id:uid("f")}), slugHint=h("span",{class:"hint",text:"Used in the address after #. Lowercase letters, numbers and hyphens."});
      slug.addEventListener("change",()=>{ const v=slug.value.trim(); if (!idOk(v,D.pages,p)){ slugHint.textContent="That address is taken or not allowed."; slugHint.style.color="var(--bad)"; slug.value=p.id; return; }
        if (!setAddress(D,p,v)){ slug.value=p.id; return; }
        Admin.sel.pages=v; slugHint.style.color=""; slugHint.textContent="Address updated."; touch(); redrawList(); });
      const titleF=fieldsFor(p,[["title","text","Title",{rename:true}]],()=>redrawList());
      const meta=isSpot(p)?h("div",{class:"fields"}):fieldsFor(p,[["layout","select","Layout",{options:OPT.layouts}],["nav","toggle","Show in menu"],
        ["parent","page","Parent page in the breadcrumbs (optional, e.g. Home › Services › this page)"],["hideCrumbs","toggle","Hide the breadcrumbs on this page"],
        ["category","category","Category (its sections follow it; pictures set to Auto pick from it)",{hint:"Pages and content → Services and categories holds the list."}]],()=>redrawList());
      if (!isSpot(p)) meta.prepend(topOfPage(p));
      meta.prepend(h("div",{class:"field"},h("label",{for:slug.id,text:"Address"}),slug,slugHint));
      if (isTest(p)) return [card(h("span",{class:"grow"},"Test page"),h("p",{class:"adm-intro",style:"margin:0",text:"A page only you see. Visitors never get it, even after Publish. What you try sits here until you put it on a page, save it for later or throw it away. It wears the look of your home page."}),
          h("div",{class:"row-btns",style:"display:flex;gap:8px;flex-wrap:wrap"},h("button",{class:"btn primary",type:"button",html:IC.eye+"See it full screen",onclick:()=>openTest()}),h("button",{class:"btn sm",type:"button",html:IC.plus+"Try something new",onclick:()=>tryNew()}))),
        card(h("span",{class:"grow"},"What you are trying · Move sends one to a page"),...(sx=>[sx.visBar,sx.el])(sectionsEditor(p.sections,{onVis:()=>redrawList(),host:"page:"+p.id})))];
      const sx=sectionsEditor(p.sections,{onVis:()=>redrawList(),host:"page:"+p.id}), visBar=sx.visBar, secs=sx.el;
      /* The page's own look sits in one closed card under the sections; its parts fold inside it. */
      const fold=(title,...kids)=>h("details",{},h("summary",{},title),...kids);
      const st=lookStatus(D,{kind:"page",page:p});
      const lookCard=card(h("span",{class:"grow"},"This page's look"),lookBadge({kind:"page",page:p},{onChange:()=>openPanel("pages")}),pageLookButtons(p,()=>openPanel("pages")),siteColoursButton({kind:"page",page:p},()=>openPanel("pages")),
        h("details",{class:"pl-look"},h("summary",{},h("span",{class:"pl-look-sum",text:(st.custom?"Uses its own: "+st.words.join(", "):"Follows the site style")+" · open to change this page's theme, rhythm, cards, text and header"})),
          fold("Page theme (look, motion and background in one press)",...pageThemeCard(p,(t,...kids)=>kids,()=>openPanel("pages"))),
          fold("Page rhythm",h("p",{class:"adm-intro",style:"margin:0",text:"How the sections of this page follow each other, so a long page does not look like the same box repeated. A section with its own background, spacing or layout keeps it; heroes, banners, photos and videos are left alone. Heading beside the content works from 1100px wide."}),fieldsFor(p,[["rhythm","select","Rhythm",{options:RHYTHMS}]],()=>{ if (!p.rhythm) delete p.rhythm; touch({theme:true}); })),
          fold("Cards on this page",h("p",{class:"adm-intro",style:"margin:0",text:"Surface, corners and padding for every card on this page. A section can still choose its own."}),pageCardLook(p,D.motion&&D.motion.deco,()=>touch({theme:true}))),
          fold("Text and icons on this page",lookLine({kind:"page",page:p},"Badge on the page: Site style when this page and all its sections follow Design."),globalOrCustom(p,"text",{what:"site default text and icons (Design → Colours, and Text and icons)",flag:"custom",body:()=>[h("p",{class:"hint",style:"margin:0",text:"Headings, small lines, paragraph text and icons on this page. Empty values follow the site default. A section can still use its own (Text and icons)."}),textLookFields(p.text),scaleBadge(p,"page")]})),
          fold("Header on this page",globalOrCustom(p,"header",{what:"site default header colours",flag:"custom",body:()=>[headerFields(p.header,{optional:true})]}))));
      return [
        card(h("span",{class:"grow"},"Page"),titleF,
          h("details",{class:"pl-look"},h("summary",{},isSpot(p)?"Address":"Address, menu, breadcrumbs, top of the page and category"),meta)),
        isSpot(p)?spotCard(p,redrawList):null,
        card(h("span",{class:"grow"},"Sections · ＋ to add anywhere, drag or Move to reorder"),importLink("pages","Import sections"),sx.newer,visBar,secs),
        lookCard,
        fillCard("page",p,()=>openPanel("pages"),card),
        pageWideCard("page",p,()=>openPanel("pages")),
        pageOpensCard("page",p),
        p.id===D.site.homePage?h("p",{class:"adm-intro",text:"This is the home page, so it can't be deleted. Pick another home page under Site basics first."}):
          h("div",{class:"row-btns",style:"display:flex;gap:8px;flex-wrap:wrap"},h("button",{class:"btn sm",type:"button",text:"Replace with another…",title:"Send every button that opens this page to another page or pop-up, then delete this one",onclick:()=>openReplace("page",p.id)}),h("button",{class:"btn danger sm",type:"button",text:"Delete page",onclick:e=>confirmInline(e.currentTarget,"Delete this page?",()=>{ D.pages.splice(D.pages.indexOf(p),1); touch(); openPanel("pages"); })}))
      ];
    }});
}

/* ================= LIBRARY =================
   Three sources share one list (Store.draft.media):
   - files committed to public/library/<category>/ on GitHub (item.path), found through library/index.json
   - quick uploads to Supabase Storage (item.url)
   - generated scenes and articles written in the studio */
IC.writing='<svg viewBox="0 0 24 24"><path d="M4 20h4L18.5 9.5l-4-4L4 16z"/><path d="M18 3l.8 1.7L20.5 5.5l-1.7.8L18 8l-.8-1.7L15.5 5.5l1.7-.8z"/></svg>';
IC.hosting='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.6 5.7 3.6 9s-1.1 6.3-3.6 9c-2.5-2.7-3.6-5.7-3.6-9S9.5 5.7 12 3z"/></svg>';
IC.blocks='<svg viewBox="0 0 24 24"><path d="M12 3 3 7.5 12 12l9-4.5z"/><path d="M3 12l9 4.5 9-4.5M3 16.5 12 21l9-4.5"/></svg>';
IC.edit='<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';
IC.link='<svg viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L12 5.6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/></svg>';
IC.check='<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 3 3 5-6"/></svg>';
const LIB={ editCats:false, cat:"", kind:"", q:"", hidden:false, social:false, use:"", mark:"", div:"", sort:"newest", dupes:false, selecting:false, sel:new Set(), page:0, all:false, sig:"" };
const LIB_PAGE=48; // library cards per page
const NEWCAT={ id:"" }; // category for new uploads, articles and scenes, chosen in the Library
let libIndex=null;
const prettyName=p=>p.split("/").pop().replace(/\.[^.]+$/,"").replace(/[-_]+/g," ").replace(/\s+/g," ").trim().replace(/^./,c=>c.toUpperCase());
const slugify=s=>String(plain(s)||"").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/&/g," and ").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
const ghUpload=cat=>`${REPO_URL}/upload/${REPO_BRANCH}/public/library/${encodeURIComponent(cat)}`;
const ghNewFolder=cat=>`${REPO_URL}/new/${REPO_BRANCH}/public/library/${encodeURIComponent(cat)}?filename=.gitkeep`;
const ghFile=path=>`${REPO_URL}/blob/${REPO_BRANCH}/public/library/${path.split("/").map(encodeURIComponent).join("/")}`;
const libMissing=m=>!!(m.path&&!readyModel(m.path)&&libIndex&&!libIndex.files.some(f=>f.path===m.path));

/* Adds files and folders found on GitHub that the library doesn't know yet. Returns how many were added. */
async function syncLibrary(quiet){
  const D=Store.draft;
  // public/library/ on GitHub is Dorma's own library: other sites keep only their own categories and pictures
  if (Store.siteId){ libIndex={folders:[],files:[]}; if (!quiet) toast("This site has its own Library. GitHub folders belong to Dorma."); return 0; }
  try { const r=await fetch(LIBRARY_BASE+"index.json",{cache:"no-store"}); if (!r.ok) throw new Error(String(r.status)); libIndex=await r.json(); }
  catch(e){ if (!quiet) toast("Couldn't read the library list from the site."); return 0; }
  let files=0;
  // A folder removed as a category in the studio stays removed; its new files go where its items were moved
  (libIndex.folders||[]).forEach(f=>{ if (/^[a-z0-9][a-z0-9-]{0,40}$/.test(f) && folderWanted(D,f) && !D.categories.some(c=>c.id===f)) D.categories.push({id:f,label:f===MODELS_CATEGORY?MODELS_LABEL:prettyName(f)}); });
  const ignore=new Set(Array.isArray(D.libIgnore)?D.libIgnore:[]);
  (libIndex.files||[]).forEach(f=>{ if (!libPathOk(f.path) || ignore.has(f.path) || D.media.some(m=>m.path===f.path||m.fromPath===f.path)) return;
    const ready=readyModel(f.path); if (ready){ D.media.push(readyItem(ready,uid("m"),ensureCategory(D,folderCategory(D,f.category,f.kind)),f.modified)); files++; return; } // the ready 3D models come with their names and surfaces
    D.media.push({id:uid("m"),label:prettyName(f.path),kind:f.kind,path:f.path,category:ensureCategory(D,f.category?folderCategory(D,f.category,f.kind):defaultCategory({kind:f.kind})),tags:[],alt:"",summary:"",link:"",cover:"",bytes:+f.size||undefined,added:f.modified||undefined}); files++; });
  if (files){ scheduleSave(); toast(files===1?"1 new file from GitHub added to the library":files+" new files from GitHub added to the library"); }
  else if (!quiet) toast("The library is up to date with GitHub.");
  return files;
}
/** Library items that match. Social's own files (videos, post pictures, carousels) stay out unless social is on
    or the category being looked at (look, else cat) is the social category. */
function libFilter(list,{kinds,cat,q,hidden,social=false,look,cfg=Store.draft}){
  const qq=(q||"").trim().toLowerCase();
  return withoutSocial(cfg,list,{show:social,cat:look===undefined?cat:look}).filter(m=>(!kinds||kinds.includes(m.kind))&&(!cat||inCategory(cfg,m.category,cat))&&(hidden||!m.hidden)
    &&(!qq||[m.label,m.alt,m.summary,m.path,...(m.tags||[])].join(" ").toLowerCase().includes(qq)));
}
function categorySelect(value,onChange,{cfg=Store.draft,allLabel="All categories",style="",required=false,placeholder="Choose a category…",services=false}={}){
  const s=h("select",{"aria-label":"Category",style});
  if (!required) s.append(h("option",{value:"",text:allLabel}));
  else if (!value) s.append(h("option",{value:"",text:placeholder,disabled:true,selected:true}));
  shownCategories(cfg,value).filter(c=>!services||isServiceCat(cfg,c.id)).forEach(c=>{ const o=h("option",{value:c.id,text:levelMark(cfg,c)+plain(c.label)+(c.hidden?" (hidden)":"")}); if (c.id===value) o.selected=true; s.append(o); });
  s.addEventListener("change",()=>onChange(s.value)); return s;
}
const DOC_ICON='<svg viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/></svg>';
const AUDIO_TYPES={ mp3:"audio/mpeg", m4a:"audio/mp4", aac:"audio/aac", wav:"audio/wav", ogg:"audio/ogg", oga:"audio/ogg", weba:"audio/webm" };
const isAudioFile=f=>/^audio\//.test(f.type||"")||/\.(mp3|m4a|aac|wav|ogg|oga|weba)$/i.test(f.name||"");
const MUSIC_ICON='<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';
const MODEL_ICON='<svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/></svg>';
function docThumb(m){ const D=Store.draft; if (m.kind==="model"&&modelThumb(m)) return h("span",{class:"doc-thumb is-model has-pic"},h("img",{src:modelThumb(m),alt:"",loading:"lazy",decoding:"async"})); if (m.kind==="model") return h("span",{class:"doc-thumb is-model",html:MODEL_ICON},h("b",{text:"3D"})); if (m.kind==="audio") return h("span",{class:"doc-thumb is-audio",html:MUSIC_ICON},h("b",{text:"Music"})); if (m.cover){ const n=mediaNode(D,m.cover,{w:240,hh:180}); if (n) return n; } return h("span",{class:"doc-thumb"+(m.kind==="pdf"?" is-pdf":""),html:DOC_ICON},m.kind==="pdf"?h("b",{text:"PDF"}):null); }
const isDoc=m=>!!m&&(m.kind==="article"||m.kind==="pdf"||m.kind==="audio"||m.kind==="model");
/* Type badge on every Library and picker thumbnail: picture, video (with its length), music (with its length), PDF, article, scene. */
const KIND_ICON={
  image:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-9 8"/></svg>',
  video:'<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
  audio:MUSIC_ICON, model:MODEL_ICON, doc:DOC_ICON, pdf:DOC_ICON, article:DOC_ICON,
  scene:'<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg>' };
const DUR_WAIT=[], DUR_TRIED=new Set(); let durBusy=0; // tried once per visit, even when the file can't say
/** Reads a video's or song's length from the file once (only the header is fetched), keeps it on the item and fills every badge for it. */
function probeDuration(m){ if (!needsDuration(m)||DUR_TRIED.has(m.id)) return; const u=mediaUrl(m); if (!u) return; DUR_TRIED.add(m.id); DUR_WAIT.push(m); nextProbe(); }
function nextProbe(){ if (durBusy>=3||!DUR_WAIT.length) return; const m=DUR_WAIT.shift(); durBusy++;
  const el=document.createElement(m.kind==="audio"?"audio":"video"); el.preload="metadata"; el.muted=true;
  const done=()=>{ durBusy--; el.removeAttribute("src"); el.load(); nextProbe(); };
  const t=setTimeout(done,15000);
  el.addEventListener("loadedmetadata",()=>{ clearTimeout(t); const d=el.duration; if (isFinite(d)&&d>0){ m.duration=Math.round(d*10)/10; document.querySelectorAll('.kind-badge[data-mid="'+CSS.escape(m.id)+'"] b').forEach(b=>{ b.textContent=fmtDuration(m.duration); b.hidden=false; }); } done(); },{once:true});
  el.addEventListener("error",()=>{ clearTimeout(t); done(); },{once:true});
  el.src=mediaUrl(m); }
function kindBadge(m){ const b=badgeFor(m); if (!b) return null; probeDuration(m);
  return h("i",{class:"kind-badge k-"+b.kind,"data-mid":m.id,title:b.title,"aria-label":b.title},h("i",{class:"kb-ic","aria-hidden":"true",html:KIND_ICON[b.icon]||""}),h("b",{text:b.text,hidden:!b.text})); }
/** Uploads a PDF as it is (PDFs are not optimized) to Supabase Storage. Returns {id,url,pages} or null after a toast.
    name is the readable part of its address; Library PDFs use their title, financial PDFs a hard-to-guess name. */
async function uploadPdfFile(f,name){
  const api=assetsApi||media(); if (!api){ toast("Sign in online to upload PDFs."); return null; }
  if (f.size>PDF_MAX_BYTES){ toast(f.name+" is "+fmtBytes(f.size)+", over the 25 MB limit. Make it smaller first (in Acrobat or Preview: Export as a reduced-size PDF), or link to it instead."); return null; }
  let pages=0; try { pages=pdfPages(await f.arrayBuffer()); } catch { /* unreadable: no page count */ }
  if (!pages && !/\.pdf$/i.test(f.name)){ toast(f.name+" doesn't look like a PDF."); return null; }
  toast("Uploading "+f.name+" ("+fmtBytes(f.size)+")"+(f.size>PDF_BIG_BYTES?". It's large: clients on phones wait for it, so a smaller copy is better.":""));
  const file=f.type==="application/pdf"&&/\.pdf$/i.test(f.name)?f:new File([f],(f.name.replace(/\.pdf$/i,"")||"document")+".pdf",{type:"application/pdf"});
  try { const r=await api.upload(file,name); toast("Uploaded "+f.name+(pages?" · "+pages+(pages===1?" page":" pages"):"")); return {...r,pages}; }
  catch(e){ const msg=e&&e.message||"";
    toast(/mime|type.*not.*(allowed|supported)/i.test(msg)?"PDF uploads aren't switched on in storage yet. They start working once this update is live (it adds PDFs to the storage settings).":"Upload failed: "+(msg||"try again")); return null; }
}

/** Optimizes and uploads pictures (and, when asked, videos and Lottie animations) straight into the Library (draft)
    from another tool: a price offer's items, a mockup, or any picker's "Upload from this device".
    opts.category picks the category (else the Library's "new items" one, else the first); opts.kinds the kinds taken.
    Store.upload names each file from its label (SEO slug), and each site has its own storage folder. Returns the new library items. */
async function uploadImagesToLibrary(files,opts={}){
  const D=Store.draft, api=assetsApi||media(); if (!api){ toast("Sign in online to upload pictures."); return []; }
  const kinds=opts.kinds||["image"];
  const cat=uploadCategory({slotCat:opts.category||"",newCat:NEWCAT.id,categories:D.categories});
  const out=[];
  for (const f of files){ const kind=kinds.includes("model")&&await isModelFile(f)?"model":uploadKind(f,kinds);
    if (!kind){ toast(f.name+(kinds.includes("model")&&!kinds.includes("image")?" "+(libraryRefuses(f)||"isn't a 3D model. Pick a .glb file."):kinds.includes("video")?" isn't a picture or a video this place can show.":" isn't a picture.")); continue; }
    try { const label=prettyName(f.name); let m=null;
      if (kind==="model"){ m=await uploadModel(f,cat); if (!m) continue; }
      else if (kind==="lottie"){
        if (f.size>MAX_UPLOAD_BYTES){ toast(f.name+" is over the 25 MB limit."); continue; }
        let j=null; try { j=JSON.parse(await f.text()); } catch { /* not JSON */ }
        if (!looksLottie(j)){ toast(f.name+" is not a Lottie animation. On LottieFiles, download the \"Lottie JSON\" file."); continue; }
        toast("Uploading "+f.name); const r=await api.upload(new File([f],f.name,{type:"application/json"}),label);
        m={id:uid("m"),label,kind:"lottie",assetId:r.id,url:r.url,category:cat,tags:[],alt:"",bytes:f.size,w:+j.w||0,h:+j.h||0,duration:Math.round(((+j.op||0)-(+j.ip||0))/(+j.fr||30)*10)/10,added:new Date().toISOString()};
      } else if (kind==="video"){
        if (f.size>MAX_UPLOAD_BYTES){ toast(f.name+" is "+fmtBytes(f.size)+", over the 25 MB limit. Make the clip shorter or compress it first (HandBrake is free)."); continue; }
        const v=videoUploadType(f), file=v.type===f.type&&v.name===f.name?f:new File([f],v.name,{type:v.type});
        toast("Uploading "+f.name+" ("+fmtBytes(f.size)+")"); const r=await api.upload(file,label);
        m={id:uid("m"),label,kind:"video",assetId:r.id,url:r.url,category:cat,tags:[],alt:"",bytes:f.size,added:new Date().toISOString()};
      } else {
        toast((opts.keepOriginal?"Uploading ":"Optimizing ")+f.name); const o=await optimizeImage(f,D.uploads,{keepOriginal:!!opts.keepOriginal});
        if (o.file.size>MAX_UPLOAD_BYTES){ toast(f.name+" is over the 25 MB limit."); continue; }
        const r=await api.upload(o.file,label);
        m={id:uid("m"),label,kind:"image",assetId:r.id,url:r.url,category:cat,tags:[],alt:"",bytes:o.file.size,added:new Date().toISOString()};
        if (o.changed) m.origBytes=o.before; if (o.width){ m.w=o.width; m.h=o.height; }
      }
      D.media.push(m); out.push(m); scheduleSave(); updateTop(); toast("Uploaded "+f.name+" to the Library ("+(plain(categoryLabel(D,cat))||"no category")+")");
    } catch(e){ toast("Upload failed: "+(e&&e.message||"try a smaller file")); } }
  return out;
}
/** A 3D model (.glb, for the "3D object on scroll" section) goes up as it is, after a check that the site can open it. */
async function uploadModel(f,cat){
  if (!isModelName(f.name)) f=new File([f],(f.name||"model").replace(/\.[^.]*$/,"")+".glb");
  if (f.size>MAX_UPLOAD_BYTES){ toast(f.name+" is "+fmtBytes(f.size)+", over the 25 MB limit. Ask for a lighter version of the model."); return null; }
  const buf=await f.arrayBuffer(), bad=glbIssue(buf); if (bad){ toast(f.name+" "+bad); return null; }
  toast("Uploading "+f.name+(f.size>5*1024*1024?" ("+fmtBytes(f.size)+": visitors on phones will wait for it, so a lighter one is better)":""));
  const r=await (assetsApi||media()).upload(new File([f],f.name,{type:"model/gltf-binary"}),prettyName(f.name));
  const m={id:uid("m"),label:prettyName(f.name),kind:"model",assetId:r.id,url:r.url,category:cat,tags:[],bytes:f.size,parts:modelParts(buf),added:new Date().toISOString()};
  /* a still picture of it for its tile and for visitors without 3D (it can be taken again in the Library) */
  try { const p=await (assetsApi||media()).upload(shotFile(await modelShot(Store.draft,m),m.label+" 3d"),m.label+" 3d"); m.thumb=p.url; m.thumbId=p.id; } catch(e){ console.warn("No picture of the model",e); }
  return m;
}
const shotFile=(b,name)=>new File([b],slugify(name)+(b.type==="image/png"?".png":".webp"),{type:b.type});
/** "Upload from this device" button: opens the phone's photo library / camera or the computer's files, uploads into
    the Library and hands the new items back (onDone). getCategory is read at press time so a nearby category choice counts. */
function deviceUploadButton({ kinds=["image"], multi=false, getCategory=()=>"", onDone, label="Upload from this device", cls="btn sm" }={}){
  const input=h("input",{type:"file",accept:uploadAccept(kinds,coarse())||null,multiple:multi,hidden:true,"aria-hidden":"true",tabindex:"-1"});
  const btn=h("button",{class:cls+" up-device",type:"button",html:IC.up+label,title:"Pick "+(multi?"one or more files":"a file")+" from this phone or computer. "+(multi?"They go":"It goes")+" into the Library"+(kinds.includes("image")?" (pictures optimized first)":"")+" and straight in here."});
  btn.addEventListener("click",()=>{ if (!(assetsApi||media())){ toast("Sign in online to upload from this device."); return; } input.click(); });
  input.addEventListener("change",async()=>{ const files=[...input.files]; input.value=""; if (!files.length) return;
    btn.disabled=true; btn.classList.add("busy");
    try { const added=await uploadImagesToLibrary(files,{kinds,category:getCategory()}); if (added.length) onDone(added); }
    finally { btn.disabled=false; btn.classList.remove("busy"); } });
  return h("span",{class:"up-device-wrap"},btn,input);
}

const PDF_READ=new Set(); // PDFs whose page count was looked up this visit
function panelMedia(body){
  const D=Store.draft; D.libIgnore=Array.isArray(D.libIgnore)?D.libIgnore:[];
  /* PDFs added on GitHub before PDFs had their own type came in as articles: they are PDFs */
  let moved=0; D.media.forEach(m=>{ if (m&&m.kind==="article"&&m.path&&/\.pdf$/i.test(m.path)){ m.kind="pdf"; moved++; } }); if (moved) scheduleSave();
  LIB.sort="newest"; LIB.dupes=false; // every open starts newest first; other sorts stay one click away
  body.append(h("p",{class:"adm-intro",text:"Every image, video, background and article in one place, sorted into categories. Drag pictures onto a category to move them, tick several to move, hide or delete them together, and sort by size to find duplicates. Anything here can be picked wherever the studio asks for an image."}));
  if (!inSystem()){ const G=(styleDefaults(D),D.motion.deco);
    body.append(card("Pictures for the website",h("p",{class:"adm-intro",style:"margin:0",text:"In the Library, mark the pictures and videos that are approved for the site (open one → For the website, or tick several → For the website). \"Marked first\" only guides the automatic ones (Auto pictures, service covers and pop-ups, Build from a category, slides import), and uses a whole category when none of it is marked. \"Only marked, never others\" also covers pictures you picked by hand on pages, pop-ups and flows: an unmarked one is swapped for a marked one from its category, or the place is left empty. Your picks stay saved. Client logos you added by hand and News article covers always show. Site care → Health check lists every picture this affects."}),
      fieldsFor(G,[["picsMarked","select","Pictures the site may use",{options:OPT.picsMarked,aka:["only marked pictures","website approved pictures","for the website only"]}]]))); }
  /* Every new item needs a category: uploads, links, articles and scenes go into the one chosen here (the GitHub folder decides for GitHub files). */
  const newCat=h("span",{class:"cat-new"});
  const drawNewCat=()=>{ newCat.textContent=""; const sel=categorySelect(NEWCAT.id,v=>{ NEWCAT.id=v; },{required:true}); sel.setAttribute("aria-label","Category for new items"); newCat.append(h("span",{class:"mono",text:"New items go into"}),sel); };
  if (!NEWCAT.id || !D.categories.some(c=>c.id===NEWCAT.id)) NEWCAT.id=uploadCategory({categories:D.categories}); // nothing chosen: Unclassified
  const needCat=()=>{ if (NEWCAT.id && D.categories.some(c=>c.id===NEWCAT.id)) return NEWCAT.id; toast("Choose a category for the new item first."); const s=$("select",newCat); if (s){ s.focus(); s.classList.add("need"); setTimeout(()=>s.classList.toggle("need",false),1600); } return ""; };
  const up=h("input",{type:"file",accept:modelAccept(LIBRARY_ACCEPT,coarse())||null,multiple:true,hidden:true});
  up.addEventListener("change",async()=>{ const cat=needCat(); if (!cat){ up.value=""; return; }
    const files=[...up.files]; up.value=""; const keep=UPL.original; UPL.original=false; const results=[];
    for (const f of files){ try {
      if (isAudioFile(f)){ const m=await uploadAudio(f,cat); if (m){ D.media.push(m); Admin.sel.media=m.id; touch(); draw(); } results.push(m?{name:f.name,o:{file:f,after:f.size,before:f.size}}:{name:f.name,error:"not uploaded"}); continue; }
      if (await isModelFile(f)){ const m=await uploadModel(f,cat); if (m){ D.media.push(m); Admin.sel.media=m.id; touch(); draw(); } results.push(m?{name:f.name,o:{file:f,after:f.size,before:f.size}}:{name:f.name,error:"not uploaded"}); continue; }
      if (isLottieName(f.name)){ const m=await uploadLottie(f,cat); if (m){ D.media.push(m); Admin.sel.media=m.id; touch(); draw(); } results.push(m?{name:f.name,o:{file:f,after:f.size,before:f.size}}:{name:f.name,error:"not a Lottie animation"}); continue; }
      { const no=libraryRefuses(f); if (no){ toast(f.name+" "+no); results.push({name:f.name,error:"not uploaded"}); continue; } }
      if (/\.pdf$/i.test(f.name)||f.type==="application/pdf"){ const m=await uploadPdf(f,cat); if (m){ D.media.push(m); Admin.sel.media=m.id; touch(); draw(); } results.push(m?{name:f.name,o:{file:f,after:f.size,before:f.size}}:{name:f.name,error:"not uploaded"}); continue; }
      toast((keep?"Uploading ":"Optimizing ")+f.name);
      const o=await optimizeImage(f,D.uploads,{keepOriginal:keep});
      if (o.file.size>MAX_UPLOAD_BYTES){ toast(f.name+" is "+fmtBytes(o.file.size)+", over the 25 MB limit."+(f.type.startsWith("video")?" Compress the video first (HandBrake is free).":"")); results.push({name:f.name,o,error:"over 25 MB"}); continue; }
      toast("Uploading "+o.file.name+(o.changed?" ("+fmtBytes(o.before)+" → "+fmtBytes(o.after)+")":""));
      const label=prettyName(f.name), r=await assetsApi.upload(o.file,label);
      const m={id:uid("m"),label,kind:f.type.startsWith("video")?"video":"image",assetId:r.id,url:r.url,category:cat,tags:[],alt:"",bytes:o.file.size,added:new Date().toISOString()};
      if (o.changed) m.origBytes=o.before; if (o.width){ m.w=o.width; m.h=o.height; }
      D.media.push(m); Admin.sel.media=m.id; results.push({name:f.name,o}); touch(); draw();
      toast(o.changed?"Uploaded "+f.name+": "+fmtBytes(o.before)+" → "+fmtBytes(o.after)+" ("+savedPct(o)+" smaller)":"Uploaded "+f.name+" ("+fmtBytes(o.after)+(o.note?", "+o.note:"")+")");
    } catch(e){ results.push({name:f.name,error:e&&e.message||"failed"}); toast("Upload failed: "+(e&&e.message||"try a smaller file")); } }
    UPL.last=results; draw(); });
  const linkSlot=h("div");
  /* Music uploads as it is, for the Video maker's background music (Social › Video maker) */
  async function uploadAudio(f,cat){
    if (f.size>MAX_UPLOAD_BYTES){ toast(f.name+" is "+fmtBytes(f.size)+", over the 25 MB limit."); return null; }
    toast("Uploading "+f.name);
    const file=f.type?f:new File([f],f.name,{type:AUDIO_TYPES[(f.name.split(".").pop()||"").toLowerCase()]||"audio/mpeg"});
    const r=await assetsApi.upload(file,prettyName(f.name));
    return {id:uid("m"),label:prettyName(f.name),kind:"audio",assetId:r.id,url:r.url,category:cat,tags:[],bytes:f.size,added:new Date().toISOString()};
  }
  /* Lottie animations (.json from LottieFiles or After Effects) upload as they are, after a check that the file really is one */
  async function uploadLottie(f,cat){
    if (f.size>MAX_UPLOAD_BYTES){ toast(f.name+" is "+fmtBytes(f.size)+", over the 25 MB limit."); return null; }
    let j=null; try { j=JSON.parse(await f.text()); } catch { /* not JSON */ }
    if (!looksLottie(j)){ toast(f.name+" is not a Lottie animation. On LottieFiles, download the \"Lottie JSON\" file."); return null; }
    toast("Uploading "+f.name);
    const r=await assetsApi.upload(new File([f],f.name,{type:"application/json"}),prettyName(f.name));
    return {id:uid("m"),label:prettyName(f.name),kind:"lottie",assetId:r.id,url:r.url,category:cat,tags:[],alt:"",bytes:f.size,w:+j.w||0,h:+j.h||0,duration:Math.round(((+j.op||0)-(+j.ip||0))/(+j.fr||30)*10)/10,added:new Date().toISOString()};
  }
  /* PDFs upload as they are (no optimizing): the page count is read from the file for its label */
  async function uploadPdf(f,cat){
    const r=await uploadPdfFile(f,prettyName(f.name)); if (!r) return null;
    return {id:uid("m"),label:prettyName(f.name),kind:"pdf",assetId:r.id,url:r.url,category:cat,tags:[],bytes:f.size,pages:r.pages,cover:"",added:new Date().toISOString()};
  }
  const bar=h("div",{style:"display:flex;gap:10px;flex-wrap:wrap;align-items:center"},
    Store.siteId?null:h("button",{class:"btn primary",type:"button",html:IC.up+"Check GitHub for new files",onclick:async()=>{ await syncLibrary(false); touch(); draw(); }}),
    assetsApi?h("button",{class:"btn",type:"button",html:IC.up+"Quick upload (Supabase)",title:"Pictures, videos, PDFs, music and Lottie animations (.json), stored in Supabase Storage instead of GitHub under a readable file name. Pictures are optimized first (see Picture optimizing below). Up to 25 MB a file.",onclick:()=>{ if (needCat()) up.click(); }}):null,
    assetsApi?h("label",{class:"toggle",title:"Skip optimizing for the next upload only"},h("input",{type:"checkbox",checked:UPL.original,onchange:e=>{ UPL.original=e.target.checked; }}),"Keep originals"):null,
    h("button",{class:"btn",type:"button",html:IC.link+"Add by link",title:"Use a picture, video or PDF that lives on another site (a direct image, video or PDF link, YouTube or Vimeo) without uploading it",onclick:()=>{ if (linkSlot.firstChild){ linkSlot.textContent=""; return; } if (needCat()) linkSlot.append(linkForm()); }}),
    h("button",{class:"btn",type:"button",html:IC.plus+"Add article",onclick:()=>{ const cat=needCat(); if (!cat) return; const m={id:uid("m"),label:"New article",kind:"article",category:cat,tags:[],summary:"",link:"",cover:"",added:new Date().toISOString()}; D.media.push(m); Admin.sel.media=m.id; LIB.kind=""; touch(); draw(); }}),
    missingReady(D).length?h("button",{class:"btn add-ready",type:"button",html:MODEL_ICON+"Add the ready 3D models",title:"Products with Dorma’s artwork on them (roll-up, booth, sign, van, brochure, T-shirt, mug and more), objects for agency services (pencil, camera, phone, laptop and more), shapes for openings and four illustrated machines. You can put your own pictures on each one.",onclick:e=>{ const made=addReadyModels(D,()=>uid("m"),new Date().toISOString()); e.currentTarget.remove(); if (!made.length) return; LIB.cat=made[0].category; LIB.kind="model"; touch(); draw(); toast(made.length+" 3D models added to "+categoryLabel(D,made[0].category)+"."); }}):null,
    importLink("library","Import names and tags from a file"),h("button",{class:"btn",type:"button",html:IC.plus+"Add generated scene",onclick:()=>{ const cat=needCat(); if (!cat) return; const m={id:uid("m"),label:"New scene",kind:"scene",scene:"nebula",fx:.5,fy:.5,zoom:1,category:cat,tags:[]}; D.media.push(m); Admin.sel.media=m.id; touch(); draw(); }}),up,newCat);
  /* ---------- add by link ---------- */
  function linkForm(){
    const url=h("input",{type:"url",placeholder:"https://… (image, video or PDF file, YouTube or Vimeo)","aria-label":"Link to the picture or video",style:"flex:2;min-width:220px"});
    const name=h("input",{type:"text",placeholder:"Name (optional)","aria-label":"Name",style:"flex:1;min-width:140px"});
    const kind=h("select",{"aria-label":"Type"},h("option",{value:"image",text:"Image"}),h("option",{value:"video",text:"Video"}),h("option",{value:"pdf",text:"PDF"}));
    const note=h("p",{class:"hint",style:"margin:0",text:"The file stays where it is: if that site removes it, the picture disappears here too. Upload important pictures instead."});
    const pv=h("div",{class:"ph link-pv",hidden:true});
    const read=()=>{ const r=parseMediaLink(url.value); pv.hidden=true; pv.textContent="";
      if (r.error){ note.textContent=url.value.trim()?r.error:""; note.style.color=url.value.trim()?"var(--bad)":""; return null; }
      note.style.color=""; note.textContent=r.provider==="file"?(r.unsure?"Couldn't tell from the link whether it's an image, a video or a PDF: pick the type.":"A direct "+(r.kind==="pdf"?"PDF":r.kind)+" link."):(r.provider==="youtube"?"YouTube":"Vimeo")+" video: it plays muted and looping, like the site's own videos.";
      if (r.provider==="file") kind.value=r.kind; else kind.value="video"; kind.disabled=r.provider!=="file";
      if (kind.value==="pdf"&&r.provider==="file"){ pv.append(docThumb({kind:"pdf"})); pv.hidden=false; return r; }
      const tmp={id:"__pv",kind:r.provider==="file"?kind.value:"video",ext:r.provider==="file"?r.url:"",embed:r.provider==="file"?null:{provider:r.provider,id:r.id}};
      const n=mediaNode({media:[tmp]},"__pv",{thumb:true}); if (n){ pv.append(n); pv.hidden=false; if (n.tagName==="IMG") n.addEventListener("error",()=>{ note.textContent="The picture didn't load from that link. Check that it opens on its own in a browser tab."; note.style.color="var(--bad)"; }); }
      return r; };
    url.addEventListener("input",debounce(read,250)); kind.addEventListener("change",read);
    const add=h("button",{class:"btn sm primary",type:"button",html:IC.plus+"Add to library",onclick:()=>{ const r=read(); if (!r){ toast("Paste a link first."); url.focus(); return; } const cat=needCat(); if (!cat) return;
      if (D.media.some(m=>(r.provider==="file"&&m.ext===r.url)||(m.embed&&m.embed.provider===r.provider&&m.embed.id===r.id))){ toast("That link is already in the library."); }
      const label=name.value.trim()||(r.provider==="file"?prettyName(new URL(r.url).pathname)||"Linked file":(r.provider==="youtube"?"YouTube video ":"Vimeo video ")+r.id);
      const m={id:uid("m"),label,kind:r.provider==="file"?kind.value:"video",category:cat,tags:[],alt:"",added:new Date().toISOString()};
      if (r.provider==="file") m.ext=r.url; else m.embed={provider:r.provider,id:r.id};
      D.media.push(m); Admin.sel.media=m.id; linkSlot.textContent=""; touch(); draw(); toast("Added "+label+". Give it a description under SEO below."); }});
    return card("Add by link",h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;align-items:center"},url,kind,name,add,h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:()=>{ linkSlot.textContent=""; }})),note,pv);
  }
  const kinds=h("div",{class:"lib-kinds",role:"group","aria-label":"Type"});
  const search=h("input",{type:"search",placeholder:"Search titles, tags, files","aria-label":"Search the library",value:LIB.q});
  search.addEventListener("input",()=>{ LIB.q=search.value; drawGrid(); });
  const hiddenT=h("label",{class:"toggle"},h("input",{type:"checkbox",checked:LIB.hidden,onchange:e=>{ LIB.hidden=e.target.checked; drawStrip(); drawKinds(); drawGrid(); }}),"Show hidden");
  const useSel=h("select",{"aria-label":"Used on the site"},...[["","Used or not"],["unused","Not used yet"],["used","Already used"]].map(([v,l])=>h("option",{value:v,text:l,selected:LIB.use===v})));
  useSel.addEventListener("change",()=>{ LIB.use=useSel.value; drawGrid(); });
  const markSel=h("select",{"aria-label":"For the website mark",title:"Pictures and videos you have marked as approved for the website"},...[["","Marked or not"],["marked","Marked For the website"],["unmarked","Not marked yet"]].map(([v,l])=>h("option",{value:v,text:l,selected:LIB.mark===v})));
  markSel.addEventListener("change",()=>{ LIB.mark=markSel.value; drawGrid(); });
  const divSel=h("select",{"aria-label":"Division",title:"Whose files: Print & Production, the Agency, or both"},...[["","Every division"],["print","Print & Production"],["agency","Agency"],["both","Shared by both"],["none","Not sorted yet"]].map(([v,l])=>h("option",{value:v,text:l,selected:LIB.div===v})));
  divSel.addEventListener("change",()=>{ LIB.div=divSel.value; drawGrid(); });
  const sortSel=h("select",{"aria-label":"Sort by",title:"Sort by"},...SORTS.map(([v,l])=>h("option",{value:v,text:"Sort: "+l,selected:LIB.sort===v})));
  sortSel.addEventListener("change",()=>{ LIB.sort=sortSel.value; drawGrid(); });
  const dupBtn=h("button",{type:"button",class:"chip",title:"Pictures and videos with exactly the same file size, the same file name or the same link"});
  dupBtn.addEventListener("click",()=>{ LIB.dupes=!LIB.dupes; if (LIB.dupes) LIB.sort="dupes"; sortSel.value=LIB.sort; drawGrid(); });
  const selBtn=h("button",{type:"button",class:"chip",title:"Tick several items to move, hide or delete them together"});
  selBtn.addEventListener("click",()=>{ LIB.selecting=!LIB.selecting; if (!LIB.selecting) LIB.sel.clear(); drawGrid(); });
  const sizeBtn=h("button",{type:"button",class:"chip",text:"Read missing sizes",title:"Asks the server for the size of uploads and links added before sizes were recorded, so sorting by size and finding duplicates covers them"});
  sizeBtn.addEventListener("click",async()=>{ const todo=D.media.filter(m=>(m.kind==="image"||m.kind==="video")&&!m.embed&&!bytesOf(m,libIndex)&&mediaUrl(m)); if (!todo.length){ toast("Every file's size is known."); return; }
    sizeBtn.disabled=true; let n=0; for (const m of todo){ sizeBtn.textContent="Reading sizes "+(++n)+"/"+todo.length;
      try { const r=await fetch(mediaUrl(m),{method:"HEAD",cache:"no-store"}); const b=+r.headers.get("content-length"); if (r.ok&&b>0) m.bytes=b; } catch { /* the other site doesn't allow it */ } }
    sizeBtn.disabled=false; sizeBtn.textContent="Read missing sizes"; const got=todo.filter(m=>m.bytes).length; touch(); drawGrid(); toast(got===todo.length?"Read "+got+" sizes.":"Read "+got+" of "+todo.length+" sizes. Some linked sites don't say."); });
  const nSocial=countSocial(D,D.media);
  const socialT=nSocial?h("label",{class:"toggle",title:"Videos, post pictures and swipe pictures made in Social. They're kept out of this view and the pickers so they don't end up on the site by mistake. Opening the social media category shows them too, and Social → Saved always lists them."},h("input",{type:"checkbox",checked:LIB.social,onchange:e=>{ LIB.social=e.target.checked; drawKinds(); drawGrid(); }}),"Show social files ("+nSocial+")"):null;
  const filters=h("div",{class:"lib-filters"},useSel,markSel,Store.siteId?"":divSel,sortSel,search,hiddenT,socialT);
  const sizes=h("div",{class:"media-pick-size",role:"group","aria-label":"Picture size"});
  /* the filters stay on when you leave the Library and come back, so what is on is said and cleared in one press */
  const clearAll=()=>{ clearFilters(LIB); if (LIB.sort==="dupes") LIB.sort="newest"; openPanel("media"); };
  const clearBtn=h("button",{type:"button",class:"btn sm lib-clear",hidden:true,onclick:clearAll});
  const tools=h("div",{class:"lib-filters lib-tools"},clearBtn,selBtn,dupBtn,sizeBtn,h("span",{class:"lib-sizes"},"Picture size",sizes));
  /* Category drop-down (catdrop.js): every category with its files and how many are marked For the website; pictures can be dropped on it */
  const countsOf=id=>markCounts(libFilter(D.media,{cat:id,hidden:LIB.hidden,social:LIB.social}));
  const catDrop=categoryDrop({ cfg:D, value:()=>LIB.cat, hidden:()=>LIB.hidden, count:countsOf, onPick:id=>{ LIB.cat=id; drawFilters(); drawGrid(); },
    onDrop:(ids,id)=>{ const n=moveTo(ids,id); toast(n?"Moved "+(n===1?"1 item":n+" items")+" to "+categoryLabel(D,id)+".":"Already in "+categoryLabel(D,id)+"."); LIB.sel.clear(); drawGrid(); drawDetail(); } });
  const catBtn=h("button",{type:"button",onclick:()=>{ LIB.editCats=!LIB.editCats; drawCatEd(); drawStrip(); }});
  /* Small, medium or large pictures, remembered in this browser */
  const drawSizes=()=>{ const cur=libSize(); grid.dataset.size=cur; grid.style.setProperty("--lib-w",sizePx(cur)+"px"); sizes.textContent="";
    LIB_SIZES.forEach(([v,l])=>sizes.append(h("button",{type:"button",class:cur===v?"on":"",text:v.toUpperCase(),title:l+" pictures","aria-label":l+" pictures","aria-pressed":String(cur===v),onclick:()=>{ setLibSize(v); drawSizes(); }}))); };
  const bulk=h("div",{class:"lib-bulk",role:"region","aria-label":"Selected items"});
  const grid=h("div",{class:"lib-grid"}), det=h("div"), countEl=h("p",{class:"mono"}), libPager=h("div",{class:"lib-pager"});
  const drawKinds=()=>{ kinds.textContent=""; LIB.kind=typeGroup(LIB.kind);
    const pool=libFilter(D.media,{cat:LIB.cat,hidden:LIB.hidden,social:LIB.social}); // counts follow the category, so a chip never promises what isn't there
    typeChips(pool,LIB.kind).forEach(c=>kinds.append(h("button",{type:"button",class:"chip type-chip t-"+(c.v||"all")+(c.on?" on":""),"aria-pressed":String(c.on),onclick:()=>{ LIB.kind=c.v; drawKinds(); drawGrid(); }},
      h("span",{class:"tc-ic","aria-hidden":"true",html:c.v?KIND_ICON[c.v]:""}),c.label+" ",h("b",{text:String(c.n)})))); };
  const drawFilters=()=>drawKinds();
  /** Moves items to a category; returns how many changed. */
  const moveTo=(ids,cat)=>{ let n=0; ids.forEach(id=>{ const m=D.media.find(x=>x.id===id); if (m&&m.category!==cat){ m.category=cat; n++; } }); if (n){ touch(); } return n; };
  const drawStrip=()=>{ catDrop.draw(); drawCatBtn(); };
  const drawCatBtn=()=>{ const nHid=D.categories.filter(c=>c.hidden).length; catBtn.className="chip cat-edit-btn"+(LIB.editCats?" on":""); catBtn.setAttribute("aria-expanded",String(!!LIB.editCats));
    catBtn.title="Add, rename, reorder, hide or remove categories"+(nHid?" ("+nHid+" hidden; tick Show hidden to see them in the list)":""); catBtn.innerHTML=IC.edit+"<span>"+(LIB.editCats?"Done editing":"Edit categories")+"</span>"; };
  /* Category editor, opened with Edit categories */
  const catEd=h("div",{class:"cat-ed-slot"});
  const drawCatEd=()=>{ catEd.textContent=""; if (!LIB.editCats) return;
    const c=card(h("span",{class:"grow"},"Library folders"),h("button",{class:"btn sm",type:"button",text:"Done",onclick:()=>{ LIB.editCats=false; drawCatEd(); drawStrip(); }}),h("p",{class:"hint",style:"margin:0"},"Library folders sort your files: backgrounds, client logos, office and production photos, documents, music. Your services are edited in ",h("button",{type:"button",class:"linkish",text:"Pages and content → Services and categories",onclick:()=>openPanel("categories")}),"; they show in the Library filters too."),
      categoryEditor(()=>{ drawStrip(); drawFilters(); drawGrid(); drawDetail(); },{only:"other"}));
    c.classList.add("fold","cat-ed-card"); catEd.append(c); }; // opened on purpose, so never folded
  let usage=mediaUsage(D), dupes=new Map();
  const shownList=()=>{ let list=libFilter(D.media,{cat:LIB.cat,q:LIB.q,hidden:LIB.hidden,social:LIB.social}).filter(m=>inTypeGroup(m,LIB.kind)).filter(m=>!LIB.use||(LIB.use==="used")===usage.has(m.id)).filter(m=>markFilter(m,LIB.mark)).filter(m=>Store.siteId||divisionFilter(m,LIB.div));
    if (LIB.dupes) list=list.filter(m=>dupes.has(m.id));
    return sortMedia(list,LIB.sort,{index:libIndex,dupes,catLabel:c=>categoryLabel(D,c)}); };
  /* Copies the ticked files into another site's own Library (its draft). The list of sites is read once, when first needed. */
  const copyToSite=ids=>{ if (!LIB.sites){ LIB.sites=[]; void listSites().then(l=>{ LIB.sites=l; if (l.length&&bulk.isConnected) drawBulk(); }); } if (!LIB.sites.length) return null;
    const s=h("select",{"aria-label":"Copy the selected items to another site"},h("option",{value:"",text:"Copy to a site…"}),...LIB.sites.map(x=>h("option",{value:x.id,text:x.name})));
    return h("span",{class:"bulk-move"},s,h("button",{class:"btn sm primary",type:"button",text:"Copy",title:"The other site gets its own copy in its draft. Nothing is published, and the files here stay.",onclick:async e=>{ const b=e.currentTarget, site=LIB.sites.find(x=>x.id===s.value); if (!site){ toast("Pick a site first."); s.focus(); return; }
      b.disabled=true; b.textContent="Copying…"; const r=await copyFilesToSite(site.id,ids.map(id=>D.media.find(m=>m.id===id)).filter(Boolean)); b.disabled=false; b.textContent="Copy";
      toast(r.error||(r.added?r.added+(r.added===1?" file":" files")+" copied to "+site.name+"."+(r.failed?" "+r.failed+" could not be copied.":""):r.failed?"None could be copied. Try again.":"They are already in "+site.name+".")); }})); };
  const drawBulk=()=>{ bulk.textContent=""; bulk.hidden=!LIB.selecting; if (!LIB.selecting) return;
    const ids=[...LIB.sel].filter(id=>D.media.some(m=>m.id===id)), n=ids.length, shown=shownList();
    const to=categorySelect("",()=>{},{required:true,placeholder:"Move to…"}); to.setAttribute("aria-label","Move the selected items to");
    bulk.append(...[h("b",{text:n?n+" selected":"Tick items below"}),
      h("button",{class:"btn sm",type:"button",text:"Select all shown ("+shown.length+")",onclick:()=>{ shown.forEach(m=>LIB.sel.add(m.id)); drawGrid(); }}),
      n&&ids.some(id=>canDownload(D.media.find(x=>x.id===id)))?h("button",{class:"btn sm",type:"button",html:IC.down+"Download",onclick:async e=>{ const b=e.currentTarget; b.disabled=true; for (const id of ids){ const m=D.media.find(x=>x.id===id); if (canDownload(m)){ await downloadItem(m); await new Promise(r=>setTimeout(r,400)); } } b.disabled=false; }}):null,
      n?h("button",{class:"btn sm",type:"button",text:"Clear",onclick:()=>{ LIB.sel.clear(); drawGrid(); }}):null,
      n?h("span",{class:"bulk-move"},to,h("button",{class:"btn sm primary",type:"button",text:"Move",onclick:()=>{ if (!to.value){ toast("Pick a category to move to."); to.focus(); return; } const k=moveTo(ids,to.value); toast(k?"Moved "+k+" to "+categoryLabel(D,to.value)+".":"They're already there."); LIB.sel.clear(); drawGrid(); drawDetail(); }})):null,
      n?(()=>{ const ls=allLabels(D.media), s=h("select",{"aria-label":"Label the selected items"},h("option",{value:"",text:"Label…"}),...ls.map(l=>h("option",{value:l.label,text:l.label})),h("option",{value:"\u0000new",text:"＋ New label…"}));
        const apply=(on)=>{ let w=s.value; if (!w){ toast("Pick a label first."); s.focus(); return; } if (w==="\u0000new"){ w=(prompt("New label (e.g. Hero, Team, Office)")||"").trim(); if (!w) return; } const k=labelMany(D.media,ids,w,on); touch(); drawGrid(); toast((on?"Labelled ":"Label removed from ")+k+(k===1?" item":" items")+" · "+w); };
        return h("span",{class:"bulk-move"},s,h("button",{class:"btn sm primary",type:"button",text:"Add label",onclick:()=>apply(true)}),h("button",{class:"btn sm",type:"button",text:"Remove",onclick:()=>apply(false)})); })():null,
      n?h("span",{class:"bulk-move"},h("button",{class:"btn sm primary",type:"button",text:"For the website",title:"Marks the ticked pictures and videos as approved for the website",onclick:()=>{ const k=markMany(D.media,ids,true); touch(); drawGrid(); toast(k?"Marked "+k+(k===1?" item":" items")+" For the website.":"Already marked."); }}),h("button",{class:"btn sm",type:"button",text:"Remove mark",onclick:()=>{ const k=markMany(D.media,ids,false); touch(); drawGrid(); toast(k?"Mark removed from "+k+(k===1?" item":" items")+".":"None were marked."); }})):null,
      n&&!Store.siteId?(()=>{ const s=h("select",{"aria-label":"Division of the selected items"},h("option",{value:"",text:"Division…"}),...DIVISIONS.map(([v,l])=>h("option",{value:v,text:l})),h("option",{value:"none",text:"Not sorted"}));
        return h("span",{class:"bulk-move"},s,h("button",{class:"btn sm primary",type:"button",text:"Set",onclick:()=>{ if (!s.value){ toast("Pick a division first."); s.focus(); return; } const k=setDivision(D.media,ids,s.value); touch(); drawGrid(); drawDetail(); toast(k?"Division set on "+k+(k===1?" item.":" items."):"Already set."); }})); })():null,
      n&&!Store.siteId?copyToSite(ids):null,
      n&&ids.some(id=>canWatermark(D.media.find(x=>x.id===id)))?h("button",{class:"btn sm",type:"button",text:"Add the logo",title:"Makes a copy of each ticked picture with this site's logo on it (settings: open one picture → Add the logo). The originals stay as they are.",onclick:async e=>{ e.currentTarget.disabled=true; await watermarkMany(ids,{onDone:()=>{ LIB.sel.clear(); drawGrid(); }}); }}):null,
      n?h("button",{class:"btn sm",type:"button",text:"Hide",title:"Hidden items stay where they're used but leave the pickers",onclick:()=>{ ids.forEach(id=>{ const m=D.media.find(x=>x.id===id); if (m) m.hidden=true; }); touch(); LIB.sel.clear(); drawGrid(); toast("Hidden. Tick Show hidden to see them again."); }}):null,
      n?h("button",{class:"btn sm danger",type:"button",text:"Delete",onclick:e=>deleteItems(e.currentTarget,ids)}):null,
      h("span",{class:"hint",text:"Tip: drag pictures and the category list opens: drop them on a category to move them."})].filter(Boolean)); }; // (empty slots are null: append() would print them as the word "null")
  const drawGrid=()=>{ grid.textContent=""; usage=mediaUsage(D); dupes=findDuplicates(D.media.filter(m=>!m.hidden||LIB.hidden),{index:libIndex});
    const nd=new Set([...dupes.values()].map(g=>g.key)).size;
    dupBtn.className="chip"+(LIB.dupes?" on":""); dupBtn.textContent=(LIB.dupes?"Showing possible duplicates":"Possible duplicates")+" ("+dupes.size+(nd?" in "+nd+" groups":"")+")";
    selBtn.className="chip"+(LIB.selecting?" on":""); selBtn.textContent=LIB.selecting?"Done selecting":"Select several";
    const nOn=filtersOn(LIB); clearBtn.hidden=!nOn; clearBtn.innerHTML=IC.x+"Clear filters ("+nOn+")";
    drawStrip(); drawBulk();
    const list=shownList();
    const free=D.media.filter(m=>!isDoc(m)&&!m.hidden&&!usage.has(m.id)).length;
    countEl.textContent=list.length+" of "+D.media.length+" items · "+free+" pictures not used on the site yet · "+markWords(countsOf(LIB.cat));
    if (!list.length) grid.append(h("p",{class:"adm-intro"},LIB.dupes?"No duplicates found here. ":nOn?"Nothing matches the filters that are on. ":"Nothing here yet. Add files on GitHub (below). ",nOn?h("button",{type:"button",class:"btn sm",text:"Clear filters",onclick:clearAll}):null));
    /* Pages of 48: a new filter starts at page 1; picking an item keeps its page */
    const sig=[LIB.cat,LIB.kind,LIB.q,LIB.hidden,LIB.social,LIB.use,LIB.mark,LIB.div,LIB.sort,LIB.dupes].join("|"); if (sig!==LIB.sig){ LIB.sig=sig; LIB.page=0; }
    const I=pageInfo(list.length,LIB_PAGE,LIB.page); LIB.page=I.page; libPager.textContent="";
    const lp=pager({total:list.length,size:LIB_PAGE,page:LIB.page,all:LIB.all,noun:"items",onPage:n=>{ LIB.page=n; drawGrid(); countEl.scrollIntoView({behavior:"smooth",block:"start"}); },onAll:v=>{ LIB.all=v; drawGrid(); }});
    if (lp){ libPager.append(lp); countEl.append(" · page "+(I.page+1)+" of "+I.pages); }
    const socFam=socialCats(D);   // finished posts show whole, never cropped
    (LIB.all?list:list.slice(I.start,I.end)).forEach(m=>{ const b=bytesOf(m,libIndex), dg=dupes.get(m.id), on=LIB.selecting?LIB.sel.has(m.id):m.id===Admin.sel.media;
      const c=h("button",{class:"lib-card"+(on?" on":"")+(m.hidden?" is-hidden":"")+(dg?" is-dupe":""),type:"button",draggable:"true","aria-pressed":LIB.selecting?String(on):null,onclick:()=>{
          if (LIB.selecting){ if (LIB.sel.has(m.id)) LIB.sel.delete(m.id); else LIB.sel.add(m.id); drawGrid(); return; }
          Admin.sel.media=m.id; drawGrid(); drawDetail(); det.scrollIntoView({behavior:"smooth",block:"nearest"}); }},
        h("div",{class:"thumb"+(isSocialFile(m,socFam)?" whole":"")},isDoc(m)?docThumb(m):mediaThumb(m.id),isDoc(m)?null:overlayEl(D,m.id),kindBadge(m),isMarked(m)?h("em",{class:"web-tag",title:"Marked For the website",text:"✓ Site"}):null,LIB.selecting?h("i",{class:"lib-tick"+(on?" on":""),"aria-hidden":"true"}):null,dg?h("em",{class:"dupe-tag",title:"Possible duplicate: "+dg.reason+" as "+(dg.ids.length-1)+" other"+(dg.ids.length>2?"s":""),text:"Twin ×"+dg.ids.length}):null),
        h("div",{class:"meta"},h("span",{text:plain(m.label)}),h("small",{text:[{scene:"Scene",image:"Image",video:"Video",audio:"Music",article:"Article",pdf:"PDF"+(m.pages?" · "+m.pages+(m.pages===1?" page":" pages"):"")}[m.kind]||m.kind,categoryLabel(D,m.category)||"No category",m.path?"GitHub":m.embed?(m.embed.provider==="youtube"?"YouTube":"Vimeo"):m.ext?"Link":m.url?"Supabase":"",b?fmtBytes(b):""].filter(Boolean).join(" · ")+(libMissing(m)?" · file missing":"")+(m.kind==="article"?"":usage.has(m.id)?" · used"+(usage.get(m.id).length>1?" ×"+usage.get(m.id).length:""):" · not used yet")})));
      c.addEventListener("dragstart",e=>{ const ids=LIB.selecting&&LIB.sel.has(m.id)?[...LIB.sel]:[m.id]; e.dataTransfer.setData(DRAG_TYPE,JSON.stringify(ids)); e.dataTransfer.effectAllowed="move"; catDrop.dragging(true); });
      c.addEventListener("dragend",()=>catDrop.dragging(false));
      grid.append(c); });
  };
  /* another Library item of this site on the same stored file (a duplicate): the file stays while one still uses it */
  const sharedHere=m=>D.media.some(x=>x!==m&&x.assetId&&x.assetId===m.assetId);
  /* ---------- delete ---------- */
  async function deleteItems(anchor,ids){
    const items=ids.map(id=>D.media.find(m=>m.id===id)).filter(Boolean), used=items.filter(m=>usage.has(m.id)).length, gh=items.filter(m=>m.path).length;
    /* Dorma only: a file another site shows leaves this Library, but its stored file stays (sharedlib.js) */
    const files=items.flatMap(storedFiles), others=await filesOnOtherSites(files), keep=f=>!others||others.has(f);
    const shown=others?items.filter(m=>storedFiles(m).some(f=>others.has(f))).length:0, names=others?[...new Set([...others.values()].flat())]:[];
    const elsewhere=!others?" It could not be checked whether another site uses "+(items.length===1?"it, so its file stays":"them, so their files stay")+" in storage.":shown?" "+(items.length===1?"It is":shown+(shown===1?" is":" are"))+" also used by "+names.join(", ")+": "+(shown===1?"the file stays":"those files stay")+", so nothing disappears there.":"";
    confirmInline(anchor,(items.length===1?"Delete "+plain(items[0].label)+"?":"Delete "+items.length+" items?")+(used?" "+used+" "+(used===1?"is":"are")+" used on the site: those places will show in Missing images, ready to fill.":"")+(gh&&others&&!shown?" GitHub files leave the library; delete them on GitHub too to free the space.":"")+elsewhere,async()=>{
      let failed=0;
      for (const m of items){
        if (m.assetId && assetsApi && assetsApi.owns(m.assetId) && !sharedHere(m) && !keep(m.assetId)){ try { await assetsApi.delete(m.assetId); } catch { failed++; } } // another site's file stays: only this Library lets go of it
        if (m.thumbId && assetsApi && assetsApi.owns(m.thumbId) && !keep(m.thumbId) && !D.media.some(x=>x!==m&&x.thumbId===m.thumbId)) assetsApi.delete(m.thumbId).catch(()=>{}); // a 3D model's still picture goes with it
        if (m.path && !D.libIgnore.includes(m.path) && !D.media.some(x=>x!==m&&x.path===m.path)) D.libIgnore.push(m.path); // so Check GitHub doesn't bring it back
        if (m.fromPath && !D.libIgnore.includes(m.fromPath)) D.libIgnore.push(m.fromPath);
        const i=D.media.indexOf(m); if (i>=0) D.media.splice(i,1); LIB.sel.delete(m.id); }
      touch(); drawGrid(); drawDetail();
      toast((items.length===1?"Deleted.":"Deleted "+items.length+" items.")+(failed?" "+failed+" stored file"+(failed===1?"":"s")+" couldn't be removed from Supabase; they're out of the library anyway.":"")); },"Delete");
  }
  /* ---------- SEO: file name, words for search engines ---------- */
  const seoF=(m,key,kind,label,opts={})=>D.site.languages&&D.site.languages!=="en"?biField(m,key,kind,label,opts,()=>{}):F(m,key,kind,label,opts);
  function seoCard(m){
    const cur=fileNameOf(m), ext=extOf(cur), base=cur.replace(/\.[a-z0-9]{2,5}$/i,"");
    const nameIn=h("input",{type:"text",value:base,"aria-label":"File name",spellcheck:"false",style:"flex:1;min-width:180px"});
    const out=h("span",{class:"hint"}), sug=seoSlug(plain(m.title)||plain(m.label));
    const show=()=>{ const s=seoSlug(nameIn.value); out.textContent=s?"Will be: "+s+(ext?"."+ext:""):"Use letters and numbers"; };
    nameIn.addEventListener("input",show); show();
    let action=null;
    if (m.assetId && assetsApi){
      action=h("button",{class:"btn sm primary",type:"button",text:"Rename file",onclick:async e=>{ const s=seoSlug(nameIn.value); if (!s){ toast("Type a name with letters or numbers."); return; }
        const to=renamedAssetPath(m.assetId,s); if (to===m.assetId){ toast("That's already its name."); return; }
        e.currentTarget.disabled=true; try { const others=await filesOnOtherSites([m.assetId]); // a site that shows it keeps the file under its old name
          const own=assetsApi.owns(m.assetId)&&!sharedHere(m)&&others&&!others.has(m.assetId)?{id:m.assetId}:await assetsApi.copy(m.assetId); // another site's file: rename this site's own copy
          const r=await assetsApi.rename(own.id,renamedAssetPath(own.id,s)); m.assetId=r.id; m.url=r.url; touch(); drawGrid(); drawDetail(); toast("Renamed to "+r.id.split("/").pop()+". Every place that shows it keeps working."); }
        catch(err){ e.currentTarget.disabled=false; toast("Couldn't rename: "+(err&&err.message||"try again")); } }});
    } else if (m.path && assetsApi){
      action=h("button",{class:"btn sm primary",type:"button",text:"Rename (copy to Supabase)",title:"GitHub files can't be renamed from the browser. This copies the file to Supabase Storage under the new name and points the library item at it, so every place that shows it keeps working.",onclick:async e=>{ const s=seoSlug(nameIn.value); if (!s){ toast("Type a name with letters or numbers."); return; }
        e.currentTarget.disabled=true; toast("Copying "+cur+"…");
        try { const res=await fetch(libraryUrl(m.path)); if (!res.ok) throw new Error("the file couldn't be read ("+res.status+")"); const blob=await res.blob();
          const file=new File([blob],s+(ext?"."+ext:""),{type:blob.type||(m.kind==="video"?"video/mp4":"image/"+(ext==="jpg"?"jpeg":ext))});
          const r=await assetsApi.upload(file,s); const old=m.path; m.fromPath=old; if (!D.libIgnore.includes(old)) D.libIgnore.push(old); delete m.path; m.assetId=r.id; m.url=r.url; if (!m.bytes) m.bytes=file.size;
          touch(); drawGrid(); drawDetail(); toast("Now "+r.id.split("/").pop()+" in Supabase. You can delete the old file on GitHub."); }
        catch(err){ e.currentTarget.disabled=false; toast("Couldn't copy: "+(err&&err.message||"try again")); } }});
    }
    const fileRow=m.embed||m.kind==="scene"||m.kind==="article"?null:h("div",{class:"field wide"},h("label",{text:"File name (part of its address)"}),
      m.ext?h("p",{class:"hint",style:"margin:0",text:"A linked file keeps the name it has on its own site ("+cur+")."}):h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;align-items:center"},nameIn,ext?h("span",{class:"mono",text:"."+ext}):null,
        sug&&sug!==base?h("button",{class:"btn sm",type:"button",text:"Use "+sug,title:"A name made from the title",onclick:()=>{ nameIn.value=sug; show(); }}):null,action),
      m.ext?null:out,
      m.path&&!assetsApi?h("p",{class:"hint",text:"GitHub files can't be renamed from the studio while you're working offline. Rename it on GitHub, then Check GitHub for new files."}):null,
      m.fromPath?h("p",{class:"hint"},"Was public/library/"+m.fromPath+" on GitHub · ",h("a",{href:ghFile(m.fromPath),target:"_blank",rel:"noopener",text:"open it on GitHub to delete it"})):null);
    const f=h("div",{class:"fields"},fileRow,
      seoF(m,"alt","text","Alt text: what the picture shows (read aloud by screen readers, used by Google Images)",{wide:true}),
      seoF(m,"title","text","Title (shown when the pointer rests on it)",{wide:true}),
      seoF(m,"caption","text","Caption",{wide:true}),
      seoF(m,"description","area","Description (for search engines)",{wide:true}));
    const tips=[!plain(m.alt)&&"no alt text",/^(img|dsc|image|photo|screenshot|whatsapp|[0-9a-f-]{20,})/i.test(base)&&"a camera or random file name"].filter(Boolean);
    return card(h("span",{class:"grow"},"SEO"),tips.length?h("span",{class:"mp-flag",text:"To improve: "+tips.join(", ")}):null,
      h("p",{class:"adm-intro",style:"margin:0",text:"These words go into the page for search engines and screen readers: the alt text and title on the picture itself, and the caption and description in the page's structured data. Tags are its keywords."}),f);
  }
  const drawDetail=()=>{ det.textContent=""; const m=D.media.find(x=>x.id===Admin.sel.media); if (!m) return;
    const pv=h("div",{class:"ph"+(isSocialFile(m,socialCats(D))?" whole":""),style:"aspect-ratio:16/9;max-width:560px"}); const redraw=()=>{ pv.textContent=""; const n=m.kind==="audio"&&mediaUrl(m)?h("div",{class:"lib-audio"},docThumb(m),h("audio",{controls:true,preload:"none",src:mediaUrl(m)})):isDoc(m)?docThumb(m):mediaNode(D,m.id,{w:960,hh:540}); if (n) pv.append(n); const ov=isDoc(m)?null:overlayEl(D,m.id); if (ov) pv.append(ov); if (!isDoc(m)) paintLook(pv,photoLookFor(D,null,m.id),{mid:m.id,cfg:D}); };
    const common=[["label","text",m.kind==="article"?"Title":"Name"],["category","category","Category (required)",{required:true}],["forSite","toggle","For the website (approved to appear on the site)"],!Store.siteId?["division","select","Division (whose file it is; pages don't change)",{options:[["","Not sorted"],...DIVISIONS]}]:null,["tags","strings","Labels (one per line): Auto pictures can use only the ones you label"]];
    let schema=common;
    if (m.kind==="scene") schema=common.concat([["scene","select","Scene",{options:OPT.scenes}],["fx","range","Focus left–right",{min:0,max:1,step:.01}],["fy","range","Focus top–bottom",{min:0,max:1,step:.01}],["zoom","range","Crop zoom",{min:1,max:3,step:.05}],["animate","toggle","Plays as a video (slow motion loop)"]]);
    else if (m.kind==="pdf") schema=common.concat([["pages","number","Pages (read from the file; correct it if it's wrong)",{optional:true}],["cover","media","Cover picture (optional: shown on its tile in proposals instead of the PDF icon)",{wide:true,allowNone:true}]]);
    else if (m.kind==="audio") schema=common;
    if (m.kind==="image"||(m.kind==="video"&&!m.embed)) schema=common.concat([["fx","range","Focus left–right (which part stays in view when a box crops this picture)",{min:0,max:1,step:.01,hint:"0 keeps the left edge, 1 keeps the right edge, 0.5 (the default) the middle. The preview shows the effect."}],["fy","range","Focus top–bottom",{min:0,max:1,step:.01,hint:"0 keeps the top, 1 the bottom. A face near the top: try 0.2."}]]);
    else if (m.kind==="article") schema=common.concat([["summary","area","Summary",{wide:true}],["link","text","Link (https://…), if it lives on another site",{wide:true}],["cover","media","Cover image",{wide:true,allowNone:true}]]);
    if (m.kind==="image"||m.kind==="video"||m.kind==="scene") schema=schema.concat([["captionMode","select","Caption on the site (site default: "+(D.theme.captions==="hide"?"hide":"show")+")",{options:OPT.captionModes}]]);
    const b=bytesOf(m,libIndex), dg=dupes.get(m.id);
    const src=m.path?h("p",{class:"mono",style:"overflow-wrap:anywhere"},"GitHub: public/library/"+m.path+(b?" · "+fmtBytes(b):"")+" · ",h("a",{href:ghFile(m.path),target:"_blank",rel:"noopener",text:"open on GitHub"}),libMissing(m)?h("b",{style:"color:var(--bad)",text:" · not found in the latest site build"}):null)
      :m.embed?h("p",{class:"mono",style:"overflow-wrap:anywhere"},(m.embed.provider==="youtube"?"YouTube":"Vimeo")+" video · ",h("a",{href:m.embed.provider==="youtube"?"https://www.youtube.com/watch?v="+m.embed.id:"https://vimeo.com/"+m.embed.id,target:"_blank",rel:"noopener",text:"open it"}))
      :m.kind==="pdf"&&mediaUrl(m)?h("p",{class:"mono",style:"overflow-wrap:anywhere"},(m.ext?"Linked PDF":"Supabase Storage: "+(m.assetId||""))+sizeNote(m)+" · ",h("a",{href:mediaUrl(m),target:"_blank",rel:"noopener",text:"open the PDF"}))
      :m.ext?h("p",{class:"mono",style:"overflow-wrap:anywhere"},"Linked file"+sizeNote(m)+" · ",h("a",{href:linkOk(m.ext),target:"_blank",rel:"noopener noreferrer",text:linkOk(m.ext)}))
      :m.url?h("p",{class:"mono",style:"overflow-wrap:anywhere",text:"Supabase Storage: "+(m.assetId||"")+sizeNote(m)}):null;
    const twin=dg?h("div",{class:"lib-used dupe"},h("b",{text:"Possible duplicate ("+dg.reason+")"}),h("ul",{},...dg.ids.filter(i=>i!==m.id).map(i=>{ const o=D.media.find(x=>x.id===i); return o?h("li",{},h("button",{class:"linkish",type:"button",text:plain(o.label)+" · "+categoryLabel(D,o.category)+(bytesOf(o,libIndex)?" · "+fmtBytes(bytesOf(o,libIndex)):"")+(usage.has(o.id)?" · used":" · not used"),onclick:()=>{ Admin.sel.media=o.id; drawGrid(); drawDetail(); }})):null; })),
      h("p",{class:"hint",style:"margin:0",text:"Keep the one that's used, and delete the other."})):null;
    const actions=h("div",{style:"display:flex;gap:10px;flex-wrap:wrap"},
      h("button",{class:"btn sm",type:"button",text:m.hidden?"Show in library again":"Hide from library",title:"Hidden items stay where they're used but leave the pickers",onclick:()=>{ m.hidden=!m.hidden; touch(); drawGrid(); drawDetail(); }}),
      canDownload(m)?h("button",{class:"btn sm primary",type:"button",html:IC.down+"Download",onclick:async e=>{ const b=e.currentTarget; b.disabled=true; await downloadItem(m); b.disabled=false; }}):null,
      h("button",{class:"btn danger sm",type:"button",text:"Delete",onclick:e=>deleteItems(e.currentTarget,[m.id])}));
    const cr=m.credit&&typeof m.credit==="object"?m.credit:null; // stock photo (Library › Free stock photos)
    const credit=cr?h("p",{class:"hint",style:"margin:0;overflow-wrap:anywhere"},(cr.line||"Stock photo")+" · "+(cr.licence||"")+" · ",cr.pageUrl?h("a",{href:linkOk(cr.pageUrl),target:"_blank",rel:"noopener noreferrer",text:"original page"}):null):null;
    det.append(card(h("span",{class:"grow"},"Edit "+({article:"article",scene:"scene",video:"video",pdf:"PDF",model:"3D model"}[m.kind]||"image")),pv,src,credit,
      fieldsFor(m,schema,(v,k)=>{ redraw(); drawGrid(); if (k==="category") toast("Moved to "+categoryLabel(D,m.category)+"."); }),
      (()=>{ const ls=allLabels(D.media).filter(l=>!(m.tags||[]).some(t=>String(t).toLowerCase()===l.label.toLowerCase())); if (!ls.length) return null; const s=h("select",{"aria-label":"Add an existing label"},h("option",{value:"",text:"Add an existing label…"}),...ls.map(l=>h("option",{value:l.label,text:l.label+" ("+l.count+")"}))); s.addEventListener("change",()=>{ if (s.value&&addLabel(m,s.value)){ touch(); drawDetail(); drawGrid(); } }); return h("div",{class:"field"},s); })(),
      h("p",{class:"hint",text:"Use it in a blog post by writing [["+m.id+"|caption]] on its own line."}),
      twin,
      usage.has(m.id)?h("div",{class:"lib-used"},h("b",{text:"Used in "+usage.get(m.id).length+(usage.get(m.id).length===1?" place":" places")}),h("ul",{},...usage.get(m.id).map(w=>h("li",{text:w}))))
        :h("p",{class:"lib-used is-free",text:"Not used anywhere on the site yet. Image pickers show it first."}),
      actions));
    if (m.kind==="model") det.append(modelCard(D,m,{ card, toast, picker:modelPicker, colour:(c,cb)=>F(c,"color","color","Colour around it",{},cb),
      upload:assetsApi?(b,name)=>assetsApi.upload(shotFile(b,name),name):null, drop:async id=>{ if (!assetsApi.owns(id)||D.media.some(x=>x.thumbId===id)) return; const others=await filesOnOtherSites([id]); if (others&&!others.has(id)) await assetsApi.delete(id); },
      onChange:()=>{ touch(); redraw(); drawGrid(); }, onCopy:()=>{ const c=clone(m); c.id=uid("m"); c.label=(plain(m.label)||"3D model")+" (copy)"; c.added=new Date().toISOString(); D.media.push(c); Admin.sel.media=c.id; touch(); draw(); toast("Copy made. Name it and put its artwork on."); } }));
    if (m.kind==="image"||m.kind==="video") det.append(seoCard(m));
    if (m.kind==="pdf"&&!+m.pages&&mediaUrl(m)&&!PDF_READ.has(m.id)){ PDF_READ.add(m.id); // GitHub and linked PDFs: read the page count once
      fetch(mediaUrl(m)).then(r=>r.ok?r.arrayBuffer():null).then(buf=>{ if (!buf) return; const n=pdfPages(buf); if (n){ m.pages=n; if (!m.bytes) m.bytes=buf.byteLength; touch(); if (Admin.sel.media===m.id) drawDetail(); drawGrid(); } }).catch(()=>{ /* the other site doesn't allow it */ }); }
    if (m.kind==="pdf") det.append(card("Words clients see",h("p",{class:"adm-intro",style:"margin:0",text:"Shown on the PDF's tile in proposal references. Empty title = the name above."}),
      h("div",{class:"fields"},seoF(m,"title","text","Title on the tile",{wide:true}),seoF(m,"caption","text","Short line under it (optional)",{wide:true}))));
    if (canEditPicture(m)) det.append(pictureEditCard(m,{onSaved:()=>{ drawGrid(); },onReplaced:()=>{ drawGrid(); drawDetail(); }})); // crop, turn, enhance (picturepanel.js)
    if (canWatermark(m)) det.append(watermarkCard(m,{onSaved:()=>{ drawGrid(); }}));
    if (m.kind==="image") det.append(mockupCard(m));
    if (m.kind==="video"&&!m.embed&&mediaUrl(m)) det.append(subtitlesCard(m)); // spoken-word subtitles, free in the browser (subspanel.js)
    if (m.kind==="image"||m.kind==="video"||m.kind==="scene") det.append(featherCard(m,()=>{ redraw(); drawGrid(); }));
    if (m.kind==="image"||m.kind==="video"||m.kind==="scene") det.append(photoLookCard(m,()=>{ redraw(); drawGrid(); }));
    if (!isDoc(m)) det.append(card("Colour overlay",h("p",{class:"adm-intro",text:"Lay a colour or gradient over this "+(m.kind==="video"?"video":"image")+" wherever it appears. The preview above updates as you change it."}),
      overlayEditor(m,"overlay",{allowDefault:true,onChange:()=>{ redraw(); drawGrid(); }})));
    redraw();
  };
  drawSizes();
  let draw=()=>{ if (LIB.cat && !NEWCAT.id) NEWCAT.id=LIB.cat; drawNewCat(); drawFilters(); drawGrid(); drawDetail(); };
  const optSlot=h("div"); const drawOpt=()=>optSlot.replaceChildren(optimizeCard(drawOpt));
  const draw0=draw; draw=()=>{ draw0(); drawOpt(); };
  drawCatEd();
  body.append(...(Store.siteId&&!inSystem()?[dormaFoldersCard(()=>{ usage=mediaUsage(D); drawStrip(); drawFilters(); drawGrid(); drawDetail(); }),ownCopiesCard(()=>{ drawGrid(); drawDetail(); })]:[]),bar,linkSlot,h("div",{class:"lib-filters"},catDrop.el,catBtn),catEd,kinds,filters,tools,bulk,countEl,grid,libPager,det,optSlot,Store.siteId?"":githubCard());
  draw();
  syncLibrary(true).then(n=>{ if (n){ touch(); } if (!missingReady(D).length) bar.querySelector(".add-ready")?.remove(); draw(); });
}
/* ================= MISSING IMAGES =================
   One list of every place on the site whose picture still needs attention: nothing picked, a placeholder scene,
   an item removed from the library, or a GitHub file that isn't there. Each row is fixed right here with the
   same + picker (opening on the same category), or "Go there" opens the page, carousel, modal, flow or post. */
const MISS={ state:"", hidden:false, any:false };
const MISS_STATES=[["","Everything"],["empty","No image"],["placeholder","Placeholders"],["missing","Removed from library"],["file","File not on GitHub"]];
function missingSlots(){ const auto=postCovers(Store.draft); return mediaSlots(Store.draft,{all:true}).filter(x=>!(x.key==="cover"&&auto.has(x.obj.id))).map(x=>({...x,state:x.state==="empty"?"empty":mediaState(x.obj[x.key])})).filter(x=>x.state&&!(x.optional&&x.state==="empty")); }
/** Opens the editor of a place; with box ({obj,key,owners,parent,pkey,lang}) it also opens, scrolls to and flashes that exact box (reveal.js). */
function goToSlot(go,box=null){ go=placeNow(Store.draft,go); if (go.sel) Admin.sel[go.panel]=go.sel; Admin.openSec=go.section||""; openPanel(go.panel); if (box) revealBox(box).then(ok=>{ if (!ok&&go.section) toast("Opened its section. The box is inside it."); }); }
function panelMissing(body){
  const D=Store.draft;
  body.append(h("p",{class:"adm-intro",text:"Every place on the site where a picture is still missing or is a placeholder: pages, sections, carousel slides, pop-ups, flows, blog posts and the logo. Press Choose a picture on a row to pick one from the library (it opens on the right category), or Go there to edit it in place."}));
  const chips=h("div",{class:"lib-kinds",role:"group","aria-label":"Show"}), sum=h("p",{class:"mono"}), list=h("div",{class:"miss-list"});
  const hid=h("label",{class:"toggle"},h("input",{type:"checkbox",checked:MISS.hidden,onchange:e=>{ MISS.hidden=e.target.checked; draw(); }}),"Include hidden sections, drafts and old pages");
  let draw=()=>{ const all=missingSlots(), shown=all.filter(x=>MISS.hidden||!x.hidden);
    chips.textContent=""; MISS_STATES.forEach(([v,l])=>{ const n=v?shown.filter(x=>x.state===v).length:shown.length; if (v&&!n&&MISS.state!==v) return;
      chips.append(h("button",{type:"button",class:"chip"+(MISS.state===v?" on":""),text:l+" ("+n+")",onclick:()=>{ MISS.state=v; draw(); }})); });
    const rows=shown.filter(x=>!MISS.state||x.state===MISS.state), off=all.length-shown.length;
    sum.textContent=rows.length?rows.length+" to complete"+(off&&!MISS.hidden?" · "+off+" more in hidden places":""):"";
    list.textContent="";
    if (!rows.length){ list.append(h("div",{class:"miss-done"},h("b",{text:"Nothing missing here."}),h("span",{text:off&&!MISS.hidden?" "+off+" more in hidden sections, drafts or old pages. Tick the box above to see them.":" Every picture on the site comes from the library."}))); return; }
    const byPlace=new Map(); rows.forEach(x=>{ const g=x.where[0]; if (!byPlace.has(g)) byPlace.set(g,[]); byPlace.get(g).push(x); });
    /* places with a single missing picture share one card, so the list doesn't grow a card per place */
    const groups=new Map(), single=[]; byPlace.forEach((items,g)=>{ if (items.length>1||byPlace.size===1) groups.set(g,items); else single.push(...items); });
    if (single.length) groups.set("",single);
    groups.forEach((items,g)=>{ const go=items[0].go;
      list.append(card(h("span",{class:"grow"},(g||"Other places")+" · "+items.length),g?h("button",{class:"btn sm",type:"button",html:IC.eye+"Go there",onclick:()=>goToSlot({panel:go.panel,sel:go.sel})}):null,
        ...items.map(x=>{ const badge=h("span",{class:"miss-badge st-"+x.state,text:{empty:"No image",placeholder:"Placeholder",missing:"Removed",file:"File missing"}[x.state]});
          /* one short row per place: thumbnail, where, state; the full picker opens only when asked (Change picture) */
          const thumb=h("span",{class:"sub-thumb miss-thumb"},mediaThumb(x.obj[x.key]));
          const slot=h("div",{class:"miss-pick",hidden:true});
          const pickBtn=h("button",{class:"btn sm primary",type:"button",html:IC.plus+"Choose a picture","aria-expanded":"false"});
          const row=h("div",{class:"miss-row miss-compact"+(x.hidden?" is-hidden":"")},
            h("div",{class:"miss-line"},thumb,
              h("div",{class:"miss-where"},h("b",{text:(g?x.where.slice(1):x.where).join(" › ")||g}),h("span",{},badge,x.hidden?h("span",{class:"mono",text:" · hidden from visitors"}):null)),
              h("div",{class:"miss-acts"},pickBtn,h("button",{class:"btn sm",type:"button",text:"Go there",onclick:()=>goToSlot(x.go)}))),
            slot);
          pickBtn.addEventListener("click",()=>{ const open=slot.hidden;
            if (open&&!slot.firstChild) slot.append(mediaPicker(x.obj,x.key,{allowNone:x.optional},()=>{ touch(); const st=mediaState(x.obj[x.key]); const ok=!st||(x.optional&&st==="empty");
              badge.className="miss-badge "+(ok?"st-ok":"st-"+st); badge.textContent=ok?"Done":{empty:"No image",placeholder:"Placeholder",missing:"Removed",file:"File missing"}[st]; row.classList.toggle("is-done",ok);
              thumb.textContent=""; thumb.append(mediaThumb(x.obj[x.key])); updateTop(); }));
            slot.hidden=!open; pickBtn.setAttribute("aria-expanded",String(open)); pickBtn.innerHTML=(open?IC.x+"Close":IC.plus+"Choose a picture"); });
          return row; })));
    });
  };
  /* ---------- Fill missing from category ----------
     Proposes the next unused picture from each slot's category, shows the plan with a tick per row, then applies it (with Undo). */
  const fillBox=h("div",{class:"fill-box"}); let undo=null;
  const drawFill=()=>{ fillBox.textContent="";
    const shown=missingSlots().filter(x=>(MISS.hidden||!x.hidden)&&(!MISS.state||x.state===MISS.state));
    const go=h("button",{class:"btn primary",type:"button",html:IC.plus+"Fill missing from category",disabled:!shown.length,title:"Gives each missing picture the next picture from its category that isn't used anywhere yet. You see the list first."});
    const any=h("label",{class:"toggle",title:"A slot whose category can't be told (nothing else in its section or page has a picture yet) takes from every category"},h("input",{type:"checkbox",checked:!!MISS.any,onchange:e=>{ MISS.any=e.target.checked; }}),"No category yet: use any category");
    fillBox.append(h("div",{style:"display:flex;gap:10px;flex-wrap:wrap;align-items:center"},go,any,
      undo?h("button",{class:"btn sm",type:"button",text:"Undo last fill ("+undo.length+")",onclick:()=>{ undo.forEach(u=>{ u.obj[u.key]=u.was; }); const n=undo.length; undo=null; touch(); draw(); toast("Put back "+n+" picture"+(n===1?"":"s")+"."); }}):null));
    go.addEventListener("click",()=>{
      const {plan,skipped}=planFill(D,{missing:shown,all:mediaSlots(D,{all:true})},mediaUsage(D),{anyCategory:!!MISS.any});
      const keep=new Set(plan.map((_,i)=>i)), rows=h("div",{class:"fill-plan"});
      plan.forEach((p,i)=>{ const m=D.media.find(x=>x.id===p.id);
        const tick=h("input",{type:"checkbox",checked:true,"aria-label":"Use this one"}); tick.addEventListener("change",()=>{ if (tick.checked) keep.add(i); else keep.delete(i); apply.textContent="Fill "+keep.size; apply.disabled=!keep.size; });
        rows.append(h("label",{class:"fill-row"},tick,h("span",{class:"sub-thumb"},mediaThumb(p.id)),h("span",{class:"grow"},h("b",{text:p.slot.where.join(" › ")}),h("small",{text:plain(m&&m.label)+" · "+categoryLabel(D,p.cat)+(p.guessed?" (from its neighbours)":"")})))); });
      skipped.forEach(x=>rows.append(h("div",{class:"fill-row is-skip"},h("span",{class:"grow"},h("b",{text:x.slot.where.join(" › ")}),h("small",{text:x.why+(x.cat?" ("+categoryLabel(D,x.cat)+")":"")})))));
      const apply=h("button",{class:"btn sm primary",type:"button",text:"Fill "+plan.length,disabled:!plan.length,onclick:()=>{
        undo=[]; plan.forEach((p,i)=>{ if (!keep.has(i)) return; undo.push({obj:p.slot.obj,key:p.slot.key,was:p.slot.obj[p.slot.key]}); p.slot.obj[p.slot.key]=p.id; });
        const n=undo.length; touch(); draw(); toast("Filled "+n+" picture"+(n===1?"":"s")+". Undo is next to the button."); }});
      fillBox.append(card(h("span",{class:"grow"},plan.length?plan.length+" ready to fill"+(skipped.length?" · "+skipped.length+" left as they are":""):"Nothing can be filled yet"+(skipped.length&&!MISS.any?" (tick \"use any category\" to fill the rest)":"")),h("div",{style:"display:flex;gap:8px"},apply,h("button",{class:"btn sm",type:"button",text:"Cancel",onclick:drawFill})),
        h("p",{class:"adm-intro",style:"margin:0",text:"Each gets the next picture in its category that isn't used anywhere yet, never the same one twice. A slot that had a video or a moving placeholder gets a video when its category has one. Untick any you want to choose yourself."}),rows));
      go.disabled=true; });
  };
  body.append(fillBox,h("div",{class:"lib-filters"},chips,hid),sum,list);
  const draw0=draw; draw=()=>{ draw0(); drawFill(); };
  draw();
  if (!libIndex) syncLibrary(true).then(()=>{ if (Admin.panel==="missing") draw(); });
}

/* ---------- picture optimizing (settings live in cfg.uploads; see optimize.js) ---------- */
const UPL={ original:false, last:null, gh:[] };
const savedPct=o=>Math.max(0,Math.round(100*(1-o.after/o.before)))+"%";
const sizeNote=m=>(m.bytes?" · "+fmtBytes(m.bytes):"")+(m.w?" · "+m.w+"×"+m.h+" px":"")+(m.origBytes?" (was "+fmtBytes(m.origBytes)+")":"");
function resultRows(list,{download=false}={}){
  return h("ul",{class:"opt-results"},...list.map(r=>h("li",{},
    h("b",{text:r.name}),
    r.error&&!r.o?h("span",{class:"bad",text:" · "+r.error}):h("span",{text:r.o.changed?" · "+fmtBytes(r.o.before)+" → "+fmtBytes(r.o.after)+" ("+savedPct(r.o)+" smaller, "+r.o.width+"×"+r.o.height+" px, "+r.o.note+")":" · "+fmtBytes(r.o.after)+" · "+r.o.note+(r.error?" · "+r.error:"")}),
    download&&r.url?h("a",{class:"btn sm",href:r.url,download:r.o.file.name,html:IC.up+"Download "+r.o.file.name}):null)));
}
function optimizeCard(redraw){
  const D=Store.draft; D.uploads=uploadSettings(D); const U=D.uploads;
  const fields=h("div",{class:"fields"},
    F(U,"optimize","toggle","Optimize pictures before upload",{hint:"Makes every picture smaller in your browser before it is stored. Free, nothing runs on a server."}),
    F(U,"maxSide","number","Longest side (pixels)",{min:320,step:100,hint:"Bigger pictures are scaled down to this. 2400 is sharp on large screens; 1600 for smaller files."}),
    F(U,"quality","range","Quality",{min:.5,max:1,step:.01,hint:"0.85 looks the same as the original to the eye. Higher keeps more detail and makes bigger files."}),
    F(U,"format","select","Save as",{options:UPLOAD_FORMATS}),
    F(U,"keepPng","toggle","Pictures with transparency stay PNG (logos, cut-outs)"));
  const pick=h("input",{type:"file",accept:"image/*",multiple:true,hidden:true});
  pick.addEventListener("change",async()=>{ const files=[...pick.files]; pick.value=""; UPL.gh.forEach(r=>r.url&&URL.revokeObjectURL(r.url)); UPL.gh=[];
    for (const f of files){ try { toast("Optimizing "+f.name); const o=await optimizeImage(f,U); UPL.gh.push({name:f.name,o,url:URL.createObjectURL(o.file)}); } catch(e){ UPL.gh.push({name:f.name,error:e&&e.message||"failed"}); } }
    toast("Ready: download the files below, then upload them on GitHub."); redraw(); });
  return card("Picture optimizing",
    h("p",{class:"adm-intro",text:"Quick upload makes pictures lighter before storing them: big photos are scaled down, saved as WebP at high quality, and logos with transparency stay PNG. Tick Keep originals next to the upload button to skip it once. GIFs, SVGs and videos are never changed."}),
    fields,
    UPL.last&&UPL.last.length?h("div",{},h("p",{class:"mono",text:"Last upload"}),resultRows(UPL.last)):null,
    h("p",{class:"adm-intro",text:"Adding pictures on GitHub instead? Optimize them here first with the same settings, download the results, then upload those on GitHub."}),
    h("div",{style:"display:flex;gap:10px;flex-wrap:wrap;align-items:center"},h("button",{class:"btn",type:"button",html:IC.up+"Optimize files for GitHub",onclick:()=>pick.click()}),pick),
    UPL.gh.length?resultRows(UPL.gh,{download:true}):null);
}
/* Library on another site: pictures whose stored file belongs to Dorma or another site (brought in by the New site wizard
   before it copied files). One press gives this site its own copies, so deleting or renaming on either site is safe. */
function ownCopiesCard(redraw){
  const D=Store.draft, api=assetsApi; if (!api) return "";
  const list=borrowedMedia(D,api.owns); if (!list.length) return "";
  const n=list.length, msg=h("span",{class:"hint"});
  const go=h("button",{class:"btn sm primary",type:"button",text:"Make own copies ("+n+")",onclick:async()=>{ go.disabled=true;
    const r=await makeOwnCopies(D,api.owns,id=>api.copy(id),(i,t)=>{ msg.textContent="Copying "+i+" of "+t+"…"; });
    touch(); redraw(); msg.textContent=r.failed?r.done+" copied, "+r.failed+" couldn't be copied. Try again.":"Done. This site now has its own copy of every picture."; if (r.failed) go.disabled=false; else go.remove(); }});
  return card("Files shared with Dorma",
    h("p",{class:"adm-intro",text:n+(n===1?" file in this Library uses":" files in this Library use")+" Dorma's stored file. That saves space, and changing or deleting them here never touches Dorma. When this site should stand on its own, make its own copies."}),
    h("div",{class:"row"},go,msg));
}
function githubCard(){
  const D=Store.draft, rows=h("div",{class:"gh-rows"});
  D.categories.forEach(c=>{ const has=!libIndex||libIndex.folders.includes(c.id);
    rows.append(h("div",{class:"gh-row"},h("span",{text:c.label}),h("code",{text:"public/library/"+c.id}),
      h("a",{class:"btn sm",href:has?ghUpload(c.id):ghNewFolder(c.id),target:"_blank",rel:"noopener",html:has?IC.up+"Upload files":IC.plus+"Create folder"}))); });
  return card("Add files on GitHub",
    h("p",{class:"adm-intro",text:"Pick a category, drop your files on the GitHub page that opens, and press Commit changes. The site redeploys in about two minutes; then press Check GitHub for new files (or reopen the studio) and they appear above with the right category."}),
    h("p",{class:"hint",text:"Images: jpg, png, webp, gif, avif, svg. Video: mp4 or webm. Articles: pdf. GitHub takes up to 25 MB per file, so compress videos first."}),rows);
}
/* Library › Categories (the editor lives in catpanel.js; the Library opens it from its category strip). */
/** Library → Edit categories, opened from elsewhere (Services and categories points here for Library folders). */
function openLibraryFolders(){ LIB.editCats=true; openPanel("media"); }
function categoriesCard(onChange){ return card("Categories",categoryEditor(onChange)); }

/* ================= BLOG ================= */
const todayIso=()=>new Date().toISOString().slice(0,10);
/** A new, unpublished post added to the draft (Blog's New post, and Quick mode's Add news). */
function blankPost(D,kind="article"){ let n=1; while (D.posts.some(p=>p.slug==="new-post-"+n)) n++; const p={id:uid("p"),slug:"new-post-"+n,kind,title:"New post",date:todayIso(),category:"",tags:[],author:D.site.brand||"",cover:"",excerpt:"",body:"",published:false,publishAt:"",hideAt:""}; D.posts.push(p); return p; }
function panelBlog(body){
  const D=Store.draft; styleDefaults(D);
  const onPage=D.pages.find(p=>p.sections.some(s=>s.type==="blog"&&!s.hidden&&styleKind(s)!=="slider"))||D.pages.find(p=>p.sections.some(s=>s.type==="blog"));
  body.append(h("p",{class:"adm-intro",text:"Write posts here. Published posts appear on every page that has a Blog posts section"+(onPage?" (now: "+plain(onPage.title)+")":"; add one under Pages")+", newest first, each at its own address. Drafts are only visible in Preview → Full page."}),h("div",{class:"imp-links"},importLink("posts","Import posts from a file")));
  const several=postsBulkButton(()=>openPanel("blog"));
  if (several) body.append(h("div",{class:"mk-cta"},several,h("span",{class:"hint",text:"Tick many posts to delete, duplicate, publish or unpublish in one go."})));
  const bulk=postsBulkCard(()=>openPanel("blog")); if (bulk){ body.append(bulk); return; }
  body.append(comingUp(D),newsSetup(D),articleCard(),card("Articles without a cover",fieldsFor(D.motion.deco,[["postCovers","select","When an article has no cover picture",{options:OPT.postCovers,wide:true,hint:"The picture comes from the article's own category first, then from the group it is in. It follows Library → Pictures for the website.",aka:["automatic cover","article cover","news cover"]}]])));
  const sorted=()=>D.posts.slice().sort(byNewest);
  const stateWord=p=>{ const st=postState(p); return st==="draft"?"Draft · ":st==="scheduled"?"Scheduled "+fmtWhen(p.publishAt)+" · ":st==="ended"?"Taken down · ":""; };
  masterDetail(body,{items:sorted,selKey:"blog",label:p=>(postKind(p)==="news"?"News: ":"")+(plain(p.title)||"Untitled"),kind:p=>stateWord(p)+(fmtDate(p.date)||"No date"),addLabel:"New post",
    onAdd:()=>blankPost(D),
    detail:(p,redrawList)=>{
      const slug=h("input",{type:"text",value:p.slug||"",id:uid("f")}), hint=h("span",{class:"hint",text:"The post's address: #post/"+(p.slug||"")});
      slug.addEventListener("change",()=>{ const v=slugify(slug.value); if (!v||D.posts.some(x=>x!==p&&x.slug===v)){ hint.textContent="That address is taken or empty."; hint.style.color="var(--bad)"; slug.value=p.slug; return; } p.slug=v; slug.value=v; hint.style.color=""; hint.textContent="The post's address: #post/"+v; touch(); });
      const meta=fieldsFor(p,[["title","text","Title",{wide:true,rename:true}],["kind","select","Kind",{options:POST_KINDS}],["published","toggle","Published (visible to visitors)"],["featured","toggle","Featured",{hint:"The big story at the top of the News page, and first in a news slider set to show Featured posts."}],["date","date","Date"],["category","category","Category"],["author","text","Author"],["tags","strings","Tags (one per line)"],["excerpt","area","Short summary for the list",{wide:true}],["cover","media","Cover image",{wide:true,allowNone:true}],["noAutoCover","toggle","No automatic cover for this post"]],
        (v,k)=>{ if (k==="cover"||k==="category"||k==="noAutoCover") drawAuto(); if (k==="title"&&/^new-post-\d+$/.test(p.slug||"")){ const s=slugify(p.title); if (s&&!D.posts.some(x=>x!==p&&x.slug===s)){ p.slug=s; slug.value=s; hint.textContent="The post's address: #post/"+s; } } redrawList(); });
      const autoBox=h("div",{class:"field wide"}); // what an article without a cover shows on the site
      const drawAuto=()=>{ autoBox.textContent=""; const own=p.cover&&D.media.some(m=>m.id===p.cover); if (own){ autoBox.hidden=true; return; } autoBox.hidden=false;
        const id=postCovers(D).get(p.id), n=id&&mediaNode(D,id,{w:240,hh:150});
        const why=p.noAutoCover||(D.motion.deco||{}).postCovers==="off"?"No cover: automatic covers are off"+(p.noAutoCover?" for this post.":" (News and articles, at the top).")
          :!p.category?"No cover yet. Choose a category and the site takes a cover from its pictures.":id?"Automatic cover from its category. Pick a cover above to use your own.":strictMarked(D)?"No cover: no picture in this category or its group is marked For the website (Library).":"No cover: this category has no pictures yet.";
        if (n){ n.style.width="100%"; n.style.height="100%"; n.style.objectFit="cover"; } if (n) autoBox.append(h("div",{class:"auto-cover",style:"width:160px;aspect-ratio:16/10;overflow:hidden;border-radius:8px;position:relative"},n)); autoBox.append(h("span",{class:"hint",text:why})); };
      drawAuto(); meta.append(autoBox);
      meta.prepend(h("div",{class:"field"},h("label",{for:slug.id,text:"Address"}),slug,hint));
      return [
        card(h("span",{class:"grow"},"Post"),h("button",{class:"btn sm",type:"button",html:IC.eye+"Preview post",onclick:()=>{ Site.preview=true; location.hash="post/"+encodeURIComponent(p.slug||p.id); }}),meta),
        scheduleCard(p,redrawList),
        articleSectionsCard(p),
        (()=>{ /* the whole text as one box, for editing it all at once; the Sections card above follows when this closes */
          const d=h("details",{class:"card-a ar-raw"},h("summary",{text:"Edit the whole text as one box (advanced)"}));
          d.addEventListener("toggle",()=>{ if (d.open){ if (d.childNodes.length<2) d.append(fieldsFor(p,[["body","prose","Body",{wide:true}]])); } else if (d.childNodes.length>1) openPanel("blog"); });
          return d; })(),
        h("div",{},h("button",{class:"btn danger sm",type:"button",text:"Delete post",onclick:e=>confirmInline(e.currentTarget,"Delete this post? This can't be undone after publishing.",()=>{ D.posts.splice(D.posts.indexOf(p),1); touch(); openPanel("blog"); })}))
      ];
    }});
}
/* ---------- news slider on Home and the News page layout (newsviews.js) in one press each ---------- */
function newsSetup(D){
  const home=D.pages.find(p=>p.id===D.site.homePage)||D.pages[0], blogs=D.pages.flatMap(p=>p.sections.filter(s=>s.type==="blog").map(s=>[p,s]));
  const slider=home&&home.sections.find(s=>s.type==="blog"&&styleKind(s)==="slider"), list=blogs.find(([p,s])=>styleKind(s)!=="slider");
  const box=h("div",{class:"imp-links",style:"display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px"});
  if (home&&!slider) box.append(h("button",{class:"btn sm",type:"button",text:"Add a news slider to "+plain(home.title),title:"Puts a Blog posts section in Slider style on the home page. A section there labelled \"news\" is hidden (not deleted) and the slider takes its place, heading and label.",onclick:()=>{
    const old=home.sections.find(s=>s.anchor==="news"&&s.type!=="blog"&&!s.hidden), at=old?home.sections.indexOf(old)+1:home.sections.length;
    const sec={id:uid("s"),type:"blog",...SECTION_BLANK.blog(),style:"slider",limit:5,filters:false,title:old&&(old.eyebrow||old.title)?(old.eyebrow||old.title):"Latest news",anchor:old?"news":"news-slider"};
    if (old){ old.hidden=true; old.anchor="news-old"; }
    home.sections.splice(at,0,sec); touch(); toast("Added a news slider to "+plain(home.title)+(old?" in place of its news section (hidden, not deleted).":".")+" Settings: Pages → "+plain(home.title)+"."); openPanel("blog"); }}));
  else if (slider) box.append(h("span",{class:"hint",text:"Home has a news slider: Pages → "+plain(home.title)+" → Blog posts."}));
  if (list&&list[1].style!=="magazine") box.append(h("button",{class:"btn sm",type:"button",text:"Use the News page layout on "+plain(list[0].title),title:"The featured story with the latest beside it, then a row per category and the earlier posts.",onclick:()=>{ list[1].style="magazine"; list[1].limit=0; touch(); toast("The "+plain(list[0].title)+" page now uses the News page layout. Style can be changed back under Pages."); openPanel("blog"); }}));
  const has=blogState(D); // a site without a page for its posts gets one in a press
  if (!has.page) box.prepend(h("button",{class:"btn sm primary",type:"button",text:"Add a blog page",title:"An Articles page in the menu"+(has.home?"":", and the three latest on the home page"),onclick:()=>{ addBlog(D,()=>uid("s")); touch(); toast("Articles page added to the draft. Change it under Pages."); openPanel("blog"); }}));
  return box;
}
/* ---------- scheduling (schedule.js): "Show from" and "Hide after" ---------- */
const fmtWhen=iso=>{ const t=Date.parse(iso||""); if (!isFinite(t)) return ""; const d=new Date(t); return d.toLocaleDateString("en",{day:"numeric",month:"short"})+" "+d.toLocaleTimeString("en",{hour:"2-digit",minute:"2-digit"}); };
function whenField(p,key,label,hint,onChange){
  const id=uid("f"), i=h("input",{id,type:"datetime-local",value:toLocalInput(p[key])});
  const clear=h("button",{class:"btn sm",type:"button",text:"Clear",hidden:!p[key],onclick:()=>{ p[key]=""; i.value=""; clear.hidden=true; touch(); onChange(); }});
  i.addEventListener("change",()=>{ p[key]=fromLocalInput(i.value); clear.hidden=!p[key]; touch(); onChange(); });
  i.style.maxWidth="260px";
  return h("div",{class:"field wide"},h("label",{for:id,text:label}),h("div",{style:"display:flex;gap:8px;align-items:center;flex-wrap:wrap"},i,clear),h("span",{class:"hint",text:hint}));
}
function scheduleCard(p,redrawList){
  const note=h("p",{class:"hint",role:"status",style:"margin:0"});
  const draw=()=>{ const st=postState(p), tz=Intl.DateTimeFormat().resolvedOptions().timeZone||"your time";
    note.textContent=st==="draft"?"Not published yet: switch on Published above, then press Publish. With a Show from time it stays hidden until then."
      :st==="scheduled"?"Scheduled: it appears on the site by itself "+untilText(p.publishAt)+" ("+fmtWhen(p.publishAt)+", "+tz+"). Press Publish once so the site has it; nothing else is needed."
      :st==="ended"?"Taken down: its Hide after time has passed, so visitors don't see it."
      :p.hideAt?"Live now, until "+fmtWhen(p.hideAt)+".":"Live now (after you press Publish).";
    note.style.color=st==="scheduled"?"var(--accent)":""; };
  const change=()=>{ draw(); redrawList(); };
  draw();
  const plan=h("button",{class:"btn sm",type:"button",html:IC.plus+"Plan a social post for that day",title:"Adds a planned post for each switched-on platform to Social › Calendar on the day it goes live",onclick:async()=>{
    const day=(p.publishAt?toLocalInput(p.publishAt).slice(0,10):"")||p.date||todayIso();
    const { loadSocial, scheduleSocialSave, Social }=await import('./store'); const soc=await import('./social'); await loadSocial();
    const D=Store.draft, S=Social.data, src=soc.socialSources(D).find(x=>x.key==="post:"+(p.id||p.slug)); if (!src){ toast("Save the post first."); return; }
    let n=0; soc.PLATFORMS.forEach(([pl])=>{ if (!S.platforms[pl].on) return; n++;
      S.posts.push(soc.newEntry({ date:day, time:p.publishAt?toLocalInput(p.publishAt).slice(11,16):"", platform:pl, source:src.key, label:src.label, topic:"blog", image:p.cover||"", format:S.platforms[pl].format,
        en:soc.buildCaption(D,S,{...src,draft:false},pl,"en").text, ar:soc.buildCaption(D,S,{...src,draft:false},pl,"ar").text })); });
    scheduleSocialSave(); toast(n?"Planned "+n+(n===1?" post":" posts")+" on "+day+" in Social › Calendar.":"Every platform is switched off in Social settings."); }});
  return card("When it shows",h("div",{class:"fields"},
    whenField(p,"publishAt","Show from (empty: as soon as it's published)","Before this time visitors don't see it; it appears by itself.",change),
    whenField(p,"hideAt","Hide after (optional)","For news that goes out of date: it comes down by itself.",change)),note,h("div",{style:"margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"},plan,
    h("button",{class:"btn sm",type:"button",html:IC.plus+"Make social posts",title:"Pictures for each network, captions and a short video from this post, in Social › Make a post",onclick:()=>{ if (!(p.id||p.slug)){ toast("Save the post first."); return; } openPost("post:"+(p.id||p.slug)); }})));
}
function comingUp(D){
  const list=upcoming(D.posts); if (!list.length) return h("span");
  return card(h("span",{class:"grow"},"Coming up"),h("span",{class:"mono",text:list.length+" scheduled"}),
    h("div",{class:"list"},...list.map(p=>h("button",{class:"li",type:"button",onclick:()=>{ Admin.sel.blog=p.id; openPanel("blog"); }},h("span",{text:(postKind(p)==="news"?"News: ":"")+plain(p.title)}),h("small",{text:fmtWhen(p.publishAt)+" · "+untilText(p.publishAt)})))),
    h("p",{class:"hint",style:"margin:0",text:"These appear on the site by themselves at their time. Press Publish after scheduling so the live site has them."}));
}
/* Large text editor with a formatting guide and an "insert from library" helper. */
function proseField(obj,key,id,set,label="Text"){
  const t=h("textarea",{id,class:"prose-edit",rows:16}); t.value=obj[key]??"";
  t.addEventListener("input",()=>set(t.value));
  const pick=h("select",{"aria-label":"Insert from library"}); pick.append(h("option",{value:"",text:"Insert image or video from the library…"}));
  libFilter(Store.draft.media,{kinds:["image","video","scene"]}).forEach(m=>pick.append(h("option",{value:m.id,text:(categoryLabel(Store.draft,m.category)?categoryLabel(Store.draft,m.category)+" · ":"")+m.label})));
  pick.addEventListener("change",()=>{ if (!pick.value) return; const ins="\n\n[["+pick.value+"|]]\n\n", a=t.selectionStart??t.value.length; t.value=t.value.slice(0,a)+ins+t.value.slice(a); pick.value=""; set(t.value); t.focus(); });
  return h("div",{class:"prose-wrap"},expandable(t,label,{rich:true}),h("div",{class:"prose-tools"},pick,h("span",{class:"hint",text:"Empty line = new paragraph · ## Heading · - list item · > quote · **bold** · *italic* · [text](https://…)"})));
}


/* ================= HOW YOUR SITE LOOKS =================
   One sample page in the live preview with every default at work: carousels, page openings, titles, sections, blocks,
   flows, buttons, modals, colours and type (styleguide.js). It lives only in the preview: never saved, never published. */
function showLook(){ if (LP) LP.showPage(STYLE_PAGE); }
/** Design → Colours: opens "Where each colour goes" (colourmapui.js), dark and light side by side, each colour changeable there. */
function colourMapCard(){
  return h("div",{class:"look-card cm-open"},
    h("div",{},h("strong",{text:"Where each colour goes"}),h("span",{class:"look-sub",text:"See a sample of your site in dark and light mode with your colours. Point at a colour to see every part it changes, and change it right there."})),
    h("button",{class:"btn sm primary",type:"button",html:IC.eye+"Show me",onclick:()=>openColourMap()}));
}
function lookCard(){
  return h("div",{class:"look-card"},
    h("div",{},h("strong",{text:"How your site looks"}),h("span",{class:"look-sub",text:"See every default on one sample page: all your carousels, sections, saved sections, flows, buttons, pop-ups, colours and text. It follows your draft as you change settings here. Only you see it."})),
    h("button",{class:"btn sm primary",type:"button",html:IC.eye+"Show me",onclick:showLook}));
}

/* ================= QUICK CREATE =================
   New flows, modals and pages can be made from the "New" menu at the top of the studio, from any flow picker,
   and from any button's action (Open modal / Go to page → New). Pages come from simple templates. */
function makeFlow(D,name="New flow"){
  const f={id:uid("f"),name,separator:"none",size:"m",progress:false,display:"row",design:"row",center:"",spin:false,details:true,numbers:false,look:"show",auto:5,picSide:"",anim:{...D.motion.flow},custom:{anim:false,colors:false},colors:{},
    items:[{id:uid("x"),kind:"button",label:"First",icon:"",svg:"",showIndex:false,detail:"",action:A(),anim:null},{id:uid("x"),kind:"button",label:"Second",icon:"",svg:"",showIndex:false,detail:"",action:A(),anim:null}]};
  D.flows.push(f); return f;
}
function makeModal(D,type=1){
  const m={id:uid("md"),name:type===5?"New pop-up with sections":"New pop-up",type,kicker:"",title:"New pop-up",text:"",media:type===5?[]:[D.media[0]?.id||""],caption:[],flowId:"",more:{label:type===5?"":"More",action:A()}};
  if (type===5) m.sections=[{id:uid("s"),type:"article",anchor:"start",...SECTION_BLANK.article()}];
  D.modals.push(m); return m;
}
/** Asks for a real name, then makes a pop-up / a page and hands it on. */
function askPopup(D,type,done){ askName({what:"pop-up",taken:D.modals.map(x=>x.name),yes:n=>{ const m=makeModal(D,type); m.name=n; m.title=n; done(m); }}); }
function askPage(D,kind,done,suggest=""){ askName({what:"page",suggest,taken:D.pages.map(p=>p.title),note:"It shows in the menu, in the web address and in every list.",yes:n=>done(makePage(D,kind,n))}); }
/** A new modal holding what is picked in the ＋ gallery (a saved section, a ready-made part, a recipe or a plain section). */
function modalFromGallery(D,done,filter="all"){
  openQuickAdd({inModal:true,newModal:true,filter,where:"Starts a new pop-up with what you pick: a ready-made pop-up, or any part. Add more to it later under Pop-ups, with ＋.",onAdd:(sec,entry)=>{
    const mt=entry&&entry.kind==="modal"?MODAL_TEMPLATES.find(x=>x.id===entry.id):null;
    askName({what:"pop-up",suggest:mt?mt.name:entry&&entry.label?String(entry.label).replace(/\s*\(.*$/,"").split(":")[0]:"",taken:D.modals.map(x=>x.name),yes:name=>{
      const m=makeModal(D,5); m.sections=Array.isArray(sec)?sec:[sec]; m.name=name; m.title="";
      if (m.sections[0] && !m.sections[0].anchor) m.sections[0].anchor="start";
      done(m); }}); }});
}
/** "＋ New modal" menu: one of the five types, or built from blocks. done(modal) runs after it is made. */
function newModalMenu(D,done,{label="＋ New"}={}){
  const s=h("select",{"aria-label":"Make a new pop-up",title:"Make a new pop-up"},h("option",{value:"",text:label}),
    h("optgroup",{label:"Build from sections"},h("option",{value:"modal:main",text:"Service pop-up (complete, from a service)…"}),h("option",{value:"modal:ready",text:"Ready-made pop-up (service, gallery, video, quote…)…"}),h("option",{value:"modal:gallery",text:"From a saved section, ready-made part or recipe…"})),
    h("optgroup",{label:"Start from a type"},...OPT.modalTypes.map(([v,l])=>h("option",{value:"modal:"+v,text:l}))));
  s.addEventListener("change",()=>{ const v=s.value.split(":")[1]; s.value=""; s._tpSync?.(); if (!v) return;
    if (v==="main") openMain("popup",done); else if (v==="gallery") modalFromGallery(D,done); else if (v==="ready") modalFromGallery(D,done,"modal"); else askPopup(D,+v,done); });
  const w=typePicker(s,{kind:"create",action:true}); w.classList.add("new-modal"); return w;
}
const PAGE_TEMPLATES=[["blank","Page (hero)"],["service","Service page (hero, services list, quote form)"],["catalog","Catalog page (hero, catalog, quote form)"],["article","Article page (hero and text)"],...shownStarters().map(p=>[p.id,p.label])];
function makePage(D,kind="blank",name=""){
  const title=name?titleWith(null,name):"New page";
  let n=1; while (D.pages.some(p=>p.id==="page-"+n)) n++; const id=name&&addressFrom(title,D.pages.map(p=>p.id))||"page-"+n;
  const hero={id:uid("s"),type:"hero",...SECTION_BLANK.hero(),height:kind==="blank"?"tall":"compact"};
  const quote=()=>({id:uid("s"),type:"quote",...SECTION_BLANK.quote()});
  if (kind==="service"||kind==="catalog"||kind==="services2") hero.button={label:"Request a Quote",action:{type:"page",target:id,section:"quote"}};
  const sections=kind==="service"?[hero,{id:uid("s"),type:"features",anchor:"services",...SECTION_BLANK.features(),items:[{title:"First service",text:"",icon:""},{title:"Second service",text:"",icon:""},{title:"Third service",text:"",icon:""}]},quote()]
    :kind==="catalog"?[hero,{id:uid("s"),type:"catalog",...SECTION_BLANK.catalog()},quote()]
    :kind==="article"?[hero,{id:uid("s"),type:"article",...SECTION_BLANK.article()}]
    :PAGE_STARTERS.some(x=>x.id===kind)?(PAGE_STARTERS.find(x=>x.id===kind).noHero?starterSections(kind):[Object.assign(hero,starterHero(kind)),...starterSections(kind)]):[hero]; // page starters made of block templates (blocks.js); noHero = it starts with its own hero
  const p={id,title,nav:kind==="blank",layout:"cinematic",sections}; const st=PAGE_STARTERS.find(x=>x.id===kind); if (st&&st.theme) applyPageTheme(p,st.theme); D.pages.push(p); return p;
}
/** ＋ New page: one window (Omar 21 Dec): plan it with me, from a service, a ready-made starter, Da Vinci. */
function openNewPage(start){
  const D=Store.draft, svc=hasServices(D);
  const door=(t,say,fn,off)=>h("button",{type:"button",class:"pp-tile np-door",disabled:off||null,onclick:fn},h("b",{text:t}),h("small",{text:off||say}));
  const starters=h("div",{class:"np-starters",hidden:true},h("p",{class:"hint",text:"Pick a starter. It is made with sample words for you to change."}),
    h("div",{class:"pp-tiles"},...PAGE_TEMPLATES.map(([v,l])=>h("button",{type:"button",class:"pp-tile",onclick:()=>{ close(); askPage(D,v,p=>{ Admin.sel.pages=p.id; touch(); openPanel("pages"); toast("“"+plain(p.title)+"” made. Undo takes it back."); }); }},h("b",{text:l.replace(/ \(.*$/,"")}),/\(/.test(l)?h("small",{text:l.replace(/^[^(]*\(/,"").replace(/\)$/,"")}):null))));
  const spots=h("div",{class:"np-starters",hidden:true},h("p",{class:"hint",text:"It starts switched off. Set its dates and words, then turn it on and Publish."}),
    spotTiles(p=>{ close(); Admin.sel.pages=p.id; openPanel("pages"); toast("New Spotlight page made, switched off. Undo takes it back."); }));
  const styles=h("div",{class:"np-starters",hidden:true},h("p",{class:"hint",text:"Seven whole looks. Pick a page: it comes with its sections, look and pop-ups. Colours are in Design → Whole look."}),
    ...STYLES.map(st=>h("div",{class:"np-style"},h("b",{text:st.label}),h("small",{class:"hint",text:st.best}),h("div",{class:"pp-tiles"},...st.pages.map(([k,l])=>h("button",{type:"button",class:"pp-tile",onclick:()=>{ close(); makeStylePage(k); }},h("span",{class:"sty-pic",html:starterDrawing(k)}),h("b",{text:l})))))));
  const ready=h("div",{hidden:true});
  const main=mainTiles(()=>close());
  const doors=h("div",{class:"pp-tiles"},
    door("One of seven site styles","On press, On screen, On show, On the wall and more: a home, about or service page.",()=>{ doors.hidden=true; styles.hidden=false; }),
    door("Plan it with me","A few questions, then a list of sections to tick.",()=>{ close(); openPagePlan(); }),
    door("From a service","A page that follows a service in your tree and keeps up with it.",()=>{ close(); createFromServices(); },svc?"":"Add services in Services and categories first."),
    door("Ready pages","Questions, Team, Clients, Testimonials, Our work, How we work, Downloads, Thank you, Page not found. In the site’s look or any style.",()=>{ doors.hidden=true; ready.replaceChildren(readyTiles(()=>close())); ready.hidden=false; }),
    door("Ready-made starter","Service, catalogue, pricing, events, offers, paper guides and more.",()=>{ doors.hidden=true; starters.hidden=false; }),
    door("Spotlight page","A temporary page instead of the site or before it: Coming soon, a greeting, a big offer.",()=>{ doors.hidden=true; spots.hidden=false; }),
    door("A Da Vinci page style","New whole-page looks nobody has yet, to keep and use on any page. Free.",()=>{ close(); openDaVinci({kind:"style"}); }),
    door("A whole page by Da Vinci","Three new pages to pick from, with your own words and pictures. Free.",()=>{ close(); openDaVinci({kind:"page"}); }),
    ...(myPages(D).length?[door("A page you liked","One you kept with a thumbs up in Da Vinci, filled from a service you choose.",()=>{ close(); openDaVinci({kind:"page",kept:true}); })]:[]));
  const more=h("details",{class:"mt-more"},h("summary",{text:"More ways to start (plan with me, site styles, ready pages, starters, Spotlight, Da Vinci)"}),doors,styles,starters,ready,spots);
  more.addEventListener("toggle",()=>{ if (!more.open){ doors.hidden=false; [styles,starters,ready,spots].forEach(x=>{ x.hidden=true; }); } });
  const close=askConfirm({title:"New page",titleAr:"صفحة جديدة",msg:"Pick a complete page. You see it with your own words and pictures before it is made.",yesLabel:"Blank page",noLabel:"Cancel",extra:[main,more],
    yes:()=>{ setTimeout(()=>askPage(D,"blank",p=>{ Admin.sel.pages=p.id; touch(); openPanel("pages"); toast("“"+plain(p.title)+"” made. Undo takes it back."); }),0); }});
  if (start==="spot"){ more.open=true; main.hidden=true; doors.hidden=true; spots.hidden=false; }
}
const TEMPLATES_NEW=()=>shownTemplates().map(t=>h("option",{value:"block:"+t.id,text:t.label}));
/** The "New" menu in the studio's top bar. */
const D0=()=>Store.draft;
function newMenu(){
  const s=h("select",{class:"new-menu","aria-label":"Make something new"},h("option",{value:"",text:"＋ New…"}),
    h("optgroup",{label:"Try first (only you see it)"},h("option",{value:"try:new",text:"Try a section or carousel on the Test page…"})),
    hasServices(D0())?h("optgroup",{label:"From your services"},h("option",{value:"svc:pick",text:"Create from services (page, pop-up, carousel, tabs, section)…"})):null,
    h("optgroup",{label:"Da Vinci (new designs, free)"},...[["section","A new section…"],["carousel","A new carousel…"],["flow","A new flow…"],["page","A whole new page…"],["style","A new page style…"]].map(([v,l])=>h("option",{value:"dv:"+v,text:l}))),
    h("optgroup",{label:"Page"},...MAIN_TEMPLATES.filter(t=>t.kind==="page").map(t=>h("option",{value:"main:"+t.id,text:t.label})),h("option",{value:"newpage:open",text:"More page starts… (plan it with me, starters, Da Vinci)"})),
    h("optgroup",{label:"Saved section (use it on any page)"},...TEMPLATES_NEW()),
    h("optgroup",{label:"Pop-up"},h("option",{value:"main:popup",text:"Service pop-up (complete, from a service)…"}),h("option",{value:"modal:ready",text:"Ready-made pop-up (service, gallery, video, quote…)…"}),h("option",{value:"modal:gallery",text:"Pop-up built from sections…"}),...OPT.modalTypes.map(([v,l])=>h("option",{value:"modal:"+v,text:l}))),
    h("optgroup",{label:"Flow"},h("option",{value:"flow:row",text:"Flow (row of items)"}),h("option",{value:"flow:tabs",text:"Flow as tabs"}),h("option",{value:"flow:reveal",text:"Flow that reveals parts of a section"}),
      h("option",{value:"flow:orbit",text:"Flow in a circle"}),h("option",{value:"flow:timeline",text:"Flow as a vertical timeline"}),h("option",{value:"flow:path",text:"Flow as a step path"}),h("option",{value:"flow:comb",text:"Flow as a honeycomb"}),h("option",{value:"flow:gears",text:"Flow as a gearbox"})));
  s.addEventListener("change",()=>{ const [k,v]=s.value.split(":"); s.value=""; s._tpSync?.(); const D=Store.draft; if (!k) return;
    if (k==="svc"){ createFromServices(); return; }
    if (k==="newpage"){ openNewPage(); return; }
    if (k==="try"){ tryNew(); return; }
    if (k==="main"){ openMain(v); return; }
    if (k==="dv"){ openDaVinci({kind:v}); return; }
    if (k==="page")askPage(D,v,p=>{ Admin.sel.pages=p.id; touch(); openPanel("pages"); toast("“"+plain(p.title)+"” made."); });
    else if (k==="block")newSaved(v);
    else if (k==="modal"){ const go=m=>{ Admin.sel.modals=m.id; touch(); openPanel("modals"); toast("New pop-up made. Attach it to any button: action Open pop-up."); }; if (v==="gallery") modalFromGallery(D,go); else if (v==="ready") modalFromGallery(D,go,"modal"); else askPopup(D,+v,go); }
    else { const dz=["orbit","timeline","path","comb","gears"].includes(v); askName({what:"flow",taken:D.flows.map(x=>x.name),yes:name=>{ const f=makeFlow(D,name); f.display=dz?"row":v; if (dz){ f.design=v; f.items.push({id:uid("x"),kind:"button",label:"Third",icon:"",svg:"",showIndex:false,detail:"",action:A(),anim:null}); f.items.forEach(x=>{ x.kind="button"; }); } Admin.sel.flows=f.id; touch(); openPanel("flows"); toast("New flow made. Use it from any section (Name, link and category → Flow under this section)."); }}); } });
  return typePicker(s,{kind:"create",action:true});
}
/** Labelled sections a button can travel to: a page's sections, a modal's sections or its services (Type 4). */
function sectionLabels(D,type,id){
  const sec=x=>[labelKey(x.anchor)||x.id,(plain(x.anchor)?plain(x.anchor)+" · ":"")+secTitle(x)];
  if (type==="page"){ const p=D.pages.find(x=>x.id===id); return p?(p.sections||[]).filter(x=>x.type!=="heroCarousel").map(sec):[]; }
  const m=D.modals.find(x=>x.id===id); if (!m) return [];
  return [...(m.type===4?(m.services||[]).map(x=>[labelKey(x.anchor||x.title),plain(x.title)||"Service"]):[]),...(m.sections||[]).map(sec)];
}
/* ================= SECTION LIST =================
   Pages and modals share one editor: sections in order, each with Shown / Hidden, duplicate and remove,
   its own settings, and the same folds for what every section can have. */
/** The category of the page ("page:<id>") or pop-up a section goes on: a Da Vinci design takes its words from it. */
const catOfHost=(D,host)=>{ const [k,id]=String(host).split(":"), x=(k==="modal"?D.modals:D.pages).find(y=>y&&y.id===id); return x&&x.category||(D.categories.find(c=>k==="page"&&c.page===id)||{}).id||""; };
const savedOf=id=>{ const D=Store.draft, b=(D.blocks||[]).find(x=>x&&x.id===id); return b?b.section:(D.adCarousels||[]).find(x=>x&&x.id===id)||null; };
const hostOf=(D,host)=>{ const [k,id]=String(host).split(":"); return (k==="modal"?D.modals:D.pages).find(y=>y&&y.id===id)||null; };
/** A new section gets a real name before it goes in (one tap keeps the suggestion). Linked saved sections have theirs; a set of
    sections is named by itself. On a page it can go to the Test page first. */
function nameSection(ns,entry,host,list,done){
  const what=s=>(SECTION_TYPES[s.type]||{}).label||"section";
  if (Array.isArray(ns)){ const had=[...list]; ns.forEach(s=>{ if (s.type!=="block"&&!plain(s.name)){ s.name=sectionSuggest(host,what(s),had); had.push(s); } }); done(ns); return; }
  if (ns.type==="block"||isTest(host)){ done(ns); return; }
  askName({what:ns.type==="heroCarousel"?"carousel":"section",suggest:plain(ns.name)&&!nameIssue(ns.name)?plain(ns.name):sectionSuggest(host,entry&&entry.kind!=="block"&&entry.label||what(ns),list),taken:list.map(s=>s.name||""),yesLabel:"Add it",note:"Only you see this name. It helps you find the section in the lists.",
    onTry:host&&D0().pages.includes(host)?n=>tryIt(ns,n):null,yes:n=>{ ns.name=n; done(ns); }});
}
/** Pick anything new and see it on the Test page, full screen. */
function tryNew(){ openQuickAdd({where:"Goes on the Test page, which only you see",category:catOfHost(D0(),"page:"+(D0().site.homePage||"")),onAdd:ns=>tryIt(ns)}); }
function sectionsEditor(list,{inModal=false,onVis=()=>{},host=""}={}){
  const D=Store.draft, secs=h("div",{class:"sub-list qa-list"}), visBar=h("div",{class:"vis-bar",role:"status"});
  const newer=h("div",{class:"nw-top"});
  let selecting=false; const picked=new Set(); // Select several
  const drawVis=()=>{ visBar.textContent=""; onVis(); newer.replaceChildren(...[newerLine(hostOf(D,host),()=>drawSecs())].filter(Boolean)); const hid=list.filter(s=>s.hidden).length, all=list.length;
    visBar.append(...[h("span",{class:"vis-count"},h("b",{text:String(all-hid)})," shown",hid?h("span",{class:"warn"}," · ",h("b",{text:String(hid)})," hidden"):" · none hidden"),
      hid?h("button",{class:"btn sm",type:"button",html:IC.eye+"Show all",onclick:()=>{ list.forEach(s=>{ s.hidden=false; }); drawSecs(); touch(); toast("Every section is shown."); }}):null,
      list.length>1?h("button",{class:"btn sm"+(selecting?" primary":""),type:"button",html:IC.check+(selecting?"Selecting…":"Select several"),"aria-pressed":String(selecting),title:"Tick several sections to hide, move, duplicate, restyle, save or remove them together",onclick:()=>{ selecting=!selecting; if (!selecting) picked.clear(); drawSecs(); }}):null,
      list.length>1?h("button",{class:"btn sm",type:"button",text:"Fold all",title:"Close every section to one line, to see the whole page and reorder it",onclick:()=>secs.querySelectorAll(":scope > .sub-item:not(.closed) > .sub-head").forEach(x=>x.click())}):null,
      h("span",{class:"hint",text:"Tap Shown or Hidden on a section to switch it. Hidden sections stay here and are not shown to visitors. Use ＋ between two sections to add one exactly there."})].filter(Boolean)); };
  /* the card for one section, its place in the list read when needed (the list changes under it) */
  const idx=s=>list.indexOf(s);
  const where=i=>{ const a=list[i-1], b=list[i]; return a&&b?"Between “"+shortName(a,secTitle)+"” and “"+shortName(b,secTitle)+"”":b?"At the top, above “"+shortName(b,secTitle)+"”":a?"At the end, after “"+shortName(a,secTitle)+"”":"The first section"; };
  /* Something new goes in at position i: open it, bring it into view and show it in the live preview */
  const addAt=i=>openQuickAdd({inModal,where:where(i),category:catOfHost(D,host),siblings:list,onAdd:(ns,entry,mode)=>nameSection(ns,entry,hostOf(D,host),list,ns=>{ const many=Array.isArray(ns)?ns.length:1; const at=insertAt(list,i,ns); ns=Array.isArray(ns)?ns[0]:ns; drawSecs(); touch();
    const el=secs.querySelector(':scope > .sub-item[data-sec="'+CSS.escape(ns.id)+'"]'); if (el){ el._open?.(); setTimeout(()=>el.scrollIntoView({behavior:"smooth",block:"start"}),60); }
    Admin.focusSec&&Admin.focusSec(ns.id);
    toast(many>1?"Added “"+entry.label.split(":")[0]+"”: "+many+" sections, from section "+(at+1)+". Change their words and pictures.":entry.kind==="block"?(mode==="copy"?"A copy was added as section "+(at+1)+". Edit it here.":"Saved section placed as section "+(at+1)+", linked. Edit it under Saved sections."):"Added “"+entry.label+"” as section "+(at+1)+". Change its words and pictures."); })});
  const moved=(s,t,info)=>{ drawSecs(); touch();
    if (t<0){ toast("Moved to "+(info.label||"the other place")+", at the end. Open it there to put it in place."); return; }
    const el=secs.querySelector(':scope > .sub-item[data-sec="'+CSS.escape(s.id)+'"]'); if (!el) return;
    if (info.keyboard){ const hd=el.querySelector(".handle"); if (hd) hd.focus({preventScroll:true}); }
    el.scrollIntoView({behavior:"smooth",block:"nearest"}); el.classList.add("qa-moved"); setTimeout(()=>el.classList.remove("qa-moved"),900);
    Admin.focusSec&&Admin.focusSec(s.id); };
  const drawSecs=()=>{ secs.textContent=""; secs.classList.toggle("qa-selecting",selecting); drawVis();
    list.forEach((s,i)=>{ const T=SECTION_TYPES[s.type]; if (!T) return;
      secs.append(gapButton("Add a section here: "+where(i).toLowerCase(),()=>addAt(idx(s))));
      const reopen=()=>{ drawSecs(); const el=secs.querySelector(':scope > .sub-item[data-sec="'+CSS.escape(s.id)+'"]'); if (el) el._open?.(); };
      const rename=()=>{ const t=c.querySelector(":scope > .sub-head .t"); if (t) t.textContent=(s.previewOnly?"[Preview only] ":"")+secTitle(s); };
      const c=subCard(s,{title:()=>(s.previewOnly?"[Preview only] ":"")+(s.type==="block"?placementTitle(s):secTitle(s)),kind:(s.type==="block"?(savedPanel(s.blockId)==="carouselLib"?"Linked carousel":"Linked saved section"):T.label)+(s.anchor?" · #"+plain(s.anchor):""),open:false,
        body:()=>s.type==="block"?placementBody(s,list,()=>{ drawSecs(); touch(); }):s.type==="heroCarousel"?carouselBody(s,{again:reopen,onName:rename,top:[secNameField(s,rename)],
            actions:[...(tabOk("carouselLib")?saveFromPage(s,list,drawSecs):[]),fillButton("section",s,reopen)].filter(Boolean)}):
          h("div",{class:"sec-body"},serviceTop(s),...withBackground(s,ex=>[h("div",{class:"sec-fill"},fillButton("section",s,reopen)),s.type==="services"&&s.source!=="tree"?oldListBanner(s,reopen):null,fieldsFor(s,secFields(T).main),
            ex({top:[secNameField(s,rename),saveAsBlockBar(s,list,drawSecs)],smart:smartBox(s,{open:true}),deco:decoParts(s,{G:Store.draft.motion.deco}),timing:secFields(T).timing})])),
        onRemove:()=>{ const j=idx(s); if (j>=0) list.splice(j,1); drawSecs(); touch(); },
        onToggleHidden:()=>{ s.hidden=!s.hidden; touch(); drawVis(); },
        onDuplicate:()=>{ const j=idx(s), c2=clone(s); c2.id=uid("s"); c2.hidden=!!s.hidden; if (c2.type!=="block") c2.name=uniqueName(plain(secTitle(s)),list.map(x=>x.name||"").concat(plain(secTitle(s)))); if (c2.anchor) c2.anchor=plain(c2.anchor)+"-copy"; list.splice(j+1,0,c2); drawSecs(); touch(); toast("Section duplicated. The copy is right below the original."); }});
      c.dataset.sec=s.id;
      /* Site style or Custom: a badge on the bar; it updates as the section's settings change */
      if (s.type!=="block"){ const hd0=c.querySelector(".sub-head"), bd=lookBadge({kind:"section",sec:s},{onChange:()=>{ const open=!c.classList.contains("closed"); drawSecs(); if (open){ const el=secs.querySelector(':scope > .sub-item[data-sec="'+CSS.escape(s.id)+'"]'); if (el) el._open?.(); } }}); bd.classList.add("ls-sec");
        if (hd0) hd0.insertBefore(bd,hd0.querySelector(".vis-pill")||null); const rs=()=>setTimeout(()=>bd._sync(),0); c.addEventListener("change",rs); c.addEventListener("click",rs); }
      /* "Newer design": this section, or the saved one it shows, still wears an older look */
      { const src=s.type==="block"?savedOf(s.blockId):s, mk=src&&newerMark({sec:src,saved:s.type==="block"?s.blockId:"",at:s.id},hostOf(D,host),drawSecs), hd1=c.querySelector(".sub-head"); if (mk&&hd1) hd1.insertBefore(mk,hd1.querySelector(".ls-sec,.vis-pill")||null); }
      /* Move menu (up, down, top, bottom, another page or modal) and arrow keys on the handle */
      const hd=c.querySelector(".sub-head"), rm=hd&&hd.querySelector(".x:last-of-type");
      if (hd) hd.insertBefore(moveButton({list,index:()=>idx(s),here:host,onMoved:(t,info)=>moved(s,t,info),extra:()=>sectionMenuItems(s,list,drawSecs)}),rm||null);
      if (selecting&&hd){ /* Select several: a tick box first, and a tap on the bar ticks instead of opening */
        const cb=h("input",{type:"checkbox",class:"qa-pick","aria-label":"Pick “"+secTitle(s)+"”"}); cb.checked=picked.has(s.id); c.classList.toggle("qa-on",cb.checked);
        const flip=()=>{ if (picked.has(s.id)) picked.delete(s.id); else picked.add(s.id); drawSecs(); };
        cb.addEventListener("click",e=>{ e.stopPropagation(); flip(); }); hd.prepend(cb);
        hd.addEventListener("click",e=>{ if (e.target.closest("button,input,.handle")) return; e.stopImmediatePropagation(); flip(); },true); }
      const handle=c.querySelector(".handle"); if (handle) keyboardMoves(handle,{list,index:()=>idx(s),onMoved:(t,info)=>moved(s,t,info)});
      secs.append(c); });
    if (selecting) secs.append(bulkBar(list,picked,{host,redraw:drawSecs,done:()=>{ selecting=false; picked.clear(); drawSecs(); }}));
    secs.append(h("div",{class:"sec-add qa-end"},
      h("button",{class:"btn primary",type:"button",html:IC.plus+"Add a section",title:"Pick from saved sections, ready-made templates and every section type",onclick:()=>addAt(list.length)}),
      h("span",{class:"hint",text:list.length?"Goes in at the end. To add between two sections, use the ＋ line between them.":"Pick a ready-made template, a saved section or a plain section."})));
    /* drag and drop: count only the section cards (the ＋ lines between them don't move) */
    if (Sortable) armedSortable(secs,{handle:".handle",draggable:".sub-item",animation:180,ghostClass:"sortable-ghost",
      onStart(){ secs.classList.add("qa-dragging"); }, onEnd(e){ secs.classList.remove("qa-dragging"); const a=e.oldDraggableIndex, b=e.newDraggableIndex; if (a==null||b==null||a===b) return; const [m]=list.splice(a,1); list.splice(b,0,m); drawSecs(); touch(); Admin.focusSec&&Admin.focusSec(m.id); }});
  };
  drawSecs();
  /* Arriving from Missing images: open that section and bring it into view */
  if (Admin.openSec){ const i=list.findIndex(s=>s.id===Admin.openSec); Admin.openSec=""; const el=i>=0?secs.querySelector(':scope > .sub-item[data-sec="'+CSS.escape(list[i].id)+'"]'):null;
    if (el){ el._open?.(); setTimeout(()=>{ revealEl(el,Admin.panel); el.scrollIntoView({behavior:"smooth",block:"start"}); },60); } }
  return {el:secs,visBar,newer,draw:drawSecs};
}
/** Pages → section → Background and edges: the section's own top and bottom edge (empty follows Design → Sections → Section edges). Also in Edit on page. */
function edgeFields(s,onChange=()=>{}){
  const D=Store.draft, G=siteEdges(D), nm=k=>((OPT.edgeShapes.find(x=>x[0]===k)||[k,k])[1]);
  return h("div",{class:"edge-fields"},
    h("p",{class:"hint",text:"Edge shapes: the top and bottom edge of this section. Site default now: "+edgeWords(G).toLowerCase()+". The first section on a page never gets a top edge."}),
    fieldsFor(s,[["edgeTop","select","Top edge",{options:[["","Site default ("+nm(G.top)+")"],...OPT.edgeShapes]}],["edgeBottom","select","Bottom edge",{options:[["","Site default ("+nm(G.bottom)+")"],...OPT.edgeShapes]}],
      ["edgeSize","number","Height in px (empty follows the site)",{optional:true,min:10,max:400,step:5,placeholder:String(G.size)}],
      ["edgeFlip","select","Mirror left to right",{options:[["","Site default ("+(G.flip?"yes":"no")+")"],["false","No"],["true","Yes"]]}]],onChange));
}
/** Pages → section → Background and edges → Moving shapes and lines: the section's own shape and line (empty follows Design → Sections). */
function shapeFields(s,onChange=()=>{}){
  const G={...SHAPE_DEFAULTS,...((Store.draft.theme||{}).sections||{})}, nm=(list,k)=>((list.find(x=>x[0]===k)||[k,k])[1]);
  const box=h("details",{class:"adv shape-fields"},h("summary",{text:"Moving shapes and lines"+((s.shape||s.line)?" (own)":"")}));
  box.append(h("p",{class:"hint",text:"A soft shape that keeps changing behind this section, and a line down its side that draws itself as the visitor scrolls. Site default now: shape "+nm(SHAPE_KINDS,G.shape).toLowerCase()+", line "+nm(LINE_KINDS,G.line).toLowerCase()+"."}),
    fieldsFor(s,[["shape","select","Moving shape",{options:[["","Site default ("+nm(SHAPE_KINDS,G.shape)+")"],...SHAPE_KINDS],preview:false}],["shapeSide","select","Shape sits",{options:[["","Site default"],...SHAPE_SIDES],preview:false}],
      ["shapeColor","color","Shape colour (empty: site default or accent)",{optional:true,placeholder:"Default",globalLabel:"Default"}],["shapeSize","number","Shape size in px (empty follows the site)",{optional:true,min:80,max:1200,step:20,placeholder:String(G.shapeSize)}],
      ["line","select","Line that draws itself",{options:[["","Site default ("+nm(LINE_KINDS,G.line)+")"],...LINE_KINDS],preview:false}],["lineSide","select","Line sits",{options:[["","Site default"],...SHAPE_SIDES],preview:false}],
      ["lineColor","color","Line colour (empty: site default or accent)",{optional:true,placeholder:"Default",globalLabel:"Default"}]],onChange));
  return box;
}
/** A Services section typed by hand: "Old, not linked to the tree", with a one-press switch (Pages and content → Services and categories lists them all). */
function oldListBanner(s,redraw){
  return h("div",{class:"old-banner"},h("b",{text:"Old, not linked to the tree"}),
    h("span",{class:"hint",text:" These services are typed here, so a new service doesn't show and a hidden one doesn't leave. Switch it to the tree and it fills itself (the typed groups are kept, unused)."}),
    h("button",{class:"btn sm primary",type:"button",text:"Switch to the tree",onclick:()=>{ s.source="tree"; if (s.category===undefined) s.category=""; if (!s.linkTo) s.linkTo="page"; touch(); redraw(); toast("It follows the services tree now. Pick where it starts from below, or leave it on the page's own category."); }}));
}
/** What every section can have: a label, a flow under it, its own look, a background effect, preview only. */
/** A section's boxes, words first (Pages → a section): Number only while numbering is on (Site basics → Languages and
   numbering), Timing sits in the Look fold. */
function secFields(T){
  const num=!!(Store.draft&&Store.draft.site&&Store.draft.site.showNumbers===true);
  return { main:T.fields.filter(f=>!(f[0]==="num"&&!num)&&f[1]!=="timing"), timing:T.fields.filter(f=>f[1]==="timing") };
}
/* A fold keeps its rare settings out of sight: the closed "Advanced" rows inside it hide behind one line at the end
   ("Show 3 advanced settings"), unless the Advanced switch in the tool row is on (it opens them all). */
function advFoot(fold){
  const btn=h("button",{type:"button",class:"linkish adv-foot"});
  const count=()=>[...fold.querySelectorAll("details.adv")].filter(d=>!d.open&&!d.parentElement.closest("details.adv")).length;
  const sync=()=>{ const n=count(); btn.hidden=!n||fold.classList.contains("adv-show");
    btn.textContent="Show "+(n===1?"1 advanced setting group":n+" advanced setting groups"); };
  btn.addEventListener("click",()=>{ fold.classList.add("adv-show"); sync(); });
  fold.addEventListener("toggle",()=>{ if (fold.open) sync(); });
  fold.append(btn); queueMicrotask(sync);
  return fold;
}
/** The Background box (quickbgpanel.js) above everything else of a section, kept in step with its Look below.
    body(ex): the section's own fields; ex(options) draws sectionExtras. */
function withBackground(s,body){
  let extras=null; const box=backgroundBox(s,{onChange:()=>extras&&extras._sync()});
  const rest=body(o=>(extras=sectionExtras(s,{...o,onLook:()=>box&&box._draw()})));
  return [box,...rest];
}
function sectionExtras(s,{onLook=()=>{},top=[],smart=null,deco=null,timing=[]}={}){
  const D=Store.draft, T=D.theme, G=T.sections||{}, GF=G.bgfx||{};
  s.flowUnder=s.flowUnder&&typeof s.flowUnder==="object"?s.flowUnder:{flowId:"",display:"",align:"start"};
  s.bgfx=s.bgfx&&typeof s.bgfx==="object"?s.bgfx:{type:"default"};
  s.desk=s.desk&&typeof s.desk==="object"?s.desk:{};
  s.anim=s.anim&&typeof s.anim==="object"?s.anim:{}; s.imgfx=s.imgfx&&typeof s.imgfx==="object"?s.imgfx:{};
    const lookBox=h("div",{});
  /* Spacing and width belong to the section's Look (they only count while it is Custom), but they are shown under Layout.
     Picking one while the Look follows the site switches the Look to Custom, as the Background colour link does. */
  const SPACE=["pad","padPhone","padTop","padBottom","width"], space={};
  SPACE.forEach(k=>Object.defineProperty(space,k,{enumerable:true,
    get:()=>s.style&&s.style.custom?(s.style[k]??""):"",
    set:v=>{ lookStyle(s);
      if (!s.style.custom){ if (v===""||v==null) return; SPACE.forEach(x=>{ if (x!==k) delete s.style[x]; }); s.style.custom=true; queueMicrotask(()=>{ drawLook(); onLook(); }); }
      s.style[k]=v; }}));
  const spaceBox=h("div",{class:"sec-space"});
  function drawSpace(){ spaceBox.textContent=""; spaceBox.append(
    fieldsFor(space,[["pad","select","Spacing above and below",{options:[["","Site default"],...OPT.pads]}],["padPhone","select","Spacing on phones (empty: same as above, or the site's phone spacing)",{options:[["","Same as above"],...OPT.padsPhone]}],
      ["padTop","select","Space above this section",{options:[["","All of the spacing"],...OPT.padSides]}],["padBottom","select","Space below this section",{options:[["","All of the spacing"],...OPT.padSides]}]]),
    widthField(space,{inherit:"Site default ("+widthLabel(G.width,"Wide (1320 px, normal)")+")",hint:"Make this section narrower or wider on a big screen. Phones are not changed."})); }
  drawSpace();
  const fold=(cls,title,sum,...kids)=>h("details",{class:"sec-more "+cls},h("summary",{},h("b",{text:title}),h("span",{text:" · "+sum})),...kids.filter(Boolean));
  const linkBox=fold("sec-link",top.length||smart?"Name, link and category":"Link and flow",(top.length?"name in the studio, reuse on other pages, ":"")+"label, flow under this section"+(smart?", category and auto pictures":""),
    ...top.filter(Boolean),
    h("p",{class:"hint",text:"Label: buttons anywhere can open this page or pop-up and travel to this section (Action → Go to: label). It is also its link: #page/label."}),
    fieldsFor(s,[["anchor","text","Label (e.g. quote, services)"],["previewOnly","toggle","Preview only: a fictional sample shown in the draft preview, never to visitors",{adv:true}]]),
    h("p",{class:"hint",text:"Flow under this section: any flow, as a row, tabs or reveal panels."}),
    fieldsFor(s.flowUnder,[["flowId","flow","Flow under this section"],["display","select","Behaviour",{options:[["","As set on the flow"],...OPT.flowDisplays]}],["align","select","Align",{options:[["start","Start"],["center","Centre"]]}]]),
    smart);
  const layoutBox=fold("sec-layout","Layout","spacing, width, desktop and tablet layout",
    h("p",{class:"hint",text:"Spacing and width for this section. Empty follows Design → Sections. Picking one gives this section its own look (Text and icons switches to Custom)."}),
    spaceBox,
    h("p",{class:"hint",text:"Desktop and tablet layout: put the heading beside the cards, make a bento grid, and set tablet columns. Phones are never changed. The split and the bento work on card grids, features, services, team, news, and sections made from templates (cards, team, steps)."}),
    fieldsFor(s.desk,[["split","select","Heading and content on wide screens (1100px and up)",{options:[["","Heading above the content (as now)"],["start","Heading on the start side, content beside it"],["end","Heading on the other side, content beside it"],["alt","Alternate sides: this section starts on one, the next one on the other"]]}],
      ["ratio","select","Width of the heading column",{options:[["35","About a third (35%)"],["30","Narrow (30%)"],["40","Wider (40%)"]],adv:true}],
      ["bento","toggle","Bento grid: one big tile and smaller ones around it (1100px and up)"],
      ["tabletCols","select","Card columns on tablets (768 to 1099px)",{options:[["","Automatic"],["1","1 column"],["2","2 columns"],["3","3 columns"]]}],
      ["tabletPic","select","Picture and text on tablets (Chapters and About)",{options:[["","Stacked (as now)"],["beside","Side by side"]]}]]));
  /* The same names and the same order as the Design tabs (Omar, 23 Dec), so one path works for the whole site and for one section. */
  const listOf=(on,rest)=>on.length?on.join(", ")+" (own)":rest, w=deco?deco.words():{text:[],cards:[],logo:[]};
  const moves=s.bgfx.type&&s.bgfx.type!=="default";
  const bgFold=fold("sec-bg","Background and edges",listOf([moves&&fxName(s.bgfx.type),(s.shape||s.line)&&"moving shapes",(s.edgeTop||s.edgeBottom)&&"edges"].filter(Boolean),"what moves behind, edge shapes"),
    h("p",{class:"hint",text:"The colour, picture and pattern are in the Background box at the top of this section. Here is what moves behind it, and its top and bottom edge. Site default follows Design → Sections."}),
    h("p",{class:"deco-h",text:"Moving effect"}),fxEditor(s.bgfx,{sec:s}),shapeFields(s),
    h("p",{class:"deco-h",text:"Edges"}),edgeFields(s));
  const textFold=fold("sec-look","Text and icons",listOf(w.text,"colours, sizes, font, icons, hide parts"),
    h("p",{class:"hint",text:"The words and icons of this section only. Site default follows Design → Text and icons, and Colours."}),
    lookBox,deco?deco.text:null);
  const cardFold=deco?fold("sec-cards","Cards and buttons",listOf(w.cards,"card look, corners, padding, button"),
    h("p",{class:"hint",text:"The cards and buttons of this section only. Site default follows Design → Cards and buttons."}),deco.cards):null;
  const picOn=()=>[...(deco?deco.words().logo:[]),Object.keys(ownOnly(s.imgfx)).length&&"pictures"].filter(Boolean);
  const picFold=fold("sec-pics","Pictures",listOf(picOn(),"photo look, frame, soft edges, reveal, a logo here"),
    h("p",{class:"hint",text:"The pictures of this section only. Site default follows Design → Pictures."}),
    photoLookSectionFields(s),frameFields(s),featherFields(s),
    advBox(["Picture masks, reveals and hover"],imageFxEditor(s.imgfx,{feather:false})),deco?deco.logo:null);
  const motionFold=fold("sec-motion","Motion",(timing.length?"timing, ":"")+"how it arrives and leaves"+(Object.keys(ownOnly(s.anim)).length?" (own)":""),
    h("p",{class:"hint",text:"How this section enters and leaves. Site default follows Design → Sections → How sections arrive."}),
    sectionAnimEditor(s.anim),
    timing.length?h("p",{class:"deco-h",text:"Timing"}):null,
    timing.length?fieldsFor(s,timing):null);
  if (deco) deco.on(x=>{ const put=(f,on,rest)=>{ f.querySelector(":scope > summary > span").textContent=" · "+listOf(on,rest); };
    put(textFold,x.text,"colours, sizes, font, icons, hide parts"); put(cardFold,x.cards,"card look, corners, padding, button"); put(picFold,picOn(),"photo look, frame, soft edges, reveal, a logo here"); });
  function drawLook(){ lookBox.textContent=""; lookBox.append(globalOrCustom(s,"style",{flag:"custom",what:"site default section look (Design → Sections, Colours, and Text and icons)",onChange:()=>{ onLook(); drawSpace(); },body:()=>[fieldsFor(s.style,[
      ["title","color","Title colour",{optional:true,placeholder:"Site default"}],["sub","color","Colour of the small line above the title",{optional:true,placeholder:"Site default"}],["text","color","Text colour",{optional:true,placeholder:"Site default"}],["accent","color","Accent",{optional:true,placeholder:"Site default"}],
      ["titleSize","number","Title size (1 = normal)",{optional:true,min:.4,step:.05,placeholder:"1"}],
      ["subSize","number","Short paragraph size (1 = normal)",{optional:true,min:.4,step:.05,placeholder:"1",adv:true}],
      ["bodySize","number","Body text size (1 = normal)",{optional:true,min:.4,step:.05,placeholder:"1",adv:true}],["titleFont","select","Title font",{options:[["","Site default"],...OPT.fonts],adv:true}],["titleWeight","select","Title weight",{options:[["","Site default"],...OPT.weights],adv:true}]]),
      scaleBadge(s,"section"),
      h("p",{class:"hint",style:"margin:0",text:"Spacing and width are under Layout above. The background colour is in Background, at the top of the section."}),
      h("p",{class:"hint",style:"margin:0",text:"The icon by the title (size, position, colour) is just below. Whole-site title settings: Design → Text and icons."})]})); }
  drawLook();
  const set=h("div",{class:"sec-more-set"},...[bgFold,textFold,cardFold,picFold,motionFold,layoutBox,linkBox].filter(Boolean).map(advFoot));
  set._sync=()=>{ drawLook(); drawSpace(); }; // the Background box changed the Look
  return set;
}
export { colorPanel, expandable, PICK, NEWCAT, advBox, advGroup, panelMissing, missingSlots, libBrowser, mediaState, makeFlow, makeModal, makePage, sectionsEditor, sectionExtras, withBackground, sectionLabels, overlayEditor, LIB, syncLibrary, libFilter, categorySelect, githubCard, categoriesCard, panelBlog, proseField, panelMedia, slugify, prettyName, goToSlot, signInForm, notEditor, IC, PANELS, Admin, assetsApi, toast, touch, renderAdmin, updateTop, previewDraft, openPanel, F, fieldsFor, actionEditor, mediaThumb, mediaPicker, iconPicker, listEditor, subCard, confirmInline, sortable, card, masterDetail, idOk, panelSite, PALETTES, panelTheme, panelMotion, panelIcons, flowItemSchema, panelFlows, panelModals, panelPages };
export { askPage, nameSection, carouselBody, carouselFieldSets, whenField, fmtWhen, openLibraryFolders, edgeFields, shapeFields, nameLabelsCard, PAGE_TEMPLATES, secTitle, docThumb, isDoc, uploadPdfFile, uploadImagesToLibrary };
