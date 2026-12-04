export type NavTab = 'dashboard' | 'exams' | 'library' | 'flashcards' | 'settings';

export type SkillKey = 'listening' | 'reading' | 'writing' | 'translation' | 'speaking';

export interface ListeningQuestion {
  id: number;
  skill: 'listening';
  part: 1 | 2 | 3;
  type: 'tf' | 'mcq' | 'fill';
  prompt: string;
  options?: Record<string, string>;
  answer?: string | null;
}

export interface ReadingMCQ {
  id: number;
  skill: 'reading';
  part: 1;
  type: 'mcq';
  prompt: string;
  options: Record<string, string>;
  answer?: string | null;
}

export interface ReadingPassageP1 {
  id: string;
  range: string;
  passage: string;
  questions: ReadingMCQ[];
}

export interface OrderingSlot {
  type: 'blank' | 'fixed';
  questionId?: number;
  letter?: string;
  answer?: string | null;
}

export interface ReadingPart2 {
  sequenceLabel: string;
  slots: OrderingSlot[];
  paragraphs: Record<string, string>;
}

export interface ReadingShortQ {
  id: number;
  skill: 'reading';
  part: 3;
  type: 'short';
  prompt: string;
  answer?: string | null;
}

export interface ReadingPassageP3 {
  id: string;
  range: string;
  passage: string;
  questions: ReadingShortQ[];
}

export interface WritingTask {
  id: number;
  title: string;
  targetChars: number;
  timeLimitMin: number;
  prompt: string;
  image?: string;
}

export interface TranslationTask {
  id: number;
  title: string;
  sourceText: string;
  referenceAnswer?: string | null;
}

export interface SpeakingSection {
  oralTranslation: TranslationTask[];
  q94: {
    id: number;
    title: string;
    prompt: string;
    image?: string;
  };
  listenAndSpeak: {
    range: string;
    title: string;
    instructions: string;
    referenceAnswers: Record<string, string>;
  };
}

export interface MockExam {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  hasListeningAudio: boolean;
  hasSpeakingAudio: boolean;
  hasAnswerKey: boolean;
  listeningAudio?: string;
  speakingAudio?: string;
  listening: ListeningQuestion[];
  reading: {
    part1: ReadingPassageP1[];
    part2: ReadingPart2 | null;
    part3: ReadingPassageP3[];
  };
  writing: WritingTask[];
  translation: TranslationTask[];
  speaking: SpeakingSection;
}

export interface BookItem {
  id: string;
  title: string;
  chineseTitle: string;
  subtitle: string;
  category: 'vocabulary' | 'grammar';
  pages: number;
  pdfUrl: string;
  coverUrl: string;
  description: string;
  quickJumps: { label: string; page: number }[];
}

export interface GrammarPoint {
  id: string;
  title: string;
  pinyin: string;
  category: string;
  level: 'HSK 7' | 'HSK 8' | 'HSK 9';
  structure: string;
  meaningVi: string;
  nuance: string;
  examples: { zh: string; pinyin: string; vi: string }[];
  bookPage?: number;
}

export interface FlashcardItem {
  id: string;
  hanzi: string;
  pinyin: string;
  meaningVi: string;
  partOfSpeech?: string;
  exampleZh?: string;
  exampleVi?: string;
  deck: string;
  notes?: string;
  // SM-2 SRS fields
  interval: number;       // days
  repetition: number;
  easeFactor: number;
  dueDate: number;        // timestamp ms
  lastReviewedAt?: number;
  createdAt: number;
  updatedAt: number;
}

export interface ExamAttemptRecord {
  id: string;
  examId: string;
  examTitle: string;
  mode: 'exam' | 'practice';
  answers: Record<string, string>;
  submitted: boolean;
  scoreListening?: number;
  totalListening?: number;
  scoreReading?: number;
  totalReading?: number;
  durationSec: number;
  updatedAt: number;
}

export interface MistakeRecord {
  id: string;
  examId: string;
  examTitle: string;
  questionId: number;
  skill: 'listening' | 'reading';
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  mastered: boolean;
  createdAt: number;
}

export interface BookProgressRecord {
  bookId: string;
  currentPage: number;
  bookmarks: { page: number; label: string; createdAt: number }[];
  notes: { id: string; page: number; text: string; createdAt: number }[];
  updatedAt: number;
}

export interface StudyPreferences {
  theme: 'light' | 'dark';
  cuteEffects: boolean;
  hanziScale: number; // 0.9 | 1 | 1.15 | 1.3
  hanziFont: 'serif' | 'sans';
  showPinyin: boolean;
  dailyGoalMinutes: number;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
  todayMinutes: number;
  supabaseUrl: string;
  supabaseAnonKey: string;
  syncCode: string;
  lastSyncedAt?: number;
}
