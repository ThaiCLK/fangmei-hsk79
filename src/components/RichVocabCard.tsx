import React, { useState } from 'react';
import {
  Volume2,
  Plus,
  Check,
  PenTool,
  StickyNote,
  ChevronRight,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import type {
  VocabAntonym,
  VocabCollocation,
  VocabExample,
  VocabSynonym,
} from '../types';
import { speakChinese } from '../utils/study';

export interface RichWordData {
  id: string;
  orderNo?: number;
  hanzi: string;
  pinyin: string;
  pos?: string;
  meaningVi: string;
  meaningEn?: string;
  polarity?: 'positive' | 'negative';
  collocations?: VocabCollocation[];
  examples?: VocabExample[];
  synonyms?: VocabSynonym[];
  antonyms?: VocabAntonym[];
}

interface RichVocabCardProps {
  word: RichWordData;
  isMastered: boolean;
  savedFlashcard: boolean;
  noteText: string;
  flipMode?: boolean;
  onFlipBack?: () => void;
  onToggleMastered: () => void;
  onSaveFlashcard: () => void;
  onSaveNote: (text: string) => void;
  onOpenWritingPad: () => void;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Seamlessly highlight occurrences of the target Chinese word (including separable verbs like 碍…事) */
function highlightKeyword(sentence: string, keyword: string): React.ReactNode {
  const cleanKey = keyword.replace(/[（）()·/\s…]/g, '');
  if (!cleanKey) return sentence;

  if (sentence.includes(cleanKey)) {
    const parts = sentence.split(cleanKey);
    return parts.map((part, i) => (
      <React.Fragment key={i}>
        {part}
        {i < parts.length - 1 && (
          <span className="font-bold text-[var(--sakura)]">{cleanKey}</span>
        )}
      </React.Fragment>
    ));
  }

  // Handle separable 2-char verbs (离合词) such as 碍事 -> 碍你什么事, 熬夜 -> 熬不了夜
  if (cleanKey.length === 2) {
    const [c1, c2] = [cleanKey[0], cleanKey[1]];
    const rx = new RegExp(`(${escapeRegExp(c1)})([^，。！？；,.!?\\s]{1,5})(${escapeRegExp(c2)})`, 'g');
    if (rx.test(sentence)) {
      rx.lastIndex = 0;
      const nodes: React.ReactNode[] = [];
      let last = 0;
      let match: RegExpExecArray | null;
      let k = 0;
      while ((match = rx.exec(sentence)) !== null) {
        if (match.index > last) {
          nodes.push(<React.Fragment key={`t-${k++}`}>{sentence.slice(last, match.index)}</React.Fragment>);
        }
        nodes.push(
          <span key={`a-${k++}`} className="font-bold text-[var(--sakura)]">
            {match[1]}
          </span>
        );
        nodes.push(<React.Fragment key={`m-${k++}`}>{match[2]}</React.Fragment>);
        nodes.push(
          <span key={`b-${k++}`} className="font-bold text-[var(--sakura)]">
            {match[3]}
          </span>
        );
        last = rx.lastIndex;
      }
      if (last < sentence.length) {
        nodes.push(<React.Fragment key={`e-${k++}`}>{sentence.slice(last)}</React.Fragment>);
      }
      return nodes;
    }
  }

  return sentence;
}

export const RichVocabCard: React.FC<RichVocabCardProps> = ({
  word,
  isMastered,
  savedFlashcard,
  noteText,
  flipMode = false,
  onFlipBack,
  onToggleMastered,
  onSaveFlashcard,
  onSaveNote,
  onOpenWritingPad,
}) => {
  const [openSynSet, setOpenSynSet] = useState<Set<number>>(new Set());
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [draftNote, setDraftNote] = useState(noteText);
  const [flipped, setFlipped] = useState(!flipMode);

  const toggleSynonym = (idx: number) => {
    setOpenSynSet((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  // Compact front card when flipMode is active and card is not yet flipped
  if (flipMode && !flipped) {
    return (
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
        className="sakura-card-lift min-h-[280px] p-8 flex flex-col items-center justify-center text-center cursor-pointer relative select-none"
      >
        {word.orderNo !== undefined && (
          <span className="absolute top-4 left-4 px-2.5 py-0.5 rounded-full bg-[var(--surface-tinted)] text-[var(--ink-muted)] text-[11.5px] font-semibold tabular-nums">
            #{String(word.orderNo).padStart(2, '0')}
          </span>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            speakChinese(word.hanzi);
          }}
          aria-label={`Phát âm ${word.hanzi}`}
          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
        </button>

        {word.pos && (
          <span className="px-2.5 py-0.5 rounded-full bg-[var(--review-bg)] text-[var(--review)] text-[11.5px] font-semibold mb-3">
            {word.pos}
          </span>
        )}
        <div className="font-serif font-bold text-[44px] sm:text-[52px] text-[var(--ink-primary)] leading-tight">
          {word.hanzi}
        </div>
        {word.pinyin && (
          <div className="text-[16.5px] text-[var(--sakura)] font-medium mt-2">{word.pinyin}</div>
        )}
        <div className="mt-7 text-[12.5px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Bấm để mở nghĩa, cụm dùng, ví dụ, đồng nghĩa & trái nghĩa</span>
        </div>
      </div>
    );
  }

  return (
    <article
      className={`sakura-card p-5 sm:p-6 space-y-4 transition-all ${
        isMastered ? 'ring-1 ring-[var(--correct)]/40' : 'border border-[var(--border-subtle)]'
      }`}
    >
      {/* 1. Header: [Chữ Trung] [Phiên âm] [Loại từ] [Loa] + Nghĩa tiếng Việt + Nghĩa tiếng Anh */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="font-serif font-bold text-[28px] sm:text-[32px] leading-none text-[var(--ink-primary)]">
              {word.hanzi}
            </h3>
            {word.pinyin && (
              <span className="text-[15px] sm:text-[15.5px] font-medium text-[var(--correct)]">
                {word.pinyin}
              </span>
            )}
            {word.pos && (
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--review-bg)] text-[var(--review)] text-[12px] font-semibold leading-tight">
                {word.pos}
              </span>
            )}
            {word.polarity === 'negative' && (
              <span className="px-2 py-0.5 rounded-full bg-[var(--wrong-bg)] text-[var(--wrong)] text-[11px] font-semibold">
                Nghĩa tiêu cực
              </span>
            )}
            <button
              type="button"
              onClick={() => speakChinese(word.hanzi)}
              aria-label={`Phát âm ${word.hanzi}`}
              title="Nghe phát âm"
              className="w-8 h-8 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          {/* Nghĩa tiếng Việt */}
          <div className="text-[16.5px] sm:text-[17.5px] font-bold text-[var(--ink-primary)] leading-snug pt-0.5">
            {word.meaningVi}
          </div>

          {/* Nghĩa tiếng Anh */}
          {word.meaningEn && (
            <div className="text-[13px] sm:text-[13.5px] text-[var(--ink-muted)] leading-snug">
              {word.meaningEn}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {word.orderNo !== undefined && (
            <span className="px-2 py-1 rounded-[8px] bg-[var(--surface-tinted)] text-[var(--ink-muted)] text-[11.5px] font-semibold tabular-nums">
              #{String(word.orderNo).padStart(2, '0')}
            </span>
          )}
          <button
            type="button"
            onClick={onToggleMastered}
            className={`h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
              isMastered
                ? 'bg-[var(--correct-bg)] text-[var(--correct)]'
                : 'bg-[var(--surface-tinted)] text-[var(--ink-secondary)] hover:text-[var(--sakura)]'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isMastered ? 'Đã nhớ' : 'Đánh dấu'}</span>
          </button>
        </div>
      </div>

      {/* 2. Cách dùng / Cụm từ hay đi kèm (Collocations) */}
      {word.collocations && word.collocations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {word.collocations.map((col, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => speakChinese(col.zh.replace(/……/g, ''))}
              title="Bấm để nghe cụm từ"
              className="px-3.5 py-1.5 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] border border-[var(--border-subtle)] text-[13.5px] text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer text-left transition-colors"
            >
              <span className="hanzi font-medium">{highlightKeyword(col.zh, word.hanzi)}</span>
              {col.vi && (
                <>
                  <span className="text-[var(--ink-muted)]">·</span>
                  <span className="text-[13px] text-[var(--ink-secondary)]">{col.vi}</span>
                </>
              )}
            </button>
          ))}
        </div>
      )}

      {/* 3. Ví dụ song ngữ (ít nhất 2 ví dụ, có nút loa) */}
      {word.examples && word.examples.length > 0 && (
        <div className="space-y-2.5">
          {word.examples.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-[12px] bg-[var(--canvas)] border border-[var(--border-subtle)] px-4 py-3.5 space-y-1.5"
            >
              <p className="hanzi text-[15.5px] sm:text-[16px] text-[var(--ink-primary)] leading-relaxed">
                {highlightKeyword(ex.zh, word.hanzi)}
                <button
                  type="button"
                  onClick={() => speakChinese(ex.zh)}
                  aria-label="Nghe câu ví dụ"
                  title="Nghe câu ví dụ"
                  className="inline-flex items-center justify-center align-middle ml-2 w-7 h-7 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </p>
              {ex.vi && (
                <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">{ex.vi}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 4. Từ đồng nghĩa (không chỉ gói gọn trong sách, bấm để xem khác nhau ở đâu) */}
      {word.synonyms && word.synonyms.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-[12.5px] font-bold text-[var(--correct)]">
            Đồng nghĩa (cấp thấp hơn & cùng nghĩa)
          </div>
          <div className="space-y-1.5">
            {word.synonyms.map((syn, idx) => {
              const expanded = openSynSet.has(idx);
              return (
                <div
                  key={idx}
                  className="rounded-[11px] bg-[var(--surface-tinted)]/80 border border-[var(--border-subtle)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleSynonym(idx)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--surface-blush)]/60 transition-colors"
                  >
                    <div className="flex items-center gap-2 flex-wrap text-[13.5px]">
                      {expanded ? (
                        <ChevronDown className="w-4 h-4 text-[var(--correct)] shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[var(--correct)] shrink-0" />
                      )}
                      <span className="hanzi font-bold text-[var(--ink-primary)]">{syn.hanzi}</span>
                      {syn.pinyin && (
                        <span className="text-[13px] text-[var(--correct)] font-medium">
                          {syn.pinyin}
                        </span>
                      )}
                      {syn.level && (
                        <span className="px-2 py-0.5 rounded-[6px] bg-[var(--correct-bg)] text-[var(--correct)] text-[11px] font-bold">
                          {syn.level}
                        </span>
                      )}
                      <span className="text-[12.5px] text-[var(--ink-muted)]">· khác nhau ở đâu?</span>
                    </div>
                  </button>
                  {expanded && (
                    <div className="px-4 pb-3.5 pt-2.5 text-[13.5px] text-[var(--ink-secondary)] leading-relaxed border-t border-[var(--border-subtle)]/70 flex items-start justify-between gap-3 bg-[var(--surface)]/55">
                      <p className="flex-1">{syn.diff}</p>
                      <button
                        type="button"
                        onClick={() => speakChinese(syn.hanzi)}
                        aria-label={`Nghe ${syn.hanzi}`}
                        title={`Nghe phát âm ${syn.hanzi}`}
                        className="w-7 h-7 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Từ trái nghĩa */}
      {word.antonyms && word.antonyms.length > 0 && (
        <div className="space-y-2 pt-0.5">
          <div className="text-[12.5px] font-bold text-[var(--correct)]">Trái nghĩa</div>
          <div className="flex flex-wrap gap-2">
            {word.antonyms.map((ant, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => speakChinese(ant.hanzi)}
                title={`Bấm để nghe ${ant.hanzi}`}
                className="px-3.5 py-1.5 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] border border-[var(--border-subtle)] text-[13px] inline-flex items-center gap-1.5 flex-wrap text-left cursor-pointer transition-colors"
              >
                <span className="hanzi font-bold text-[var(--ink-primary)]">{ant.hanzi}</span>
                {ant.pinyin && (
                  <span className="text-[12.5px] text-[var(--correct)] font-medium">{ant.pinyin}</span>
                )}
                <span className="text-[var(--ink-muted)]">·</span>
                <span className="text-[12.5px] text-[var(--ink-secondary)]">{ant.meaningVi}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 6. Inline Personal Note Box (if toggled or already has note) */}
      {(showNoteBox || noteText) && (
        <div className="rounded-[12px] bg-[var(--surface-tinted)] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-[var(--sakura)]">
            <span>Ghi chú cá nhân của bạn</span>
            {showNoteBox && (
              <button
                type="button"
                onClick={() => {
                  onSaveNote(draftNote.trim());
                  setShowNoteBox(false);
                }}
                className="px-2.5 py-0.5 rounded-[7px] bg-[var(--sakura)] text-white cursor-pointer"
              >
                Lưu ghi chú
              </button>
            )}
          </div>
          {showNoteBox ? (
            <textarea
              rows={2}
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="Ghi mẹo nhớ, đặt câu riêng hoặc lưu ý phân biệt..."
              className="sakura-input w-full p-2.5 text-[13px] resize-none bg-[var(--surface)]"
            />
          ) : (
            <p
              onClick={() => {
                setDraftNote(noteText);
                setShowNoteBox(true);
              }}
              className="text-[13px] text-[var(--ink-primary)] whitespace-pre-line cursor-pointer"
            >
              {noteText}
            </p>
          )}
        </div>
      )}

      {/* 7. Bottom Action Bar: Luyện viết · Ghi chú · Flashcard · Bấm để lật lại */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenWritingPad}
            className="h-9 px-3.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12.5px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5 text-[var(--sakura)]" />
            <span>Luyện viết</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftNote(noteText);
              setShowNoteBox((s) => !s);
            }}
            className="h-9 px-3.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12.5px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <StickyNote className="w-3.5 h-3.5 text-[var(--sakura)]" />
            <span>{noteText ? 'Sửa ghi chú' : 'Ghi chú'}</span>
          </button>
          <button
            type="button"
            onClick={onSaveFlashcard}
            className="h-9 px-3.5 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{savedFlashcard ? 'Đã lưu SRS ✓' : 'Flashcard SRS'}</span>
          </button>
        </div>

        {(flipMode || onFlipBack) && (
          <button
            type="button"
            onClick={() => (onFlipBack ? onFlipBack() : setFlipped(false))}
            className="text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--sakura)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Bấm để lật lại</span>
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </article>
  );
};
