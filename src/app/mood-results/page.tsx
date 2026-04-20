'use client';

import React, { useState, useEffect } from 'react';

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

  useEffect(() => {
    // Read from session storage
    const stored = sessionStorage.getItem('moodResults');
    if (stored) {
      try {
        const results = JSON.parse(stored);
        if (results && results.length > 0) {
          setTimeout(() => setDetectedMood(results[0]), 0);
        }
      } catch (e) {
        console.error('Failed to parse mood results', e);
      }
    }

    const timer = setTimeout(() => {
      setIsVisible(true);

      // Generate floating glassmorphic elements
      const elements = Array.from({ length: 8 }, (_, i) => ({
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

  const MOOD_DATA: Record<string, { emoji: string; message: string }> = {
    'Angry': { emoji: '😠', message: 'Take a deep breath. Let the music calm your spirit.' },
    'Disgust': { emoji: '🤢', message: "Let's refresh your vibe with some clean, uplifting beats." },
    'Fear': { emoji: '😨', message: "Stay strong. We've got the perfect soundtrack to back you up." },
    'Happy': { emoji: '😊', message: "You're glowing! Let's keep this energy going with some hits." },
    'Neutral': { emoji: '😐', message: 'A fresh start. Perfect for some chill background tunes.' },
    'Sad': { emoji: '😔', message: "It seems you might need some comfort. We're here for you." },
    'Surprise': { emoji: '😲', message: "What a turn! Let's match that shock with something bold." }
  };

  const currentMood = detectedMood?.emotion || 'Unknown';
  const moodInfo = MOOD_DATA[currentMood] || { emoji: '🤔', message: 'Something went wrong, but we can still find some music for you.' };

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
    <div className="fixed inset-0 bg-gradient-to-br from-[#1a1c4b] via-[#4c1d95] to-[#831843] text-white overflow-hidden flex items-center justify-center">
      {/* Animated gradient background / Floating circles */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {floatingElements.map((el) => (
          <div
            key={el.id}
            className="absolute w-48 h-48 rounded-full bg-white/5 blur-3xl animate-pulse"
            style={{
              left: el.left,
              top: el.top,
              animationDelay: `${el.delay}s`,
              animationDuration: `${el.duration / 2}s`
            }}
          />
        ))}
      </div>

      {/* Main glassmorphic card */}
      <div className={`relative z-10 w-full max-w-lg mx-4 transition-all duration-1000 scale-90 origin-center ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-12 shadow-2xl">
          {/* Emoji */}
          <div className="mb-6">
            <div className="text-9xl drop-shadow-lg">
              {moodInfo.emoji}
            </div>
          </div>

          {/* Detected Mood Badge */}
          <div className="mb-6">
            <div className="backdrop-blur-lg bg-white/20 border border-white/30 rounded-full px-8 py-2">
              <p className="text-lg font-bold text-white whitespace-nowrap">Detected Mood: {currentMood}</p>
            </div>
          </div>

          {/* Message */}
          <p className="text-center text-lg text-white/90 mb-10 leading-relaxed max-w-[280px]">
            {moodInfo.message}
          </p>

          {/* Action Buttons */}
          <div className="w-full space-y-4">
            <button
              onClick={handleViewRecommendations}
              className="w-full bg-[#9333ea] hover:bg-[#a855f7] text-white rounded-2xl py-4 px-6 font-semibold text-lg transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-purple-900/20"
            >
              View Recommendations
              <ArrowIcon className="w-5 h-5" />
            </button>

            <button
              onClick={handleDetectAgain}
              className="w-full backdrop-blur-md bg-white/5 hover:bg-white/10 border border-white/30 rounded-2xl py-4 px-6 font-semibold text-lg transition-all duration-300 flex items-center justify-center gap-2"
            >
              <RefreshIcon className="w-5 h-5" />
              Detect Again
            </button>
          </div>
          
          {detectedMood && (
            <p className="mt-6 text-white/40 text-xs font-mono tracking-tight">Confidence: {detectedMood.confidence.toFixed(1)}%</p>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
      `}</style>
    </div>
  );
}