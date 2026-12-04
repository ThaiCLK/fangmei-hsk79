import React from 'react';

export type MascotMood = 'happy' | 'cheering' | 'encouraging' | 'celebrate';

interface MochiMascotProps {
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Chibi Mochi Cat wearing a 5-petal pastel pink plum blossom (芳梅)
 */
export const MochiMascot: React.FC<MochiMascotProps> = ({
  mood = 'happy',
  message,
  size = 'md',
  className = '',
}) => {
  const px = size === 'sm' ? 54 : size === 'lg' ? 88 : 68;

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div className={`relative shrink-0 ${mood === 'celebrate' ? 'mascot-bounce' : 'mascot-float'}`}>
        <svg
          width={px}
          height={px}
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Mèo Mochi học tiếng Trung"
        >
          {/* Floating hearts/sparkles for cheering & celebrate */}
          {(mood === 'cheering' || mood === 'celebrate') && (
            <g className="mascot-sparkle">
              <path
                d="M84 18C84 15.5 87 14 89 16C91 14 94 15.5 94 18C94 21.5 89 24.5 89 24.5C89 24.5 84 21.5 84 18Z"
                fill="#E86D98"
              />
              <path
                d="M12 22L13.6 26.4L18 28L13.6 29.6L12 34L10.4 29.6L6 28L10.4 26.4L12 22Z"
                fill="#F4A4C0"
              />
            </g>
          )}

          {/* Soft shadow */}
          <ellipse cx="50" cy="89" rx="28" ry="5.5" fill="#DF6792" fillOpacity="0.16" />

          {/* Left & Right Cat Ears */}
          <path
            d="M24 41L18 19C17.5 16.5 20 15 22 16.5L38 28Z"
            fill="#FFFDFD"
            stroke="#5A3945"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M25 35L22 22L33 29.5Z" fill="#FAD2E0" />

          <path
            d="M76 41L82 19C82.5 16.5 80 15 78 16.5L62 28Z"
            fill="#FFFDFD"
            stroke="#5A3945"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M75 35L78 22L67 29.5Z" fill="#FAD2E0" />

          {/* Chubby Mochi Body / Head */}
          <path
            d="M18 58C18 37 31 27 50 27C69 27 82 37 82 58C82 76 70 85 50 85C30 85 18 76 18 58Z"
            fill="#FFFDFD"
            stroke="#5A3945"
            strokeWidth="3"
          />

          {/* Soft pastel pink belly tint */}
          <ellipse cx="50" cy="74" rx="18" ry="8" fill="#FCE5EE" fillOpacity="0.7" />

          {/* Plum Blossom (梅花) Hairpin on Right Ear */}
          <g transform="translate(69 24)">
            <circle cx="0" cy="-6" r="5" fill="#F69AB9" />
            <circle cx="5.7" cy="-1.8" r="5" fill="#F8AFC8" />
            <circle cx="3.5" cy="4.8" r="5" fill="#F69AB9" />
            <circle cx="-3.5" cy="4.8" r="5" fill="#F8AFC8" />
            <circle cx="-5.7" cy="-1.8" r="5" fill="#F69AB9" />
            <circle cx="0" cy="0" r="3.2" fill="#FFE082" />
          </g>

          {/* Rosy Cheeks */}
          <ellipse cx="30" cy="60" rx="6.5" ry="4" fill="#F9A8C4" fillOpacity="0.75" />
          <ellipse cx="70" cy="60" rx="6.5" ry="4" fill="#F9A8C4" fillOpacity="0.75" />

          {/* Eyes by Mood */}
          {mood === 'happy' && (
            <>
              <circle cx="37" cy="53" r="3.6" fill="#462B35" />
              <circle cx="38.2" cy="51.7" r="1.2" fill="#FFFFFF" />
              <circle cx="63" cy="53" r="3.6" fill="#462B35" />
              <circle cx="64.2" cy="51.7" r="1.2" fill="#FFFFFF" />
            </>
          )}

          {(mood === 'cheering' || mood === 'celebrate') && (
            <>
              <path
                d="M32 54C34 49.5 39 49.5 41 54"
                stroke="#462B35"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                d="M59 54C61 49.5 66 49.5 68 54"
                stroke="#462B35"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </>
          )}

          {mood === 'encouraging' && (
            <>
              <circle cx="37" cy="54" r="4" fill="#462B35" />
              <circle cx="35.8" cy="52.4" r="1.5" fill="#FFFFFF" />
              <circle cx="38.6" cy="55.3" r="0.8" fill="#FFFFFF" />
              <circle cx="63" cy="54" r="4" fill="#462B35" />
              <circle cx="61.8" cy="52.4" r="1.5" fill="#FFFFFF" />
              <circle cx="64.6" cy="55.3" r="0.8" fill="#FFFFFF" />
            </>
          )}

          {/* Cute Cat Mouth (w) */}
          {mood === 'celebrate' ? (
            <path
              d="M44 59C45.5 64 54.5 64 56 59Z"
              fill="#EA789F"
              stroke="#462B35"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          ) : (
            <path
              d="M44 59.5C45.5 62.2 48.5 62.2 50 59.5C51.5 62.2 54.5 62.2 56 59.5"
              stroke="#462B35"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Little Paws */}
          {mood === 'celebrate' || mood === 'cheering' ? (
            <>
              <ellipse cx="24" cy="64" rx="6.5" ry="5" transform="rotate(-25 24 64)" fill="#FFFDFD" stroke="#5A3945" strokeWidth="2.6" />
              <ellipse cx="76" cy="64" rx="6.5" ry="5" transform="rotate(25 76 64)" fill="#FFFDFD" stroke="#5A3945" strokeWidth="2.6" />
            </>
          ) : (
            <>
              <ellipse cx="36" cy="79" rx="6.5" ry="4.5" fill="#FFFDFD" stroke="#5A3945" strokeWidth="2.4" />
              <ellipse cx="64" cy="79" rx="6.5" ry="4.5" fill="#FFFDFD" stroke="#5A3945" strokeWidth="2.4" />
            </>
          )}
        </svg>
      </div>

      {message && (
        <div className="relative rounded-[14px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--ink-secondary)] leading-snug max-w-[260px]">
          {message}
        </div>
      )}
    </div>
  );
};
