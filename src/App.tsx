import { useCallback, useEffect, useState } from 'react';
import type {
  NavTab,
  MockExam,
  FlashcardItem,
  ExamAttemptRecord,
  MistakeRecord,
  BookProgressRecord,
  StudyPreferences,
  VocabTopicLesson,
  VocabUnitIndexEntry,
  GrammarChapterGroup,
  GrammarLessonPoint,
} from './types';
import { db, DEFAULT_PREFS, initDatabaseIfNeeded, savePrefs } from './db/database';
import { assetUrl } from './utils/study';
import { AppShell } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { VocabView, type VocabSourceTab } from './components/VocabView';
import { GrammarView } from './components/GrammarView';
import { ExamRoomView } from './components/ExamRoomView';
import { SettingsView } from './components/SettingsView';
import { BlossomFX } from './components/BlossomFX';
import { AnswerReactionFX } from './components/AnswerReactionFX';

interface GrammarDataset {
  chapters: GrammarChapterGroup[];
  points: GrammarLessonPoint[];
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [prefs, setPrefs] = useState<StudyPreferences>(DEFAULT_PREFS);
  const [exams, setExams] = useState<MockExam[]>([]);
  const [vocabTopics, setVocabTopics] = useState<VocabTopicLesson[]>([]);
  const [vocabUnitIndex, setVocabUnitIndex] = useState<VocabUnitIndexEntry[]>([]);
  const [grammarData, setGrammarData] = useState<GrammarDataset>({ chapters: [], points: [] });

  const [flashcards, setFlashcards] = useState<FlashcardItem[]>([]);
  const [attempts, setAttempts] = useState<ExamAttemptRecord[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [bookProgress, setBookProgress] = useState<BookProgressRecord[]>([]);

  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [vocabInitialTab, setVocabInitialTab] = useState<VocabSourceTab>('topics');
  const [ready, setReady] = useState(false);

  const reloadLocalData = useCallback(async () => {
    const p = await initDatabaseIfNeeded();
    const [fc, att, mis, bp] = await Promise.all([
      db.flashcards.toArray(),
      db.examAttempts.toArray(),
      db.mistakes.orderBy('createdAt').reverse().toArray(),
      db.bookProgress.toArray(),
    ]);
    setPrefs(p);
    setFlashcards(fc);
    setAttempts(att);
    setMistakes(mis);
    setBookProgress(bp);
  }, []);

  useEffect(() => {
    let mounted = true;
    const safeFetchJson = <T,>(path: string, fallback: T): Promise<T> =>
      fetch(assetUrl(path))
        .then((r) => (r.ok ? (r.json() as Promise<T>) : fallback))
        .catch(() => fallback);

    Promise.all([
      reloadLocalData(),
      safeFetchJson<MockExam[]>('data/exams.json', []),
      safeFetchJson<VocabTopicLesson[]>('data/vocab-topics.json', []),
      safeFetchJson<VocabUnitIndexEntry[]>('data/vocab-units-index.json', []),
      safeFetchJson<GrammarDataset>('data/grammar-lessons.json', { chapters: [], points: [] }),
    ])
      .then(([, loadedExams, loadedTopics, loadedUnitIndex, loadedGrammar]) => {
        if (!mounted) return;
        const normalized = loadedExams.map((ex) => ({
          ...ex,
          listeningAudio: ex.listeningAudio ? assetUrl(ex.listeningAudio) : undefined,
          speakingAudio: ex.speakingAudio ? assetUrl(ex.speakingAudio) : undefined,
          writing: ex.writing.map((w) => ({
            ...w,
            image: w.image ? assetUrl(w.image) : undefined,
          })),
          speaking: {
            ...ex.speaking,
            q94: {
              ...ex.speaking.q94,
              image: ex.speaking.q94.image ? assetUrl(ex.speaking.q94.image) : undefined,
            },
          },
        }));
        setExams(normalized);
        setVocabTopics(loadedTopics);
        setVocabUnitIndex(loadedUnitIndex);
        setGrammarData(loadedGrammar);
        setReady(true);
      })
      .catch(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, [reloadLocalData]);

  // Apply theme, cute effects, hanzi font, and hanzi scale cleanly on document root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-cute', prefs.cuteEffects ? 'on' : 'off');
    root.setAttribute('data-hanzi-font', prefs.hanziFont);
    root.style.setProperty('--hanzi-scale', String(prefs.hanziScale));
  }, [prefs.theme, prefs.cuteEffects, prefs.hanziFont, prefs.hanziScale]);

  const handleUpdatePrefs = async (partial: Partial<StudyPreferences>) => {
    const next = await savePrefs(partial);
    setPrefs(next);
  };

  const handleToggleMastered = async (id: string) => {
    const current = prefs.masteredIds ?? [];
    const exists = current.includes(id);
    const nextIds = exists ? current.filter((x) => x !== id) : [...current, id];
    await handleUpdatePrefs({ masteredIds: nextIds });
  };

  const handleSaveWordNote = async (wordId: string, note: string) => {
    const nextNotes = { ...(prefs.wordNotes ?? {}) };
    if (note.trim()) nextNotes[wordId] = note.trim();
    else delete nextNotes[wordId];
    await handleUpdatePrefs({ wordNotes: nextNotes });
  };

  const handleSaveAttempt = async (attempt: ExamAttemptRecord) => {
    await db.examAttempts.put(attempt);
    setAttempts(await db.examAttempts.toArray());
  };

  const handleRecordMistakes = async (newMistakes: MistakeRecord[]) => {
    await db.mistakes.bulkPut(newMistakes);
    setMistakes(await db.mistakes.orderBy('createdAt').reverse().toArray());
  };

  const handleToggleMistakeMastered = async (id: string, mastered: boolean) => {
    await db.mistakes.update(id, { mastered });
    setMistakes(await db.mistakes.orderBy('createdAt').reverse().toArray());
  };

  const handleSaveBookProgress = async (next: BookProgressRecord) => {
    await db.bookProgress.put(next);
    setBookProgress(await db.bookProgress.toArray());
  };

  const handleReviewCard = async (updated: FlashcardItem) => {
    await db.flashcards.put(updated);
    setFlashcards(await db.flashcards.toArray());
  };

  const handleCreateFlashcard = async (data: {
    hanzi: string;
    pinyin: string;
    meaningVi: string;
    exampleZh?: string;
    exampleVi?: string;
    deck: string;
  }) => {
    const now = Date.now();
    const card: FlashcardItem = {
      id: `fc-${now}-${Math.random().toString(36).slice(2, 6)}`,
      hanzi: data.hanzi,
      pinyin: data.pinyin,
      meaningVi: data.meaningVi,
      exampleZh: data.exampleZh || '',
      exampleVi: data.exampleVi || '',
      deck: data.deck,
      interval: 0,
      repetition: 0,
      easeFactor: 2.5,
      dueDate: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.flashcards.put(card);
    setFlashcards(await db.flashcards.toArray());
  };

  const handleDeleteFlashcard = async (id: string) => {
    await db.flashcards.delete(id);
    setFlashcards(await db.flashcards.toArray());
  };

  const activeMistakesCount = mistakes.filter((m) => !m.mastered).length;
  const masteredIds = prefs.masteredIds ?? [];

  if (!ready) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--canvas)] text-[var(--ink-secondary)]">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-[16px] bg-[var(--surface-blush)] flex items-center justify-center mx-auto">
            <span className="font-serif font-bold text-2xl text-[var(--sakura)]">梅</span>
          </div>
          <div className="text-[13.5px] font-medium">Đang tải dữ liệu HSK 7–9…</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <BlossomFX enabled={prefs.cuteEffects} />
      <AnswerReactionFX enabled={prefs.cuteEffects} />
      <AppShell
        activeTab={activeTab === 'flashcards' ? 'vocab' : activeTab}
        onTabChange={(tab) => {
          if (tab === 'flashcards') {
            setVocabInitialTab('srs');
            setActiveTab('vocab');
          } else {
            if (tab === 'vocab' && activeTab !== 'vocab') {
              setVocabInitialTab('topics');
            }
            setActiveTab(tab);
          }
          if (tab !== 'exams') setSelectedExamId(null);
        }}
        prefs={prefs}
        onUpdatePrefs={handleUpdatePrefs}
        mistakesCount={activeMistakesCount}
      >
        {activeTab === 'dashboard' && (
          <DashboardView
            prefs={prefs}
            exams={exams}
            attempts={attempts}
            flashcards={flashcards}
            mistakes={mistakes}
            vocabTopicsCount={vocabTopics.length}
            vocabWordsTotal={
              vocabTopics.reduce((acc, t) => acc + t.words.length, 0) +
              vocabUnitIndex.reduce((acc, u) => acc + u.wordCount, 0)
            }
            vocabUnitsCount={vocabUnitIndex.length}
            grammarPointsTotal={grammarData.points.length}
            masteredIds={masteredIds}
            onNavigate={(tab) => {
              if (tab === 'flashcards') {
                setVocabInitialTab('srs');
                setActiveTab('vocab');
              } else {
                if (tab === 'vocab') setVocabInitialTab('topics');
                setActiveTab(tab);
              }
            }}
            onStartExam={(examId) => {
              setSelectedExamId(examId);
              setActiveTab('exams');
            }}
          />
        )}

        {(activeTab === 'vocab' || activeTab === 'flashcards') && (
          <VocabView
            topics={vocabTopics}
            unitIndex={vocabUnitIndex}
            flashcards={flashcards}
            showPinyin={prefs.showPinyin}
            initialSourceTab={vocabInitialTab}
            masteredIds={masteredIds}
            wordNotes={prefs.wordNotes ?? {}}
            cuteEffects={prefs.cuteEffects}
            bookProgressList={bookProgress}
            onTogglePinyin={() => handleUpdatePrefs({ showPinyin: !prefs.showPinyin })}
            onToggleMastered={handleToggleMastered}
            onSaveWordNote={handleSaveWordNote}
            onSaveBookProgress={handleSaveBookProgress}
            onReviewCard={handleReviewCard}
            onDeleteCard={handleDeleteFlashcard}
            onCreateFlashcard={handleCreateFlashcard}
          />
        )}

        {activeTab === 'grammar' && (
          <GrammarView
            chapters={grammarData.chapters}
            points={grammarData.points}
            masteredIds={masteredIds}
            cuteEffects={prefs.cuteEffects}
            bookProgressList={bookProgress}
            onToggleMastered={handleToggleMastered}
            onSaveBookProgress={handleSaveBookProgress}
            onCreateFlashcard={handleCreateFlashcard}
          />
        )}

        {activeTab === 'exams' && (
          <ExamRoomView
            exams={exams}
            selectedExamId={selectedExamId}
            attempts={attempts}
            mistakes={mistakes}
            onSelectExam={setSelectedExamId}
            onSaveAttempt={handleSaveAttempt}
            onRecordMistakes={handleRecordMistakes}
            onToggleMistakeMastered={handleToggleMistakeMastered}
            onAddQuickFlashcard={(hanzi, meaningVi, deck) =>
              handleCreateFlashcard({ hanzi, pinyin: '', meaningVi, deck })
            }
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            prefs={prefs}
            onUpdatePrefs={handleUpdatePrefs}
            onDataReloaded={reloadLocalData}
          />
        )}
      </AppShell>
    </>
  );
}

export default App;
