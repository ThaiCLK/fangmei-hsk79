import React from 'react';
import {
  LayoutDashboard,
  FileCheck2,
  BookOpen,
  BookMarked,
  Layers,
  Settings,
  Moon,
  Sun,
  Type,
  Sparkles,
} from 'lucide-react';
import type { NavTab, StudyPreferences } from '../types';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  prefs: StudyPreferences;
  onUpdatePrefs: (partial: Partial<StudyPreferences>) => void;
  dueCardsCount: number;
  mistakesCount: number;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; chinese: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Tổng quan', shortLabel: 'Học tập', chinese: '主页', icon: LayoutDashboard },
  { id: 'vocab', label: 'Từ vựng HSK 7–9', shortLabel: 'Từ vựng', chinese: '词汇', icon: BookOpen },
  { id: 'grammar', label: 'Ngữ pháp cao cấp', shortLabel: 'Ngữ pháp', chinese: '语法', icon: BookMarked },
  { id: 'exams', label: 'Phòng thi thử', shortLabel: 'Luyện đề', chinese: '模考', icon: FileCheck2 },
  { id: 'flashcards', label: 'Flashcard SRS', shortLabel: 'Thẻ từ', chinese: '词卡', icon: Layers },
  { id: 'settings', label: 'Đồng bộ & Cài đặt', shortLabel: 'Cài đặt', chinese: '设置', icon: Settings },
];

const MOBILE_BOTTOM_TABS = NAV_ITEMS.filter((i) => i.id !== 'settings');

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onTabChange,
  prefs,
  onUpdatePrefs,
  dueCardsCount,
  mistakesCount,
  children,
}) => {
  const cycleHanziScale = () => {
    const scales = [0.92, 1, 1.15, 1.3];
    const idx = scales.findIndex((s) => Math.abs(s - prefs.hanziScale) < 0.05);
    const next = scales[(idx + 1) % scales.length];
    onUpdatePrefs({ hanziScale: next });
  };

  const scaleLabel =
    prefs.hanziScale < 0.96 ? 'S' : prefs.hanziScale < 1.08 ? 'M' : prefs.hanziScale < 1.22 ? 'L' : 'XL';

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-[var(--canvas)] text-[var(--ink-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[256px] lg:shrink-0 border-r border-[var(--border-subtle)] bg-[var(--canvas)] sticky top-0 h-dvh px-4 py-6 select-none">
        {/* Brand */}
        <div className="flex items-center gap-3 px-2.5 mb-8">
          <div className="w-10 h-10 rounded-[13px] bg-[var(--surface-blush)] flex items-center justify-center shadow-[var(--shadow-card)] shrink-0">
            <span className="font-serif font-bold text-xl text-[var(--sakura)] leading-none">梅</span>
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[15.5px] tracking-tight leading-tight text-[var(--ink-primary)]">
              <span className="font-serif">芳梅</span> HSK 7–9
            </div>
            <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
              Tiếng Trung Cao Cấp
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5" aria-label="Điều hướng chính">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === 'flashcards' && dueCardsCount > 0
                ? dueCardsCount
                : item.id === 'exams' && mistakesCount > 0
                ? mistakesCount
                : 0;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[13px] text-[13.5px] font-medium cursor-pointer text-left ${
                  active
                    ? 'bg-[var(--surface-blush)] text-[var(--sakura)] font-semibold'
                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="flex-1 truncate">{item.label}</span>
                {badge > 0 ? (
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
                      active
                        ? 'bg-[var(--sakura)] text-white'
                        : 'bg-[var(--surface-tinted)] text-[var(--sakura)]'
                    }`}
                  >
                    {badge}
                  </span>
                ) : (
                  <span className="text-[11px] text-[var(--ink-muted)] font-normal opacity-75">
                    {item.chinese}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Hanzi Comfort & Theme Controls */}
        <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <div className="px-2 flex items-center justify-between text-[11.5px] text-[var(--ink-muted)]">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--sakura)]" />
              Chữ Hán & Giao diện
            </span>
            <span className="tabular-nums font-medium text-[var(--ink-secondary)]">
              Cỡ {scaleLabel}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={cycleHanziScale}
              title="Đổi cỡ chữ Hán"
              className="flex items-center justify-center gap-1 py-2 rounded-[10px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--sakura)] cursor-pointer"
            >
              <Type className="w-3.5 h-3.5" />
              <span>{scaleLabel}</span>
            </button>
            <button
              onClick={() =>
                onUpdatePrefs({ hanziFont: prefs.hanziFont === 'serif' ? 'sans' : 'serif' })
              }
              title="Đổi font chữ Hán (Tống / Hắc thể)"
              className="flex items-center justify-center py-2 rounded-[10px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--sakura)] cursor-pointer"
            >
              {prefs.hanziFont === 'serif' ? '宋体' : '黑体'}
            </button>
            <button
              onClick={() =>
                onUpdatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })
              }
              title="Chuyển chế độ Sáng / Đêm"
              className="flex items-center justify-center py-2 rounded-[10px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[var(--ink-secondary)] hover:text-[var(--sakura)] cursor-pointer"
            >
              {prefs.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile & iPad Top Header */}
      <header className="lg:hidden sticky top-0 z-30 safe-top bg-[var(--canvas)]/90 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-[var(--surface-blush)] flex items-center justify-center">
            <span className="font-serif font-bold text-base text-[var(--sakura)] leading-none">梅</span>
          </div>
          <div>
            <div className="font-semibold text-[14.5px] leading-tight">
              <span className="font-serif">芳梅</span> HSK 7–9
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] leading-tight">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={cycleHanziScale}
            aria-label="Đổi cỡ chữ Hán"
            className="h-9 px-2.5 rounded-[10px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[12px] font-medium text-[var(--ink-secondary)] flex items-center gap-1"
          >
            <Type className="w-3.5 h-3.5 text-[var(--sakura)]" />
            <span>{scaleLabel}</span>
          </button>
          <button
            onClick={() =>
              onUpdatePrefs({ hanziFont: prefs.hanziFont === 'serif' ? 'sans' : 'serif' })
            }
            aria-label="Đổi font chữ Hán"
            className="h-9 px-2.5 rounded-[10px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[12px] font-medium text-[var(--ink-secondary)]"
          >
            {prefs.hanziFont === 'serif' ? '宋体' : '黑体'}
          </button>
          <button
            onClick={() =>
              onUpdatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })
            }
            aria-label="Đổi giao diện Sáng/Đêm"
            className="w-9 h-9 rounded-[10px] bg-[var(--surface)] shadow-[var(--shadow-card)] flex items-center justify-center text-[var(--ink-secondary)]"
          >
            {prefs.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            onClick={() => onTabChange('settings')}
            aria-label="Cài đặt & Đồng bộ"
            className={`w-9 h-9 rounded-[10px] shadow-[var(--shadow-card)] flex items-center justify-center ${
              activeTab === 'settings'
                ? 'bg-[var(--sakura)] text-white'
                : 'bg-[var(--surface)] text-[var(--ink-secondary)]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-10">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-7">
          {children}
        </div>
      </main>

      {/* Mobile & iPad Bottom Tab Bar (iOS Safe-Area Ergonomic) */}
      <nav
        aria-label="Thanh điều hướng dưới"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 safe-bottom bg-[var(--surface)]/95 backdrop-blur-lg border-t border-[var(--border-subtle)]"
      >
        <div className="grid grid-cols-5 max-w-xl mx-auto px-1.5 pt-1.5 pb-1">
          {MOBILE_BOTTOM_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge = item.id === 'flashcards' && dueCardsCount > 0 ? dueCardsCount : 0;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 min-h-[48px] rounded-[12px] ${
                  active ? 'text-[var(--sakura)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                <div
                  className={`p-1 rounded-full ${active ? 'bg-[var(--surface-blush)] px-3' : ''}`}
                >
                  <Icon className="w-[19px] h-[19px]" />
                </div>
                <span className={`text-[10.5px] mt-0.5 leading-none ${active ? 'font-semibold' : 'font-medium'}`}>
                  {item.shortLabel}
                </span>
                {badge > 0 && (
                  <span className="absolute top-1 right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--sakura)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
