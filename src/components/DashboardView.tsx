import React from 'react';
import {
  Flame,
  ArrowRight,
  Headphones,
  BookOpenCheck,
  PenTool,
  Languages,
  Mic,
  AlertCircle,
  BookMarked,
  Layers,
  Sparkles,
} from 'lucide-react';
import type {
  MockExam,
  ExamAttemptRecord,
  FlashcardItem,
  MistakeRecord,
  NavTab,
  StudyPreferences,
  BookProgressRecord,
} from '../types';
import { BOOKS_CATALOG } from '../data/catalog';
import { assetUrl } from '../utils/study';
import { MochiMascot } from './MochiMascot';

interface DashboardViewProps {
  prefs: StudyPreferences;
  exams: MockExam[];
  attempts: ExamAttemptRecord[];
  flashcards: FlashcardItem[];
  mistakes: MistakeRecord[];
  bookProgress: BookProgressRecord[];
  onNavigate: (tab: NavTab) => void;
  onStartExam: (examId: string) => void;
  onOpenBook: (bookId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  prefs,
  exams,
  attempts,
  flashcards,
  mistakes,
  bookProgress,
  onNavigate,
  onStartExam,
  onOpenBook,
}) => {
  const now = Date.now();
  const dueCards = flashcards.filter((c) => c.dueDate <= now);
  const masteredCards = flashcards.filter((c) => c.repetition >= 2);
  const activeMistakes = mistakes.filter((m) => !m.mastered);

  // Compute 5-skill readiness from actual attempts + study activity
  const submittedAttempts = attempts.filter((a) => a.submitted);
  const listeningAvg =
    submittedAttempts.length > 0
      ? Math.round(
          (submittedAttempts.reduce(
            (acc, a) => acc + ((a.scoreListening ?? 0) / Math.max(a.totalListening ?? 40, 1)),
            0
          ) /
            submittedAttempts.length) *
            100
        )
      : 0;
  const readingAvg =
    submittedAttempts.length > 0
      ? Math.round(
          (submittedAttempts.reduce(
            (acc, a) => acc + ((a.scoreReading ?? 0) / Math.max(a.totalReading ?? 47, 1)),
            0
          ) /
            submittedAttempts.length) *
            100
        )
      : 0;

  const hasWritingWork = attempts.some((a) => (a.answers['88']?.length ?? 0) > 20 || (a.answers['89']?.length ?? 0) > 30);
  const hasTranslationWork = attempts.some((a) => (a.answers['90']?.length ?? 0) > 15 || (a.answers['91']?.length ?? 0) > 15);
  const hasSpeakingWork = attempts.some((a) => Boolean(a.answers['94_done'] || a.answers['95_done']));

  const skills = [
    { key: 'listening', label: 'Nghe hiểu', zh: '听力', icon: Headphones, pct: listeningAvg, note: listeningAvg ? `${listeningAvg}% chính xác` : 'Mock Đề 3 có MP3' },
    { key: 'reading', label: 'Đọc hiểu', zh: '阅读', icon: BookOpenCheck, pct: readingAvg, note: readingAvg ? `${readingAvg}% chính xác` : '3 đề · 141 câu' },
    { key: 'writing', label: 'Viết luận', zh: '写作', icon: PenTool, pct: hasWritingWork ? 65 : 0, note: 'Biểu đồ 200 & Luận 600 chữ' },
    { key: 'translation', label: 'Biên dịch', zh: '翻译', icon: Languages, pct: hasTranslationWork ? 65 : 0, note: 'Việt → Trung + Đáp án mẫu' },
    { key: 'speaking', label: 'Khẩu ngữ', zh: '口试', icon: Mic, pct: hasSpeakingWork ? 60 : 0, note: 'Phiên dịch & Ghi âm MP3' },
  ];

  const latestAttempt = [...attempts].sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const latestBook = [...bookProgress].sort((a, b) => b.updatedAt - a.updatedAt)[0];
  const latestBookMeta = BOOKS_CATALOG.find((b) => b.id === latestBook?.bookId) ?? BOOKS_CATALOG[0];

  return (
    <div className="space-y-6">
      {/* Focal Hero: Today's Scholarly Study Desk */}
      <section className="sakura-card p-6 sm:p-7 relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full opacity-45"
          style={{
            background: 'radial-gradient(circle, var(--surface-blush) 0%, transparent 72%)',
          }}
        />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4 max-w-2xl">
            {prefs.cuteEffects && (
              <div className="flex items-center gap-3 sm:block pt-0.5">
                <div className="sm:hidden">
                  <MochiMascot
                    mood={dueCards.length === 0 ? 'celebrate' : 'happy'}
                    size="md"
                    message={
                      dueCards.length === 0
                        ? 'Hôm nay học giỏi quá đi 🌸'
                        : `Còn ${dueCards.length} thẻ ôn hôm nay nè!`
                    }
                  />
                </div>
                <div className="hidden sm:block">
                  <MochiMascot mood={dueCards.length === 0 ? 'celebrate' : 'happy'} size="lg" />
                </div>
              </div>
            )}
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[12px] font-semibold">
                <Flame className="w-3.5 h-3.5" />
                <span className="tabular-nums">Chuỗi {prefs.streakDays} ngày học liên tiếp</span>
                <span className="opacity-45">·</span>
                <span>HSK 7–9 高等</span>
              </div>
              <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight leading-snug text-[var(--ink-primary)]">
                Chào buổi học mới! Hôm nay chinh phục kỹ năng nào?
              </h1>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                Bạn có{' '}
                <strong className="text-[var(--sakura)] tabular-nums">{dueCards.length} thẻ từ vựng</strong>{' '}
                đến hạn ôn tập SRS,{' '}
                <strong className="text-[var(--ink-primary)] tabular-nums">{exams.length} bộ đề thi thử</strong>{' '}
                đầy đủ 98 câu và <strong className="text-[var(--ink-primary)]">3 cuốn giáo trình gốc</strong> sẵn sàng offline.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => onStartExam(latestAttempt?.examId ?? 'mock3')}
              className="h-11 px-5 rounded-[13px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-card)] cursor-pointer"
            >
              <span>{latestAttempt ? 'Tiếp tục làm đề' : 'Thi thử Mock Đề 3'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('flashcards')}
              className="h-11 px-4 rounded-[13px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--ink-primary)] text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[var(--sakura)]" />
              <span>Ôn {dueCards.length} thẻ</span>
            </button>
          </div>
        </div>
      </section>

      {/* Two-column Asymmetric Grid: 5-Skill Mastery + Quick Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 5-Skill HSK 7-9 Mastery Matrix */}
        <section className="lg:col-span-7 sakura-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Năng lực 5 kỹ năng HSK 7–9
              </h2>
              <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
                Cập nhật tự động từ kết quả làm đề thi thử của bạn
              </p>
            </div>
            <span className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-[var(--surface-tinted)] text-[var(--ink-secondary)] tabular-nums">
              {submittedAttempts.length} lượt nộp bài
            </span>
          </div>

          <div className="space-y-3.5 pt-1">
            {skills.map((sk) => {
              const Icon = sk.icon;
              return (
                <div key={sk.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13px]">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-[9px] bg-[var(--surface-tinted)] flex items-center justify-center text-[var(--sakura)]">
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-medium text-[var(--ink-primary)]">{sk.label}</span>
                      <span className="text-[12px] font-serif text-[var(--ink-muted)]">{sk.zh}</span>
                    </div>
                    <span className="text-[12px] text-[var(--ink-secondary)] tabular-nums">
                      {sk.note}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--sakura)] transition-all duration-500"
                      style={{ width: `${Math.max(sk.pct, 4)}%`, opacity: sk.pct > 0 ? 1 : 0.25 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Stack: Study Signals & Resume Book */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Compact Metrics Row */}
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => onNavigate('flashcards')}
              className="sakura-card-lift p-4 text-left cursor-pointer"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Từ vựng đã thuộc
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-[28px] font-bold tabular-nums text-[var(--ink-primary)] leading-none">
                  {masteredCards.length}
                </span>
                <span className="text-[13px] text-[var(--ink-muted)] tabular-nums">
                  / {flashcards.length}
                </span>
              </div>
              <div className="mt-2 text-[12px] text-[var(--sakura)] font-medium">
                {dueCards.length > 0 ? `${dueCards.length} thẻ cần ôn hôm nay →` : 'Đã hoàn thành hôm nay ✓'}
              </div>
            </button>

            <button
              onClick={() => onNavigate('exams')}
              className="sakura-card-lift p-4 text-left cursor-pointer"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Sổ lỗi sai · 错题本
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-[28px] font-bold tabular-nums text-[var(--ink-primary)] leading-none">
                  {activeMistakes.length}
                </span>
                <span className="text-[13px] text-[var(--ink-muted)]">câu</span>
              </div>
              <div className="mt-2 text-[12px] text-[var(--ink-secondary)] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 text-[var(--sakura)]" />
                <span>{activeMistakes.length > 0 ? 'Bấm để ôn lại lỗi sai' : 'Chưa có câu sai nào'}</span>
              </div>
            </button>
          </div>

          {/* Resume Textbook Card */}
          <div className="sakura-card p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <img
                src={assetUrl(latestBookMeta.coverUrl)}
                alt={latestBookMeta.title}
                className="w-14 h-20 object-cover rounded-[10px] shrink-0 ring-1 ring-black/10"
              />
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sakura)] uppercase tracking-wider">
                  <BookMarked className="w-3.5 h-3.5" />
                  <span>Giáo trình đang đọc</span>
                </div>
                <div className="font-semibold text-[14.5px] text-[var(--ink-primary)] mt-0.5 truncate">
                  {latestBookMeta.title}
                </div>
                <div className="text-[12px] text-[var(--ink-muted)] font-serif truncate">
                  {latestBookMeta.chineseTitle}
                </div>
                <div className="mt-2 text-[12px] text-[var(--ink-secondary)] tabular-nums">
                  Trang {latestBook?.currentPage ?? 1} / {latestBookMeta.pages}
                </div>
              </div>
            </div>
            <button
              onClick={() => onOpenBook(latestBookMeta.id)}
              className="w-full h-10 rounded-[11px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Mở sách & Ghi chú song song</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Access to All 3 Real Mock Tests */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--sakura)]" />
            <h2 className="text-[16px] font-semibold">Bộ đề thi thử HSK 7–9 có sẵn</h2>
          </div>
          <button
            onClick={() => onNavigate('exams')}
            className="text-[13px] font-medium text-[var(--sakura)] hover:underline cursor-pointer"
          >
            Xem phòng thi →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {exams.map((exam) => {
            const att = attempts.find((a) => a.examId === exam.id);
            const answeredCount = att ? Object.keys(att.answers).filter((k) => !k.endsWith('_done') && att.answers[k]).length : 0;
            return (
              <div key={exam.id} className="sakura-card-lift p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)]">
                      {exam.badge}
                    </span>
                    {exam.hasListeningAudio && (
                      <span className="text-[11px] font-medium text-[var(--correct)] flex items-center gap-1">
                        <Headphones className="w-3.5 h-3.5" /> MP3
                      </span>
                    )}
                  </div>
                  <h3 className="font-semibold text-[15px] text-[var(--ink-primary)] leading-snug">
                    {exam.title}
                  </h3>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                    {exam.subtitle}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                    <span>Tiến độ trả lời</span>
                    <span>{answeredCount} / 98 câu</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--sakura)]"
                      style={{ width: `${Math.min(100, Math.round((answeredCount / 98) * 100))}%` }}
                    />
                  </div>
                  <button
                    onClick={() => onStartExam(exam.id)}
                    className="w-full h-10 rounded-[11px] bg-[var(--surface-tinted)] hover:bg-[var(--sakura)] hover:text-white text-[var(--ink-primary)] text-[13px] font-semibold cursor-pointer"
                  >
                    {answeredCount > 0 ? 'Vào làm tiếp' : 'Bắt đầu luyện đề'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
