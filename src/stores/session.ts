import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

interface SessionState {
  ready: boolean;
  session: Session | null;
  consented: boolean | null; // null = unknown yet
  setConsented: (v: boolean) => void;
}

export const useSession = create<SessionState>((set) => ({
  ready: false,
  session: null,
  consented: null,
  setConsented: (consented) => set({ consented }),
}));

async function loadConsent(userId: string) {
  const { data } = await supabase
    .from('profiles')
    .select('consented_at')
    .eq('id', userId)
    .maybeSingle();
  useSession.setState({ consented: !!data?.consented_at });
}

/** Call once at startup (root layout). */
export function initSession(): () => void {
  supabase.auth.getSession().then(({ data }) => {
    useSession.setState({ ready: true, session: data.session });
    if (data.session) void loadConsent(data.session.user.id);
  });
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    useSession.setState({ session, ready: true, ...(session ? {} : { consented: null }) });
    if (session) void loadConsent(session.user.id);
  });
  return () => data.subscription.unsubscribe();
}

export function accountId(): string | null {
  return useSession.getState().session?.user.id ?? null;
}
