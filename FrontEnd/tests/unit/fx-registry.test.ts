import { describe, expect, it } from 'vitest';
import { appById, appByRoute, appsFor, canOpen, FX_APPS, FX_ROLES, FX_SECTIONS, sectionsFor, type FxApp } from '@/fx/registry';

const names = (list: FxApp[]) => list.map(a => a.id);

describe('FX registry', () => {
  it('lists the 21 screens with unique IDs and routes', () => {
    expect(FX_APPS).toHaveLength(21);
    expect(new Set(FX_APPS.map(a => a.id)).size).toBe(21);
    expect(new Set(FX_APPS.map(a => a.route)).size).toBe(21);
  });

  it('keeps the requested sequence inside each section', () => {
    expect(names(appsFor('front-office', 'front-office'))).toEqual(['FO001', 'FO002', 'FO003']);
    expect(names(appsFor('mid-office', 'mid-office'))).toEqual(['MO001', 'MO002', 'MO003', 'MO004', 'MO005', 'MO006']);
    expect(names(appsFor('back-office', 'back-office'))).toEqual(['BO001', 'BO002', 'BO003', 'BO004', 'BO005', 'BO006']);
    expect(names(appsFor('back-office', 'reporting'))).toEqual(['RP001', 'RP002', 'RP003', 'RP004', 'RP005', 'RP006']);
  });

  it('gives each role its own office and Reporting, nothing else', () => {
    for (const { id } of FX_ROLES) {
      expect(sectionsFor(id).map(s => s.id)).toEqual([id, 'reporting']);
      expect(appsFor(id)).toHaveLength(9 + (id === 'front-office' ? 0 : 3));
    }
    expect(canOpen('front-office', appById('MO002')!)).toBe(false);
    expect(canOpen('mid-office', appById('MO002')!)).toBe(true);
    expect(canOpen('mid-office', appById('RP005')!)).toBe(true);
    expect(canOpen(null, appById('RP005')!)).toBe(false);
  });

  it('hides an inactive screen from everyone', () => {
    const off = { ...appById('RP001')!, active: false };
    expect(canOpen('front-office', off)).toBe(false);
  });

  it('finds a screen by its route, with or without a trailing slash', () => {
    expect(appByRoute('/mid-office/forward-deal-confirmation')?.id).toBe('MO002');
    expect(appByRoute('/mid-office/forward-deal-confirmation/')?.id).toBe('MO002');
    expect(appByRoute('/mid-office/nothing')).toBeUndefined();
  });

  it('names every screen route after its section and never shares an icon between siblings', () => {
    for (const s of FX_SECTIONS) {
      const own = FX_APPS.filter(a => a.section === s.id);
      expect(own.every(a => a.route.startsWith(`/${s.id}/`))).toBe(true);
      expect(new Set(own.map(a => a.icon)).size).toBe(own.length);
    }
    expect(new Set(FX_SECTIONS.map(s => s.icon)).size).toBe(FX_SECTIONS.length);
  });
});
