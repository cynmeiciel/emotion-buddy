import { randomUUID } from 'expo-crypto';
import * as Speech from 'expo-speech';
import Storage from 'expo-sqlite/kv-store';
import type { SoundLevel } from '@shared/types.ts';

export const uuid = (): string => randomUUID();

/** Stable per-install id: story reminders are only scheduled on the device that set them (report §4.7.3). */
export async function deviceId(): Promise<string> {
  const existing = await Storage.getItem('device-id');
  if (existing) return existing;
  const id = randomUUID();
  await Storage.setItem('device-id', id);
  return id;
}

let viVoice: boolean | null = null;

/** TTS is only offered when a Vietnamese voice exists on the device (report §6.1.3). */
export async function hasVietnameseVoice(): Promise<boolean> {
  if (viVoice !== null) return viVoice;
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    viVoice = voices.some((v) => v.language?.toLowerCase().startsWith('vi'));
  } catch {
    viVoice = false;
  }
  return viVoice;
}

/** Speaks only on an explicit tap (G1: nothing plays by itself). */
export function speak(text: string, opts: { rate: number; sound: SoundLevel }): void {
  if (opts.sound === 'off') return;
  Speech.stop();
  Speech.speak(text, {
    language: 'vi-VN',
    rate: opts.rate,
    volume: opts.sound === 'low' ? 0.3 : 0.6,
  });
}

export function stopSpeaking(): void {
  Speech.stop();
}
