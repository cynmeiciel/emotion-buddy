/**
 * ParentGate (FR-41): hold 3 s (progress ring) → add two numbers (sum ≤ 20) → leave Child Mode.
 * Wrong answer: new problem, no sound, no red. This only prevents accidental exits;
 * it is not authentication (report §6.1.2).
 */
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LIMITS } from '@shared/constants.ts';
import { colors, radius, space, touch, type } from '@/theme/tokens';
import { useChildMode } from '@/stores/childMode';

/** A new sum ≤ parentGateMaxSum; never the same as `prev` (T-11: a wrong answer gets a new one). */
export function newProblem(prev?: { a: number; b: number }, rand: () => number = Math.random) {
  for (;;) {
    const a = 1 + Math.floor(rand() * 10);
    const b = 1 + Math.floor(rand() * Math.min(9, LIMITS.parentGateMaxSum - a));
    if (!prev || prev.a !== a || prev.b !== b) return { a, b };
  }
}

/** Pure check, unit-tested. */
export function isCorrect(p: { a: number; b: number }, answer: string): boolean {
  return Number(answer) === p.a + p.b;
}

export function ParentGate({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {visible && <GateBody onClose={onClose} />}
    </Modal>
  );
}

const TICK_MS = 50;

function GateBody({ onClose }: { onClose: () => void }) {
  const [held, setHeld] = useState(0); // 0..1
  const [step, setStep] = useState<'hold' | 'math'>('hold');
  const [problem, setProblem] = useState(newProblem);
  const [answer, setAnswer] = useState('');
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const exit = useChildMode((s) => s.exit);

  const startHold = () => {
    let elapsed = 0;
    timer.current = setInterval(() => {
      elapsed += TICK_MS;
      const p = Math.min(1, elapsed / LIMITS.parentGateHoldMs);
      setHeld(p);
      if (p >= 1) {
        stopHold();
        setStep('math');
      }
    }, TICK_MS);
  };
  const stopHold = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setHeld((h) => (h >= 1 ? h : 0));
  };

  const press = (k: string) => {
    if (k === '⌫') return setAnswer((a) => a.slice(0, -1));
    const next = (answer + k).slice(0, 2);
    setAnswer(next);
    if (next.length >= String(problem.a + problem.b).length) {
      if (isCorrect(problem, next)) {
        exit();
        onClose();
        router.replace('/(parent)/(tabs)');
      } else {
        setProblem(newProblem(problem));
        setAnswer('');
      }
    }
  };

  const R = 44;
  const C = 2 * Math.PI * R;
  return (
    <View style={s.backdrop}>
      <View style={s.sheet}>
        {step === 'hold' ? (
          <>
            <Text style={[type.h2, { color: colors.ink, textAlign: 'center' }]}>
              Phụ huynh: giữ nút 3 giây
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Giữ để mở khoá"
              onPressIn={startHold}
              onPressOut={stopHold}
              style={s.holdBtn}
            >
              <Svg width={110} height={110}>
                <Circle cx={55} cy={55} r={R} stroke={colors.line} strokeWidth={8} fill="none" />
                <Circle
                  cx={55}
                  cy={55}
                  r={R}
                  stroke={colors.primary}
                  strokeWidth={8}
                  fill="none"
                  strokeDasharray={`${C}`}
                  strokeDashoffset={C * (1 - held)}
                  strokeLinecap="round"
                  rotation={-90}
                  origin="55, 55"
                />
              </Svg>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={[type.h2, { color: colors.ink, textAlign: 'center' }]}>
              {problem.a} + {problem.b} = {answer || '?'}
            </Text>
            <View style={s.pad}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'].map((k) => (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityLabel={k === '⌫' ? 'Xoá' : k}
                  onPress={() => press(k)}
                  style={s.key}
                >
                  <Text style={[type.h1, { color: colors.ink }]}>{k}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        <Pressable accessibilityRole="button" onPress={onClose} style={s.cancel}>
          <Text style={[type.body, { color: colors.muted }]}>Huỷ</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(43,45,51,0.4)',
    justifyContent: 'center',
    padding: space.xl,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.xl,
    gap: space.lg,
    alignItems: 'center',
  },
  holdBtn: { width: 110, height: 110, alignItems: 'center', justifyContent: 'center' },
  pad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    justifyContent: 'center',
    width: 3 * 72 + 2 * space.sm,
  },
  key: {
    width: 72,
    height: touch.childMin,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancel: { minHeight: touch.parentMin, justifyContent: 'center', paddingHorizontal: space.lg },
});
