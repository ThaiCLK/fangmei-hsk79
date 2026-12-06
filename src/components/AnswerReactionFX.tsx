import React, { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../utils/study';

export type ReactionKind = 'correct' | 'wrong';

interface ReactionEventDetail {
  kind: ReactionKind;
  caption?: string;
}

const REACTION_EVENT = 'fangmei-answer-reaction';

const CORRECT_CAPTIONS = [
  'Đúng rồi! Mwah 💖',
  'Giỏi quá bé iu ơi ✨',
  'Chuẩn không cần chỉnh 😘',
  'Xuất sắc luôn nè 🌸',
];

const WRONG_CAPTIONS = [
  'Nồ nô, chưa đúng rồi nè 🥺',
  'Ối nhầm xíu rồi, xem lại nha 💪',
  'Suýt đúng thôi, cố lên bé iu 🌸',
];

/** Trigger a cute floating Bubu & Dudu reaction GIF when answering an exercise */
export function triggerAnswerReaction(kind: ReactionKind, caption?: string) {
  window.dispatchEvent(
    new CustomEvent<ReactionEventDetail>(REACTION_EVENT, {
      detail: { kind, caption },
    })
  );
}

interface ActiveReaction {
  id: number;
  kind: ReactionKind;
  caption: string;
  closing: boolean;
}

export const AnswerReactionFX: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [active, setActive] = useState<ActiveReaction | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);
  const seqRef = useRef(0);

  // Preload both lightweight Animated WebP stickers so first trigger has 0ms lag
  useEffect(() => {
    if (!enabled) return;
    const imgOk = new Image();
    imgOk.src = assetUrl('media/mascot/react-correct.webp');
    const imgNo = new Image();
    imgNo.src = assetUrl('media/mascot/react-wrong.webp');
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }

    const onReaction = (ev: Event) => {
      const detail = (ev as CustomEvent<ReactionEventDetail>).detail;
      if (!detail) return;

      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);

      seqRef.current += 1;
      const id = seqRef.current;
      const pool = detail.kind === 'correct' ? CORRECT_CAPTIONS : WRONG_CAPTIONS;
      const caption = detail.caption || pool[id % pool.length];

      setActive({ id, kind: detail.kind, caption, closing: false });

      const visibleMs = detail.kind === 'correct' ? 2300 : 2100;
      closeTimerRef.current = window.setTimeout(() => {
        setActive((prev) => (prev && prev.id === id ? { ...prev, closing: true } : prev));
      }, visibleMs);

      clearTimerRef.current = window.setTimeout(() => {
        setActive((prev) => (prev && prev.id === id ? null : prev));
      }, visibleMs + 280);
    };

    window.addEventListener(REACTION_EVENT, onReaction);
    return () => {
      window.removeEventListener(REACTION_EVENT, onReaction);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    };
  }, [enabled]);

  if (!enabled || !active) return null;

  const isCorrect = active.kind === 'correct';

  return (
    <div
      key={active.id}
      aria-live="polite"
      className={`fixed bottom-24 right-4 sm:bottom-6 sm:right-6 z-50 pointer-events-none select-none transition-all duration-250 ${
        active.closing ? 'opacity-0 translate-y-3 scale-95' : 'reaction-pop-in'
      }`}
    >
      <div
        className={`rounded-[20px] p-2.5 shadow-[var(--shadow-lift)] backdrop-blur-md border flex flex-col items-center gap-1.5 ${
          isCorrect
            ? 'bg-[var(--surface)]/95 border-[var(--correct)]/35'
            : 'bg-[var(--surface)]/95 border-[var(--wrong)]/35'
        }`}
      >
        <div
          className="rounded-[14px] bg-white overflow-hidden ring-1 ring-[var(--border-subtle)] flex items-center justify-center"
          style={isCorrect ? { width: 160, height: 102 } : { width: 108, height: 120 }}
        >
          <img
            src={assetUrl(isCorrect ? 'media/mascot/react-correct.webp' : 'media/mascot/react-wrong.webp')}
            alt={isCorrect ? 'Đáp án đúng' : 'Đáp án sai'}
            width={isCorrect ? 160 : 108}
            height={isCorrect ? 102 : 120}
            className="w-full h-full object-contain block"
          />
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-bold whitespace-nowrap ${
            isCorrect
              ? 'bg-[var(--correct-bg)] text-[var(--correct)]'
              : 'bg-[var(--wrong-bg)] text-[var(--wrong)]'
          }`}
        >
          {active.caption}
        </span>
      </div>
    </div>
  );
};
