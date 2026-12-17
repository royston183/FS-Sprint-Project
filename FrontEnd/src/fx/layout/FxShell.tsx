import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from '@/lib/client/nav';
import { APP } from '@/config/app.config';
import { currentUser, logout } from '@/fx/auth/session';
import { FxSidebar } from './FxSidebar';
import { FxTopbar } from './FxTopbar';
import { FxUserContext } from './session-context';
import './fx.css';

/** The frame around every page after sign-in: sidebar of the person's role, header, content, footer. */
export function FxShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  // Read once: the shell is created again after every sign-in and sign-out (App.tsx keys it by the navigation version).
  const [user] = useState(currentUser);
  // The mobile menu belongs to the page it was opened on, so any navigation closes it without an effect.
  const [navOpenAt, setNavOpenAt] = useState<string | null>(null);
  const navOpen = navOpenAt === pathname;
  const signOut = () => { logout(); router.replace('/login'); router.refresh(); };
  // A workspace login without an FX user (for example a cleared session) cannot show any office: back to the sign-in page.
  useEffect(() => { if (!user) signOut(); });
  if (!user) return <main className="login"><section className="login-panel"><div className="login-card"><p>Loading…</p></div></section></main>;
  return (
    <FxUserContext.Provider value={user}>
      <div className="app">
        <FxSidebar role={user.role} open={navOpen} onNavigate={() => setNavOpenAt(null)} />
        <div className="main">
          <FxTopbar navOpen={navOpen} onToggleNav={() => setNavOpenAt(navOpen ? null : pathname)} onSignOut={signOut} />
          <main className="content">{children}</main>
          <footer className="page-footer"><span>{APP.name} <i />{APP.subtitle}</span><span>{APP.footerVersion}</span></footer>
        </div>
      </div>
    </FxUserContext.Provider>
  );
}
