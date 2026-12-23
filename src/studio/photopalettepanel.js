/* Design → Whole look → Palettes → "Palette from a photo or logo": pick a Library picture, the site logo or a picture
   from this device (it is read here in the browser and never uploaded), see its main colours in words, then use or
   save one of the palettes made from them. Rules: photopalette.js (pure). */
import { h, mediaUrl, lightLogoUrl, plain } from './core';
import { Store } from './store';
import { touch, toast, openPanel, libBrowser, Admin } from './admin';
import { mainColours, palettesFromColours } from './photopalette';
import { tile } from './palettespanel';

/* What was read last, kept while the studio is open: { label, url, colours, palettes, error } */
let PHOTO = null;
const redraw = () => { const y = scrollY; openPanel(Admin.panel || 'style'); requestAnimationFrame(() => scrollTo(0, y)); };

/** The pixels of a picture, drawn small (at most 160 px) so it is quick. */
export function readPicture(url) {
  return new Promise((res, rej) => {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.decoding = 'async';
    img.onload = () => {
      try {
        const k = Math.min(1, 160 / Math.max(img.naturalWidth || 160, img.naturalHeight || 160));
        const w = Math.max(1, Math.round((img.naturalWidth || 160) * k)), hh = Math.max(1, Math.round((img.naturalHeight || 160) * k));
        const c = document.createElement('canvas'); c.width = w; c.height = hh;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, hh);
        res(x.getImageData(0, 0, w, hh).data);
      } catch (e) { rej(e); }
    };
    img.onerror = () => rej(new Error('load'));
    img.src = url;
  });
}

async function readFrom(url, label) {
  PHOTO = { label, url, busy: true }; redraw();
  try {
    const colours = mainColours(await readPicture(url), { max: 6 });
    PHOTO = { label, url, colours, palettes: palettesFromColours(colours, { label: label === 'the logo' ? 'the logo' : 'the picture' }) };
    if (!colours.length) PHOTO.error = 'No colours found: the picture may be fully see-through.';
  } catch {
    PHOTO = { label, url, error: 'This picture could not be read here (it may sit on another website that does not allow it). Save it to the Library or pick it from this device instead.' };
  }
  redraw();
}

function savePalette(p) {
  const T = Store.draft.theme; T.myPalettes = Array.isArray(T.myPalettes) ? T.myPalettes : [];
  const name = (PHOTO && PHOTO.label ? 'From ' + PHOTO.label : 'From a picture') + ' · ' + p.name;
  T.myPalettes.push({ name, saved: true, note: p.note, dark: { ...p.dark }, light: { ...p.light } });
  touch(); toast('Saved under My palettes as "' + name + '".'); redraw();
}

/** The card, shown inside the Palettes card. */
export function photoPaletteCard() {
  const D = Store.draft, lib = h('div', { hidden: true });
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-label': 'Picture from this device' });
  file.addEventListener('change', () => { const f = file.files && file.files[0]; if (!f) return; readFrom(URL.createObjectURL(f), '"' + f.name.replace(/\.[a-z0-9]+$/i, '') + '"'); });
  const logo = lightLogoUrl(D);
  const buttons = h('div', { class: 'pq-actions' },
    h('button', { class: 'btn sm', type: 'button', text: 'Pick from the Library', onclick: () => { lib.hidden = !lib.hidden; if (!lib.hidden) lib.replaceChildren(libBrowser({ kinds: ['image'], noun: 'pictures', upload: false,
      onPick: m => { lib.hidden = true; const u = mediaUrl(m); if (u) readFrom(u, '"' + (plain(m.label) || 'the picture') + '"'); else toast('This item has no picture to read.'); }, onClose: () => { lib.hidden = true; } })); } }),
    logo ? h('button', { class: 'btn sm', type: 'button', text: 'Use the site logo', onclick: () => readFrom(logo, 'the logo') }) : null,
    h('button', { class: 'btn sm', type: 'button', text: 'A picture from this device', title: 'Read here in the browser; nothing is uploaded', onclick: () => file.click() }), file);
  const out = h('div', { class: 'pp-out' });
  if (PHOTO) {
    if (PHOTO.busy) out.append(h('p', { class: 'hint', role: 'status', text: 'Reading the colours of ' + PHOTO.label + '…' }));
    else {
      out.append(h('div', { class: 'pp-head' }, PHOTO.url ? h('img', { class: 'pp-img', src: PHOTO.url, alt: 'The picture the colours come from' }) : null,
        h('div', {}, h('b', { text: 'Main colours of ' + PHOTO.label }),
          PHOTO.error ? h('p', { class: 'hint', role: 'alert', text: PHOTO.error }) : null,
          h('ul', { class: 'pp-colours' }, ...(PHOTO.colours || []).map(c => h('li', {}, h('i', { class: 'pq-dot', style: 'background:' + c.hex, 'aria-hidden': 'true' }),
            h('span', { text: c.words }), h('small', { text: ' about ' + Math.max(1, Math.round(c.share * 100)) + '% ' }), h('small', { class: 'mono', text: c.hex })))))),
        h('button', { class: 'linkish', type: 'button', text: 'Clear', onclick: () => { PHOTO = null; redraw(); } }));
      if (PHOTO.palettes && PHOTO.palettes.length) out.append(
        h('p', { class: 'hint', style: 'margin:4px 0', text: 'Palettes made from these colours, for dark and light mode. Text and titles were made light or dark enough to read easily; the pop colour keeps its hue.' }),
        h('div', { class: 'pq-grid' }, ...PHOTO.palettes.map(p => tile(p, { extra: h('button', { class: 'btn sm', type: 'button', text: 'Save to My palettes', onclick: () => savePalette(p) }) }))));
    }
  }
  return h('details', { class: 'pp-card', open: !!PHOTO },
    h('summary', {}, h('b', { text: 'Palette from a photo or logo' }), h('span', { class: 'hint', text: ' · match the site to a picture' })),
    h('p', { class: 'hint', style: 'margin:6px 0', text: 'Pick a picture or your logo. The studio finds its main colours, names them in words and makes a matching dark and light palette. Nothing changes until you press Use this palette, and Undo brings your colours back.' }),
    buttons, lib, out);
}
