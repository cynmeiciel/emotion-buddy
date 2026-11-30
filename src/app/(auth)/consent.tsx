// P1 — Đồng ý dữ liệu (NFR-16, NFR-17). Shown before anything else after sign-up.
import { useState } from 'react';
import { View } from 'react-native';
import { giveConsent } from '@/repositories/children';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/stores/session';
import { Banner, Button, Card, Screen, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

const ITEMS: [string, string][] = [
  [
    'Dữ liệu được lưu',
    'Hồ sơ bé (biệt danh, năm sinh, cách xưng hô), lịch trình, việc, truyện, ghi chép của bạn. Không lưu ảnh, giọng nói hay vị trí của bé.',
  ],
  [
    'Dữ liệu gửi tới AI',
    'Chỉ khi bạn bấm nút AI: tuổi ước tính, cách xưng hô, khả năng đọc và nội dung bạn nhập. Không gửi email hay tên thật. Tóm tắt tuần không gửi biệt danh.',
  ],
  ['Cách xoá', 'Cài đặt → Xoá tài khoản sẽ xoá toàn bộ dữ liệu trên máy chủ và trên máy này.'],
];

export default function Consent() {
  const userId = useSession((s) => s.session?.user.id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  const agree = async () => {
    if (!userId) return;
    setBusy(true);
    try {
      await giveConsent(userId);
      useSession.getState().setConsented(true);
    } catch {
      setErr(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Trước khi bắt đầu" back={false}>
      {ITEMS.map(([h, b]) => (
        <Card key={h}>
          <T v="h2">{h}</T>
          <T color={colors.muted}>{b}</T>
        </Card>
      ))}
      <Banner tone="info">
        Emotion Buddy hỗ trợ phụ huynh chuẩn bị cho bé. Ứng dụng không chẩn đoán và không thay thế
        can thiệp của chuyên gia.
      </Banner>
      {err && <Banner tone="warn">Chưa lưu được, kiểm tra mạng rồi thử lại.</Banner>}
      <View style={{ gap: space.sm }}>
        <Button label="Tôi đồng ý" onPress={agree} loading={busy} />
        <Button label="Đăng xuất" variant="ghost" onPress={() => void supabase.auth.signOut()} />
      </View>
    </Screen>
  );
}
