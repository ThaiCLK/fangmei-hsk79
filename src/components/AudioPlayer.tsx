import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, RotateCw, Volume2 } from 'lucide-react';
import { formatDuration } from '../utils/study';

interface AudioPlayerProps {
  src: string;
  title: string;
  allowControls: boolean; // true in practice mode, restricted in strict exam mode
}

const SPEEDS = [0.75, 0.9, 1, 1.15, 1.25];

export const AudioPlayer: React.FC<AudioPlayerProps> = ({ src, title, allowControls }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const skip = (delta: number) => {
    const el = audioRef.current;
    if (!el || !allowControls) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    if (!el || !allowControls) return;
    const val = Number(e.target.value);
    el.currentTime = val;
    setCurrentTime(val);
  };

  const cycleSpeed = () => {
    if (!allowControls) return;
    const idx = SPEEDS.indexOf(speed);
    setSpeed(SPEEDS[(idx + 1) % SPEEDS.length]);
  };

  return (
    <div className="sakura-card p-4 space-y-3 sticky top-14 lg:top-4 z-20 backdrop-blur-md">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => setPlaying(false)}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={togglePlay}
            aria-label={playing ? 'Tạm dừng' : 'Phát audio'}
            className="w-11 h-11 rounded-full bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white flex items-center justify-center shrink-0 shadow-[var(--shadow-card)] cursor-pointer"
          >
            {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 translate-x-[1px]" />}
          </button>
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate flex items-center gap-1.5">
              <Volume2 className="w-4 h-4 text-[var(--sakura)] shrink-0" />
              <span className="truncate">{title}</span>
            </div>
            <div className="text-[12px] text-[var(--ink-muted)] tabular-nums">
              {formatDuration(currentTime)} / {duration ? formatDuration(duration) : '--:--'}
              {!allowControls && ' · Chế độ thi thật (không tua)'}
            </div>
          </div>
        </div>

        {allowControls && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => skip(-5)}
              title="Lùi 5 giây"
              className="h-9 px-2.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-medium text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>5s</span>
            </button>
            <button
              onClick={() => skip(5)}
              title="Tiến 5 giây"
              className="h-9 px-2.5 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-medium text-[var(--ink-secondary)] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>5s</span>
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={cycleSpeed}
              title="Đổi tốc độ phát"
              className="h-9 px-2.5 rounded-[10px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[12px] font-semibold tabular-nums cursor-pointer"
            >
              {speed}x
            </button>
          </div>
        )}
      </div>

      <input
        type="range"
        min={0}
        max={duration || 100}
        step={0.5}
        value={currentTime}
        onChange={seek}
        disabled={!allowControls}
        aria-label="Thanh tiến trình âm thanh"
        className="w-full accent-[var(--sakura)] h-1.5 cursor-pointer disabled:cursor-default"
      />
    </div>
  );
};
