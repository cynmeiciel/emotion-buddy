// P8 — Tạo truyện (US-07, FR-51) · GĐ2
// TODO(SV3): form situation / target_behavior / place; warn when target_behavior has "và"/"rồi"
// (03 §5.2 — suggest one story per behavior); "AI soạn truyện" → AiService.generateStory → story/[id];
// "Tự viết" → StoryRepository.save with one empty page. Mirror task/[id].tsx NewTask.
import { Banner, Screen } from '@/components/ui';

export default function NewStory() {
  return (
    <Screen title="Truyện mới">
      <Banner tone="info">
        Màn này thuộc GĐ2 (tuần 4–6). Xem TODO ở đầu file và 04-spec-giao-dien §2.1 P8.
      </Banner>
    </Screen>
  );
}
