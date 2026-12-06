import React from 'react';
import { assetUrl } from '../utils/study';

export type MascotMood = 'happy' | 'cheering' | 'encouraging' | 'celebrate';

interface MochiMascotProps {
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Crisp Lanczos-antialiased Animated WebP (360×216 · exact 5:3 ratio) of Bubu & Dudu.
 * Using <img> instead of <video> enables Skia high-quality mipmapped downscaling on
 * desktop web (zero jagged outlines) and works seamlessly even under iOS Low Power Mode.
 */
export const MochiMascot: React.FC<MochiMascotProps> = ({
  mood = 'happy',
  message,
  size = 'md',
  className = '',
}) => {
  // Exact integer/clean divisors of 360×216 (5:3): lg=180×108 (2×), md=120×72 (3×), sm=100×60
  const width = size === 'sm' ? 100 : size === 'lg' ? 180 : 120;
  const height = Math.round((width * 3) / 5);

  const badgeIcon =
    mood === 'celebrate' ? '🎉' : mood === 'cheering' ? '💖' : mood === 'encouraging' ? '💪' : null;

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div
        className="relative shrink-0 rounded-[18px] bg-white overflow-hidden ring-1 ring-[var(--border-subtle)] shadow-[var(--shadow-card)]"
        style={{ width, height }}
      >
        <img
          src={assetUrl('media/mascot/bubu-dudu.webp')}
          alt="Cặp gấu Bubu và Dudu"
          width={width}
          height={height}
          decoding="async"
          loading="eager"
          draggable={false}
          className="w-full h-full object-contain block pointer-events-none"
        />

        {badgeIcon && (
          <span
            aria-hidden="true"
            className="absolute top-1 right-1.5 text-[14px] leading-none drop-shadow-sm"
          >
            {badgeIcon}
          </span>
        )}
      </div>

      {message && (
        <div className="relative rounded-[14px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--ink-secondary)] leading-snug max-w-[260px]">
          {message}
        </div>
      )}
    </div>
  );
};
