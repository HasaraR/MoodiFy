'use client';

import React, { useState, useEffect } from 'react';
import { db } from "@/lib/firebase";
import { collection, query, where, orderBy, getDocs } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";

// Back Arrow Icon
const BackArrowIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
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
}

const EMOJIS: Record<string, string> = {
  'Angry': '🔥',
  'Disgust': '🌿',
  'Fear': '🛡️',
  'Happy': '✨',
  'Neutral': '🌊',
  'Sad': '🕯️',
  'Surprise': '⚡'
};

export default function MoodHistoryPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
  const [sessions, setSessions] = useState<MoodSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchHistory = async () => {
      setIsLoading(true);
      let cloudSessions: MoodSession[] = [];
      let localSessions: MoodSession[] = [];

      // 1. Try to fetch from Firestore
      if (user) {
        try {
          const q = query(
            collection(db, "mood_history"),
            where("userId", "==", user.uid),
            orderBy("timestamp", "desc")
          );
          
          const querySnapshot = await getDocs(q);
          cloudSessions = querySnapshot.docs.map(doc => {
            const data = doc.data();
            const dateObj = data.timestamp?.toDate() || new Date();
            return {
              id: doc.id,
              date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              time: dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
              mood: `${data.emotion} ${EMOJIS[data.emotion] || '🤔'}`,
              rating: data.rating || 0,
              rawEmotion: data.emotion,
              timestamp_ms: dateObj.getTime()
            };
          });
        } catch (error: unknown) {
          const firebaseError = error as { code?: string };
          if (firebaseError.code === 'permission-denied') {
            console.warn("Firestore permissions denied. Relying on local history.");
          } else {
            console.error("Error fetching mood history from Firestore: ", error);
          }
        }
      }

      // 2. Always fetch from Local Storage
      try {
        interface LocalData {
          id: string;
          emotion: string;
          confidence: number;
          timestamp: string;
          rating: number;
        }
        const localData: LocalData[] = JSON.parse(localStorage.getItem('mood_history_local') || '[]');
        localSessions = localData.map((item) => {
          const dateObj = new Date(item.timestamp);
          return {
            id: item.id,
            date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            time: dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
            mood: `${item.emotion} ${EMOJIS[item.emotion] || '🤔'}`,
            rating: item.rating || 0,
            rawEmotion: item.emotion,
            timestamp_ms: dateObj.getTime()
          };
        });
      } catch (e) {
        console.error("Error fetching local history:", e);
      }

      // 3. Merge and Sort
      const combined = [...cloudSessions, ...localSessions].sort((a, b) => {
        const timeA = a.timestamp_ms || 0;
        const timeB = b.timestamp_ms || 0;
        return timeB - timeA;
      });

      setSessions(combined);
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
  }, [user]);

  // Calculate stats from real data
  const calculateStats = () => {
    if (sessions.length === 0) return { totalSessions: 0, averageRating: 0, mostCommonMood: 'N/A' };
    
    const totalSessions = sessions.length;
    const averageRating = (sessions.reduce((acc, s) => acc + s.rating, 0) / totalSessions).toFixed(1);
    
    const moodCounts: Record<string, number> = {};
    sessions.forEach(s => {
      moodCounts[s.rawEmotion] = (moodCounts[s.rawEmotion] || 0) + 1;
    });
    
    const mostCommonMood = Object.keys(moodCounts).reduce((a, b) => moodCounts[a] > moodCounts[b] ? a : b);
    
    return { totalSessions, averageRating, mostCommonMood };
  };

  const stats = calculateStats();

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-y-auto overflow-x-hidden">
      {/* Animated gradient background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>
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
      <div className="relative z-10 px-6 py-8 max-w-7xl mx-auto scale-90 origin-center">

        {/* Back Button */}
        <button
          onClick={() => window.location.href = '/recommendations'}
          className={`backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2 mb-8 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}
        >
          <BackArrowIcon className="w-5 h-5" />
          Back to Recommendations
        </button>

        {/* Header */}
        <div className={`mb-8 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <h1 className="text-5xl font-bold mb-3">Mood History</h1>
          <p className="text-xl text-white/80">Track your emotional journey over time</p>
        </div>

        {/* Stats Cards */}
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>

          {/* Total Sessions Card */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-8">
            <h3 className="text-xl font-semibold mb-4 text-white/80">Total Sessions</h3>
            <p className="text-5xl font-bold">{stats.totalSessions}</p>
          </div>

          {/* Average Rating Card */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-8">
            <h3 className="text-xl font-semibold mb-4 text-white/80">Average Rating</h3>
            <p className="text-5xl font-bold">{stats.averageRating}</p>
          </div>

          {/* Most Common Mood Card */}
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-8">
            <h3 className="text-xl font-semibold mb-4 text-white/80">Most common mood</h3>
            <p className="text-5xl font-bold">{stats.mostCommonMood}</p>
          </div>
        </div>

        {/* Session History Table */}
        <div className={`backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-8 transition-all duration-1000 delay-600 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <h2 className="text-3xl font-bold mb-8">Session History</h2>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-purple-400 mb-4"></div>
              <p className="text-white/60 text-xl">Loading your journey...</p>
            </div>
          ) : (
            <>
              {/* Table Header */}
              <div className="grid grid-cols-3 gap-4 pb-6 border-b border-white/20 mb-6">
                <div className="text-xl font-semibold text-white/90">Date & Time</div>
                <div className="text-xl font-semibold text-white/90">Mood</div>
                <div className="text-xl font-semibold text-white/90">Feedback Rating</div>
              </div>

              {/* Table Rows */}
              <div className="space-y-4">
                {sessions.map((session, index) => (
                  <div
                    key={session.id}
                    className="grid grid-cols-3 gap-4 py-4 border-b border-white/10 last:border-0 hover:bg-white/5 rounded-xl px-4 transition-all duration-300"
                    style={{
                      animation: `fadeIn 0.5s ease-out ${0.2 + index * 0.05}s backwards`
                    }}
                  >
                    <div className="text-lg text-white/90">
                      <div className="font-medium">{session.date}</div>
                      <div className="text-white/60 text-base">{session.time}</div>
                    </div>
                    <div className="text-lg text-white/90 font-medium">
                      {session.mood}
                    </div>
                    <div className="flex items-center gap-2">
                      {[...Array(5)].map((_, i) => (
                        <span key={i} className="text-2xl">
                          {i < session.rating ? '⭐' : '☆'}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Empty State (if no sessions) */}
              {sessions.length === 0 && (
                <div className="text-center py-16 text-white/60">
                  <p className="text-xl">No session history yet</p>
                  <p className="text-base mt-2">Start detecting your mood to see your history</p>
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