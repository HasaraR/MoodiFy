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
      {/* Animated gradient background / Floating circles with borders */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {/* Top left circle */}
        <div className="absolute top-20 left-10 h-40 w-40 rounded-full border-2 border-purple-500/30 opacity-60 animate-pulse"></div>
        {/* Middle left large circle */}
        <div className="absolute top-1/3 left-0 h-56 w-56 rounded-full border-2 border-purple-400/20 opacity-40" style={{ animation: 'float 20s ease-in-out infinite' }}></div>
        {/* Bottom left circle */}
        <div className="absolute bottom-20 left-20 h-32 w-32 rounded-full border-2 border-purple-500/25 opacity-50" style={{ animation: 'float 25s ease-in-out infinite 2s' }}></div>
        {/* Right side large circle */}
        <div className="absolute top-1/2 right-0 h-64 w-64 rounded-full border-2 border-pink-500/25 opacity-45" style={{ animation: 'float 22s ease-in-out infinite 1s' }}></div>
        {/* Top right small circle */}
        <div className="absolute top-40 right-32 h-28 w-28 rounded-full border-2 border-purple-400/20 opacity-35 animate-pulse" style={{ animationDelay: '1s' }}></div>
        
        {/* Additional floating circles */}
        {/* Far top left */}
        <div className="absolute -top-10 -left-20 h-48 w-48 rounded-full border-2 border-purple-500/15 opacity-30" style={{ animation: 'float 28s ease-in-out infinite 3s' }}></div>
        {/* Center bottom circle */}
        <div className="absolute bottom-0 left-1/3 h-52 w-52 rounded-full border-2 border-pink-500/20 opacity-35" style={{ animation: 'float 24s ease-in-out infinite 1.5s' }}></div>
        {/* Bottom right corner */}
        <div className="absolute bottom-10 right-20 h-36 w-36 rounded-full border-2 border-purple-400/25 opacity-45 animate-pulse" style={{ animationDelay: '0.5s' }}></div>
        {/* Top center area */}
        <div className="absolute -top-5 left-1/2 h-44 w-44 rounded-full border-2 border-pink-500/15 opacity-25" style={{ animation: 'float 26s ease-in-out infinite 2.5s' }}></div>
        {/* Right middle small circle */}
        <div className="absolute top-1/4 right-10 h-24 w-24 rounded-full border-2 border-purple-500/30 opacity-50" style={{ animation: 'float 23s ease-in-out infinite 3.5s' }}></div>
        {/* Far bottom left */}
        <div className="absolute -bottom-10 left-1/4 h-40 w-40 rounded-full border-2 border-pink-400/20 opacity-30 animate-pulse" style={{ animationDelay: '1.5s' }}></div>
        {/* Left center medium circle */}
        <div className="absolute top-1/2 -left-16 h-48 w-48 rounded-full border-2 border-purple-400/15 opacity-35" style={{ animation: 'float 27s ease-in-out infinite 1.2s' }}></div>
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
          0%, 100% { transform: translateY(0px) translateX(0px); }
          33% { transform: translateY(-20px) translateX(10px); }
          66% { transform: translateY(20px) translateX(-10px); }
        }
        .animate-float {
          animation: float 4s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}