import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authProvider } from '@/fx/auth/provider';
import { currentUser, login, logout } from '@/fx/auth/session';
import { signedInUser } from '@/lib/client/app-login';
import { stubSessionStorage } from '../support/storage';

let store: Map<string, string>;
beforeEach(() => { vi.unstubAllGlobals(); store = stubSessionStorage(); });

describe('FX sign-in', () => {
  it('offers the three demonstration users', () => {
    expect(authProvider.listUsers().map(u => [u.id, u.role])).toEqual([
      ['Front Office User', 'front-office'], ['Mid Office User', 'mid-office'], ['Back Office User', 'back-office']
    ]);
  });

  it('signs each user in with the password demo and gives the office role', () => {
    for (const user of authProvider.listUsers()) {
      expect(login(user.id, 'demo')).toEqual({ ok: true, user });
      expect(currentUser()).toEqual(user);
    }
    expect(signedInUser()).toBe('demo');
  });

  it('refuses missing credentials and wrong passwords without signing in', () => {
    expect(login('', 'demo')).toEqual({ ok: false, reason: 'missing' });
    expect(login('Mid Office User', '')).toEqual({ ok: false, reason: 'missing' });
    expect(login('Mid Office User', 'Demo')).toEqual({ ok: false, reason: 'invalid' });
    expect(login('Somebody', 'demo')).toEqual({ ok: false, reason: 'invalid' });
    expect(currentUser()).toBeNull();
    expect(signedInUser()).toBeNull();
  });

  it('keeps the session for a reload and ends it on sign-out', () => {
    login('Back Office User', 'demo');
    expect(JSON.parse(store.get('fx-session') ?? '')).toEqual({ userId: 'Back Office User' });
    expect(currentUser()?.role).toBe('back-office');
    logout();
    expect(currentUser()).toBeNull();
    expect(signedInUser()).toBeNull();
  });

  it('reads the role from the provider, not from storage', () => {
    store.set('fx-session', JSON.stringify({ userId: 'Mid Office User', role: 'back-office' }));
    expect(currentUser()?.role).toBe('mid-office');
    store.set('fx-session', JSON.stringify({ userId: 'Nobody' }));
    expect(currentUser()).toBeNull();
  });
});
