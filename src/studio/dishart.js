/* Dish of the Day: the foods a task is drawn as (own flat drawings, 64 × 64). A task always gets the same one. */
const s = (inner) => '<svg viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>';
export const FOODS = [
  /* fried egg */
  s('<path d="M31 6c10-3 15 5 19 11 5 7 11 11 7 21-3 8-11 8-17 14-7 7-18 7-24-1-5-6-12-8-11-18C6 23 13 22 17 16c4-5 7-8 14-10z" fill="#fffdf6"/><path d="M57 38c-3 8-11 8-17 14-7 7-18 7-24-1-4-5-9-7-11-13 4 6 9 6 14 10 7 5 15 4 21-1 6-6 13-4 17-9z" fill="#e6e0d2"/><circle cx="31" cy="30" r="12" fill="#ffb81c"/><path d="M24 27a8 8 0 0 1 8-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
  /* tomato */
  s('<circle cx="32" cy="36" r="23" fill="#e5392f"/><path d="M55 36a23 23 0 0 1-46 2c6 11 15 13 24 13s18-5 22-15z" fill="#bf2620"/><path d="M32 17c-6-6-12-5-16-3 4 1 6 4 8 8 3-1 5-1 6-1l2 7 3-7c2 0 4 0 7 2 1-5 4-7 8-9-5-2-11-1-15 3l1-8h-5z" fill="#2f8f4e"/><path d="M16 32c1-4 3-6 6-8" fill="none" stroke="#ff9d92" stroke-width="3" stroke-linecap="round"/>'),
  /* fish */
  s('<path d="M4 33c8-15 27-18 40-4l15-11c-3 10-3 20 0 29L44 37C31 51 12 48 4 33z" fill="#4aa3c7"/><path d="M4 33c10 7 27 9 40 4C31 51 12 48 4 33z" fill="#2f7f9f"/><path d="M22 22c4 6 4 16 0 23" fill="none" stroke="#d6f1fa" stroke-width="3" stroke-linecap="round"/><circle cx="14" cy="30" r="2.8" fill="#123"/>'),
  /* baladi bread */
  s('<ellipse cx="32" cy="34" rx="27" ry="21" fill="#d99a4e"/><ellipse cx="32" cy="31" rx="26" ry="19" fill="#efbd78"/><g fill="#b8742f"><ellipse cx="22" cy="26" rx="4" ry="2.6"/><ellipse cx="38" cy="22" rx="3" ry="2"/><ellipse cx="42" cy="33" rx="5" ry="3"/><ellipse cx="28" cy="38" rx="4" ry="2.4"/><ellipse cx="14" cy="34" rx="2.6" ry="2"/></g>'),
  /* bowl of salad */
  s('<path d="M12 30c-4-9 5-13 10-10 1-9 14-11 18-3 8-3 15 4 12 13z" fill="#57b26a"/><path d="M20 30c0-6 7-7 10-3 3-6 12-4 12 3z" fill="#2f8f4e"/><circle cx="22" cy="24" r="4.5" fill="#e5392f"/><circle cx="43" cy="24" r="4.5" fill="#e5392f"/><path d="M6 30h52c0 15-10 25-26 25S6 45 6 30z" fill="#f4a62a"/><path d="M58 30c0 15-10 25-26 25-9 0-16-3-20-8 14 5 34 3 39-17z" fill="#d8871a"/>'),
  /* aubergine */
  s('<path d="M44 16c9 9 6 26-6 35-11 9-26 9-31 1-4-8 3-15 12-19s12-11 16-16z" fill="#6b3a8f"/><path d="M47 22c5 10 1 22-9 29-11 9-26 9-31 1 9 3 19 1 28-7 7-6 11-14 12-23z" fill="#4c2569"/><path d="M34 18c0-5 4-9 9-8l5-6 5 4-5 6c2 4 0 9-4 11-2-4-6-6-10-7z" fill="#4c9a57"/><path d="M16 42c5-2 9-5 12-9" fill="none" stroke="#b58ad3" stroke-width="3" stroke-linecap="round"/>'),
  /* slice of cake */
  s('<path d="M6 30 46 12c8 3 12 9 12 18z" fill="#fff3ea"/><path d="M6 30h52v22H6z" fill="#e86f9a"/><path d="M6 37h52v7H6z" fill="#fff3ea"/><path d="M6 30h52v4H6z" fill="#fbd3e0"/><circle cx="43" cy="13" r="6" fill="#d3203d"/><path d="M43 8c1-3 3-5 6-5" fill="none" stroke="#2f8f4e" stroke-width="2.4" stroke-linecap="round"/>'),
  /* half a lemon */
  s('<circle cx="32" cy="32" r="26" fill="#ffd21f"/><circle cx="32" cy="32" r="21.5" fill="#fffbe0"/><g fill="#ffe25c"><path d="M32 30 27 13a20 20 0 0 1 10 0z"/><path d="M34 31 40 14a20 20 0 0 1 9 7z"/><path d="m34.500 33 17-9a20 20 0 0 1 0 12z" transform="translate(0 2)"/><path d="m33 35 13 13a20 20 0 0 1-10 4z"/><path d="m31 35-3 17a20 20 0 0 1-10-4z"/><path d="m29.500 33-17 5a20 20 0 0 1 0-12z" transform="translate(0 -1)"/><path d="m30 31-15-10a20 20 0 0 1 9-7z"/></g>'),
];
const i = (d) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
/** One chilli per step of priority. */
export const CHILLI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 7c4 1 5 5 2 9-3 3.800-8 5.500-14 5 5-1.500 6-4 7-8 .6-3 2-6.500 5-6z" fill="#e0261c"/><path d="M15 7.500c0-2 .7-4 3-5" fill="none" stroke="#2f8f4e" stroke-width="2.400" stroke-linecap="round"/></svg>';
export const ICON = {
  bell: i('<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>'),
  sound: i('<path d="M4 10v4h4l5 4V6l-5 4zM17 9a4 4 0 0 1 0 6"/>'), mute: i('<path d="M4 10v4h4l5 4V6l-5 4zM17 10l4 4M21 10l-4 4"/>'),
  full: i('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), plates: i('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/>'),
  out: i('<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>'),
  close: i('<path d="M6 6l12 12M18 6 6 18"/>'), plus: i('<path d="M12 5v14M5 12h14"/>'), idea: i('<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-.7.700-1 1.500-1 2H9c0-.5-.3-1.300-1-2z"/>'),
  note: i('<path d="M5 4h14v11l-5 5H5zM14 20v-5h5"/>'), link: i('<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'),
  file: i('<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>'), send: i('<path d="M4 12 20 4l-5 16-4-7z"/>'), guest: i('<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 3-6 6-6 1.500 0 3 .5 4 1.300M18 13v7M14.500 16.500 18 13l3.500 3.500"/>'),
  chat: i('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'), camera: i('<path d="M4 8h4l1.500-2.500h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>'), bin: i('<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>'),
};
