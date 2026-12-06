import React, { useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Copy,
  Check,
  Download,
  Upload,
  Smartphone,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import type { StudyPreferences } from '../types';
import { exportAllData, importAllData } from '../db/database';
import { pushToSupabase, pullFromSupabase, SUPABASE_SQL_SCHEMA } from '../services/supabaseSync';
import { triggerBlossomShower } from './BlossomFX';

interface SettingsViewProps {
  prefs: StudyPreferences;
  onUpdatePrefs: (partial: Partial<StudyPreferences>) => Promise<void>;
  onDataReloaded: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  prefs,
  onUpdatePrefs,
  onDataReloaded,
}) => {
  const [url, setUrl] = useState(prefs.supabaseUrl);
  const [anonKey, setAnonKey] = useState(prefs.supabaseAnonKey);
  const [syncCode, setSyncCode] = useState(prefs.syncCode);
  const [syncing, setSyncing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSaveCloudConfig = async () => {
    await onUpdatePrefs({
      supabaseUrl: url.trim(),
      supabaseAnonKey: anonKey.trim(),
      syncCode: syncCode.trim(),
    });
    setStatusMsg({ ok: true, text: 'Đã lưu cấu hình đồng bộ trên thiết bị này.' });
  };

  const handlePush = async () => {
    setSyncing(true);
    setStatusMsg(null);
    const nextPrefs: StudyPreferences = {
      ...prefs,
      supabaseUrl: url.trim(),
      supabaseAnonKey: anonKey.trim(),
      syncCode: syncCode.trim(),
    };
    await onUpdatePrefs(nextPrefs);
    const res = await pushToSupabase(nextPrefs);
    if (res.ok && res.timestamp) {
      await onUpdatePrefs({ lastSyncedAt: res.timestamp });
      triggerBlossomShower(16);
    }
    setStatusMsg({ ok: res.ok, text: res.message });
    setSyncing(false);
  };

  const handlePull = async () => {
    setSyncing(true);
    setStatusMsg(null);
    const nextPrefs: StudyPreferences = {
      ...prefs,
      supabaseUrl: url.trim(),
      supabaseAnonKey: anonKey.trim(),
      syncCode: syncCode.trim(),
    };
    await onUpdatePrefs(nextPrefs);
    const res = await pullFromSupabase(nextPrefs);
    if (res.ok) {
      await onDataReloaded();
      triggerBlossomShower(16);
    }
    setStatusMsg({ ok: res.ok, text: res.message });
    setSyncing(false);
  };

  const handleExportJson = async () => {
    const payload = await exportAllData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const dlUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = `fangmei-hsk79-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(dlUrl);
    setStatusMsg({ ok: true, text: 'Đã tải xuống file sao lưu JSON thành công.' });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await importAllData(parsed);
      await onDataReloaded();
      setStatusMsg({ ok: true, text: 'Đã khôi phục toàn bộ dữ liệu học từ file sao lưu!' });
    } catch {
      setStatusMsg({ ok: false, text: 'File JSON không hợp lệ hoặc bị lỗi định dạng.' });
    }
    e.target.value = '';
  };

  const copySql = async () => {
    await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    window.setTimeout(() => setCopiedSql(false), 2000);
  };

  const handleForceRefreshApp = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cache clear error
    }
    window.location.reload();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-[24px] font-bold tracking-tight text-[var(--ink-primary)]">
          Đồng Bộ & Cài Đặt · 设置与云同步
        </h1>
        <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
          Tùy chỉnh hiển thị chữ Hán, đồng bộ tiến độ giữa PC – iPad – iPhone và cài app lên màn hình chính iOS.
        </p>
      </div>

      {/* Appearance & Hanzi Display */}
      <section className="sakura-card p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 font-semibold text-[15.5px]">
          <Sparkles className="w-4 h-4 text-[var(--sakura)]" />
          <span>Giao diện Hồng Pastel & Hiển thị chữ Hán</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">Chế độ màu sắc</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onUpdatePrefs({ theme: 'light' })}
                className={`h-11 rounded-[12px] border text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                  prefs.theme === 'light'
                    ? 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]'
                    : 'bg-[var(--canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Sáng Hồng Phấn</span>
              </button>
              <button
                onClick={() => onUpdatePrefs({ theme: 'dark' })}
                className={`h-11 rounded-[12px] border text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                  prefs.theme === 'dark'
                    ? 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]'
                    : 'bg-[var(--canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Đêm Rose Dịu</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">Kiểu chữ Hán (字体)</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => onUpdatePrefs({ hanziFont: 'serif' })}
                className={`h-11 rounded-[12px] border text-[13px] font-semibold cursor-pointer ${
                  prefs.hanziFont === 'serif'
                    ? 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]'
                    : 'bg-[var(--canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                <span className="font-serif">宋体</span> (Học thuật)
              </button>
              <button
                onClick={() => onUpdatePrefs({ hanziFont: 'sans' })}
                className={`h-11 rounded-[12px] border text-[13px] font-semibold cursor-pointer ${
                  prefs.hanziFont === 'sans'
                    ? 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]'
                    : 'bg-[var(--canvas)] border-[var(--border-subtle)] text-[var(--ink-secondary)]'
                }`}
              >
                <span className="font-sans">黑体</span> (Hiện đại)
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-[14px] bg-[var(--surface-tinted)] px-4 py-3">
          <div>
            <div className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
              Hiệu ứng dễ thương (Hoa mai · Mochi · Gấu Bubu & Dudu)
            </div>
            <div className="text-[12px] text-[var(--ink-muted)] mt-0.5">
              Bắn cánh hoa mai khi chạm, lật thẻ 3D mềm và cặp gấu Bubu & Dudu đồng hành học tập
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !prefs.cuteEffects;
              onUpdatePrefs({ cuteEffects: next });
              if (next) triggerBlossomShower(18);
            }}
            className={`h-9 px-4 rounded-full text-[12.5px] font-semibold shrink-0 cursor-pointer ${
              prefs.cuteEffects
                ? 'bg-[var(--sakura)] text-white'
                : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)]'
            }`}
          >
            {prefs.cuteEffects ? 'Đang bật 🌸' : 'Đang tắt'}
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="font-semibold text-[var(--ink-secondary)]">Cỡ chữ Hán trong bài đọc & đề thi</span>
            <span className="tabular-nums font-semibold text-[var(--sakura)]">{Math.round(prefs.hanziScale * 100)}%</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: 'Nhỏ (S)', val: 0.92 },
              { label: 'Vừa (M)', val: 1 },
              { label: 'Lớn (L)', val: 1.15 },
              { label: 'Rất lớn (XL)', val: 1.3 },
            ].map((s) => (
              <button
                key={s.label}
                onClick={() => onUpdatePrefs({ hanziScale: s.val })}
                className={`h-10 rounded-[10px] text-[12.5px] font-semibold cursor-pointer ${
                  Math.abs(prefs.hanziScale - s.val) < 0.05
                    ? 'bg-[var(--sakura)] text-white'
                    : 'bg-[var(--surface-tinted)] text-[var(--ink-secondary)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Supabase Cloud Sync */}
      <section className="sakura-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold text-[15.5px]">
            <Cloud className="w-4 h-4 text-[var(--sakura)]" />
            <span>Đồng bộ tiến độ giữa PC · iPad · iPhone</span>
          </div>
          <span className="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--correct-bg)] text-[var(--correct)]">
            {url && anonKey ? 'Cloud đã kết nối sẵn ✓' : 'Chưa kết nối'}
          </span>
        </div>

        <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
          Học xong trên máy này bấm <strong>Lưu lên Cloud</strong>; khi chuyển sang iPhone, iPad hoặc máy tính khác chỉ cần bấm <strong>Tải từ Cloud về</strong> để giữ nguyên toàn bộ Flashcard, ghi chú giáo trình và bài làm đề.
        </p>

        {prefs.lastSyncedAt && (
          <div className="text-[12px] text-[var(--ink-muted)] tabular-nums">
            Đồng bộ gần nhất: {new Date(prefs.lastSyncedAt).toLocaleString('vi-VN')} · Mã: <strong>{syncCode || 'fangmei-hsk79'}</strong>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            onClick={handlePush}
            disabled={syncing}
            className="h-11 px-5 rounded-[12px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] disabled:opacity-50 text-white text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <CloudUpload className="w-4 h-4" />
            <span>{syncing ? 'Đang đồng bộ…' : 'Lưu tiến độ lên Cloud'}</span>
          </button>
          <button
            onClick={handlePull}
            disabled={syncing}
            className="h-11 px-5 rounded-[12px] bg-[var(--surface-blush)] text-[var(--sakura)] disabled:opacity-50 text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <CloudDownload className="w-4 h-4" />
            <span>Tải tiến độ từ Cloud về</span>
          </button>
        </div>

        {statusMsg && (
          <div
            className={`rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium ${
              statusMsg.ok
                ? 'bg-[var(--correct-bg)] text-[var(--correct)]'
                : 'bg-[var(--wrong-bg)] text-[var(--wrong)]'
            }`}
          >
            {statusMsg.text}
          </div>
        )}

        <details className="rounded-[12px] bg-[var(--surface-tinted)] p-3.5 space-y-3">
          <summary className="text-[12.5px] font-semibold text-[var(--sakura)] cursor-pointer select-none">
            Cấu hình nâng cao & SQL Supabase (đã điền sẵn mặc định)
          </summary>

          <div className="pt-3 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[12px] font-semibold text-[var(--ink-secondary)]">Supabase Project URL</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://xxxxx.supabase.co"
                  className="sakura-input w-full h-10 px-3 text-[13px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[12px] font-semibold text-[var(--ink-secondary)]">Mã đồng bộ cá nhân</label>
                <input
                  type="text"
                  value={syncCode}
                  onChange={(e) => setSyncCode(e.target.value)}
                  placeholder="vd: fangmei-hsk79"
                  className="sakura-input w-full h-10 px-3 text-[13px]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[12px] font-semibold text-[var(--ink-secondary)]">Supabase Publishable / Anon Key</label>
              <input
                type="password"
                value={anonKey}
                onChange={(e) => setAnonKey(e.target.value)}
                placeholder="sb_publishable_..."
                className="sakura-input w-full h-10 px-3 text-[13px]"
              />
            </div>

            <button
              onClick={handleSaveCloudConfig}
              className="h-9 px-4 rounded-[10px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[12.5px] font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              Lưu thay đổi cấu hình
            </button>

            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-[12px] font-semibold text-[var(--ink-secondary)]">
                Đoạn SQL tạo bảng Supabase (chạy 1 lần trong SQL Editor):
              </div>
              <pre className="text-[11.5px] bg-[var(--surface)] p-3 rounded-[10px] overflow-x-auto text-[var(--ink-primary)] border border-[var(--border-subtle)]">
                {SUPABASE_SQL_SCHEMA}
              </pre>
              <button
                onClick={copySql}
                className="h-8 px-3 rounded-[9px] bg-[var(--surface)] text-[12px] font-semibold text-[var(--sakura)] inline-flex items-center gap-1.5 shadow-[var(--shadow-card)] cursor-pointer"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedSql ? 'Đã sao chép SQL' : 'Sao chép SQL'}</span>
              </button>
            </div>
          </div>
        </details>
      </section>

      {/* Manual JSON Backup & iOS PWA Install Guide */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="sakura-card p-5 space-y-3">
          <div className="font-semibold text-[15px]">Sao lưu / Khôi phục thủ công (JSON)</div>
          <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
            Xuất toàn bộ Flashcard, ghi chú giáo trình, lịch sử làm đề và Sổ lỗi sai ra file `.json` để chuyển nhanh sang máy khác không cần Cloud.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={handleExportJson}
              className="h-10 px-4 rounded-[11px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Xuất sao lưu</span>
            </button>
            <label className="h-10 px-4 rounded-[11px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--ink-primary)] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-4 h-4 text-[var(--sakura)]" />
              <span>Nhập file JSON</span>
              <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
            </label>
          </div>
        </section>

        <section className="sakura-card p-5 space-y-2.5">
          <div className="flex items-center gap-2 font-semibold text-[15px]">
            <Smartphone className="w-4 h-4 text-[var(--sakura)]" />
            <span>Cài lên màn hình chính iPhone / iPad (iOS)</span>
          </div>
          <ol className="text-[12.5px] text-[var(--ink-secondary)] space-y-1.5 list-decimal pl-4 leading-relaxed">
            <li>Mở địa chỉ web của app bằng trình duyệt <strong>Safari</strong> trên iPhone hoặc iPad.</li>
            <li>Bấm nút <strong>Chia sẻ (Share)</strong> ở thanh công cụ phía dưới (iPhone) hoặc góc trên (iPad).</li>
            <li>Chọn <strong>Thêm vào MH chính (Add to Home Screen)</strong> → bấm <strong>Thêm</strong>.</li>
            <li>Mở icon <strong>芳梅 HSK màu hồng pastel</strong> trực tiếp từ màn hình chính — full màn hình như app gốc!</li>
          </ol>
          <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <span className="text-[11.5px] text-[var(--ink-muted)]">Phiên bản v3.5 · GIF Bubu Dudu nét mịn khử răng cưa 🌸</span>
            <button
              type="button"
              onClick={handleForceRefreshApp}
              className="h-8 px-3 rounded-[9px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-semibold text-[var(--sakura)] cursor-pointer"
            >
              Tải bản cập nhật mới
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
