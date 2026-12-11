/**
 * moodHistory.ts
 * Centralised service for reading and writing mood-history entries in Firestore.
 * Every logged-in user's data is stored under:
 *   /mood_history/{docId}  →  { userId, emotion, confidence, timestamp, rating, wasHelpful, recommendationRated }
 *
 * For guests (no uid) data is NOT persisted to Firebase – callers should handle
 * guest-mode separately if desired.
 */

import { db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  orderBy,
  getDocs,
  Timestamp,
  serverTimestamp,
} from "firebase/firestore";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface MoodHistoryEntry {
  id: string;
  userId: string;
  emotion: string;
  confidence: number;
  timestamp: Date;
  rating: number;
  wasHelpful?: boolean | null;
  recommendationRated?: string;
  feedbackComment?: string;
  source: 'face' | 'journal';
  journalText?: string;
  journalSummary?: string;
}

export interface SaveMoodPayload {
  userId: string;
  emotion: string;
  confidence: number;
  source?: 'face' | 'journal';
  journalText?: string;
  journalSummary?: string;
}

export interface UpdateFeedbackPayload {
  docId: string;
  rating: number;
  wasHelpful: boolean | null;
  recommendationRated: string;
  feedbackComment?: string;
}

// ─── Write ─────────────────────────────────────────────────────────────────

/**
 * Saves a new mood detection result for a signed-in user.
 * Returns the Firestore document ID so it can be stored in sessionStorage
 * and used later by the feedback flow.
 */
export async function saveMoodToHistory(payload: SaveMoodPayload): Promise<string> {
  const docRef = await addDoc(collection(db, "mood_history"), {
    userId: payload.userId,
    emotion: payload.emotion,
    confidence: payload.confidence,
    timestamp: serverTimestamp(),
    rating: 0,
    wasHelpful: null,
    recommendationRated: null,
    source: payload.source || 'face',
    journalText: payload.journalText || null,
    journalSummary: payload.journalSummary || null,
  });
  return docRef.id;
}

/**
 * Updates an existing mood_history document with the user's feedback rating.
 */
export async function updateMoodFeedback(payload: UpdateFeedbackPayload): Promise<void> {
  await updateDoc(doc(db, "mood_history", payload.docId), {
    rating: payload.rating,
    wasHelpful: payload.wasHelpful,
    recommendationRated: payload.recommendationRated,
    feedbackComment: payload.feedbackComment?.trim() || null,
  });
}

// ─── Read ──────────────────────────────────────────────────────────────────

/**
 * Fetches mood history for a user from Firestore within the last `days` days,
 * ordered newest-first.
 */
export async function fetchMoodHistory(
  userId: string,
  days: number
): Promise<MoodHistoryEntry[]> {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  const q = query(
    collection(db, "mood_history"),
    where("userId", "==", userId),
    where("timestamp", ">=", Timestamp.fromDate(cutoff)),
    orderBy("timestamp", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => {
    const data = d.data();
    const ts: Date = data.timestamp?.toDate?.() ?? new Date();
    return {
      id: d.id,
      userId: data.userId,
      emotion: data.emotion,
      confidence: data.confidence ?? 0,
      timestamp: ts,
      rating: data.rating ?? 0,
      wasHelpful: data.wasHelpful ?? null,
      recommendationRated: data.recommendationRated ?? null,
      feedbackComment: data.feedbackComment || undefined,
      source: data.source || 'face',
      journalText: data.journalText || undefined,
      journalSummary: data.journalSummary || undefined,
    };
  });
}
