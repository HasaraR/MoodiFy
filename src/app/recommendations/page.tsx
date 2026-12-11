'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import { getCachedRecommendations, cacheRecommendations } from '@/lib/recommendationsCache';

interface Recommendation {
  id: string;
  title: string;
  artist?: string;
  author?: string;
  channel?: string;
  description?: string;
  thumbnail?: string;
  albumArt?: string;
  previewUrl?: string;
  externalUrl: string;
  contentType: string;
}

const MusicIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
  </svg>
);

const BookIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const VideoIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

const HeartIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const RefreshIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const LogoutIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);

export default function RecommendationsPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('Music');
  const [detectedMood, setDetectedMood] = useState<string>('neutral');
  const [recommendations, setRecommendations] = useState<{ music?: Recommendation[]; books?: Recommendation[]; videos?: Recommendation[]; meditation?: Recommendation[] } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    // Read mood from session storage
    const stored = sessionStorage.getItem('moodResults');
    if (stored) {
      try {
        const results = JSON.parse(stored);
        if (results && results.length > 0) {
          setDetectedMood(results[0].emotion.toLowerCase());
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
    const fetchRecommendations = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // ── 1. For logged-in users: check Firestore cache first ──
        if (user) {
          const cached = await getCachedRecommendations(user.uid, detectedMood);
          if (cached) {
            setRecommendations(cached);
            setIsLoading(false);
            return;
          }
        }

        // ── 2. Cache miss (or guest): fetch from external API ──
        const response = await fetch(`/api/recommendations?mood=${detectedMood}`);
        if (!response.ok) throw new Error('Failed to fetch recommendations');
        const data = await response.json();
        setRecommendations(data);

        // ── 3. Persist result to Firestore for logged-in users ──
        if (user) {
          await cacheRecommendations(user.uid, detectedMood, data);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    };
    fetchRecommendations();
  }, [detectedMood, user]);

  const getMoodEmoji = (mood: string) => {
    const emojis: Record<string, string> = {
      happy: '😊',
      sad: '😔',
      angry: '😠',
      neutral: '😐',
      surprise: '😲',
      fear: '😨',
      disgust: '🤢'
    };
    return emojis[mood.toLowerCase()] || '🤔';
  };

  const getRecommendations = (): Recommendation[] => {
    if (!recommendations) return [];
    switch (activeTab) {
      case 'Music': return recommendations.music || [];
      case 'Books': return recommendations.books || [];
      case 'Videos': return recommendations.videos || [];
      case 'Meditation': return recommendations.meditation || [];
      default: return recommendations.music || [];
    }
  };

  const handleOpenContent = (item: Recommendation) => {
    if (item.externalUrl) window.open(item.externalUrl, '_blank');
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'Music': return <MusicIcon className="h-4 w-4" />;
      case 'Books': return <BookIcon className="h-4 w-4" />;
      case 'Videos': return <VideoIcon className="h-4 w-4" />;
      case 'Meditation': return <HeartIcon className="h-4 w-4" />;
      default: return <MusicIcon className="h-4 w-4" />;
    }
  };

  const handleRate = (title: string) => {
    window.location.href = `/feedback?title=${encodeURIComponent(title)}`;
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f3f8f6] px-4 py-4 text-slate-800 sm:px-6 sm:py-5" suppressHydrationWarning>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className="relative z-10 mx-auto max-w-5xl">
        <header className={`mb-4 flex flex-wrap items-center justify-between gap-3 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'}`} suppressHydrationWarning>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">MoodiFy</h1>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-100 bg-white px-2.5 py-1 text-xs font-semibold capitalize text-slate-700 shadow-sm">
              <span aria-hidden="true" className="text-base">{getMoodEmoji(detectedMood)}</span>
              {detectedMood}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.location.href = '/camera_access'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
            >
              <RefreshIcon className="h-4 w-4" />
              Detect again
            </button>
            <button
              type="button"
              onClick={() => window.location.href = '/loginpage'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
            >
              <LogoutIcon className="h-4 w-4" />
              Log out
            </button>
          </div>
        </header>

        <p className={`mb-4 text-sm text-slate-600 transition-all duration-700 delay-100 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`} suppressHydrationWarning>
          Personalized recommendations for your current mood.
        </p>

        <nav aria-label="Recommendation categories" className={`mb-4 flex flex-wrap gap-2 transition-all duration-700 delay-150 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          {['Music', 'Books', 'Videos', 'Meditation'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              aria-pressed={activeTab === tab}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                activeTab === tab
                  ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-800'
              }`}
            >
              {getIcon(tab)}
              {tab}
            </button>
          ))}
        </nav>

        {isLoading && (
          <div className={`py-10 text-center transition-opacity duration-500 ${isVisible ? 'opacity-100' : 'opacity-0'}`}>
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-teal-100 border-t-teal-700"></div>
            <p className="mt-3 text-xs text-slate-600">Loading recommendations...</p>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <p className="font-semibold">Unable to load recommendations</p>
            <p className="mt-1 text-xs">{error}</p>
          </div>
        )}

        {!isLoading && !error && (
          <div className={`grid grid-cols-1 gap-3 transition-all duration-700 delay-200 sm:grid-cols-2 xl:grid-cols-3 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
            {getRecommendations().length > 0 ? (
              getRecommendations().map((item) => (
                <article key={item.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_8px_24px_rgba(27,65,56,0.07)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(27,65,56,0.12)]">
                  {(item.thumbnail || item.albumArt) && (
                    <div className="relative mb-3 h-36 overflow-hidden rounded-xl bg-slate-100">
                      <Image src={item.thumbnail || item.albumArt || ''} alt={item.title} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                      <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/90 text-base shadow-sm" aria-label={`For ${detectedMood} mood`}>
                        {getMoodEmoji(detectedMood)}
                      </span>
                    </div>
                  )}

                  <div className="mb-2 flex items-center gap-2 text-teal-800">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50">{getIcon(activeTab)}</span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{activeTab}</span>
                  </div>

                  <h2 className="mb-1.5 line-clamp-2 text-base font-bold leading-5 text-slate-900 transition-colors group-hover:text-teal-800">{item.title}</h2>
                  {(item.artist || item.author || item.channel) && (
                    <p className="mb-1.5 text-xs font-medium text-slate-600">{item.artist || item.author || item.channel}</p>
                  )}
                  {item.description && (
                    <p className="mb-4 line-clamp-2 text-xs leading-4 text-slate-500">&quot;{item.description}&quot;</p>
                  )}

                  <div className="mt-auto flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenContent(item)}
                      className="min-h-9 flex-1 rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100"
                    >
                      {activeTab === 'Music' ? 'Play Now' : activeTab === 'Books' ? 'Read Sample' : 'Watch Now'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate(item.title)}
                      className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Rate
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
                <span className="mb-2 block text-3xl" aria-hidden="true">🔍</span>
                <p className="text-sm font-semibold text-slate-700">No recommendations found for your &quot;{detectedMood}&quot; mood.</p>
                <button type="button" onClick={() => window.location.reload()} className="mt-3 text-xs font-bold text-teal-800 underline underline-offset-2 hover:text-teal-950">
                  Try refreshing
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
