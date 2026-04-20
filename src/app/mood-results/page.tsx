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

  const MOOD_DATA: Record<string, { emoji: string; message: string; color: string }> = {
    'Angry': { emoji: '😠', message: 'Take a deep breath. Let the music calm your spirit.', color: '#ef4444' },
    'Disgust': { emoji: '🤢', message: "Let's refresh your vibe with some clean, uplifting beats.", color: '#22c55e' },
    'Fear': { emoji: '😨', message: "Stay strong. We've got the perfect soundtrack to back you up.", color: '#a855f7' },
    'Happy': { emoji: '😊', message: "You're glowing! Let's keep this energy going with some hits.", color: '#eab308' },
    'Neutral': { emoji: '😐', message: 'A fresh start. Perfect for some chill background tunes.', color: '#94a3b8' },
    'Sad': { emoji: '😔', message: "It seems you might need some comfort. We're here for you.", color: '#3b82f6' },
    'Surprise': { emoji: '😲', message: "What a turn! Let's match that shock with something bold.", color: '#ec4899' }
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
      <div className={`relative z-10 w-full max-w-lg mx-4 transition-all duration-1000 scale-90 origin-center ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        <div className="backdrop-blur-3xl bg-white/10 border-2 border-white/20 rounded-[2.5rem] p-10 md:p-14 shadow-2xl flex flex-col items-center text-center">
          
          {/* Emoji */}
          <div className="mb-8">
            <div className="text-9xl drop-shadow-2xl animate-float">
              {moodInfo.emoji}
            </div>
          </div>

          {/* Detected Mood Badge */}
          <div className="mb-8">
            <div className="backdrop-blur-xl bg-white/20 border-2 border-white/30 rounded-full px-8 py-2.5 shadow-lg">
              <p className="text-sm md:text-base font-bold text-white tracking-widest uppercase">Detected Mood: <span style={{ color: moodInfo.color }}>{currentMood}</span></p>
            </div>
          </div>

          {/* Message */}
          <p className="text-white/90 text-lg md:text-xl mb-12 font-light leading-relaxed max-w-sm">
            {moodInfo.message}
          </p>

          {/* Action Buttons */}
          <div className="w-full space-y-4">
            <button
              onClick={handleViewRecommendations}
              className="w-full bg-[#9333ea] hover:bg-[#a855f7] active:scale-[0.98] text-white rounded-2xl py-4.5 px-8 font-bold text-lg transition-all duration-300 flex items-center justify-center gap-3 shadow-xl shadow-purple-900/30"
            >
              View Recommendations
              <ArrowIcon className="w-5 h-5" />
            </button>

            <button
              onClick={handleDetectAgain}
              className="w-full backdrop-blur-xl bg-white/5 hover:bg-white/15 active:scale-[0.98] border-2 border-white/20 rounded-2xl py-4.5 px-8 font-bold text-lg transition-all duration-300 flex items-center justify-center gap-3"
            >
              <RefreshIcon className="w-5 h-5 opacity-80" />
              Detect Again
            </button>
          </div>

          {detectedMood && (
            <div className="mt-10 pt-6 border-t border-white/10 w-full">
              <p className="text-white/40 text-[10px] font-mono tracking-[0.3em] uppercase">Confidence: {detectedMood.confidence.toFixed(1)}%</p>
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