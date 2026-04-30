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
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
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
      const elements = Array.from({ length: 6 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        delay: Math.random() * 5,
        duration: 15 + Math.random() * 10
      }));
      setFloatingElements(elements);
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
      case 'Music': return <MusicIcon className="w-6 h-6" />;
      case 'Books': return <BookIcon className="w-6 h-6" />;
      case 'Videos': return <VideoIcon className="w-6 h-6" />;
      case 'Meditation': return <HeartIcon className="w-6 h-6" />;
      default: return <MusicIcon className="w-6 h-6" />;
    }
  };

  const handleRate = (title: string) => {
    window.location.href = `/feedback?title=${encodeURIComponent(title)}`;
  };

  return (
    <div className="fixed inset-0 bg-linear-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-hidden" suppressHydrationWarning>
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      <div suppressHydrationWarning>
        {floatingElements.map((el) => (
          <div key={el.id} className="absolute w-32 h-32 rounded-full backdrop-blur-xl bg-white/5 border border-white/10" style={{ left: el.left, top: el.top, animation: `float ${el.duration}s ease-in-out infinite`, animationDelay: `${el.delay}s` }} />
        ))}
      </div>

      <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden pt-8 pb-10">
        <div className="max-w-7xl mx-auto px-6">
          <div className={`flex items-center justify-between mb-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`} suppressHydrationWarning>
            <div className="flex items-center gap-4">
              <h1 className="text-4xl font-bold">MoodiFy</h1>
              <div className="backdrop-blur-lg bg-white/20 border-2 border-white/30 rounded-full px-5 py-2 flex items-center gap-2">
                <span className="text-2xl">{getMoodEmoji(detectedMood)}</span>
                <span className="font-semibold capitalize">{detectedMood}</span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button onClick={() => window.location.href = '/camera_access'} className="backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2">
                <RefreshIcon className="w-5 h-5" />
                Detect again
              </button>
              <button onClick={() => window.location.href = '/loginpage'} className="backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2">
                <LogoutIcon className="w-5 h-5" />
                LogOut
              </button>
            </div>
          </div>

          <p className={`text-xl text-white/80 mb-8 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`} suppressHydrationWarning>
            Here are personalized recommendations based on your current mood
          </p>

          <div className={`flex gap-4 mb-8 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <button onClick={() => setActiveTab('Music')} className={`backdrop-blur-lg ${activeTab === 'Music' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-purple-400/40 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}><MusicIcon className="w-5 h-5" />Music</button>
            <button onClick={() => setActiveTab('Books')} className={`backdrop-blur-lg ${activeTab === 'Books' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-white/30 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}><BookIcon className="w-5 h-5" />Books</button>
            <button onClick={() => setActiveTab('Videos')} className={`backdrop-blur-lg ${activeTab === 'Videos' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-white/30 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}><VideoIcon className="w-5 h-5" />Videos</button>
            <button onClick={() => setActiveTab('Meditation')} className={`backdrop-blur-lg ${activeTab === 'Meditation' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-white/30 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}><HeartIcon className="w-5 h-5" />Meditation</button>
          </div>

          {isLoading && <div className={`text-center py-12 transition-all duration-1000 delay-600 ${isVisible ? 'opacity-100' : 'opacity-0'}`}><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto"></div><p className="text-white/70 mt-4">Loading recommendations...</p></div>}

          {error && <div className={`text-center py-12 transition-all duration-1000 delay-600 ${isVisible ? 'opacity-100' : 'opacity-0'}`}><p className="text-red-300">Error: {error}</p><p className="text-white/70 mt-2">Please check your API keys in .env.local</p></div>}

          {!isLoading && !error && (
            <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-1000 delay-600 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
              {getRecommendations().length > 0 ? (
                getRecommendations().map((item) => (
                  <div key={item.id} className="group backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-6 hover:bg-white/15 transition-all duration-300 flex flex-col relative overflow-hidden">
                    {/* Mood Badge */}
                    <div className="absolute top-4 right-4 z-20 backdrop-blur-md bg-white/10 border border-white/20 rounded-full w-10 h-10 flex items-center justify-center text-xl shadow-lg group-hover:scale-110 transition-transform duration-300">
                      {getMoodEmoji(detectedMood)}
                    </div>

                    {(item.thumbnail || item.albumArt) && (
                      <div className="mb-4 rounded-2xl overflow-hidden h-48 bg-black/20 relative group-hover:shadow-2xl transition-all duration-500">
                        <Image src={item.thumbnail || item.albumArt || ''} alt={item.title} fill className="object-cover group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      </div>
                    )}
                    
                    <div className="flex items-center gap-3 mb-4">
                      <div className="p-2 rounded-lg bg-white/10 text-purple-300">
                        {getIcon(activeTab)}
                      </div>
                      <h3 className="text-sm font-bold tracking-widest uppercase text-white/50">{activeTab}</h3>
                    </div>

                    <h4 className="text-2xl font-bold mb-2 line-clamp-2 group-hover:text-purple-300 transition-colors duration-300">{item.title}</h4>
                    {(item.artist || item.author || item.channel) && <p className="text-white/60 mb-2 text-sm font-medium">{item.artist || item.author || item.channel}</p>}
                    {item.description && <p className="text-white/40 mb-6 text-sm line-clamp-2 leading-relaxed italic">&quot;{item.description}&quot;</p>}
                    
                    <div className="flex gap-3 mt-auto">
                      <button 
                        onClick={() => handleOpenContent(item)} 
                        className="flex-1 backdrop-blur-lg bg-purple-600/50 hover:bg-purple-600/70 border-2 border-purple-400/40 rounded-xl py-3.5 font-bold transition-all duration-300 shadow-lg shadow-purple-900/20 active:scale-95"
                      >
                        {activeTab === 'Music' ? 'Play Now' : activeTab === 'Books' ? 'Read Sample' : 'Watch Now'}
                      </button>
                      <button 
                        onClick={() => handleRate(item.title)} 
                        className="backdrop-blur-lg bg-white/5 hover:bg-white/15 border-2 border-white/20 rounded-xl px-6 py-3.5 font-semibold transition-all duration-300 active:scale-95"
                      >
                        Rate
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-24 backdrop-blur-xl bg-white/5 border-2 border-dashed border-white/10 rounded-3xl">
                  <span className="text-6xl mb-4 block">🔍</span>
                  <p className="text-white/70 text-xl">No recommendations found for your &quot;{detectedMood}&quot; mood.</p>
                  <button onClick={() => window.location.reload()} className="mt-6 text-purple-400 hover:text-purple-300 font-bold underline">Try refreshing?</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
