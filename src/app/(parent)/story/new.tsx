// P8 — Tạo truyện (US-07, FR-51, UC08). Situation / target behavior / place, then
// "AI soạn truyện" (generate-story → P9) or "Tự viết" (manual draft with one page → P9).
// A behavior joining several actions gets a hint to split it into several stories (03 §5.2, T-17).
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { LIMITS } from '@shared/constants.ts';
import { looksMultiBehavior, UNSAFE_REQUEST_MESSAGE, unsafeRequest } from '@shared/rules.ts';
import { StoryRepository } from '@/repositories/content';
import { AiService } from '@/repositories/ai';
import { useChildren } from '@/hooks/useChildren';
import { errorText } from '@/lib/errors';
import { Banner, Button, Field, Screen } from '@/components/ui';

export default function NewStory() {
  const { selected } = useChildren();
  const [situation, setSituation] = useState('');
  const [behavior, setBehavior] = useState('');
  const [place, setPlace] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const qc = useQueryClient();

  const open = async (id: string) => {
    await qc.invalidateQueries({ queryKey: ['stories'] });
    router.replace({ pathname: '/(parent)/story/[id]', params: { id } });
  };

  const ai = useMutation({
    mutationFn: () =>
      AiService.generateStory({
        child_id: selected!.id,
        situation: situation.trim(),
        target_behavior: behavior.trim(),
        place: place.trim() || undefined,
      }),
    onSuccess: ({ story }) => open(story.id),
    onError: (e) => setErr(errorText(e)),
  });
  const manual = useMutation({
    mutationFn: () =>
      StoryRepository.save({
        child_id: selected!.id,
        title: situation.trim().slice(0, 80),
        situation: situation.trim(),
        target_behavior: behavior.trim(),
        place: place.trim() || null,
        pages: [{ text: 'Trang 1', icon_key: 'placeholder' }],
        questions: [],
        flags: [],
      }),
    onSuccess: (r) => open(r.id),
    onError: (e) => setErr(errorText(e)),
  });

  const multi = looksMultiBehavior(behavior);
  // T-18: frightening/punishing requests are stopped here, before any AI call or save
  const unsafe = unsafeRequest(situation, behavior, place);
  const ready = !!situation.trim() && !!behavior.trim() && !!selected && !unsafe;
  const busy = ai.isPending || manual.isPending;

  return (
    <Screen title="Truyện mới">
      <Field
        label="Tình huống sắp tới"
        value={situation}
        onChangeText={(t) => {
          setSituation(t);
          setErr(null);
        }}
        maxLength={LIMITS.storyFieldMax}
        placeholder="Ví dụ: Đi khám răng lần đầu"
      />
      <Field
        label="Bạn muốn bé làm gì trong tình huống đó?"
        value={behavior}
        onChangeText={(t) => {
          setBehavior(t);
          setErr(null);
        }}
        maxLength={LIMITS.storyFieldMax}
        placeholder="Ví dụ: Ngồi yên trên ghế"
        hint="Mỗi truyện nên tập trung vào một hành vi."
      />
      {multi && (
        <Banner tone="warn">
          Có vẻ có nhiều hành vi. Truyện dễ hiểu hơn khi chỉ có một hành vi — hãy tạo mỗi hành vi
          một truyện riêng.
        </Banner>
      )}
      <Field
        label="Ở đâu (không bắt buộc)"
        value={place}
        onChangeText={setPlace}
        maxLength={LIMITS.storyPlaceMax}
        placeholder="Ví dụ: Phòng khám nha khoa"
      />
      {unsafe && <Banner tone="warn">{UNSAFE_REQUEST_MESSAGE}</Banner>}
      {ai.isPending && <Banner tone="info">AI đang soạn truyện, khoảng 10–20 giây…</Banner>}
      {err && <Banner tone="warn">{err}</Banner>}
      <Button
        label="AI soạn truyện"
        onPress={() => ai.mutate()}
        loading={ai.isPending}
        disabled={!ready || busy}
      />
      <Button
        label="Tự viết"
        variant="secondary"
        onPress={() => manual.mutate()}
        loading={manual.isPending}
        disabled={!ready || busy}
      />
    </Screen>
  );
}
