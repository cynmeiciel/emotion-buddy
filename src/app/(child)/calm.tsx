// C7 — Góc bình tĩnh (US-13, FR-43, UC15). Two choices: Thở cùng gấu, Bong bóng. The speaker slot
// becomes the background-sound button when the parent picked a sound and sound is not off; it only
// plays after a tap and stops when the screen loses focus. Xong inside an activity returns to the
// two choices; Xong on the choices goes home. Nothing is recorded.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Child, FontScale } from '@shared/types.ts';
import { useChildContent } from '@/hooks/useChildContent';
import { isCalmSound } from '@/lib/calmSounds';
import { AppIcon } from '@/components/AppIcon';
import { Bear } from '@/components/child/Bear';
import { ChildFrame } from '@/components/child/ChildFrame';
import { Breathe, breathCue } from '@/components/calm/Breathe';
import { Bubbles } from '@/components/calm/Bubbles';
import { SoundButton } from '@/components/calm/SoundButton';
import { childType, colors, radius, space, touch } from '@/theme/tokens';

type Mode = 'choose' | 'breathe' | 'bubbles';

export default function Calm() {
  const { content } = useChildContent();
  if (!content) return null;
  return <CalmCorner child={content.child} />;
}

function CalmCorner({ child }: { child: Child }) {
  const scale = child.font_scale as FontScale;
  const [mode, setMode] = useState<Mode>('choose');
  const [cue, setCue] = useState(breathCue('in'));
  const sound =
    isCalmSound(child.calm_sound) && child.sound_level !== 'off' ? (
      <SoundButton sound={child.calm_sound} level={child.sound_level} />
    ) : undefined;

  const title =
    mode === 'breathe' ? 'Thở cùng gấu' : mode === 'bubbles' ? 'Bong bóng' : 'Góc bình tĩnh';
  const speakText =
    mode === 'breathe'
      ? cue
      : mode === 'bubbles'
        ? 'Chạm vào bong bóng'
        : 'Góc bình tĩnh. Thở cùng gấu, hoặc bong bóng.';

  return (
    <ChildFrame
      child={child}
      title={title}
      speakText={speakText}
      speakerSlot={sound}
      primary={{
        label: 'Xong',
        onPress: () => (mode === 'choose' ? router.navigate('/(child)') : setMode('choose')),
      }}
    >
      {mode === 'choose' && (
        <>
          <Bear size={140} />
          <View style={s.row}>
            <Choice
              icon="breathe"
              label="Thở cùng gấu"
              scale={scale}
              onPress={() => setMode('breathe')}
            />
            <Choice
              icon="bubbles"
              label="Bong bóng"
              scale={scale}
              onPress={() => setMode('bubbles')}
            />
          </View>
        </>
      )}
      {mode === 'breathe' && <Breathe child={child} onCue={setCue} />}
      {mode === 'bubbles' && <Bubbles animated={child.motion_level !== 'off'} />}
    </ChildFrame>
  );
}

function Choice({
  icon,
  label,
  scale,
  onPress,
}: {
  icon: string;
  label: string;
  scale: FontScale;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={s.choice}
    >
      <AppIcon iconKey={icon} size={88} framed={false} />
      <Text style={[childType('childButton', scale), { color: colors.ink, textAlign: 'center' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md, alignSelf: 'stretch', justifyContent: 'center' },
  choice: {
    flex: 1,
    maxWidth: 200,
    minHeight: touch.childPrimary * 2,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    padding: space.md,
  },
});
