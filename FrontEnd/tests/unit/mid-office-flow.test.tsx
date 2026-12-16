// How Mid Office Works (custom page): registered, reachable, four phases whose links open the Mid Office screens.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { hrefOfPage } from '@/config/catalog';
import { CUSTOM_PAGES } from '@/pages/registry';
import { NavProvider } from '@/lib/client/nav';
import { isLinkTarget } from '@/lib/drill/target';
import { MID_OFFICE_FLOW } from '@/pages/mid-office-flow/flow';
import MidOfficeFlowPage from '@/pages/mid-office-flow/MidOfficeFlowPage';

describe('How Mid Office Works', () => {
  it('is registered and opens inside the Mid Office folder', () => {
    expect(CUSTOM_PAGES['mid-office-flow']).toBeDefined();
    expect(hrefOfPage('mid-office-flow')).toBe('/mid-office/how-it-works');
  });

  it('has the four agreed phases in order', () => {
    expect(MID_OFFICE_FLOW.map(s => s.label)).toEqual(['Request to deal', 'Confirmation', 'Termination', 'Settlement']);
  });

  it('links every step, and every action except the Back Office hand-offs, to a Mid Office screen', () => {
    for (const step of MID_OFFICE_FLOW) {
      expect(isLinkTarget(step.drill), step.label).toBe(true);
      for (const item of step.items) {
        const handOff = item.tag?.includes('hand-off') ?? false;
        expect(isLinkTarget(item.drill), item.name).toBe(!handOff);
      }
    }
  });

  it('renders the steps and the status terms', () => {
    const html = renderToStaticMarkup(<NavProvider><MidOfficeFlowPage /></NavProvider>);
    for (const n of [1, 2, 3, 4]) expect(html).toContain(`Step ${n}`);
    expect(html).toContain('Forward Deal Confirmation');
    expect(html).toContain('15 Deal Termination Confirmed');
    expect(html).toContain('06 Consumption Approved');
  });
});
