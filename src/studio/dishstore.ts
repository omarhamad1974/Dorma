/* Dish of the Day: reading and saving the board (0031_dish_of_the_day.sql; rules in dish.js).
   It saves straight away, like Clients and the Sales pipeline: nothing here waits for Publish. Every change sends only
   the fields that changed, so two people working on one task don't undo each other. Offline it stays in this browser. */
import { Store, db, media, myUserId, saveDraft, allowed, signedInEmail } from './store';
import { MEDIA_BUCKET, SUPABASE_URL } from '../config';
import { guestItems, newsSince } from './dish';
import { ownSounds } from './dishsound';

export interface Plate { id: string; name: string; name_ar: string; user_id: string | null; avatar: string; pos: number }
export interface DishTask { id: string; plate_id: string; kind: string; title: string; about: string; status: string; priority: number; due: string | null; category: string;
  links: { url: string; label: string }[]; pos: number; created_by: string | null; author: string; created_at: string; served_at?: string | null }
export interface DishNote { id: number; task_id: string; kind: string; text: string; user_id: string | null; author: string; created_at: string }
export interface DishFile { id: string; task_id: string | null; category?: string; url?: string; link_id: string | null; guest: boolean; ready: boolean; path: string; name: string; mime: string; bytes: number; lib_id: string | null; author: string; created_at: string }
export interface DishLink { id: string; task_id: string; token: string; message: string; expires_at: string; off: boolean; max_files: number; created_at: string }
export interface DishSound { moment: string; task_id: string | null; name: string; updated_at: string }
type Rows = { plates: Plate[]; tasks: DishTask[]; notes: DishNote[]; files: DishFile[]; links: DishLink[] };
const NONE = (): Rows => ({ plates: [], tasks: [], notes: [], files: [], links: [] });

export const Dish = { ...NONE(), sounds: [] as DishSound[], me: '', loaded: false, missing: false, error: '' };
const KEY = 'dorma.dish';
const local = (): boolean => Store.mode !== 'db';
const keep = (): void => { try { localStorage.setItem(KEY, JSON.stringify({ plates: Dish.plates, tasks: Dish.tasks, notes: Dish.notes, files: Dish.files, links: Dish.links })); } catch { /* storage blocked */ } };
const uuid = (): string => crypto.randomUUID();
const now = (): string => new Date().toISOString();
export const canDish = (): boolean => allowed('dish', 'edit');
export const publicUrl = (path: string): string => `${SUPABASE_URL}/storage/v1/object/public/${MEDIA_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`;

/** Reads the whole board. False = it couldn't be read (what was there stays). */
export async function loadDish(): Promise<boolean> {
  if (!Dish.me) Dish.me = await myUserId();
  if (local()) {
    if (!Dish.loaded) { let v: Partial<Rows> = {}; try { v = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* unreadable */ } Object.assign(Dish, NONE(), v); }
    Dish.loaded = true; return true;
  }
  const c = db();
  const [p, t, n, f, l] = await Promise.all([
    c.from('dish_plates').select('id, name, name_ar, user_id, avatar, pos').order('pos').order('created_at'),
    c.from('dish_tasks').select('id, plate_id, kind, title, about, status, priority, due, category, links, pos, created_by, author, created_at, served_at').order('created_at', { ascending: false }).limit(1000),
    c.from('dish_notes').select('id, task_id, kind, text, user_id, author, created_at').order('id', { ascending: false }).limit(1000),
    c.from('dish_files').select('id, task_id, link_id, guest, ready, path, name, mime, bytes, lib_id, author, created_at, category, url').order('created_at', { ascending: false }).limit(1000),
    canDish() ? c.from('dish_links').select('id, task_id, token, message, expires_at, off, max_files, created_at').order('created_at') : Promise.resolve({ data: [], error: null }),
  ]);
  const bad = p.error || t.error || n.error || f.error || l.error;
  if (bad) { Dish.missing = /does not exist|relation|schema cache/i.test(bad.message || ''); Dish.error = bad.message || 'error'; return false; }
  void loadSounds();
  Object.assign(Dish, { plates: p.data || [], tasks: t.data || [], notes: (n.data || []).slice().reverse(), files: (f.data || []).slice().reverse(), links: l.data || [], loaded: true, missing: false, error: '' });
  return true;
}
/* the owner's own notification sounds: their list comes apart from the board, so a problem here never stops it */
async function loadSounds(): Promise<void> {
  const { data, error } = await db().from('dish_sounds').select('moment, task_id, name, updated_at'); if (error) return;
  Dish.sounds = (data || []) as DishSound[]; ownSounds(Dish.sounds, clip);
}
const clips: Record<string, string> = {}; // offline only
async function clip(moment: string): Promise<string> {
  if (local()) return clips[moment] || '';
  const { data } = await db().from('dish_sounds').select('audio').eq('moment', moment).maybeSingle(); return data?.audio || '';
}
/** Gives a kind of notification, or a task (its id), its own sound; null = back to the usual one. */
export async function saveSound(moment: string, c: { name: string; audio: string; task_id: string | null } | null): Promise<boolean> {
  const at = now();
  if (!local()) {
    const t = db().from('dish_sounds'), { data, error } = await (c ? t.upsert({ moment, task_id: c.task_id, name: c.name.slice(0, 200), audio: c.audio, updated_at: at }) : t.delete().eq('moment', moment)).select('moment');
    if (error || !data?.length) return false;
  } else if (c) clips[moment] = c.audio;
  Dish.sounds = Dish.sounds.filter((x) => x.moment !== moment); ownSounds(Dish.sounds, clip); // the old sound is dropped before the new one comes in
  if (c) { Dish.sounds.push({ moment, task_id: c.task_id, name: c.name, updated_at: at }); ownSounds(Dish.sounds, clip); }
  return true;
}
/** Every line of one task's chat (the board itself reads only the latest thousand lines). */
export async function loadChat(taskId: string): Promise<void> {
  if (local()) return;
  const { data, error } = await db().from('dish_notes').select('id, task_id, kind, text, user_id, author, created_at').eq('task_id', taskId).order('id').limit(1000);
  if (!error && data) Dish.notes = Dish.notes.filter((x) => x.task_id !== taskId).concat(data as DishNote[]);
}

const me = () => ({ user_id: Dish.me, author: signedInEmail().split('@')[0] || 'You' });
export async function addTask(plate_id: string, kind: string, title: string): Promise<DishTask | null> {
  const row = { id: uuid(), plate_id, kind, title: title.trim().slice(0, 1000), pos: Date.now() / 1000 };
  const full: DishTask = { ...row, about: '', status: 'new', priority: 0, due: null, category: '', links: [], created_by: Dish.me, author: me().author, created_at: now() };
  if (!local()) { const { data, error } = await db().from('dish_tasks').insert(row).select('author, created_at').single(); if (error) return null; Object.assign(full, data); }
  Dish.tasks.unshift(full); if (local()) keep(); return full;
}
/** Changes some fields of a task. The row on screen changes at once and goes back if the database says no. */
export async function changeTask(t: DishTask, patch: Partial<DishTask>): Promise<boolean> {
  const before = Object.fromEntries(Object.keys(patch).map((k) => [k, (t as unknown as Record<string, unknown>)[k]]));
  const from = Dish.plates.find((p) => p.id === t.plate_id); Object.assign(t, patch);
  if (local()) {
    const say = (kind: string, text: string) => Dish.notes.push({ id: Date.now() + Math.random(), task_id: t.id, kind, text, ...me(), created_at: now() });
    if (patch.plate_id && patch.plate_id !== before.plate_id) say('move', (from?.name || '') + ' → ' + (Dish.plates.find((p) => p.id === t.plate_id)?.name || ''));
    if (patch.status && patch.status !== before.status && t.kind === 'task') say('status', patch.status);
    keep(); return true;
  }
  const { data, error } = await db().from('dish_tasks').update(patch).eq('id', t.id).select('id');
  if (!error && data && data.length) return true;
  Object.assign(t, before); return false;
}
/** "I'll take it": the task moves to that plate and is being worked on. 'gone' = someone else was quicker. */
export async function takeTask(t: DishTask, plateId: string): Promise<'' | 'gone' | 'failed'> {
  const patch = { plate_id: plateId, status: 'cooking' };
  if (local()) return (await changeTask(t, patch)) ? '' : 'failed';
  const { data, error } = await db().from('dish_tasks').update(patch).eq('id', t.id).eq('plate_id', t.plate_id).eq('status', 'help').select('id');
  if (error) return 'failed'; if (!data?.length) return 'gone';
  Object.assign(t, patch); return '';
}
export async function removeTask(t: DishTask): Promise<boolean> {
  if (!local()) for (const f of Dish.files.filter((x) => x.task_id === t.id && x.path && !x.lib_id)) await removeFile(f); // their stored files go too
  if (!local()) { const { data, error } = await db().from('dish_tasks').delete().eq('id', t.id).select('id'); if (error || !data?.length) return false; }
  Dish.tasks = Dish.tasks.filter((x) => x.id !== t.id); if (local()) keep(); return true;
}
export async function say(taskId: string, text: string): Promise<boolean> {
  const row = { task_id: taskId, text: text.trim().slice(0, 4000) }; if (!row.text) return false;
  if (local()) { Dish.notes.push({ id: Date.now(), kind: 'say', ...row, ...me(), created_at: now() }); keep(); return true; }
  const { data, error } = await db().from('dish_notes').insert(row).select('id, task_id, kind, text, user_id, author, created_at').single();
  if (error) return false; Dish.notes.push(data as DishNote); return true;
}
export async function unsay(n: DishNote): Promise<boolean> {
  if (!local()) { const { data, error } = await db().from('dish_notes').delete().eq('id', n.id).select('id'); if (error || !data?.length) return false; }
  Dish.notes = Dish.notes.filter((x) => x.id !== n.id); if (local()) keep(); return true;
}

/* plates: the owner's to change */
export async function savePlate(p: Partial<Plate> & { name: string }): Promise<boolean> {
  const row = { id: p.id || uuid(), name: p.name.trim().slice(0, 60), name_ar: (p.name_ar || '').trim().slice(0, 60), user_id: p.user_id || null, pos: p.pos ?? Dish.plates.length };
  if (!row.name) return false;
  if (!local()) { const { error } = await db().from('dish_plates').upsert(row); if (error) return false; }
  const old = Dish.plates.find((x) => x.id === row.id); if (old) Object.assign(old, row); else Dish.plates.push({ ...row, avatar: '' });
  if (local()) keep(); return true;
}
/** The person's photo, a small picture kept in the plate's own row ('' removes it). */
export async function saveAvatar(p: Plate, avatar: string): Promise<boolean> {
  if (!local()) { const { data, error } = await db().rpc('dish_avatar', { p_plate: p.id, p_avatar: avatar }); if (error || data !== true) return false; }
  p.avatar = avatar; if (local()) keep(); return true;
}
/** A plate with anything on it can't be removed (the database refuses too). */
export async function removePlate(p: Plate): Promise<boolean> {
  if (Dish.tasks.some((t) => t.plate_id === p.id)) return false;
  if (!local()) { const { data, error } = await db().from('dish_plates').delete().eq('id', p.id).select('id'); if (error || !data?.length) return false; }
  Dish.plates = Dish.plates.filter((x) => x.id !== p.id); if (local()) keep(); return true;
}

/* files: they stay on the task; the Library is a choice */
/** Takes a file off the task. One that isn't in the Library is deleted for good. */
export async function removeFile(f: DishFile): Promise<boolean> {
  if (local()) return false;
  if (f.lib_id || !f.path) { const { data, error } = await db().from('dish_files').delete().eq('id', f.id).select('id'); if (error || !data?.length) return false; }
  else { const { data, error } = await db().functions.invoke('dish-drop', { body: { action: 'member-remove', id: f.id } }); if (error || !data?.ok) return false; }
  Dish.files = Dish.files.filter((x) => x.id !== f.id); return true;
}
/** "Add to the Library": notes the category; fileGuests (here, or in the studio of someone with Library rights) files it. */
export async function toLibrary(f: DishFile, category: string): Promise<boolean> {
  if (local()) return false;
  const { data, error } = await db().rpc('dish_to_library', { p_id: f.id, p_category: category }); if (error || data !== true) return false;
  f.category = category; return true;
}
let filing = false;
/** Puts guests' files, and files someone chose for the Library, into their category (hidden until approved). Returns how many went in. */
export async function fileGuests(): Promise<number> {
  if (filing || local() || !Store.draft || Store.conflict || !canDish() || !allowed('library', 'edit') || !media()) return 0;
  const list = guestItems(Store.draft, Dish.files, Dish.tasks, publicUrl); if (!list.length) return 0;
  filing = true;
  try {
    const fresh = list.filter((x) => x.item);
    if (fresh.length) {
      fresh.forEach((x) => Store.draft.media.push(x.item)); await saveDraft();
      // written down only once the draft really holds them; otherwise the next look tries again (same ids, never twice)
      if (!(Store.savedDraft?.media || []).some((m: { id: string }) => m.id === fresh[0].id)) return 0;
    }
    for (const x of list) { const { error } = await db().from('dish_files').update({ lib_id: x.id }).eq('id', x.file); if (!error) { const f = Dish.files.find((y) => y.id === x.file); if (f) f.lib_id = x.id; } }
    return fresh.length;
  } finally { filing = false; }
}

/* guest links */
export async function addLink(taskId: string, message: string, days: number): Promise<DishLink | null> {
  const { data, error } = await db().from('dish_links').insert({ task_id: taskId, message: message.trim().slice(0, 1000), expires_at: new Date(Date.now() + days * 864e5).toISOString() })
    .select('id, task_id, token, message, expires_at, off, max_files, created_at').single();
  if (error) return null; Dish.links.push(data as DishLink); return data as DishLink;
}
export async function switchLink(l: DishLink, off: boolean): Promise<boolean> {
  const { data, error } = await db().from('dish_links').update({ off }).eq('id', l.id).select('id'); if (error || !data?.length) return false;
  l.off = off; return true;
}

/* ---------- notifications: the sidebar badge and the browser's own notices (only while the studio is open) ---------- */
const SEEN = 'dorma.dishSeen', POPPED = 'dorma.dishPop';
const get = (k: string): string => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const set = (k: string, v: string): void => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
/** What others did since the bell was last opened. The first visit starts from now: no flood of old news. */
export function news() { if (!get(SEEN)) set(SEEN, now()); return newsSince(Dish, Dish.me, get(SEEN)); }
/** Opened: everything on the board now counts as seen (measured by the database's own times, not this device's clock). */
export function newsSeen(): void { const n = news(); if (n.length) set(SEEN, n[0].at); }
/** News this device hasn't shown a notice for yet; asking marks it as shown (one window of the studio shows it). */
export function newToPop() {
  const n = news(), last = get(POPPED), fresh = n.filter((x) => Date.parse(x.at) > (Date.parse(last) || 0));
  if (fresh.length) set(POPPED, fresh[0].at);
  return fresh;
}
