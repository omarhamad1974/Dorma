/* Card padding (Design → Cards and buttons, a page's look, a section's look): one scale for the room inside
   every kind of card, with its own choice for phones. Pure: extras.js cardLook() turns the result into classes
   and CSS variables, cardlook.css / mediasections.css / blocks.css multiply each card's designed padding by it. */

/** Computers: "" = as designed, compact, roomy. */
export const CARD_PAD = { compact: 0.7, roomy: 1.45 };
/** Phones: "" = same as computers, tight, compact, normal (as designed), roomy. */
export const CARD_PAD_PHONE = { tight: 0.5, compact: 0.7, normal: 1, roomy: 1.45 };

const real = (v) => typeof v === 'string' && v !== '' && v !== 'none';

/**
 * space / spacePhone are the resolved values (section → page → site).
 * Returns null when nothing changes, else { desk, phone }: the factor on computers (null = as designed)
 * and on phones (null = as designed there).
 */
export function cardPadPlan(space, spacePhone) {
  const desk = real(space) ? (CARD_PAD[space] ?? 1) : null;
  const phone = spacePhone === 'none' ? null : real(spacePhone) ? (CARD_PAD_PHONE[spacePhone] ?? 1) : desk;
  if (desk == null && phone == null) return null;
  return { desk, phone };
}
