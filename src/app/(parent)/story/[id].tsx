// P9 — Duyệt truyện (US-08, FR-20/22/55) · GĐ2
// TODO(SV3): tabs "Xem như bé · n/N" (reuse the C5 page component, count pages viewed for THIS revision)
// and "Sửa" (pages + questions). Approval: evaluateStoryApproval(..., pagesViewed) from @shared/approval.ts,
// then StoryRepository.approve(id, revision, ack, pagesViewed). Reminder: StoryRepository.setReminder +
// reminders.schedule() (only on this device). Layout: report §5.3.3, mockup P9.
import { Banner, Screen } from '@/components/ui';

export default function StoryReview() {
  return (
    <Screen title="Duyệt truyện">
      <Banner tone="info">
        Màn này thuộc GĐ2 (tuần 4–6). Logic duyệt đã có ở @shared/approval.ts.
      </Banner>
    </Screen>
  );
}
