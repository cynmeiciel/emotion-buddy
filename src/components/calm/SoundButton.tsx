// Background sound for C7, in the speaker's 80 dp slot (report §5.3.1). Plays only after the child
// taps it (NFR-07, T-29), loops quietly at the sound_level volume, and stops when the screen loses
// focus; the player is released on unmount by useAudioPlayer.
import { type AudioPlayer, useAudioPlayer } from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { calmVolume, type CalmSoundKey } from '@/lib/calmSounds';
import { speakerBox } from '@/components/child/ChildFrame';
import { colors, selected } from '@/theme/tokens';

const SOURCES: Record<CalmSoundKey, number> = {
  soft_noise: require('../../../assets/sounds/soft-noise.wav'),
};

// expo-audio configures a player by assigning properties (a native shared object, not React state)
function startLoop(p: AudioPlayer, volume: number) {
  p.loop = true;
  p.volume = volume;
  p.play();
}

export function SoundButton({ sound, level }: { sound: CalmSoundKey; level: 'low' | 'medium' }) {
  const player = useAudioPlayer(SOURCES[sound]);
  const [on, setOn] = useState(false);

  useFocusEffect(
    useCallback(
      () => () => {
        player.pause();
        setOn(false);
      },
      [player],
    ),
  );

  const toggle = () => {
    if (on) player.pause();
    else startLoop(player, calmVolume(level));
    setOn(!on);
  };

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Âm thanh nền"
      accessibilityState={{ checked: on }}
      onPress={toggle}
      style={[speakerBox, on && selected]}
    >
      <Svg
        width={34}
        height={34}
        viewBox="0 0 24 24"
        fill="none"
        stroke={colors.primary}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M9 18V5l11-2v13" />
        <Path d="M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3z" />
        <Path d="M20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z" />
      </Svg>
    </Pressable>
  );
}
