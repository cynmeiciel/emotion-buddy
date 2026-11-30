// P5 — Cài đặt (US-01, US-15, US-17; FR-03): children, AI quota, sync status, about, sign out, delete account.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { LIMITS } from '@shared/constants.ts';
import { AiService } from '@/repositories/ai';
import { useChildren } from '@/hooks/useChildren';
import { useSession } from '@/stores/session';
import { OfflineStore } from '@/lib/db/offlineStore';
import { deleteAccount, signOutAndWipe, syncBeforeSignOut } from '@/lib/account';
import { syncNow } from '@/lib/sync/syncEngine';
import { Banner, Button, Card, Field, Screen, T } from '@/components/ui';
import { colors, space } from '@/theme/tokens';

export default function Settings() {
  const session = useSession((s) => s.session)!;
  const accountId = session.user.id;
  const { children } = useChildren();
  const qc = useQueryClient();
  const quota = useQuery({ queryKey: ['quota'], queryFn: AiService.quota });
  const [pending, setPending] = useState({ total: 0, attention: 0 });
  const [signOutWarn, setSignOutWarn] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const loadPending = useCallback(async () => {
    const all = await new OfflineStore(accountId).pending();
    setPending({
      total: all.length,
      attention: all.filter((a) => a.status === 'needs_attention').length,
    });
  }, [accountId]);
  useFocusEffect(
    useCallback(() => {
      void loadPending();
      void quota.refetch();
    }, [loadPending]), // eslint-disable-line react-hooks/exhaustive-deps
  );

  const trySignOut = async () => {
    const left = await syncBeforeSignOut(accountId);
    if (left > 0) setSignOutWarn(left);
    else await signOutAndWipe(accountId);
  };

  return (
    <Screen title="Cài đặt" back={false}>
      <Card>
        <T v="h2">Hồ sơ bé</T>
        {children.map((c) => (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/(parent)/child/[id]', params: { id: c.id } })}
            style={{ minHeight: 48, justifyContent: 'center' }}
          >
            <T color={colors.primary}>{c.nickname}</T>
          </Pressable>
        ))}
        {children.length < LIMITS.maxChildrenPerAccount && (
          <Button
            label="+ Thêm hồ sơ bé"
            variant="secondary"
            onPress={() => router.push('/(parent)/child/new')}
          />
        )}
      </Card>

      <Card>
        <T v="h2">Lượt AI hôm nay</T>
        <T color={colors.muted}>
          {quota.data ? `Còn ${quota.data.remaining}/${quota.data.limit} lượt` : '—'}
        </T>
      </Card>

      <Card>
        <T v="h2">Đồng bộ</T>
        <T color={colors.muted}>
          {pending.total === 0 ? 'Mọi dữ liệu đã được gửi.' : `${pending.total} mục chưa đồng bộ`}
        </T>
        {pending.attention > 0 && (
          <>
            <Banner tone="warn">
              {pending.attention} mục cần xử lý — không gửi được sau nhiều lần thử.
            </Banner>
            <Button
              label="Thử gửi lại"
              variant="secondary"
              onPress={async () => {
                await new OfflineStore(accountId).retryNeedsAttention();
                await syncNow(accountId);
                await loadPending();
              }}
            />
          </>
        )}
        <Button
          label="Đồng bộ ngay"
          variant="secondary"
          onPress={async () => {
            const r = await syncNow(accountId);
            setMsg(r.ok ? 'Đã đồng bộ.' : 'Chưa đồng bộ được — kiểm tra mạng.');
            await loadPending();
            await qc.invalidateQueries();
          }}
        />
      </Card>

      <Card>
        <T v="h2">Giới thiệu</T>
        <T v="small" color={colors.muted}>
          Emotion Buddy hỗ trợ phụ huynh chuẩn bị cho bé. Ứng dụng không chẩn đoán và không thay thế
          can thiệp của chuyên gia.
        </T>
        <T v="small" color={colors.muted}>
          Nguồn icon: đang dùng biểu tượng tạm — cập nhật nguồn và giấy phép khi nhóm chốt bộ icon.
        </T>
      </Card>

      {msg && <Banner tone="info">{msg}</Banner>}
      {signOutWarn !== null ? (
        <Card>
          <Banner tone="warn">
            Còn {signOutWarn} mục chưa gửi lên máy chủ. Đăng xuất sẽ xoá chúng khỏi máy này.
          </Banner>
          <Button
            label="Vẫn đăng xuất và bỏ dữ liệu chưa gửi"
            variant="danger"
            onPress={() => signOutAndWipe(accountId)}
          />
          <Button label="Ở lại" variant="secondary" onPress={() => setSignOutWarn(null)} />
        </Card>
      ) : (
        <Button label="Đăng xuất" variant="secondary" onPress={trySignOut} />
      )}

      {deleting ? (
        <Card>
          <T>
            Xoá toàn bộ tài khoản, hồ sơ bé và dữ liệu trên máy chủ lẫn máy này. Không thể hoàn tác.
          </T>
          <Field
            label="Nhập mật khẩu để xác nhận"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button
              label="Huỷ"
              variant="secondary"
              onPress={() => setDeleting(false)}
              style={{ flex: 1 }}
            />
            <Button
              label="Xoá tài khoản"
              variant="danger"
              style={{ flex: 1 }}
              disabled={!password}
              onPress={async () => {
                try {
                  await deleteAccount(accountId, session.user.email ?? '', password);
                } catch (e) {
                  setMsg(e instanceof Error ? e.message : 'Chưa xoá được tài khoản');
                }
              }}
            />
          </View>
        </Card>
      ) : (
        <Button label="Xoá tài khoản" variant="ghost" onPress={() => setDeleting(true)} />
      )}
    </Screen>
  );
}
