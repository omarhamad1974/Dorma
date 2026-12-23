/* Buffer (api.buffer.com) for the edge function "social-post": the requests, and reading the answers in plain words.
   No network here, so tests/socialpost.test.ts can check it. */

export type Platform = 'facebook' | 'instagram' | 'linkedin';
export const PLATFORMS: Platform[] = ['facebook', 'instagram', 'linkedin'];
export const NAME: Record<Platform, string> = { facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn' };
export type Channel = { id: string; platform: Platform; name: string; type: string; ok: boolean; why: string };
export type State = 'sending' | 'sent' | 'failed' | 'unsure';
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {});
const str = (v: unknown): string => (typeof v === 'string' ? v : '');

export const API_URL = 'https://api.buffer.com/graphql';
export const UPLOAD_URL = 'https://uploads.buffer.com/uploads';

export const Q_ACCOUNT = 'query { account { organizations { id name } } }';
export const Q_CHANNELS = 'query Channels($input: ChannelsInput!) { channels(input: $input) { id name displayName service type isDisconnected isLocked } }';
export const Q_POST = 'query Post($input: PostInput!) { post(input: $input) { id status externalLink error { message } } }';
export const M_CREATE = `mutation CreatePost($input: CreatePostInput!) {
  createPost(input: $input) { __typename ... on PostActionSuccess { post { id status externalLink } } ... on MutationError { message } }
}`;

/** A key as pasted: spaces around it dropped; '' when it can't be one. */
export const cleanKey = (v: unknown): string => { const k = str(v).trim(); return /^[\x21-\x7e]{10,500}$/.test(k) ? k : ''; };

/** The pages Buffer lists, only the three networks the studio posts to, each with why it can't be used. */
export function readChannels(list: unknown): Channel[] {
  return (Array.isArray(list) ? list : []).map(obj).filter((c) => PLATFORMS.includes(str(c.service).toLowerCase() as Platform) && str(c.id)).map((c) => {
    const platform = str(c.service).toLowerCase() as Platform, type = str(c.type).toLowerCase();
    let why = '';
    if (c.isDisconnected === true) why = `${NAME[platform]} signed Buffer out. Open Buffer and reconnect this page.`;
    else if (c.isLocked === true) why = 'Buffer has locked this page (more pages than the free plan allows).';
    else if (platform === 'instagram' && type === 'profile') why = 'This is a personal Instagram account. Switch it to a Business account in Instagram, then reconnect it in Buffer.';
    return { id: str(c.id), platform, name: str(c.displayName) || str(c.name) || NAME[platform], type, ok: !why, why };
  });
}

/** One page per network: the one picked before when it still exists, else a company page that works, else the first. */
export function pickChannels(channels: Channel[], before: unknown = {}): Partial<Record<Platform, string>> {
  const out: Partial<Record<Platform, string>> = {}, old = obj(before);
  for (const p of PLATFORMS) {
    const mine = channels.filter((c) => c.platform === p);
    const hit = mine.find((c) => c.id === old[p]) || mine.find((c) => c.ok && c.type !== 'profile') || mine.find((c) => c.ok) || mine[0];
    if (hit) out[p] = hit.id;
  }
  return out;
}

/** Longest text Buffer passes on. Instagram counts a new line as two. */
export const MAX_TEXT: Record<Platform, number> = { facebook: 5000, instagram: 2200, linkedin: 3000 };
export const textLength = (p: Platform, text: string): number => text.length + (p === 'instagram' ? (text.match(/\n/g) || []).length : 0);

/** '' when the post can go out, else what is wrong. */
export function postProblem(p: Platform, text: string, hasImage: boolean, story = false): string {
  if (p === 'instagram' && !hasImage) return 'Instagram needs a picture.';
  if (story && !hasImage) return 'A story needs a picture.';
  if (!text.trim() && !hasImage) return 'The post is empty.';
  const n = textLength(p, text);
  return n > MAX_TEXT[p] ? `The text is too long for ${NAME[p]}: ${n} characters, at most ${MAX_TEXT[p]}.` : '';
}

/** The createPost input: publish now, by Buffer itself (not a reminder on a phone). */
export function createInput(p: Platform, channelId: string, text: string, assetId: string, alt: string, story = false): Obj {
  const type = story && p !== 'linkedin' ? 'story' : 'post';
  const metadata = p === 'facebook' ? { facebook: { type } } : p === 'instagram' ? { instagram: { type, shouldShareToFeed: type === 'post' } } : null;
  return {
    channelId, text, mode: 'shareNow', schedulingType: 'automatic',
    ...(assetId ? { assets: [{ image: { id: assetId, ...(alt ? { metadata: { altText: alt } } : {}) } }] } : {}),
    ...(metadata ? { metadata } : {}),
  };
}

const b64 = (s: string): string => { let bin = ''; new TextEncoder().encode(s).forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin); };
/** Headers that send a whole picture to Buffer in one request (the tus protocol, creation with upload). */
export const uploadHeaders = (key: string, orgId: string, size: number, name: string): Record<string, string> => ({
  Authorization: `Bearer ${key}`, 'Tus-Resumable': '1.0.0', 'Upload-Length': String(size), 'Content-Type': 'application/offset+octet-stream',
  'Upload-Metadata': `filename ${b64(name)},organizationId ${b64(orgId)}`,
});

/** What went wrong with a request to Buffer; '' when the answer is usable. `body` is the parsed answer or null. */
export function apiProblem(status: number, body: unknown, what: 'read' | 'upload' | 'post' = 'read'): string {
  const b = obj(body), first = obj((Array.isArray(b.errors) ? b.errors : [])[0]), code = str(obj(first.extensions).code);
  if (status === 429 || code === 'RATE_LIMIT_EXCEEDED') return 'Buffer says there were too many requests for now. Try again in a while.';
  if (status === 401 || code === 'UNAUTHORIZED') return 'Buffer did not accept the key. Make a new key in Buffer and connect again.';
  if (what === 'upload' && status === 403) return 'The Buffer key may not add pictures. Make a new key in Buffer with every permission ticked and connect again.';
  if (status === 403 || code === 'FORBIDDEN') return 'The Buffer key is not allowed to do this. Make a new key in Buffer with every permission ticked and connect again.';
  if (str(first.message)) return 'Buffer answered: ' + str(first.message).slice(0, 300);
  if (status < 200 || status > 299 || body === null) return `Buffer did not answer properly (${status}). Try again in a moment.`;
  return '';
}

/** The createPost answer: the new post's id, or a refusal, or no clear answer (never try again blindly: that could post twice). */
export function readCreated(status: number, body: unknown): { id: string; error: string; unsure: boolean } {
  const made = obj(obj(obj(body).data).createPost), id = str(obj(made.post).id);
  if (id) return { id, error: '', unsure: false };
  if (str(made.message)) return { id: '', error: 'Buffer answered: ' + str(made.message).slice(0, 300), unsure: false };
  const errors = obj(body).errors, code = str(obj(obj((Array.isArray(errors) ? errors : [])[0]).extensions).code);
  const refused = [400, 401, 403, 404, 422, 429].includes(status) || ['UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'RATE_LIMIT_EXCEEDED', 'BAD_USER_INPUT', 'GRAPHQL_VALIDATION_FAILED'].includes(code);
  return { id: '', error: apiProblem(status, body, 'post') || 'Buffer gave no clear answer.', unsure: !refused };
}

/** A post's state at Buffer → the studio's. */
export function readPost(body: unknown): { state: State; url: string; error: string } {
  const p = obj(obj(obj(body).data).post), link = str(p.externalLink), url = /^https:\/\//.test(link) ? link : '';
  if (p.status === 'sent') return { state: 'sent', url, error: '' };
  if (p.status === 'error') return { state: 'failed', url: '', error: (str(obj(p.error).message) || 'The network refused the post.').slice(0, 500) };
  return { state: 'sending', url, error: '' };
}
