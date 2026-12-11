'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from "@/context/AuthContext";
import { fetchMoodHistory } from "@/lib/moodHistory";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

// Back Arrow Icon
const PencilIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
  </svg>
);

const BackArrowIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
  </svg>
);

const SparklesIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
  </svg>
);

const StarIcon = ({ className = "w-4 h-4", filled = false }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
  </svg>
);

interface MoodSession {
  id: string;
  date: string;
  time: string;
  mood: string;
  rating: number;
  rawEmotion: string;
  timestamp_ms?: number;
  source: 'face' | 'journal';
  journalText?: string;
  journalSummary?: string;
}

const EMOJIS: Record<string, string> = {
  'Angry': '😡',
  'Disgust': '🤢',
  'Fear': '😨',
  'Happy': '😄',
  'Neutral': '😐',
  'Sad': '😢',
  'Surprise': '😲'
};

export default function MoodHistoryPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [sessions, setSessions] = useState<MoodSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState<7 | 14 | 30>(7);
  const [moodFilter, setMoodFilter] = useState<string>('all');
  const [weeklyInsight, setWeeklyInsight] = useState<string>('');
  const [isInsightLoading, setIsInsightLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - dateRange);

      if (user) {
        // ── Logged-in user: fetch exclusively from Firestore ──
        try {
          const entries = await fetchMoodHistory(user.uid, dateRange);
          const mapped: MoodSession[] = entries.map((e) => ({
            id: e.id,
            date: e.timestamp.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            time: e.timestamp.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
            mood: `${e.emotion} ${EMOJIS[e.emotion] || '🤔'}`,
            rating: e.rating,
            rawEmotion: e.emotion,
            timestamp_ms: e.timestamp.getTime(),
            source: e.source,
            journalText: e.journalText,
            journalSummary: e.journalSummary
          }));
          setSessions(mapped);
        } catch (err) {
          console.error('Error fetching mood history from Firestore:', err);
          setSessions([]);
        }
      } else {
        // ── Guest mode: read from localStorage only ──
        try {
          interface LocalData {
            id: string;
            emotion: string;
            confidence: number;
            timestamp: string;
            rating: number;
            source?: 'face' | 'journal';
            journalText?: string;
            journalSummary?: string;
          }
          const localData: LocalData[] = JSON.parse(
            localStorage.getItem('mood_history_local') || '[]'
          );
          const localSessions: MoodSession[] = localData
            .filter((item) => new Date(item.timestamp) >= cutoffDate)
            .map((item: LocalData) => {
              const dateObj = new Date(item.timestamp);
              return {
                id: item.id,
                date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
                time: dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
                mood: `${item.emotion} ${EMOJIS[item.emotion] || '🤔'}`,
                rating: item.rating || 0,
                rawEmotion: item.emotion,
                timestamp_ms: dateObj.getTime(),
                source: item.source || 'face',
                journalText: item.journalText,
                journalSummary: item.journalSummary
              };
            })
            .sort((a, b) => (b.timestamp_ms || 0) - (a.timestamp_ms || 0));
          setSessions(localSessions);
        } catch (e) {
          console.error('Error reading local mood history:', e);
          setSessions([]);
        }
      }

      setIsLoading(false);
    };

    fetchHistory();

    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => clearTimeout(timer);
  }, [user, dateRange]);

  // Calculate stats from real data using useMemo for performance
  const { stats, filteredSessions, chartData, allMoods } = useMemo(() => {
    if (sessions.length === 0) return { 
      stats: { totalSessions: 0, averageRating: 0, mostCommonMood: 'N/A', streak: 0 },
      filteredSessions: [],
      chartData: [],
      allMoods: []
    };
    
    const filtered = moodFilter === 'all' 
      ? sessions 
      : sessions.filter(s => s.rawEmotion === moodFilter);
    
    const totalSessions = filtered.length;
    const averageRating = totalSessions > 0 ? (filtered.reduce((acc, s) => acc + s.rating, 0) / totalSessions).toFixed(1) : 0;
    
    const moodCounts: Record<string, number> = {};
    filtered.forEach(s => {
      moodCounts[s.rawEmotion] = (moodCounts[s.rawEmotion] || 0) + 1;
    });
    
    const mostCommonMood = Object.keys(moodCounts).length > 0 
      ? Object.keys(moodCounts).reduce((a, b) => moodCounts[a] > moodCounts[b] ? a : b)
      : 'N/A';

    // Get all unique moods from sessions
    const moodsSet = new Set(sessions.map(s => s.rawEmotion));
    const moodsList = Array.from(moodsSet).sort();
    
    // Calculate streak (consecutive days with mood entries from most recent)
    let streak = 0;
    if (filtered.length > 0) {
      const sortedByDate = [...filtered].sort((a, b) => (b.timestamp_ms || 0) - (a.timestamp_ms || 0));
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      let currentDate = new Date(today);
      for (const session of sortedByDate) {
        const sessionDate = new Date(session.timestamp_ms || 0);
        sessionDate.setHours(0, 0, 0, 0);
        
        const diffTime = currentDate.getTime() - sessionDate.getTime();
        const diffDays = diffTime / (1000 * 60 * 60 * 24);
        
        if (diffDays <= streak || streak === 0) {
          if (streak === 0 || diffDays === streak) {
            streak++;
            currentDate = new Date(sessionDate);
            currentDate.setDate(currentDate.getDate() - 1);
          }
        } else {
          break;
        }
      }
    }

    // Build chart data - mood frequency by day
    const chartMap: Record<string, Record<string, number>> = {};
    filtered.forEach(session => {
      const date = new Date(session.timestamp_ms || 0).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (!chartMap[date]) {
        chartMap[date] = {};
        moodsList.forEach(mood => {
          chartMap[date][mood] = 0;
        });
      }
      chartMap[date][session.rawEmotion]++;
    });

    const chartDataArray = Object.entries(chartMap)
      .sort((a, b) => {
        const dateA = new Date(`${a[0]} 2026`).getTime();
        const dateB = new Date(`${b[0]} 2026`).getTime();
        return dateA - dateB;
      })
      .map(([date, moods]) => ({
        name: date,
        ...moods
      }));

    return {
      stats: { totalSessions, averageRating, mostCommonMood, streak },
      filteredSessions: filtered,
      chartData: chartDataArray,
      allMoods: moodsList
    };
  }, [sessions, moodFilter]);

  // Fetch AI Insights when sessions change
  useEffect(() => {
    const getInsights = async () => {
      if (sessions.length < 3) return;
      setIsInsightLoading(true);
      try {
        const res = await fetch('/api/mood-insights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ history: sessions.slice(0, 10) })
        });
        const data = await res.json();
        setWeeklyInsight(data.insight);
      } catch (err) {
        console.error(err);
      } finally {
        setIsInsightLoading(false);
      }
    };
    if (sessions.length > 0) getInsights();
  }, [sessions]);


  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f3f8f6] px-4 py-4 text-slate-800 sm:px-6 sm:py-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,180,146,0.12),transparent_42%),linear-gradient(135deg,#f3f8f6,#edf5f2)]" />

      <div className="relative z-10 mx-auto max-w-5xl">

        {/* Back Button */}
        <button
          onClick={() => window.location.href = '/recommendations'}
          className={`mb-3 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-teal-300 hover:text-teal-800 ${isVisible ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'}`}
        >
          <BackArrowIcon className="h-4 w-4" />
          Back to Recommendations
        </button>

        {/* Header */}
        <div className={`mb-4 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-700">Your wellness timeline</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Mood History</h1>
          <p className="mt-1 text-xs text-slate-600">Track your emotional journey over time.</p>
        </div>

        {/* Controls: Date Range & Mood Filter */}
        <div className={`mb-4 grid grid-cols-1 gap-3 transition-all duration-700 sm:grid-cols-2 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          
          {/* Date Range Selector */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <label className="mb-2 block text-xs font-semibold text-slate-700">Date range</label>
            <div className="flex gap-1.5">
              {([7, 14, 30] as const).map(days => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setDateRange(days)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    dateRange === days
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          {/* Mood Filter */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <label className="mb-2 block text-xs font-semibold text-slate-700">Filter by mood</label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setMoodFilter('all')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  moodFilter === 'all'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All
              </button>
              {allMoods.map(mood => (
                <button
                  key={mood}
                  type="button"
                  onClick={() => setMoodFilter(mood)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    moodFilter === mood
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {mood} {EMOJIS[mood]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className={`mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>

          {/* Total Sessions Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Total sessions</h3>
            <p className="text-2xl font-bold text-slate-900">{stats.totalSessions}</p>
          </div>

          {/* Average Rating Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Average rating</h3>
            <p className="text-2xl font-bold text-slate-900">{stats.averageRating}</p>
          </div>

          {/* Most Common Mood Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Most common mood</h3>
            <p className="truncate text-lg font-bold text-slate-900">{stats.mostCommonMood} {EMOJIS[stats.mostCommonMood] || '🤔'}</p>
          </div>

          {/* Streak Card */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <h3 className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Current streak</h3>
            <p className="text-2xl font-bold text-slate-900">{stats.streak} 🔥</p>
          </div>
        </div>

        {/* Weekly Insights Section */}
        <div className={`mb-4 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          <div className="relative mb-4 overflow-hidden rounded-xl border border-teal-100 bg-white p-4 shadow-sm">
            <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-slate-900">
              Weekly AI insights <SparklesIcon className="h-4 w-4 text-teal-700" />
            </h3>
            
            {isInsightLoading ? (
              <div className="flex items-center gap-2 py-2">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-teal-100 border-t-teal-700"></div>
                <p className="text-xs text-slate-600">Analyzing your emotional patterns...</p>
              </div>
            ) : (
              <p className="whitespace-pre-wrap text-xs leading-5 text-slate-600">
                {weeklyInsight || "Not enough data yet. Keep tracking your mood to unlock AI-powered insights!"}
              </p>
            )}
          </div>
        </div>

        {/* Mood Frequency Chart */}
        {!isLoading && sessions.length > 0 && (
          <div className={`mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
            <h2 className="mb-2 text-base font-bold text-slate-900">Mood frequency timeline</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    color: '#334155',
                  }}
                  labelStyle={{ color: '#0f172a' }}
                />
                <Legend wrapperStyle={{ color: '#475569', fontSize: '11px' }} />
                {allMoods.map((mood, index) => {
                  const colors = ['#2dd4bf', '#22d3ee', '#38bdf8', '#818cf8', '#34d399', '#60a5fa', '#a78bfa'];
                  return (
                    <Bar 
                      key={mood} 
                      dataKey={mood} 
                      fill={colors[index % colors.length]} 
                      stackId="a"
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Session History Table */}
        <section className={`rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
          <h2 className="mb-3 text-base font-bold text-slate-900">Session history</h2>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10">
              <div className="mb-3 h-8 w-8 animate-spin rounded-full border-2 border-teal-100 border-t-teal-700"></div>
              <p className="text-xs text-slate-600">Loading your history...</p>
            </div>
          ) : (
            <>
              {/* Table Header */}
              <div className="mb-2 hidden grid-cols-[1fr_1.2fr_auto] gap-3 border-b border-slate-200 pb-2 sm:grid">
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Date & time</div>
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Mood</div>
                <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Rating</div>
              </div>

              {/* Table Rows */}
              <div className="space-y-1.5">
                {filteredSessions.map((session, index) => (
                  <div
                    key={session.id}
                    className="grid grid-cols-1 gap-2 rounded-lg border-b border-slate-100 px-2 py-2 transition-colors hover:bg-slate-50 sm:grid-cols-[1fr_1.2fr_auto] sm:items-center sm:gap-3"
                    style={{
                      animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s backwards`
                    }}
                  >
                    <div className="text-xs text-slate-700">
                      <div className="font-semibold">{session.date}</div>
                      <div className="text-slate-500">{session.time}</div>
                    </div>
                    <div className="text-xs font-medium text-slate-800">
                      <div className="flex items-center gap-2">
                        {session.mood}
                        {session.source === 'journal' && (
                          <span className="flex items-center gap-1 rounded-full border border-teal-100 bg-teal-50 px-2 py-0.5 text-[10px] text-teal-800">
                            <PencilIcon className="h-2 w-2" />
                            Journal
                          </span>
                        )}
                      </div>
                      {session.journalSummary && (
                        <p className="mt-0.5 line-clamp-1 text-[10px] font-normal italic text-slate-500">
                          &quot;{session.journalSummary}&quot;
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <span key={i}>
                          <StarIcon 
                            className={`h-3.5 w-3.5 ${i < session.rating ? 'text-amber-500' : 'text-slate-200'}`}
                            filled={i < session.rating} 
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Empty State (if no sessions) */}
              {filteredSessions.length === 0 && (
                <div className="py-8 text-center text-slate-600">
                  <p className="text-sm font-semibold">No session history for this filter</p>
                  <p className="mt-1 text-xs">Try selecting a different date range or mood filter.</p>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </main>
  );
}