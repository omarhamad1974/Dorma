import { describe, it, expect } from 'vitest';
import { WORKSPACES, workspaceOf, workspaceTiles, workspacePanels, groupsForWorkspace, workspaceForPanel } from '../src/studio/workspaces.js';
import { TILES, MAX_TILES } from '../src/studio/quickmodel.js';

const GROUPS: [string, string, string, string[]][] = [
  ['content', 'Pages and content', 'pages', ['pages', 'carousels', 'blog', 'shop']],
  ['clients', 'Clients', 'clients', ['clients', 'proposals', 'wishlists']],
  ['design', 'Design', 'theme', ['style', 'theme', 'text', 'motion']],
];

describe('Workspaces', () => {
  it('has the six workspaces, each with known tiles and no more than the limit', () => {
    expect(WORKSPACES.map(w => w.id)).toEqual(['design', 'content', 'creative', 'marketing', 'sales', 'site']);
    WORKSPACES.forEach(w => {
      w.tiles.forEach(id => expect(TILES.some(t => t.id === id), w.id + ' tile ' + id).toBe(true));
      expect(workspaceTiles(w.id).length).toBeLessThanOrEqual(MAX_TILES);
      expect(w.say.length).toBeGreaterThan(10);
    });
  });
  it('treats an unknown or empty id as Everything', () => {
    expect(workspaceOf('')).toBeNull();
    expect(workspaceOf('nope')).toBeNull();
    expect(workspaceTiles('')).toEqual([]);
    expect(groupsForWorkspace(GROUPS, '')).toBe(GROUPS);
  });
  it('leaves out tiles and tabs the role cannot open', () => {
    const allowed = (p: string) => !['inbox', 'clients'].includes(p);
    expect(workspaceTiles('sales', allowed).some(t => t.panel === 'clients' || t.panel === 'inbox')).toBe(false);
    expect(workspacePanels('sales', allowed)).not.toContain('clients');
  });
  it('shows only the areas and tabs of the workspace, and keeps the open tab', () => {
    const g = groupsForWorkspace(GROUPS, 'sales');
    expect(g.map(x => x[0])).toEqual(['clients', 'content']);
    expect(g[0][3]).toEqual(['clients', 'proposals', 'wishlists']);
    expect(g[1][3]).toEqual(['shop']);
    const kept = groupsForWorkspace(GROUPS, 'sales', 'theme');
    expect(kept.find(x => x[0] === 'design')![3]).toEqual(['theme']);
  });
  it('finds the workspace a tab belongs to', () => {
    expect(workspaceForPanel('theme')!.id).toBe('design');
    expect(workspaceForPanel('nope')).toBeNull();
  });
});
