'use client';

import React, { useState, useEffect } from 'react';

// Arrow Icon
const ArrowIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
  </svg>
);

// Refresh Icon
const RefreshIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

export default function MoodResultPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);

  useEffect(() => {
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

  const handleViewRecommendations = () => {
    // Navigate to recommendations page
    console.log('Navigating to recommendations...');
    window.location.href = '/recommendations';
  };

  const handleDetectAgain = () => {
    // Navigate back to camera access page
    console.log('Detecting again...');
    window.location.href = '/camera_access';
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-hidden">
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

      {/* Main content wrapper with scroll support */}
      <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden flex items-center justify-center py-12">
        {/* Main glassmorphic card */}
        <div className={`relative z-10 w-full max-w-lg mx-4 transition-all duration-1000 scale-90 origin-center ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
          <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-12 shadow-2xl">

            {/* Emoji */}
            <div className="flex justify-center mb-6">
              <div className="text-9xl">😔</div>
            </div>

            {/* Detected Mood Badge */}
            <div className="flex justify-center mb-6">
              <div className="backdrop-blur-lg bg-white/20 border-2 border-white/30 rounded-full px-6 py-2">
                <p className="text-xl font-bold">Detected Mood: Sad</p>
              </div>
            </div>

            {/* Message */}
            <p className="text-center text-xl text-white/90 mb-12 leading-relaxed">
              It seems you might need some comfort. We&apos;re here for you.
            </p>

            {/* Buttons */}
            <div className="space-y-4">
              {/* View Recommendations Button */}
              <button
                onClick={handleViewRecommendations}
                className="w-full backdrop-blur-lg bg-gradient-to-r from-purple-600/60 to-purple-500/60 hover:from-purple-600/80 hover:to-purple-500/80 border-2 border-purple-400/40 rounded-2xl py-4 px-6 font-semibold text-xl transition-all duration-300 transform hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/30 flex items-center justify-center gap-3"
              >
                View Recommendations
                <ArrowIcon className="w-6 h-6" />
              </button>

              {/* Detect Again Button */}
              <button
                onClick={handleDetectAgain}
                className="w-full backdrop-blur-lg bg-white/5 hover:bg-white/10 border-2 border-white/30 hover:border-white/40 rounded-2xl py-4 px-6 font-semibold text-xl transition-all duration-300 transform hover:scale-105 hover:shadow-xl hover:shadow-white/10 flex items-center justify-center gap-3"
              >
                <RefreshIcon className="w-6 h-6" />
                Detect Again
              </button>
            </div>
          </div>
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
      `}</style>
    </div>
  );
}