import { describe, expect, it } from 'vitest';
import { applications, hrefOfPage, pages, resolveTrail } from '@/config/catalog';
import { FX_APPS, FX_SECTIONS, pageKeyOf, slugOf } from '@/fx/registry';
import { FX_SCREENS } from '@/fx/screens';
import { CUSTOM_PAGES } from '@/pages/registry';

// Every screen is its own folder under src/fx/screens/<section>/<slug>/, matched to the registry by its route.
const folders = Object.keys(import.meta.glob('../../src/fx/screens/*/*/index.tsx'));

describe('FX screens', () => {
  it('has one folder per registry entry and no folder without an entry', () => {
    const expected = FX_APPS.map(a => `../../src/fx/screens/${a.section}/${slugOf(a)}/index.tsx`).sort();
    expect(folders.sort()).toEqual(expected);
  });

  it('registers a page for every screen, next to Home and How it works', () => {
    for (const app of FX_APPS) {
      expect(Object.hasOwn(FX_SCREENS, pageKeyOf(app)), app.id).toBe(true);
      expect(Object.hasOwn(CUSTOM_PAGES, pageKeyOf(app)), app.id).toBe(true);
    }
    expect(Object.hasOwn(CUSTOM_PAGES, 'fx-home')).toBe(true);
    expect(Object.hasOwn(CUSTOM_PAGES, 'fx-how-it-works')).toBe(true);
  });
});

describe('the catalogue generated from the registry', () => {
  it('opens every screen at its registry route', () => {
    for (const app of FX_APPS) {
      expect(hrefOfPage(pageKeyOf(app)), app.id).toBe(app.route);
      expect(resolveTrail(app.route.split('/').filter(Boolean), false).invalid, app.id).toBe(false);
    }
    expect(applications.map(a => a.href)).toEqual(expect.arrayContaining(FX_APPS.map(a => a.route)));
  });

  it('leads with Home and How it works, then one folder per section, and keeps Settings out of the navigation', () => {
    expect(pages.at(-1)?.id).toBe('settings');
    expect(pages.slice(0, 2).map(p => p.id)).toEqual(['overview', 'how-it-works']);
    expect(pages.slice(2, 2 + FX_SECTIONS.length).map(p => p.id)).toEqual(FX_SECTIONS.map(s => s.id));
    // Settings open by their address only: no sidebar link, no tile, no search hit.
    expect(resolveTrail(['settings', 'appearance'], false).invalid).toBe(false);
    expect(FX_SECTIONS.some(s => s.id === ('settings' as string))).toBe(false);
    // A section folder shows the tiles of its screens, so it has no page of its own.
    for (const s of FX_SECTIONS) expect(pages.find(p => p.id === s.id)?.page).toBeUndefined();
  });
});
