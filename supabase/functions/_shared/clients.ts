// Supabase clients for Edge Functions.
// - userClient: acts as the caller (RLS applies). Use it for reads.
// - adminClient: secret key, bypasses RLS. Use ONLY for service-role RPCs and auth admin calls.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ApiFailure } from './http.ts';

function firstKey(jsonEnv: string, legacyEnv: string): string {
  const raw = Deno.env.get(jsonEnv);
  if (raw) {
    try {
      const dict = JSON.parse(raw) as Record<string, string>;
      const v = dict.default ?? Object.values(dict)[0];
      if (v) return v;
    } catch {
      /* fall through to legacy */
    }
  }
  const legacy = Deno.env.get(legacyEnv);
  if (!legacy) throw new Error(`Missing ${jsonEnv} / ${legacyEnv}`);
  return legacy;
}

const url = () => Deno.env.get('SUPABASE_URL')!;
const publishableKey = () => firstKey('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
const secretKey = () => firstKey('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');

let admin: SupabaseClient | null = null;
export function adminClient(): SupabaseClient {
  admin ??= createClient(url(), secretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
}

export interface Caller {
  userId: string;
  issuedAt: number; // seconds since epoch (JWT iat)
  db: SupabaseClient; // RLS-scoped client
}

export async function requireCaller(req: Request): Promise<Caller> {
  const auth = req.headers.get('Authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) throw new ApiFailure('UNAUTHORIZED', 'Phiên đăng nhập không hợp lệ');

  const { data, error } = await adminClient().auth.getClaims(token);
  const sub = data?.claims?.sub;
  if (error || !sub || data?.claims?.role !== 'authenticated') {
    throw new ApiFailure('UNAUTHORIZED', 'Phiên đăng nhập không hợp lệ');
  }
  const db = createClient(url(), publishableKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { userId: sub, issuedAt: Number(data.claims.iat ?? 0), db };
}

export interface ChildRow {
  id: string;
  nickname: string;
  birth_year: number;
  pronoun: 'con' | 'bé' | 'mình' | 'em';
  reading_level: 'listen' | 'read';
}

/** Loads a child through RLS; NOT_OWNER if the caller cannot see it. */
export async function requireChild(caller: Caller, childId: string): Promise<ChildRow> {
  const { data, error } = await caller.db
    .from('children')
    .select('id, nickname, birth_year, pronoun, reading_level')
    .eq('id', childId)
    .maybeSingle();
  if (error || !data) throw new ApiFailure('NOT_OWNER', 'Không có quyền với hồ sơ này');
  return data as ChildRow;
}
