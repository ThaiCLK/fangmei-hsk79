import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  CheckCircle2,
  XCircle,
  Sparkles,
  BookOpen,
  ChevronLeft,
  RotateCcw,
  Search,
  Headphones,
  FileText,
  Trophy,
  Loader2,
  Layers,
} from 'lucide-react';
import type {
  BookProgressRecord,
  FlashcardItem,
  VocabBookUnit,
  VocabSearchItem,
  VocabTopicLesson,
  VocabTopicWord,
  VocabUnitIndexEntry,
} from '../types';
import { BOOKS_CATALOG } from '../data/catalog';
import { PdfBookReader } from './PdfBookReader';
import { MochiMascot } from './MochiMascot';
import { triggerBlossomShower } from './BlossomFX';
import { triggerAnswerReaction } from './AnswerReactionFX';
import { RichVocabCard } from './RichVocabCard';
import { LessonFlashcardDeck } from './LessonFlashcardDeck';
import { FlashcardsView } from './FlashcardsView';
import { WritingPadModal } from './WritingPadModal';
import { assetUrl, speakChinese } from '../utils/study';

export type VocabSourceTab = 'topics' | 'units' | 'srs';

interface VocabViewProps {
  topics: VocabTopicLesson[];
  unitIndex: VocabUnitIndexEntry[];
  flashcards: FlashcardItem[];
  showPinyin: boolean;
  initialSourceTab?: VocabSourceTab;
  masteredIds: string[];
  wordNotes: Record<string, string>;
  cuteEffects: boolean;
  bookProgressList: BookProgressRecord[];
  onTogglePinyin: () => void;
  onToggleMastered: (id: string) => void;
  onSaveWordNote: (wordId: string, note: string) => void;
  onSaveBookProgress: (next: BookProgressRecord) => Promise<void>;
  onReviewCard: (updated: FlashcardItem) => Promise<void>;
  onDeleteCard: (id: string) => Promise<void>;
  onCreateFlashcard: (data: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
    exampleZh?: string;
    exampleVi?: string;
    deck: string;
  }) => Promise<void>;
}

type QuizKind = 'zh2vi' | 'vi2zh' | 'listen';

interface GeneratedQuizQ {
  word: VocabTopicWord;
  options: VocabTopicWord[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildTopicQuiz(lesson: VocabTopicLesson, allWords: VocabTopicWord[], count = 10): GeneratedQuizQ[] {
  const targets = shuffle(lesson.words).slice(0, Math.min(count, lesson.words.length));
  const pool = lesson.words.length >= 6 ? lesson.words : allWords;
  return targets.map((word) => {
    const distractors = shuffle(pool.filter((w) => w.hanzi !== word.hanzi)).slice(0, 3);
    return {
      word,
      options: shuffle([word, ...distractors]),
    };
  });
}

export const VocabView: React.FC<VocabViewProps> = ({
  topics,
  unitIndex,
  flashcards,
  showPinyin,
  initialSourceTab,
  masteredIds,
  wordNotes,
  cuteEffects,
  bookProgressList,
  onTogglePinyin,
  onToggleMastered,
  onSaveWordNote,
  onSaveBookProgress,
  onReviewCard,
  onDeleteCard,
  onCreateFlashcard,
}) => {
  const [sourceTab, setSourceTab] = useState<VocabSourceTab>(initialSourceTab ?? 'topics');
  const [unitBookFilter, setUnitBookFilter] = useState<'hsk79-tap1' | 'hsk79-tap2'>('hsk79-tap1');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [activeUnit, setActiveUnit] = useState<VocabBookUnit | null>(null);
  const [loadingUnitId, setLoadingUnitId] = useState<string | null>(null);
  const [unitPartFilter, setUnitPartFilter] = useState<0 | 1 | 2 | 3>(0);
  const [lessonMode, setLessonMode] = useState<'study' | 'flashcards' | 'practice'>('study');
  const [writingWord, setWritingWord] = useState<{ hanzi: string; pinyin?: string; meaningVi?: string } | null>(null);
  const [search, setSearch] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchIndex, setSearchIndex] = useState<VocabSearchItem[] | null>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [savedCardId, setSavedCardId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSourceTab) {
      setSourceTab(initialSourceTab);
      setSelectedTopicId(null);
      setActiveUnit(null);
    }
  }, [initialSourceTab]);

  const unitCacheRef = useRef<Record<string, VocabBookUnit>>({});

  // PDF reader modal/subview when user clicks "Xem trang PDF gốc"
  const [pdfOverlay, setPdfOverlay] = useState<{ bookId: string; page: number } | null>(null);

  // Interactive Topic Quiz state
  const [quizKind, setQuizKind] = useState<QuizKind>('zh2vi');
  const [quizQs, setQuizQs] = useState<GeneratedQuizQ[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizPicked, setQuizPicked] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  // Interactive Book Unit Practice state
  const [unitAnswers, setUnitAnswers] = useState<Record<string, string>>({});
  const [unitSubmitted, setUnitSubmitted] = useState(false);

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);
  const allTopicWords = useMemo(() => topics.flatMap((t) => t.words), [topics]);

  const activeTopic = useMemo(
    () => topics.find((t) => t.id === selectedTopicId) ?? null,
    [topics, selectedTopicId]
  );

  const openUnit = async (
    entry: VocabUnitIndexEntry,
    mode: 'study' | 'flashcards' | 'practice',
    initialSearch = ''
  ) => {
    setLessonMode(mode);
    setUnitAnswers({});
    setUnitSubmitted(false);
    setSearch(initialSearch);
    setUnitPartFilter(0);

    const cached = unitCacheRef.current[entry.id];
    if (cached) {
      setActiveUnit(cached);
      return;
    }

    setLoadingUnitId(entry.id);
    try {
      const res = await fetch(assetUrl(entry.file));
      if (res.ok) {
        const data = (await res.json()) as VocabBookUnit;
        unitCacheRef.current[entry.id] = data;
        setActiveUnit(data);
      }
    } catch {
      // ignore network error; user can retry
    } finally {
      setLoadingUnitId(null);
    }
  };

  const handleGlobalSearchChange = (value: string) => {
    setGlobalQuery(value);
    if (value.trim() && searchIndex === null && !loadingSearch) {
      setLoadingSearch(true);
      fetch(assetUrl('data/vocab-search-index.json'))
        .then((r) => (r.ok ? (r.json() as Promise<VocabSearchItem[]>) : []))
        .then((items) => setSearchIndex(items))
        .catch(() => setSearchIndex([]))
        .finally(() => setLoadingSearch(false));
    }
  };

  const globalHits = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q || !searchIndex) return [];
    const results: VocabSearchItem[] = [];
    for (const item of searchIndex) {
      if (
        item.h.includes(q) ||
        item.p.toLowerCase().includes(q) ||
        item.v.toLowerCase().includes(q)
      ) {
        results.push(item);
        if (results.length >= 12) break;
      }
    }
    return results;
  }, [globalQuery, searchIndex]);

  // Open original PDF page if requested
  if (pdfOverlay) {
    const book = BOOKS_CATALOG.find((b) => b.id === pdfOverlay.bookId) ?? BOOKS_CATALOG[0];
    const prog = bookProgressList.find((p) => p.bookId === book.id) ?? {
      bookId: book.id,
      currentPage: pdfOverlay.page,
      bookmarks: [],
      notes: [],
      updatedAt: Date.now(),
    };
    return (
      <PdfBookReader
        book={book}
        progress={prog}
        initialPage={pdfOverlay.page}
        onClose={() => setPdfOverlay(null)}
        onSaveProgress={onSaveBookProgress}
        onCreateFlashcard={async (data) => {
          await onCreateFlashcard(data);
        }}
      />
    );
  }

  const startTopicQuiz = (lesson: VocabTopicLesson, kind: QuizKind) => {
    const qs = buildTopicQuiz(lesson, allTopicWords, 10);
    setQuizKind(kind);
    setQuizQs(qs);
    setQuizIdx(0);
    setQuizPicked(null);
    setQuizScore(0);
    setQuizDone(false);
    setLessonMode('practice');
    if (kind === 'listen' && qs[0]) {
      window.setTimeout(() => speakChinese(qs[0].word.hanzi), 250);
    }
  };

  // ==================== TOPIC LESSON DETAIL ====================
  if (activeTopic) {
    const filteredWords = activeTopic.words.filter((w) => {
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        w.hanzi.includes(q) ||
        w.pinyin.toLowerCase().includes(q) ||
        w.meaningVi.toLowerCase().includes(q)
      );
    });
    const masteredInTopic = activeTopic.words.filter((w) => masteredSet.has(w.id)).length;

    return (
      <div className="space-y-5">
        <div className="sakura-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                setSelectedTopicId(null);
                setLessonMode('study');
                setSearch('');
              }}
              className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="Quay lại danh sách chủ đề"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-bold text-[16px] sm:text-[18px] text-[var(--ink-primary)] truncate">
                <span className="font-serif text-[var(--sakura)]">{activeTopic.titleZh}</span> · {activeTopic.titleVi}
              </h2>
              <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                Đã nhớ {masteredInTopic} / {activeTopic.words.length} từ ăn điểm HSK 7–9
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-[12px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] flex-wrap">
            <button
              onClick={() => setLessonMode('study')}
              className={`px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold cursor-pointer ${
                lessonMode === 'study'
                  ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Học từ ({activeTopic.words.length})
            </button>
            <button
              onClick={() => setLessonMode('flashcards')}
              className={`px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                lessonMode === 'flashcards'
                  ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Flashcard</span>
            </button>
            <button
              onClick={() => startTopicQuiz(activeTopic, quizKind)}
              className={`px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold cursor-pointer ${
                lessonMode === 'practice'
                  ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Bài tập
            </button>
          </div>
        </div>

        {lessonMode === 'flashcards' ? (
          <>
            <LessonFlashcardDeck
              lessonKey={activeTopic.id}
              lessonTitle={`${activeTopic.titleZh} · ${activeTopic.titleVi}`}
              words={activeTopic.words}
              showPinyin={showPinyin}
              cuteEffects={cuteEffects}
              masteredSet={masteredSet}
              savedCardId={savedCardId}
              wordNotes={wordNotes}
              onTogglePinyin={onTogglePinyin}
              onToggleMastered={onToggleMastered}
              onSaveNote={onSaveWordNote}
              onOpenWritingPad={(w) =>
                setWritingWord({ hanzi: w.hanzi, pinyin: w.pinyin, meaningVi: w.meaningVi })
              }
              onSaveFlashcard={async (w) => {
                await onCreateFlashcard({
                  hanzi: w.hanzi,
                  pinyin: w.pinyin,
                  meaningVi: w.meaningVi,
                  exampleZh: w.examples?.[0]?.zh || '',
                  exampleVi: w.examples?.[0]?.vi || '',
                  deck: activeTopic.titleVi,
                });
                setSavedCardId(w.id);
                window.setTimeout(() => setSavedCardId(null), 1800);
              }}
            />
            {writingWord && (
              <WritingPadModal
                hanzi={writingWord.hanzi}
                pinyin={writingWord.pinyin}
                meaningVi={writingWord.meaningVi}
                onClose={() => setWritingWord(null)}
              />
            )}
          </>
        ) : lessonMode === 'study' ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2.5 max-w-4xl mx-auto">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm nhanh chữ Hán, Pinyin hoặc nghĩa tiếng Việt trong bài..."
                  className="sakura-input w-full h-10 pl-10 pr-4 text-[13.5px]"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setLessonMode('flashcards')}
                  className="h-10 px-4 rounded-[11px] bg-[var(--surface-blush)] hover:bg-[var(--sakura)] hover:text-white text-[var(--sakura)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>Học Flashcard</span>
                </button>
                <button
                  onClick={() => startTopicQuiz(activeTopic, 'zh2vi')}
                  className="h-10 px-4 rounded-[11px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Làm bài tập</span>
                </button>
              </div>
            </div>

            <div className="max-w-4xl mx-auto space-y-4">
              {filteredWords.map((w) => (
                <RichVocabCard
                  key={w.id}
                  word={w}
                  isMastered={masteredSet.has(w.id)}
                  savedFlashcard={savedCardId === w.id}
                  noteText={wordNotes[w.id] || ''}
                  onToggleMastered={() => onToggleMastered(w.id)}
                  onSaveNote={(txt) => onSaveWordNote(w.id, txt)}
                  onOpenWritingPad={() =>
                    setWritingWord({ hanzi: w.hanzi, pinyin: w.pinyin, meaningVi: w.meaningVi })
                  }
                  onSaveFlashcard={async () => {
                    await onCreateFlashcard({
                      hanzi: w.hanzi,
                      pinyin: w.pinyin,
                      meaningVi: w.meaningVi,
                      exampleZh: w.examples?.[0]?.zh || '',
                      exampleVi: w.examples?.[0]?.vi || '',
                      deck: activeTopic.titleVi,
                    });
                    setSavedCardId(w.id);
                    window.setTimeout(() => setSavedCardId(null), 1800);
                  }}
                />
              ))}
            </div>

            {writingWord && (
              <WritingPadModal
                hanzi={writingWord.hanzi}
                pinyin={writingWord.pinyin}
                meaningVi={writingWord.meaningVi}
                onClose={() => setWritingWord(null)}
              />
            )}
          </div>
        ) : (
          /* Interactive 3-Mode Topic Quiz */
          <div className="max-w-2xl mx-auto space-y-4">
            <div className="flex flex-wrap justify-center gap-2">
              {[
                { k: 'zh2vi' as const, label: 'Hán → Việt' },
                { k: 'vi2zh' as const, label: 'Việt → Hán' },
                { k: 'listen' as const, label: 'Nghe chọn chữ Hán' },
              ].map((m) => (
                <button
                  key={m.k}
                  onClick={() => startTopicQuiz(activeTopic, m.k)}
                  className={`h-9 px-3.5 rounded-full text-[12.5px] font-semibold cursor-pointer ${
                    quizKind === m.k
                      ? 'bg-[var(--sakura)] text-white'
                      : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {quizDone ? (
              <div className="sakura-card p-8 text-center space-y-4">
                {cuteEffects && (
                  <div className="flex justify-center">
                    <MochiMascot
                      mood={quizScore / Math.max(quizQs.length, 1) >= 0.7 ? 'celebrate' : 'encouraging'}
                      size="lg"
                    />
                  </div>
                )}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-bold tabular-nums">
                  <Trophy className="w-4 h-4" />
                  <span>Kết quả: {quizScore} / {quizQs.length} câu đúng</span>
                </div>
                <h3 className="text-[19px] font-bold text-[var(--ink-primary)]">
                  {quizScore / Math.max(quizQs.length, 1) >= 0.8
                    ? 'Xuất sắc! Bạn đã nắm chắc chủ đề này rồi!'
                    : 'Làm thêm 1 lượt nữa để thuộc làu các thành ngữ ăn điểm nhé!'}
                </h3>
                <div className="flex justify-center gap-2.5 pt-1">
                  <button
                    onClick={() => startTopicQuiz(activeTopic, quizKind)}
                    className="h-10 px-5 rounded-[11px] bg-[var(--sakura)] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Làm lượt mới</span>
                  </button>
                  <button
                    onClick={() => setLessonMode('study')}
                    className="h-10 px-4 rounded-[11px] bg-[var(--surface-tinted)] text-[var(--ink-primary)] text-[13px] font-semibold cursor-pointer"
                  >
                    Xem lại danh sách từ
                  </button>
                </div>
              </div>
            ) : quizQs[quizIdx] ? (
              (() => {
                const cur = quizQs[quizIdx];
                const isCorrectPick = quizPicked === cur.word.hanzi;
                return (
                  <div className="sakura-card p-5 sm:p-7 space-y-5">
                    <div className="flex items-center justify-between text-[12.5px] text-[var(--ink-muted)] tabular-nums">
                      <span>Câu {quizIdx + 1} / {quizQs.length}</span>
                      <span className="font-semibold text-[var(--sakura)]">Đúng: {quizScore}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--sakura)] rounded-full transition-all"
                        style={{ width: `${Math.round(((quizIdx + 1) / quizQs.length) * 100)}%` }}
                      />
                    </div>

                    {/* Question Stem */}
                    <div className="py-3 text-center space-y-2.5">
                      {quizKind === 'zh2vi' && (
                        <>
                          <div className="font-serif font-bold text-[38px] sm:text-[44px] text-[var(--ink-primary)]">
                            {cur.word.hanzi}
                          </div>
                          <div className="flex items-center justify-center gap-2">
                            <span className="text-[15px] text-[var(--sakura)] font-medium">
                              {cur.word.pinyin}
                            </span>
                            <button
                              onClick={() => speakChinese(cur.word.hanzi)}
                              className="w-8 h-8 rounded-full bg-[var(--surface-tinted)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                        </>
                      )}

                      {quizKind === 'vi2zh' && (
                        <div className="space-y-1.5">
                          <div className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                            Chọn từ / thành ngữ HSK 7–9 tương ứng:
                          </div>
                          <div className="text-[18px] font-bold text-[var(--ink-primary)] leading-snug">
                            {cur.word.meaningVi}
                          </div>
                        </div>
                      )}

                      {quizKind === 'listen' && (
                        <div className="space-y-3">
                          <button
                            onClick={() => speakChinese(cur.word.hanzi)}
                            className="w-16 h-16 rounded-full bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white flex items-center justify-center mx-auto shadow-[var(--shadow-lift)] cursor-pointer"
                          >
                            <Headphones className="w-7 h-7" />
                          </button>
                          <div className="text-[13px] text-[var(--ink-secondary)]">
                            Bấm nghe lại và chọn chữ Hán đúng
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4 Options */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {cur.options.map((opt) => {
                        const chosen = quizPicked === opt.hanzi;
                        const isRight = opt.hanzi === cur.word.hanzi;
                        let cls =
                          'bg-[var(--canvas)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                        if (quizPicked) {
                          if (isRight) cls = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                          else if (chosen) cls = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                          else cls = 'bg-[var(--canvas)] border-[var(--border-subtle)] opacity-55';
                        }
                        return (
                          <button
                            key={opt.hanzi}
                            disabled={Boolean(quizPicked)}
                            onClick={() => {
                              setQuizPicked(opt.hanzi);
                              triggerAnswerReaction(isRight ? 'correct' : 'wrong');
                              if (isRight) {
                                setQuizScore((s) => s + 1);
                                if (!masteredSet.has(cur.word.id)) onToggleMastered(cur.word.id);
                              }
                            }}
                            className={`p-3.5 rounded-[13px] border text-left cursor-pointer disabled:cursor-default ${cls}`}
                          >
                            {quizKind === 'zh2vi' ? (
                              <span className="text-[13.5px] font-medium leading-snug block">
                                {opt.meaningVi}
                              </span>
                            ) : (
                              <div>
                                <div className="font-serif font-bold text-[20px]">{opt.hanzi}</div>
                                {quizPicked && (
                                  <div className="text-[12px] opacity-85 mt-0.5">{opt.pinyin}</div>
                                )}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {quizPicked && (
                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[var(--border-subtle)]">
                        <div className={`text-[13px] font-semibold flex items-center gap-1.5 ${isCorrectPick ? 'text-[var(--correct)]' : 'text-[var(--wrong)]'}`}>
                          {isCorrectPick ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          <span>
                            {isCorrectPick
                              ? `Chính xác! ${cur.word.hanzi} (${cur.word.pinyin})`
                              : `Đáp án đúng: ${cur.word.hanzi} (${cur.word.pinyin}) — ${cur.word.meaningVi}`}
                          </span>
                        </div>
                        <button
                          onClick={() => {
                            if (quizIdx + 1 >= quizQs.length) {
                              setQuizDone(true);
                              if (cuteEffects && (quizScore + (isCorrectPick ? 0 : 0)) / quizQs.length >= 0.7) {
                                triggerBlossomShower(26);
                              }
                            } else {
                              const nextIdx = quizIdx + 1;
                              setQuizIdx(nextIdx);
                              setQuizPicked(null);
                              if (quizKind === 'listen') {
                                speakChinese(quizQs[nextIdx].word.hanzi);
                              }
                            }
                          }}
                          className="h-10 px-5 rounded-[11px] bg-[var(--sakura)] text-white text-[13px] font-semibold shrink-0 cursor-pointer"
                        >
                          {quizIdx + 1 >= quizQs.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : null}
          </div>
        )}
      </div>
    );
  }

  // ==================== TEXTBOOK UNIT DETAIL (Tập 1 / Tập 2) ====================
  if (activeUnit) {
    const unitCorrect = activeUnit.exercises.filter(
      (ex) => ex.answer && unitAnswers[ex.id]?.toUpperCase() === ex.answer.toUpperCase()
    ).length;
    const unitGradable = activeUnit.exercises.filter((ex) => Boolean(ex.answer)).length;

    return (
      <div className="space-y-5">
        <div className="sakura-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => {
                setActiveUnit(null);
                setLessonMode('study');
                setUnitAnswers({});
                setUnitSubmitted(false);
                setSearch('');
                setUnitPartFilter(0);
              }}
              className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="font-bold text-[16px] sm:text-[18px] text-[var(--ink-primary)] truncate">
                {activeUnit.title}
              </h2>
              <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                {activeUnit.words.length} từ vựng bóc tách · {activeUnit.exercises.length} câu bài tập chuẩn sách
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setPdfOverlay({ bookId: activeUnit.bookId, page: activeUnit.pageStart })}
              className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-[var(--sakura)]" />
              <span>Xem sách gốc (Tr. {activeUnit.pageStart})</span>
            </button>
            <div className="inline-flex p-1 rounded-[12px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] flex-wrap">
              <button
                onClick={() => setLessonMode('study')}
                className={`px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold cursor-pointer ${
                  lessonMode === 'study'
                    ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Từ vựng ({activeUnit.words.length})
              </button>
              <button
                onClick={() => setLessonMode('flashcards')}
                className={`px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                  lessonMode === 'flashcards'
                    ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Flashcard</span>
              </button>
              <button
                onClick={() => setLessonMode('practice')}
                className={`px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold cursor-pointer ${
                  lessonMode === 'practice'
                    ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                    : 'text-[var(--ink-secondary)]'
                }`}
              >
                Bài tập ({activeUnit.exercises.length})
              </button>
            </div>
          </div>
        </div>

        {lessonMode === 'flashcards' ? (() => {
          const partOptions =
            activeUnit.words.length > 20
              ? [
                  { value: 0 as const, label: `Tất cả (${activeUnit.words.length})` },
                  { value: 1 as const, label: 'Phần 1 · 20 từ đầu' },
                  { value: 2 as const, label: 'Phần 2 · 20 từ giữa' },
                  ...(activeUnit.words.length > 40
                    ? [{ value: 3 as const, label: `Phần 3 · ${activeUnit.words.length - 40} từ cuối` }]
                    : []),
                ]
              : undefined;

          const partSliced =
            unitPartFilter === 0
              ? activeUnit.words
              : activeUnit.words.slice((unitPartFilter - 1) * 20, unitPartFilter * 20);

          const deckWords = partSliced.map((w) => ({
            id: `${activeUnit.id}-w${w.no}`,
            orderNo: w.no,
            hanzi: w.hanzi,
            pinyin: w.pinyin,
            pos: w.pos,
            meaningVi: w.meaningVi || w.meaning,
            meaningEn: w.meaningEn,
            collocations: w.collocationList,
            examples: w.examples,
            synonyms: w.synonyms,
            antonyms: w.antonyms,
          }));

          return (
            <>
              <LessonFlashcardDeck
                lessonKey={activeUnit.id}
                lessonTitle={activeUnit.title}
                words={deckWords}
                showPinyin={showPinyin}
                cuteEffects={cuteEffects}
                masteredSet={masteredSet}
                savedCardId={savedCardId}
                wordNotes={wordNotes}
                partOptions={partOptions}
                activePart={unitPartFilter}
                onChangePart={setUnitPartFilter}
                onTogglePinyin={onTogglePinyin}
                onToggleMastered={onToggleMastered}
                onSaveNote={onSaveWordNote}
                onOpenWritingPad={(w) =>
                  setWritingWord({ hanzi: w.hanzi, pinyin: w.pinyin, meaningVi: w.meaningVi })
                }
                onSaveFlashcard={async (w) => {
                  await onCreateFlashcard({
                    hanzi: w.hanzi,
                    pinyin: w.pinyin,
                    meaningVi: w.meaningVi,
                    exampleZh: w.examples?.[0]?.zh || '',
                    exampleVi: w.examples?.[0]?.vi || '',
                    deck: activeUnit.title,
                  });
                  setSavedCardId(w.id);
                  window.setTimeout(() => setSavedCardId(null), 1600);
                }}
              />
              {writingWord && (
                <WritingPadModal
                  hanzi={writingWord.hanzi}
                  pinyin={writingWord.pinyin}
                  meaningVi={writingWord.meaningVi}
                  onClose={() => setWritingWord(null)}
                />
              )}
            </>
          );
        })() : lessonMode === 'study' ? (() => {
          const partSliced =
            unitPartFilter === 0 || search.trim()
              ? activeUnit.words
              : activeUnit.words.slice((unitPartFilter - 1) * 20, unitPartFilter * 20);

          const filteredUnitWords = partSliced.filter((w) => {
            if (!search.trim()) return true;
            const q = search.toLowerCase();
            return (
              w.hanzi.includes(q) ||
              (w.pinyin || '').toLowerCase().includes(q) ||
              (w.meaningVi || w.meaning || '').toLowerCase().includes(q) ||
              (w.meaningEn || '').toLowerCase().includes(q)
            );
          });

          const renderUnitWordCard = (w: (typeof activeUnit.words)[number]) => {
            const wid = `${activeUnit.id}-w${w.no}`;
            const viMeaning = w.meaningVi || w.meaning;
            return (
              <RichVocabCard
                key={wid}
                word={{
                  id: wid,
                  orderNo: w.no,
                  hanzi: w.hanzi,
                  pinyin: w.pinyin,
                  pos: w.pos,
                  meaningVi: viMeaning,
                  meaningEn: w.meaningEn,
                  collocations: w.collocationList,
                  examples: w.examples,
                  synonyms: w.synonyms,
                  antonyms: w.antonyms,
                }}
                isMastered={masteredSet.has(wid)}
                savedFlashcard={savedCardId === wid}
                noteText={wordNotes[wid] || ''}
                onToggleMastered={() => onToggleMastered(wid)}
                onSaveNote={(txt) => onSaveWordNote(wid, txt)}
                onOpenWritingPad={() =>
                  setWritingWord({ hanzi: w.hanzi, pinyin: w.pinyin, meaningVi: viMeaning })
                }
                onSaveFlashcard={async () => {
                  await onCreateFlashcard({
                    hanzi: w.hanzi,
                    pinyin: w.pinyin,
                    meaningVi: viMeaning,
                    exampleZh: w.examples?.[0]?.zh || w.collocations,
                    exampleVi: w.examples?.[0]?.vi || '',
                    deck: activeUnit.title,
                  });
                  setSavedCardId(wid);
                  window.setTimeout(() => setSavedCardId(null), 1600);
                }}
              />
            );
          };

          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2.5 max-w-4xl mx-auto">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Tìm nhanh chữ Hán, Pinyin, nghĩa Việt hoặc tiếng Anh..."
                    className="sakura-input w-full h-10 pl-10 pr-4 text-[13.5px]"
                  />
                </div>
                <button
                  onClick={() => setLessonMode('flashcards')}
                  className="h-10 px-4 rounded-[11px] bg-[var(--surface-blush)] hover:bg-[var(--sakura)] hover:text-white text-[var(--sakura)] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>Học Flashcard (có xáo trộn)</span>
                </button>
              </div>

              {/* Part 1 / Part 2 / Part 3 quick filter matching the 3 textbook sections */}
              {activeUnit.words.length > 20 && !search.trim() && (
                <div className="flex flex-wrap items-center gap-2 max-w-4xl mx-auto">
                  {[
                    { p: 0 as const, label: `Tất cả (${activeUnit.words.length})` },
                    { p: 1 as const, label: 'Phần 1 · 20 từ đầu' },
                    { p: 2 as const, label: 'Phần 2 · 20 từ giữa' },
                    { p: 3 as const, label: `Phần 3 · ${Math.max(activeUnit.words.length - 40, 0)} từ cuối` },
                  ]
                    .filter((item) => item.p !== 3 || activeUnit.words.length > 40)
                    .map((item) => (
                      <button
                        key={item.p}
                        onClick={() => setUnitPartFilter(item.p)}
                        className={`h-8 px-3 rounded-full text-[12px] font-semibold cursor-pointer ${
                          unitPartFilter === item.p
                            ? 'bg-[var(--sakura)] text-white'
                            : 'bg-[var(--surface)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:text-[var(--sakura)]'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                </div>
              )}

              <div className="max-w-4xl mx-auto space-y-4">
                {filteredUnitWords.map((w) => renderUnitWordCard(w))}
              </div>

              {writingWord && (
                <WritingPadModal
                  hanzi={writingWord.hanzi}
                  pinyin={writingWord.pinyin}
                  meaningVi={writingWord.meaningVi}
                  onClose={() => setWritingWord(null)}
                />
              )}
            </div>
          );
        })() : (
          /* Interactive Unit Quick Practice (速练) with instant grading & reaction GIFs */
          <div className="space-y-4">
            {(() => {
              const answeredCount = activeUnit.exercises.filter((ex) => Boolean(unitAnswers[ex.id])).length;
              const allDone = unitGradable > 0 && answeredCount >= unitGradable;
              return (
                <div className="sakura-card p-4 bg-[var(--surface)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {(unitSubmitted || allDone) && cuteEffects && <MochiMascot mood="celebrate" size="sm" />}
                    <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] tabular-nums">
                      Đã trả lời <span className="text-[var(--sakura)]">{answeredCount}</span> / {activeUnit.exercises.length} câu
                      {answeredCount > 0 && unitGradable > 0 && (
                        <>
                          {' · '}
                          <span className="text-[var(--correct)]">Đúng {unitCorrect} câu</span>
                        </>
                      )}
                    </div>
                  </div>
                  {answeredCount > 0 && (
                    <button
                      onClick={() => {
                        setUnitAnswers({});
                        setUnitSubmitted(false);
                      }}
                      className="h-9 px-3.5 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Làm lại bài</span>
                    </button>
                  )}
                </div>
              );
            })()}

            <div className="space-y-3.5">
              {activeUnit.exercises.map((ex, idx) => {
                const ua = unitAnswers[ex.id] || '';
                const hasAnswered = Boolean(ua);
                const revealed = (hasAnswered && Boolean(ex.answer)) || unitSubmitted;
                const typeLabel =
                  ex.type === 'wordbank'
                    ? '选词填空 · Chọn từ điền câu'
                    : ex.type === 'position'
                    ? '选择位置 · Chọn vị trí A/B/C/D trong câu'
                    : '完成句子 · Hoàn thành câu';
                return (
                  <div key={ex.id} className="sakura-card p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)]">
                        Câu {idx + 1} · {typeLabel}
                      </span>
                      {ex.targetWord && (
                        <span className="hanzi text-[14px] font-bold px-2.5 py-0.5 rounded-[8px] bg-[var(--surface-tinted)] text-[var(--sakura)]">
                          Từ cần điền: {ex.targetWord}
                        </span>
                      )}
                    </div>

                    <p className="hanzi text-[15.5px] text-[var(--ink-primary)]">{ex.prompt}</p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {Object.entries(ex.options).map(([letter, text]) => {
                        const selected = ua === letter;
                        const isRight = ex.answer?.toUpperCase() === letter.toUpperCase();
                        let style =
                          'bg-[var(--canvas)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                        if (selected) style = 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]';
                        if (revealed && ex.answer) {
                          if (isRight) style = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                          else if (selected) style = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                          else style = 'bg-[var(--canvas)] border-[var(--border-subtle)] opacity-60';
                        }
                        return (
                          <button
                            key={letter}
                            disabled={hasAnswered && Boolean(ex.answer)}
                            onClick={() => {
                              if (hasAnswered && ex.answer) return;
                              setUnitAnswers((prev) => ({ ...prev, [ex.id]: letter }));
                              if (ex.answer) {
                                triggerAnswerReaction(isRight ? 'correct' : 'wrong');
                              }
                            }}
                            className={`px-3 py-2.5 rounded-[11px] border text-left text-[13.5px] flex items-center gap-2 cursor-pointer disabled:cursor-default ${style}`}
                          >
                            <span className="font-bold shrink-0">{letter}.</span>
                            <span className="hanzi">{text}</span>
                          </button>
                        );
                      })}
                    </div>

                    {revealed && ex.explanation && (
                      <div
                        className={`text-[12.5px] rounded-[10px] px-3 py-2 flex items-start gap-2 ${
                          ex.answer && ua.toUpperCase() === ex.answer.toUpperCase()
                            ? 'bg-[var(--correct-bg)] text-[var(--correct)]'
                            : hasAnswered && ex.answer
                            ? 'bg-[var(--wrong-bg)] text-[var(--wrong)]'
                            : 'bg-[var(--surface-tinted)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {hasAnswered && ex.answer && (
                          ua.toUpperCase() === ex.answer.toUpperCase() ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          )
                        )}
                        <span className="text-[var(--ink-primary)]">
                          <strong>Giải thích:</strong> {ex.explanation}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== MAIN VOCAB HUB ====================
  const tap1Count = unitIndex.filter((u) => u.bookId === 'hsk79-tap1').length;
  const tap2Count = unitIndex.filter((u) => u.bookId === 'hsk79-tap2').length;
  const filteredUnits = unitIndex.filter((u) => {
    if (u.bookId !== unitBookFilter) return false;
    const q = globalQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.title.toLowerCase().includes(q) ||
      u.wordRange.toLowerCase().includes(q) ||
      String(u.unitNumber) === q ||
      `unit ${u.unitNumber}` === q
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[var(--ink-primary)]">
            Từ Vựng HSK 7–9 · 词汇与速练
          </h1>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
            Trọn bộ 5.636 từ giáo trình Tập 1–2 ({unitIndex.length} Unit) & 364 từ ăn điểm, kèm ví dụ, đồng nghĩa, trái nghĩa và bài tập luyện.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-[13px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] self-start shrink-0 overflow-x-auto max-w-full">
          <button
            onClick={() => setSourceTab('topics')}
            className={`px-3 py-2 rounded-[10px] text-[12.5px] font-semibold whitespace-nowrap cursor-pointer ${
              sourceTab === 'topics'
                ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            Từ ăn điểm ({topics.length} bài)
          </button>
          <button
            onClick={() => setSourceTab('units')}
            className={`px-3 py-2 rounded-[10px] text-[12.5px] font-semibold whitespace-nowrap cursor-pointer ${
              sourceTab === 'units'
                ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            Giáo trình Tập 1–2 ({unitIndex.length} Unit)
          </button>
          <button
            onClick={() => setSourceTab('srs')}
            className={`px-3 py-2 rounded-[10px] text-[12.5px] font-semibold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
              sourceTab === 'srs'
                ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Thẻ SRS ({flashcards.length})</span>
          </button>
        </div>
      </div>

      {sourceTab === 'srs' ? (
        <FlashcardsView
          embedded
          cards={flashcards}
          showPinyin={showPinyin}
          cuteEffects={cuteEffects}
          onTogglePinyin={onTogglePinyin}
          onReviewCard={onReviewCard}
          onAddCard={onCreateFlashcard}
          onDeleteCard={onDeleteCard}
        />
      ) : sourceTab === 'topics' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {topics.map((topic, idx) => {
            const doneCount = topic.words.filter((w) => masteredSet.has(w.id)).length;
            const pct = Math.round((doneCount / Math.max(topic.words.length, 1)) * 100);
            return (
              <div key={topic.id} className="sakura-card-lift p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[11px] font-bold">
                      Bài {idx + 1} · {topic.words.length} từ
                    </span>
                    <span className="text-[11.5px] font-semibold text-[var(--ink-muted)] tabular-nums">
                      {pct}%
                    </span>
                  </div>
                  <h2 className="font-serif font-bold text-[18px] text-[var(--ink-primary)] leading-snug">
                    {topic.titleZh}
                  </h2>
                  <p className="text-[13px] text-[var(--ink-secondary)]">{topic.titleVi}</p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {topic.words.slice(0, 4).map((w) => (
                      <span
                        key={w.id}
                        className="hanzi text-[12px] px-2 py-0.5 rounded-[7px] bg-[var(--surface-tinted)] text-[var(--ink-secondary)]"
                      >
                        {w.hanzi}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="h-1.5 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
                    <div className="h-full bg-[var(--sakura)] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => {
                        setSelectedTopicId(topic.id);
                        setLessonMode('study');
                      }}
                      className="h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--ink-primary)] text-[12px] font-semibold cursor-pointer"
                    >
                      Học từ
                    </button>
                    <button
                      onClick={() => {
                        setSelectedTopicId(topic.id);
                        setLessonMode('flashcards');
                      }}
                      className="h-9 rounded-[10px] bg-[var(--surface-blush)] hover:opacity-90 text-[var(--sakura)] text-[12px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Flashcard</span>
                    </button>
                    <button
                      onClick={() => {
                        setSelectedTopicId(topic.id);
                        startTopicQuiz(topic, 'zh2vi');
                      }}
                      className="h-9 rounded-[10px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      Bài tập
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'hsk79-tap1' as const, label: `Tập 1 (上) · Unit 1–47 (${tap1Count} Unit)` },
                { id: 'hsk79-tap2' as const, label: `Tập 2 (下) · Unit 48–94 (${tap2Count} Unit)` },
              ].map((b) => (
                <button
                  key={b.id}
                  onClick={() => setUnitBookFilter(b.id)}
                  className={`h-9 px-3.5 rounded-[11px] text-[12.5px] font-semibold cursor-pointer ${
                    unitBookFilter === b.id
                      ? 'bg-[var(--sakura)] text-white'
                      : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setPdfOverlay({ bookId: unitBookFilter, page: 1 })}
              className="h-9 px-3.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12.5px] font-semibold text-[var(--sakura)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Mở toàn bộ PDF gốc</span>
            </button>
          </div>

          {/* Global quick search across all 5,636 words or Unit numbers */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalQuery}
                onChange={(e) => handleGlobalSearchChange(e.target.value)}
                placeholder="Tra nhanh bất kỳ từ nào trong 5.636 từ (chữ Hán, Pinyin, nghĩa Việt) hoặc nhập số Unit..."
                className="sakura-input w-full h-10 pl-10 pr-4 text-[13.5px]"
              />
            </div>

            {globalQuery.trim() && (
              <div className="sakura-card p-3 space-y-2">
                <div className="text-[11.5px] font-semibold text-[var(--ink-muted)] flex items-center justify-between">
                  <span>
                    {loadingSearch
                      ? 'Đang tải mục lục tra nhanh 5.636 từ…'
                      : `Kết quả tra cứu nhanh (${globalHits.length}${globalHits.length === 12 ? '+' : ''} từ)`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGlobalQuery('')}
                    className="text-[var(--sakura)] hover:underline cursor-pointer"
                  >
                    Xóa tìm kiếm
                  </button>
                </div>
                {globalHits.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {globalHits.map((hit) => {
                      const targetUnit = unitIndex.find((u) => u.unitNumber === hit.u);
                      return (
                        <button
                          key={hit.n}
                          type="button"
                          onClick={() => {
                            if (targetUnit) {
                              setGlobalQuery('');
                              openUnit(targetUnit, 'study', hit.h);
                            }
                          }}
                          className="p-2.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="hanzi font-bold text-[15px] text-[var(--ink-primary)]">
                                {hit.h}
                              </span>
                              <span className="text-[12px] text-[var(--correct)] truncate">{hit.p}</span>
                            </div>
                            <div className="text-[12px] text-[var(--ink-secondary)] truncate">{hit.v}</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-[7px] bg-[var(--surface)] text-[11px] font-bold text-[var(--sakura)] shrink-0 tabular-nums">
                            U{hit.u}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : !loadingSearch ? (
                  <div className="text-[12.5px] text-[var(--ink-muted)] py-1">
                    Không thấy từ trùng khớp — thử gõ chữ Hán, Pinyin không dấu hoặc số Unit (1–94).
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUnits.map((unit) => {
              const isLoading = loadingUnitId === unit.id;
              return (
                <div key={unit.id} className="sakura-card-lift p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[11px] font-bold">
                        {unit.wordCount} từ · {unit.exerciseCount} bài tập
                      </span>
                      <span className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                        Tr. {unit.pageStart}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-bold text-[16px] text-[var(--ink-primary)]">{unit.title}</h3>
                      <div className="hanzi text-[12.5px] text-[var(--sakura)] font-medium mt-0.5">
                        {unit.wordRange}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {unit.previewWords.slice(0, 6).map((w, i) => (
                        <span
                          key={i}
                          className="hanzi text-[12px] px-2 py-0.5 rounded-[7px] bg-[var(--surface-tinted)] text-[var(--ink-secondary)]"
                        >
                          {w}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      disabled={isLoading}
                      onClick={() => openUnit(unit, 'study')}
                      className="h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--ink-primary)] text-[12px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                      <span>Học từ</span>
                    </button>
                    <button
                      disabled={isLoading}
                      onClick={() => openUnit(unit, 'flashcards')}
                      className="h-9 rounded-[10px] bg-[var(--surface-blush)] hover:opacity-90 text-[var(--sakura)] text-[12px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Flashcard</span>
                    </button>
                    <button
                      disabled={isLoading}
                      onClick={() => openUnit(unit, 'practice')}
                      className="h-9 rounded-[10px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-60"
                    >
                      Bài tập
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
