import type { Child } from '@shared/types.ts';
import { supabase } from '@/lib/supabase';
import { fromPostgrest } from '@/lib/errors';

export type ChildInput = Pick<Child, 'nickname' | 'birth_year' | 'pronoun' | 'reading_level'> &
  Partial<
    Pick<
      Child,
      | 'sound_level'
      | 'motion_level'
      | 'font_scale'
      | 'tts_rate'
      | 'checkin_enabled'
      | 'checkin_options'
      | 'breath_seconds'
      | 'calm_sound'
    >
  >;

export const ChildRepository = {
  async list(): Promise<Child[]> {
    const { data, error } = await supabase.from('children').select('*').order('nickname');
    if (error) throw fromPostgrest(error);
    return data as Child[];
  },

  async get(id: string): Promise<Child> {
    const { data, error } = await supabase.from('children').select('*').eq('id', id).single();
    if (error) throw fromPostgrest(error);
    return data as Child;
  },

  async create(parentId: string, input: ChildInput): Promise<Child> {
    const { data, error } = await supabase
      .from('children')
      .insert({ ...input, parent_id: parentId })
      .select('*')
      .single();
    if (error) throw fromPostgrest(error); // trigger raises 'INVALID_INPUT: Tối đa 3 hồ sơ bé'
    return data as Child;
  },

  async update(id: string, patch: Partial<ChildInput>): Promise<Child> {
    const { data, error } = await supabase
      .from('children')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw fromPostgrest(error);
    return data as Child;
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('children').delete().eq('id', id);
    if (error) throw fromPostgrest(error);
  },
};

export async function giveConsent(userId: string): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ consented_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw fromPostgrest(error);
}
