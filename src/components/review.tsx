// Review-screen pieces shared by P7 / P9 (report §5.3.3, 04 §3.3).
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Flag } from '@shared/types.ts';
import { flagKey } from '@shared/rules.ts';
import { colors, radius, space } from '@/theme/tokens';
import { Button, T } from './ui';

/** One line: AI source + review status (03 §2 v1.2). */
export function AiLabel({ text }: { text: string }) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: colors.warnBg,
        borderRadius: radius.sm,
        paddingHorizontal: space.md,
        paddingVertical: space.xs,
      }}
    >
      <T v="label" color={colors.warnText}>
        ✦ {text}
      </T>
    </View>
  );
}

/** Flag under the item it targets. warn → [Sửa] [Đã xem, giữ nguyên]; block → must edit. */
export function FlagNotice({
  flag,
  acknowledged,
  onAcknowledge,
  onEdit,
}: {
  flag: Flag;
  acknowledged: boolean;
  onAcknowledge: (key: string) => void;
  onEdit?: () => void;
}) {
  const tone =
    flag.severity === 'info'
      ? { bg: colors.infoBg, fg: colors.infoText, sym: 'ⓘ' }
      : { bg: colors.warnBg, fg: colors.warnText, sym: '⚠' };
  return (
    <View
      style={{
        backgroundColor: tone.bg,
        borderRadius: radius.sm,
        padding: space.md,
        gap: space.sm,
      }}
    >
      <T v="small" color={tone.fg}>
        {tone.sym} {flag.message}
        {acknowledged ? ' · đã xem' : ''}
      </T>
      {flag.severity !== 'info' && !acknowledged && (
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
          {onEdit && <Button label="Sửa" variant="secondary" onPress={onEdit} />}
          {flag.severity === 'warn' && (
            <Button
              label="Đã xem, giữ nguyên"
              variant="secondary"
              onPress={() => onAcknowledge(flagKey(flag))}
            />
          )}
        </View>
      )}
    </View>
  );
}

export function SelfCheck({ questions }: { questions: string[] }) {
  return (
    <View
      style={{
        borderTopWidth: 1,
        borderTopColor: colors.line,
        paddingTop: space.md,
        gap: space.xs,
      }}
    >
      <T v="h2">Tự kiểm trước khi duyệt</T>
      {questions.map((q) => (
        <T key={q} v="small" color={colors.muted}>
          • {q}
        </T>
      ))}
    </View>
  );
}

const REASONS: [string, string][] = [
  ['khong_phu_hop', 'Không phù hợp với bé'],
  ['sai_su_that', 'Sai sự thật'],
  ['qua_dai', 'Quá dài'],
  ['kho_hieu', 'Khó hiểu'],
  ['khac', 'Khác'],
];

/** FR-59 "Nội dung không phù hợp" → ai_feedback. */
export function FeedbackLink({ onSend }: { onSend: (reason: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <T v="small" color={colors.muted}>
        Cảm ơn bạn đã góp ý.
      </T>
    );
  return (
    <View style={{ alignItems: 'flex-end', gap: space.xs }}>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen((o) => !o)}
        style={{ minHeight: 48, justifyContent: 'center' }}
      >
        <T v="small" color={colors.muted} style={{ textDecorationLine: 'underline' }}>
          Nội dung không phù hợp
        </T>
      </Pressable>
      {open &&
        REASONS.map(([code, label]) => (
          <Pressable
            key={code}
            accessibilityRole="button"
            onPress={async () => {
              await onSend(code);
              setSent(true);
            }}
            style={{ minHeight: 48, justifyContent: 'center' }}
          >
            <T v="small" color={colors.primary}>
              {label}
            </T>
          </Pressable>
        ))}
    </View>
  );
}
