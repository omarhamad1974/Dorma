/* ================= STUDIO → PHOTO LOOKS =================
   The same fields at three levels, each with a live sample picture:
   Design → Pictures (site default: pictures in sections and pop-ups), Pages → a section → More options (its pictures
   and its hero, banner or carousel background), Library → a picture (everywhere it shows) with Cut out the subject.
   Rules: photolook.js. Drawing: photolooksite.js. Cut-out: cutout.js. */
import { h, mediaBox, mediaUrl } from './core';
import { Store } from './store';
import { fieldsFor, card, toast, touch, assetsApi } from './admin';
import { askConfirm } from './confirmdlg';
import { PHOTO_TONES, PHOTO_BLENDS, PHOTO_GLOWS, PHOTO_GLASS, CUTOUT_BACKS, GLOW_DEFAULT_SIZE, photoLookFor, lookWords, cleanLook } from './photolook';
import { paintLook } from './photolooksite';
import { CUTOUT_MODELS, cutOut } from './cutout';

const label = (list, v) => ((list.find((o) => o[0] === v) || [])[1]) || v;
const follow = (list, word, v) => [['', word + ' (' + label(list, v) + ')'], ...list];

/** The sample picture: a picture with a cut-out when one is asked for and the Library has one. */
function sampleId(D, wantCut, own) {
  if (own) return own;
  const imgs = (D.media || []).filter((x) => x && x.kind === 'image');
  return ((wantCut && imgs.find((x) => x.cutout)) || imgs[0] || (D.media || []).find((x) => x && x.kind !== 'article') || {}).id || '';
}

/** Fields for one look object. level: 'site' | 'section' | 'item'. holder[key] is created when missing. */
export function photoLookFields(holder, key, { level = 'section', mediaId = '', onChange = () => {} } = {}) {
  const D = Store.draft;
  if (!holder[key] || typeof holder[key] !== 'object') holder[key] = {};
  const o = holder[key];
  const site = (D.motion && D.motion.imageFx && D.motion.imageFx.look) || {};
  const up = level === 'site' ? {} : level === 'section' ? site : null; // what an empty value follows
  const wrap = h('div', { style: 'padding:26px;border-radius:14px;background:rgba(127,127,127,.1);width:min(100%,460px);box-sizing:border-box' }), fields = h('div'), words = h('p', { class: 'hint', style: 'margin:6px 0 0' });
  const resolved = (mid) => {
    if (level === 'item') return photoLookFor(D, null, mid);
    const media = (D.media || []).map((x) => (x && x.id === mid ? { ...x, look: undefined } : x));
    return level === 'site' ? photoLookFor({ media, motion: { imageFx: { look: o } } }, null, mid) : photoLookFor({ media, motion: D.motion }, { imgfx: { look: o } }, mid);
  };
  const play = () => {
    const mid = sampleId(D, (o.cutout && o.cutout !== 'off') || (level === 'section' && site.cutout && site.cutout !== 'off'), mediaId);
    const box = mediaBox(D, mid, { ratio: 1.6, res: 640 }); box.style.cssText += ';width:100%;aspect-ratio:1.6'; const L = resolved(mid);
    paintLook(box, L, { mid, cfg: D }); wrap.textContent = ''; wrap.append(box);
    words.textContent = 'Now: ' + lookWords(L) + '.';
  };
  const opts = (list, k) => (level === 'site' ? list : level === 'section' ? follow(list, 'Site default', site[k] || list[0][0]) : [['', 'As the section or site sets it'], ...list]);
  const colour = (k, l, fallbackWord, fb) => [k, 'color', l, { optional: true, placeholder: fallbackWord, globalLabel: level === 'site' ? 'Use ' + fallbackWord.toLowerCase() : 'Follow', fallback: fb }];
  const draw = () => {
    fields.textContent = '';
    const eff = (k, d) => o[k] || (up && up[k]) || d;
    const list = [['tone', 'select', 'Colour of the photo', { options: opts(PHOTO_TONES, 'tone') }]];
    if (eff('tone') === 'duotone') list.push(colour('duoDark', 'Duotone: colour of the shadows', 'Page background', () => D.theme.ink), colour('duoLight', 'Duotone: colour of the highlights', 'Pop colour', () => D.theme.accent));
    list.push(['blend', 'select', 'Blend the photo with a colour', { options: opts(PHOTO_BLENDS, 'blend') }]);
    if (eff('blend', 'none') !== 'none' || ['colour', 'glow', 'rings'].includes(eff('cutout'))) list.push(colour('blendColor', 'Colour to blend with (also behind a cut-out)', 'Page background', () => D.theme.ink));
    list.push(['glow', 'select', 'Colour glow', { options: opts(PHOTO_GLOWS, 'glow') }]);
    if (eff('glow', 'none') !== 'none' || ['glow', 'rings'].includes(eff('cutout'))) list.push(colour('glowA', 'First glow colour', 'Pop colour', () => D.theme.accent), colour('glowB', 'Second glow colour', 'Hover colour', () => D.theme.hover || D.theme.accent),
      ['glowSize', 'number', 'How big the glow is, 10 to 100 (empty = ' + ((up && up.glowSize) || GLOW_DEFAULT_SIZE) + ')', { optional: true, min: 10, max: 100, step: 1 }]);
    list.push(['glass', 'select', 'Frosted glass frame (not on full-screen backgrounds)', { options: opts(PHOTO_GLASS, 'glass') }]);
    list.push(['cutout', 'select', 'Cut-out subject (pictures that have one, made in the Library)', { options: opts(CUTOUT_BACKS, 'cutout') }]);
    fields.append(fieldsFor(o, list, (v, k) => { if (['tone', 'blend', 'glow', 'cutout'].includes(k)) draw(); play(); onChange(); }));
    const n = Object.keys(cleanLook(o)).length;
    if (n && level !== 'site') fields.append(h('button', { class: 'btn sm', type: 'button', text: level === 'item' ? 'Back to the section and site look' : 'Back to the site look', onclick: () => { holder[key] = {}; touch(); onChange(); redraw(); } }));
  };
  const box = h('div', { class: 'fx-edit' }, h('div', { style: 'display:flex;flex-direction:column;gap:4px;margin-bottom:10px' }, wrap, words), fields);
  const redraw = () => { const fresh = photoLookFields(holder, key, { level, mediaId, onChange }); box.replaceWith(fresh); };
  draw(); setTimeout(play, 150);
  return box;
}

/** Design → Pictures card (site default). */
export function photoLookSiteCard() {
  const D = Store.draft; D.motion.imageFx = D.motion.imageFx || {};
  return card('Photo looks: blend, glow, black and white, duotone, frosted frame',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Live effects the browser draws on your photos, no Photoshop needed. This site default is for pictures in sections and pop-ups. Heroes, banners and carousels use the look set on that section (More options → Photo look) or on the picture itself in the Library. A picture with a cut-out subject can sit on colour glows or orbit rings.' }),
    photoLookFields(D.motion.imageFx, 'look', { level: 'site', onChange: () => touch() }));
}

/** Pages → a section → More options. */
export function photoLookSectionFields(s) {
  s.imgfx = s.imgfx && typeof s.imgfx === 'object' ? s.imgfx : {};
  return h('div', {},
    h('p', { class: 'hint', text: 'Photo look: black and white, duotone, blend with a colour, colour glows, frosted glass frame or a cut-out subject, for this section\'s pictures. On a hero, banner or carousel it changes the big background picture. Empty follows Design → Pictures (heroes and banners stay natural unless set here). A picture with its own look in the Library keeps it.' }),
    photoLookFields(s.imgfx, 'look', { level: 'section', onChange: () => touch() }));
}

/** Library → a picture: its own look everywhere it shows, and the cut-out tool. */
export function photoLookCard(m, onChange = () => {}) {
  const body = h('div');
  const draw = () => {
    body.textContent = '';
    body.append(photoLookFields(m, 'look', { level: 'item', mediaId: m.id, onChange: () => { touch(); onChange(); } }));
    if (m.kind === 'image') body.append(cutoutTool(m, () => { draw(); onChange(); }));
  };
  draw();
  return card('Photo look and cut-out',
    h('p', { class: 'adm-intro', style: 'margin:0', text: 'Black and white, duotone, blend, glow or a frosted frame for this picture, wherever it shows (also as a hero or banner background). Empty follows the section and the site.' }), body);
}

/** Make, show or remove the picture's cut-out subject. */
function cutoutTool(m, onDone) {
  const st = { model: 'people' }, status = h('p', { class: 'hint', 'aria-live': 'polite' });
  const box = h('div', { class: 'fields', style: 'margin-top:14px' }, h('h3', { text: 'Cut out the subject', style: 'margin:0;font-size:1rem' }),
    h('p', { class: 'hint', text: 'Removes the background so shapes and glows can sit behind a person or product. It runs free on this computer (nothing is sent anywhere): the first time it downloads the cut-out tool, then the browser keeps it. Afterwards choose a backdrop under "Cut-out subject" above, here or on a section.' }));
  if (m.cutout) {
    box.append(h('div', { style: 'display:flex;gap:12px;align-items:center;flex-wrap:wrap' },
      h('img', { src: m.cutout, alt: 'Cut-out of this picture', style: 'width:160px;height:100px;object-fit:contain;border-radius:8px;background:repeating-conic-gradient(#8884 0 25%,transparent 0 50%) 0 0/16px 16px' }),
      h('button', { class: 'btn sm danger', type: 'button', text: 'Remove the cut-out', onclick: () => askConfirm({ msg: 'Remove the cut-out from this picture? Places that show the cut-out go back to the whole photo. The file stays in storage.', yes: () => { delete m.cutout; delete m.cutoutId; touch(); onDone(); } }) })));
  }
  const sel = h('select', { 'aria-label': 'Kind of picture' }, ...CUTOUT_MODELS.map((x) => h('option', { value: x.id, text: x.label })));
  sel.onchange = () => { st.model = sel.value; };
  const go = h('button', { class: 'btn primary sm', type: 'button', text: m.cutout ? 'Make the cut-out again' : 'Cut out the subject' });
  go.onclick = async () => {
    const api = assetsApi; if (!api) { toast('Sign in online to save a cut-out.'); return; }
    const url = mediaUrl(m); if (!url) { toast('This picture has no file to cut out.'); return; }
    go.disabled = true; sel.disabled = true;
    try {
      const r = await cutOut(url, { model: st.model, onStep: ({ stage, share }) => { status.textContent = stage === 'load' ? 'Getting the cut-out tool ready… ' + Math.round(share * 100) + '%' : 'Cutting out the subject… this can take up to a minute.'; } });
      status.textContent = 'Saving the cut-out…';
      const ext = r.blob.type === 'image/webp' ? '.webp' : '.png', base = String(m.label || 'picture').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'picture';
      const up = await api.upload(new File([r.blob], base + '-cutout' + ext, { type: r.blob.type }), (m.label || 'picture') + ' cutout');
      m.cutout = up.url; m.cutoutId = up.id; Store.draft && touch();
      status.textContent = 'Done. Pick a backdrop under "Cut-out subject".'; toast('Cut-out saved');
      onDone();
    } catch (e) {
      status.textContent = 'The cut-out did not work: ' + ((e && e.message) || 'try again, or try the other kind') + '.';
    } finally { go.disabled = false; sel.disabled = false; }
  };
  box.append(h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;align-items:center' }, sel, go), status);
  return box;
}
