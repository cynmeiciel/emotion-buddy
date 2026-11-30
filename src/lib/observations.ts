/** Observation helpers shared by P4 and the PDF journal. Pure. */
import type { Observation } from '@shared/types.ts';

export const INTENSITY_VI: Record<string, string> = {
  mild: 'nhẹ',
  moderate: 'vừa',
  strong: 'mạnh',
};
export const PLACE_VI: Record<string, string> = {
  home: 'ở nhà',
  school: 'ở trường',
  outside: 'bên ngoài',
  other: 'nơi khác',
};

/** Server rows + offline copies: newer updated_at wins (same rule as the server); deleted dropped; newest first. */
export function mergeObservations(...lists: readonly Observation[][]): Observation[] {
  const merged = new Map<string, Observation>();
  for (const o of lists.flat()) {
    const cur = merged.get(o.id);
    if (!cur || o.updated_at > cur.updated_at) merged.set(o.id, o);
  }
  return [...merged.values()]
    .filter((o) => !o.deleted)
    .sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
}
