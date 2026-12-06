import React, { useMemo, useState } from 'react';
import {
  Search,
  Volume2,
  Plus,
  Check,
  ChevronLeft,
  BookOpen,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  FileText,
  Trophy,
  RotateCcw,
} from 'lucide-react';
import type {
  BookProgressRecord,
  GrammarChapterGroup,
  GrammarExerciseItem,
  GrammarLessonPoint,
} from '../types';
import { BOOKS_CATALOG } from '../data/catalog';
import { PdfBookReader } from './PdfBookReader';
import { MochiMascot } from './MochiMascot';
import { triggerBlossomShower } from './BlossomFX';
import { triggerAnswerReaction } from './AnswerReactionFX';
import { speakChinese } from '../utils/study';

interface GrammarViewProps {
  chapters: GrammarChapterGroup[];
  points: GrammarLessonPoint[];
  masteredIds: string[];
  cuteEffects: boolean;
  bookProgressList: BookProgressRecord[];
  onToggleMastered: (id: string) => void;
  onSaveBookProgress: (next: BookProgressRecord) => Promise<void>;
  onCreateFlashcard: (data: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
    exampleZh?: string;
    deck: string;
  }) => Promise<void>;
}

export const GrammarView: React.FC<GrammarViewProps> = ({
  chapters,
  points,
  masteredIds,
  cuteEffects,
  bookProgressList,
  onToggleMastered,
  onSaveBookProgress,
  onCreateFlashcard,
}) => {
  const [selectedChapterId, setSelectedChapterId] = useState<string>(chapters[0]?.id ?? 'ch-1');
  const [selectedPointId, setSelectedPointId] = useState<number | null>(null);
  const [chapterQuiz, setChapterQuiz] = useState<{ title: string; items: GrammarExerciseItem[] } | null>(null);
  const [search, setSearch] = useState('');
  const [savedCardId, setSavedCardId] = useState<number | null>(null);
  const [pdfPage, setPdfPage] = useState<number | null>(null);

  // Interactive Quiz State (shared for lesson practice & chapter quiz)
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);

  const activePoint = useMemo(
    () => points.find((p) => p.id === selectedPointId) ?? null,
    [points, selectedPointId]
  );

  // Open original Grammar PDF at exact page if requested
  if (pdfPage !== null) {
    const book = BOOKS_CATALOG.find((b) => b.id === 'hsk79-nguphap') ?? BOOKS_CATALOG[2];
    const prog = bookProgressList.find((p) => p.bookId === book.id) ?? {
      bookId: book.id,
      currentPage: pdfPage,
      bookmarks: [],
      notes: [],
      updatedAt: Date.now(),
    };
    return (
      <PdfBookReader
        book={book}
        progress={prog}
        initialPage={pdfPage}
        onClose={() => setPdfPage(null)}
        onSaveProgress={onSaveBookProgress}
        onCreateFlashcard={async (data) => {
          await onCreateFlashcard(data);
        }}
      />
    );
  }

  const startChapterQuiz = (ch: GrammarChapterGroup) => {
    const chPoints = points.filter((p) => p.chapterId === ch.id);
    const pool = chPoints.flatMap((p) => p.exercises);
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(12, pool.length));
    setChapterQuiz({ title: `Luyện tập ${ch.title} (${ch.range})`, items: shuffled });
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  // ==================== CHAPTER PRACTICE QUIZ VIEW ====================
  if (chapterQuiz) {
    const correctCount = chapterQuiz.items.filter((q) => quizAnswers[q.id] === q.answer).length;
    return (
      <div className="space-y-5 max-w-3xl mx-auto">
        <div className="sakura-card p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setChapterQuiz(null)}
              className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-bold text-[16px] text-[var(--ink-primary)] truncate">
                {chapterQuiz.title}
              </h2>
              <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                {chapterQuiz.items.length} câu hỏi bóc tách từ sách Ngữ pháp cao cấp
              </p>
            </div>
          </div>

          {quizSubmitted && (
            <span className="px-3 py-1 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-bold tabular-nums">
              {correctCount} / {chapterQuiz.items.length} đúng
            </span>
          )}
        </div>

        {quizSubmitted && (
          <div className="sakura-card p-5 bg-[var(--correct-bg)] border border-[var(--correct)]/25 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {cuteEffects && (
                <MochiMascot
                  mood={correctCount / Math.max(chapterQuiz.items.length, 1) >= 0.7 ? 'celebrate' : 'encouraging'}
                  size="sm"
                />
              )}
              <div>
                <div className="font-bold text-[15px] text-[var(--correct)] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  <span>Hoàn thành bài luyện: {correctCount}/{chapterQuiz.items.length} câu đúng!</span>
                </div>
                <p className="text-[12.5px] text-[var(--ink-secondary)]">
                  Xem giải thích ngay bên dưới từng câu hoặc làm lượt câu mới.
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                const ch = chapters.find((c) => c.id === selectedChapterId);
                if (ch) startChapterQuiz(ch);
              }}
              className="h-9 px-3.5 rounded-[10px] bg-[var(--surface)] text-[var(--sakura)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Làm đề mới</span>
            </button>
          </div>
        )}

        <div className="space-y-4">
          {chapterQuiz.items.map((q, idx) => {
            const ua = quizAnswers[q.id] || '';
            const ok = ua === q.answer;
            return (
              <div key={q.id} className="sakura-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)]">
                    Câu {idx + 1} · {q.type === 'judge' ? 'Phán đoán Đúng / Sai' : 'Điền cấu trúc ngữ pháp'}
                  </span>
                  <button
                    onClick={() => {
                      setChapterQuiz(null);
                      setSelectedPointId(q.grammarId);
                      setQuizAnswers({});
                      setQuizSubmitted(false);
                    }}
                    className="text-[11.5px] text-[var(--ink-muted)] hover:text-[var(--sakura)] underline cursor-pointer"
                  >
                    Bài {q.grammarId}
                  </button>
                </div>

                <p className="hanzi text-[16px] text-[var(--ink-primary)]">{q.prompt}</p>

                {q.type === 'judge' ? (
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { val: 'T', label: 'Câu đúng ngữ pháp ✓' },
                      { val: 'F', label: 'Câu sai ngữ pháp ✗' },
                    ].map((opt) => {
                      const sel = ua === opt.val;
                      const revealed = Boolean(ua) || quizSubmitted;
                      let cls = 'bg-[var(--canvas)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                      if (sel) cls = 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]';
                      if (revealed) {
                        if (q.answer === opt.val) cls = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                        else if (sel) cls = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                        else cls = 'bg-[var(--canvas)] border-[var(--border-subtle)] opacity-60';
                      }
                      return (
                        <button
                          key={opt.val}
                          disabled={revealed}
                          onClick={() => {
                            if (revealed) return;
                            setQuizAnswers((p) => ({ ...p, [q.id]: opt.val }));
                            triggerAnswerReaction(opt.val === q.answer ? 'correct' : 'wrong');
                          }}
                          className={`h-11 px-3 rounded-[11px] border text-[13px] font-semibold cursor-pointer disabled:cursor-default ${cls}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(q.options || []).map((opt) => {
                      const sel = ua === opt;
                      const revealed = Boolean(ua) || quizSubmitted;
                      let cls = 'bg-[var(--canvas)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                      if (sel) cls = 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]';
                      if (revealed) {
                        if (q.answer === opt) cls = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                        else if (sel) cls = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                        else cls = 'bg-[var(--canvas)] border-[var(--border-subtle)] opacity-60';
                      }
                      return (
                        <button
                          key={opt}
                          disabled={revealed}
                          onClick={() => {
                            if (revealed) return;
                            setQuizAnswers((p) => ({ ...p, [q.id]: opt }));
                            triggerAnswerReaction(opt === q.answer ? 'correct' : 'wrong');
                          }}
                          className={`px-3 py-2.5 rounded-[11px] border hanzi text-[15px] font-semibold text-center cursor-pointer disabled:cursor-default ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {(Boolean(ua) || quizSubmitted) && (
                  <div className={`rounded-[11px] px-3.5 py-2.5 text-[13px] flex items-start gap-2 ${ok ? 'bg-[var(--correct-bg)] text-[var(--correct)]' : 'bg-[var(--wrong-bg)] text-[var(--wrong)]'}`}>
                    {ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    <span className="text-[var(--ink-primary)]">
                      <strong>Đáp án: {q.answer === 'T' ? 'Đúng' : q.answer === 'F' ? 'Sai' : q.answer}</strong> — {q.explanation}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!quizSubmitted && chapterQuiz.items.length > 0 && (
          <div className="flex justify-end">
            <button
              onClick={() => {
                setQuizSubmitted(true);
                if (cuteEffects) triggerBlossomShower(26);
              }}
              className="h-11 px-6 rounded-[12px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[14px] font-semibold cursor-pointer"
            >
              Chấm điểm ngay
            </button>
          </div>
        )}
      </div>
    );
  }

  // ==================== INDIVIDUAL GRAMMAR LESSON DETAIL ====================
  if (activePoint) {
    const masteredKey = `grammar-${activePoint.id}`;
    const isMastered = masteredSet.has(masteredKey);
    const pointIdx = points.findIndex((p) => p.id === activePoint.id);
    const prevPoint = pointIdx > 0 ? points[pointIdx - 1] : null;
    const nextPoint = pointIdx >= 0 && pointIdx + 1 < points.length ? points[pointIdx + 1] : null;

    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        {/* Top Bar */}
        <div className="sakura-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                setSelectedPointId(null);
                setQuizAnswers({});
                setQuizSubmitted(false);
              }}
              className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11.5px]">
                <span className="px-2 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] font-bold">
                  Bài {activePoint.id} · {activePoint.code}
                </span>
                <span className="text-[var(--ink-muted)] truncate">{activePoint.category}</span>
              </div>
              <h2 className="hanzi font-bold text-[20px] sm:text-[22px] text-[var(--ink-primary)] mt-0.5">
                {activePoint.title}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setPdfPage(activePoint.bookPage)}
              className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--sakura)]" />
              <span>Trang sách ({activePoint.bookPage})</span>
            </button>
            <button
              onClick={async () => {
                await onCreateFlashcard({
                  hanzi: activePoint.keyword,
                  pinyin: activePoint.category,
                  meaningVi: activePoint.meaningVi || activePoint.meaningZh,
                  exampleZh: activePoint.examples[0] || '',
                  deck: 'Ngữ pháp HSK 7–9',
                });
                setSavedCardId(activePoint.id);
                window.setTimeout(() => setSavedCardId(null), 1800);
              }}
              className="h-9 px-3 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savedCardId === activePoint.id ? 'Đã lưu ✓' : 'Flashcard'}</span>
            </button>
            <button
              onClick={() => onToggleMastered(masteredKey)}
              className={`h-9 px-3.5 rounded-[10px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                isMastered
                  ? 'bg-[var(--correct-bg)] text-[var(--correct)]'
                  : 'bg-[var(--sakura)] text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isMastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}</span>
            </button>
          </div>
        </div>

        {/* Section 1: Core Meaning & Syntactic Structures */}
        <div className="sakura-card p-5 sm:p-6 space-y-4">
          <div className="space-y-2">
            <div className="text-[12px] font-bold uppercase tracking-wider text-[var(--sakura)]">
              ◎ Ý nghĩa & Cách dùng (基本语义及用法)
            </div>
            <p className="hanzi text-[15.5px] text-[var(--ink-primary)] bg-[var(--surface-tinted)] rounded-[12px] p-4">
              {activePoint.meaningZh}
            </p>
            {activePoint.meaningVi && (
              <p className="text-[14px] text-[var(--ink-secondary)] px-1">{activePoint.meaningVi}</p>
            )}
          </div>

          {activePoint.structures.length > 0 && (
            <div className="space-y-2 pt-1">
              <div className="text-[12px] font-bold uppercase tracking-wider text-[var(--sakura)]">
                ◎ Công thức & Đặc điểm kết cấu (结构特点)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activePoint.structures.map((st, idx) => (
                  <div
                    key={idx}
                    className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--canvas)] p-3 hanzi text-[14.5px] whitespace-pre-line"
                  >
                    {st}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activePoint.tip && (
            <div className="rounded-[13px] bg-[var(--review-bg)] border border-[var(--review)]/30 p-4 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[var(--review)] shrink-0 mt-1" />
              <div className="space-y-1">
                <div className="text-[12px] font-bold text-[var(--review)]">小提示 · Lưu ý tránh lỗi sai</div>
                <p className="hanzi text-[14.5px] whitespace-pre-line text-[var(--ink-primary)]">
                  {activePoint.tip}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Examples & Dialogues with Mandarin Audio */}
        {(activePoint.examples.length > 0 || activePoint.dialogues.length > 0) && (
          <div className="sakura-card p-5 sm:p-6 space-y-4">
            <div className="text-[12px] font-bold uppercase tracking-wider text-[var(--sakura)]">
              ◎ Ví dụ mẫu & Hội thoại thực hành (典型例句与交际实践)
            </div>
            <div className="space-y-2.5">
              {activePoint.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-[12px] bg-[var(--canvas)] border border-[var(--border-subtle)] px-4 py-3 flex items-start justify-between gap-3"
                >
                  <p className="hanzi text-[15px] text-[var(--ink-primary)]">
                    <span className="text-[var(--sakura)] font-sans font-bold text-[12px] mr-2">
                      {i + 1}.
                    </span>
                    {ex}
                  </p>
                  <button
                    onClick={() => speakChinese(ex)}
                    aria-label="Nghe câu ví dụ"
                    className="w-8 h-8 rounded-full bg-[var(--surface-tinted)] text-[var(--sakura)] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {activePoint.dialogues.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <div className="text-[12px] font-semibold text-[var(--ink-muted)]">Tình huống giao tiếp</div>
                {activePoint.dialogues.map((d, i) => (
                  <div
                    key={i}
                    className="rounded-[12px] bg-[var(--surface-tinted)]/75 px-4 py-3 hanzi text-[14.5px] whitespace-pre-line text-[var(--ink-primary)]"
                  >
                    {d}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Section 3: Interactive Practice Exercises right inside the lesson! */}
        {activePoint.exercises.length > 0 && (
          <div className="sakura-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[13px] font-bold text-[var(--sakura)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Bài tập thực hành nhanh Bài {activePoint.id} ({activePoint.exercises.length} câu)</span>
              </div>
              {(quizSubmitted || Object.keys(quizAnswers).length > 0) && (
                <button
                  onClick={() => {
                    setQuizAnswers({});
                    setQuizSubmitted(false);
                  }}
                  className="text-[12px] font-semibold text-[var(--sakura)] underline cursor-pointer"
                >
                  Làm lại
                </button>
              )}
            </div>

            <div className="space-y-3.5">
              {activePoint.exercises.map((q, idx) => {
                const ua = quizAnswers[q.id] || '';
                const ok = ua === q.answer;
                return (
                  <div
                    key={q.id}
                    className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--canvas)]/70 p-4 space-y-3"
                  >
                    <p className="hanzi text-[15.5px] text-[var(--ink-primary)]">
                      <span className="font-sans text-[12px] font-bold text-[var(--sakura)] mr-2">
                        Câu {idx + 1}.
                      </span>
                      {q.prompt}
                    </p>

                    {q.type === 'judge' ? (
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { val: 'T', label: 'Đúng ngữ pháp ✓' },
                          { val: 'F', label: 'Sai ngữ pháp ✗' },
                        ].map((opt) => {
                          const sel = ua === opt.val;
                          const revealed = Boolean(ua) || quizSubmitted;
                          let cls = 'bg-[var(--surface)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                          if (sel) cls = 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]';
                          if (revealed) {
                            if (q.answer === opt.val) cls = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                            else if (sel) cls = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                            else cls = 'bg-[var(--surface)] border-[var(--border-subtle)] opacity-60';
                          }
                          return (
                            <button
                              key={opt.val}
                              disabled={revealed}
                              onClick={() => {
                                if (revealed) return;
                                setQuizAnswers((p) => ({ ...p, [q.id]: opt.val }));
                                triggerAnswerReaction(opt.val === q.answer ? 'correct' : 'wrong');
                              }}
                              className={`h-10 rounded-[10px] border text-[13px] font-semibold cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(q.options || []).map((opt) => {
                          const sel = ua === opt;
                          const revealed = Boolean(ua) || quizSubmitted;
                          let cls = 'bg-[var(--surface)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                          if (sel) cls = 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]';
                          if (revealed) {
                            if (q.answer === opt) cls = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                            else if (sel) cls = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                            else cls = 'bg-[var(--surface)] border-[var(--border-subtle)] opacity-60';
                          }
                          return (
                            <button
                              key={opt}
                              disabled={revealed}
                              onClick={() => {
                                if (revealed) return;
                                setQuizAnswers((p) => ({ ...p, [q.id]: opt }));
                                triggerAnswerReaction(opt === q.answer ? 'correct' : 'wrong');
                              }}
                              className={`py-2 px-3 rounded-[10px] border hanzi text-[15px] font-semibold cursor-pointer disabled:cursor-default ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {(Boolean(ua) || quizSubmitted) && (
                      <div className={`text-[12.5px] font-medium flex items-start gap-1.5 ${ok ? 'text-[var(--correct)]' : 'text-[var(--wrong)]'}`}>
                        {ok ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                        <span className="text-[var(--ink-primary)]">{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {!quizSubmitted && (
              <button
                onClick={() => {
                  setQuizSubmitted(true);
                  if (cuteEffects) triggerBlossomShower(18);
                }}
                className="h-10 px-5 rounded-[11px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold cursor-pointer"
              >
                Kiểm tra đáp án
              </button>
            )}
          </div>
        )}

        {/* Prev / Next Lesson Footer */}
        <div className="flex items-center justify-between gap-3 pt-1">
          {prevPoint ? (
            <button
              onClick={() => {
                setSelectedPointId(prevPoint.id);
                setQuizAnswers({});
                setQuizSubmitted(false);
              }}
              className="h-10 px-4 rounded-[11px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--sakura)] cursor-pointer truncate max-w-[48%]"
            >
              ← Bài {prevPoint.id}: {prevPoint.keyword}
            </button>
          ) : (
            <div />
          )}
          {nextPoint && (
            <button
              onClick={() => {
                setSelectedPointId(nextPoint.id);
                setQuizAnswers({});
                setQuizSubmitted(false);
              }}
              className="h-10 px-4 rounded-[11px] bg-[var(--surface-blush)] text-[13px] font-semibold text-[var(--sakura)] cursor-pointer truncate max-w-[48%]"
            >
              Bài {nextPoint.id}: {nextPoint.keyword} →
            </button>
          )}
        </div>
      </div>
    );
  }

  // ==================== MAIN GRAMMAR HUB (8 Chapters · 146 Points) ====================
  const activeChapter = chapters.find((c) => c.id === selectedChapterId) ?? chapters[0];
  const masteredTotal = points.filter((p) => masteredSet.has(`grammar-${p.id}`)).length;

  const visiblePoints = useMemo(() => {
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return points.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.keyword.toLowerCase().includes(q) ||
          p.meaningZh.toLowerCase().includes(q) ||
          (p.meaningVi || '').toLowerCase().includes(q) ||
          String(p.id) === q
      );
    }
    return points.filter((p) => p.chapterId === selectedChapterId);
  }, [points, selectedChapterId, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[var(--ink-primary)]">
            Ngữ Pháp Cao Cấp HSK 7–9 · 146 Điểm Trọng Tâm
          </h1>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
            Bóc tách trọn vẹn 146 bài từ <em>《语法学习手册（高等）》</em> thành 8 chương kèm công thức, ví dụ phát âm và bài tập thực hành.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <span className="h-10 px-3.5 rounded-[11px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-bold inline-flex items-center tabular-nums">
            Đã thuộc {masteredTotal} / {points.length}
          </span>
          <button
            onClick={() => setPdfPage(1)}
            className="h-10 px-3.5 rounded-[11px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[12.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--sakura)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[var(--sakura)]" />
            <span>PDF gốc</span>
          </button>
        </div>
      </div>

      {/* Search across all 146 grammar points */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo từ khóa (vd: 需, 反倒, 固然, 以致, 归根到底), số bài (1–146) hoặc nghĩa..."
          className="sakura-input w-full h-11 pl-10 pr-4 text-[13.5px]"
        />
      </div>

      {/* Chapter Selector Strip (hidden while searching globally) */}
      {!search.trim() && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {chapters.map((ch) => {
            const active = ch.id === selectedChapterId;
            const chDone = ch.pointIds.filter((id) => masteredSet.has(`grammar-${id}`)).length;
            return (
              <button
                key={ch.id}
                onClick={() => setSelectedChapterId(ch.id)}
                className={`p-3.5 rounded-[15px] text-left cursor-pointer border ${
                  active
                    ? 'bg-[var(--surface-blush)] border-[var(--sakura)]/40 shadow-[var(--shadow-card)]'
                    : 'bg-[var(--surface)] border-transparent shadow-[var(--shadow-card)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className={active ? 'text-[var(--sakura)]' : 'text-[var(--ink-muted)]'}>
                    {ch.range}
                  </span>
                  <span className="tabular-nums text-[var(--ink-muted)]">
                    {chDone}/{ch.pointIds.length}
                  </span>
                </div>
                <div className={`text-[13.5px] font-bold mt-1 leading-snug ${active ? 'text-[var(--sakura)]' : 'text-[var(--ink-primary)]'}`}>
                  {ch.title}
                </div>
                <div className="text-[11.5px] text-[var(--ink-muted)] truncate mt-0.5">{ch.subtitle}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Chapter Banner + Chapter Practice Quiz CTA */}
      {!search.trim() && activeChapter && (
        <div className="sakura-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-[16px] text-[var(--ink-primary)]">
              {activeChapter.title} · {activeChapter.subtitle}
            </h2>
            <p className="text-[12.5px] text-[var(--ink-muted)] mt-0.5">
              Gồm {activeChapter.pointIds.length} bài ngữ pháp ({activeChapter.range}) — bấm vào từng bài để học chi tiết hoặc luyện đề tổng hợp cả chương.
            </p>
          </div>
          <button
            onClick={() => startChapterQuiz(activeChapter)}
            className="h-10 px-4 rounded-[11px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>Làm bài tập tổng hợp Chương này</span>
          </button>
        </div>
      )}

      {/* Grammar Lesson Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {visiblePoints.map((pt) => {
          const done = masteredSet.has(`grammar-${pt.id}`);
          return (
            <button
              key={pt.id}
              onClick={() => {
                setSelectedPointId(pt.id);
                setQuizAnswers({});
                setQuizSubmitted(false);
              }}
              className={`sakura-card-lift p-4 text-left flex flex-col justify-between gap-3 cursor-pointer ${
                done ? 'ring-1 ring-[var(--correct)]/40' : ''
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] tabular-nums">
                    Bài {pt.id}
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)] truncate">
                    {done ? '✓ Đã thuộc' : `${pt.exercises.length} câu tập`}
                  </span>
                </div>
                <div className="hanzi font-bold text-[17px] text-[var(--ink-primary)] leading-snug">
                  {pt.title}
                </div>
                <p className="text-[12.5px] text-[var(--ink-secondary)] line-clamp-2 leading-relaxed">
                  {pt.meaningVi || pt.meaningZh}
                </p>
              </div>
              <div className="text-[11.5px] font-semibold text-[var(--sakura)] flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
                <span>Học & Làm bài tập →</span>
                <span className="text-[var(--ink-muted)] font-normal tabular-nums">Tr. {pt.bookPage}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
