import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ChildRepository } from '@/repositories/children';
import { useChildMode } from '@/stores/childMode';

/** Children of the account + the one selected in the switcher (falls back to the first). */
export function useChildren() {
  const q = useQuery({ queryKey: ['children'], queryFn: ChildRepository.list });
  const selectedId = useChildMode((s) => s.selectedChildId);
  const select = useChildMode((s) => s.select);
  const children = q.data ?? [];
  const selected = children.find((c) => c.id === selectedId) ?? children[0] ?? null;
  useEffect(() => {
    if (selected && selected.id !== selectedId) select(selected.id);
  }, [selected, selectedId, select]);
  return { ...q, children, selected };
}
