'use client';

import React, { useState, useEffect } from 'react';
import { aiEngine } from '@/utils/ai/recommendationModel';

// Sparkles Icon based on heroicons
const SparklesIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
);

// Icons
const MusicIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
  </svg>
);

const BookIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);

const VideoIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
  </svg>
);

const HeartIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
  </svg>
);

const RefreshIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
);

const LogoutIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);

export default function RecommendationsPage() {
  const [isVisible, setIsVisible] = useState(false);
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
  const [activeTab, setActiveTab] = useState('Music');
  const [isTraining, setIsTraining] = useState(true);
  const [aiRecommendation, setAiRecommendation] = useState<string | null>(null);

  useEffect(() => {
    const initAI = async () => {
      // Simulate/Train the model
      console.log('Initializing AI Model...');
      await aiEngine.train();

      // Predict for current mood (Hardcoded 'Sad' for now as per UI)
      const predictions = await aiEngine.predict('Sad');
      console.log('AI Predictions:', predictions);

      if (predictions.length > 0) {
        const bestMatch = predictions[0].type;
        setAiRecommendation(bestMatch);
        setActiveTab(bestMatch); // Auto-select the best match
      }
      setIsTraining(false);
    };

    initAI();
  }, []);

  useEffect(() => {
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
  }, []);

  const musicRecommendations = [
    { id: 1, type: 'Music', title: 'Comforting Melodies', description: 'Gentle music for emotional support', action: 'Play' },
    { id: 2, type: 'Music', title: 'Lofi Beats', description: 'Relaxing beats to calm your mind', action: 'Play' },
    { id: 3, type: 'Music', title: 'Piano Ballads', description: 'Soft piano tunes for reflection', action: 'Play' },
    { id: 4, type: 'Music', title: 'Nature Sounds', description: 'Soothing sounds of nature', action: 'Play' }
  ];

  const bookRecommendations = [
    { id: 1, type: 'Books', title: 'The Art of Happiness', description: 'A guide to kindness and compassion', action: 'Read' },
    { id: 2, type: 'Books', title: 'Mindfulness in Plain English', description: 'Simple steps to mindfulness', action: 'Read' },
    { id: 3, type: 'Books', title: 'Constructive Living', description: 'Action-oriented therapy', action: 'Read' },
    { id: 4, type: 'Books', title: 'Learned Optimism', description: 'How to change your mind and your life', action: 'Read' }
  ];

  const videoRecommendations = [
    { id: 1, type: 'Videos', title: 'Understanding Grief', description: 'A TED talk about dealing with loss', action: 'Watch' },
    { id: 2, type: 'Videos', title: 'Guided Relaxation', description: '10 minute visual relaxation', action: 'Watch' },
    { id: 3, type: 'Videos', title: 'The Power of Vulnerability', description: 'Dr. Brené Brown on connection', action: 'Watch' },
    { id: 4, type: 'Videos', title: 'Daily Yoga Routine', description: 'Gentle yoga for stress leaf', action: 'Watch' }
  ];

  const meditationRecommendations = [
    { id: 1, type: 'Meditation', title: 'Breathing Space', description: '3-minute focus on breath', action: 'Start' },
    { id: 2, type: 'Meditation', title: 'Body Scan', description: 'Relaxing body scan meditation', action: 'Start' },
    { id: 3, type: 'Meditation', title: 'Loving Kindness', description: 'Developing compassion for yourself', action: 'Start' },
    { id: 4, type: 'Meditation', title: 'Sleep Meditation', description: 'Drift off to sleep peacefully', action: 'Start' }
  ];

  const getRecommendations = () => {
    switch (activeTab) {
      case 'Music': return musicRecommendations;
      case 'Books': return bookRecommendations;
      case 'Videos': return videoRecommendations;
      case 'Meditation': return meditationRecommendations;
      default: return musicRecommendations;
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'Music': return <MusicIcon className="w-6 h-6" />;
      case 'Books': return <BookIcon className="w-6 h-6" />;
      case 'Videos': return <VideoIcon className="w-6 h-6" />;
      case 'Meditation': return <HeartIcon className="w-6 h-6" />;
      default: return <MusicIcon className="w-6 h-6" />;
    }
  };

  const handleRate = () => {
    // Navigate to feedback page
    console.log('Navigating to feedback...');
    window.location.href = '/feedback';
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-y-auto">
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
      <div className="relative z-10 px-6 py-8 max-w-7xl mx-auto">

        {/* Header */}
        <div className={`flex items-center justify-between mb-8 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
          <div className="flex items-center gap-4">
            <h1 className="text-4xl font-bold">MoodiFy</h1>
            <div className="backdrop-blur-lg bg-white/20 border-2 border-white/30 rounded-full px-5 py-2 flex items-center gap-2">
              <span className="text-2xl">😔</span>
              <span className="font-semibold">Sad</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.href = '/camera_access'}
              className="backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2"
            >
              <RefreshIcon className="w-5 h-5" />
              Detect again
            </button>
            <button
              onClick={() => window.location.href = '/loginpage'}
              className="backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2"
            >
              <LogoutIcon className="w-5 h-5" />
              LogOut
            </button>
          </div>
        </div>

        {/* Subtitle */}
        <p className={`text-xl text-white/80 mb-8 transition-all duration-1000 delay-200 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {isTraining ? 'Training AI model...' : 'Here are personalized recommendations based on your current mood'}
        </p>

        {/* Category Tabs */}
        <div className={`flex gap-4 mb-8 transition-all duration-1000 delay-400 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <button
            onClick={() => setActiveTab('Music')}
            className={`backdrop-blur-lg ${activeTab === 'Music' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-purple-400/40 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}
          >
            <MusicIcon className="w-5 h-5" />
            Music
            {aiRecommendation === 'Music' && <SparklesIcon className="w-4 h-4 text-yellow-300 animate-pulse" />}
          </button>
          <button
            onClick={() => setActiveTab('Books')}
            className={`backdrop-blur-lg ${activeTab === 'Books' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-white/30 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}
          >
            <BookIcon className="w-5 h-5" />
            Books
            {aiRecommendation === 'Books' && <SparklesIcon className="w-4 h-4 text-yellow-300 animate-pulse" />}
          </button>
          <button
            onClick={() => setActiveTab('Videos')}
            className={`backdrop-blur-lg ${activeTab === 'Videos' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-white/30 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}
          >
            <VideoIcon className="w-5 h-5" />
            Videos
            {aiRecommendation === 'Videos' && <SparklesIcon className="w-4 h-4 text-yellow-300 animate-pulse" />}
          </button>
          <button
            onClick={() => setActiveTab('Meditation')}
            className={`backdrop-blur-lg ${activeTab === 'Meditation' ? 'bg-purple-600/50' : 'bg-white/10'} hover:bg-purple-600/40 border-2 border-white/30 rounded-2xl px-6 py-3 font-semibold transition-all duration-300 flex items-center gap-2`}
          >
            <HeartIcon className="w-5 h-5" />
            Meditation
            {aiRecommendation === 'Meditation' && <SparklesIcon className="w-4 h-4 text-yellow-300 animate-pulse" />}
          </button>
        </div>

        {/* Recommendations Grid */}
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 transition-all duration-1000 delay-600 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          {getRecommendations().map((item) => (
            <div key={item.id} className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-6 hover:bg-white/15 transition-all duration-300">
              <div className="flex items-center gap-3 mb-4">
                {getIcon(item.type)}
                <h3 className="text-xl font-semibold">{item.type}</h3>
              </div>

              <h4 className="text-2xl font-bold mb-2">{item.title}</h4>
              <p className="text-white/70 mb-6">{item.description}</p>

              <div className="flex gap-3">
                <button className="flex-1 backdrop-blur-lg bg-purple-600/50 hover:bg-purple-600/70 border-2 border-purple-400/40 rounded-xl py-3 font-semibold transition-all duration-300">
                  {item.action}
                </button>
                <button
                  onClick={handleRate}
                  className="backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-xl px-6 py-3 font-semibold transition-all duration-300"
                >
                  Rate
                </button>
              </div>
            </div>
          ))}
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