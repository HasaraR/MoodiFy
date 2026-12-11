'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

type RecentMood = {
  emotion: string;
  confidence?: number;
};

const MOOD_EMOJIS: Record<string, string> = {
  Angry: '😠',
  Disgust: '🤢',
  Fear: '😨',
  Happy: '😊',
  Neutral: '😐',
  Sad: '😔',
  Surprise: '😲',
};

function getRecentMood(value: unknown): RecentMood | null {
  if (typeof value !== 'object' || value === null || !('emotion' in value) || typeof value.emotion !== 'string') {
    return null;
  }
  const confidence = 'confidence' in value && typeof value.confidence === 'number' && Number.isFinite(value.confidence)
    ? Math.min(100, Math.max(0, value.confidence))
    : undefined;
  return { emotion: value.emotion, confidence };
}

// Custom SVG Icons
const HeartIcon = ({ className = "w-6 h-6", strokeWidth = 2 }: { className?: string; strokeWidth?: number }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const SparklesIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

const ShieldIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const DropletIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 2.75S5.75 10 5.75 14.5a6.25 6.25 0 0012.5 0C18.25 10 12 2.75 12 2.75z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.25 15.25a2.75 2.75 0 002.75 2.75" />
  </svg>
);

const LeafIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M20.5 3.5C12 3.5 5.5 5.25 4 11.25c-.9 3.6 1.15 6.25 4.5 6.25 6.1 0 10.8-5.8 12-14z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 21c3-5.25 6.75-8.75 12-11.5M8.25 17.5l-.5-4M12 14l3.75.25" />
  </svg>
);

export default function HomePage() {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [recentMood, setRecentMood] = useState<RecentMood | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const storedResult = window.sessionStorage.getItem('moodResults');
        if (storedResult) {
          const parsed: unknown = JSON.parse(storedResult);
          const result = Array.isArray(parsed) ? getRecentMood(parsed[0]) : null;
          if (result) {
            setRecentMood(result);
            return;
          }
        }

        const localHistory: unknown = JSON.parse(window.localStorage.getItem('mood_history_local') || '[]');
        if (Array.isArray(localHistory)) {
          const latestEntry = [...localHistory].reverse()
            .map(getRecentMood)
            .find((entry): entry is RecentMood => entry !== null);
          if (latestEntry) setRecentMood(latestEntry);
        }
      } catch (error) {
        console.error('Unable to load the latest mood check-in:', error);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f3f8f6] px-4 pb-4 pt-1 text-slate-800 sm:px-6 sm:pb-5 sm:pt-1">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      {/* Main content wrapper with scaling and scroll support */}
      <div className="relative z-10 mx-auto w-full max-w-5xl">
        <div className="flex flex-col items-center px-2">

          {/* Logo with glassmorphic background */}
          <div className={`relative -mb-8 -mt-4 h-[307px] w-[307px] transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'}`}>
            <Image
              src="/logo.png"
              alt="MoodiFy Logo"
              fill
              sizes="307px"
              className="object-contain"
              priority
            />
          </div>

          {/* Main heading */}
          <h1 className={`mb-2 max-w-4xl text-center text-2xl font-bold tracking-tight text-slate-900 transition-all duration-700 delay-100 sm:text-3xl ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
            Feel better with smart recommendations
          </h1>

          {/* Subtitle */}
          <p className={`mb-4 max-w-2xl text-center text-xs leading-5 text-slate-600 transition-all duration-700 delay-150 sm:text-sm ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
            Discover music, books, videos, and wellness ideas tailored to how you feel.
          </p>

          <div className={`mb-4 grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 transition-all duration-700 delay-200 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>

            {/* Card 1 - AI-Powered Detection */}
            <button
              type="button"
              onClick={() => router.push('/camera_access')}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <SparklesIcon className="h-4 w-4" />
                </div>
                <span className="block text-sm font-bold text-slate-900">AI-powered detection</span>
                <span className="mt-1 block text-xs leading-4 text-slate-600">Recognize your mood from a quick check-in.</span>
            </button>

            {/* Card 2 - Personalized Content */}
            <button
              type="button"
              onClick={() => router.push('/recommendations')}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                  <HeartIcon className="h-4 w-4" />
                </div>
                <span className="block text-sm font-bold text-slate-900">Personalized content</span>
                <span className="mt-1 block text-xs leading-4 text-slate-600">Recommendations tailored to your mood.</span>
            </button>

            {/* Card 3 - Mood Journaling */}
            <button
              type="button"
              onClick={() => router.push('/journal')}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </div>
                <span className="block text-sm font-bold text-slate-900">Mood journaling</span>
                <span className="mt-1 block text-xs leading-4 text-slate-600">Express yourself and reflect with AI insights.</span>
            </button>

            {/* Card 4 - Privacy First */}
            <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <ShieldIcon className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900">Privacy first</h2>
                <p className="mt-1 text-xs leading-4 text-slate-600">Your wellness experience is designed with care.</p>
            </article>

            {/* Card 5 - Smart Wellness Reminders */}
            <button
              type="button"
              onClick={() => router.push('/wellness-reminders')}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
              <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700" aria-hidden="true">
                <DropletIcon className="h-5 w-5" />
              </span>
              <span className="block text-sm font-bold text-slate-900">Wellness reminders</span>
              <span className="mt-1 block text-xs leading-4 text-slate-600">Hydrate, reset posture, and move throughout the day.</span>
            </button>

            {/* Card 6 - Stress Management */}
            <button
              type="button"
              onClick={() => router.push('/stress-management')}
              className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus:outline-none focus:ring-4 focus:ring-teal-100"
            >
              <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700" aria-hidden="true">
                <LeafIcon className="h-5 w-5" />
              </span>
              <span className="block text-sm font-bold text-slate-900">Stress management</span>
              <span className="mt-1 block text-xs leading-4 text-slate-600">Breathing, mindfulness, and personalized breaks.</span>
            </button>
          </div>

          {recentMood && (
            <section aria-label="Latest mood check-in" className={`mb-4 w-full rounded-2xl border border-teal-100 bg-white p-4 shadow-sm transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-2xl">
                    {MOOD_EMOJIS[recentMood.emotion] || '🤔'}
                  </span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Your latest check-in</p>
                    <p className="mt-0.5 text-sm font-bold text-slate-900">{recentMood.emotion}</p>
                    {recentMood.confidence !== undefined && (
                      <p className="text-[10px] text-slate-500">AI estimate: {recentMood.confidence.toFixed(1)}%</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => router.push('/recommendations')}
                    className="flex-1 rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-800 sm:flex-none"
                  >
                    Recommendations
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push('/mood_history')}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex-none"
                  >
                    History
                  </button>
                </div>
              </div>
            </section>
          )}

          <button
            type="button"
            onClick={() => router.push('/loginpage')}
            className={`min-h-10 rounded-lg bg-teal-700 px-6 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
          >
            Get Started
          </button>
        </div>
      </div>

    </main>
  );
}