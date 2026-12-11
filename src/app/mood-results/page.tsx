'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from "@/context/AuthContext";
import { saveMoodToHistory } from "@/lib/moodHistory";
import { useRouter } from 'next/navigation';

// Arrow Icon
const ArrowIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
  </svg>
);

// Refresh Icon
const RefreshIcon = ({ className = "w-5 h-5" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

export default function MoodResultPage() {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [detectedMood, setDetectedMood] = useState<{ emotion: string; confidence: number } | null>(null);
  const [resultError, setResultError] = useState('');
  const [isResultLoaded, setIsResultLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [saveAttempt, setSaveAttempt] = useState(0);
  const [shareMessage, setShareMessage] = useState('');
  const { user, loading } = useAuth();
  const hasSaved = useRef(false);

  useEffect(() => {
    let resultTimer: number | undefined;
    try {
      const stored = sessionStorage.getItem('moodResults');
      if (stored) {
        try {
        const results = JSON.parse(stored);
        const result = Array.isArray(results) ? results[0] : null;
        if (
          result &&
          typeof result.emotion === 'string' &&
          typeof result.confidence === 'number' &&
          Number.isFinite(result.confidence)
        ) {
          // Defer state update to avoid cascading render warning
          resultTimer = window.setTimeout(() => {
            setDetectedMood({
              emotion: result.emotion,
              confidence: Math.min(100, Math.max(0, result.confidence)),
            });
            setIsResultLoaded(true);
          }, 0);
        } else {
          setResultError('No valid mood result was found. Try detecting your mood again.');
          setIsResultLoaded(true);
        }
        } catch (error) {
          console.error('Failed to parse mood results:', error);
          setResultError('Your mood result could not be read. Try detecting your mood again.');
          setIsResultLoaded(true);
        }
      } else {
        setResultError('No mood result was found. Try detecting your mood first.');
        setIsResultLoaded(true);
      }
    } catch (error) {
      console.error('Unable to read mood result from session storage:', error);
      setResultError('Your mood result could not be read. Try detecting your mood again.');
      setIsResultLoaded(true);
    }

    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => {
      if (resultTimer !== undefined) window.clearTimeout(resultTimer);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (loading) return; // Wait for auth to resolve

    if (detectedMood && !hasSaved.current) {
      hasSaved.current = true;
      setSaveStatus('saving');

      const persistMoodResult = async () => {
        try {
          if (user) {
            const docId = await saveMoodToHistory({
              userId: user.uid,
              emotion: detectedMood.emotion,
              confidence: detectedMood.confidence,
              source: 'face'
            });
            try {
              sessionStorage.setItem('lastMoodHistoryId', docId);
            } catch (storageError) {
              console.error('Unable to store the latest mood history id:', storageError);
            }
          } else {
            const localHistory = JSON.parse(
              localStorage.getItem('mood_history_local') || '[]'
            );
            if (!Array.isArray(localHistory)) throw new Error('Saved mood history has an unexpected format.');
            const newEntry = {
              id: `local_${Date.now()}`,
              userId: 'guest',
              emotion: detectedMood.emotion,
              confidence: detectedMood.confidence,
              timestamp: new Date().toISOString(),
              rating: 0,
            };
            localHistory.push(newEntry);
            localStorage.setItem('mood_history_local', JSON.stringify(localHistory));
            try {
              sessionStorage.setItem('lastMoodHistoryId', newEntry.id);
            } catch (storageError) {
              console.error('Unable to store the latest mood history id:', storageError);
            }
          }
          setSaveStatus('saved');
        } catch (error) {
          console.error('Unable to save mood result to history:', error);
          hasSaved.current = false;
          setSaveStatus('error');
        }
      };
      void persistMoodResult();
    }
  }, [user, loading, detectedMood, saveAttempt]);

  const MOOD_DATA: Record<string, { emoji: string; message: string; color: string }> = {
    'Angry': { emoji: '😡', message: "Channel that energy. Let's find something to help you find your center.", color: '#b91c1c' },
    'Disgust': { emoji: '🤢', message: "Time for a palate cleanser. Let's refresh your mood with something pure.", color: '#15803d' },
    'Fear': { emoji: '😨', message: "You are safe here. Let's find some soothing sounds to ground you.", color: '#0f766e' },
    'Happy': { emoji: '😄', message: "Pure radiance! Let's celebrate this vibe with some uplifting hits.", color: '#a16207' },
    'Neutral': { emoji: '😐', message: "Perfectly balanced. Ideal for deep focus or a gentle drift.", color: '#475569' },
    'Sad': { emoji: '😢', message: "It's okay to feel this way. We've curated some comfort for your soul.", color: '#1d4ed8' },
    'Surprise': { emoji: '😲', message: "What an unexpected spark! Let's match that energy with something bold.", color: '#0e7490' }
  };

  const currentMood = detectedMood?.emotion || 'Unknown';
  const moodInfo = MOOD_DATA[currentMood] || { emoji: '🤔', message: 'Something went wrong, but we can still find some music for you.', color: '#475569' };

  const handleViewRecommendations = () => {
    router.push('/recommendations');
  };

  const handleDetectAgain = () => {
    router.push('/detect-mood2');
  };

  const handleShareResult = async () => {
    if (!detectedMood) return;
    const text = `My MoodiFy mood check-in: ${currentMood} (${detectedMood.confidence.toFixed(1)}% confidence).`;
    setShareMessage('');
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: 'My MoodiFy mood check-in', text });
        setShareMessage('Your result was shared.');
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setShareMessage('Result copied to clipboard.');
      } else {
        setShareMessage('Sharing is not supported by this browser.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Unable to share mood result:', error);
      setShareMessage('Could not share the result. Check browser permissions and try again.');
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-[#f3f8f6] px-4 py-5 text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      {!isResultLoaded ? (
        <div role="status" className="relative z-10 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-600 shadow-sm">
          Loading your mood result…
        </div>
      ) : resultError ? (
        <section role="alert" className="relative z-10 w-full max-w-sm rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-lg">
          <p className="text-sm font-semibold text-slate-800">{resultError}</p>
          <button
            type="button"
            onClick={handleDetectAgain}
            className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800"
          >
            Detect your mood
          </button>
        </section>
      ) : (
      <section className={`relative z-10 mx-auto flex w-full max-w-[340px] flex-col items-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-[0_16px_44px_rgba(27,65,56,0.12)] transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-4xl ring-1 ring-teal-100">
          {moodInfo.emoji}
        </div>

        <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Mood check-in result</p>
        <h1 className="text-xl font-bold tracking-tight text-slate-900" style={{ color: moodInfo.color }}>
          {currentMood}
        </h1>
        <p className="mt-2 max-w-xs text-xs leading-5 text-slate-600">
          {moodInfo.message}
        </p>

        <div className="mt-4 w-full space-y-2">
          <button
            type="button"
            onClick={handleViewRecommendations}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
          >
            View Recommendations
            <ArrowIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleDetectAgain}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-teal-100"
          >
            <RefreshIcon className="h-4 w-4" />
            Detect Again
          </button>
          <button
            type="button"
            onClick={handleShareResult}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 focus:outline-none focus:ring-4 focus:ring-teal-100"
          >
            Share result
          </button>
        </div>

        {shareMessage && <p role="status" className="mt-2 text-[10px] text-teal-800">{shareMessage}</p>}

        {detectedMood && (
          <div className="mt-4 w-full border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-semibold uppercase tracking-wide">Confidence</span>
              <span className="font-mono font-semibold text-slate-700">{detectedMood.confidence.toFixed(1)}%</span>
            </div>
            <div
              role="meter"
              aria-label="Mood estimate confidence"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={detectedMood.confidence}
              className="h-2 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className="h-full rounded-full bg-teal-600 transition-[width] duration-700"
                style={{ width: `${detectedMood.confidence}%` }}
              />
            </div>
            <p className="mt-1.5 text-left text-[10px] leading-4 text-slate-500">
              This is an AI estimate, not a diagnosis. Your feelings are yours to interpret.
            </p>

            <div className="mt-3 flex items-center justify-between gap-2 text-left text-[10px]">
              <span role="status" className={saveStatus === 'error' ? 'text-rose-700' : 'text-slate-500'}>
                {saveStatus === 'saving' ? 'Saving to mood history…'
                  : saveStatus === 'saved' ? user ? 'Saved to your mood history' : 'Saved on this device'
                    : saveStatus === 'error' ? 'Could not save this result.'
                      : 'Preparing to save your result…'}
              </span>
              {saveStatus === 'error' && (
                <button
                  type="button"
                  onClick={() => setSaveAttempt((attempt) => attempt + 1)}
                  className="shrink-0 font-bold text-teal-800 underline underline-offset-2 hover:text-teal-950"
                >
                  Try again
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleViewRecommendations}
              className="group flex w-full items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-left transition hover:border-teal-200 hover:bg-teal-50"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-lg shadow-sm">
                {currentMood === 'Happy' ? '🎵' : currentMood === 'Sad' ? '📖' : currentMood === 'Angry' ? '🧘' : '🎬'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-slate-800">Instant suggestion</span>
                <span className="block truncate text-[10px] text-slate-500">Based on your {currentMood.toLowerCase()} mood</span>
              </span>
              <ArrowIcon className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-teal-700" />
            </button>
          </div>
        )}
      </section>
      )}
    </main>
  );
}