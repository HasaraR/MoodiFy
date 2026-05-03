'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from "@/context/AuthContext";
import { saveMoodToHistory } from "@/lib/moodHistory";

const EMOJIS: Record<string, string> = {
  'Angry': '😠',
  'Disgust': '🤢',
  'Fear': '😨',
  'Happy': '😊',
  'Neutral': '😐',
  'Sad': '😢',
  'Surprise': '😲'
};

const PencilIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
  </svg>
);

const SparklesIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
  </svg>
);

export default function JournalPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [isVisible, setIsVisible] = useState(false);
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
  const [text, setText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{ emotion: string; confidence: number; summary: string } | null>(null);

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

  const handleAnalyze = async () => {
    if (!text || text.length < 10) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const res = await fetch('/api/analyze-journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      const data = await res.json();

      if (data.success) {
        setAnalysisResult(data);
        
        // Store in sessionStorage for recommendations page
        sessionStorage.setItem('moodResults', JSON.stringify([{ emotion: data.emotion, confidence: data.confidence * 100 }]));
        
        // Save to history if user is logged in
        if (user) {
          const docId = await saveMoodToHistory({
            userId: user.uid,
            emotion: data.emotion,
            confidence: data.confidence * 100,
            source: 'journal',
            journalText: text,
            journalSummary: data.summary
          });
          sessionStorage.setItem('lastMoodHistoryId', docId);
        } else {
          // ── Guest mode: save to localStorage ──
          try {
            const localHistory = JSON.parse(localStorage.getItem('mood_history_local') || '[]');
            const newEntry = {
              id: `local_${Date.now()}`,
              userId: 'guest',
              emotion: data.emotion,
              confidence: data.confidence * 100,
              timestamp: new Date().toISOString(),
              rating: 0,
              source: 'journal',
              journalText: text,
              journalSummary: data.summary
            };
            localHistory.push(newEntry);
            localStorage.setItem('mood_history_local', JSON.stringify(localHistory));
            sessionStorage.setItem('lastMoodHistoryId', newEntry.id);
          } catch (e) {
            console.error("Failed to save guest journal to localStorage:", e);
          }
        }
      } else {
        alert(data.error || "Failed to analyze journal.");
      }
    } catch (err) {
      console.error(err);
      alert("Error analyzing your journal.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-linear-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-y-auto overflow-x-hidden">
      {/* Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute top-1/3 -right-20 w-96 h-96 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse" style={{ animationDelay: '4s' }}></div>
      </div>

      {floatingElements.map((el) => (
        <div key={el.id} className="absolute w-32 h-32 rounded-full backdrop-blur-xl bg-white/5 border border-white/10" style={{ left: el.left, top: el.top, animation: `float ${el.duration}s ease-in-out infinite`, animationDelay: `${el.delay}s` }} />
      ))}

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-12">
        <div className={`transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-10'}`}>
          <button onClick={() => router.back()} className="mb-8 flex items-center gap-2 text-white/60 hover:text-white transition-colors">
            ← Back
          </button>
          <h1 className="text-5xl font-bold mb-4 flex items-center gap-4">
            Mood Journal <PencilIcon className="w-10 h-10 text-purple-300" />
          </h1>
          <p className="text-xl text-white/70 mb-8">Write about your day, your feelings, or just whatever is on your mind. Our AI will help identify your mood.</p>
        </div>

        <div className={`backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-8 transition-all duration-1000 delay-300 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10'}`}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="How are you feeling today?"
            className="w-full h-64 bg-white/5 border-2 border-white/10 rounded-2xl p-6 text-xl text-white placeholder-white/30 focus:outline-none focus:border-purple-400/50 transition-all resize-none mb-6"
          />

          <div className="flex justify-between items-center">
            <p className="text-white/40 text-sm">{text.length < 10 ? 'Write at least 10 characters' : `${text.length} characters`}</p>
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || text.length < 10}
              className="group relative px-10 py-4 backdrop-blur-xl bg-purple-600/30 border-2 border-purple-400/40 rounded-2xl text-xl font-semibold hover:bg-purple-600/40 transition-all duration-300 hover:transform hover:scale-105 disabled:opacity-50 flex items-center gap-3"
            >
              {isAnalyzing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></div>
                  Analyzing...
                </>
              ) : (
                <>
                  <SparklesIcon className="w-6 h-6" />
                  Analyze Mood
                </>
              )}
            </button>
          </div>
        </div>

        {analysisResult && (
          <div className="mt-8 grid md:grid-cols-2 gap-6 animate-fadeIn">
            <div className="backdrop-blur-xl bg-white/10 border-2 border-white/20 rounded-3xl p-8 flex flex-col items-center justify-center text-center">
              <span className="text-white/60 text-sm uppercase tracking-widest mb-4">Detected Emotion</span>
              <span className="text-7xl mb-4">{EMOJIS[analysisResult.emotion] || '🤔'}</span>
              <h2 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-300 to-pink-300">
                {analysisResult.emotion}
              </h2>
            </div>
            
            <div className="backdrop-blur-xl bg-white/10 border-2 border-white/20 rounded-3xl p-8 flex flex-col justify-center">
              <span className="text-white/60 text-sm uppercase tracking-widest mb-4">AI Insights</span>
              <p className="text-xl text-white/90 italic leading-relaxed mb-8">
                &quot;{analysisResult.summary}&quot;
              </p>
              <button
                onClick={() => router.push('/recommendations')}
                className="w-full py-4 bg-linear-to-r from-purple-500 to-pink-500 rounded-xl font-bold text-lg hover:shadow-2xl hover:shadow-purple-500/30 transition-all active:scale-95"
              >
                See Recommendations
              </button>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          33% { transform: translateY(-30px) rotate(5deg); }
          66% { transform: translateY(20px) rotate(-5deg); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.8s ease-out forwards;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
