/**
 * Supabase auth storage backed by expo-secure-store (report §6.1.2).
 * SecureStore values are limited to ~2 KB, a Supabase session is larger, so values are split
 * into chunks: `<key>.n` holds the count and `<key>.0..n-1` the parts.
 * Only the session lives here — SQLite data is NOT encrypted by this (report §6.2.3).
 */
import * as SecureStore from 'expo-secure-store';

const CHUNK = 1800;
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

export const chunkedSecureStorage = {
  async getItem(key: string): Promise<string | null> {
    const k = safe(key);
    const n = Number(await SecureStore.getItemAsync(`${k}.n`));
    if (!n) return null;
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
      const part = await SecureStore.getItemAsync(`${k}.${i}`);
      if (part === null) return null; // partial write: treat as signed out
      parts.push(part);
    }
    return parts.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    const k = safe(key);
    await chunkedSecureStorage.removeItem(key);
    const n = Math.ceil(value.length / CHUNK) || 1;
    for (let i = 0; i < n; i++) {
      await SecureStore.setItemAsync(`${k}.${i}`, value.slice(i * CHUNK, (i + 1) * CHUNK));
    }
    await SecureStore.setItemAsync(`${k}.n`, String(n)); // written last = commit marker
  },

  async removeItem(key: string): Promise<void> {
    const k = safe(key);
    const n = Number(await SecureStore.getItemAsync(`${k}.n`));
    await SecureStore.deleteItemAsync(`${k}.n`);
    for (let i = 0; i < (n || 0); i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
  },
};
