'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from "@/context/AuthContext";
import { saveMoodToHistory } from "@/lib/moodHistory";

const EMOJIS: Record<string, string> = {
  'Angry': '😠',
  'Disgust': '🤢',
  'Fear': '😨',
  'Happy': '😊',
  'Neutral': '😐',
  'Sad': '😢',
  'Surprise': '😲'
};

const JOURNAL_DRAFT_KEY = 'moodify-journal-draft';
const MAX_JOURNAL_LENGTH = 5000;
const WRITING_PROMPTS = [
  'What is one moment from today that stayed with you?',
  'What is something you need more of right now?',
  'What helped you feel calm, supported, or understood recently?',
];

const PencilIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
  </svg>
);

const SparklesIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
  </svg>
);

export default function JournalPage() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [text, setText] = useState('');
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);
  const [draftStatus, setDraftStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [promptIndex, setPromptIndex] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{ emotion: string; confidence: number; summary: string } | null>(null);
  const [analysisError, setAnalysisError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [copyMessage, setCopyMessage] = useState('');
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (loading) return;
    setIsDraftLoaded(false);
    try {
      const savedDraft = window.localStorage.getItem(`${JOURNAL_DRAFT_KEY}:${user?.uid || 'guest'}`);
      setText(savedDraft || '');
      setDraftStatus(savedDraft ? 'saved' : 'idle');
    } catch (error) {
      console.error('Unable to load journal draft:', error);
      setText('');
      setDraftStatus('error');
    } finally {
      setIsDraftLoaded(true);
    }
  }, [user, loading]);

  useEffect(() => {
    if (!isDraftLoaded || loading) return;
    setDraftStatus('saving');
    const timer = window.setTimeout(() => {
      try {
        const key = `${JOURNAL_DRAFT_KEY}:${user?.uid || 'guest'}`;
        if (text.trim()) {
          window.localStorage.setItem(key, text);
          setDraftStatus('saved');
        } else {
          window.localStorage.removeItem(key);
          setDraftStatus('idle');
        }
      } catch (error) {
        console.error('Unable to save journal draft:', error);
        setDraftStatus('error');
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [isDraftLoaded, loading, text, user]);

  const handleAnalyze = async () => {
    if (text.trim().length < 10 || isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisError('');
    setSaveMessage('');
    setAnalysisResult(null);

    try {
      const res = await fetch('/api/analyze-journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() })
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Failed to analyze journal.');
      }
      if (
        typeof data.emotion !== 'string' ||
        !Object.prototype.hasOwnProperty.call(EMOJIS, data.emotion) ||
        typeof data.confidence !== 'number' ||
        !Number.isFinite(data.confidence) ||
        data.confidence < 0 ||
        data.confidence > 1 ||
        typeof data.summary !== 'string' ||
        !data.summary.trim()
      ) {
        throw new Error('The analysis returned an incomplete result. Please try again.');
      }

      setAnalysisResult(data);
      let recommendationStorageFailed = false;
        
      // Store in sessionStorage for recommendations page
      try {
        sessionStorage.setItem('moodResults', JSON.stringify([{ emotion: data.emotion, confidence: data.confidence * 100 }]));
      } catch (error) {
        recommendationStorageFailed = true;
        console.error('Unable to store journal mood result:', error);
      }
        
      // Save to history if user is logged in
      try {
        if (user) {
          const docId = await saveMoodToHistory({
            userId: user.uid,
            emotion: data.emotion,
            confidence: data.confidence * 100,
            source: 'journal',
            journalText: text.trim(),
            journalSummary: data.summary
          });
          try {
            sessionStorage.setItem('lastMoodHistoryId', docId);
          } catch (error) {
            console.error('Unable to store journal history id:', error);
          }
        } else {
          const localHistory: unknown = JSON.parse(localStorage.getItem('mood_history_local') || '[]');
          if (!Array.isArray(localHistory)) throw new Error('Saved mood history has an unexpected format.');
          const newEntry = {
            id: `local_${Date.now()}`,
            userId: 'guest',
            emotion: data.emotion,
            confidence: data.confidence * 100,
            timestamp: new Date().toISOString(),
            rating: 0,
            source: 'journal',
            journalText: text.trim(),
            journalSummary: data.summary
          };
          localHistory.push(newEntry);
          localStorage.setItem('mood_history_local', JSON.stringify(localHistory));
          try {
            sessionStorage.setItem('lastMoodHistoryId', newEntry.id);
          } catch (error) {
            console.error('Unable to store journal history id:', error);
          }
        }
        setSaveMessage(recommendationStorageFailed
          ? 'Entry saved, but recommendations may not use this mood result.'
          : user ? 'Entry saved to your mood history.' : 'Entry saved on this device.');
      } catch (error) {
        console.error('Unable to save journal mood to history:', error);
        setSaveMessage('Analysis is ready, but this entry could not be saved to your mood history.');
      }
    } catch (error) {
      console.error('Unable to analyze journal entry:', error);
      setAnalysisError(error instanceof Error ? error.message : 'Error analyzing your journal.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const copySummary = async () => {
    if (!analysisResult) return;
    try {
      await navigator.clipboard.writeText(analysisResult.summary);
      setCopyMessage('Summary copied.');
    } catch (error) {
      console.error('Unable to copy journal summary:', error);
      setCopyMessage('Could not copy the summary. Check browser permissions and try again.');
    }
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f3f8f6] px-4 py-5 text-slate-800 sm:px-6 sm:py-7">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className="relative z-10 mx-auto w-full max-w-[720px]">
        <header className={`mb-4 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'}`}>
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
          >
            ← Back
          </button>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700">A moment for you</p>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Mood Journal <PencilIcon className="h-6 w-6 text-teal-700" />
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs leading-5 text-slate-600">
            Write about your day or what is on your mind. Your journal entry helps identify your mood.
          </p>
        </header>

        <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_12px_34px_rgba(27,65,56,0.09)] transition-all duration-700 delay-100 sm:p-5 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="journal-entry" className="block text-xs font-semibold text-slate-700">
              Your journal entry
            </label>
            <span role="status" className="text-[10px] text-slate-500">
              {!isDraftLoaded ? 'Loading draft…'
                : draftStatus === 'saving' ? 'Saving draft…'
                  : draftStatus === 'saved' ? 'Draft saved on this device'
                    : draftStatus === 'error' ? 'Draft could not be saved'
                      : 'Draft is empty'}
            </span>
          </div>

          <div className="mb-3 flex items-start justify-between gap-3 rounded-xl border border-teal-100 bg-teal-50/70 p-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-teal-800">Writing prompt</p>
              <p className="mt-1 text-xs leading-5 text-slate-700">{WRITING_PROMPTS[promptIndex]}</p>
            </div>
            <button
              type="button"
              onClick={() => setPromptIndex((index) => (index + 1) % WRITING_PROMPTS.length)}
              className="shrink-0 rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              Another prompt
            </button>
          </div>

          <textarea
            id="journal-entry"
            value={text}
            maxLength={MAX_JOURNAL_LENGTH}
            disabled={!isDraftLoaded || loading || isAnalyzing}
            onChange={(event) => {
              setText(event.target.value);
              setAnalysisResult(null);
              setAnalysisError('');
              setSaveMessage('');
            }}
            placeholder="How are you feeling today?"
            className="mb-2 h-48 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-800 placeholder-slate-400 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50 disabled:cursor-wait disabled:opacity-60"
          />
          <p className="mb-3 text-[10px] leading-4 text-slate-500">
            Your draft is stored only in this browser. It is sent for analysis only when you choose Analyze Mood.
          </p>

          <div className="flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className={`text-xs ${text.trim().length < 10 ? 'text-slate-500' : 'text-slate-600'}`} aria-live="polite">
              {wordCount} words · {text.length}/{MAX_JOURNAL_LENGTH} characters
              {text.trim().length < 10 && ' · Write at least 10 characters'}
            </p>
            <div className="flex w-full gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setText('');
                  setAnalysisResult(null);
                  setAnalysisError('');
                  setSaveMessage('');
                }}
                disabled={!text || isAnalyzing || loading || !isDraftLoaded}
                className="min-h-10 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing || loading || !isDraftLoaded || text.trim().length < 10}
                className="flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                {isAnalyzing ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></div>
                    Analyzing...
                  </>
                ) : (
                  <>
                    <SparklesIcon className="h-4 w-4" />
                    Analyze Mood
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {analysisError && (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {analysisError}
          </p>
        )}
        {saveMessage && (
          <p role="status" className={`mt-3 rounded-xl border px-3 py-2 text-xs ${saveMessage.startsWith('Analysis is ready') || saveMessage.startsWith('Entry saved, but') ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-teal-200 bg-teal-50 text-teal-900'}`}>
            {saveMessage}
          </p>
        )}

        {analysisResult && (
          <div className="mt-4 grid gap-3 md:grid-cols-[0.8fr_1.2fr]">
            <section className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Detected emotion</span>
              <span className="my-2 text-5xl">{EMOJIS[analysisResult.emotion] || '🤔'}</span>
              <h2 className="text-xl font-bold text-teal-800">{analysisResult.emotion}</h2>
            </section>

            <section className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-widest text-teal-700">AI insights</span>
              <p className="my-2 text-sm leading-6 text-slate-700">
                &quot;{analysisResult.summary}&quot;
              </p>
              <button
                type="button"
                onClick={copySummary}
                className="mb-2 self-start text-[10px] font-semibold text-teal-800 underline underline-offset-2 hover:text-teal-950"
              >
                Copy summary
              </button>
              {copyMessage && <p role="status" className="mb-2 text-[10px] text-slate-500">{copyMessage}</p>}
              <button
                type="button"
                onClick={() => router.push('/recommendations')}
                className="flex min-h-10 w-full items-center justify-center rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
              >
                See Recommendations
              </button>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
