/* Dish of the Day: one file on its way to a task, for people without Library rights: guests with a link (dishdrop.js)
   and members with a board-only account (dishboard.js). The edge function "dish-drop" gives each file its own one-time
   upload address and checks what arrived; the studio of someone with Library rights then files it (dishstore.ts fileGuests). */
import { Store, db } from './store';
import { optimizeImage, MAX_UPLOAD_BYTES } from './optimize';
import { videoUploadType } from './deviceupload';
import { MEDIA_BUCKET } from '../config';

export async function dropCall(body) {
  if (Store.mode !== 'db') return { ok: false, code: 'net' };
  try { const { data, error } = await db().functions.invoke('dish-drop', { body }); return error || !data ? { ok: false, code: 'net' } : data; } catch { return { ok: false, code: 'net' }; }
}
/** Sends one file; who = { start, done } adds the caller's own fields to the two calls. Returns '' or a short code. */
export async function sendFile(file, { start, done }) {
  let f = file;
  if (/^image\//.test(file.type) || /\.(heic|heif)$/i.test(file.name)) { try { f = (await optimizeImage(file, { optimize: true, maxSide: 2400, quality: .85, format: 'webp', keepPng: true })).file; } catch { /* sent as it is */ } }
  else if (/^video\//.test(file.type) || /\.(mp4|m4v|webm|mov)$/i.test(file.name)) { const v = videoUploadType(file); f = new File([file], v.name, { type: v.type }); }
  else if (/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') f = new File([file], file.name, { type: 'application/pdf' });
  if (f.size > MAX_UPLOAD_BYTES) return 'big';
  const a = await dropCall({ ...start, name: f.name, type: f.type, size: f.size }); if (!a.ok) return a.code || 'net';
  const { error } = await db().storage.from(MEDIA_BUCKET).uploadToSignedUrl(a.path, a.upload, f, { contentType: f.type, cacheControl: '31536000' });
  if (error) return 'net';
  const d = await dropCall({ ...done, id: a.id }); return d.ok ? '' : d.code || 'net';
}
