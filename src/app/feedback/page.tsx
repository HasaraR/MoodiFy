'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { db } from "@/lib/firebase";
import { collection, addDoc, serverTimestamp, query, where, orderBy, limit, getDocs, updateDoc, doc } from "firebase/firestore";
import { useAuth } from "@/context/AuthContext";

// Icons
const ThumbsUpIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
  </svg>
);

const ThumbsDownIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3zm7-13h2.67A2.31 2.31 0 0122 4v7a2.31 2.31 0 01-2.33 2H17" />
  </svg>
);

const CloseIcon = ({ className = "w-6 h-6" }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const StarIcon = ({ className = "w-12 h-12", filled = false }: { className?: string; filled?: boolean }) => (
  <svg className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
  </svg>
);

function FeedbackContent() {
  const [isVisible, setIsVisible] = useState(false);
  const [floatingElements, setFloatingElements] = useState<Array<{ id: number; left: string; top: string; delay: number; duration: number }>>([]);
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [rating, setRating] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const searchParams = useSearchParams();
  const title = searchParams.get('title') || 'this recommendation';
  const { user } = useAuth();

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

  const handleSubmit = async () => {
    if (!user) {
      alert("Please log in to submit feedback.");
      return;
    }

    setIsSubmitting(true);
    try {
      const lastId = sessionStorage.getItem('lastMoodHistoryId');
      let updated = false;
      
      if (lastId) {
        if (lastId.startsWith('local_')) {
          const localData = JSON.parse(localStorage.getItem('mood_history_local') || '[]');
          const itemIndex = localData.findIndex((item: { id: string }) => item.id === lastId);
          if (itemIndex > -1) {
            localData[itemIndex].rating = rating;
            localData[itemIndex].wasHelpful = helpful;
            localData[itemIndex].recommendationRated = title;
            localStorage.setItem('mood_history_local', JSON.stringify(localData));
            updated = true;
          }
        } else {
          // Super quick direct update
          await updateDoc(doc(db, "mood_history", lastId), {
            rating: rating,
            wasHelpful: helpful,
            recommendationRated: title
          });
          updated = true;
        }
      }
      
      if (!updated) {
        // Fallback: Find the most recent mood_history entry for this user
        const historyQuery = query(
          collection(db, "mood_history"),
          where("userId", "==", user.uid),
          orderBy("timestamp", "desc"),
          limit(1)
        );
        
        const querySnapshot = await getDocs(historyQuery);
        if (!querySnapshot.empty) {
          const lastDoc = querySnapshot.docs[0];
          await updateDoc(doc(db, "mood_history", lastDoc.id), {
            rating: rating,
            wasHelpful: helpful,
            recommendationRated: title
          });
        } else {
          // Final fallback: create a new entry
          await addDoc(collection(db, "mood_history"), {
            userId: user.uid,
            rating: rating,
            wasHelpful: helpful,
            recommendationRated: title,
            timestamp: serverTimestamp(),
            emotion: "Unknown"
          });
        }
      }

      console.log('Feedback submitted successfully');
      window.location.href = '/mood_history';
    } catch (error) {
      console.error('Error submitting feedback:', error);
      alert("There was an error saving your feedback. Please try again.");
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    window.location.href = '/recommendations';
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-800 text-white overflow-y-auto flex items-center justify-center">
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

      {/* Feedback Modal */}
      <div className={`relative z-10 w-full max-w-2xl transition-all duration-1000 scale-90 origin-center ${isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
        <div className="backdrop-blur-2xl bg-white/10 border-2 border-white/20 rounded-3xl p-12 shadow-2xl relative">

          {/* Close Button */}
          <button
            onClick={handleClose}
            className="absolute top-6 right-6 backdrop-blur-lg bg-white/10 hover:bg-white/20 border-2 border-white/30 rounded-full p-2 transition-all duration-300"
          >
            <CloseIcon className="w-6 h-6" />
          </button>

          {/* Title */}
          <h1 className="text-4xl font-bold text-center mb-4">
            Rate This Recommendation
          </h1>

          {/* Question */}
          <p className="text-xl text-center text-white/90 mb-10">
            Was &quot;{title}&quot; helpful?
          </p>

          {/* Yes/No Buttons */}
          <div className="flex gap-4 mb-12">
            <button
              onClick={() => setHelpful(true)}
              className={`flex-1 backdrop-blur-lg ${helpful === true ? 'bg-purple-600/60' : 'bg-purple-600/40'} hover:bg-purple-600/60 border-2 border-purple-400/40 rounded-2xl py-4 px-6 font-semibold text-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3`}
            >
              <ThumbsUpIcon className="w-6 h-6" />
              Yes
            </button>

            <button
              onClick={() => setHelpful(false)}
              className={`flex-1 backdrop-blur-lg ${helpful === false ? 'bg-purple-600/60' : 'bg-purple-600/40'} hover:bg-purple-600/60 border-2 border-purple-400/40 rounded-2xl py-4 px-6 font-semibold text-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center gap-3`}
            >
              <ThumbsDownIcon className="w-6 h-6" />
              No
            </button>
          </div>

          {/* Star Rating */}
          <div className="mb-10">
            <h2 className="text-2xl font-semibold text-center mb-6">
              Rate Your Experience
            </h2>

            <div className="flex justify-center gap-4">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className="transition-all duration-300 transform hover:scale-110"
                >
                  <StarIcon
                    className="w-14 h-14 text-yellow-400"
                    filled={star <= rating}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={helpful === null || rating === 0 || isSubmitting}
            className="w-full backdrop-blur-lg bg-gradient-to-r from-purple-600/60 to-purple-500/60 hover:from-purple-600/80 hover:to-purple-500/80 disabled:opacity-50 disabled:cursor-not-allowed border-2 border-purple-400/40 rounded-2xl py-5 font-semibold text-2xl transition-all duration-300 transform hover:scale-105"
          >
            {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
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

export default function FeedbackPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-indigo-900 flex items-center justify-center text-white">Loading...</div>}>
      <FeedbackContent />
    </Suspense>
  );
}