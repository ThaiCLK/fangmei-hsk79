import React from 'react';

export type MascotMood = 'happy' | 'cheering' | 'encouraging' | 'celebrate';

interface MochiMascotProps {
  mood?: MascotMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Faithful chibi Dudu (warm brown bear patting head) & Bubu (squishy mochi white panda bear)
 * with 4 reactive moods for studying HSK 7-9
 */
export const MochiMascot: React.FC<MochiMascotProps> = ({
  mood = 'happy',
  message,
  size = 'md',
  className = '',
}) => {
  const height = size === 'sm' ? 60 : size === 'lg' ? 92 : 72;
  const width = Math.round(height * 1.42);

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <div className={`relative shrink-0 ${mood === 'celebrate' ? 'mascot-bounce' : 'mascot-float'}`}>
        <svg
          width={width}
          height={height}
          viewBox="0 0 180 128"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Cặp gấu Dudu và Bubu học tiếng Trung"
        >
          {/* Soft pastel pink ground shadow */}
          <ellipse cx="90" cy="116" rx="68" ry="7" fill="#DF6792" fillOpacity="0.16" />

          {/* Floating Hearts & Sparkles */}
          <g className={mood === 'cheering' || mood === 'celebrate' ? 'mascot-bounce' : ''}>
            <path
              d="M99 16.5C99 13.3 102.6 11.7 104.8 14.1C107 11.7 110.6 13.3 110.6 16.5C110.6 20.7 104.8 24.3 104.8 24.3C104.8 24.3 99 20.7 99 16.5Z"
              fill="#EE6C98"
            />
            {(mood === 'cheering' || mood === 'celebrate') && (
              <>
                <path
                  d="M15 17L16.8 21.8L21.6 23.6L16.8 25.4L15 30.2L13.2 25.4L8.4 23.6L13.2 21.8L15 17Z"
                  fill="#F497B8"
                />
                <path
                  d="M157 22L158.8 26.8L163.6 28.6L158.8 30.4L157 35.2L155.2 30.4L150.4 28.6L155.2 26.8L157 22Z"
                  fill="#F497B8"
                />
                <path
                  d="M123 19C123 17.1 125.1 16 126.5 17.5C127.9 16 130 17.1 130 19C130 21.6 126.5 23.8 126.5 23.8C126.5 23.8 123 21.6 123 19Z"
                  fill="#F79BBD"
                />
              </>
            )}
          </g>

          {/* ==================== DUDU (LEFT — TALLER BROWN BEAR) ==================== */}
          <g>
            {/* Left & Right Round Brown Ears */}
            <ellipse
              cx="26"
              cy="36"
              rx="10"
              ry="9.5"
              transform="rotate(-24 26 36)"
              fill="#B8845F"
              stroke="#3D2419"
              strokeWidth="3.2"
            />
            <ellipse
              cx="27"
              cy="37"
              rx="5.2"
              ry="5"
              transform="rotate(-24 27 37)"
              fill="#583424"
            />

            <ellipse
              cx="86"
              cy="38"
              rx="10"
              ry="9.5"
              transform="rotate(24 86 38)"
              fill="#B8845F"
              stroke="#3D2419"
              strokeWidth="3.2"
            />
            <ellipse
              cx="85"
              cy="39"
              rx="5.2"
              ry="5"
              transform="rotate(24 85 39)"
              fill="#583424"
            />

            {/* Continuous Plump Dudu Silhouette (Head + Sitting Body seamlessly joined!) */}
            <path
              d="M21 76 C17 69, 17 59, 18 52 C20 33, 35 25, 56 25 C77 25, 92 34, 93 57 C93 67, 91 74, 88 80 C92 94, 89 111, 74 113 L36 113 C18 111, 15 92, 21 76 Z"
              fill="#B8845F"
              stroke="#3D2419"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            {/* Sitting Thigh / Leg curves */}
            <path
              d="M20 96 C28 91, 37 97, 36 112"
              stroke="#3D2419"
              strokeWidth="3.1"
              strokeLinecap="round"
            />
            <path
              d="M78 96 C64 90, 50 96, 48 112"
              fill="#B8845F"
              stroke="#3D2419"
              strokeWidth="3.1"
              strokeLinecap="round"
            />

            {/* Soft peach-pink cheek blushes */}
            <ellipse cx="29" cy="69" rx="7.5" ry="5.5" fill="#E39D85" fillOpacity="0.72" />
            <ellipse cx="82" cy="69" rx="7.5" ry="5.5" fill="#E39D85" fillOpacity="0.72" />

            {/* Dudu Eyes by Mood */}
            {mood === 'happy' && (
              <>
                <circle cx="38" cy="60.5" r="4.3" fill="#361E14" />
                <circle cx="72" cy="60.5" r="4.3" fill="#361E14" />
              </>
            )}
            {(mood === 'cheering' || mood === 'celebrate') && (
              <>
                <path
                  d="M33 61.5 C35 56.5, 41 56.5, 43 61.5"
                  stroke="#361E14"
                  strokeWidth="3.1"
                  strokeLinecap="round"
                />
                <path
                  d="M67 61.5 C69 56.5, 75 56.5, 77 61.5"
                  stroke="#361E14"
                  strokeWidth="3.1"
                  strokeLinecap="round"
                />
              </>
            )}
            {mood === 'encouraging' && (
              <>
                <circle cx="38" cy="60.5" r="4.6" fill="#361E14" />
                <circle cx="36.5" cy="58.8" r="1.5" fill="#FFFFFF" />
                <circle cx="72" cy="60.5" r="4.6" fill="#361E14" />
                <circle cx="70.5" cy="58.8" r="1.5" fill="#FFFFFF" />
              </>
            )}

            {/* Iconic tiny w mouth (no nose dot!) */}
            {mood === 'celebrate' ? (
              <path
                d="M50 61 C51.5 66.5, 58.5 66.5, 60 61 Z"
                fill="#E87A9E"
                stroke="#361E14"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M50 61 C50.8 64, 53.8 64, 55 61.3 C56.2 64, 59.2 64, 60 61"
                stroke="#361E14"
                strokeWidth="2.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Dudu's front arm hugging Bubu's cheek */}
            <path
              d="M61 82 C73 81, 83 84, 83 90.5 C83 96.5, 73 98, 61 95.5"
              fill="#B8845F"
              stroke="#3D2419"
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* ==================== BUBU (RIGHT — SQUISHY WHITE PANDA BEAR) ==================== */}
          <g>
            {/* Little white tail */}
            <circle cx="155" cy="107" r="6" fill="#FFFFFF" stroke="#3D2419" strokeWidth="2.9" />

            {/* Dark brown right ear */}
            <ellipse
              cx="132"
              cy="48"
              rx="9"
              ry="7.8"
              transform="rotate(28 132 48)"
              fill="#523122"
              stroke="#3D2419"
              strokeWidth="2.8"
            />

            {/* Plump white sitting body */}
            <path
              d="M97 91 C92 103, 98 114, 114 114 L142 114 C154 114, 158 102, 151 88 Z"
              fill="#FFFFFF"
              stroke="#3D2419"
              strokeWidth="3.1"
              strokeLinejoin="round"
            />

            {/* Little tucked sitting paws */}
            <path
              d="M99 98 C105 94, 114 96, 115 103 C116 108, 108 112, 101 111"
              fill="#FFFFFF"
              stroke="#3D2419"
              strokeWidth="2.9"
              strokeLinecap="round"
            />
            <path
              d="M123 96 C118 101, 121 109, 130 109 C136 109, 140 107, 142 105"
              stroke="#3D2419"
              strokeWidth="2.9"
              strokeLinecap="round"
            />

            {/* Iconic dark brown panda neck/shoulder band */}
            <path
              d="M97 92 C114 94, 134 91, 148 84 L151 89 C136 96, 115 98, 96 95 Z"
              fill="#4D2D1E"
            />

            {/* Iconic Squishy Pear/Mochi White Head leaning snugly against Dudu */}
            <path
              d="M85 75 C83 68, 91 56, 101 47 C110 40, 125 41, 136 51 C148 61, 153 74, 148 84 C142 93, 121 96, 102 93 C89 91, 83 84, 85 75 Z"
              fill="#FFFFFF"
              stroke="#3D2419"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            {/* Big rosy-peach cheek blushes */}
            <ellipse cx="94" cy="82" rx="6.2" ry="5" fill="#EBA6A4" fillOpacity="0.82" />
            <ellipse cx="137" cy="79" rx="8" ry="6.2" fill="#EBA6A4" fillOpacity="0.82" />

            {/* Bubu Eyes by Mood */}
            {mood === 'happy' && (
              <>
                <circle cx="101" cy="74" r="3.9" fill="#361E14" />
                <circle cx="124" cy="72" r="3.9" fill="#361E14" />
              </>
            )}
            {(mood === 'cheering' || mood === 'celebrate') && (
              <>
                <path
                  d="M96.5 75 C98.5 70.5, 103.5 70.5, 105.5 75"
                  stroke="#361E14"
                  strokeWidth="2.9"
                  strokeLinecap="round"
                />
                <path
                  d="M119.5 73 C121.5 68.5, 126.5 68.5, 128.5 73"
                  stroke="#361E14"
                  strokeWidth="2.9"
                  strokeLinecap="round"
                />
              </>
            )}
            {mood === 'encouraging' && (
              <>
                <circle cx="101" cy="74" r="4.2" fill="#361E14" />
                <circle cx="99.7" cy="72.5" r="1.4" fill="#FFFFFF" />
                <circle cx="124" cy="72" r="4.2" fill="#361E14" />
                <circle cx="122.7" cy="70.5" r="1.4" fill="#FFFFFF" />
              </>
            )}

            {/* Iconic tiny w mouth (no nose dot!) */}
            {mood === 'celebrate' ? (
              <path
                d="M108.5 74 C110 79, 116 78.6, 117 73.5 Z"
                fill="#E87A9E"
                stroke="#361E14"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            ) : (
              <path
                d="M108.5 74.5 C109.2 77.2, 111.8 77, 112.8 74.6 C113.8 77, 116.4 76.8, 117 74"
                stroke="#361E14"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Dudu's cute paw gently patting the top of Bubu's mochi head */}
            <g transform="translate(106 44) rotate(8)">
              <path
                d="M-10.5 2 C-10.5 -5.5, 10.5 -5.5, 10.5 2 C10.5 6.8, 6 7.8, 4 5.8 C2 7.8, -2 7.8, -4 5.8 C-6 7.8, -10.5 6.8, -10.5 2 Z"
                fill="#B8845F"
                stroke="#3D2419"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path
                d="M-3.8 2 L-3.8 5.8 M0 2 L0 6.5 M3.8 2 L3.8 5.8"
                stroke="#3D2419"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </g>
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
