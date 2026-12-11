'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from "@/context/AuthContext";
import { saveMoodToHistory } from "@/lib/moodHistory";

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
  const [isVisible, setIsVisible] = useState(false);
  const [detectedMood, setDetectedMood] = useState<{ emotion: string; confidence: number } | null>(null);
  const { user, loading } = useAuth();
  const hasSaved = useRef(false);

  useEffect(() => {
    // Read from session storage on mount
    const stored = sessionStorage.getItem('moodResults');
    if (stored) {
      try {
        const results = JSON.parse(stored);
        if (results && results.length > 0) {
          // Defer state update to avoid cascading render warning
          setTimeout(() => setDetectedMood(results[0]), 0);
        }
      } catch (e) {
        console.error('Failed to parse mood results', e);
      }
    }

    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (loading) return; // Wait for auth to resolve

    if (detectedMood && !hasSaved.current) {
      hasSaved.current = true;

      if (user) {
        // ── Logged-in user: persist to Firestore ──
        saveMoodToHistory({
          userId: user.uid,
          emotion: detectedMood.emotion,
          confidence: detectedMood.confidence,
          source: 'face'
        })
          .then((docId) => {
            sessionStorage.setItem('lastMoodHistoryId', docId);
            console.log("Mood saved to Firestore:", docId);
          })
          .catch((err) => {
            console.error("Error saving mood to Firestore:", err);
          });
      } else {
        // ── Guest mode: save to localStorage only ──
        try {
          const localHistory = JSON.parse(
            localStorage.getItem('mood_history_local') || '[]'
          );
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
          sessionStorage.setItem('lastMoodHistoryId', newEntry.id);
          console.log("Guest mood saved to localStorage");
        } catch (e) {
          console.error("Failed to save guest mood to localStorage:", e);
        }
      }
    }
  }, [user, loading, detectedMood]);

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
    window.location.href = '/recommendations';
  };

  const handleDetectAgain = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/detect-mood2';
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-[#f3f8f6] px-4 py-5 text-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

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
            onClick={handleViewRecommendations}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
          >
            View Recommendations
            <ArrowIcon className="h-4 w-4" />
          </button>

          <button
            onClick={handleDetectAgain}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-teal-100"
          >
            <RefreshIcon className="h-4 w-4" />
            Detect Again
          </button>
        </div>

        {detectedMood && (
          <div className="mt-4 w-full border-t border-slate-100 pt-3">
            <div className="mb-2 flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-semibold uppercase tracking-wide">Confidence</span>
              <span className="font-mono font-semibold text-slate-700">{detectedMood.confidence.toFixed(1)}%</span>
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
    </main>
  );
}