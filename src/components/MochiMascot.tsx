import React, { useEffect, useRef } from 'react';
import { assetUrl } from '../utils/study';

export type MascotMood = 'happy' | 'cheering' | 'encouraging' | 'celebrate';

interface MochiMascotProps {
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Official animated Bubu & Dudu sticker clip (autoPlay + loop + muted + playsInline for iOS/Android/PC)
 */
export const MochiMascot: React.FC<MochiMascotProps> = ({
  mood = 'happy',
  message,
  size = 'md',
  className = '',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Dimensions tuned to match the 888x562 (~1.58) Bubu & Dudu clip aspect ratio cleanly
  const width = size === 'sm' ? 96 : size === 'lg' ? 148 : 116;
  const height = Math.round(width / 1.56);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.play().catch(() => {});
  }, []);

  const badgeIcon =
    mood === 'celebrate' ? '🎉' : mood === 'cheering' ? '💖' : mood === 'encouraging' ? '💪' : null;

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div
        className={`relative shrink-0 rounded-[18px] bg-white overflow-hidden ring-1 ring-[var(--border-subtle)] shadow-[var(--shadow-card)] ${
          mood === 'celebrate' ? 'mascot-bounce' : ''
        }`}
        style={{ width, height }}
      >
        <video
          ref={videoRef}
          src={assetUrl('media/mascot/bubu-dudu.mp4')}
          poster={assetUrl('media/mascot/bubu-dudu-poster.jpg')}
          autoPlay
          loop
          muted
          playsInline
          disablePictureInPicture
          preload="auto"
          aria-label="Cặp gấu Bubu và Dudu"
          className="w-full h-full object-cover object-bottom pointer-events-none block"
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
