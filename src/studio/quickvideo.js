/* One button to a video: from a carousel's slides, or from a service in the category list. The words and pictures fill
   themselves and stay editable in Video maker; the video that was open there is kept ("bring back"). */
import { Store, Social, loadSocial, scheduleSocialSave } from './store';
import { openPanel, toast } from './admin';
import { MK } from './makerpanel';
import { normalizeVideo, LIMITS } from './maker';
import { emptyVideo, putVideo, serviceVideo } from './newvideo';
import { slideImage } from './carousel';
import { firstSentence } from './videotemplates';
import { applySavedVoices } from './servicesource';

const short = (t) => ({ en: firstSentence((t && t.en) || ''), ar: firstSentence((t && t.ar) || '') });

function open(slides, extra = {}) {
  const M = MK(), next = { ...emptyVideo(M.video), ...extra };
  next.slides = slides.slice(0, LIMITS.max ? Math.floor(LIMITS.max / LIMITS.slideMin) : 20);
  putVideo(M, next); scheduleSocialSave(); openPanel('socialVideo');
  toast('Video ready to edit. To hear saved sentences, tick Use a voiceover.');
}

export async function videoFromCarousel(C) {
  await loadSocial();
  const slides = C.slides.map((s, i) => ({ title: s.title, text: short(s.text), showText: true, image: slideImage(C, C.slides, i) || '', seconds: '' }))
    .filter((s) => s.image || s.title.en || s.title.ar);
  if (!slides.length) { toast('This carousel has no slides yet.'); return; }
  // A carousel slide named after a service takes that service's saved voice.
  const same = (a, b) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  applySavedVoices(Store.draft, slides, (s) => ((Store.draft.categories || []).find((c) => same(c.label && c.label.en, s.title.en) || same(c.label && c.label.ar, s.title.ar)) || {}).id || '');
  open(slides, { lang: C.lang, name: C.name });
}

export async function videoFromService(id, withMain = true) {
  await loadSocial();
  if (!Social.data) { toast('Social could not load. Check the connection.'); return; }
  const R = serviceVideo(Store.draft, { id, depth: withMain ? 'all+' : 'all' });
  if (!R.slides.length) { toast('No pictures or words here for a video yet.'); return; }
  const extra = { from: R.from, name: R.name };
  // With a recording, the screen shows the sentence that the voice says.
  open(R.slides.map((s) => {
    const text = short(s.text);
    ['en', 'ar'].forEach((l) => { if (s.vo && s.vo.file[l] && s.vo.line[l]) text[l] = s.vo.line[l]; });
    return { ...s, text };
  }), extra);
}
