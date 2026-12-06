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
  BookOpen,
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
} from '../types';
import { MochiMascot } from './MochiMascot';

interface DashboardViewProps {
  prefs: StudyPreferences;
  exams: MockExam[];
  attempts: ExamAttemptRecord[];
  flashcards: FlashcardItem[];
  mistakes: MistakeRecord[];
  vocabTopicsCount: number;
  vocabWordsTotal: number;
  vocabUnitsCount: number;
  grammarPointsTotal: number;
  masteredIds: string[];
  onNavigate: (tab: NavTab) => void;
  onStartExam: (examId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  prefs,
  exams,
  attempts,
  flashcards,
  mistakes,
  vocabTopicsCount,
  vocabWordsTotal,
  vocabUnitsCount,
  grammarPointsTotal,
  masteredIds,
  onNavigate,
  onStartExam,
}) => {
  const now = Date.now();
  const dueCards = flashcards.filter((c) => c.dueDate <= now);
  const activeMistakes = mistakes.filter((m) => !m.mastered);

  const masteredVocab = masteredIds.filter((id) => id.startsWith('topic-') || id.startsWith('unit-')).length;
  const masteredGrammar = masteredIds.filter((id) => id.startsWith('grammar-')).length;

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

  return (
    <div className="space-y-6">
      {/* Focal Hero */}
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
                Chào buổi học mới! Hôm nay luyện bài nào trước?
              </h1>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                Sẵn sàng <strong className="text-[var(--sakura)] tabular-nums">{vocabUnitsCount} Unit Từ vựng Tập 1–2</strong>,{' '}
                <strong className="text-[var(--ink-primary)] tabular-nums">{grammarPointsTotal} bài Ngữ pháp cao cấp</strong> kèm bài tập chấm điểm tức thì và{' '}
                <strong className="text-[var(--ink-primary)] tabular-nums">{dueCards.length} thẻ SRS</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => onNavigate('vocab')}
              className="h-11 px-5 rounded-[13px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13.5px] font-semibold inline-flex items-center gap-2 shadow-[var(--shadow-card)] cursor-pointer"
            >
              <span>Học Từ vựng</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('grammar')}
              className="h-11 px-4 rounded-[13px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--ink-primary)] text-[13.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <BookMarked className="w-4 h-4 text-[var(--sakura)]" />
              <span>Học Ngữ pháp</span>
            </button>
          </div>
        </div>
      </section>

      {/* Interactive Vocabulary & Grammar Core Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="sakura-card-lift p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[var(--sakura)]">
              <BookOpen className="w-4 h-4" />
              <span>Từ vựng HSK 7–9 · Bóc tách từng bài</span>
            </div>
            <h2 className="text-[18px] font-bold text-[var(--ink-primary)]">
              {vocabWordsTotal.toLocaleString('vi-VN')} từ HSK 7–9 ({vocabUnitsCount} Unit Tập 1–2 + {vocabTopicsCount} chủ đề)
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
              Học phát âm, nghĩa tiếng Việt và làm bài tập trắc nghiệm Hán↔Việt, nghe chọn từ, điền từ & chọn vị trí câu chuẩn sách.
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
              <span>Đã nhớ</span>
              <span>{masteredVocab} từ</span>
            </div>
            <button
              onClick={() => onNavigate('vocab')}
              className="w-full h-10 rounded-[11px] bg-[var(--surface-blush)] hover:bg-[var(--sakura)] hover:text-white text-[var(--sakura)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Vào học & luyện bài Từ vựng</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="sakura-card-lift p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[var(--sakura)]">
              <BookMarked className="w-4 h-4" />
              <span>Ngữ pháp Cao cấp · 8 Chương · {grammarPointsTotal} Bài</span>
            </div>
            <h2 className="text-[18px] font-bold text-[var(--ink-primary)]">
              Trọn bộ 146 điểm ngữ pháp 《语法学习手册》
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
              Bóc tách đầy đủ công thức kết cấu, ví dụ phát âm, lưu ý lỗi sai (小提示) và bài tập điền câu + phán đoán đúng sai theo từng bài & từng chương.
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
              <span>Đã thuộc</span>
              <span>{masteredGrammar} / {grammarPointsTotal} bài</span>
            </div>
            <button
              onClick={() => onNavigate('grammar')}
              className="w-full h-10 rounded-[11px] bg-[var(--surface-blush)] hover:bg-[var(--sakura)] hover:text-white text-[var(--sakura)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Vào học & làm bài Ngữ pháp</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 5-Skill Matrix + SRS / Mistakes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 sakura-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
                Năng lực 5 kỹ năng HSK 7–9
              </h2>
              <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
                Cập nhật tự động từ phòng thi thử
              </p>
            </div>
            <span className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-[var(--surface-tinted)] text-[var(--ink-secondary)] tabular-nums">
              {submittedAttempts.length} lượt nộp bài
            </span>
          </div>

          <div className="space-y-3 pt-1">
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

        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => onNavigate('flashcards')}
              className="sakura-card-lift p-4 text-left cursor-pointer"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Flashcard SRS
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-[28px] font-bold tabular-nums text-[var(--ink-primary)] leading-none">
                  {dueCards.length}
                </span>
                <span className="text-[13px] text-[var(--ink-muted)]">cần ôn</span>
              </div>
              <div className="mt-2 text-[12px] text-[var(--sakura)] font-medium inline-flex items-center gap-1">
                <Layers className="w-3.5 h-3.5" />
                <span>Tổng {flashcards.length} thẻ →</span>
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
                <span>{activeMistakes.length > 0 ? 'Ôn lại câu sai →' : 'Chưa có câu sai'}</span>
              </div>
            </button>
          </div>

          {/* Quick Mock Test Card */}
          <div className="sakura-card p-5 flex-1 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-[var(--sakura)]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Phòng luyện đề thi thử</span>
              </div>
              <div className="font-bold text-[15.5px] text-[var(--ink-primary)]">
                {exams.length} bộ Mock Test đầy đủ 98 câu
              </div>
              <p className="text-[12.5px] text-[var(--ink-secondary)]">
                Mock Đề 3 tích hợp sẵn File nghe MP3, File nói MP3, ảnh biểu đồ & đáp án chuẩn.
              </p>
            </div>
            <button
              onClick={() => onStartExam('mock3')}
              className="w-full h-10 rounded-[11px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Vào phòng thi Mock Đề 3</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
