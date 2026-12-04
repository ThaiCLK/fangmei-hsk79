import { createClient } from '@supabase/supabase-js';
import { exportAllData, importAllData } from '../db/database';
import type { StudyPreferences } from '../types';

export const SUPABASE_SQL_SCHEMA = `-- Chạy đoạn SQL này 1 lần trong Supabase SQL Editor
create table if not exists public.sakura_hsk_sync (
  sync_code text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.sakura_hsk_sync enable row level security;

create policy "Allow read/write by sync_code"
  on public.sakura_hsk_sync
  for all
  using (true)
  with check (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.sakura_hsk_sync to anon, authenticated;
`;

function normalizeSupabaseUrl(raw: string): string {
  return raw.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

export async function pushToSupabase(prefs: StudyPreferences): Promise<{ ok: boolean; message: string; timestamp?: number }> {
  const cleanUrl = normalizeSupabaseUrl(prefs.supabaseUrl);
  if (!cleanUrl || !prefs.supabaseAnonKey.trim() || !prefs.syncCode.trim()) {
    return { ok: false, message: 'Vui lòng nhập đầy đủ Supabase URL, Anon Key và Mã đồng bộ cá nhân.' };
  }
  try {
    const client = createClient(cleanUrl, prefs.supabaseAnonKey.trim());
    const data = await exportAllData();
    // Do not push sensitive keys inside payload
    const sanitizedPayload = {
      ...data,
      prefs: {
        ...data.prefs,
        supabaseUrl: '',
        supabaseAnonKey: '',
      },
    };
    const { error } = await client
      .from('sakura_hsk_sync')
      .upsert({
        sync_code: prefs.syncCode.trim(),
        payload: sanitizedPayload,
        updated_at: new Date().toISOString(),
      });
    if (error) return { ok: false, message: `Lỗi Supabase: ${error.message}` };
    return { ok: true, message: 'Đã đẩy toàn bộ tiến độ, Flashcard và Sổ lỗi sai lên Cloud thành công!', timestamp: Date.now() };
  } catch (err) {
    return { ok: false, message: `Không thể kết nối: ${err instanceof Error ? err.message : String(err)}` };
  }
}

export async function pullFromSupabase(prefs: StudyPreferences): Promise<{ ok: boolean; message: string; timestamp?: number }> {
  const cleanUrl = normalizeSupabaseUrl(prefs.supabaseUrl);
  if (!cleanUrl || !prefs.supabaseAnonKey.trim() || !prefs.syncCode.trim()) {
    return { ok: false, message: 'Vui lòng nhập đầy đủ Supabase URL, Anon Key và Mã đồng bộ cá nhân.' };
  }
  try {
    const client = createClient(cleanUrl, prefs.supabaseAnonKey.trim());
    const { data, error } = await client
      .from('sakura_hsk_sync')
      .select('payload, updated_at')
      .eq('sync_code', prefs.syncCode.trim())
      .maybeSingle();

    if (error) return { ok: false, message: `Lỗi Supabase: ${error.message}` };
    if (!data?.payload) return { ok: false, message: 'Chưa tìm thấy bản sao lưu nào với Mã đồng bộ này.' };

    await importAllData({
      ...data.payload,
      prefs: {
        ...(data.payload.prefs || {}),
        supabaseUrl: prefs.supabaseUrl,
        supabaseAnonKey: prefs.supabaseAnonKey,
        syncCode: prefs.syncCode,
        lastSyncedAt: Date.now(),
      },
    });
    return { ok: true, message: 'Đã tải và hợp nhất tiến độ từ Cloud về thiết bị này thành công!', timestamp: Date.now() };
  } catch (err) {
    return { ok: false, message: `Không thể tải dữ liệu: ${err instanceof Error ? err.message : String(err)}` };
  }
}
