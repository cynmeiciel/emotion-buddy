/**
 * ChildModeStore (report Hình 15). Persisted so that killing and reopening the app returns to
 * Child Mode (FR-41). Leaving requires ParentGate. Also remembers which child the parent selected.
 */
import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

interface ChildModeState {
  active: boolean;
  childId: string | null;
  accountId: string | null;
  /** Parent Mode: child selected in the switcher (P2). */
  selectedChildId: string | null;
  enter: (accountId: string, childId: string) => void;
  exit: () => void;
  select: (childId: string | null) => void;
  reset: () => void;
}

export const useChildMode = create<ChildModeState>()(
  persist(
    (set) => ({
      active: false,
      childId: null,
      accountId: null,
      selectedChildId: null,
      enter: (accountId, childId) => set({ active: true, accountId, childId }),
      exit: () => set({ active: false }),
      select: (selectedChildId) => set({ selectedChildId }),
      reset: () => set({ active: false, childId: null, accountId: null, selectedChildId: null }),
    }),
    {
      name: 'child-mode',
      storage: createJSONStorage(() => Storage),
    },
  ),
);
