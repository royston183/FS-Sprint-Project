// The signed-in FX user, handed to every page below the shell (the shell reads it once from fx/auth/session.ts).
import { createContext, useContext } from 'react';
import type { FxUser } from '@/fx/auth/provider';

export const FxUserContext = createContext<FxUser | null>(null);

export function useFxUser(): FxUser {
  const user = useContext(FxUserContext);
  if (!user) throw new Error('useFxUser must be used inside FxShell.');
  return user;
}
