'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from "@/context/AuthContext";
import { updateMoodFeedback } from "@/lib/moodHistory";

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
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [helpful, setHelpful] = useState<boolean | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  const searchParams = useSearchParams();
  const title = (searchParams.get('title') || 'this recommendation').trim().slice(0, 160) || 'this recommendation';
  const { user, loading } = useAuth();
  const ratingLabels: Record<number, string> = {
    1: 'Not for me',
    2: 'Needs improvement',
    3: 'It was okay',
    4: 'Good experience',
    5: 'Excellent',
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async () => {
    if (helpful === null || rating < 1 || rating > 5 || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError('');
    try {
      const lastId = sessionStorage.getItem('lastMoodHistoryId');
      if (!lastId) {
        throw new Error('No mood check-in is linked to this feedback. Start a mood check-in before submitting.');
      }

      if (lastId && lastId.startsWith('local_')) {
        // ── Guest mode: update localStorage entry ──
        const localData: unknown = JSON.parse(localStorage.getItem('mood_history_local') || '[]');
        if (!Array.isArray(localData)) throw new Error('Saved mood history has an unexpected format.');
        const entry = localData.find((item): item is Record<string, unknown> =>
          typeof item === 'object' && item !== null && 'id' in item && item.id === lastId
        );
        if (!entry) throw new Error('The linked mood check-in could not be found on this device.');
        entry.rating = rating;
        entry.wasHelpful = helpful;
        entry.recommendationRated = title;
        entry.feedbackComment = comment.trim();
        localStorage.setItem('mood_history_local', JSON.stringify(localData));
      } else if (lastId && user) {
        // ── Logged-in user: update Firestore document ──
        await updateMoodFeedback({
          docId: lastId,
          rating,
          wasHelpful: helpful,
          recommendationRated: title,
          feedbackComment: comment,
        });
      } else {
        throw new Error(loading
          ? 'Your sign-in is still loading. Please try submitting again.'
          : 'Please sign in with the account linked to this mood check-in.');
      }

      try {
        sessionStorage.removeItem('lastMoodHistoryId');
      } catch (storageError) {
        console.error('Unable to clear the completed feedback session:', storageError);
      }
      setIsSubmitted(true);
    } catch (error) {
      console.error('Error submitting feedback:', error);
      const specificMessages = ['No mood check-in', 'The linked mood check-in', 'Your sign-in', 'Please sign in'];
      const specificError = error instanceof Error && specificMessages.some((prefix) => error.message.startsWith(prefix));
      setSubmitError(specificError && error instanceof Error
        ? error.message
        : 'There was an error saving your feedback. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    router.push('/recommendations');
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f5f8f7] px-4 py-4 text-[#17352f]">
      <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-[#bfe7dc]/45 blur-3xl" />
      <div className="pointer-events-none absolute -right-28 bottom-10 h-80 w-80 rounded-full bg-[#dcecb8]/55 blur-3xl" />

      <div className={`relative mx-auto flex min-h-[calc(100vh-2rem)] max-w-3xl items-center justify-center transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
        <section className="w-full overflow-hidden rounded-[22px] border border-[#dfe9e5] bg-white shadow-[0_18px_50px_rgba(35,74,64,0.12)]">
          <div className="flex items-center justify-between border-b border-[#edf2f0] px-5 py-3 sm:px-7">
            <div className="flex items-center gap-2">
              <div className="relative h-9 w-9 shrink-0">
                <Image
                  src="/logo.png"
                  alt="MoodiFy logo"
                  fill
                  sizes="36px"
                  className="object-contain"
                  priority
                />
              </div>
              <div>
                <p className="text-sm font-bold tracking-wide text-[#24493f]">MoodiFy</p>
                <p className="text-xs text-[#83938e]">Share your feedback</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close feedback"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e3ebe8] text-[#71827d] transition hover:border-[#bdd8cf] hover:bg-[#f4faf7] hover:text-[#277d68] focus:outline-none focus:ring-4 focus:ring-[#cdebe1]"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </div>

          {isSubmitted ? (
            <div className="mx-auto max-w-md px-5 py-8 text-center sm:py-12">
              <span aria-hidden="true" className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#daf1e8] text-2xl text-[#236d5a]">✓</span>
              <h1 className="mt-3 text-lg font-bold text-[#17352f]">Thanks for your feedback</h1>
              <p className="mt-1 text-xs leading-5 text-[#71827d]">
                Your rating has been saved with this mood check-in.
              </p>
              <div className="mt-5 grid gap-2">
                <button
                  type="button"
                  onClick={() => router.push('/mood_history')}
                  className="min-h-10 rounded-xl bg-[#277d68] px-4 text-xs font-bold text-white transition hover:bg-[#226d5b]"
                >
                  View mood history
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="min-h-10 rounded-xl border border-[#dde7e3] bg-white px-4 text-xs font-semibold text-[#60736d] transition hover:bg-[#f6faf8]"
                >
                  Back to recommendations
                </button>
              </div>
            </div>
          ) : (
          <div className="px-5 py-5 sm:px-7 sm:py-6">
            <div className="mb-3 text-center">
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#5c927f]">Quick check-in</p>
              <h1 className="text-[21px] font-bold leading-tight text-[#17352f]">
                How was your recommendation?
              </h1>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-[#71827d]">
                Tell us about <span className="font-semibold text-[#3d6559]">&quot;{title}&quot;</span>
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            <div>
            <fieldset className="mb-3">
              <legend className="mb-1.5 text-xs font-bold text-[#31584e]">Was it helpful?</legend>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setHelpful(true)}
                  disabled={isSubmitting}
                  aria-pressed={helpful === true}
                  className={`flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition-all focus:outline-none focus:ring-4 focus:ring-[#cdebe1] ${helpful === true ? 'border-[#62a990] bg-[#daf1e8] text-[#236d5a] shadow-[0_8px_20px_rgba(58,139,116,0.12)]' : 'border-[#dde7e3] bg-[#fbfcfb] text-[#60736d] hover:border-[#b7d3c8] hover:bg-[#f6faf8]'}`}
                >
                  <ThumbsUpIcon className="h-4 w-4" />
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setHelpful(false)}
                  disabled={isSubmitting}
                  aria-pressed={helpful === false}
                  className={`flex min-h-10 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition-all focus:outline-none focus:ring-4 focus:ring-[#f0d7c8] ${helpful === false ? 'border-[#dda98a] bg-[#fff0e6] text-[#9a5d3c] shadow-[0_8px_20px_rgba(154,93,60,0.10)]' : 'border-[#dde7e3] bg-[#fbfcfb] text-[#60736d] hover:border-[#ddbba5] hover:bg-[#fffaf7]'}`}
                >
                  <ThumbsDownIcon className="h-4 w-4" />
                  No
                </button>
              </div>
            </fieldset>

            <fieldset className="mb-3">
              <legend className="mb-1.5 text-xs font-bold text-[#31584e]">Rate your experience</legend>
              <div className="rounded-xl border border-[#e0e9e6] bg-[#fafcfb] px-2 py-3">
                <div className="flex justify-center gap-1" role="radiogroup" aria-label="Experience rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={rating === star}
                      aria-label={`${star} out of 5 stars`}
                      disabled={isSubmitting}
                      key={star}
                      onClick={() => setRating(star)}
                      className={`rounded-lg p-0.5 transition-all duration-200 hover:-translate-y-1 focus:outline-none focus:ring-4 focus:ring-[#f1dfab] ${star <= rating ? 'text-[#d99a34]' : 'text-[#cbd5d1] hover:text-[#e1bd75]'}`}
                    >
                      <StarIcon
                        className="h-7 w-7"
                        filled={star <= rating}
                      />
                    </button>
                  ))}
                </div>
                <div className="mt-1 flex items-center justify-between px-1 text-[10px] font-medium text-[#91a09b]">
                  <span>Not helpful</span>
                  <span aria-live="polite">{rating > 0 ? `${rating}/5 · ${ratingLabels[rating]}` : 'Select a rating'}</span>
                  <span>Excellent</span>
                </div>
              </div>
            </fieldset>
            </div>

            <div className="mb-3">
              <label htmlFor="feedback-comment" className="mb-1.5 block text-xs font-bold text-[#31584e]">
                Anything else to share? <span className="font-normal text-[#91a09b]">(optional)</span>
              </label>
              <textarea
                id="feedback-comment"
                value={comment}
                maxLength={500}
                disabled={isSubmitting}
                onChange={(event) => setComment(event.currentTarget.value)}
                placeholder="What did you like, or what could be better?"
                rows={3}
                className="w-full resize-y rounded-xl border border-[#e0e9e6] bg-[#fafcfb] p-3 text-xs leading-5 text-[#17352f] outline-none transition placeholder:text-[#9aa9a4] focus:border-[#62a990] focus:bg-white focus:ring-4 focus:ring-[#eaf6f1]"
              />
              <p className="mt-1 text-right text-[10px] text-[#91a09b]">{comment.length}/500</p>
            </div>
            </div>

            {submitError && (
              <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-800">
                {submitError}
              </p>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={helpful === null || rating === 0 || isSubmitting || loading}
              className="min-h-11 w-full rounded-xl bg-[#277d68] px-4 text-sm font-bold text-white shadow-[0_10px_20px_rgba(39,125,104,0.20)] transition-all hover:bg-[#226d5b] hover:shadow-[0_12px_24px_rgba(39,125,104,0.24)] disabled:cursor-not-allowed disabled:bg-[#aabbb6] disabled:shadow-none focus:outline-none focus:ring-4 focus:ring-[#cdebe1]"
            >
              {isSubmitting ? 'Saving your feedback...' : loading ? 'Checking sign-in...' : 'Submit feedback'}
            </button>

            <p className="mt-2 text-center text-[10px] text-[#9aa9a4]">
              Your feedback helps improve future recommendations.
            </p>
          </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default function FeedbackPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-[#f5f8f7] text-sm font-semibold text-[#60736d]">Loading feedback...</div>}>
      <FeedbackContent />
    </Suspense>
  );
}