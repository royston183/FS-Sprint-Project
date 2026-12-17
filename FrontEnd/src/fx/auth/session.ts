// The FX session of this browser tab: who is signed in and with which office role. It survives a page reload (the
// tab's sessionStorage) and ends on sign-out. The role is always read again from the provider, never trusted from
// storage. The template's own workspace login (src/lib/client/app-login.ts) is kept in step so its shell keeps working.
import { signIn as signInWorkspace, signOut as signOutWorkspace } from '@/lib/client/app-login';
import { authProvider, type FxUser } from './provider';

const KEY = 'fx-session';

export type FxLoginResult = { ok: true; user: FxUser } | { ok: false; reason: 'missing' | 'invalid' };

export const LOGIN_MESSAGES = {
  missing: 'Select a user and enter the password.',
  invalid: 'Incorrect password for the selected user.'
} as const;

export function login(userId: string, password: string): FxLoginResult {
  if (!userId.trim() || !password) return { ok: false, reason: 'missing' };
  const user = authProvider.authenticate(userId, password);
  if (!user) return { ok: false, reason: 'invalid' };
  signInWorkspace('demo', 'demo');
  try { sessionStorage.setItem(KEY, JSON.stringify({ userId: user.id })); } catch { /* storage blocked: signed out after a reload */ }
  return { ok: true, user };
}

export function currentUser(): FxUser | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { userId?: unknown } | null;
    return typeof saved?.userId === 'string' ? authProvider.find(saved.userId) : null;
  } catch { return null; }
}

export function logout(): void {
  try { sessionStorage.removeItem(KEY); } catch { /* storage blocked */ }
  signOutWorkspace();
}
