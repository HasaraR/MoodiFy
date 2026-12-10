'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

// Custom SVG Icons
const HeartIcon = ({ className = "w-6 h-6", strokeWidth = 2 }: { className?: string; strokeWidth?: number }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const SparklesIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

const ShieldIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

export default function HomePage() {
  const router = useRouter();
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

  return (
    <div className="fixed inset-0 bg-linear-to-br from-slate-900 via-teal-900 to-cyan-900 text-white overflow-hidden">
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

      {/* Main content wrapper with scaling and scroll support */}
      <div className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden pt-0 pb-20">
        <div className="flex flex-col items-center justify-start gap-2 px-4">

          {/* Logo with glassmorphic background */}
          <div className={`relative -mt-8 -mb-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
            <div className="relative">
              {/* Logo */}
              <div className="relative z-10 w-96 h-96 flex items-center justify-center transition-all duration-500">
                <Image
                  src="/logo.png"
                  alt="MoodiFy Logo"
                  fill
                  className="object-contain filter brightness-0 invert opacity-95 drop-shadow-[0_0_25px_rgba(45,212,191,0.5)]"
                  priority
                />
              </div>
            </div>
          </div>

          {/* Main heading */}
          <h1 className={`text-3xl md:text-4xl lg:text-5xl font-bold text-center mb-2 max-w-4xl transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            Feel Better with Smart Recommendations
          </h1>

          {/* Subtitle */}
          <p className={`text-base md:text-lg text-white/70 text-center max-w-3xl mb-4 transition-all duration-1000 delay-500 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
            Our AI-powered mood detection helps you discover personalized music, books, videos, and wellness content based on how you feel right now
          </p>

          {/* Glassmorphic feature cards */}
          <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 lg:gap-4 max-w-7xl w-full mb-6 transition-all duration-1000 delay-700 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>

            {/* Card 1 - AI-Powered Detection */}
            <div 
              onClick={() => router.push('/camera_access')}
              className="group relative backdrop-blur-xl bg-white/10 rounded-3xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-teal-500/20 cursor-pointer"
            >
              <div className="relative z-10">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 group-hover:bg-white/30 transition-colors border border-white/30">
                  <SparklesIcon className="w-5 h-5 text-teal-200" />
                </div>
                <h3 className="text-lg font-bold mb-2 text-white">AI-Powered Detection</h3>
                <p className="text-sm text-white/70">Advanced emotion recognition technology</p>
              </div>
            </div>

            {/* Card 2 - Personalized Content */}
            <div className="group relative backdrop-blur-xl bg-white/10 rounded-3xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-cyan-500/20">
              <div className="relative z-10">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 group-hover:bg-white/30 transition-colors border border-white/30">
                  <HeartIcon className="w-5 h-5 text-cyan-200" />
                </div>
                <h3 className="text-lg font-bold mb-2 text-white">Personalized Content</h3>
                <p className="text-sm text-white/70">Recommendations tailored to your mood</p>
              </div>
            </div>

            {/* Card 3 - Mood Journaling */}
            <div 
              onClick={() => router.push('/journal')}
              className="group relative backdrop-blur-xl bg-white/10 rounded-3xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/20 cursor-pointer"
            >
              <div className="relative z-10">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 group-hover:bg-white/30 transition-colors border border-white/30">
                  <svg className="w-5 h-5 text-blue-200" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold mb-2 text-white">Mood Journaling</h3>
                <p className="text-sm text-white/70">Express yourself and let AI analyze your thoughts</p>
              </div>
            </div>

            {/* Card 4 - Privacy First */}
            <div className="group relative backdrop-blur-xl bg-white/10 rounded-3xl p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-emerald-500/20">
              <div className="relative z-10">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-3 group-hover:bg-white/30 transition-colors border border-white/30">
                  <ShieldIcon className="w-5 h-5 text-emerald-200" />
                </div>
                <h3 className="text-lg font-bold mb-2 text-white">Privacy First</h3>
                <p className="text-sm text-white/70">All processing happens locally and securely</p>
              </div>
            </div>

            {/* Card 5 - Smart Wellness Reminders */}
            <div
              onClick={() => router.push('/wellness-reminders')}
              className="group relative cursor-pointer rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:bg-white/15 hover:shadow-2xl hover:shadow-cyan-500/20"
            >
              <div className="relative z-10">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-xl transition-colors group-hover:bg-white/30" aria-hidden="true">
                  💧
                </div>
                <h3 className="mb-2 text-lg font-bold text-white">Wellness Reminders</h3>
                <p className="text-sm text-white/70">Hydrate, fix your posture, and take movement breaks</p>
              </div>
            </div>

            {/* Card 6 - Stress Management */}
            <div
              onClick={() => router.push('/stress-management')}
              className="group relative cursor-pointer rounded-3xl border border-white/20 bg-white/10 p-6 backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:bg-white/15 hover:shadow-2xl hover:shadow-emerald-500/20"
            >
              <div className="relative z-10">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/30 bg-white/20 text-xl transition-colors group-hover:bg-white/30" aria-hidden="true">
                  🌿
                </div>
                <h3 className="mb-2 text-lg font-bold text-white">Stress Management</h3>
                <p className="text-sm text-white/70">Breathing, mindfulness, and personalized breaks</p>
              </div>
            </div>
          </div>

          {/* Glassmorphic CTA Button */}
          <button onClick={() => router.push('/loginpage')} className={`group relative px-10 py-3 backdrop-blur-xl bg-white/20 border-2 border-white/30 rounded-2xl text-lg font-semibold hover:bg-white/30 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl hover:shadow-teal-500/30 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'} transition-all duration-1000 delay-1000`}>
            <span className="relative z-10">Get Started</span>
          </button>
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