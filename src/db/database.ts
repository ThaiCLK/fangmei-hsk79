import Dexie, { type Table } from 'dexie';
import type {
  FlashcardItem,
  ExamAttemptRecord,
  MistakeRecord,
  BookProgressRecord,
  StudyPreferences,
} from '../types';
import { SEED_FLASHCARDS } from '../data/catalog';

export class SakuraHSKDatabase extends Dexie {
  flashcards!: Table<FlashcardItem, string>;
  examAttempts!: Table<ExamAttemptRecord, string>;
  mistakes!: Table<MistakeRecord, string>;
  bookProgress!: Table<BookProgressRecord, string>;
  kv!: Table<{ key: string; value: StudyPreferences }, string>;

  constructor() {
    super('SakuraHSK79DB');
    this.version(1).stores({
      flashcards: 'id, deck, dueDate, updatedAt',
      examAttempts: 'id, examId, updatedAt',
      mistakes: 'id, examId, skill, mastered, createdAt',
      bookProgress: 'bookId, updatedAt',
      kv: 'key',
    });
  }
}

export const db = new SakuraHSKDatabase();

export const DEFAULT_CLOUD_CONFIG = {
  supabaseUrl: 'https://mevqlrthtbbqvgduyrad.supabase.co',
  supabaseAnonKey: 'sb_publishable_vBvf6PTTosp7Vy5teftZ9g_I5AOsYOu',
  syncCode: 'fangmei-hsk79',
};

export const DEFAULT_PREFS: StudyPreferences = {
  theme: 'light',
  cuteEffects: true,
  hanziScale: 1,
  hanziFont: 'serif',
  showPinyin: true,
  dailyGoalMinutes: 45,
  streakDays: 1,
  lastStudyDate: new Date().toISOString().slice(0, 10),
  todayMinutes: 0,
  supabaseUrl: DEFAULT_CLOUD_CONFIG.supabaseUrl,
  supabaseAnonKey: DEFAULT_CLOUD_CONFIG.supabaseAnonKey,
  syncCode: DEFAULT_CLOUD_CONFIG.syncCode,
  masteredIds: [],
  wordNotes: {},
};

export async function initDatabaseIfNeeded(): Promise<StudyPreferences> {
  const count = await db.flashcards.count();
  if (count === 0) {
    const now = Date.now();
    await db.flashcards.bulkPut(
      SEED_FLASHCARDS.map((card, idx) => ({
        ...card,
        interval: 0,
        repetition: 0,
        easeFactor: 2.5,
        dueDate: now + idx * 1000,
        createdAt: now,
        updatedAt: now,
      }))
    );
  }

  const stored = await db.kv.get('prefs');
  const today = new Date().toISOString().slice(0, 10);
  if (!stored) {
    await db.kv.put({ key: 'prefs', value: DEFAULT_PREFS });
    return DEFAULT_PREFS;
  }

  const prefs = {
    ...DEFAULT_PREFS,
    ...stored.value,
    supabaseUrl: stored.value.supabaseUrl || DEFAULT_CLOUD_CONFIG.supabaseUrl,
    supabaseAnonKey: stored.value.supabaseAnonKey || DEFAULT_CLOUD_CONFIG.supabaseAnonKey,
    syncCode: stored.value.syncCode || DEFAULT_CLOUD_CONFIG.syncCode,
  };
  let changed =
    prefs.supabaseUrl !== stored.value.supabaseUrl ||
    prefs.supabaseAnonKey !== stored.value.supabaseAnonKey ||
    prefs.syncCode !== stored.value.syncCode;
  if (prefs.lastStudyDate !== today) {
    const prev = new Date(prefs.lastStudyDate);
    const curr = new Date(today);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    prefs.streakDays = diffDays === 1 ? prefs.streakDays + 1 : 1;
    prefs.lastStudyDate = today;
    prefs.todayMinutes = 0;
    changed = true;
  }
  if (changed) {
    await db.kv.put({ key: 'prefs', value: prefs });
  }
  return prefs;
}

export async function savePrefs(partial: Partial<StudyPreferences>): Promise<StudyPreferences> {
  const current = (await db.kv.get('prefs'))?.value ?? DEFAULT_PREFS;
  const next = { ...DEFAULT_PREFS, ...current, ...partial };
  await db.kv.put({ key: 'prefs', value: next });
  return next;
}

export async function exportAllData() {
  const [flashcards, examAttempts, mistakes, bookProgress, prefsRow] = await Promise.all([
    db.flashcards.toArray(),
    db.examAttempts.toArray(),
    db.mistakes.toArray(),
    db.bookProgress.toArray(),
    db.kv.get('prefs'),
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    flashcards,
    examAttempts,
    mistakes,
    bookProgress,
    prefs: prefsRow?.value ?? DEFAULT_PREFS,
  };
}

export async function importAllData(payload: {
  flashcards?: FlashcardItem[];
  examAttempts?: ExamAttemptRecord[];
  mistakes?: MistakeRecord[];
  bookProgress?: BookProgressRecord[];
  prefs?: Partial<StudyPreferences>;
}) {
  await db.transaction('rw', [db.flashcards, db.examAttempts, db.mistakes, db.bookProgress, db.kv], async () => {
    if (payload.flashcards?.length) await db.flashcards.bulkPut(payload.flashcards);
    if (payload.examAttempts?.length) await db.examAttempts.bulkPut(payload.examAttempts);
    if (payload.mistakes?.length) await db.mistakes.bulkPut(payload.mistakes);
    if (payload.bookProgress?.length) await db.bookProgress.bulkPut(payload.bookProgress);
    if (payload.prefs) {
      const current = (await db.kv.get('prefs'))?.value ?? DEFAULT_PREFS;
      await db.kv.put({ key: 'prefs', value: { ...current, ...payload.prefs } });
    }
  });
}
