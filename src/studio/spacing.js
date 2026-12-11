/* ================= SECTION SPACING =================
   The space above and below sections, as CSS variables (styles.css .sec reads them).
   Keys (on theme.sections for the whole site, or on a section's own look sec.style when it is set to Custom):
   - pad:       spacing on every screen (1 = normal)
   - padPhone:  spacing on phones only ("" = same as pad)
   - padTop / padBottom: share of that spacing above / below the section ("" = all of it, 0 = none)
   A section with its own pad but no padPhone uses its own pad on phones too (it does not fall back to the site's phone spacing).
   Pure: no DOM. Tested in tests/spacing.test.ts. */

const num = (v) => (v === '' || v == null || isNaN(+v) ? null : Math.max(0, Math.min(3, +v)));

/** CSS variable → value (null = remove, so the level above or the built-in default applies). */
export function spacingVars(o, { own = false } = {}) {
  const s = o && typeof o === 'object' ? o : {};
  const pad = num(s.pad), phone = num(s.padPhone), top = num(s.padTop), bottom = num(s.padBottom);
  const ph = phone != null ? phone : own && pad != null ? pad : null;
  return {
    '--sec-pad': pad == null ? null : String(pad),
    '--sec-pad-ph': ph == null ? null : String(ph),
    '--sec-top': top == null ? null : String(top),
    '--sec-bot': bottom == null ? null : String(bottom),
  };
}

/** The real space in px on a phone, for hints: the built-in phone spacing is 64 px above and below. */
export function phonePx(site, sec) {
  const S = site || {}, O = (sec && sec.custom && sec) || {};
  const pick = (k, ...more) => [O[k], ...more].map(num).find((v) => v != null);
  const ph = pick('padPhone', O.pad, S.padPhone, S.pad) ?? 1;
  const t = pick('padTop', S.padTop) ?? 1, b = pick('padBottom', S.padBottom) ?? 1;
  return { top: Math.round(64 * ph * t), bottom: Math.round(64 * ph * b) };
}
