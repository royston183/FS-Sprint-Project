import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link, usePathname } from '@/lib/client/nav';
import { APP } from '@/config/app.config';
import { ICONS } from '@/components/ui/icons';
import { appsFor, sectionsFor, type FxRole } from '@/fx/registry';

/**
 * The left rail: 64 px, expands to the full width on hover or keyboard focus; on phones it opens as an overlay.
 * Home, How it works, then one expandable section per office the role may use (its own office and Reporting).
 */
export function FxSidebar({ role, open, onNavigate }: { role: FxRole; open: boolean; onNavigate: () => void }) {
  const pathname = usePathname().replace(/\/+$/, '') || '/';
  // A section the person has not toggled is open while one of its screens is shown.
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const HomeIcon = ICONS.overview, FlowIcon = ICONS.workflow;
  const link = (href: string, label: string, Icon: typeof HomeIcon, sub = false) => {
    const active = pathname === href;
    return (
      <Link key={href} href={href} title={label} onClick={onNavigate} className={`${active ? 'active' : ''} ${sub ? 'fx-sub' : ''}`} aria-current={active ? 'page' : undefined}>
        <Icon size={sub ? 17 : 20} /><span>{label}</span>{active && <i />}
      </Link>
    );
  };
  return (
    <aside id="workspace-navigation" className={`sidebar ${open ? 'mobile-open' : ''}`}>
      <Link className="brand" href="/" aria-label={`${APP.name} home`} onClick={onNavigate}>
        <img src={APP.logo} alt="" /><span><strong>{APP.name}</strong><small>{APP.subtitle}</small></span>
      </Link>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Main navigation">
        {link('/', 'Home', HomeIcon)}
        {link('/how-it-works', 'How it works', FlowIcon)}
        {sectionsFor(role).map(section => {
          const apps = appsFor(role, section.id);
          const current = apps.some(a => a.route === pathname) || pathname === `/${section.id}`;
          const expanded = toggled[section.id] ?? current;
          const Icon = ICONS[section.icon];
          return (
            <div key={section.id} className="fx-group">
              <button type="button" className={`fx-group-head ${current ? 'active' : ''}`} aria-expanded={expanded} aria-controls={`fx-group-${section.id}`} title={section.title}
                onClick={() => setToggled(t => ({ ...t, [section.id]: !expanded }))}>
                <Icon size={20} /><span>{section.title}</span><ChevronDown size={15} className="fx-chevron" aria-hidden="true" />
              </button>
              {expanded && <div id={`fx-group-${section.id}`} className="fx-group-items" role="group" aria-label={section.title}>
                {apps.map(a => link(a.route, a.name, ICONS[a.icon], true))}
              </div>}
            </div>
          );
        })}
      </nav>
      <div className="sidebar-bottom">
        <div className="workspace-card"><span className="mini-mark">{APP.name.charAt(0)}</span><div><b>{APP.workspaceLabel}</b><small>{APP.workspaceNote}</small></div></div>
      </div>
    </aside>
  );
}
