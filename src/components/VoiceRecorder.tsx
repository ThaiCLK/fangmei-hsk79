import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, CheckCircle2 } from 'lucide-react';
import { formatDuration } from '../utils/study';

interface VoiceRecorderProps {
  label: string;
  onRecorded?: () => void;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({ label, onRecorded }) => {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Trình duyệt không hỗ trợ ghi âm trực tiếp (trên iOS cần mở qua HTTPS hoặc localhost).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Pick iOS-Safari-friendly MIME type automatically
      const preferredTypes = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/aac'];
      const mimeType = preferredTypes.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
      const mr = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/mp4' });
        const url = URL.createObjectURL(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
        onRecorded?.();
      };

      mr.start();
      mediaRecorderRef.current = mr;
      setSeconds(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setError('Chưa được cấp quyền Micro. Vui lòng cho phép truy cập Micro trong cài đặt trình duyệt.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const clearRecording = () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setSeconds(0);
  };

  return (
    <div className="rounded-[14px] bg-[var(--surface-tinted)] border border-[var(--border-subtle)] p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12.5px] font-medium text-[var(--ink-secondary)] flex items-center gap-2">
          <Mic className={`w-4 h-4 ${recording ? 'text-[var(--wrong)] animate-pulse' : 'text-[var(--sakura)]'}`} />
          <span>{label}</span>
          {recording && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--wrong-bg)] text-[var(--wrong)] text-[11px] font-semibold tabular-nums">
              Đang thu · {formatDuration(seconds)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {!recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="h-9 px-3.5 rounded-[10px] bg-[var(--sakura)] hover:bg-[var(--sakura-hover)] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{audioUrl ? 'Thu lại' : 'Bắt đầu ghi âm'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="h-9 px-3.5 rounded-[10px] bg-[var(--wrong)] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Dừng ghi âm</span>
            </button>
          )}
          {audioUrl && !recording && (
            <button
              type="button"
              onClick={clearRecording}
              aria-label="Xóa bản ghi âm"
              className="w-9 h-9 rounded-[10px] bg-[var(--surface)] text-[var(--ink-muted)] hover:text-[var(--wrong)] flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {error && <p className="text-[12px] text-[var(--wrong)]">{error}</p>}

      {audioUrl && !recording && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
          <audio controls src={audioUrl} className="w-full h-9" />
          <span className="text-[11.5px] text-[var(--correct)] font-medium inline-flex items-center gap-1 shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Đã lưu tạm ({formatDuration(seconds)})
          </span>
        </div>
      )}
    </div>
  );
};
