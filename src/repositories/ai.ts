/**
 * AiService (report Hình 14). The app never retries an AI request on its own: if the result is
 * unknown the parent checks the draft list first (report §4.6.2).
 */
import type { Story, Task, WeeklySummary } from '@shared/types.ts';
import { supabase } from '@/lib/supabase';
import { AppError, fromFunctions, fromPostgrest } from '@/lib/errors';
import NetInfo from '@react-native-community/netinfo';

async function invoke<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  // fail fast offline: no request, no quota used (UC04 E1)
  const net = await NetInfo.fetch();
  if (net.isConnected === false) throw new AppError('NETWORK', 'Cần kết nối mạng để dùng AI');
  const { data, error } = await supabase.functions.invoke(fn, { body });
  if (error) throw await fromFunctions(error);
  return data as T;
}

export const AiService = {
  breakdownTask: (input: { child_id: string; title: string; note?: string; task_id?: string }) =>
    invoke<{ task: Task; remaining: number }>('breakdown-task', input),

  generateStory: (input: {
    child_id: string;
    situation: string;
    target_behavior: string;
    place?: string;
    story_id?: string;
  }) => invoke<{ story: Story; remaining: number }>('generate-story', input),

  summarizeWeek: (input: { child_id: string; week_start: string }) =>
    invoke<{ summary: WeeklySummary & { id: string }; cached: boolean; remaining: number | null }>(
      'summarize-week',
      input,
    ),

  async quota(): Promise<{ used: number; limit: number; remaining: number }> {
    const { data, error } = await supabase.rpc('get_my_quota');
    if (error) throw fromPostgrest(error);
    return data as { used: number; limit: number; remaining: number };
  },

  async feedback(input: {
    target_type: 'task' | 'story' | 'weekly_summary';
    target_id: string;
    reason: string;
    note?: string;
    parent_id: string;
  }) {
    const { error } = await supabase.from('ai_feedback').insert(input);
    if (error) throw fromPostgrest(error);
  },
};
