/// <reference types="jest" />
import { chunkedSecureStorage } from '../secureStorage';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    if (v.length > 2048) throw new Error('value too large for SecureStore');
    mockStore.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => {
    mockStore.delete(k);
  }),
}));

beforeEach(() => mockStore.clear());

describe('chunkedSecureStorage', () => {
  it('round-trips a session larger than the SecureStore limit', async () => {
    const big = JSON.stringify({ access_token: 'x'.repeat(5000), user: { email: 'a@b.c' } });
    await chunkedSecureStorage.setItem('sb-auth-token', big);
    expect(await chunkedSecureStorage.getItem('sb-auth-token')).toBe(big);
    expect([...mockStore.keys()].filter((k) => k.startsWith('sb-auth-token.')).length).toBeGreaterThan(2);
  });

  it('shrinking a value removes stale chunks', async () => {
    await chunkedSecureStorage.setItem('k', 'a'.repeat(4000));
    await chunkedSecureStorage.setItem('k', 'short');
    expect(await chunkedSecureStorage.getItem('k')).toBe('short');
    expect(mockStore.has('k.2')).toBe(false);
  });

  it('treats a missing chunk as signed out and removeItem clears everything', async () => {
    await chunkedSecureStorage.setItem('k', 'a'.repeat(4000));
    mockStore.delete('k.1');
    expect(await chunkedSecureStorage.getItem('k')).toBeNull();
    await chunkedSecureStorage.removeItem('k');
    expect(mockStore.size).toBe(0);
  });

  it('sanitizes keys SecureStore would reject', async () => {
    await chunkedSecureStorage.setItem('sb:auth/token', 'v');
    expect(mockStore.has('sb_auth_token.n')).toBe(true);
  });
});
