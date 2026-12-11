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
  const { user } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [text, setText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{ emotion: string; confidence: number; summary: string } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleAnalyze = async () => {
    if (!text || text.length < 10) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const res = await fetch('/api/analyze-journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      const data = await res.json();

      if (data.success) {
        setAnalysisResult(data);
        
        // Store in sessionStorage for recommendations page
        sessionStorage.setItem('moodResults', JSON.stringify([{ emotion: data.emotion, confidence: data.confidence * 100 }]));
        
        // Save to history if user is logged in
        if (user) {
          const docId = await saveMoodToHistory({
            userId: user.uid,
            emotion: data.emotion,
            confidence: data.confidence * 100,
            source: 'journal',
            journalText: text,
            journalSummary: data.summary
          });
          sessionStorage.setItem('lastMoodHistoryId', docId);
        } else {
          // ── Guest mode: save to localStorage ──
          try {
            const localHistory = JSON.parse(localStorage.getItem('mood_history_local') || '[]');
            const newEntry = {
              id: `local_${Date.now()}`,
              userId: 'guest',
              emotion: data.emotion,
              confidence: data.confidence * 100,
              timestamp: new Date().toISOString(),
              rating: 0,
              source: 'journal',
              journalText: text,
              journalSummary: data.summary
            };
            localHistory.push(newEntry);
            localStorage.setItem('mood_history_local', JSON.stringify(localHistory));
            sessionStorage.setItem('lastMoodHistoryId', newEntry.id);
          } catch (e) {
            console.error("Failed to save guest journal to localStorage:", e);
          }
        }
      } else {
        alert(data.error || "Failed to analyze journal.");
      }
    } catch (err) {
      console.error(err);
      alert("Error analyzing your journal.");
    } finally {
      setIsAnalyzing(false);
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
          <label htmlFor="journal-entry" className="mb-2 block text-xs font-semibold text-slate-700">
            Your journal entry
          </label>
          <textarea
            id="journal-entry"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="How are you feeling today?"
            className="mb-3 h-48 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-800 placeholder-slate-400 outline-none transition focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-50"
          />

          <div className="flex flex-col-reverse items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p className={`text-xs ${text.length < 10 ? 'text-slate-500' : 'text-slate-600'}`} aria-live="polite">
              {text.length < 10 ? 'Write at least 10 characters' : `${text.length} characters`}
            </p>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={isAnalyzing || text.length < 10}
              className="flex min-h-10 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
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
        </section>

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
