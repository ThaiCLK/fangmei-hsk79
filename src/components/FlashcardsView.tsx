import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
  Search,
  Shuffle,
} from 'lucide-react';
import type { FlashcardItem } from '../types';
import { scheduleSM2, speakChinese } from '../utils/study';
import { MochiMascot, type MascotMood } from './MochiMascot';
import { triggerBlossomShower } from './BlossomFX';

interface FlashcardsViewProps {
  cards: FlashcardItem[];
  showPinyin: boolean;
  cuteEffects: boolean;
  embedded?: boolean;
  onTogglePinyin: () => void;
  onReviewCard: (updated: FlashcardItem) => Promise<void>;
  onAddCard: (data: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
    exampleZh: string;
    exampleVi: string;
    deck: string;
  }) => Promise<void>;
  onDeleteCard: (id: string) => Promise<void>;
}

export const FlashcardsView: React.FC<FlashcardsViewProps> = ({
  cards,
  showPinyin,
  cuteEffects,
  embedded = false,
  onTogglePinyin,
  onReviewCard,
  onAddCard,
  onDeleteCard,
}) => {
  const [tab, setTab] = useState<'study' | 'manage'>('study');
  const [selectedDeck, setSelectedDeck] = useState<string>('ALL');
  const [shuffled, setShuffled] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [wiggling, setWiggling] = useState(false);
  const [mascotMood, setMascotMood] = useState<MascotMood>('happy');
  const [mascotMsg, setMascotMsg] = useState<string>('Chạm thẻ để lật 3D và ôn từ nhé!');
  const [search, setSearch] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // New card form state
  const [hanzi, setHanzi] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [meaningVi, setMeaningVi] = useState('');
  const [exampleZh, setExampleZh] = useState('');
  const [exampleVi, setExampleVi] = useState('');
  const [deck, setDeck] = useState('Tự thêm HSK 7–9');

  const decks = useMemo(() => {
    const s = new Set(cards.map((c) => c.deck));
    return ['ALL', ...Array.from(s)];
  }, [cards]);

  const deckCards = useMemo(
    () => (selectedDeck === 'ALL' ? cards : cards.filter((c) => c.deck === selectedDeck)),
    [cards, selectedDeck]
  );

  const dueQueue = useMemo(() => {
    const now = Date.now();
    const list = deckCards
      .filter((c) => c.dueDate <= now)
      .sort((a, b) => a.dueDate - b.dueDate);
    if (!shuffled) return list;
    // Deterministic-per-seed shuffle so order stays stable until user clicks reshuffle
    return [...list].sort((a, b) => {
      const ha = (a.id.charCodeAt(a.id.length - 1) * 31 + shuffleSeed * 17 + a.hanzi.charCodeAt(0)) % 997;
      const hb = (b.id.charCodeAt(b.id.length - 1) * 31 + shuffleSeed * 17 + b.hanzi.charCodeAt(0)) % 997;
      return ha - hb;
    });
  }, [deckCards, shuffled, shuffleSeed]);

  const activeCard = dueQueue[0] ?? null;

  // Keyboard shortcuts on PC: Space to flip, 1-4 to rate
  useEffect(() => {
    if (tab !== 'study' || !activeCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        const map: Record<string, 1 | 3 | 4 | 5> = { '1': 1, '2': 3, '3': 4, '4': 5 };
        handleRate(map[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, activeCard?.id, flipped]);

  const handleRate = async (quality: 1 | 3 | 4 | 5) => {
    if (!activeCard) return;
    if (quality === 1) {
      setWiggling(true);
      setMascotMood('encouraging');
      setMascotMsg('Không sao đâu! 10 phút nữa gặp lại là nhớ ngay thôi 💪');
      window.setTimeout(() => setWiggling(false), 400);
    } else if (quality === 3) {
      setMascotMood('encouraging');
      setMascotMsg('Khó một chút mới tiến bộ nhanh — cố lên nhé!');
    } else if (quality === 4) {
      setMascotMood('cheering');
      setMascotMsg('Giỏi lắm! Nhớ rất chắc rồi đó 🌸');
    } else {
      setMascotMood('celebrate');
      setMascotMsg('Xuất sắc quá! Từ này nằm lòng luôn rồi ✨');
      if (cuteEffects) triggerBlossomShower(12);
    }

    const wasLast = dueQueue.length === 1;
    const updated = scheduleSM2(activeCard, quality);
    setFlipped(false);
    await onReviewCard(updated);
    if (wasLast && cuteEffects) {
      triggerBlossomShower(30);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hanzi.trim() || !meaningVi.trim()) return;
    await onAddCard({
      hanzi: hanzi.trim(),
      pinyin: pinyin.trim(),
      meaningVi: meaningVi.trim(),
      exampleZh: exampleZh.trim(),
      exampleVi: exampleVi.trim(),
      deck: deck.trim() || 'Tự thêm HSK 7–9',
    });
    setHanzi('');
    setPinyin('');
    setMeaningVi('');
    setExampleZh('');
    setExampleVi('');
    setShowAddForm(false);
  };

  const filteredManage = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return deckCards;
    return deckCards.filter(
      (c) =>
        c.hanzi.includes(q) ||
        c.pinyin.toLowerCase().includes(q) ||
        c.meaningVi.toLowerCase().includes(q) ||
        c.deck.toLowerCase().includes(q)
    );
  }, [deckCards, search]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        {!embedded ? (
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-[var(--ink-primary)]">
              Flashcard & Ôn Tập Ngắt Quãng · 间隔重复词卡
            </h1>
            <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
              Thuật toán SM-2 tự động hẹn lịch ôn thành ngữ, từ vựng và cấu trúc HSK 7–9 đúng lúc sắp quên.
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-[17px] font-bold text-[var(--ink-primary)]">
              Kho thẻ SRS cá nhân · 间隔重复词卡
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5">
              Các từ bạn lưu từ từng bài học sẽ tự động hẹn lịch ôn SM-2 đúng lúc sắp quên.
            </p>
          </div>
        )}

        <div className="flex items-center gap-2 self-start">
          <div className="inline-flex p-1 rounded-[13px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)]">
            <button
              onClick={() => setTab('study')}
              className={`px-3.5 py-2 rounded-[10px] text-[13px] font-semibold cursor-pointer ${
                tab === 'study'
                  ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Ôn tập ({dueQueue.length})
            </button>
            <button
              onClick={() => setTab('manage')}
              className={`px-3.5 py-2 rounded-[10px] text-[13px] font-semibold cursor-pointer ${
                tab === 'manage'
                  ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Kho thẻ ({cards.length})
            </button>
          </div>

          <button
            onClick={() => {
              setTab('manage');
              setShowAddForm((s) => !s);
            }}
            className="h-10 px-3.5 rounded-[12px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Thêm thẻ</span>
          </button>
        </div>
      </div>

      {/* Deck Filter Chips */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {decks.map((d) => (
          <button
            key={d}
            onClick={() => {
              setSelectedDeck(d);
              setFlipped(false);
            }}
            className={`shrink-0 h-8 px-3.5 rounded-full text-[12px] font-semibold cursor-pointer ${
              selectedDeck === d
                ? 'bg-[var(--surface-blush)] text-[var(--sakura)] border border-[var(--sakura)]/30'
                : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)]'
            }`}
          >
            {d === 'ALL' ? `Tất cả bộ thẻ (${cards.length})` : d}
          </button>
        ))}
      </div>

      {/* ==================== STUDY MODE ==================== */}
      {tab === 'study' && (
        <div className="max-w-2xl mx-auto space-y-4">
          {!activeCard ? (
            <div className="sakura-card p-10 text-center space-y-3">
              {cuteEffects ? (
                <div className="flex justify-center">
                  <MochiMascot mood="celebrate" size="lg" />
                </div>
              ) : (
                <div className="w-14 h-14 rounded-full bg-[var(--correct-bg)] text-[var(--correct)] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
              )}
              <h2 className="text-[18px] font-bold text-[var(--ink-primary)]">
                Tuyệt vời! Bạn đã hoàn thành hết thẻ cần ôn hôm nay
              </h2>
              <p className="text-[13.5px] text-[var(--ink-secondary)] max-w-md mx-auto">
                Toàn bộ {deckCards.length} thẻ trong bộ này đã được xếp lịch ôn tiếp theo thuật toán SM-2. Bạn có thể thêm thẻ mới từ Giáo trình hoặc luyện thêm đề Mock Test.
              </p>
              <button
                onClick={() => setTab('manage')}
                className="h-10 px-5 rounded-[11px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-semibold cursor-pointer"
              >
                Xem toàn bộ kho thẻ
              </button>
            </div>
          ) : (
            <>
              {/* Top Study Meta */}
              <div className="flex items-center justify-between text-[12.5px] text-[var(--ink-muted)] px-1">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--sakura)]" />
                  <span>{activeCard.deck}</span>
                </span>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setShuffled((s) => !s);
                      setShuffleSeed((n) => n + 1);
                      setFlipped(false);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                      shuffled
                        ? 'bg-[var(--sakura)] text-white'
                        : 'bg-[var(--surface-tinted)] text-[var(--ink-secondary)] hover:text-[var(--sakura)]'
                    }`}
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>{shuffled ? 'Đang xáo trộn' : 'Xáo trộn'}</span>
                  </button>
                  <button
                    onClick={onTogglePinyin}
                    className="inline-flex items-center gap-1 text-[var(--ink-secondary)] hover:text-[var(--sakura)] cursor-pointer"
                  >
                    {showPinyin ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>Pinyin</span>
                  </button>
                  <span className="tabular-nums font-semibold text-[var(--sakura)]">
                    Còn {dueQueue.length} thẻ
                  </span>
                </div>
              </div>

              {/* Live Chibi Mochi Companion */}
              {cuteEffects && (
                <div className="flex justify-center pb-1">
                  <MochiMascot mood={mascotMood} message={mascotMsg} size="sm" />
                </div>
              )}

              {/* True 3D Flip Flashcard Surface */}
              <div className={`flip-scene ${wiggling ? 'mochi-wiggle' : ''}`}>
                <div
                  onClick={() => setFlipped((f) => !f)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setFlipped((f) => !f);
                  }}
                  className={`flip-card cursor-pointer select-none ${flipped ? 'is-flipped' : ''}`}
                >
                  {/* FRONT FACE */}
                  <div className="flip-face sakura-card-lift min-h-[320px] sm:min-h-[340px] p-6 sm:p-8 flex flex-col items-center justify-center text-center relative">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakChinese(activeCard.hanzi);
                      }}
                      aria-label="Phát âm tiếng Trung"
                      className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>

                    {activeCard.partOfSpeech && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-tinted)] text-[var(--ink-secondary)] text-[11.5px] font-medium mb-3">
                        {activeCard.partOfSpeech}
                      </span>
                    )}

                    <div className="font-serif font-bold text-[44px] sm:text-[54px] tracking-wide text-[var(--ink-primary)] leading-tight">
                      {activeCard.hanzi}
                    </div>

                    {showPinyin && activeCard.pinyin && (
                      <div className="text-[16px] text-[var(--sakura)] font-medium mt-2">
                        {activeCard.pinyin}
                      </div>
                    )}

                    <div className="mt-8 text-[12.5px] text-[var(--ink-muted)] inline-flex items-center gap-1.5">
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Chạm vào thẻ (hoặc nhấn Space) để lật xem nghĩa & ví dụ</span>
                    </div>
                  </div>

                  {/* BACK FACE */}
                  <div className="flip-face flip-face-back absolute inset-0 sakura-card min-h-[320px] sm:min-h-[340px] p-6 sm:p-8 flex flex-col items-center justify-center text-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakChinese(activeCard.hanzi);
                      }}
                      aria-label="Phát âm tiếng Trung"
                      className="absolute top-4 right-4 w-10 h-10 rounded-full bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
                    >
                      <Volume2 className="w-5 h-5" />
                    </button>

                    <div className="font-serif font-bold text-[34px] sm:text-[40px] text-[var(--ink-primary)] leading-tight">
                      {activeCard.hanzi}
                    </div>
                    {activeCard.pinyin && (
                      <div className="text-[15px] text-[var(--sakura)] font-medium mt-1">
                        {activeCard.pinyin}
                      </div>
                    )}

                    <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] w-full max-w-lg space-y-3">
                      <div className="text-[16px] font-semibold text-[var(--ink-primary)] leading-snug">
                        {activeCard.meaningVi}
                      </div>
                      {activeCard.exampleZh && (
                        <div className="rounded-[12px] bg-[var(--surface-tinted)] p-3.5 text-left space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="hanzi text-[14.5px] text-[var(--ink-primary)]">
                              {activeCard.exampleZh}
                            </p>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakChinese(activeCard.exampleZh || '');
                              }}
                              className="text-[var(--sakura)] shrink-0 p-1 cursor-pointer"
                              aria-label="Nghe câu ví dụ"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                          </div>
                          {activeCard.exampleVi && (
                            <p className="text-[12.5px] text-[var(--ink-secondary)]">
                              {activeCard.exampleVi}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* SRS Rating Controls */}
              {flipped ? (
                <div className="grid grid-cols-4 gap-2 sm:gap-3">
                  {[
                    { q: 1 as const, label: 'Quên', hint: '10 phút', cls: 'bg-[var(--wrong-bg)] text-[var(--wrong)] border-[var(--wrong)]/25' },
                    { q: 3 as const, label: 'Khó', hint: `${Math.max(1, Math.round((activeCard.interval || 1) * 0.85))} ngày`, cls: 'bg-[var(--review-bg)] text-[var(--review)] border-[var(--review)]/25' },
                    { q: 4 as const, label: 'Tốt', hint: activeCard.repetition === 0 ? '1 ngày' : activeCard.repetition === 1 ? '6 ngày' : `${Math.round(activeCard.interval * activeCard.easeFactor)} ngày`, cls: 'bg-[var(--surface-blush)] text-[var(--sakura)] border-[var(--sakura)]/25' },
                    { q: 5 as const, label: 'Dễ', hint: activeCard.repetition === 0 ? '4 ngày' : `${Math.round((activeCard.interval || 4) * activeCard.easeFactor * 1.25)} ngày`, cls: 'bg-[var(--correct-bg)] text-[var(--correct)] border-[var(--correct)]/25' },
                  ].map((btn, idx) => (
                    <button
                      key={btn.q}
                      onClick={() => handleRate(btn.q)}
                      className={`py-3 px-2 rounded-[14px] border flex flex-col items-center justify-center gap-0.5 cursor-pointer ${btn.cls}`}
                    >
                      <span className="text-[13.5px] font-bold">
                        {btn.label} <span className="hidden sm:inline opacity-60 text-[11px]">({idx + 1})</span>
                      </span>
                      <span className="text-[11px] opacity-85 tabular-nums">{btn.hint}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  onClick={() => setFlipped(true)}
                  className="w-full h-12 rounded-[14px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[14px] font-semibold cursor-pointer"
                >
                  Lật thẻ xem đáp án
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* ==================== MANAGE DECKS MODE ==================== */}
      {tab === 'manage' && (
        <div className="space-y-4">
          {showAddForm && (
            <form onSubmit={handleCreate} className="sakura-card p-5 space-y-3">
              <div className="font-semibold text-[15px] text-[var(--sakura)]">Thêm thẻ từ vựng HSK 7–9 mới</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={hanzi}
                  onChange={(e) => setHanzi(e.target.value)}
                  placeholder="Chữ Hán (vd: 潜移默化)"
                  className="sakura-input h-10 px-3 hanzi"
                />
                <input
                  type="text"
                  value={pinyin}
                  onChange={(e) => setPinyin(e.target.value)}
                  placeholder="Pinyin (vd: qián yí mò huà)"
                  className="sakura-input h-10 px-3 text-[13.5px]"
                />
                <input
                  type="text"
                  value={deck}
                  onChange={(e) => setDeck(e.target.value)}
                  placeholder="Tên bộ thẻ"
                  className="sakura-input h-10 px-3 text-[13.5px]"
                />
              </div>
              <input
                type="text"
                required
                value={meaningVi}
                onChange={(e) => setMeaningVi(e.target.value)}
                placeholder="Nghĩa tiếng Việt đầy đủ..."
                className="sakura-input w-full h-10 px-3 text-[13.5px]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={exampleZh}
                  onChange={(e) => setExampleZh(e.target.value)}
                  placeholder="Câu ví dụ tiếng Trung (tùy chọn)"
                  className="sakura-input h-10 px-3 hanzi text-[14px]"
                />
                <input
                  type="text"
                  value={exampleVi}
                  onChange={(e) => setExampleVi(e.target.value)}
                  placeholder="Dịch câu ví dụ (tùy chọn)"
                  className="sakura-input h-10 px-3 text-[13.5px]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="h-9 px-4 rounded-[10px] bg-[var(--surface-tinted)] text-[13px] font-medium cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-[10px] bg-[var(--sakura)] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Lưu thẻ mới
                </button>
              </div>
            </form>
          )}

          <div className="relative">
            <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm chữ Hán, Pinyin hoặc nghĩa tiếng Việt..."
              className="sakura-input w-full h-10 pl-10 pr-4 text-[13.5px]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredManage.map((c) => (
              <div key={c.id} className="sakura-card p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-serif font-bold text-[19px] text-[var(--ink-primary)]">
                      {c.hanzi}
                    </span>
                    <span className="text-[12.5px] text-[var(--sakura)]">{c.pinyin}</span>
                    <button
                      onClick={() => speakChinese(c.hanzi)}
                      className="text-[var(--ink-muted)] hover:text-[var(--sakura)] cursor-pointer"
                      aria-label="Phát âm"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[13px] text-[var(--ink-secondary)]">{c.meaningVi}</p>
                  <div className="text-[11px] text-[var(--ink-muted)] flex items-center gap-2 pt-0.5">
                    <span className="px-2 py-0.5 rounded-full bg-[var(--surface-tinted)]">{c.deck}</span>
                    <span className="tabular-nums">Đã ôn {c.repetition} lần</span>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteCard(c.id)}
                  aria-label="Xóa thẻ"
                  className="text-[var(--ink-muted)] hover:text-[var(--wrong)] p-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
