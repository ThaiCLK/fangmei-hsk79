export type NavTab = 'dashboard' | 'vocab' | 'grammar' | 'exams' | 'flashcards' | 'settings';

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

export interface VocabCollocation {
  zh: string;
  vi?: string;
}

export interface VocabExample {
  zh: string;
  vi?: string;
}

export interface VocabSynonym {
  hanzi: string;
  pinyin: string;
  level?: string;
  diff: string;
}

export interface VocabAntonym {
  hanzi: string;
  pinyin: string;
  meaningVi: string;
}

export interface VocabTopicWord {
  id: string;
  hanzi: string;
  pinyin: string;
  pos?: string;
  meaningVi: string;
  meaningEn?: string;
  polarity?: 'positive' | 'negative';
  collocations?: VocabCollocation[];
  examples?: VocabExample[];
  synonyms?: VocabSynonym[];
  antonyms?: VocabAntonym[];
}

export interface VocabTopicLesson {
  id: string;
  titleZh: string;
  titleVi: string;
  words: VocabTopicWord[];
}

export interface VocabUnitWord {
  no: number;
  hanzi: string;
  pinyin: string;
  pos: string;
  meaning: string;
  meaningVi?: string;
  meaningEn?: string;
  collocations: string;
  collocationList?: VocabCollocation[];
  examples?: VocabExample[];
  synonyms?: VocabSynonym[];
  antonyms?: VocabAntonym[];
  curated?: boolean;
}

export interface VocabExerciseMCQ {
  id: string;
  type: 'wordbank' | 'mcq' | 'position';
  prompt: string;
  targetWord?: string; // For position exercises like (摆放)
  options: Record<string, string>; // A..F or A..D
  answer?: string;
  explanation?: string;
}

export interface VocabBookUnit {
  id: string;
  bookId: 'hsk79-tap1' | 'hsk79-tap2';
  unitNumber: number;
  title: string;
  wordRange?: string;
  pageStart: number;
  words: VocabUnitWord[];
  exercises: VocabExerciseMCQ[];
}

export interface VocabUnitIndexEntry {
  id: string;
  bookId: 'hsk79-tap1' | 'hsk79-tap2';
  unitNumber: number;
  title: string;
  wordRange: string;
  pageStart: number;
  wordCount: number;
  exerciseCount: number;
  previewWords: string[];
  file: string;
}

export interface VocabSearchItem {
  u: number;
  n: number;
  h: string;
  p: string;
  v: string;
}

export interface GrammarExerciseItem {
  id: string;
  type: 'cloze' | 'judge';
  prompt: string;
  options?: string[];
  answer: string; // correct option text or 'T'/'F'
  explanation: string;
  grammarId: number;
  grammarTitle: string;
}

export interface GrammarLessonPoint {
  id: number;
  code: string;
  chapterId: string;
  chapterTitle: string;
  category: string;
  title: string;
  keyword: string;
  bookPage: number;
  meaningZh: string;
  meaningVi?: string;
  structures: string[];
  examples: string[];
  dialogues: string[];
  tip?: string;
  exercises: GrammarExerciseItem[];
}

export interface GrammarChapterGroup {
  id: string;
  title: string;
  subtitle: string;
  range: string;
  pointIds: number[];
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
  masteredIds?: string[];
  wordNotes?: Record<string, string>;
}
