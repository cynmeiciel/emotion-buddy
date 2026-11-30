/**
 * Loads the journal weeks for the ExportSheet (rendering is in templates.ts). Observations: server rows merged with offline copies, so notes
 * written without network are included too.
 */
import { addDays } from '@shared/dates.ts';
import { OfflineStore } from '@/lib/db/offlineStore';
import { mergeObservations } from '@/lib/observations';
import { WeekRepository } from '@/repositories/week';
import { journalWeekStarts, type JournalWeek } from './templates';

export async function loadJournal(
  accountId: string,
  childId: string,
  weeks: number,
  withSummary: boolean,
): Promise<JournalWeek[]> {
  if (weeks === 0) return [];
  const local = await new OfflineStore(accountId).localObservations(childId);
  return Promise.all(
    journalWeekStarts(weeks).map(async (weekStart) => {
      const end = addDays(weekStart, 7);
      const [stats, remote, summary] = await Promise.all([
        WeekRepository.stats(childId, weekStart),
        WeekRepository.observations(childId, weekStart),
        withSummary ? WeekRepository.savedSummary(childId, weekStart) : Promise.resolve(null),
      ]);
      const from = new Date(`${weekStart}T00:00:00+07:00`).toISOString();
      const to = new Date(`${end}T00:00:00+07:00`).toISOString();
      const inWeek = local.filter((o) => o.occurred_at >= from && o.occurred_at < to);
      return { weekStart, stats, observations: mergeObservations(remote, inWeek), summary };
    }),
  );
}
