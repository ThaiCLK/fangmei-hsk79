import React, { useMemo, useState } from 'react';
import { BookOpen, Search, Volume2, Plus, Sparkles, ArrowUpRight } from 'lucide-react';
import type { BookProgressRecord } from '../types';
import { BOOKS_CATALOG, GRAMMAR_HIGHLIGHTS } from '../data/catalog';
import { PdfBookReader } from './PdfBookReader';
import { assetUrl, speakChinese } from '../utils/study';

interface LibraryViewProps {
  selectedBookId: string | null;
  bookProgressList: BookProgressRecord[];
  onSelectBook: (bookId: string | null) => void;
  onSaveBookProgress: (next: BookProgressRecord) => Promise<void>;
  onCreateFlashcard: (data: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
    exampleZh: string;
    deck: string;
  }) => Promise<void>;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  selectedBookId,
  bookProgressList,
  onSelectBook,
  onSaveBookProgress,
  onCreateFlashcard,
}) => {
  const [subTab, setSubTab] = useState<'books' | 'grammar'>('books');
  const [grammarSearch, setGrammarSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'HSK 7' | 'HSK 8' | 'HSK 9'>('ALL');
  const [jumpPage, setJumpPage] = useState<number | undefined>(undefined);
  const [savedId, setSavedId] = useState<string | null>(null);

  const activeBook = useMemo(
    () => BOOKS_CATALOG.find((b) => b.id === selectedBookId) ?? null,
    [selectedBookId]
  );

  const filteredGrammar = useMemo(() => {
    return GRAMMAR_HIGHLIGHTS.filter((g) => {
      if (levelFilter !== 'ALL' && g.level !== levelFilter) return false;
      if (!grammarSearch.trim()) return true;
      const q = grammarSearch.toLowerCase();
      return (
        g.title.toLowerCase().includes(q) ||
        g.meaningVi.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.nuance.toLowerCase().includes(q)
      );
    });
  }, [grammarSearch, levelFilter]);

  if (activeBook) {
    const prog: BookProgressRecord = bookProgressList.find((p) => p.bookId === activeBook.id) ?? {
      bookId: activeBook.id,
      currentPage: 1,
      bookmarks: [],
      notes: [],
      updatedAt: Date.now(),
    };
    return (
      <PdfBookReader
        book={activeBook}
        progress={prog}
        initialPage={jumpPage}
        onClose={() => {
          setJumpPage(undefined);
          onSelectBook(null);
        }}
        onSaveProgress={onSaveBookProgress}
        onCreateFlashcard={onCreateFlashcard}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[var(--ink-primary)]">
            Thư Viện Giáo Trình & Ngữ Pháp · 教材书库
          </h1>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
            Đọc trực tiếp 3 cuốn giáo trình HSK 7–9 kèm sổ ghi chú & tạo Flashcard song song, hoặc tra cứu chuyên đề ngữ pháp cao cấp.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-[13px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] self-start">
          <button
            onClick={() => setSubTab('books')}
            className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold cursor-pointer ${
              subTab === 'books'
                ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            Giáo trình gốc (3)
          </button>
          <button
            onClick={() => setSubTab('grammar')}
            className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold cursor-pointer ${
              subTab === 'grammar'
                ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            Ngữ pháp trọng điểm ({GRAMMAR_HIGHLIGHTS.length})
          </button>
        </div>
      </div>

      {subTab === 'books' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {BOOKS_CATALOG.map((book) => {
            const prog = bookProgressList.find((p) => p.bookId === book.id);
            const curPage = prog?.currentPage ?? 1;
            const pct = Math.max(1, Math.round((curPage / book.pages) * 100));
            return (
              <div key={book.id} className="sakura-card-lift p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <img
                      src={assetUrl(book.coverUrl)}
                      alt={book.title}
                      className="w-20 h-28 object-cover rounded-[12px] shrink-0 ring-1 ring-black/10 shadow-sm"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[11px] font-semibold">
                        {book.category === 'vocabulary' ? 'Từ vựng 5.636 từ' : 'Ngữ pháp cao cấp'}
                      </span>
                      <h2 className="font-bold text-[15.5px] leading-snug text-[var(--ink-primary)]">
                        {book.title}
                      </h2>
                      <p className="text-[12px] font-serif text-[var(--ink-muted)] leading-snug">
                        {book.chineseTitle}
                      </p>
                      <p className="text-[11.5px] text-[var(--ink-secondary)] pt-0.5 tabular-nums">
                        {book.pages} trang · {prog?.notes.length ?? 0} ghi chú
                      </p>
                    </div>
                  </div>

                  <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    {book.description}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
                    <span>Đang đọc trang {curPage} / {book.pages}</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
                    <div className="h-full bg-[var(--sakura)] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <button
                    onClick={() => {
                      setJumpPage(undefined);
                      onSelectBook(book.id);
                    }}
                    className="w-full h-10 rounded-[11px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{curPage > 1 ? `Đọc tiếp (Trang ${curPage})` : 'Mở giáo trình'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Search + Level Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={grammarSearch}
                onChange={(e) => setGrammarSearch(e.target.value)}
                placeholder="Tìm cấu trúc ngữ pháp, từ cận nghĩa, nghĩa tiếng Việt..."
                className="sakura-input w-full h-10 pl-10 pr-4 text-[13.5px]"
              />
            </div>
            <div className="flex gap-1.5">
              {(['ALL', 'HSK 7', 'HSK 8', 'HSK 9'] as const).map((lv) => (
                <button
                  key={lv}
                  onClick={() => setLevelFilter(lv)}
                  className={`h-10 px-3.5 rounded-[11px] text-[12.5px] font-semibold cursor-pointer ${
                    levelFilter === lv
                      ? 'bg-[var(--sakura)] text-white'
                      : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)]'
                  }`}
                >
                  {lv === 'ALL' ? 'Tất cả' : lv}
                </button>
              ))}
            </div>
          </div>

          {/* Grammar Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredGrammar.map((g) => (
              <div key={g.id} className="sakura-card p-5 space-y-3.5 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[11px] font-bold">
                          {g.level}
                        </span>
                        <span className="text-[11.5px] text-[var(--ink-muted)]">{g.category}</span>
                      </div>
                      <h3 className="hanzi text-[18px] font-bold text-[var(--ink-primary)] mt-1.5">
                        {g.title}
                      </h3>
                      <div className="text-[12.5px] text-[var(--ink-muted)]">{g.pinyin}</div>
                    </div>
                  </div>

                  <div className="rounded-[12px] bg-[var(--surface-tinted)] px-3.5 py-2.5 space-y-1">
                    <div className="text-[12px] font-semibold text-[var(--sakura)]">Cấu trúc & Ý nghĩa</div>
                    <div className="hanzi text-[14.5px] font-semibold">{g.structure}</div>
                    <div className="text-[13px] text-[var(--ink-primary)]">{g.meaningVi}</div>
                  </div>

                  <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-[var(--sakura)] shrink-0 mt-0.5" />
                    <span>{g.nuance}</span>
                  </p>

                  <div className="space-y-2 pt-1">
                    {g.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-[12px] border border-[var(--border-subtle)] bg-[var(--canvas)]/70 p-3 space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="hanzi text-[14.5px] text-[var(--ink-primary)]">{ex.zh}</p>
                          <button
                            onClick={() => speakChinese(ex.zh)}
                            aria-label="Nghe phát âm ví dụ"
                            className="w-8 h-8 rounded-[8px] bg-[var(--surface-tinted)] text-[var(--sakura)] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-[12px] text-[var(--ink-muted)]">{ex.pinyin}</div>
                        <div className="text-[12.5px] text-[var(--ink-secondary)]">{ex.vi}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  {g.bookPage && (
                    <button
                      onClick={() => {
                        setJumpPage(g.bookPage);
                        onSelectBook('hsk79-nguphap');
                      }}
                      className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Mở sách Ngữ pháp</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[var(--sakura)]" />
                    </button>
                  )}

                  <button
                    onClick={async () => {
                      await onCreateFlashcard({
                        hanzi: g.title,
                        pinyin: g.pinyin,
                        meaningVi: `${g.meaningVi} (${g.structure})`,
                        exampleZh: g.examples[0]?.zh || '',
                        deck: 'Ngữ pháp cao cấp',
                      });
                      setSavedId(g.id);
                      window.setTimeout(() => setSavedId(null), 2000);
                    }}
                    className="h-9 px-3.5 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{savedId === g.id ? 'Đã lưu thẻ ✓' : 'Lưu vào Flashcard'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
