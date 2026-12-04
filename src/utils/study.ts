import type { FlashcardItem } from '../types';

/**
 * Resolve public asset URLs cleanly for both root (/) and GitHub Pages subpath (/fangmei-hsk79/)
 */
export function assetUrl(path: string): string {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const clean = path.replace(/^\/+/, '');
  return `${base}/${clean}`;
}

/**
 * SM-2 Spaced Repetition Scheduler
 * quality: 1 (Quên), 3 (Khó), 4 (Tốt), 5 (Dễ)
 */
export function scheduleSM2(card: FlashcardItem, quality: 1 | 3 | 4 | 5): FlashcardItem {
  const now = Date.now();
  let { repetition, interval, easeFactor } = card;

  if (quality < 3) {
    repetition = 0;
    interval = 1;
  } else {
    if (repetition === 0) {
      interval = quality === 5 ? 4 : 1;
    } else if (repetition === 1) {
      interval = quality === 5 ? 8 : 6;
    } else {
      const factor = quality === 3 ? 0.85 : quality === 5 ? 1.25 : 1;
      interval = Math.max(1, Math.round(interval * easeFactor * factor));
    }
    repetition += 1;
  }

  easeFactor = Math.max(
    1.3,
    Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
  );

  const dueDate = quality === 1
    ? now + 10 * 60 * 1000 // Review again in 10 minutes
    : now + interval * 24 * 60 * 60 * 1000;

  return {
    ...card,
    repetition,
    interval,
    easeFactor,
    dueDate,
    lastReviewedAt: now,
    updatedAt: now,
  };
}

/**
 * Count Chinese characters (CJK Unified Ideographs + fullwidth Chinese punctuation)
 * Matches official HSK 7-9 essay character counting (字数统计)
 */
export function countChineseChars(text: string): { hanzi: number; totalNonSpace: number } {
  const hanziMatches = text.match(/[\u4e00-\u9fff]/g);
  const nonSpace = text.replace(/\s+/g, '');
  return {
    hanzi: hanziMatches ? hanziMatches.length : 0,
    totalNonSpace: nonSpace.length,
  };
}

/**
 * Speak Mandarin Chinese via Web Speech API (works natively on iOS Safari, macOS, Windows)
 */
export function speakChinese(text: string, rate = 0.92): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find((v) => v.lang.toLowerCase().startsWith('zh-cn'))
      || voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) utter.voice = zhVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech errors on restricted devices
  }
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .replace(/\s+/g, '')
    .replace(/[。，、；：！？""''（）()]/g, '')
    .toLowerCase();
}

export function isShortAnswerCorrect(userInput: string, officialAnswer: string): boolean {
  if (!userInput.trim() || !officialAnswer.trim()) return false;
  const u = normalizeAnswer(userInput);
  // Strip parenthetical grading notes like （答出“陆地植物”也算正确。）
  const mainPart = officialAnswer.split('（')[0].split('(')[0];
  const variants = mainPart.split(/[\/／;；|]/).map(normalizeAnswer).filter(Boolean);
  // Also extract quoted acceptable alternatives inside parentheses
  const quoted = [...officialAnswer.matchAll(/[“"]([^”"]+)[”"]/g)].map((m) => normalizeAnswer(m[1]));
  const allAccepted = [...variants, ...quoted].filter(Boolean);
  return allAccepted.some((ans) => u === ans || (ans.length >= 3 && (u.includes(ans) || ans.includes(u))));
}
