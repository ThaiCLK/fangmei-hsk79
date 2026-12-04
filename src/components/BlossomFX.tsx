import React, { useEffect, useState } from 'react';

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  scale: number;
  kind: 'petal' | 'sparkle' | 'heart';
  color: string;
}

interface ShowerPetal {
  id: number;
  leftPct: number;
  delayMs: number;
  durationMs: number;
  size: number;
  driftX: number;
  rotEnd: number;
  color: string;
}

const PASTEL_COLORS = ['#F48FB1', '#F8BBD0', '#E26D96', '#FFCDD2', '#FFD5E5', '#F06292'];

// Lightweight custom event bus for celebration showers
const SHOWER_EVENT = 'fangmei:blossom-shower';

export function triggerBlossomShower(count = 26) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SHOWER_EVENT, { detail: { count } }));
}

let nextId = 1;

export const BlossomFX: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [bursts, setBursts] = useState<BurstParticle[]>([]);
  const [shower, setShower] = useState<ShowerPetal[]>([]);

  // Tap/click burst on buttons & interactive cards
  useEffect(() => {
    if (!enabled) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, [role="button"], a');
      if (!interactive) return;
      if ((interactive as HTMLButtonElement).disabled) return;

      const x = e.clientX;
      const y = e.clientY;
      const kinds: BurstParticle['kind'][] = ['petal', 'sparkle', 'petal', 'heart', 'sparkle'];
      const batch: BurstParticle[] = kinds.map((kind, i) => {
        const angle = (Math.PI * 2 * i) / kinds.length + (Math.random() - 0.5) * 0.55;
        const dist = 26 + Math.random() * 26;
        return {
          id: nextId++,
          x,
          y,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 14,
          rot: Math.round((Math.random() - 0.5) * 140),
          scale: 0.78 + Math.random() * 0.42,
          kind,
          color: PASTEL_COLORS[Math.floor(Math.random() * PASTEL_COLORS.length)],
        };
      });

      setBursts((prev) => [...prev.slice(-24), ...batch]);
      const ids = new Set(batch.map((b) => b.id));
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 680);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [enabled]);

  // Celebration petal shower listener
  useEffect(() => {
    if (!enabled) return;

    const handleShower = (e: Event) => {
      const count = (e as CustomEvent<{ count?: number }>).detail?.count ?? 26;
      const batch: ShowerPetal[] = Array.from({ length: count }).map(() => ({
        id: nextId++,
        leftPct: Math.random() * 96 + 2,
        delayMs: Math.round(Math.random() * 550),
        durationMs: 1850 + Math.round(Math.random() * 1100),
        size: 13 + Math.round(Math.random() * 11),
        driftX: Math.round((Math.random() - 0.5) * 120),
        rotEnd: Math.round(180 + Math.random() * 360),
        color: PASTEL_COLORS[Math.floor(Math.random() * PASTEL_COLORS.length)],
      }));

      setShower((prev) => [...prev, ...batch]);
      const ids = new Set(batch.map((p) => p.id));
      window.setTimeout(() => {
        setShower((prev) => prev.filter((p) => !ids.has(p.id)));
      }, 3600);
    };

    window.addEventListener(SHOWER_EVENT, handleShower);
    return () => window.removeEventListener(SHOWER_EVENT, handleShower);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] overflow-hidden" aria-hidden="true">
      {/* Tap Burst Particles */}
      {bursts.map((p) => (
        <span
          key={p.id}
          className="blossom-burst-particle fixed"
          style={
            {
              left: `${p.x}px`,
              top: `${p.y}px`,
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--rot': `${p.rot}deg`,
              '--sc': p.scale,
            } as React.CSSProperties
          }
        >
          {p.kind === 'petal' && (
            <svg width="14" height="14" viewBox="0 0 24 24" fill={p.color}>
              <path d="M12 2C14.5 6 19 8.5 19 14C19 18.2 15.8 21 12 21C8.2 21 5 18.2 5 14C5 8.5 9.5 6 12 2Z" />
            </svg>
          )}
          {p.kind === 'heart' && (
            <svg width="12" height="12" viewBox="0 0 24 24" fill={p.color}>
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          )}
          {p.kind === 'sparkle' && (
            <svg width="13" height="13" viewBox="0 0 24 24" fill={p.color}>
              <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
            </svg>
          )}
        </span>
      ))}

      {/* Celebration Plum Blossom Shower */}
      {shower.map((s) => (
        <span
          key={s.id}
          className="blossom-shower-petal fixed -top-8"
          style={
            {
              left: `${s.leftPct}%`,
              animationDelay: `${s.delayMs}ms`,
              animationDuration: `${s.durationMs}ms`,
              '--drift': `${s.driftX}px`,
              '--rot-end': `${s.rotEnd}deg`,
            } as React.CSSProperties
          }
        >
          <svg width={s.size} height={s.size} viewBox="0 0 24 24" fill={s.color}>
            <path d="M12 2C13.8 5.8 18.5 7.6 18.5 13C18.5 17.5 15.5 21 12 21C8.5 21 5.5 17.5 5.5 13C5.5 7.6 10.2 5.8 12 2Z" />
          </svg>
        </span>
      ))}
    </div>
  );
};
