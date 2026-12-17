import { useState } from 'react';
import { Search } from 'lucide-react';
import { TileSections } from '@/components/ui/TileSections';
import type { CatalogNode } from '@/config/catalog';
import { appsFor, roleTitle, sectionById } from '@/fx/registry';
import { useFxUser } from '@/fx/layout/session-context';

/** The role Home: a welcome, the office role, the tiles of the person's own office and of Reporting, and a search over them. */
export default function Home() {
  const user = useFxUser();
  const [query, setQuery] = useState('');
  // Only what the role may open ever becomes a tile: the same rule as the sidebar and the route guard.
  const apps = appsFor(user.role);
  const nodes: CatalogNode[] = apps.map(a => ({
    id: a.id, title: a.name, description: a.description, type: 'application', icon: a.icon, section: sectionById(a.section)?.tilesLabel
  }));
  const routeOf = (id: string) => apps.find(a => a.id === id)!.route;
  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">FX Structure</span>
          <div className="fx-title-row"><h1>Welcome, {user.id}</h1><span className="fx-role-tag">{roleTitle(user.role)}</span></div>
          <p>Your applications for foreign exchange hedging and the reports you share with the other offices.</p>
        </div>
        <label className="search"><Search size={17} />
          <input aria-label="Search applications" placeholder="Find an application…" value={query} onChange={e => setQuery(e.target.value)} />
          {query && <button aria-label="Clear search" onClick={() => setQuery('')}>×</button>}
        </label>
      </div>
      <TileSections nodes={nodes} query={query} label="APPLICATIONS" hrefFor={n => routeOf(n.id)} />
    </>
  );
}
