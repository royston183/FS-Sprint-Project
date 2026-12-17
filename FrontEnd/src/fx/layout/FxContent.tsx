import { useRouter } from '@/lib/client/nav';
import { CatalogView } from '@/components/shell/CatalogView';
import { resolveTrail } from '@/config/catalog';
import { appByRoute, canOpen, roleTitle, sectionById, sectionsFor } from '@/fx/registry';
import { useFxUser } from './session-context';

function Notice({ title, children, action }: { title: string; children: string; action: string }) {
  const router = useRouter();
  return (
    <section className="panel empty" role="alert">
      <h1>{title}</h1>
      <p>{children}</p>
      <button className="button" onClick={() => router.push('/')}>{action}</button>
    </section>
  );
}

/**
 * The route guard: a page opens only when the registry lets the signed-in role open it. Everything that is allowed is
 * shown by the catalogue (which is built from the same registry); the rest ends on one of two pages.
 */
export function FxContent({ path }: { path: string[] }) {
  const user = useFxUser();
  const [first, second, ...rest] = path;
  let verdict: 'ok' | 'unauthorised' | 'unknown' = 'unknown';
  if (path.length === 0 || (path.length === 1 && first === 'how-it-works')) verdict = 'ok';
  // The template's workspace settings: not in the navigation, open by address for any signed-in role.
  else if (first === 'settings') verdict = resolveTrail(path, false).invalid ? 'unknown' : 'ok';
  else if (path.length === 1 && sectionById(first)) verdict = sectionsFor(user.role).some(s => s.id === first) ? 'ok' : 'unauthorised';
  else if (path.length === 2 && rest.length === 0) {
    const app = appByRoute(`/${first}/${second}`);
    if (app) verdict = canOpen(user.role, app) ? 'ok' : 'unauthorised';
  }
  if (verdict === 'unauthorised') return <Notice title="You do not have access to this page" action="Go to Home">{`The ${roleTitle(user.role)} role cannot open it. Ask your administrator if you need access.`}</Notice>;
  if (verdict === 'unknown') return <Notice title="Page not found" action="Go to Home">This page does not exist in FX Structure. Use the menu or go back to Home.</Notice>;
  // Keyed by path so the page search starts empty on every page.
  return <CatalogView key={path.join('/')} path={path} />;
}
