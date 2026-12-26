/* ================= PAGE RHYTHM (plain rules) =================
   Pages → a page → Page rhythm. One choice sets how the sections of a page follow each other, so a long page does not
   look like the same box repeated: a soft or strong tint on every second section, spacing, wide or narrow width,
   bigger headings, and (Editorial) the heading column switching sides. Sections with their own background, spacing or
   layout keep what they set; heroes, banners, photos and videos are left alone. No DOM, so tests/rhythm.test.ts can check it. */
import { supportsSplit } from './desklayoutmodel';

export const RHYTHMS = [
  ["", "Off (each section as set)"],
  ["calm", "Calm: soft tint on every second section, roomier spacing"],
  ["bold", "Bold: strong tint on every second section, big headings, wide"],
  ["editorial", "Editorial: heading beside the content, sides alternate, soft tint"]
];
const SKIP = new Set(["hero", "heroCarousel", "hero3d", "modelHero", "forCover", "spotCover", "pageBanner", "banner", "photo", "video", "marquee", "logoWall", "slider3d", "lottie"]);
const PRESET = {
  calm: { tone: "soft", pad: 1.1 },
  bold: { tone: "deep", pad: 1.25, wrap: 1440, big: true },
  editorial: { tone: "soft", pad: 1.15, split: true }
};
const eligible = (s) => s && !s.hidden && !s.previewOnly && !SKIP.has(s.type);
const own = (s) => (s && s.style && s.style.custom ? s.style : {});

/** Which preset a page uses ("" = none, also for an unknown word). */
export const rhythmOf = (page) => (page && PRESET[page.rhythm] ? page.rhythm : "");

/** The position of a section among the page's sections the rhythm applies to, or -1. */
export function rhythmIndex(page, sec) {
  if (!rhythmOf(page) || !sec || !eligible(sec)) return -1;
  return (page.sections || []).filter(eligible).findIndex((s) => s.id === sec.id);
}

/** The section as the renderer should build it: Editorial gives a split-capable section the alternating heading column
    unless it has chosen its own. Returns the same object when nothing changes. */
export function rhythmSec(page, sec) {
  const r = rhythmOf(page), p = PRESET[r];
  if (!p || !p.split || rhythmIndex(page, sec) < 0 || !supportsSplit(sec.type)) return sec;
  const d = sec.desk && typeof sec.desk === "object" ? sec.desk : {};
  if (d.split) return sec;
  return { ...sec, desk: { ...d, split: "alt" } };
}

/** What to put on the built section: { classes: [], vars: { "--sec-pad": "1.1" } }. */
export function rhythmLook(page, sec) {
  const r = rhythmOf(page), i = rhythmIndex(page, sec);
  if (!r || i < 0) return { classes: [], vars: {} };
  const p = PRESET[r], o = own(sec), classes = ["rh", "rh-" + r], vars = {};
  if (p.tone && i % 2 === 1 && !/^#[\da-f]{3,8}$/i.test(o.bg || "")) classes.push("rh-" + p.tone);
  if (p.pad && !o.pad) vars["--sec-pad"] = String(p.pad);
  if (p.wrap && !o.width) vars["--wrap-w"] = p.wrap + "px";
  if (p.big) classes.push("rh-big");
  return { classes, vars };
}
