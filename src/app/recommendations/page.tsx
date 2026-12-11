'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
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

const moodOptions = ['happy', 'sad', 'angry', 'neutral', 'surprise', 'fear', 'disgust'];
const categoryTabs = ['Music', 'Books', 'Videos', 'Meditation'] as const;
type RecommendationCategory = (typeof categoryTabs)[number];
type SavedRecommendation = Recommendation & { category: RecommendationCategory };
const favoritesStorageKey = 'moodify-saved-recommendations-v2';

function isSavedRecommendation(value: unknown): value is SavedRecommendation {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Record<string, unknown>;
  const optionalFields = ['artist', 'author', 'channel', 'description', 'thumbnail', 'albumArt', 'previewUrl'];
  return typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.externalUrl === 'string' &&
    typeof item.contentType === 'string' &&
    typeof item.category === 'string' &&
    categoryTabs.some((category) => category === item.category) &&
    optionalFields.every((field) => item[field] === undefined || typeof item[field] === 'string');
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

const HeartIcon = ({ className = "w-6 h-6", filled = false }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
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
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<RecommendationCategory>('Music');
  const [detectedMood, setDetectedMood] = useState<string>('neutral');
  const [savedRecommendations, setSavedRecommendations] = useState<SavedRecommendation[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [favoritesNotice, setFavoritesNotice] = useState('');
  const [interactionError, setInteractionError] = useState('');
  const [recommendations, setRecommendations] = useState<{ music?: Recommendation[]; books?: Recommendation[]; videos?: Recommendation[]; meditation?: Recommendation[] } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(favoritesStorageKey);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.every(isSavedRecommendation)) {
          setSavedRecommendations(parsed);
        }
      }
    } catch (loadError) {
      console.error('Unable to load saved recommendations:', loadError);
      setFavoritesNotice('Could not load saved recommendations from this device.');
    } finally {
      setFavoritesLoaded(true);
    }

    // Read mood from session storage
    const stored = sessionStorage.getItem('moodResults');
    if (stored) {
      try {
        const results = JSON.parse(stored);
          if (Array.isArray(results) && typeof results[0]?.emotion === 'string') {
            const mood = results[0].emotion.toLowerCase();
            setDetectedMood(moodOptions.includes(mood) ? mood : 'neutral');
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
    if (!favoritesLoaded) return;
    try {
      window.localStorage.setItem(favoritesStorageKey, JSON.stringify(savedRecommendations));
    } catch (saveError) {
      console.error('Unable to save recommendations:', saveError);
      setFavoritesNotice('Could not save your recommendations on this device.');
    }
  }, [favoritesLoaded, savedRecommendations]);

  useEffect(() => {
    const controller = new AbortController();
    let isCancelled = false;

    const fetchRecommendations = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // ── 1. For logged-in users: check Firestore cache first ──
        if (user) {
          const cached = await getCachedRecommendations(user.uid, detectedMood);
          if (cached) {
            if (!isCancelled) setRecommendations(cached);
            return;
          }
        }
        if (isCancelled) return;

        // ── 2. Cache miss (or guest): fetch from external API ──
        const response = await fetch(`/api/recommendations?mood=${encodeURIComponent(detectedMood)}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Failed to fetch recommendations');
        const data = await response.json();
        if (isCancelled) return;
        setRecommendations(data);

        // ── 3. Persist result to Firestore for logged-in users ──
        if (user) {
          await cacheRecommendations(user.uid, detectedMood, data);
        }
      } catch (err) {
        if (!isCancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
          setError(err instanceof Error ? err.message : 'Unknown error');
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };

    void fetchRecommendations();
    return () => {
      isCancelled = true;
      controller.abort();
    };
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

  const getRecommendationKey = (item: Recommendation, category: RecommendationCategory) => `${category}:${item.contentType}:${item.id}`;
  const isSaved = (item: Recommendation) => savedRecommendations.some((saved) =>
    getRecommendationKey(saved, saved.category) === getRecommendationKey(item, activeTab)
  );
  const currentRecommendations = showFavoritesOnly
    ? savedRecommendations.filter((item) => item.category === activeTab)
    : getRecommendations();
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const visibleRecommendations = currentRecommendations.filter((item) => {
    const matchesSearch = !normalizedSearch || [
      item.title,
      item.artist,
      item.author,
      item.channel,
      item.description,
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));
    const matchesFavorite = !showFavoritesOnly || isSaved(item);
    return matchesSearch && matchesFavorite;
  });
  const categoryCounts = {
    Music: recommendations?.music?.length || 0,
    Books: recommendations?.books?.length || 0,
    Videos: recommendations?.videos?.length || 0,
    Meditation: recommendations?.meditation?.length || 0,
  };
  const hasActiveFilters = Boolean(normalizedSearch) || showFavoritesOnly;

  const toggleFavorite = (item: Recommendation) => {
    const key = getRecommendationKey(item, activeTab);
    setSavedRecommendations((current) => current.some((saved) =>
      getRecommendationKey(saved, saved.category) === key
    )
      ? current.filter((saved) => getRecommendationKey(saved, saved.category) !== key)
      : [...current, { ...item, category: activeTab }]);
    setFavoritesNotice('');
  };

  const handleOpenContent = (item: Recommendation) => {
    try {
      const contentUrl = new URL(item.externalUrl);
      if (contentUrl.protocol !== 'https:' && contentUrl.protocol !== 'http:') {
        throw new Error('This recommendation has an unsupported link.');
      }
      window.open(contentUrl.toString(), '_blank', 'noopener,noreferrer');
      setInteractionError('');
    } catch (openError) {
      console.error('Unable to open recommendation:', openError);
      setInteractionError('This recommendation link is unavailable. Try another item.');
    }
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
    router.push(`/feedback?title=${encodeURIComponent(title)}`);
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f3f8f6] px-4 py-4 text-slate-800 sm:px-6 sm:py-5" suppressHydrationWarning>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className="relative z-10 mx-auto max-w-5xl">
        <header className={`mb-4 flex flex-wrap items-center justify-between gap-3 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'}`} suppressHydrationWarning>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">MoodiFy</h1>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-100 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm">
              <span aria-hidden="true" className="text-base">{getMoodEmoji(detectedMood)}</span>
              <label className="sr-only" htmlFor="recommendation-mood">Choose recommendation mood</label>
              <select
                id="recommendation-mood"
                value={detectedMood}
                onChange={(event) => {
                  const mood = event.currentTarget.value;
                  if (moodOptions.includes(mood)) setDetectedMood(mood);
                }}
                className="cursor-pointer bg-transparent capitalize text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                {moodOptions.map((mood) => <option key={mood} value={mood}>{mood}</option>)}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => router.push('/camera_access')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-teal-300 hover:text-teal-800"
            >
              <RefreshIcon className="h-4 w-4" />
              Detect again
            </button>
            <button
              type="button"
              onClick={() => router.push('/loginpage')}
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
          {categoryTabs.map((tab) => (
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
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${activeTab === tab ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                {categoryCounts[tab]}
              </span>
            </button>
          ))}
        </nav>

        <section aria-label="Filter recommendations" className="mb-4 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="recommendation-search">Search recommendations</label>
          <input
            id="recommendation-search"
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.currentTarget.value)}
            placeholder={`Search ${activeTab.toLowerCase()}...`}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          />
          <button
            type="button"
            onClick={() => setShowFavoritesOnly((showing) => !showing)}
            aria-pressed={showFavoritesOnly}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              showFavoritesOnly
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <HeartIcon className="h-4 w-4" />
            Saved ({savedRecommendations.length})
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setShowFavoritesOnly(false);
              }}
              className="rounded-lg px-2 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
            >
              Clear filters
            </button>
          )}
        </section>

        {interactionError && (
          <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {interactionError}
          </p>
        )}

        {favoritesNotice && (
          <p role="status" className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {favoritesNotice}
          </p>
        )}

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
            {visibleRecommendations.length > 0 ? (
              visibleRecommendations.map((item) => (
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
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item)}
                      aria-pressed={isSaved(item)}
                      aria-label={`${isSaved(item) ? 'Remove' : 'Save'} ${item.title} ${isSaved(item) ? 'from' : 'to'} saved recommendations`}
                      className={`ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300 ${
                        isSaved(item)
                          ? 'border-rose-200 bg-rose-50 text-rose-600'
                          : 'border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:text-rose-500'
                      }`}
                    >
                      <HeartIcon className="h-4 w-4" filled={isSaved(item)} />
                    </button>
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
                      {activeTab === 'Music' ? 'Play Now' : activeTab === 'Books' ? 'Read Sample' : activeTab === 'Meditation' ? 'Start meditation' : 'Watch Now'}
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
                <p className="text-sm font-semibold text-slate-700">
                  {hasActiveFilters
                    ? showFavoritesOnly && !normalizedSearch
                      ? `No saved ${activeTab.toLowerCase()} recommendations yet.`
                      : 'No recommendations match your filters.'
                    : `No recommendations found for your "${detectedMood}" mood.`}
                </p>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setShowFavoritesOnly(false);
                    }}
                    className="mt-3 text-xs font-bold text-teal-800 underline underline-offset-2 hover:text-teal-950"
                  >
                    Show all recommendations
                  </button>
                ) : (
                  <button type="button" onClick={() => window.location.reload()} className="mt-3 text-xs font-bold text-teal-800 underline underline-offset-2 hover:text-teal-950">
                    Try refreshing
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
