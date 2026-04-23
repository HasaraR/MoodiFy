'use client';

import React, { useState, useEffect, useRef } from 'react';
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";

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
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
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
      const elements = Array.from({ length: 12 }, (_, i) => ({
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
    if (loading) return; // Wait for auth to resolve

    const saveMoodToHistory = async (userId: string, moodData: { emotion: string; confidence: number }) => {
      try {
        const docRef = await addDoc(collection(db, "mood_history"), {
          userId,
          emotion: moodData.emotion,
          confidence: moodData.confidence,
          timestamp: serverTimestamp(),
          rating: 0 
        });
        sessionStorage.setItem('lastMoodHistoryId', docRef.id);
        console.log("Mood saved to Firestore");
      } catch (error: unknown) {
        const firebaseError = error as { code?: string; message?: string };
        if (firebaseError.code === 'permission-denied') {
          console.warn("Firestore permissions denied. Saving to local history fallback.");
          saveToLocalFallback(moodData);
        } else {
          console.error("Error saving mood to history: ", error);
        }
      }
    };

    const saveToLocalFallback = (moodData: { emotion: string; confidence: number }) => {
      try {
        const localHistory = JSON.parse(localStorage.getItem('mood_history_local') || '[]');
        const newEntry = {
          id: `local_${Date.now()}`,
          userId: user?.uid || 'guest',
          emotion: moodData.emotion,
          confidence: moodData.confidence,
          timestamp: new Date().toISOString(),
          rating: 0
        };
        localHistory.push(newEntry);
        localStorage.setItem('mood_history_local', JSON.stringify(localHistory));
        sessionStorage.setItem('lastMoodHistoryId', newEntry.id);
        console.log("Mood saved to local storage fallback");
      } catch (e) {
        console.error("Failed to save to local storage:", e);
      }
    };

    if (detectedMood && !hasSaved.current) {
      if (user) {
        saveMoodToHistory(user.uid, detectedMood);
      } else {
        // Guest mode - save locally
        console.log("Guest detected. Saving to local history.");
        saveToLocalFallback(detectedMood);
      }
      hasSaved.current = true;
    }
  }, [user, loading, detectedMood]);

  const MOOD_DATA: Record<string, { emoji: string; message: string; color: string }> = {
    'Angry': { emoji: '🔥', message: "Channel that energy. Let's find something to help you find your center.", color: '#ef4444' },
    'Disgust': { emoji: '🌿', message: "Time for a palate cleanser. Let's refresh your mood with something pure.", color: '#22c55e' },
    'Fear': { emoji: '🛡️', message: "You are safe here. Let's find some soothing sounds to ground you.", color: '#a855f7' },
    'Happy': { emoji: '✨', message: "Pure radiance! Let's celebrate this vibe with some uplifting hits.", color: '#eab308' },
    'Neutral': { emoji: '🌊', message: "Perfectly balanced. Ideal for deep focus or a gentle drift.", color: '#94a3b8' },
    'Sad': { emoji: '🕯️', message: "It's okay to feel this way. We've curated some comfort for your soul.", color: '#3b82f6' },
    'Surprise': { emoji: '⚡', message: "What an unexpected spark! Let's match that energy with something bold.", color: '#ec4899' }
  };

  const currentMood = detectedMood?.emotion || 'Unknown';
  const moodInfo = MOOD_DATA[currentMood] || { emoji: '🤔', message: 'Something went wrong, but we can still find some music for you.', color: '#ffffff' };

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
    <div className="fixed inset-0 bg-gradient-to-br from-[#1a1c4b] via-[#4c1d95] to-[#831843] text-white overflow-hidden flex items-center justify-center tracking-tight">
      {/* Animated gradient background / Floating circles */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {floatingElements.map((el) => (
          <div
            key={el.id}
            className="absolute h-40 w-40 rounded-full bg-white/5 blur-3xl animate-pulse"
            style={{
              left: el.left,
              top: el.top,
              animationDelay: `${el.delay}s`,
              animationDuration: `${el.duration}s`
            }}
          />
        ))}
      </div>

      {/* Main glassmorphic card */}
      <div className={`relative z-10 w-full max-w-sm mx-4 transition-all duration-1000 origin-center ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        <div className="backdrop-blur-3xl bg-white/10 border-2 border-white/20 rounded-[2.5rem] p-6 md:p-8 shadow-2xl flex flex-col items-center text-center">
          
          {/* Emoji */}
          <div className="mb-6">
            <div className="text-6xl drop-shadow-2xl animate-float">
              {moodInfo.emoji}
            </div>
          </div>

          {/* Detected Mood Badge */}
          <div className="mb-6">
            <div className="backdrop-blur-xl bg-white/20 border-2 border-white/30 rounded-full px-6 py-2 shadow-lg">
              <p className="text-xs md:text-sm font-bold text-white tracking-widest uppercase">Detected Mood: <span style={{ color: moodInfo.color }}>{currentMood}</span></p>
            </div>
          </div>

          {/* Message */}
          <p className="text-white/90 text-base md:text-lg mb-8 font-light leading-relaxed max-w-xs">
            {moodInfo.message}
          </p>

          {/* Action Buttons */}
          <div className="w-full space-y-3">
            <button
              onClick={handleViewRecommendations}
              className="w-full bg-[#9333ea] hover:bg-[#a855f7] active:scale-[0.98] text-white rounded-2xl py-3 px-6 font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 shadow-xl shadow-purple-900/30"
            >
              View Recommendations
              <ArrowIcon className="w-4 h-4" />
            </button>

            <button
              onClick={handleDetectAgain}
              className="w-full backdrop-blur-xl bg-white/5 hover:bg-white/15 active:scale-[0.98] border-2 border-white/20 rounded-2xl py-3 px-6 font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2"
            >
              <RefreshIcon className="w-4 h-4 opacity-80" />
              Detect Again
            </button>
          </div>

          {detectedMood && (
            <div className="mt-6 pt-4 border-t border-white/10 w-full">
              <div className="flex justify-between items-center mb-3">
                <p className="text-white/40 text-[9px] font-mono tracking-[0.2em] uppercase">Confidence: {detectedMood.confidence.toFixed(1)}%</p>
                <div className="flex gap-1 text-xs">
                  <span>{moodInfo.emoji}</span>
                  <span className="text-white/60">Tailored for you</span>
                </div>
              </div>
              
              {/* Quick Suggestion */}
              <div className="backdrop-blur-md bg-white/5 rounded-xl p-3 border border-white/10 text-left flex items-center gap-3 hover:bg-white/10 transition-all duration-300 cursor-pointer group" onClick={handleViewRecommendations}>
                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center text-lg flex-shrink-0 group-hover:scale-110 transition-transform">
                  {currentMood === 'Happy' ? '🎵' : currentMood === 'Sad' ? '📖' : currentMood === 'Angry' ? '🧘' : '🎬'}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white/90">Instant suggestion</h4>
                  <p className="text-xs text-white/50 truncate">Based on your {currentMood.toLowerCase()} vibe</p>
                </div>
                <ArrowIcon className="w-3 h-3 text-white/30 group-hover:text-white group-hover:translate-x-1 transition-all flex-shrink-0" />
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-30px) rotate(5deg); }
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}