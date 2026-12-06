import React, { useEffect, useRef, useState } from 'react';
import { X, Eraser, Undo2, Volume2 } from 'lucide-react';
import { speakChinese } from '../utils/study';

interface WritingPadModalProps {
  hanzi: string;
  pinyin?: string;
  meaningVi?: string;
  onClose: () => void;
}

/**
 * Interactive Tianzige (田字格) Hanzi Writing Practice Canvas
 * Works smoothly with mouse (PC), finger (iPhone/Android), and Apple Pencil (iPad)
 */
export const WritingPadModal: React.FC<WritingPadModalProps> = ({
  hanzi,
  pinyin,
  meaningVi,
  onClose,
}) => {
  const chars = Array.from(hanzi.replace(/[^\u4e00-\u9fff]/g, ''));
  const [charIdx, setCharIdx] = useState(0);
  const [showGuide, setShowGuide] = useState(true);
  const [strokes, setStrokes] = useState<Array<Array<{ x: number; y: number }>>>([]);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<Array<{ x: number; y: number }>>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeChar = chars[charIdx] || hanzi[0] || '汉';

  const redraw = (allStrokes: Array<Array<{ x: number; y: number }>>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Draw crisp Tianzige (田字格) dashed guide lines
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 95, 139, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(217, 95, 139, 0.12)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, h);
    ctx.moveTo(w, 0);
    ctx.lineTo(0, h);
    ctx.stroke();
    ctx.restore();

    // Draw user calligraphy strokes
    ctx.save();
    ctx.strokeStyle = '#362028';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const stroke of allStrokes) {
      if (stroke.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(stroke[0].x, stroke[0].y);
      for (let i = 1; i < stroke.length; i++) {
        ctx.lineTo(stroke[i].x, stroke[i].y);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  useEffect(() => {
    redraw(strokes);
  }, [strokes, activeChar]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    currentStrokeRef.current = [pt];
    setStrokes((prev) => [...prev, [pt]]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pt = getPoint(e);
    currentStrokeRef.current.push(pt);
    setStrokes((prev) => {
      const next = [...prev];
      next[next.length - 1] = [...currentStrokeRef.current];
      return next;
    });
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    currentStrokeRef.current = [];
  };

  const switchChar = (idx: number) => {
    setCharIdx(idx);
    setStrokes([]);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="sakura-card w-full max-w-md p-5 space-y-4 shadow-[var(--shadow-lift)]"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif font-bold text-[22px] text-[var(--ink-primary)]">{hanzi}</h3>
              {pinyin && <span className="text-[13px] font-medium text-[var(--sakura)]">{pinyin}</span>}
              <button
                type="button"
                onClick={() => speakChinese(hanzi)}
                className="w-7 h-7 rounded-full bg-[var(--surface-tinted)] text-[var(--sakura)] flex items-center justify-center cursor-pointer"
                aria-label="Phát âm"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
            {meaningVi && <p className="text-[12.5px] text-[var(--ink-secondary)] mt-0.5">{meaningVi}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-[9px] bg-[var(--surface-tinted)] text-[var(--ink-secondary)] flex items-center justify-center cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Character selector pills for multi-char words */}
        {chars.length > 1 && (
          <div className="flex items-center justify-center gap-2">
            {chars.map((ch, idx) => (
              <button
                key={`${ch}-${idx}`}
                type="button"
                onClick={() => switchChar(idx)}
                className={`w-11 h-11 rounded-[12px] font-serif font-bold text-[22px] border cursor-pointer ${
                  idx === charIdx
                    ? 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]'
                    : 'bg-[var(--surface-tinted)] border-transparent text-[var(--ink-secondary)]'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        )}

        {/* Tianzige Canvas with Ghost Watermark */}
        <div className="relative mx-auto w-[280px] h-[280px] rounded-[18px] bg-[#FFFDFD] border-2 border-[var(--sakura)]/30 overflow-hidden touch-none select-none">
          {showGuide && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center font-serif text-[208px] leading-none text-[#E26D96]/15"
            >
              {activeChar}
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={560}
            height={560}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full relative z-10 cursor-crosshair"
          />
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowGuide((g) => !g)}
            className={`h-9 px-3 rounded-[10px] text-[12px] font-semibold cursor-pointer ${
              showGuide
                ? 'bg-[var(--surface-blush)] text-[var(--sakura)]'
                : 'bg-[var(--surface-tinted)] text-[var(--ink-secondary)]'
            }`}
          >
            {showGuide ? 'Ẩn chữ mờ' : 'Hiện chữ mờ'}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={strokes.length === 0}
              className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] disabled:opacity-40 text-[12px] font-semibold text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Lùi nét</span>
            </button>
            <button
              type="button"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
              className="h-9 px-3 rounded-[10px] bg-[var(--sakura)] disabled:opacity-40 text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Xóa</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
