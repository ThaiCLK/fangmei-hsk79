import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  Shuffle,
  ListOrdered,
  RotateCcw,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  Check,
  RefreshCw,
  Filter,
  Sparkles,
} from 'lucide-react';
import { RichVocabCard, type RichWordData } from './RichVocabCard';
import { MochiMascot } from './MochiMascot';
import { triggerBlossomShower } from './BlossomFX';
import { speakChinese } from '../utils/study';

interface LessonFlashcardDeckProps {
  lessonKey: string;
  lessonTitle: string;
  words: RichWordData[];
  showPinyin: boolean;
  cuteEffects: boolean;
  masteredSet: Set<string>;
  savedCardId: string | null;
  wordNotes: Record<string, string>;
  onTogglePinyin: () => void;
  onToggleMastered: (id: string) => void;
  onSaveNote: (wordId: string, text: string) => void;
  onOpenWritingPad: (word: RichWordData) => void;
  onSaveFlashcard: (word: RichWordData) => Promise<void>;
  partOptions?: { value: 0 | 1 | 2 | 3; label: string }[];
  activePart?: 0 | 1 | 2 | 3;
  onChangePart?: (p: 0 | 1 | 2 | 3) => void;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const LessonFlashcardDeck: React.FC<LessonFlashcardDeckProps> = ({
  lessonKey,
  lessonTitle,
  words,
  showPinyin,
  cuteEffects,
  masteredSet,
  savedCardId,
  wordNotes,
  onTogglePinyin,
  onToggleMastered,
  onSaveNote,
  onOpenWritingPad,
  onSaveFlashcard,
  partOptions,
  activePart = 0,
  onChangePart,
}) => {
  const [shuffled, setShuffled] = useState(false);
  const [unmasteredOnly, setUnmasteredOnly] = useState(false);
  const [queue, setQueue] = useState<RichWordData[]>(words);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [wiggling, setWiggling] = useState(false);
  const [knownInSession, setKnownInSession] = useState(0);
  const [requeuedInSession, setRequeuedInSession] = useState(0);

  const baseWords = useMemo(() => {
    if (!unmasteredOnly) return words;
    return words.filter((w) => !masteredSet.has(w.id));
  }, [words, unmasteredOnly, masteredSet]);

  const rebuildQueue = useCallback(
    (source: RichWordData[], shouldShuffle: boolean) => {
      const next = shouldShuffle ? shuffleArray(source) : [...source];
      setQueue(next);
      setIdx(0);
      setFlipped(false);
      setCompleted(false);
      setKnownInSession(0);
      setRequeuedInSession(0);
    },
    []
  );

  // Rebuild deck whenever lesson, part filter, or word list changes
  useEffect(() => {
    rebuildQueue(baseWords, shuffled);
    // Intentionally exclude masteredSet toggling mid-session from resetting current deck
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonKey, activePart, unmasteredOnly, words.length]);

  const currentCard = queue[idx] ?? null;
  const totalCount = queue.length;
  const pct = totalCount > 0 ? Math.round(((completed ? totalCount : idx) / totalCount) * 100) : 0;

  const handleToggleShuffle = () => {
    const nextShuffled = !shuffled;
    setShuffled(nextShuffled);
    rebuildQueue(baseWords, nextShuffled);
  };

  const handleReshuffle = () => {
    setShuffled(true);
    rebuildQueue(baseWords, true);
  };

  const goNext = useCallback(() => {
    if (idx + 1 >= queue.length) {
      setCompleted(true);
      if (cuteEffects) triggerBlossomShower(28);
    } else {
      setIdx((i) => i + 1);
      setFlipped(false);
    }
  }, [idx, queue.length, cuteEffects]);

  const goPrev = useCallback(() => {
    if (idx > 0) {
      setIdx((i) => i - 1);
      setFlipped(false);
    }
  }, [idx]);

  const handleMarkAgain = useCallback(() => {
    if (!currentCard) return;
    if (masteredSet.has(currentCard.id)) {
      onToggleMastered(currentCard.id);
    }
    setWiggling(true);
    window.setTimeout(() => setWiggling(false), 380);
    setRequeuedInSession((c) => c + 1);
    // Append a copy of this card to the end of the session queue so user reviews it again
    setQueue((prev) => [...prev, currentCard]);
    setIdx((i) => i + 1);
    setFlipped(false);
  }, [currentCard, masteredSet, onToggleMastered]);

  const handleMarkKnown = useCallback(() => {
    if (!currentCard) return;
    if (!masteredSet.has(currentCard.id)) {
      onToggleMastered(currentCard.id);
    }
    setKnownInSession((c) => c + 1);
    if (cuteEffects && idx + 1 < queue.length) {
      triggerBlossomShower(6);
    }
    goNext();
  }, [currentCard, masteredSet, onToggleMastered, cuteEffects, idx, queue.length, goNext]);

  // Keyboard shortcuts on desktop: Space to flip, arrows to move, 1/2 to rate, S to shuffle
  useEffect(() => {
    if (completed || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (flipped && e.key === '1') {
        e.preventDefault();
        handleMarkAgain();
      } else if (flipped && e.key === '2') {
        e.preventDefault();
        handleMarkKnown();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [completed, currentCard, flipped, goNext, goPrev, handleMarkAgain, handleMarkKnown]);

  const unmasteredCount = useMemo(
    () => words.filter((w) => !masteredSet.has(w.id)).length,
    [words, masteredSet]
  );

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Control Toolbar */}
      <div className="sakura-card p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Shuffle & Order Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleShuffle}
              className={`h-9 px-3.5 rounded-[10px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                shuffled
                  ? 'bg-[var(--sakura)] text-white shadow-[var(--shadow-card)]'
                  : 'bg-[var(--surface-tinted)] text-[var(--ink-primary)] hover:bg-[var(--surface-blush)]'
              }`}
            >
              {shuffled ? <Shuffle className="w-3.5 h-3.5" /> : <ListOrdered className="w-3.5 h-3.5 text-[var(--sakura)]" />}
              <span>{shuffled ? 'Đang xáo trộn' : 'Theo thứ tự'}</span>
            </button>

            {shuffled && (
              <button
                type="button"
                onClick={handleReshuffle}
                title="Xáo trộn lại thứ tự mới"
                className="h-9 px-3 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Xáo lại</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setUnmasteredOnly((v) => !v)}
              className={`h-9 px-3 rounded-[10px] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                unmasteredOnly
                  ? 'bg-[var(--review-bg)] text-[var(--review)] border border-[var(--review)]/30'
                  : 'bg-[var(--surface-tinted)] text-[var(--ink-secondary)] hover:text-[var(--sakura)]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Chưa nhớ ({unmasteredCount})</span>
            </button>
          </div>

          {/* Show/Hide Pinyin toggle */}
          <button
            type="button"
            onClick={onTogglePinyin}
            className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--sakura)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {showPinyin ? <Eye className="w-3.5 h-3.5 text-[var(--sakura)]" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showPinyin ? 'Hiện Pinyin' : 'Ẩn Pinyin'}</span>
          </button>
        </div>

        {/* Optional Part 1 / 2 / 3 Filter for 60-word textbook units */}
        {partOptions && partOptions.length > 0 && onChangePart && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[var(--border-subtle)]/70">
            {partOptions.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => onChangePart(item.value)}
                className={`h-7 px-3 rounded-full text-[11.5px] font-semibold cursor-pointer ${
                  activePart === item.value
                    ? 'bg-[var(--sakura)] text-white'
                    : 'bg-[var(--canvas)] text-[var(--ink-secondary)] border border-[var(--border-subtle)] hover:text-[var(--sakura)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        {/* Progress Bar */}
        {totalCount > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
              <span>
                Thẻ <strong className="text-[var(--ink-primary)]">{Math.min(idx + 1, totalCount)}</strong> / {totalCount}
                {shuffled ? ' · Đã xáo trộn' : ''}
              </span>
              <span className="flex items-center gap-3">
                <span className="text-[var(--correct)] font-semibold">Đã nhớ: {knownInSession}</span>
                {requeuedInSession > 0 && (
                  <span className="text-[var(--review)] font-semibold">Ôn lại: {requeuedInSession}</span>
                )}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--sakura)] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Empty state if filtering unmasteredOnly and all words are mastered */}
      {totalCount === 0 ? (
        <div className="sakura-card p-8 sm:p-10 text-center space-y-3">
          {cuteEffects && (
            <div className="flex justify-center">
              <MochiMascot mood="celebrate" size="lg" />
            </div>
          )}
          <h3 className="text-[18px] font-bold text-[var(--ink-primary)]">
            Bạn đã đánh dấu nhớ hết các từ trong phần này rồi!
          </h3>
          <p className="text-[13.5px] text-[var(--ink-secondary)]">
            Chuyển về xem toàn bộ để ôn tập lại hoặc xáo trộn ngẫu nhiên để kiểm tra độ chắc chắn nhé.
          </p>
          <button
            type="button"
            onClick={() => setUnmasteredOnly(false)}
            className="h-10 px-5 rounded-[11px] bg-[var(--sakura)] text-white text-[13px] font-semibold cursor-pointer"
          >
            Ôn lại toàn bộ ({words.length} từ)
          </button>
        </div>
      ) : completed ? (
        /* Session Completed Screen */
        <div className="sakura-card p-8 sm:p-10 text-center space-y-4">
          {cuteEffects && (
            <div className="flex justify-center">
              <MochiMascot mood="celebrate" size="lg" />
            </div>
          )}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--correct-bg)] text-[var(--correct)] text-[12px] font-bold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hoàn thành lượt Flashcard!</span>
          </div>
          <h3 className="text-[20px] font-bold text-[var(--ink-primary)]">{lessonTitle}</h3>
          <p className="text-[13.5px] text-[var(--ink-secondary)] max-w-md mx-auto">
            Bạn vừa hoàn thành <strong>{totalCount} thẻ</strong> (đánh dấu nhớ <strong>{knownInSession}</strong> từ
            {requeuedInSession > 0 ? `, ôn lại ${requeuedInSession} lượt` : ''}). Xáo trộn lại thêm một lượt nữa sẽ nhớ cực sâu!
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleReshuffle}
              className="h-10 px-5 rounded-[11px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>Xáo trộn học lại</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShuffled(false);
                rebuildQueue(baseWords, false);
              }}
              className="h-10 px-5 rounded-[11px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--ink-primary)] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-[var(--sakura)]" />
              <span>Học lại theo thứ tự</span>
            </button>
          </div>
        </div>
      ) : currentCard ? (
        /* Active Flashcard */
        <div className={`space-y-3.5 ${wiggling ? 'animate-shake' : ''}`}>
          {!flipped ? (
            /* FRONT FACE */
            <div
              onClick={() => setFlipped(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFlipped(true);
                }
              }}
              className="sakura-card-lift min-h-[310px] sm:min-h-[340px] p-7 sm:p-10 flex flex-col items-center justify-center text-center cursor-pointer relative select-none"
            >
              <div className="absolute top-4 left-4 flex items-center gap-1.5">
                {currentCard.orderNo !== undefined && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-tinted)] text-[var(--ink-muted)] text-[11.5px] font-semibold tabular-nums">
                    #{String(currentCard.orderNo).padStart(2, '0')}
                  </span>
                )}
                {masteredSet.has(currentCard.id) && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--correct-bg)] text-[var(--correct)] text-[11px] font-bold inline-flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Đã nhớ
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speakChinese(currentCard.hanzi);
                }}
                aria-label={`Phát âm ${currentCard.hanzi}`}
                title="Nghe phát âm"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
              >
                <Volume2 className="w-5 h-5" />
              </button>

              {currentCard.pos && (
                <span className="px-3 py-0.5 rounded-full bg-[var(--review-bg)] text-[var(--review)] text-[12px] font-semibold mb-4">
                  {currentCard.pos}
                </span>
              )}

              <div className="font-serif font-bold text-[46px] sm:text-[58px] text-[var(--ink-primary)] leading-tight tracking-wide">
                {currentCard.hanzi}
              </div>

              {showPinyin && currentCard.pinyin ? (
                <div className="text-[17px] sm:text-[19px] text-[var(--correct)] font-medium mt-3">
                  {currentCard.pinyin}
                </div>
              ) : (
                <div className="text-[12.5px] text-[var(--ink-muted)] mt-3 italic">
                  (Pinyin đang ẩn — bấm loa để nghe hoặc chạm thẻ để lật)
                </div>
              )}

              <div className="mt-8 text-[12.5px] text-[var(--ink-muted)] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--surface-tinted)]/80">
                <RotateCcw className="w-3.5 h-3.5 text-[var(--sakura)]" />
                <span>Chạm thẻ (hoặc Space) để lật xem nghĩa, cụm dùng, ví dụ & đồng nghĩa</span>
              </div>
            </div>
          ) : (
            /* BACK FACE — Full Gold-Standard RichVocabCard */
            <RichVocabCard
              key={`${currentCard.id}-${idx}`}
              word={currentCard}
              isMastered={masteredSet.has(currentCard.id)}
              savedFlashcard={savedCardId === currentCard.id}
              noteText={wordNotes[currentCard.id] || ''}
              onFlipBack={() => setFlipped(false)}
              onToggleMastered={() => onToggleMastered(currentCard.id)}
              onSaveNote={(txt) => onSaveNote(currentCard.id, txt)}
              onOpenWritingPad={() => onOpenWritingPad(currentCard)}
              onSaveFlashcard={() => onSaveFlashcard(currentCard)}
            />
          )}

          {/* Action / Navigation Bar */}
          {!flipped ? (
            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                disabled={idx <= 0}
                onClick={goPrev}
                className="h-11 px-4 rounded-[12px] bg-[var(--surface)] shadow-[var(--shadow-card)] disabled:opacity-40 text-[13px] font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Thẻ trước</span>
              </button>
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="flex-1 h-11 px-5 rounded-[12px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13.5px] font-semibold cursor-pointer shadow-[var(--shadow-card)]"
              >
                Lật thẻ xem đáp án
              </button>
              <button
                type="button"
                onClick={goNext}
                className="h-11 px-4 rounded-[12px] bg-[var(--surface)] shadow-[var(--shadow-card)] text-[13px] font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Bỏ qua</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleMarkAgain}
                className="h-12 px-4 rounded-[12px] bg-[var(--wrong-bg)] hover:opacity-90 border border-[var(--wrong)]/25 text-[var(--wrong)] text-[13px] font-bold flex flex-col items-center justify-center leading-tight cursor-pointer"
              >
                <span>Chưa nhớ (1)</span>
                <span className="text-[11px] font-medium opacity-80">Gặp lại cuối phiên</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                className="h-12 px-4 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--sakura)] text-[var(--ink-primary)] text-[13px] font-semibold flex flex-col items-center justify-center leading-tight cursor-pointer"
              >
                <span>Thẻ tiếp theo →</span>
                <span className="text-[11px] font-normal text-[var(--ink-muted)]">Giữ nguyên trạng thái</span>
              </button>
              <button
                type="button"
                onClick={handleMarkKnown}
                className="h-12 px-4 rounded-[12px] bg-[var(--correct-bg)] hover:opacity-90 border border-[var(--correct)]/30 text-[var(--correct)] text-[13px] font-bold flex flex-col items-center justify-center leading-tight cursor-pointer"
              >
                <span>Đã nhớ ✓ (2)</span>
                <span className="text-[11px] font-medium opacity-80">Lưu tiến độ & qua thẻ</span>
              </button>
            </div>
          )}

          <div className="text-center text-[11.5px] text-[var(--ink-muted)] hidden sm:block">
            Phím tắt PC: <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-tinted)]">Space</kbd> lật thẻ ·{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-tinted)]">←</kbd>{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-tinted)]">→</kbd> chuyển thẻ ·{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-tinted)]">1</kbd> chưa nhớ ·{' '}
            <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface-tinted)]">2</kbd> đã nhớ
          </div>
        </div>
      ) : null}
    </div>
  );
};
