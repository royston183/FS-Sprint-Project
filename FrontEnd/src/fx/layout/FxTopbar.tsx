import { Fragment, useEffect, useRef, useState } from 'react';
import { ChevronRight, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { useRouter, usePathname } from '@/lib/client/nav';
import { useTheme } from '@/lib/client/theme';
import { roleTitle } from '@/fx/registry';
import { crumbsFor } from './crumbs';
import { useFxUser } from './session-context';

const initialsOf = (name: string): string => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

/** The person's menu: who is signed in, with which office role, and sign-out. */
function ProfileMenu({ onSignOut }: { onSignOut: () => void }) {
  const user = useFxUser();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="fx-profile" ref={box}>
      <button type="button" className="fx-profile-button" aria-haspopup="menu" aria-expanded={open} aria-label={`Profile menu, ${user.id}`} onClick={() => setOpen(o => !o)}>
        <span className="avatar" aria-hidden="true">{initialsOf(user.id)}</span>
        <span className="fx-user"><b>{user.id}</b><small>{roleTitle(user.role)}</small></span>
      </button>
      {open && (
        <div className="fx-menu" role="menu" aria-label="Profile">
          <div className="fx-menu-head"><b>{user.id}</b><small>{roleTitle(user.role)} access, with Reporting</small></div>
          <button type="button" role="menuitem" className="fx-menu-item" onClick={onSignOut}><LogOut size={15} />Sign out of FX Structure</button>
        </div>
      )}
    </div>
  );
}

export function FxTopbar({ navOpen, onToggleNav, onSignOut }: { navOpen: boolean; onToggleNav: () => void; onSignOut: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const [theme, setTheme] = useTheme();
  const crumbs = crumbsFor(pathname);
  return (
    <header className="topbar">
      <button className="icon-button menu-toggle" onClick={onToggleNav} aria-label="Toggle navigation" aria-expanded={navOpen} aria-controls="workspace-navigation"><Menu size={20} /></button>
      <nav className="top-crumb" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <Fragment key={`${i}-${c.label}`}>
            {i > 0 && <ChevronRight size={14} />}
            <button aria-current={c.href ? undefined : 'page'} onClick={() => router.push(c.href ?? pathname)}>{c.label}</button>
          </Fragment>
        ))}
      </nav>
      <div className="top-actions">
        <button className="button secondary small theme-toggle" aria-pressed={theme === 'dark'} title={theme === 'light' ? 'Switch to night mode' : 'Switch to day mode'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
          {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />} {theme === 'light' ? 'Night' : 'Day'}
        </button>
        <span className="top-divider" />
        <ProfileMenu onSignOut={onSignOut} />
        <button className="icon-button" onClick={onSignOut} aria-label="Sign out" title="Sign out"><LogOut size={16} /></button>
      </div>
    </header>
  );
}
