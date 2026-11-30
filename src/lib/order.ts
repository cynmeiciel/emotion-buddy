/** Move one element of a list (drag end and the TalkBack Lên/Xuống actions). Out-of-range is a no-op. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return [...list];
  }
  const next = [...list];
  const [it] = next.splice(from, 1);
  next.splice(to, 0, it!);
  return next;
}

/**
 * Rows without stable ids (task steps, story pages) keep a parallel array of client-only keys.
 * After a drag the list reports the new key order; apply the same permutation to the items.
 * Keys missing from `prevKeys` are dropped, so a stale callback can never duplicate a row.
 */
export function applyKeyOrder<T>(
  items: readonly T[],
  prevKeys: readonly string[],
  nextKeys: readonly string[],
): T[] {
  return nextKeys.flatMap((k) => {
    const i = prevKeys.indexOf(k);
    return i >= 0 && i < items.length ? [items[i]!] : [];
  });
}
