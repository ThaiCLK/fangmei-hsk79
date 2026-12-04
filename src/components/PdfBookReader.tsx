import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Bookmark,
  StickyNote,
  Plus,
  Trash2,
  Loader2,
  Layers,
  ExternalLink,
} from 'lucide-react';
import type { BookItem, BookProgressRecord } from '../types';
import { assetUrl } from '../utils/study';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfBookReaderProps {
  book: BookItem;
  progress: BookProgressRecord;
  initialPage?: number;
  onClose: () => void;
  onSaveProgress: (next: BookProgressRecord) => Promise<void>;
  onCreateFlashcard: (data: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
    exampleZh: string;
    deck: string;
  }) => Promise<void>;
}

export const PdfBookReader: React.FC<PdfBookReaderProps> = ({
  book,
  progress,
  initialPage,
  onClose,
  onSaveProgress,
  onCreateFlashcard,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const [pageNum, setPageNum] = useState<number>(initialPage ?? progress.currentPage ?? 1);
  const [pageInput, setPageInput] = useState<string>(String(initialPage ?? progress.currentPage ?? 1));
  const [totalPages, setTotalPages] = useState<number>(book.pages);
  const [scale, setScale] = useState<number>(1.15);
  const [loadingDoc, setLoadingDoc] = useState<boolean>(true);
  const [rendering, setRendering] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Side companion tabs
  const [panelTab, setPanelTab] = useState<'notes' | 'flashcard' | 'bookmarks'>('notes');
  const [noteText, setNoteText] = useState('');
  const [bookmarkLabel, setBookmarkLabel] = useState('');

  // Quick flashcard form
  const [fcHanzi, setFcHanzi] = useState('');
  const [fcPinyin, setFcPinyin] = useState('');
  const [fcMeaning, setFcMeaning] = useState('');
  const [fcExample, setFcExample] = useState('');
  const [fcSavedToast, setFcSavedToast] = useState(false);

  // Load PDF document once
  useEffect(() => {
    let cancelled = false;
    setLoadingDoc(true);
    setError(null);

    const loadingTask = pdfjsLib.getDocument({
      url: assetUrl(book.pdfUrl),
      wasmUrl: assetUrl('pdfjs/wasm/'),
      cMapUrl: assetUrl('pdfjs/cmaps/'),
      cMapPacked: true,
      standardFontDataUrl: assetUrl('pdfjs/standard_fonts/'),
      disableAutoFetch: true,
      disableStream: false,
    });

    loadingTask.promise
      .then((doc) => {
        if (cancelled) {
          doc.cleanup();
          return;
        }
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        setLoadingDoc(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(`Không thể tải file PDF (${err?.message || 'lỗi mạng'}).`);
          setLoadingDoc(false);
        }
      });

    return () => {
      cancelled = true;
      pdfDocRef.current?.cleanup();
      pdfDocRef.current = null;
      loadingTask.destroy();
    };
  }, [book.pdfUrl]);

  // Render active page cleanly for Retina / iOS screens
  useEffect(() => {
    let renderTask: pdfjsLib.RenderTask | null = null;
    let cancelled = false;

    const renderPage = async () => {
      const doc = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!doc || !canvas || loadingDoc) return;

      setRendering(true);
      try {
        const clamped = Math.max(1, Math.min(doc.numPages, pageNum));
        const page = await doc.getPage(clamped);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale });
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport, canvas });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders on rapid page flips
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    renderPage();
    setPageInput(String(pageNum));

    // Persist current page
    onSaveProgress({
      ...progress,
      bookId: book.id,
      currentPage: pageNum,
      updatedAt: Date.now(),
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pageNum, scale, loadingDoc]);

  const goToPage = (p: number) => {
    const next = Math.max(1, Math.min(totalPages, p));
    setPageNum(next);
  };

  const handleAddBookmark = async () => {
    const label = bookmarkLabel.trim() || `Trang ${pageNum}`;
    const next: BookProgressRecord = {
      ...progress,
      bookId: book.id,
      currentPage: pageNum,
      bookmarks: [
        { page: pageNum, label, createdAt: Date.now() },
        ...progress.bookmarks.filter((b) => b.page !== pageNum),
      ],
      updatedAt: Date.now(),
    };
    await onSaveProgress(next);
    setBookmarkLabel('');
  };

  const handleRemoveBookmark = async (p: number) => {
    await onSaveProgress({
      ...progress,
      bookId: book.id,
      bookmarks: progress.bookmarks.filter((b) => b.page !== p),
      updatedAt: Date.now(),
    });
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    await onSaveProgress({
      ...progress,
      bookId: book.id,
      currentPage: pageNum,
      notes: [
        { id: `note-${Date.now()}`, page: pageNum, text: noteText.trim(), createdAt: Date.now() },
        ...progress.notes,
      ],
      updatedAt: Date.now(),
    });
    setNoteText('');
  };

  const handleDeleteNote = async (id: string) => {
    await onSaveProgress({
      ...progress,
      bookId: book.id,
      notes: progress.notes.filter((n) => n.id !== id),
      updatedAt: Date.now(),
    });
  };

  const handleQuickFlashcard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fcHanzi.trim() || !fcMeaning.trim()) return;
    await onCreateFlashcard({
      hanzi: fcHanzi.trim(),
      pinyin: fcPinyin.trim(),
      meaningVi: fcMeaning.trim(),
      exampleZh: fcExample.trim(),
      deck: book.title,
    });
    setFcHanzi('');
    setFcPinyin('');
    setFcMeaning('');
    setFcExample('');
    setFcSavedToast(true);
    window.setTimeout(() => setFcSavedToast(false), 2200);
  };

  const isBookmarked = progress.bookmarks.some((b) => b.page === pageNum);

  return (
    <div className="space-y-4">
      {/* Reader Header Toolbar */}
      <div className="sakura-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center text-[var(--ink-secondary)] shrink-0 cursor-pointer"
            aria-label="Quay lại thư viện"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-semibold text-[14.5px] text-[var(--ink-primary)] truncate">{book.title}</h2>
            <p className="text-[11.5px] text-[var(--ink-muted)] font-serif truncate">{book.chineseTitle}</p>
          </div>
        </div>

        {/* Page & Zoom Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => goToPage(pageNum - 1)}
            disabled={pageNum <= 1}
            className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
            aria-label="Trang trước"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseInt(pageInput, 10);
              if (!Number.isNaN(parsed)) goToPage(parsed);
            }}
            className="flex items-center gap-1"
          >
            <input
              type="number"
              min={1}
              max={totalPages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              className="sakura-input w-16 h-9 text-center text-[13px] font-semibold tabular-nums"
              aria-label="Số trang"
            />
            <span className="text-[12.5px] text-[var(--ink-muted)] tabular-nums pr-1">/ {totalPages}</span>
          </form>

          <button
            onClick={() => goToPage(pageNum + 1)}
            disabled={pageNum >= totalPages}
            className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
            aria-label="Trang sau"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="w-px h-6 bg-[var(--border-subtle)] mx-1 hidden sm:block" />

          <button
            onClick={() => setScale((s) => Math.max(0.7, Number((s - 0.15).toFixed(2))))}
            className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center cursor-pointer"
            aria-label="Thu nhỏ"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[12px] font-medium text-[var(--ink-secondary)] tabular-nums min-w-[40px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={() => setScale((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))))}
            className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center cursor-pointer"
            aria-label="Phóng to"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <a
            href={assetUrl(book.pdfUrl)}
            target="_blank"
            rel="noopener noreferrer"
            title="Mở file PDF gốc trong tab mới"
            className="h-9 px-2.5 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12px] font-semibold inline-flex items-center gap-1"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">PDF gốc</span>
          </a>
        </div>
      </div>

      {/* Quick Jump Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {book.quickJumps.map((qj) => (
          <button
            key={qj.page}
            onClick={() => goToPage(qj.page)}
            className={`shrink-0 h-8 px-3 rounded-full text-[12px] font-medium cursor-pointer ${
              pageNum === qj.page
                ? 'bg-[var(--sakura)] text-white'
                : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)] hover:text-[var(--sakura)]'
            }`}
          >
            {qj.label}
          </button>
        ))}
      </div>

      {/* Split-View: PDF Canvas (Left) + Study Notes / Quick Flashcard Companion (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 sakura-card p-3 sm:p-5 overflow-x-auto flex flex-col items-center min-h-[520px] relative">
          {loadingDoc ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-20 text-[var(--ink-secondary)]">
              <Loader2 className="w-7 h-7 text-[var(--sakura)] animate-spin" />
              <div className="text-[13.5px] font-medium">Đang tải giáo trình PDF…</div>
            </div>
          ) : error ? (
            <div className="py-16 text-center text-[var(--wrong)] text-[13.5px]">{error}</div>
          ) : (
            <>
              {rendering && (
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[11px] font-semibold flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Đang vẽ trang {pageNum}
                </div>
              )}
              <canvas
                ref={canvasRef}
                className="max-w-full h-auto rounded-[10px] shadow-sm ring-1 ring-black/10 bg-white"
              />
            </>
          )}
        </div>

        {/* Study Companion Sidebar (iPad/PC split view, stacked on iPhone) */}
        <aside className="lg:col-span-4 sakura-card p-4 sm:p-5 space-y-4 lg:sticky lg:top-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-[11px] bg-[var(--surface-tinted)]">
            {[
              { id: 'notes' as const, label: 'Ghi chú', icon: StickyNote },
              { id: 'flashcard' as const, label: '+ Thẻ từ', icon: Layers },
              { id: 'bookmarks' as const, label: 'Đánh dấu', icon: Bookmark },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setPanelTab(t.id)}
                  className={`h-9 rounded-[8px] text-[12px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer ${
                    panelTab === t.id
                      ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                      : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {panelTab === 'notes' && (
            <div className="space-y-3">
              <div className="space-y-2">
                <label className="text-[12px] font-semibold text-[var(--ink-secondary)]">
                  Ghi chú cho trang {pageNum}
                </label>
                <textarea
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Ghi lại cấu trúc, từ cận nghĩa hoặc mẹo nhớ ở trang này..."
                  className="sakura-input w-full p-3 text-[13.5px] resize-none"
                />
                <button
                  onClick={handleAddNote}
                  className="w-full h-9 rounded-[10px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Lưu ghi chú trang {pageNum}
                </button>
              </div>

              <div className="space-y-2 max-h-[340px] overflow-y-auto pt-1">
                {progress.notes.length === 0 ? (
                  <p className="text-[12.5px] text-[var(--ink-muted)] text-center py-4">
                    Chưa có ghi chú nào cho cuốn sách này.
                  </p>
                ) : (
                  progress.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-[12px] bg-[var(--surface-tinted)] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => goToPage(n.page)}
                          className="text-[11.5px] font-semibold text-[var(--sakura)] hover:underline cursor-pointer"
                        >
                          Trang {n.page}
                        </button>
                        <button
                          onClick={() => handleDeleteNote(n.id)}
                          className="text-[var(--ink-muted)] hover:text-[var(--wrong)] cursor-pointer"
                          aria-label="Xóa ghi chú"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[13px] whitespace-pre-line text-[var(--ink-primary)]">{n.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {panelTab === 'flashcard' && (
            <form onSubmit={handleQuickFlashcard} className="space-y-2.5">
              <div className="text-[12px] text-[var(--ink-secondary)]">
                Tạo thẻ ôn tập SRS ngay từ trang {pageNum} đang đọc:
              </div>
              <input
                type="text"
                required
                value={fcHanzi}
                onChange={(e) => setFcHanzi(e.target.value)}
                placeholder="Chữ Hán (vd: 潜移默化)"
                className="sakura-input w-full h-10 px-3 hanzi text-[15px]"
              />
              <input
                type="text"
                value={fcPinyin}
                onChange={(e) => setFcPinyin(e.target.value)}
                placeholder="Pinyin (vd: qián yí mò huà)"
                className="sakura-input w-full h-9 px-3 text-[13px]"
              />
              <input
                type="text"
                required
                value={fcMeaning}
                onChange={(e) => setFcMeaning(e.target.value)}
                placeholder="Nghĩa tiếng Việt..."
                className="sakura-input w-full h-9 px-3 text-[13px]"
              />
              <textarea
                rows={2}
                value={fcExample}
                onChange={(e) => setFcExample(e.target.value)}
                placeholder="Câu ví dụ (không bắt buộc)"
                className="sakura-input w-full p-2.5 hanzi text-[13.5px] resize-none"
              />
              <button
                type="submit"
                className="w-full h-10 rounded-[10px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Lưu vào bộ Flashcard SRS</span>
              </button>
              {fcSavedToast && (
                <div className="text-[12.5px] text-[var(--correct)] font-medium text-center">
                  ✓ Đã thêm vào Flashcard SRS!
                </div>
              )}
            </form>
          )}

          {panelTab === 'bookmarks' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={bookmarkLabel}
                  onChange={(e) => setBookmarkLabel(e.target.value)}
                  placeholder={`Nhãn cho trang ${pageNum} (vd: Unit 5)...`}
                  className="sakura-input flex-1 h-9 px-3 text-[13px]"
                />
                <button
                  onClick={handleAddBookmark}
                  className="h-9 px-3 rounded-[10px] bg-[var(--sakura)] text-white text-[12.5px] font-semibold shrink-0 cursor-pointer"
                >
                  {isBookmarked ? 'Cập nhật' : 'Đánh dấu'}
                </button>
              </div>
              <div className="space-y-1.5 max-h-[340px] overflow-y-auto">
                {progress.bookmarks.length === 0 ? (
                  <p className="text-[12.5px] text-[var(--ink-muted)] text-center py-4">
                    Chưa có trang nào được đánh dấu.
                  </p>
                ) : (
                  progress.bookmarks.map((bm) => (
                    <div
                      key={bm.page}
                      className="flex items-center justify-between gap-2 rounded-[10px] bg-[var(--surface-tinted)] px-3 py-2"
                    >
                      <button
                        onClick={() => goToPage(bm.page)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                          {bm.label}
                        </div>
                        <div className="text-[11.5px] text-[var(--sakura)] tabular-nums">
                          Trang {bm.page}
                        </div>
                      </button>
                      <button
                        onClick={() => handleRemoveBookmark(bm.page)}
                        className="text-[var(--ink-muted)] hover:text-[var(--wrong)] cursor-pointer"
                        aria-label="Bỏ đánh dấu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
