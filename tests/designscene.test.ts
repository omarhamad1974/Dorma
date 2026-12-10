import { describe, expect, it } from 'vitest';
import { normalize } from '../src/studio/data';
import { sectionFromTemplate } from '../src/studio/blocks';
import { designScene, sectionWithFlow, SCENE_PAGE } from '../src/studio/designscene';
import { sectionDesigns, flowDesigns, modalDesigns } from '../src/studio/restyle';
import { SECTION_TYPES, OPT } from '../src/studio/data';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };

function draft(): Any {
  const D: Any = normalize(null);
  const s: Any = sectionFromTemplate('cards-3'); s.id = 's-cards'; s.anchor = 'print'; s.hidden = true;
  s.title = { en: 'What we print', ar: 'ماذا نطبع' };
  D.pages[0].sections.push(s);
  return D;
}

describe('design picker scenes', () => {
  it('puts the section alone on a preview page, shown, without changing the draft', () => {
    const D = draft(), before = JSON.stringify(D), sec = D.pages[0].sections.find((x: Any) => x.id === 's-cards');
    const sc = designScene(D, { kind: 'section', edit: sec });
    expect(JSON.stringify(D)).toBe(before);
    expect(sc.page).toBe(SCENE_PAGE);
    const pg = sc.cfg.pages.find((p: Any) => p.id === SCENE_PAGE);
    expect(pg.nav).toBe(false);
    expect(pg.sections).toHaveLength(1);
    expect(pg.sections[0].hidden).toBe(false);
    expect(pg.sections[0].anchor).toBeUndefined();
    expect(pg.sections[0].title).toEqual(sec.title);
  });
  it('shows each design in its new look with the same words', () => {
    const D = draft(), sec = D.pages[0].sections.find((x: Any) => x.id === 's-cards');
    const list = sectionDesigns(D, sec, { rng: seq(0.1, 0.5, 0.9), types: SECTION_TYPES });
    expect(list.length).toBeGreaterThan(0);
    list.forEach((o: Any) => {
      const pg = designScene(D, { kind: 'section', edit: sec }, o).cfg.pages.find((p: Any) => p.id === SCENE_PAGE);
      expect(pg.sections[0].type).toBe(o.type);
      expect(pg.sections[0].title).toEqual(sec.title);
    });
    expect(D.pages[0].sections.find((x: Any) => x.id === 's-cards').type).toBe(sec.type);
  });
  it('shows a flow inside the section that uses it, with the new look', () => {
    const D = draft(), f = D.flows[0];
    expect(f).toBeTruthy();
    const host = sectionWithFlow(D, f.id);
    const o = flowDesigns(D, f, { rng: seq(0.3) })[0];
    const sc = designScene(D, { kind: 'flow', flow: f }, o);
    expect(sc.page).toBe(SCENE_PAGE);
    expect(sc.cfg.flows.find((x: Any) => x.id === f.id)).toEqual(o.flow);
    const s = sc.cfg.pages.find((p: Any) => p.id === SCENE_PAGE).sections[0];
    if (host) expect(s.type).toBe(host.type); else expect(s.flowId).toBe(f.id);
  });
  it('a flow nobody uses shows in a plain flow strip', () => {
    const D = draft(); D.flows.push({ id: 'f-lonely', name: 'Lonely', items: [] });
    const s = designScene(D, { kind: 'flow', flow: D.flows[D.flows.length - 1] }).cfg.pages.find((p: Any) => p.id === SCENE_PAGE).sections[0];
    expect(s.type).toBe('flowStrip'); expect(s.flowId).toBe('f-lonely');
  });
  it('opens a modal over the home page with its new look', () => {
    const D = draft(), m = D.modals[0];
    if (!m) return;
    const o = modalDesigns(D, m, { opens: OPT.modalOpen, rng: seq(0.2) })[0];
    const sc = designScene(D, { kind: 'modal', modal: m }, o);
    expect(sc.modal).toBe(m.id); expect(sc.page).toBe(D.site.homePage);
    expect(sc.cfg.modals.find((x: Any) => x.id === m.id).anim).toEqual(o.modal.anim);
  });
});
