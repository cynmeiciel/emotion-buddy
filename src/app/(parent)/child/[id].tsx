// P12 — Hồ sơ bé & giác quan (US-01, US-12, US-13, US-15; FR-02, FR-42)
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ChildForm } from '@shared/schemas.ts';
import type { Child } from '@shared/types.ts';
import { ChildRepository, type ChildInput } from '@/repositories/children';
import { useSession } from '@/stores/session';
import { useChildMode } from '@/stores/childMode';
import { syncNow } from '@/lib/sync/syncEngine';
import { errorText } from '@/lib/errors';
import { Banner, Button, Field, Screen, Segmented, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

const DEFAULTS: ChildInput = {
  nickname: '',
  birth_year: new Date().getFullYear() - 6,
  pronoun: 'con',
  reading_level: 'listen',
  sound_level: 'low',
  motion_level: 'reduced',
  font_scale: 1,
  tts_rate: 0.9,
  checkin_enabled: false,
  breath_seconds: 4,
};

export default function ChildProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const q = useQuery({
    queryKey: ['child', id],
    queryFn: () => ChildRepository.get(id),
    enabled: !isNew,
  });
  if (!isNew && !q.data)
    return (
      <Screen title="Hồ sơ bé">
        {q.isError ? <Banner tone="warn">{errorText(q.error)}</Banner> : null}
      </Screen>
    );
  return (
    <ChildEditor
      key={q.data?.updated_at ?? 'new'}
      id={id}
      initial={q.data ? pick(q.data) : DEFAULTS}
    />
  );
}

function ChildEditor({ id, initial }: { id: string; initial: ChildInput }) {
  const isNew = id === 'new';
  const accountId = useSession((s) => s.session?.user.id)!;
  const qc = useQueryClient();
  const [form, setForm] = useState<ChildInput>(initial);
  const [err, setErr] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      const parsed = ChildForm.safeParse({ ...form, nickname: form.nickname.trim() });
      if (!parsed.success) throw new Error('Kiểm tra biệt danh (1–20 ký tự) và năm sinh');
      return isNew ? ChildRepository.create(accountId, form) : ChildRepository.update(id, form);
    },
    onSuccess: async (child) => {
      await qc.invalidateQueries({ queryKey: ['children'] });
      useChildMode.getState().select(child.id);
      void syncNow(accountId, { childId: child.id }); // child-mode cache picks up new settings
      router.back();
    },
    onError: (e) => setErr(e instanceof Error && !('code' in e) ? e.message : errorText(e)),
  });

  const set = <K extends keyof ChildInput>(k: K, v: ChildInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));
  const years = Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - 10 + i);

  return (
    <Screen title={isNew ? 'Hồ sơ bé mới' : `Hồ sơ · ${form.nickname}`}>
      <Banner tone="info">Không cần dùng tên thật của bé — hãy đặt một biệt danh.</Banner>
      <Field
        label="Biệt danh"
        value={form.nickname}
        onChangeText={(v) => set('nickname', v)}
        maxLength={20}
      />
      <Segmented
        label="Năm sinh"
        value={form.birth_year}
        onChange={(v) => set('birth_year', v)}
        options={years.map((y) => ({ value: y, label: String(y) }))}
      />
      <Segmented
        label="Cách xưng hô trong truyện"
        value={form.pronoun}
        onChange={(v) => set('pronoun', v)}
        options={(['con', 'bé', 'mình', 'em'] as const).map((p) => ({ value: p, label: p }))}
      />
      <Segmented
        label="Khả năng đọc"
        value={form.reading_level}
        onChange={(v) => set('reading_level', v)}
        options={[
          { value: 'listen', label: 'Chỉ nghe' },
          { value: 'read', label: 'Đọc được chữ' },
        ]}
      />

      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.line,
          paddingTop: space.lg,
          gap: space.lg,
        }}
      >
        <T v="h2">Giác quan</T>
        <Segmented
          label="Âm thanh"
          value={form.sound_level!}
          onChange={(v) => set('sound_level', v)}
          options={[
            { value: 'off', label: 'Tắt' },
            { value: 'low', label: 'Nhỏ' },
            { value: 'medium', label: 'Vừa' },
          ]}
        />
        <Segmented
          label="Chuyển động"
          value={form.motion_level!}
          onChange={(v) => set('motion_level', v)}
          options={[
            { value: 'off', label: 'Tắt' },
            { value: 'reduced', label: 'Giảm' },
            { value: 'normal', label: 'Bình thường' },
          ]}
        />
        <Segmented
          label="Cỡ chữ"
          value={form.font_scale!}
          onChange={(v) => set('font_scale', v)}
          options={[
            { value: 1, label: 'Vừa' },
            { value: 2, label: 'Lớn' },
            { value: 3, label: 'Rất lớn' },
          ]}
        />
        <Segmented
          label="Tốc độ đọc (Chậm → Nhanh)"
          value={Number(form.tts_rate)}
          onChange={(v) => set('tts_rate', v)}
          options={[0.7, 0.8, 0.9, 1.0, 1.1].map((r) => ({
            value: r,
            label: r === 0.7 ? 'Chậm' : r === 1.1 ? 'Nhanh' : String(r),
          }))}
        />
        {/* GĐ3: check-in options, breath rhythm, calm sound (FR-33, FR-43) */}
      </View>

      {err && <Banner tone="warn">{err}</Banner>}
      <Button
        label="Lưu"
        onPress={() => save.mutate()}
        loading={save.isPending}
        disabled={!form.nickname.trim()}
      />
    </Screen>
  );
}

function pick(c: Child): ChildInput {
  const {
    nickname,
    birth_year,
    pronoun,
    reading_level,
    sound_level,
    motion_level,
    font_scale,
    tts_rate,
    checkin_enabled,
    checkin_options,
    breath_seconds,
    calm_sound,
  } = c;
  return {
    nickname,
    birth_year,
    pronoun,
    reading_level,
    sound_level,
    motion_level,
    font_scale,
    tts_rate: Number(tts_rate),
    checkin_enabled,
    checkin_options,
    breath_seconds,
    calm_sound,
  };
}
