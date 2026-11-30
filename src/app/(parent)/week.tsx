// P11 — Tuần (US-11, FR-31, FR-52) · GĐ2
// TODO(SV2/SV3): week switcher (‹ 25/11 – 01/12 ›, next disabled on current week); stats strip from
// rpc get_week_stats; bar charts by day and by slot (react-native-gifted-charts — install with npm,
// version from expo/bundledNativeModules.json is not listed, check peer deps); "AI tóm tắt tuần" →
// AiService.summarizeWeek (NOT_ENOUGH_DATA under 3 observations; cached=true costs no quota).
// Summary card must show "chỉ mang tính tham khảo, hãy trao đổi với chuyên viên".
import { Banner, Screen } from '@/components/ui';

export default function Week() {
  return (
    <Screen title="Tuần này">
      <Banner tone="info">
        Màn này thuộc GĐ2. Backend (get_week_stats, summarize-week) đã sẵn sàng.
      </Banner>
    </Screen>
  );
}
