/**
 * P11 reads (RLS). The summary itself is produced only by the summarize-week Edge Function
 * (AiService.summarizeWeek); here we only read the stored one so opening the screen costs no quota.
 */
import { addDays } from '@shared/dates.ts';
import type { Observation, WeekStats, WeeklySummary } from '@shared/types.ts';
import { supabase } from '@/lib/supabase';
import { fromPostgrest } from '@/lib/errors';

const bounds = (weekStart: string) => ({
  from: new Date(`${weekStart}T00:00:00+07:00`).toISOString(),
  to: new Date(`${addDays(weekStart, 7)}T00:00:00+07:00`).toISOString(),
});

export const WeekRepository = {
  async stats(childId: string, weekStart: string): Promise<WeekStats> {
    const { data, error } = await supabase.rpc('get_week_stats', {
      p_child: childId,
      p_week_start: weekStart,
    });
    if (error) throw fromPostgrest(error);
    return data as WeekStats;
  },

  /** Observations of the week, to show the evidence behind each pattern. */
  async observations(childId: string, weekStart: string): Promise<Observation[]> {
    const { from, to } = bounds(weekStart);
    const { data, error } = await supabase
      .from('observations')
      .select('*')
      .eq('child_id', childId)
      .gte('occurred_at', from)
      .lt('occurred_at', to)
      .order('occurred_at');
    if (error) throw fromPostgrest(error);
    return data as Observation[];
  },

  async savedSummary(
    childId: string,
    weekStart: string,
  ): Promise<(WeeklySummary & { id: string }) | null> {
    const { data, error } = await supabase
      .from('weekly_summaries')
      .select('id, payload, flags')
      .eq('child_id', childId)
      .eq('week_start', weekStart)
      .maybeSingle();
    if (error) throw fromPostgrest(error);
    if (!data) return null;
    const payload = data.payload as Omit<WeeklySummary, 'flags' | 'cached'>;
    return { id: data.id as string, ...payload, flags: data.flags, cached: true };
  },
};
