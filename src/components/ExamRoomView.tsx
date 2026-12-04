import React, { useEffect, useMemo, useState } from 'react';
import {
  Headphones,
  BookOpenCheck,
  PenTool,
  Languages,
  Mic,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ChevronLeft,
  AlertCircle,
  Sparkles,
  Check,
  Highlighter,
  Plus,
} from 'lucide-react';
import type { MockExam, ExamAttemptRecord, MistakeRecord, SkillKey } from '../types';
import { AudioPlayer } from './AudioPlayer';
import { VoiceRecorder } from './VoiceRecorder';
import { MochiMascot } from './MochiMascot';
import { triggerBlossomShower } from './BlossomFX';
import { countChineseChars, formatDuration, isShortAnswerCorrect } from '../utils/study';

interface ExamRoomViewProps {
  exams: MockExam[];
  selectedExamId: string | null;
  attempts: ExamAttemptRecord[];
  mistakes: MistakeRecord[];
  onSelectExam: (examId: string | null) => void;
  onSaveAttempt: (attempt: ExamAttemptRecord) => Promise<void>;
  onRecordMistakes: (newMistakes: MistakeRecord[]) => Promise<void>;
  onToggleMistakeMastered: (id: string, mastered: boolean) => Promise<void>;
  onAddQuickFlashcard: (hanzi: string, meaningVi: string, deck: string) => Promise<void>;
}

const SKILL_TABS: { key: SkillKey; label: string; zh: string; range: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'listening', label: 'Nghe', zh: '听力', range: '1–40', icon: Headphones },
  { key: 'reading', label: 'Đọc', zh: '阅读', range: '41–87', icon: BookOpenCheck },
  { key: 'writing', label: 'Viết', zh: '写作', range: '88–89', icon: PenTool },
  { key: 'translation', label: 'Dịch', zh: '翻译', range: '90–91', icon: Languages },
  { key: 'speaking', label: 'Nói', zh: '口试', range: '92–98', icon: Mic },
];

export const ExamRoomView: React.FC<ExamRoomViewProps> = ({
  exams,
  selectedExamId,
  attempts,
  mistakes,
  onSelectExam,
  onSaveAttempt,
  onRecordMistakes,
  onToggleMistakeMastered,
  onAddQuickFlashcard,
}) => {
  const [lobbyTab, setLobbyTab] = useState<'exams' | 'mistakes'>('exams');
  const [mode, setMode] = useState<'practice' | 'exam'>('practice');
  const [activeSkill, setActiveSkill] = useState<SkillKey>('listening');
  const [activeReadingBlock, setActiveReadingBlock] = useState<string>('r1-1');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [revealAnswers, setRevealAnswers] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [highlightedParas, setHighlightedParas] = useState<Record<string, boolean>>({});
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const activeExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) ?? null,
    [exams, selectedExamId]
  );

  // Load saved attempt when opening an exam
  useEffect(() => {
    if (!activeExam) return;
    const existing = attempts.find((a) => a.examId === activeExam.id);
    if (existing) {
      setAnswers(existing.answers || {});
      setSubmitted(existing.submitted);
      setMode(existing.mode);
      setElapsedSec(existing.durationSec || 0);
      setRevealAnswers(existing.submitted);
    } else {
      setAnswers({});
      setSubmitted(false);
      setElapsedSec(0);
      setRevealAnswers(false);
    }
    setActiveSkill('listening');
    setActiveReadingBlock('r1-1');
  }, [activeExam?.id]);

  // Timer tick while inside exam
  useEffect(() => {
    if (!activeExam || submitted) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [activeExam?.id, submitted]);

  // Persist answers gently
  const updateAnswer = (qKey: string, val: string) => {
    setAnswers((prev) => {
      const next = { ...prev, [qKey]: val };
      if (activeExam) {
        onSaveAttempt({
          id: `attempt-${activeExam.id}`,
          examId: activeExam.id,
          examTitle: activeExam.title,
          mode,
          answers: next,
          submitted,
          durationSec: elapsedSec,
          updatedAt: Date.now(),
        });
      }
      return next;
    });
  };

  const evaluateExam = async () => {
    if (!activeExam) return;
    let scoreL = 0;
    let totalL = 0;
    let scoreR = 0;
    let totalR = 0;
    const newMistakes: MistakeRecord[] = [];
    const now = Date.now();

    // Grade Listening 1–40
    for (const q of activeExam.listening) {
      if (!q.answer) continue;
      totalL++;
      const ua = (answers[String(q.id)] || '').trim();
      const correct =
        q.type === 'fill'
          ? isShortAnswerCorrect(ua, q.answer)
          : ua.toUpperCase() === q.answer.toUpperCase();
      if (correct) {
        scoreL++;
      } else if (ua) {
        newMistakes.push({
          id: `${activeExam.id}-q${q.id}`,
          examId: activeExam.id,
          examTitle: activeExam.title,
          questionId: q.id,
          skill: 'listening',
          prompt: q.prompt,
          userAnswer: ua,
          correctAnswer: q.answer,
          mastered: false,
          createdAt: now,
        });
      }
    }

    // Grade Reading Part 1 (41–68)
    for (const p of activeExam.reading.part1) {
      for (const q of p.questions) {
        if (!q.answer) continue;
        totalR++;
        const ua = (answers[String(q.id)] || '').trim();
        if (ua.toUpperCase() === q.answer.toUpperCase()) {
          scoreR++;
        } else if (ua) {
          newMistakes.push({
            id: `${activeExam.id}-q${q.id}`,
            examId: activeExam.id,
            examTitle: activeExam.title,
            questionId: q.id,
            skill: 'reading',
            prompt: q.prompt,
            userAnswer: ua,
            correctAnswer: q.answer,
            mastered: false,
            createdAt: now,
          });
        }
      }
    }

    // Grade Reading Part 2 (69–73)
    if (activeExam.reading.part2) {
      for (const slot of activeExam.reading.part2.slots) {
        if (slot.type === 'blank' && slot.questionId && slot.answer) {
          totalR++;
          const ua = (answers[String(slot.questionId)] || '').trim();
          if (ua.toUpperCase() === slot.answer.toUpperCase()) {
            scoreR++;
          } else if (ua) {
            newMistakes.push({
              id: `${activeExam.id}-q${slot.questionId}`,
              examId: activeExam.id,
              examTitle: activeExam.title,
              questionId: slot.questionId,
              skill: 'reading',
              prompt: `Sắp xếp đoạn văn — Vị trí câu ${slot.questionId}`,
              userAnswer: ua,
              correctAnswer: slot.answer,
              mastered: false,
              createdAt: now,
            });
          }
        }
      }
    }

    // Grade Reading Part 3 (74–87)
    for (const p of activeExam.reading.part3) {
      for (const q of p.questions) {
        if (!q.answer) continue;
        totalR++;
        const ua = (answers[String(q.id)] || '').trim();
        if (isShortAnswerCorrect(ua, q.answer)) {
          scoreR++;
        } else if (ua) {
          newMistakes.push({
            id: `${activeExam.id}-q${q.id}`,
            examId: activeExam.id,
            examTitle: activeExam.title,
            questionId: q.id,
            skill: 'reading',
            prompt: q.prompt,
            userAnswer: ua,
            correctAnswer: q.answer,
            mastered: false,
            createdAt: now,
          });
        }
      }
    }

    setSubmitted(true);
    setRevealAnswers(true);

    await onSaveAttempt({
      id: `attempt-${activeExam.id}`,
      examId: activeExam.id,
      examTitle: activeExam.title,
      mode,
      answers,
      submitted: true,
      scoreListening: scoreL,
      totalListening: totalL,
      scoreReading: scoreR,
      totalReading: totalR,
      durationSec: elapsedSec,
      updatedAt: now,
    });

    if (newMistakes.length > 0) {
      await onRecordMistakes(newMistakes);
    }
    triggerBlossomShower(28);
    setSavedNotice(
      activeExam.hasAnswerKey
        ? `Đã chấm điểm: Nghe ${scoreL}/${totalL} · Đọc ${scoreR}/${totalR}${newMistakes.length ? ` (đã lưu ${newMistakes.length} câu sai vào Sổ lỗi sai)` : ''}`
        : 'Đã lưu toàn bộ bài làm của bạn (đề tự luyện chưa có đáp án chấm tự động).'
    );
  };

  // ==================== LOBBY VIEW ====================
  if (!activeExam) {
    const activeMistakes = mistakes.filter((m) => !m.mastered);
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-bold tracking-tight text-[var(--ink-primary)]">
              Phòng Thi Thử HSK 7–9 · 模拟考场
            </h1>
            <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
              Chọn bộ đề đầy đủ 98 câu (Nghe – Đọc – Viết – Dịch – Nói) hoặc ôn tập lại các câu đã làm sai.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-[13px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] self-start">
            <button
              onClick={() => setLobbyTab('exams')}
              className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold cursor-pointer ${
                lobbyTab === 'exams'
                  ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              Bộ đề thi ({exams.length})
            </button>
            <button
              onClick={() => setLobbyTab('mistakes')}
              className={`px-4 py-2 rounded-[10px] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                lobbyTab === 'mistakes'
                  ? 'bg-[var(--surface)] text-[var(--sakura)] shadow-[var(--shadow-card)]'
                  : 'text-[var(--ink-secondary)]'
              }`}
            >
              <span>Sổ lỗi sai · 错题本</span>
              {activeMistakes.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[var(--sakura)] text-white text-[11px] tabular-nums">
                  {activeMistakes.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {lobbyTab === 'exams' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {exams.map((exam) => {
              const att = attempts.find((a) => a.examId === exam.id);
              const answered = att
                ? Object.keys(att.answers).filter((k) => !k.endsWith('_done') && att.answers[k]).length
                : 0;
              return (
                <div key={exam.id} className="sakura-card-lift p-5 sm:p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] text-[11.5px] font-semibold">
                        {exam.badge}
                      </span>
                      {att?.submitted && exam.hasAnswerKey && (
                        <span className="text-[12px] font-semibold text-[var(--correct)] tabular-nums">
                          Đọc {att.scoreReading}/{att.totalReading}
                        </span>
                      )}
                    </div>

                    <div>
                      <h2 className="text-[16.5px] font-bold text-[var(--ink-primary)] leading-snug">
                        {exam.title}
                      </h2>
                      <p className="text-[13px] text-[var(--ink-secondary)] mt-1 leading-relaxed">
                        {exam.subtitle}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {['Nghe 40', 'Đọc 47', 'Viết 2', 'Dịch 2', 'Nói 7'].map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] px-2 py-0.5 rounded-[7px] bg-[var(--surface-tinted)] text-[var(--ink-secondary)] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
                      <span>Đã trả lời</span>
                      <span>{answered} / 98 câu</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--sakura)] rounded-full"
                        style={{ width: `${Math.min(100, Math.round((answered / 98) * 100))}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        onClick={() => {
                          setMode('practice');
                          onSelectExam(exam.id);
                        }}
                        className="h-10 rounded-[11px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold cursor-pointer"
                      >
                        Luyện tập
                      </button>
                      <button
                        onClick={() => {
                          setMode('exam');
                          onSelectExam(exam.id);
                        }}
                        className="h-10 rounded-[11px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[var(--ink-primary)] text-[13px] font-semibold cursor-pointer"
                      >
                        Thi bấm giờ
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {mistakes.length === 0 ? (
              <div className="sakura-card p-10 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-[var(--sakura)] mx-auto" />
                <div className="font-semibold text-[15px]">Sổ lỗi sai đang trống</div>
                <p className="text-[13px] text-[var(--ink-secondary)] max-w-md mx-auto">
                  Khi bạn nộp bài trong Mock Đề 1 hoặc Mock Đề 3, mọi câu làm sai sẽ tự động được gom về đây để ôn lại.
                </p>
              </div>
            ) : (
              mistakes.map((m) => (
                <div
                  key={m.id}
                  className={`sakura-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    m.mastered ? 'opacity-60' : ''
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                      <span className="px-2 py-0.5 rounded-full bg-[var(--surface-blush)] text-[var(--sakura)] font-semibold">
                        {m.examTitle.split('—')[0]} · Câu {m.questionId}
                      </span>
                      <span className="text-[var(--ink-muted)]">
                        {m.skill === 'listening' ? 'Nghe hiểu (听力)' : 'Đọc hiểu (阅读)'}
                      </span>
                    </div>
                    <p className="hanzi text-[15px] text-[var(--ink-primary)]">{m.prompt}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[13px]">
                      <span className="text-[var(--wrong)] font-medium">
                        Bạn chọn: <strong className="hanzi">{m.userAnswer}</strong>
                      </span>
                      <span className="text-[var(--correct)] font-semibold">
                        Đáp án đúng: <strong className="hanzi">{m.correctAnswer}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() =>
                        onAddQuickFlashcard(
                          m.correctAnswer,
                          `Đáp án câu ${m.questionId} (${m.examTitle.split('—')[0]})`,
                          'Sổ lỗi sai'
                        )
                      }
                      className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12px] font-medium text-[var(--ink-primary)] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 text-[var(--sakura)]" />
                      <span>Tạo thẻ</span>
                    </button>
                    <button
                      onClick={() => onToggleMistakeMastered(m.id, !m.mastered)}
                      className={`h-9 px-3 rounded-[10px] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                        m.mastered
                          ? 'bg-[var(--correct-bg)] text-[var(--correct)]'
                          : 'bg-[var(--surface-blush)] text-[var(--sakura)]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{m.mastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  // ==================== ACTIVE EXAM ROOM ====================
  const answeredTotal = Object.keys(answers).filter((k) => !k.endsWith('_done') && answers[k]).length;

  const readingBlocks = [
    ...activeExam.reading.part1.map((p, idx) => ({ id: p.id, label: `Bài ${idx + 1} (${p.range})` })),
    ...(activeExam.reading.part2 ? [{ id: 'r2', label: 'Sắp xếp (69–73)' }] : []),
    ...activeExam.reading.part3.map((p, idx) => ({ id: p.id, label: `Tự luận ${idx + 1} (${p.range})` })),
  ];

  const currentR1 = activeExam.reading.part1.find((p) => p.id === activeReadingBlock);
  const currentR3 = activeExam.reading.part3.find((p) => p.id === activeReadingBlock);

  const toggleParaHighlight = (key: string) => {
    setHighlightedParas((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      {/* Top Exam Control Bar */}
      <div className="sakura-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => onSelectExam(null)}
            className="w-9 h-9 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] flex items-center justify-center text-[var(--ink-secondary)] shrink-0 cursor-pointer"
            aria-label="Quay lại danh sách đề"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="font-semibold text-[14.5px] text-[var(--ink-primary)] truncate">
              {activeExam.title}
            </div>
            <div className="flex items-center gap-2.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
              <span className="inline-flex items-center gap-1 text-[var(--sakura)] font-medium">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(elapsedSec)}
              </span>
              <span>·</span>
              <span>{answeredTotal}/98 câu</span>
              <span>·</span>
              <span>{mode === 'practice' ? 'Luyện tập' : 'Thi bấm giờ'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'practice' && activeExam.hasAnswerKey && (
            <button
              onClick={() => setRevealAnswers((r) => !r)}
              className="h-9 px-3 rounded-[10px] bg-[var(--surface-tinted)] hover:bg-[var(--surface-blush)] text-[12.5px] font-medium text-[var(--ink-secondary)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {revealAnswers ? <EyeOff className="w-4 h-4 text-[var(--sakura)]" /> : <Eye className="w-4 h-4 text-[var(--sakura)]" />}
              <span className="hidden sm:inline">{revealAnswers ? 'Ẩn đáp án' : 'Xem đáp án'}</span>
            </button>
          )}
          <button
            onClick={evaluateExam}
            className="h-9 px-4 rounded-[10px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{submitted ? 'Chấm lại' : 'Nộp bài & Chấm'}</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-[16px] bg-[var(--correct-bg)] border border-[var(--correct)]/25 px-4 py-3 text-[13px] font-medium text-[var(--correct)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <MochiMascot mood="celebrate" size="sm" />
            <span>{savedNotice}</span>
          </div>
          <button onClick={() => setSavedNotice(null)} className="text-xs underline shrink-0 cursor-pointer">
            Đóng
          </button>
        </div>
      )}

      {/* 5-Skill Navigation Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
        {SKILL_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeSkill === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setActiveSkill(t.key)}
              className={`shrink-0 h-10 px-3.5 rounded-[12px] text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer ${
                active
                  ? 'bg-[var(--sakura)] text-white shadow-[var(--shadow-card)]'
                  : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)] hover:text-[var(--sakura)]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              <span className={`text-[11.5px] font-serif ${active ? 'text-white/85' : 'text-[var(--ink-muted)]'}`}>
                {t.zh} · {t.range}
              </span>
            </button>
          );
        })}
      </div>

      {/* ==================== SKILL 1: LISTENING (1–40) ==================== */}
      {activeSkill === 'listening' && (
        <div className="space-y-4">
          {activeExam.listeningAudio ? (
            <AudioPlayer
              src={activeExam.listeningAudio}
              title={`Audio Nghe hiểu · ${activeExam.title.split('—')[0]}`}
              allowControls={mode === 'practice'}
            />
          ) : (
            <div className="rounded-[14px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] px-4 py-3 text-[13px] text-[var(--ink-secondary)] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[var(--sakura)] shrink-0" />
              <span>Đề này chưa có file MP3 trong thư mục (Mock Đề 3 đã tích hợp sẵn đầy đủ `File nghe.mp3` & `File noi.mp3`).</span>
            </div>
          )}

          {/* Part 1: True / False (1–10) */}
          <div className="sakura-card p-5 space-y-3">
            <h3 className="text-[14px] font-semibold text-[var(--sakura)]">
              第一部分 · Câu 1–10: Nghe và phán đoán Đúng (√) / Sai (×)
            </h3>
            <div className="divide-y divide-[var(--border-subtle)]">
              {activeExam.listening
                .filter((q) => q.part === 1)
                .map((q) => {
                  const ua = answers[String(q.id)] || '';
                  const showCheck = (submitted || revealAnswers) && Boolean(q.answer);
                  const isOk = showCheck && ua === q.answer;
                  return (
                    <div key={q.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-[8px] bg-[var(--surface-tinted)] text-[var(--sakura)] font-bold text-[12.5px] flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                          {q.id}
                        </span>
                        <p className="hanzi text-[15px] text-[var(--ink-primary)]">{q.prompt}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        {[
                          { code: 'T', label: 'Đúng √' },
                          { code: 'F', label: 'Sai ×' },
                        ].map((opt) => {
                          const selected = ua === opt.code;
                          let cls =
                            'bg-[var(--surface-tinted)] text-[var(--ink-secondary)] hover:bg-[var(--surface-blush)]';
                          if (selected) cls = 'bg-[var(--sakura)] text-white';
                          if (showCheck && q.answer === opt.code) {
                            cls = 'bg-[var(--correct)] text-white';
                          } else if (showCheck && selected && !isOk) {
                            cls = 'bg-[var(--wrong)] text-white';
                          }
                          return (
                            <button
                              key={opt.code}
                              onClick={() => updateAnswer(String(q.id), opt.code)}
                              className={`h-9 px-3.5 rounded-[10px] text-[12.5px] font-semibold cursor-pointer ${cls}`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Part 2 & 3: MCQ & Fill-in-the-blank (11–40) */}
          {[2, 3].map((partNo) => (
            <div key={partNo} className="sakura-card p-5 space-y-4">
              <h3 className="text-[14px] font-semibold text-[var(--sakura)]">
                {partNo === 2
                  ? '第二部分 · Câu 11–22: Đối thoại & Phỏng vấn (Trắc nghiệm & Điền từ)'
                  : '第三部分 · Câu 23–40: Đoạn văn & Bài giảng (Trắc nghiệm & Điền từ)'}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeExam.listening
                  .filter((q) => q.part === partNo)
                  .map((q) => {
                    const ua = answers[String(q.id)] || '';
                    const showCheck = (submitted || revealAnswers) && Boolean(q.answer);
                    return (
                      <div
                        key={q.id}
                        className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--canvas)]/60 p-4 space-y-2.5"
                      >
                        <div className="flex items-start gap-2">
                          <span className="w-7 h-7 rounded-[8px] bg-[var(--surface-blush)] text-[var(--sakura)] font-bold text-[12.5px] flex items-center justify-center shrink-0 tabular-nums">
                            {q.id}
                          </span>
                          <p className="hanzi text-[14.5px] text-[var(--ink-primary)] pt-0.5">
                            {q.prompt}
                          </p>
                        </div>

                        {q.type === 'mcq' && q.options ? (
                          <div className="space-y-1.5 pl-1">
                            {Object.entries(q.options).map(([letter, text]) => {
                              const selected = ua === letter;
                              let style =
                                'bg-[var(--surface)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                              if (selected) {
                                style = 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]';
                              }
                              if (showCheck && q.answer === letter) {
                                style = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                              } else if (showCheck && selected && q.answer !== letter) {
                                style = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                              }
                              return (
                                <button
                                  key={letter}
                                  onClick={() => updateAnswer(String(q.id), letter)}
                                  className={`w-full text-left px-3 py-2 rounded-[10px] border text-[13.5px] flex items-start gap-2.5 cursor-pointer ${style}`}
                                >
                                  <span className="font-bold shrink-0">{letter}.</span>
                                  <span className="hanzi leading-snug">{text}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-2 pl-1">
                            <input
                              type="text"
                              value={ua}
                              onChange={(e) => updateAnswer(String(q.id), e.target.value)}
                              placeholder="Nhập đáp án chữ Hán nghe được..."
                              className="sakura-input w-full h-10 px-3 text-[14px] hanzi"
                            />
                            {showCheck && q.answer && (
                              <div className="text-[12.5px] font-medium text-[var(--correct)] flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>Đáp án chuẩn: <strong className="hanzi">{q.answer}</strong></span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================== SKILL 2: READING (41–87) ==================== */}
      {activeSkill === 'reading' && (
        <div className="space-y-4">
          {/* Sub-navigation between Reading passages */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {readingBlocks.map((b) => (
              <button
                key={b.id}
                onClick={() => setActiveReadingBlock(b.id)}
                className={`shrink-0 h-9 px-3 rounded-[10px] text-[12.5px] font-semibold cursor-pointer ${
                  activeReadingBlock === b.id
                    ? 'bg-[var(--surface-blush)] text-[var(--sakura)] border border-[var(--sakura)]/30'
                    : 'bg-[var(--surface)] text-[var(--ink-secondary)] shadow-[var(--shadow-card)]'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          {/* Reading Part 1: Split-view Passage + Questions (41–68) */}
          {currentR1 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Passage (Pinned on iPad/PC, click paragraph to highlight!) */}
              <article className="lg:col-span-7 sakura-card p-5 sm:p-6 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[13px] font-semibold text-[var(--sakura)]">
                    第一部分 · Bài đọc câu {currentR1.range}
                  </span>
                  <span className="text-[11.5px] text-[var(--ink-muted)] inline-flex items-center gap-1">
                    <Highlighter className="w-3.5 h-3.5 text-[var(--sakura)]" />
                    Chạm đoạn văn để tô sáng
                  </span>
                </div>
                <div className="space-y-3.5">
                  {currentR1.passage.split('\n\n').map((para, idx) => {
                    const pKey = `${currentR1.id}-p${idx}`;
                    const hl = Boolean(highlightedParas[pKey]);
                    return (
                      <p
                        key={pKey}
                        onClick={() => toggleParaHighlight(pKey)}
                        className={`hanzi indent-8 rounded-[10px] px-2.5 py-1.5 cursor-pointer select-text transition-colors ${
                          hl ? 'bg-[var(--surface-blush)]/75' : 'hover:bg-[var(--surface-tinted)]/60'
                        }`}
                      >
                        {para}
                      </p>
                    );
                  })}
                </div>
              </article>

              {/* Right: Questions */}
              <div className="lg:col-span-5 space-y-3.5">
                {currentR1.questions.map((q) => {
                  const ua = answers[String(q.id)] || '';
                  const showCheck = (submitted || revealAnswers) && Boolean(q.answer);
                  return (
                    <div key={q.id} className="sakura-card p-4 space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <span className="w-7 h-7 rounded-[8px] bg-[var(--surface-blush)] text-[var(--sakura)] font-bold text-[12.5px] flex items-center justify-center shrink-0 tabular-nums">
                          {q.id}
                        </span>
                        <p className="hanzi text-[15px] font-medium text-[var(--ink-primary)] pt-0.5">
                          {q.prompt}
                        </p>
                      </div>
                      <div className="space-y-1.5">
                        {Object.entries(q.options).map(([letter, text]) => {
                          const selected = ua === letter;
                          let style =
                            'bg-[var(--canvas)] border-[var(--border-subtle)] hover:border-[var(--sakura)]';
                          if (selected) {
                            style = 'bg-[var(--surface-blush)] border-[var(--sakura)] text-[var(--sakura)]';
                          }
                          if (showCheck && q.answer === letter) {
                            style = 'bg-[var(--correct-bg)] border-[var(--correct)] text-[var(--correct)]';
                          } else if (showCheck && selected && q.answer !== letter) {
                            style = 'bg-[var(--wrong-bg)] border-[var(--wrong)] text-[var(--wrong)]';
                          }
                          return (
                            <button
                              key={letter}
                              onClick={() => updateAnswer(String(q.id), letter)}
                              className={`w-full text-left px-3 py-2.5 rounded-[10px] border text-[13.5px] flex items-start gap-2.5 cursor-pointer ${style}`}
                            >
                              <span className="font-bold shrink-0">{letter}.</span>
                              <span className="hanzi leading-snug">{text}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reading Part 2: Paragraph Ordering (69–73) */}
          {activeReadingBlock === 'r2' && activeExam.reading.part2 && (
            <div className="space-y-4">
              <div className="sakura-card p-5 space-y-4">
                <div>
                  <h3 className="text-[14.5px] font-semibold text-[var(--sakura)]">
                    第二部分 · Câu 69–73: Sắp xếp thứ tự đoạn văn (段落排序)
                  </h3>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] mt-0.5">
                    Chọn chữ cái đoạn văn phù hợp (A–G) cho từng vị trí trống theo mạch logic:
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activeExam.reading.part2.slots.map((slot, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && <span className="text-[var(--ink-muted)] font-bold">→</span>}
                      {slot.type === 'fixed' ? (
                        <div className="px-4 h-11 rounded-[12px] bg-[var(--surface-blush)] text-[var(--sakura)] font-bold text-[15px] flex items-center justify-center border border-[var(--sakura)]/30">
                          {slot.letter} (Cố định)
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1">
                          <label className="text-[11px] font-semibold text-[var(--ink-muted)] tabular-nums">
                            Câu {slot.questionId}
                          </label>
                          <select
                            value={answers[String(slot.questionId)] || ''}
                            onChange={(e) => updateAnswer(String(slot.questionId), e.target.value)}
                            className="sakura-input h-10 px-3 font-bold text-[14px] text-center cursor-pointer"
                          >
                            <option value="">--</option>
                            {Object.keys(activeExam.reading.part2!.paragraphs).map((letter) => (
                              <option key={letter} value={letter}>
                                {letter}
                              </option>
                            ))}
                          </select>
                          {(submitted || revealAnswers) && slot.answer && (
                            <span
                              className={`text-[11.5px] font-bold ${
                                answers[String(slot.questionId)] === slot.answer
                                  ? 'text-[var(--correct)]'
                                  : 'text-[var(--wrong)]'
                              }`}
                            >
                              Đáp án: {slot.answer}
                            </span>
                          )}
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {Object.entries(activeExam.reading.part2.paragraphs).map(([letter, text]) => (
                  <div key={letter} className="sakura-card p-4 space-y-2">
                    <span className="inline-flex w-7 h-7 rounded-[8px] bg-[var(--surface-blush)] text-[var(--sakura)] font-bold text-[14px] items-center justify-center">
                      {letter}
                    </span>
                    <p className="hanzi text-[14.5px] text-[var(--ink-primary)]">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reading Part 3: Short Answer Passages (74–87) */}
          {currentR3 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <article className="lg:col-span-7 sakura-card p-5 sm:p-6 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto space-y-3">
                <div className="pb-2 border-b border-[var(--border-subtle)] text-[13px] font-semibold text-[var(--sakura)]">
                  第三部分 · Bài đọc trả lời ngắn câu {currentR3.range}
                </div>
                <div className="space-y-3.5">
                  {currentR3.passage.split('\n\n').map((para, idx) => (
                    <p key={idx} className="hanzi indent-8 text-[var(--ink-primary)]">
                      {para}
                    </p>
                  ))}
                </div>
              </article>

              <div className="lg:col-span-5 space-y-3.5">
                {currentR3.questions.map((q) => {
                  const ua = answers[String(q.id)] || '';
                  const showCheck = (submitted || revealAnswers) && Boolean(q.answer);
                  const ok = showCheck && q.answer ? isShortAnswerCorrect(ua, q.answer) : false;
                  return (
                    <div key={q.id} className="sakura-card p-4 space-y-2.5">
                      <div className="flex items-start gap-2.5">
                        <span className="w-7 h-7 rounded-[8px] bg-[var(--surface-blush)] text-[var(--sakura)] font-bold text-[12.5px] flex items-center justify-center shrink-0 tabular-nums">
                          {q.id}
                        </span>
                        <p className="hanzi text-[14.5px] whitespace-pre-line text-[var(--ink-primary)] pt-0.5">
                          {q.prompt}
                        </p>
                      </div>
                      <input
                        type="text"
                        value={ua}
                        onChange={(e) => updateAnswer(String(q.id), e.target.value)}
                        placeholder="Nhập câu trả lời ngắn bằng tiếng Trung..."
                        className="sakura-input w-full h-10 px-3 text-[14px] hanzi"
                      />
                      {showCheck && q.answer && (
                        <div
                          className={`text-[12.5px] font-medium flex items-start gap-1.5 ${
                            ok ? 'text-[var(--correct)]' : 'text-[var(--sakura)]'
                          }`}
                        >
                          {ok ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--wrong)]" />
                          )}
                          <span>
                            Đáp án tham khảo: <strong className="hanzi">{q.answer}</strong>
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== SKILL 3: WRITING (88–89) ==================== */}
      {activeSkill === 'writing' && (
        <div className="space-y-5">
          {activeExam.writing.map((task) => {
            const val = answers[String(task.id)] || '';
            const counts = countChineseChars(val);
            const pct = Math.min(100, Math.round((counts.totalNonSpace / task.targetChars) * 100));
            return (
              <div key={task.id} className="sakura-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{task.title}</h3>
                    <p className="text-[12.5px] text-[var(--ink-muted)]">
                      Mục tiêu khoảng {task.targetChars} chữ Hán · Thời gian gợi ý {task.timeLimitMin} phút
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-[11px] bg-[var(--surface-blush)] text-[var(--sakura)] text-[13px] font-bold tabular-nums">
                    字数统计: {counts.totalNonSpace} / {task.targetChars} 字
                  </div>
                </div>

                <p className="hanzi text-[15px] bg-[var(--surface-tinted)] rounded-[12px] p-4">
                  {task.prompt}
                </p>

                {task.image && (
                  <div className="rounded-[14px] overflow-hidden border border-[var(--border-subtle)] bg-white p-2">
                    <img
                      src={task.image}
                      alt={`Biểu đồ câu ${task.id}`}
                      className="max-h-[420px] w-auto mx-auto object-contain rounded-[8px]"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <textarea
                    rows={task.id === 88 ? 7 : 13}
                    value={val}
                    onChange={(e) => updateAnswer(String(task.id), e.target.value)}
                    placeholder="Bắt đầu viết bài tiếng Trung của bạn tại đây (tự động lưu & đếm chữ Hán)..."
                    className="sakura-input w-full p-4 hanzi text-[15.5px] resize-y"
                  />
                  <div className="flex items-center justify-between text-[12px] text-[var(--ink-muted)] tabular-nums">
                    <span>Chữ Hán thuần: {counts.hanzi} · Tổng ký tự (gồm dấu câu): {counts.totalNonSpace}</span>
                    <span>{pct}% mục tiêu</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-tinted)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--sakura)] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== SKILL 4: TRANSLATION (90–91) ==================== */}
      {activeSkill === 'translation' && (
        <div className="space-y-5">
          {activeExam.translation.map((task) => {
            const val = answers[String(task.id)] || '';
            const counts = countChineseChars(val);
            return (
              <div key={task.id} className="sakura-card p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">{task.title}</h3>
                  <span className="text-[12.5px] font-semibold px-2.5 py-1 rounded-full bg-[var(--surface-tinted)] text-[var(--sakura)] tabular-nums">
                    {counts.totalNonSpace} 字
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-[14px] bg-[var(--surface-tinted)] p-4 space-y-2">
                    <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Văn bản gốc (Tiếng Việt)
                    </div>
                    <p className="text-[14px] leading-relaxed whitespace-pre-line text-[var(--ink-primary)]">
                      {task.sourceText}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Bản dịch tiếng Trung của bạn
                    </div>
                    <textarea
                      rows={9}
                      value={val}
                      onChange={(e) => updateAnswer(String(task.id), e.target.value)}
                      placeholder="Nhập bản dịch tiếng Trung tại đây..."
                      className="sakura-input w-full p-3.5 hanzi text-[15px] resize-y"
                    />
                  </div>
                </div>

                {(submitted || revealAnswers) && task.referenceAnswer && (
                  <div className="rounded-[14px] bg-[var(--correct-bg)] border border-[var(--correct)]/25 p-4 space-y-1.5">
                    <div className="text-[12px] font-semibold text-[var(--correct)]">
                      Bản dịch tham khảo chuẩn (参考答案)
                    </div>
                    <p className="hanzi text-[14.5px] whitespace-pre-line text-[var(--ink-primary)]">
                      {task.referenceAnswer}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== SKILL 5: SPEAKING & ORAL (92–98) ==================== */}
      {activeSkill === 'speaking' && (
        <div className="space-y-5">
          {activeExam.speakingAudio && (
            <AudioPlayer
              src={activeExam.speakingAudio}
              title={`Audio Khẩu ngữ (File noi.mp3) · ${activeExam.title.split('—')[0]}`}
              allowControls={mode === 'practice'}
            />
          )}

          {/* Oral Translation Q92–93 */}
          {activeExam.speaking.oralTranslation.map((task) => (
            <div key={task.id} className="sakura-card p-5 space-y-3.5">
              <h3 className="text-[15.5px] font-bold text-[var(--ink-primary)]">{task.title}</h3>
              <p className="text-[14px] leading-relaxed whitespace-pre-line bg-[var(--surface-tinted)] rounded-[12px] p-4">
                {task.sourceText}
              </p>
              <VoiceRecorder
                label={`Ghi âm bài phiên dịch câu ${task.id}`}
                onRecorded={() => updateAnswer(`${task.id}_done`, '1')}
              />
              {(submitted || revealAnswers) && task.referenceAnswer && (
                <div className="rounded-[12px] bg-[var(--correct-bg)] p-3.5 space-y-1">
                  <div className="text-[12px] font-semibold text-[var(--correct)]">Đáp án phiên dịch mẫu</div>
                  <p className="hanzi text-[14.5px]">{task.referenceAnswer}</p>
                </div>
              )}
            </div>
          ))}

          {/* Q94 Practical Speaking */}
          <div className="sakura-card p-5 space-y-3.5">
            <h3 className="text-[15.5px] font-bold text-[var(--ink-primary)]">
              {activeExam.speaking.q94.title}
            </h3>
            <p className="hanzi text-[15px] bg-[var(--surface-tinted)] rounded-[12px] p-4">
              {activeExam.speaking.q94.prompt}
            </p>
            {activeExam.speaking.q94.image && (
              <div className="rounded-[14px] overflow-hidden border border-[var(--border-subtle)] bg-white p-2">
                <img
                  src={activeExam.speaking.q94.image}
                  alt="Tài liệu đọc nói Câu 94"
                  className="max-h-[460px] w-auto mx-auto object-contain rounded-[8px]"
                />
              </div>
            )}
            <VoiceRecorder
              label="Ghi âm phần trình bày Câu 94 (3 phút)"
              onRecorded={() => updateAnswer('94_done', '1')}
            />
          </div>

          {/* Q95–98 Listen & Speak */}
          <div className="sakura-card p-5 space-y-3.5">
            <h3 className="text-[15.5px] font-bold text-[var(--ink-primary)]">
              {activeExam.speaking.listenAndSpeak.title}
            </h3>
            <p className="text-[13.5px] text-[var(--ink-secondary)]">
              {activeExam.speaking.listenAndSpeak.instructions}
            </p>
            <VoiceRecorder
              label="Ghi âm câu trả lời 95–98"
              onRecorded={() => updateAnswer('95_done', '1')}
            />
            {(submitted || revealAnswers) &&
              Object.keys(activeExam.speaking.listenAndSpeak.referenceAnswers).length > 0 && (
                <div className="rounded-[12px] bg-[var(--correct-bg)] p-4 space-y-1.5">
                  <div className="text-[12px] font-semibold text-[var(--correct)]">
                    Ý chính tham khảo phần Nghe trả lời (口语第2部分)
                  </div>
                  {Object.entries(activeExam.speaking.listenAndSpeak.referenceAnswers).map(([k, v]) => (
                    <div key={k} className="hanzi text-[14.5px]">
                      <strong>Câu {k}:</strong> {v}
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>
      )}
    </div>
  );
};
