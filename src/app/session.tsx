import { createContext, startTransition, useContext, useState, type ReactNode } from 'react';
import { roles, type DemoSession, type Role } from '../domain/models';
import { mockSessionService } from '../data/mock';

type SessionContextValue = {
  session: DemoSession | null;
  signIn: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<DemoSession | null>(() => {
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem('polaris-demo-session') ?? 'null');
      if (stored && typeof stored === 'object' && 'role' in stored && roles.includes(stored.role as Role) && 'name' in stored && typeof stored.name === 'string' && 'id' in stored && typeof stored.id === 'string' && 'expeditionId' in stored && typeof stored.expeditionId === 'string') return stored as DemoSession;
    } catch { /* An unavailable browser store does not block a demo session. */ }
    return null;
  });

  async function signIn(role: Role) {
    const next = await mockSessionService.signInAsDemo(role);
    setSession(next);
    try { sessionStorage.setItem('polaris-demo-session', JSON.stringify(next)); } catch { /* In-memory demo entry remains available. */ }
  }

  async function signOut() {
    await mockSessionService.signOut();
    // Commit identity removal at the same priority as React Router navigation.
    // Otherwise the protected-route redirect can overtake the exit destination.
    startTransition(() => setSession(null));
    try { sessionStorage.removeItem('polaris-demo-session'); } catch { /* No operational records are persisted by this preview. */ }
  }

  return (
    <SessionContext.Provider value={{ session, signIn, signOut }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used within SessionProvider');
  return context;
}
