'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from "@/context/AuthContext";
import { fetchMoodHistory } from "@/lib/moodHistory";
import { useRouter } from 'next/navigation';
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
  feedbackComment?: string;
}

type MoodSourceFilter = 'all' | 'face' | 'journal';
type SessionSortOrder = 'newest' | 'oldest';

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
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [sessions, setSessions] = useState<MoodSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dateRange, setDateRange] = useState<7 | 14 | 30>(7);
  const [moodFilter, setMoodFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<MoodSourceFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SessionSortOrder>('newest');
  const [exportMessage, setExportMessage] = useState('');
  const [isExporting, setIsExporting] = useState(false);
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
            journalSummary: e.journalSummary,
            feedbackComment: e.feedbackComment,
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
            feedbackComment?: string;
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
                journalSummary: item.journalSummary,
                feedbackComment: item.feedbackComment,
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
    
    const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
    const filtered = sessions
      .filter((session) => moodFilter === 'all' || session.rawEmotion === moodFilter)
      .filter((session) => sourceFilter === 'all' || session.source === sourceFilter)
      .filter((session) => {
        if (!normalizedQuery) return true;
        return [
          session.rawEmotion,
          session.mood,
          session.date,
          session.time,
          session.journalSummary,
          session.feedbackComment,
        ].some((value) => value?.toLocaleLowerCase().includes(normalizedQuery));
      })
      .sort((first, second) => {
        const difference = (first.timestamp_ms || 0) - (second.timestamp_ms || 0);
        return sortOrder === 'newest' ? -difference : difference;
      });
    
    const totalSessions = filtered.length;
    const ratedSessions = filtered.filter((session) => session.rating > 0);
    const averageRating = ratedSessions.length > 0
      ? (ratedSessions.reduce((total, session) => total + session.rating, 0) / ratedSessions.length).toFixed(1)
      : 0;
    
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
    
    const moodDays = Array.from(new Set(filtered.map((session) => {
      const date = new Date(session.timestamp_ms || 0);
      return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    }))).sort((first, second) => second - first);
    let streak = 0;
    if (moodDays.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayKey = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
      const mostRecentMoodDay = moodDays[0];
      const daysSinceLatest = Math.round((todayKey - mostRecentMoodDay) / 86_400_000);
      if (daysSinceLatest <= 1) {
        streak = 1;
        for (let index = 1; index < moodDays.length; index += 1) {
          if (moodDays[index - 1] - moodDays[index] !== 86_400_000) break;
          streak += 1;
        }
      }
    }

    // Build chart data - mood frequency by day
    const chartMap: Record<string, { timestamp: number; label: string; moods: Record<string, number> }> = {};
    filtered.forEach(session => {
      const sessionDate = new Date(session.timestamp_ms || 0);
      const dayKey = `${sessionDate.getFullYear()}-${sessionDate.getMonth()}-${sessionDate.getDate()}`;
      if (!chartMap[dayKey]) {
        chartMap[dayKey] = {
          timestamp: new Date(sessionDate.getFullYear(), sessionDate.getMonth(), sessionDate.getDate()).getTime(),
          label: sessionDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          moods: {},
        };
        moodsList.forEach(mood => {
          chartMap[dayKey].moods[mood] = 0;
        });
      }
      chartMap[dayKey].moods[session.rawEmotion]++;
    });

    const chartDataArray = Object.values(chartMap)
      .sort((first, second) => first.timestamp - second.timestamp)
      .map(({ label, moods }) => ({ name: label, ...moods }));

    return {
      stats: { totalSessions, averageRating, mostCommonMood, streak },
      filteredSessions: filtered,
      chartData: chartDataArray,
      allMoods: moodsList
    };
  }, [sessions, moodFilter, sourceFilter, searchQuery, sortOrder]);

  const exportFilteredSessions = async () => {
    setIsExporting(true);
    setExportMessage('');
    try {
      const { jsPDF } = await import('jspdf');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 12;
      const columns = [
        { title: 'Date', width: 31 },
        { title: 'Time', width: 23 },
        { title: 'Mood', width: 36 },
        { title: 'Rating', width: 19 },
        { title: 'Source', width: 32 },
        { title: 'Notes', width: pageWidth - margin * 2 - 141 },
      ];
      let replacedSpecialCharacters = false;
      const safePdfText = (value: string | number) => {
        const text = String(value).replace(/\s+/g, ' ').trim();
        if (/[^\x20-\x7E]/.test(text)) replacedSpecialCharacters = true;
        return text.replace(/[^\x20-\x7E]/g, '?');
      };

      pdf.setProperties({ title: 'MoodiFy Mood History', subject: 'Mood history export' });
      pdf.setTextColor(15, 23, 42);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(18);
      pdf.text('MoodiFy Mood History', margin, 17);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      pdf.setTextColor(71, 85, 105);
      pdf.text(`Exported ${new Date().toLocaleString()}  |  ${filteredSessions.length} entries  |  Last ${dateRange} days`, margin, 23);
      let y = 31;

      const drawTableHeader = () => {
        pdf.setFillColor(15, 118, 110);
        pdf.rect(margin, y, pageWidth - margin * 2, 8, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8);
        pdf.setTextColor(255, 255, 255);
        let x = margin;
        columns.forEach((column) => {
          pdf.text(column.title, x + 2, y + 5.3);
          x += column.width;
        });
        y += 8;
      };

      drawTableHeader();
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      filteredSessions.forEach((session, index) => {
        const row = [
          session.date,
          session.time,
          session.rawEmotion,
          session.rating ? `${session.rating} / 5` : 'Not rated',
          session.source === 'journal' ? 'Journal' : 'Mood check-in',
          [session.journalSummary, session.feedbackComment ? `Feedback: ${session.feedbackComment}` : '']
            .filter(Boolean)
            .join(' | ') || '-',
        ].map(safePdfText);
        const summaryLines = pdf.splitTextToSize(row[5], columns[5].width - 4) as string[];
        const rowHeight = Math.max(9, summaryLines.length * 3.8 + 4);

        if (y + rowHeight > pageHeight - 14) {
          pdf.addPage();
          y = margin;
          drawTableHeader();
          pdf.setFont('helvetica', 'normal');
          pdf.setFontSize(8);
        }

        if (index % 2 === 0) {
          pdf.setFillColor(240, 253, 250);
          pdf.rect(margin, y, pageWidth - margin * 2, rowHeight, 'F');
        }
        pdf.setDrawColor(226, 232, 240);
        pdf.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
        pdf.setTextColor(51, 65, 85);
        let x = margin;
        row.slice(0, 5).forEach((value, cellIndex) => {
          pdf.text(pdf.splitTextToSize(value, columns[cellIndex].width - 4), x + 2, y + 5.5);
          x += columns[cellIndex].width;
        });
        pdf.text(summaryLines, x + 2, y + 5.5);
        y += rowHeight;
      });

      const pageCount = pdf.getNumberOfPages();
      for (let page = 1; page <= pageCount; page += 1) {
        pdf.setPage(page);
        pdf.setFontSize(8);
        pdf.setTextColor(100, 116, 139);
        pdf.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 6, { align: 'right' });
      }

      pdf.save(`mood-history-${dateRange}-days.pdf`);
      setExportMessage(
        `PDF downloaded with ${filteredSessions.length} ${filteredSessions.length === 1 ? 'entry' : 'entries'}.` +
        (replacedSpecialCharacters ? ' Some non-English characters were replaced because the PDF font does not support them.' : '')
      );
    } catch (error) {
      console.error('Unable to create mood history PDF:', error);
      setExportMessage('Could not create your PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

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
          type="button"
          onClick={() => router.push('/recommendations')}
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
        {!isLoading && chartData.length > 0 && (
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
          <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900">Session history</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Showing {filteredSessions.length} of {sessions.length} {sessions.length === 1 ? 'entry' : 'entries'}
              </p>
            </div>
            <button
              type="button"
              onClick={exportFilteredSessions}
              disabled={isLoading || isExporting || filteredSessions.length === 0}
              aria-busy={isExporting}
              className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isExporting ? 'Creating PDF…' : 'Export PDF'}
            </button>
          </div>

          {!isLoading && (
            <div className="mb-3 grid gap-2 border-b border-slate-100 pb-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
              <label className="sr-only" htmlFor="history-search">Search mood history</label>
              <input
                id="history-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.currentTarget.value)}
                placeholder="Search moods or journal summaries..."
                className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
              <label className="sr-only" htmlFor="history-source">Filter by entry source</label>
              <select
                id="history-source"
                value={sourceFilter}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value === 'all' || value === 'face' || value === 'journal') setSourceFilter(value);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="all">All entry types</option>
                <option value="face">Mood check-ins</option>
                <option value="journal">Journal entries</option>
              </select>
              <label className="sr-only" htmlFor="history-sort">Sort history</label>
              <select
                id="history-sort"
                value={sortOrder}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value === 'newest' || value === 'oldest') setSortOrder(value);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          )}

          {exportMessage && (
            <p role="status" className="mb-2 text-xs text-teal-800">{exportMessage}</p>
          )}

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
                      {session.feedbackComment && (
                        <p className="mt-0.5 line-clamp-1 text-[10px] font-normal text-teal-800">
                          Feedback: {session.feedbackComment}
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
                  <p className="text-sm font-semibold">
                    {sessions.length === 0 ? 'No mood history yet' : 'No entries match these filters'}
                  </p>
                  <p className="mt-1 text-xs">
                    {sessions.length === 0
                      ? 'Your mood check-ins and journal entries will appear here.'
                      : 'Try changing your search or filters.'}
                  </p>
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