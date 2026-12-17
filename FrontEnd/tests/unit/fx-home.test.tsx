import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceProvider } from '@/components/shell/WorkspaceProvider';
import { FxContent } from '@/fx/layout/FxContent';
import { FxUserContext } from '@/fx/layout/session-context';
import Home from '@/fx/pages/Home';
import HowItWorks from '@/fx/pages/HowItWorks';
import { appsFor, FX_APPS, roleTitle, type FxRole } from '@/fx/registry';
import type { FxUser } from '@/fx/auth/provider';
import { NavProvider } from '@/lib/client/nav';
import type { WorkspaceInfo } from '@/lib/workspace-types';

const workspace: WorkspaceInfo = {
  session: null, systemId: 'TEST', client: '100', relayUrl: 'http://localhost:3001', usesSap: false, services: [], gallery: false
};
const ROLES: FxUser[] = [
  { id: 'Front Office User', role: 'front-office' },
  { id: 'Mid Office User', role: 'mid-office' },
  { id: 'Back Office User', role: 'back-office' }
];
const render = (user: FxUser, node: React.ReactNode) => {
  vi.stubGlobal('location', { pathname: '/', search: '' });
  return renderToStaticMarkup(<NavProvider><WorkspaceProvider initial={workspace}><FxUserContext.Provider value={user}>{node}</FxUserContext.Provider></WorkspaceProvider></NavProvider>);
};
const hrefs = (html: string) => [...html.matchAll(/<a [^>]*class="tile application"[^>]*>/g)].map(m => /href="([^"]+)"/.exec(m[0])![1]);

afterEach(() => { vi.unstubAllGlobals(); });

describe('role Home', () => {
  it.each(ROLES)('welcomes $id and shows only the tiles that role may open', user => {
    const html = render(user, <Home />);
    expect(html).toContain(`Welcome, ${user.id}`);
    expect(html).toContain(roleTitle(user.role));
    expect(html).toContain('OPERATIONAL APPLICATIONS');
    expect(html).toContain('REPORTING APPLICATIONS');
    expect(html).toContain('Find an application');
    expect(hrefs(html)).toEqual(appsFor(user.role).map(a => a.route));
    const foreign = FX_APPS.filter(a => !appsFor(user.role).includes(a));
    for (const app of foreign) expect(html, app.id).not.toContain(`href="${app.route}"`);
  });
});

describe('How it works', () => {
  it('shows four phases with every screen as a planned step', () => {
    const html = render(ROLES[0], <HowItWorks />);
    expect(html.match(/class="panel fx-phase"/g)).toHaveLength(4);
    for (const app of FX_APPS) expect(html, app.id).toContain(`>${app.id}<`);
    expect(html.match(/>Planned</g)).toHaveLength(FX_APPS.length);
  });
});

describe('route guard', () => {
  const at = (role: FxRole, path: string[]) => render(ROLES.find(u => u.role === role)!, <FxContent path={path} />);
  it('refuses an office the role does not have, with the unauthorised page', () => {
    for (const path of [['mid-office'], ['mid-office', 'mo-monitor'], ['back-office', 'mtm']]) {
      const html = at('front-office', path);
      expect(html, path.join('/')).toContain('You do not have access to this page');
      expect(html).toContain('Go to Home');
    }
  });
  it('shows the not-found page for a path that is not in the registry', () => {
    for (const path of [['nothing'], ['front-office', 'nothing'], ['reporting', 'open-forwards', 'extra'], ['settings', 'nothing']]) {
      expect(at('front-office', path), path.join('/')).toContain('Page not found');
    }
  });
  it('lets a role open its own office, Reporting, Home and How it works', () => {
    for (const path of [[], ['how-it-works'], ['front-office'], ['front-office', 'bu-request'], ['reporting', 'nop']]) {
      const html = at('front-office', path);
      expect(html, path.join('/')).not.toContain('You do not have access');
      expect(html, path.join('/')).not.toContain('Page not found');
    }
  });
});
