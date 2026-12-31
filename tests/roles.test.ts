import { describe, it, expect } from 'vitest';
import { configAreas, stripWords, can, cleanPerms, panelLevel, wordsOnly, missing, refusalText, makePassword, passwordOk, usernameOk, loginAddress, loginName, isUsername, emailOk, roleId, roleSummary, boardOnlyPerms, OWNER_PERMS } from '../src/studio/roles.js';

const base = () => ({ site: { brand: 'Dorma', footer: { en: 'Hi', ar: 'x' } }, theme: { accent: '#fff' },
  pages: [{ id: 'home', title: 'Home', sections: [{ id: 's1', type: 'hero', title: 'Hi', image: 'm1', style: { pad: 'm' } }] }],
  posts: [{ id: 'p', title: 'A' }], media: [], flows: [{ id: 'f', items: [{ id: 'x', label: 'Plan', kind: 'button' }] }] });
const c = (o: any) => JSON.parse(JSON.stringify(o));

describe('configAreas', () => {
  it('a text or picture change is "words"', () => {
    const d = c(base()); d.pages[0].sections[0].title = { en: 'Hello', ar: 'مرحبا' }; d.pages[0].sections[0].image = 'm2';
    expect(configAreas(base(), d)).toEqual(['words']);
  });
  it('a section setting or a new section is "pages"', () => {
    const d = c(base()); d.pages[0].sections[0].style.pad = 'l'; expect(configAreas(base(), d)).toEqual(['pages']);
    const e = c(base()); e.pages[0].sections.push({ id: 's2', type: 'cta' }); expect(configAreas(base(), e)).toEqual(['pages']);
  });
  it('defaults filled in by opening an editor are not a change', () => {
    const d = c(base()); Object.assign(d.pages[0].sections[0], { flowUnder: { flowId: '', display: '', align: 'start' }, bgfx: { type: 'default' }, anim: {} });
    expect(configAreas(base(), d)).toEqual([]);
  });
  it('maps other settings to their areas', () => {
    const d = c(base()); d.theme.accent = '#000'; d.posts[0].title = 'B'; d.media.push({ id: 'm9' }); d.flows[0].items[0].kind = 'note'; d.site.footer.en = 'Bye';
    expect(configAreas(base(), d).sort()).toEqual(['blocks', 'blog', 'design', 'library', 'words'].sort());
  });
  it('key order does not matter', () => {
    const d = { pages: base().pages, theme: { accent: '#fff' }, site: base().site, posts: base().posts, media: [], flows: base().flows };
    expect(configAreas(base(), d)).toEqual([]);
  });
  it('stripWords keeps structure only', () => { expect(stripWords({ title: 'x', type: 'hero', items: [{ label: 'a', icon: 'i' }] })).toEqual({ items: [{ icon: 'i' }], type: 'hero' }); });
});

describe('levels', () => {
  const ed = cleanPerms({ words: 'publish', blog: 'publish', pages: 'view', bogus: 'edit', design: 'nope' });
  it('cleans unknown areas and levels', () => { expect(ed).toEqual({ words: 'publish', blog: 'publish', pages: 'view' }); });
  it('can() ranks none < view < edit < publish', () => {
    expect(can(ed, 'words', 'edit')).toBe(true); expect(can(ed, 'pages', 'edit')).toBe(false); expect(can(ed, 'design', 'view')).toBe(false);
    expect(can(OWNER_PERMS, 'team', 'publish')).toBe(true); expect(can(ed, 'words', 'none')).toBe(false);
  });
  it('words-only on Pages, full on Blog, hidden on Design', () => {
    expect(wordsOnly(ed, 'pages')).toBe(true); expect(wordsOnly(ed, 'blog')).toBe(false);
    expect(panelLevel(ed, 'pages')).toBe('publish'); expect(panelLevel(ed, 'theme')).toBe('none'); expect(panelLevel(ed, 'outline')).toBe('view');
    expect(panelLevel(ed, 'team')).toBe('none');
  });
  it('lists what is missing to publish', () => { expect(missing(ed, ['words', 'library'], 'publish')).toEqual(['library']); });
  it('explains refusals in words', () => {
    expect(refusalText('not allowed: design, pages')).toBe("Your role can't change Design, Pages and outline. That change was not saved.");
    expect(refusalText('not allowed to publish: library')).toMatch(/can't publish changes to Library/);
    expect(refusalText('something else')).toBe('');
  });
});

describe('people helpers', () => {
  it('signs in with a username or an email', () => {
    expect(loginAddress(' Shaban ')).toBe('shaban@team.invalid'); expect(emailOk(loginAddress('shaban'))).toBe(true);
    expect(loginAddress('a@b.co')).toBe('a@b.co'); expect(loginAddress('')).toBe('');
    expect(loginName('shaban@team.invalid')).toBe('shaban'); expect(loginName('a@b.co')).toBe('a@b.co');
    expect(isUsername('a@b.co')).toBe(false); expect(usernameOk('ahmed.ab')).toBe(true); expect(usernameOk('ab')).toBe(false); expect(usernameOk('أحمد')).toBe(false); expect(usernameOk('a b c')).toBe(false);
  });
  it('makes readable passwords that pass the check', () => { for (let i = 0; i < 20; i++) { const p = makePassword(); expect(passwordOk(p)).toBe(true); expect(p).toMatch(/^[a-z]{4}-\d{4}-[a-z]{4}$/); } });
  it('role ids are unique slugs', () => { expect(roleId('Sales team', [{ id: 'sales-team' }])).toBe('sales-team-2'); expect(roleId('9 lives')).toBe('r-9-lives'); });
  it('summarises a role', () => { expect(roleSummary({ words: 'publish', library: 'edit', blog: 'view', pages: 'view' })).toBe('Text and pictures: Publish · Library: Edit · 2 more to view'); });
  it('knows an account for the team board alone', () => {
    expect(boardOnlyPerms({ dish: 'edit' })).toBe(true); expect(boardOnlyPerms({ dish: 'view', library: 'none' })).toBe(true);
    [null, {}, { dish: 'none' }, { library: 'edit' }, { dish: 'edit', library: 'view' }, OWNER_PERMS].forEach((p) => expect(boardOnlyPerms(p as any)).toBe(false));
  });
});
