import { createContext, useContext, type ReactNode } from 'react';
import { useAppController, type AppController } from './useAppController';

const AppContext = createContext<AppController | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const ctrl = useAppController();
  return <AppContext.Provider value={ctrl}>{children}</AppContext.Provider>;
}

export function useApp(): AppController {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('AppProvider missing');
  return ctx;
}
