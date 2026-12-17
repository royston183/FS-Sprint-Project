// How people are identified. Only this file knows the demonstration users: to move to enterprise sign-in, SAP
// authentication or SSO, write another FxAuthProvider and change `authProvider` below; nothing else changes.
// The demonstration logins gate the screens in this browser; they are not a security boundary.
import type { FxRole } from '../registry';

export interface FxUser {
  /** The user ID shown in the sign-in list. */
  id: string;
  role: FxRole;
}

export interface FxAuthProvider {
  /** The users a person can pick on the sign-in page. */
  listUsers(): FxUser[];
  /** The user when the password is right, otherwise null. */
  authenticate(userId: string, password: string): FxUser | null;
  /** A user already known by ID (a restored session), or null. */
  find(userId: string): FxUser | null;
}

const DEMO_PASSWORD = 'demo';
const DEMO_USERS: readonly FxUser[] = [
  { id: 'Front Office User', role: 'front-office' },
  { id: 'Mid Office User', role: 'mid-office' },
  { id: 'Back Office User', role: 'back-office' }
];

export const demoProvider: FxAuthProvider = {
  listUsers: () => [...DEMO_USERS],
  find: userId => DEMO_USERS.find(u => u.id === userId) ?? null,
  authenticate: (userId, password) => (password === DEMO_PASSWORD ? DEMO_USERS.find(u => u.id === userId) ?? null : null)
};

/** The provider in use. */
export const authProvider: FxAuthProvider = demoProvider;
