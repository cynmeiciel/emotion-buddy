/**
 * Schedules, tasks and stories (report Hình 14). Reads use RLS; every write goes through an RPC
 * (atomic parent+children, revision check) or an Edge Function (approve). Never update status directly.
 */
import type {
  ContentStatus,
  Flag,
  PromptLevel,
  Schedule,
  Story,
  StoryQuestion,
  StoryReminder,
  Task,
} from '@shared/types.ts';
import { supabase } from '@/lib/supabase';
import { fromFunctions, fromPostgrest } from '@/lib/errors';

const TASK_SELECT = '*, steps:task_steps(id, position, text, icon_key)';
const STORY_SELECT =
  '*, pages:story_pages(id, position, text, icon_key), questions:story_questions(id, position, prompt, options, correct_index)';

export const ScheduleRepository = {
  async forDate(childId: string, date: string): Promise<Schedule | null> {
    const { data, error } = await supabase
      .from('schedules')
      .select('*, items:schedule_items(*)')
      .eq('child_id', childId)
      .eq('for_date', date)
      .eq('is_template', false)
      .order('position', { referencedTable: 'schedule_items' })
      .maybeSingle();
    if (error) throw fromPostgrest(error);
    return data as Schedule | null;
  },

  async get(id: string): Promise<Schedule> {
    const { data, error } = await supabase
      .from('schedules')
      .select('*, items:schedule_items(*)')
      .eq('id', id)
      .order('position', { referencedTable: 'schedule_items' })
      .single();
    if (error) throw fromPostgrest(error);
    return data as Schedule;
  },

  async templates(childId: string): Promise<Schedule[]> {
    const { data, error } = await supabase
      .from('schedules')
      .select('*, items:schedule_items(*)')
      .eq('child_id', childId)
      .eq('is_template', true)
      .order('title');
    if (error) throw fromPostgrest(error);
    return data as Schedule[];
  },

  async save(s: {
    id?: string;
    child_id: string;
    title: string;
    is_template: boolean;
    for_date: string | null;
    revision?: number;
    items: Omit<Schedule['items'][number], 'id' | 'schedule_id' | 'position'>[];
  }) {
    const { data, error } = await supabase.rpc('save_schedule', { p: s });
    if (error) throw fromPostgrest(error);
    return data as { id: string; revision: number };
  },

  async applyTemplate(templateId: string, date: string, replace = false) {
    const { data, error } = await supabase.rpc('apply_schedule_template', {
      p_template: templateId,
      p_date: date,
      p_replace: replace,
    });
    if (error) throw fromPostgrest(error);
    return data as { id: string; revision: number };
  },
};

export const TaskRepository = {
  async list(childId: string, statuses: ContentStatus[] = ['draft', 'approved']): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select(TASK_SELECT)
      .eq('child_id', childId)
      .in('status', statuses)
      .order('updated_at', { ascending: false })
      .order('position', { referencedTable: 'task_steps' });
    if (error) throw fromPostgrest(error);
    return data as Task[];
  },

  async get(id: string): Promise<Task> {
    const { data, error } = await supabase
      .from('tasks')
      .select(TASK_SELECT)
      .eq('id', id)
      .order('position', { referencedTable: 'task_steps' })
      .single();
    if (error) throw fromPostgrest(error);
    return data as Task;
  },

  /** Manual create/edit. Editing approved content returns it to draft (FR-56). */
  async save(t: {
    id?: string;
    child_id: string;
    title: string;
    note: string | null;
    prompt_level: PromptLevel;
    revision?: number;
    steps: { text: string; icon_key: string }[];
    flags: Flag[];
  }) {
    const { data, error } = await supabase.rpc('save_task', { p: t });
    if (error) throw fromPostgrest(error);
    return data as { id: string; revision: number };
  },

  async approve(id: string, revision: number, acknowledged: string[]) {
    const { data, error } = await supabase.functions.invoke('approve-content', {
      body: { kind: 'task', id, revision, acknowledged_flags: acknowledged },
    });
    if (error) throw await fromFunctions(error);
    return data as { id: string; revision: number; approved_at: string };
  },

  async archive(id: string, revision: number) {
    const { error } = await supabase.rpc('archive_content', {
      p_kind: 'task',
      p_id: id,
      p_revision: revision,
    });
    if (error) throw fromPostgrest(error);
  },
};

export type StoryInput = Pick<
  Story,
  'child_id' | 'title' | 'situation' | 'target_behavior' | 'place'
> & {
  id?: string;
  revision?: number;
  pages: { text: string; icon_key: string }[];
  questions: Pick<StoryQuestion, 'prompt' | 'options' | 'correct_index'>[];
  flags: Flag[];
};

export const StoryRepository = {
  async list(childId: string, statuses: ContentStatus[] = ['draft', 'approved']): Promise<Story[]> {
    const { data, error } = await supabase
      .from('stories')
      .select(STORY_SELECT)
      .eq('child_id', childId)
      .in('status', statuses)
      .order('updated_at', { ascending: false })
      .order('position', { referencedTable: 'story_pages' })
      .order('position', { referencedTable: 'story_questions' });
    if (error) throw fromPostgrest(error);
    return data as Story[];
  },

  async get(id: string): Promise<Story> {
    const { data, error } = await supabase
      .from('stories')
      .select(STORY_SELECT)
      .eq('id', id)
      .order('position', { referencedTable: 'story_pages' })
      .order('position', { referencedTable: 'story_questions' })
      .single();
    if (error) throw fromPostgrest(error);
    return data as Story;
  },

  async save(s: StoryInput) {
    const { data, error } = await supabase.rpc('save_story', { p: s });
    if (error) throw fromPostgrest(error);
    return data as { id: string; revision: number };
  },

  async approve(id: string, revision: number, acknowledged: string[], pagesViewed: number) {
    const { data, error } = await supabase.functions.invoke('approve-content', {
      body: {
        kind: 'story',
        id,
        revision,
        acknowledged_flags: acknowledged,
        pages_viewed: pagesViewed,
      },
    });
    if (error) throw await fromFunctions(error);
    return data as { id: string; revision: number; approved_at: string };
  },

  async archive(id: string, revision: number) {
    const { error } = await supabase.rpc('archive_content', {
      p_kind: 'story',
      p_id: id,
      p_revision: revision,
    });
    if (error) throw fromPostgrest(error);
  },

  async setReminder(
    storyId: string,
    eventAt: Date,
    remindBeforeMin: 15 | 30 | 60,
    deviceId: string,
  ) {
    const { data, error } = await supabase
      .from('story_reminders')
      .insert({
        story_id: storyId,
        event_at: eventAt.toISOString(),
        remind_before_min: remindBeforeMin,
        device_id: deviceId,
      })
      .select('id')
      .single();
    if (error) throw fromPostgrest(error);
    return data.id as string;
  },

  /** Upcoming reminders of one story (all devices; only this device's ones fire here). */
  async reminders(storyId: string): Promise<StoryReminder[]> {
    const { data, error } = await supabase
      .from('story_reminders')
      .select('id, story_id, event_at, remind_before_min, device_id')
      .eq('story_id', storyId)
      .gt('event_at', new Date().toISOString())
      .order('event_at');
    if (error) throw fromPostgrest(error);
    return data as StoryReminder[];
  },

  async deleteReminder(id: string) {
    const { error } = await supabase.from('story_reminders').delete().eq('id', id);
    if (error) throw fromPostgrest(error);
  },
};
