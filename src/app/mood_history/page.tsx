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
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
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
    <div className="fixed inset-0 bg-linear-to-br from-slate-900 via-teal-900 to-cyan-900 text-white overflow-y-auto overflow-x-hidden">
      {/* Animated gradient background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      {/* Floating glassmorphic shapes */}
      {floatingElements.map((el) => (
        <div
          key={el.id}
          className="absolute w-32 h-32 rounded-full backdrop-blur-xl bg-white/5 border border-white/10"
          style={{
            left: el.left,
            top: el.top,
            animation: `float ${el.duration}s ease-in-out infinite`,
            animationDelay: `${el.delay}s`
          }}
        />
      ))}

      {/* Main content */}
      <div className="relative z-10 px-4 py-4 max-w-7xl mx-auto">

        {/* Back Button */}
        <button
          onClick={() => window.location.href = '/recommendations'}
          className={`backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-xl px-4 py-2 font-semibold transition-all duration-300 flex items-center gap-2 mb-4 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}
        >
          <BackArrowIcon className="w-5 h-5" />
          Back to Recommendations
        </button>

        {/* Header */}
        <div className={`mb-6 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <h1 className="text-4xl font-bold mb-1">Mood History</h1>
          <p className="text-lg text-white/80">Track your emotional journey over time</p>
        </div>

        {/* Controls: Date Range & Mood Filter */}
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          
          {/* Date Range Selector */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-4">
            <label className="block text-sm font-semibold text-white/80 mb-3">Date Range</label>
            <div className="flex gap-2">
              {([7, 14, 30] as const).map(days => (
                <button
                  key={days}
                  onClick={() => setDateRange(days)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                    dateRange === days
                      ? 'bg-linear-to-r from-teal-500 to-cyan-500 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  {days}d
                </button>
              ))}
            </div>
          </div>

          {/* Mood Filter */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-4">
            <label className="block text-sm font-semibold text-white/80 mb-3">Filter by Mood</label>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setMoodFilter('all')}
                className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                  moodFilter === 'all'
                    ? 'bg-linear-to-r from-teal-500 to-cyan-500 text-white'
                    : 'bg-white/10 text-white/70 hover:bg-white/20'
                }`}
              >
                All
              </button>
              {allMoods.map(mood => (
                <button
                  key={mood}
                  onClick={() => setMoodFilter(mood)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all duration-300 ${
                    moodFilter === mood
                      ? 'bg-linear-to-r from-teal-500 to-cyan-500 text-white'
                      : 'bg-white/10 text-white/70 hover:bg-white/20'
                  }`}
                >
                  {mood} {EMOJIS[mood]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className={`grid grid-cols-1 md:grid-cols-4 gap-3 mb-6 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>

          {/* Total Sessions Card */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-4">
            <h3 className="text-sm font-semibold mb-2 text-white/80">Total Sessions</h3>
            <p className="text-3xl font-bold">{stats.totalSessions}</p>
          </div>

          {/* Average Rating Card */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-4">
            <h3 className="text-sm font-semibold mb-2 text-white/80">Average Rating</h3>
            <p className="text-3xl font-bold">{stats.averageRating}</p>
          </div>

          {/* Most Common Mood Card */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-4">
            <h3 className="text-sm font-semibold mb-2 text-white/80">Most Common Mood</h3>
            <p className="text-3xl font-bold">{stats.mostCommonMood} {EMOJIS[stats.mostCommonMood] || '🤔'}</p>
          </div>

          {/* Streak Card */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-4">
            <h3 className="text-sm font-semibold mb-2 text-white/80">Current Streak</h3>
            <p className="text-3xl font-bold">{stats.streak} 🔥</p>
          </div>
        </div>

        {/* Weekly Insights Section */}
        <div className={`transition-all duration-1000 delay-350 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-6 relative overflow-hidden mb-8">
            <div className="absolute top-0 right-0 p-4 opacity-10">
              <SparklesIcon className="w-24 h-24" />
            </div>
            <h3 className="text-2xl font-bold mb-4 flex items-center gap-2">
              Weekly AI Insights <SparklesIcon className="w-6 h-6 text-teal-400" />
            </h3>
            
            {isInsightLoading ? (
              <div className="flex items-center gap-4 py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-white"></div>
                <p className="text-white/60 italic text-lg">AI is analyzing your emotional patterns...</p>
              </div>
            ) : (
              <p className="text-xl text-white/90 italic leading-relaxed whitespace-pre-wrap">
                {weeklyInsight || "Not enough data yet. Keep tracking your mood to unlock AI-powered insights!"}
              </p>
            )}
          </div>
        </div>

        {/* Mood Frequency Chart */}
        {!isLoading && sessions.length > 0 && (
          <div className={`backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-6 mb-6 transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            <h2 className="text-2xl font-bold mb-4">Mood Frequency Timeline</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.7)" />
                <YAxis stroke="rgba(255,255,255,0.7)" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(0,0,0,0.8)', 
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '8px'
                  }}
                  labelStyle={{ color: '#fff' }}
                />
                <Legend wrapperStyle={{ color: 'rgba(255,255,255,0.8)' }} />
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
        <div className={`backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-4 transition-all duration-1000 delay-600 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <h2 className="text-2xl font-bold mb-4">Session History</h2>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-teal-500 mb-4"></div>
              <p className="text-white/60 text-xl">Loading your journey...</p>
            </div>
          ) : (
            <>
              {/* Table Header */}
              <div className="grid grid-cols-3 gap-3 pb-3 border-b border-white/20 mb-3">
                <div className="text-base font-semibold text-white/90">Date & Time</div>
                <div className="text-base font-semibold text-white/90">Mood</div>
                <div className="text-base font-semibold text-white/90">Feedback Rating</div>
              </div>

              {/* Table Rows */}
              <div className="space-y-2">
                {filteredSessions.map((session, index) => (
                  <div
                    key={session.id}
                    className="grid grid-cols-3 gap-3 py-2 border-b border-white/10 last:border-0 hover:bg-white/5 rounded-xl px-2 transition-all duration-300"
                    style={{
                      animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s backwards`
                    }}
                  >
                    <div className="text-sm text-white/90">
                      <div className="font-medium">{session.date}</div>
                      <div className="text-white/60 text-xs">{session.time}</div>
                    </div>
                    <div className="text-sm text-white/90 font-medium">
                      <div className="flex items-center gap-2">
                        {session.mood}
                        {session.source === 'journal' && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/20 text-[10px] text-teal-300 border border-teal-500/30">
                            <PencilIcon className="w-2 h-2" />
                            Journal
                          </span>
                        )}
                      </div>
                      {session.journalSummary && (
                        <p className="text-white/40 text-[11px] font-normal italic mt-0.5 line-clamp-1">
                          &quot;{session.journalSummary}&quot;
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <span key={i}>
                          <StarIcon 
                            className={`w-4 h-4 ${i < session.rating ? 'text-teal-400 drop-shadow-[0_0_5px_rgba(45,212,191,0.5)]' : 'text-white/20'}`} 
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
                <div className="text-center py-8 text-white/60">
                  <p className="text-lg">No session history for this filter</p>
                  <p className="text-sm mt-1">Try selecting a different date range or mood filter</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          33% {
            transform: translateY(-30px) rotate(5deg);
          }
          66% {
            transform: translateY(20px) rotate(-5deg);
          }
        }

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
    </div>
  );
}