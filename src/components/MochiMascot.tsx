import React from 'react';

export type MascotMood = 'happy' | 'cheering' | 'encouraging' | 'celebrate';

interface MochiMascotProps {
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Chibi Bubu (white panda bear) & Dudu (warm brown bear) couple mascot
 * with 4 reactive moods for studying HSK 7-9
 */
export const MochiMascot: React.FC<MochiMascotProps> = ({
  mood = 'happy',
  message,
  size = 'md',
  className = '',
}) => {
  const height = size === 'sm' ? 56 : size === 'lg' ? 86 : 68;
  const width = Math.round(height * 1.48);

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div className={`relative shrink-0 ${mood === 'celebrate' ? 'mascot-bounce' : 'mascot-float'}`}>
        <svg
          width={width}
          height={height}
          viewBox="0 0 156 105"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Cặp gấu Bubu và Dudu học tiếng Trung"
        >
          {/* Floating Heart & Sparkles between Bubu & Dudu */}
          <g className={mood === 'cheering' || mood === 'celebrate' ? 'mascot-bounce' : ''}>
            <path
              d="M78 21.5C78 18.2 81.8 16.5 84 19C86.2 16.5 90 18.2 90 21.5C90 26 84 29.8 84 29.8C84 29.8 78 26 78 21.5Z"
              fill="#EE6C98"
            />
            {(mood === 'cheering' || mood === 'celebrate') && (
              <>
                <path
                  d="M17 16L18.8 20.8L23.6 22.6L18.8 24.4L17 29.2L15.2 24.4L10.4 22.6L15.2 20.8L17 16Z"
                  fill="#F497B8"
                />
                <path
                  d="M139 14L140.8 18.8L145.6 20.6L140.8 22.4L139 27.2L137.2 22.4L132.4 20.6L137.2 18.8L139 14Z"
                  fill="#F497B8"
                />
                <path
                  d="M66 13C66 11.2 68 10.2 69.3 11.6C70.6 10.2 72.6 11.2 72.6 13C72.6 15.5 69.3 17.6 69.3 17.6C69.3 17.6 66 15.5 66 13Z"
                  fill="#F8A8C4"
                />
              </>
            )}
          </g>

          {/* Soft pastel pink ground shadow under both bears */}
          <ellipse cx="47" cy="93" rx="28" ry="5.5" fill="#DF6792" fillOpacity="0.16" />
          <ellipse cx="109" cy="93" rx="28" ry="5.5" fill="#DF6792" fillOpacity="0.16" />

          {/* ==================== BUBU (LEFT — WHITE PANDA BEAR) ==================== */}
          <g>
            {/* Dark panda round ears */}
            <circle cx="25" cy="34" r="10" fill="#46373D" />
            <circle cx="67" cy="34" r="10" fill="#46373D" />

            {/* Chubby white panda head & body */}
            <path
              d="M17 61C17 40 29 31 46 31C63 31 75 40 75 61C75 79 65 89 46 89C27 89 17 79 17 61Z"
              fill="#FFFFFF"
              stroke="#46373D"
              strokeWidth="2.8"
            />

            {/* Tiny plum blossom (芳梅) tucked on Bubu's left ear */}
            <g transform="translate(22 25)">
              <circle cx="0" cy="-4.5" r="3.8" fill="#F596B6" />
              <circle cx="4.3" cy="-1.4" r="3.8" fill="#F8B0C9" />
              <circle cx="2.6" cy="3.6" r="3.8" fill="#F596B6" />
              <circle cx="-2.6" cy="3.6" r="3.8" fill="#F8B0C9" />
              <circle cx="-4.3" cy="-1.4" r="3.8" fill="#F596B6" />
              <circle cx="0" cy="0" r="2.5" fill="#FFE082" />
            </g>

            {/* Rosy blush cheeks */}
            <ellipse cx="29" cy="61" rx="6" ry="3.8" fill="#F9A8C4" fillOpacity="0.82" />
            <ellipse cx="63" cy="61" rx="6" ry="3.8" fill="#F9A8C4" fillOpacity="0.82" />

            {/* Bubu Eyes */}
            {mood === 'happy' && (
              <>
                <circle cx="35.5" cy="54" r="3.3" fill="#3D2B31" />
                <circle cx="36.6" cy="52.9" r="1.1" fill="#FFFFFF" />
                <circle cx="56.5" cy="54" r="3.3" fill="#3D2B31" />
                <circle cx="57.6" cy="52.9" r="1.1" fill="#FFFFFF" />
              </>
            )}
            {(mood === 'cheering' || mood === 'celebrate') && (
              <>
                <path d="M31.5 55C33.3 50.8 37.7 50.8 39.5 55" stroke="#3D2B31" strokeWidth="2.9" strokeLinecap="round" />
                <path d="M52.5 55C54.3 50.8 58.7 50.8 60.5 55" stroke="#3D2B31" strokeWidth="2.9" strokeLinecap="round" />
              </>
            )}
            {mood === 'encouraging' && (
              <>
                <circle cx="35.5" cy="54.5" r="3.8" fill="#3D2B31" />
                <circle cx="34.2" cy="53" r="1.4" fill="#FFFFFF" />
                <circle cx="56.5" cy="54.5" r="3.8" fill="#3D2B31" />
                <circle cx="55.2" cy="53" r="1.4" fill="#FFFFFF" />
              </>
            )}

            {/* Little button nose & mouth */}
            <ellipse cx="46" cy="58.2" rx="2.6" ry="1.8" fill="#3D2B31" />
            {mood === 'celebrate' ? (
              <path d="M41.5 61.5C43 66 49 66 50.5 61.5Z" fill="#EE7B9F" stroke="#3D2B31" strokeWidth="2" strokeLinejoin="round" />
            ) : (
              <path d="M41.8 61.8C43.2 64 45 63.8 46 61.8C47 63.8 48.8 64 50.2 61.8" stroke="#3D2B31" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            )}

            {/* Iconic dark panda paws */}
            {mood === 'cheering' || mood === 'celebrate' ? (
              <>
                <ellipse cx="20" cy="66" rx="7" ry="5" transform="rotate(-28 20 66)" fill="#46373D" />
                <ellipse cx="72" cy="66" rx="7" ry="5" transform="rotate(28 72 66)" fill="#46373D" />
              </>
            ) : (
              <>
                <ellipse cx="26" cy="76" rx="6.5" ry="5" transform="rotate(18 26 76)" fill="#46373D" />
                <ellipse cx="66" cy="76" rx="6.5" ry="5" transform="rotate(-18 66 76)" fill="#46373D" />
              </>
            )}
            {/* Little panda feet */}
            <ellipse cx="35" cy="87.5" rx="6.5" ry="4" fill="#46373D" />
            <ellipse cx="57" cy="87.5" rx="6.5" ry="4" fill="#46373D" />
          </g>

          {/* ==================== DUDU (RIGHT — WARM BROWN BEAR) ==================== */}
          <g>
            {/* Round brown bear ears */}
            <circle cx="89" cy="34" r="10" fill="#B68058" stroke="#46373D" strokeWidth="2.6" />
            <circle cx="89" cy="34" r="5" fill="#D9AC88" />
            <circle cx="131" cy="34" r="10" fill="#B68058" stroke="#46373D" strokeWidth="2.6" />
            <circle cx="131" cy="34" r="5" fill="#D9AC88" />

            {/* Chubby warm brown bear body */}
            <path
              d="M81 61C81 40 93 31 110 31C127 31 139 40 139 61C139 79 129 89 110 89C91 89 81 79 81 61Z"
              fill="#BC865E"
              stroke="#46373D"
              strokeWidth="2.8"
            />

            {/* Soft lighter cream belly & snout */}
            <ellipse cx="110" cy="77" rx="14" ry="8.5" fill="#D8AE8B" fillOpacity="0.65" />
            <ellipse cx="110" cy="60.5" rx="10.5" ry="7.2" fill="#E6C3A4" />

            {/* Rosy blush cheeks */}
            <ellipse cx="93" cy="61" rx="6" ry="3.8" fill="#F597B7" fillOpacity="0.82" />
            <ellipse cx="127" cy="61" rx="6" ry="3.8" fill="#F597B7" fillOpacity="0.82" />

            {/* Dudu Eyes */}
            {mood === 'happy' && (
              <>
                <circle cx="99.5" cy="54" r="3.3" fill="#3D2B31" />
                <circle cx="100.6" cy="52.9" r="1.1" fill="#FFFFFF" />
                <circle cx="120.5" cy="54" r="3.3" fill="#3D2B31" />
                <circle cx="121.6" cy="52.9" r="1.1" fill="#FFFFFF" />
              </>
            )}
            {(mood === 'cheering' || mood === 'celebrate') && (
              <>
                <path d="M95.5 55C97.3 50.8 101.7 50.8 103.5 55" stroke="#3D2B31" strokeWidth="2.9" strokeLinecap="round" />
                <path d="M116.5 55C118.3 50.8 122.7 50.8 124.5 55" stroke="#3D2B31" strokeWidth="2.9" strokeLinecap="round" />
              </>
            )}
            {mood === 'encouraging' && (
              <>
                <circle cx="99.5" cy="54.5" r="3.8" fill="#3D2B31" />
                <circle cx="98.2" cy="53" r="1.4" fill="#FFFFFF" />
                <circle cx="120.5" cy="54.5" r="3.8" fill="#3D2B31" />
                <circle cx="119.2" cy="53" r="1.4" fill="#FFFFFF" />
              </>
            )}

            {/* Little brown bear nose & mouth */}
            <ellipse cx="110" cy="58.2" rx="2.7" ry="1.9" fill="#3D2B31" />
            {mood === 'celebrate' ? (
              <path d="M105.5 61.5C107 66 113 66 114.5 61.5Z" fill="#EE7B9F" stroke="#3D2B31" strokeWidth="2" strokeLinejoin="round" />
            ) : (
              <path d="M105.8 61.8C107.2 64 109 63.8 110 61.8C111 63.8 112.8 64 114.2 61.8" stroke="#3D2B31" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            )}

            {/* Brown bear paws */}
            {mood === 'cheering' || mood === 'celebrate' ? (
              <>
                <ellipse cx="84" cy="66" rx="7" ry="5" transform="rotate(-28 84 66)" fill="#B68058" stroke="#46373D" strokeWidth="2.4" />
                <ellipse cx="136" cy="66" rx="7" ry="5" transform="rotate(28 136 66)" fill="#B68058" stroke="#46373D" strokeWidth="2.4" />
              </>
            ) : (
              <>
                <ellipse cx="90" cy="76" rx="6.5" ry="5" transform="rotate(18 90 76)" fill="#B68058" stroke="#46373D" strokeWidth="2.4" />
                <ellipse cx="130" cy="76" rx="6.5" ry="5" transform="rotate(-18 130 76)" fill="#B68058" stroke="#46373D" strokeWidth="2.4" />
              </>
            )}

            {/* Brown bear feet */}
            <ellipse cx="99" cy="87.5" rx="6.5" ry="4" fill="#A6714B" stroke="#46373D" strokeWidth="2.2" />
            <ellipse cx="121" cy="87.5" rx="6.5" ry="4" fill="#A6714B" stroke="#46373D" strokeWidth="2.2" />
          </g>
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
