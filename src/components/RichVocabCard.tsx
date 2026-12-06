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
  onToggleMastered: () => void;
  onSaveFlashcard: () => void;
  onSaveNote: (text: string) => void;
  onOpenWritingPad: () => void;
}

/** Highlight occurrences of the target Chinese word inside collocations & example sentences */
function highlightKeyword(sentence: string, keyword: string): React.ReactNode {
  const cleanKey = keyword.replace(/[（）()·\s]/g, '');
  if (!cleanKey || !sentence.includes(cleanKey)) return sentence;
  const parts = sentence.split(cleanKey);
  return parts.map((part, i) => (
    <React.Fragment key={i}>
      {part}
      {i < parts.length - 1 && (
        <span className="font-bold text-[var(--sakura)] bg-[var(--surface-blush)]/75 px-1 rounded-[5px]">
          {cleanKey}
        </span>
      )}
    </React.Fragment>
  ));
}

export const RichVocabCard: React.FC<RichVocabCardProps> = ({
  word,
  isMastered,
  savedFlashcard,
  noteText,
  flipMode = false,
  onToggleMastered,
  onSaveFlashcard,
  onSaveNote,
  onOpenWritingPad,
}) => {
  const [openSynIdx, setOpenSynIdx] = useState<number | null>(null);
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [draftNote, setDraftNote] = useState(noteText);
  const [flipped, setFlipped] = useState(!flipMode);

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
        className="sakura-card-lift min-h-[260px] p-7 flex flex-col items-center justify-center text-center cursor-pointer relative select-none"
      >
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
          <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[11.5px] font-semibold mb-3">
            {word.pos}
          </span>
        )}
        <div className="font-serif font-bold text-[44px] sm:text-[52px] text-[var(--ink-primary)] leading-tight">
          {word.hanzi}
        </div>
        {word.pinyin && (
          <div className="text-[16px] text-[var(--sakura)] font-medium mt-2">{word.pinyin}</div>
        )}
        <div className="mt-7 text-[12.5px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Bấm để mở chi tiết ví dụ, đồng nghĩa & trái nghĩa</span>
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
      {/* 1. Header: Hanzi + Pinyin + POS Pill + Audio */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="font-serif font-bold text-[26px] sm:text-[30px] leading-none text-[var(--ink-primary)]">
              {word.hanzi}
            </h3>
            {word.pinyin && (
              <span className="text-[14.5px] font-medium text-[var(--sakura)]">{word.pinyin}</span>
            )}
            {word.pos && (
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--review-bg)] text-[var(--review)] text-[11.5px] font-semibold">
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
              className="w-8 h-8 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          <div className="text-[16px] font-bold text-[var(--ink-primary)] leading-snug">
            {word.meaningVi}
          </div>
          {word.meaningEn && (
            <div className="text-[12.5px] text-[var(--ink-muted)] italic">{word.meaningEn}</div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMastered}
          className={`h-8 px-3 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
            isMastered
              ? 'bg-[var(--correct-bg)] text-[var(--correct)]'
              : 'bg-[var(--surface-tinted)] text-[var(--ink-secondary)] hover:text-[var(--sakura)]'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>{isMastered ? 'Đã nhớ' : 'Đánh dấu'}</span>
        </button>
      </div>

      {/* 2. Collocation Chips (Cụm từ kết hợp) */}
      {word.collocations && word.collocations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {word.collocations.map((col, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => speakChinese(col.zh)}
              title="Bấm để nghe cụm từ"
              className="px-3 py-1.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] border border-[var(--border-subtle)] text-[13px] text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer text-left"
            >
              <span className="hanzi font-medium">{highlightKeyword(col.zh, word.hanzi)}</span>
              {col.vi && (
                <>
                  <span className="text-[var(--ink-muted)]">·</span>
                  <span className="text-[12.5px] text-[var(--ink-secondary)]">{col.vi}</span>
                </>
              )}
            </button>
          ))}
        </div>
      )}

      {/* 3. Bilingual Example Sentences with Audio */}
      {word.examples && word.examples.length > 0 && (
        <div className="space-y-2.5">
          {word.examples.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-[13px] bg-[var(--canvas)] border border-[var(--border-subtle)] px-4 py-3 space-y-1"
            >
              <div className="flex items-start justify-between gap-2.5">
                <p className="hanzi text-[15.5px] text-[var(--ink-primary)] leading-relaxed">
                  {highlightKeyword(ex.zh, word.hanzi)}
                </p>
                <button
                  type="button"
                  onClick={() => speakChinese(ex.zh)}
                  aria-label="Nghe câu ví dụ"
                  className="w-8 h-8 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              {ex.vi && (
                <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">{ex.vi}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 4. Synonyms (Đồng nghĩa · khác nhau ở đâu?) */}
      {word.synonyms && word.synonyms.length > 0 && (
        <div className="space-y-2 pt-1">
          <div className="text-[12px] font-bold text-[var(--correct)]">
            Đồng nghĩa (gần nghĩa & phân biệt)
          </div>
          <div className="space-y-1.5">
            {word.synonyms.map((syn, idx) => {
              const expanded = openSynIdx === idx;
              return (
                <div
                  key={idx}
                  className="rounded-[11px] bg-[var(--surface-tinted)]/80 border border-[var(--border-subtle)] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenSynIdx(expanded ? null : idx)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[var(--surface-blush)]/60"
                  >
                    <div className="flex items-center gap-2 flex-wrap text-[13.5px]">
                      {expanded ? (
                        <ChevronDown className="w-4 h-4 text-[var(--sakura)] shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[var(--sakura)] shrink-0" />
                      )}
                      <span className="hanzi font-bold text-[var(--ink-primary)]">{syn.hanzi}</span>
                      <span className="text-[12.5px] text-[var(--ink-secondary)]">{syn.pinyin}</span>
                      {syn.level && (
                        <span className="px-2 py-0.5 rounded-[6px] bg-[var(--correct-bg)] text-[var(--correct)] text-[11px] font-bold">
                          {syn.level}
                        </span>
                      )}
                      <span className="text-[12.5px] text-[var(--ink-muted)]">· khác nhau ở đâu?</span>
                    </div>
                  </button>
                  {expanded && (
                    <div className="px-4 pb-3 pt-1 text-[13px] text-[var(--ink-secondary)] leading-relaxed border-t border-[var(--border-subtle)]/70">
                      {syn.diff}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Antonyms (Trái nghĩa) */}
      {word.antonyms && word.antonyms.length > 0 && (
        <div className="space-y-2 pt-0.5">
          <div className="text-[12px] font-bold text-[var(--sakura)]">Trái nghĩa</div>
          <div className="flex flex-wrap gap-2">
            {word.antonyms.map((ant, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => speakChinese(ant.hanzi)}
                className="px-3 py-1.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] border border-[var(--border-subtle)] text-[13px] inline-flex items-center gap-1.5 flex-wrap text-left cursor-pointer"
              >
                <span className="hanzi font-bold text-[var(--ink-primary)]">{ant.hanzi}</span>
                {ant.pinyin && (
                  <span className="text-[12px] text-[var(--correct)] font-medium">{ant.pinyin}</span>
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

      {/* 7. Bottom Action Bar: Luyện viết · Ghi chú · Flashcard · Lật lại */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenWritingPad}
            className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12.5px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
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
            className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12.5px] font-semibold text-[var(--ink-primary)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <StickyNote className="w-3.5 h-3.5 text-[var(--sakura)]" />
            <span>{noteText ? 'Sửa ghi chú' : 'Ghi chú'}</span>
          </button>
          <button
            type="button"
            onClick={onSaveFlashcard}
            className="h-9 px-3 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{savedFlashcard ? 'Đã lưu SRS ✓' : 'Flashcard SRS'}</span>
          </button>
        </div>

        {flipMode && (
          <button
            type="button"
            onClick={() => setFlipped(false)}
            className="text-[12px] font-medium text-[var(--ink-muted)] hover:text-[var(--sakura)] inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Bấm để lật lại</span>
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </article>
  );
};
