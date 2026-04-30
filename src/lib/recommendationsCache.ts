/**
 * recommendationsCache.ts
 *
 * Caches mood-based recommendations in Firestore per user so we don't hammer
 * external APIs on every page visit.
 *
 * Firestore path:
 *   /recommendations/{userId}_{mood}
 *     → { userId, mood, music, books, videos, meditation, fetchedAt }
 *
 * Cache TTL: 24 hours. After that the API is called again and the document
 * is overwritten with fresh data.
 */

import { db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface RecommendationItem {
  id: string;
  title: string;
  artist?: string;
  author?: string;
  channel?: string;
  description?: string;
  thumbnail?: string;
  albumArt?: string;
  previewUrl?: string;
  externalUrl: string;
  contentType: string;
}

export interface RecommendationSet {
  music?: RecommendationItem[];
  books?: RecommendationItem[];
  videos?: RecommendationItem[];
  meditation?: RecommendationItem[];
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// ─── Helpers ─────────────────────────────────────────────────────────────────

function docId(userId: string, mood: string): string {
  // Sanitise mood so it is safe as a Firestore document ID
  return `${userId}_${mood.toLowerCase().replace(/[^a-z]/g, "")}`;
}

// ─── Read ─────────────────────────────────────────────────────────────────────

/**
 * Returns cached recommendations from Firestore if they exist and are fresh.
 * Returns null if there is no cache or it has expired.
 */
export async function getCachedRecommendations(
  userId: string,
  mood: string
): Promise<RecommendationSet | null> {
  try {
    const ref = doc(db, "recommendations", docId(userId, mood));
    const snap = await getDoc(ref);

    if (!snap.exists()) return null;

    const data = snap.data();
    const fetchedAt: Date =
      (data.fetchedAt as Timestamp)?.toDate?.() ?? new Date(0);
    const age = Date.now() - fetchedAt.getTime();

    if (age > CACHE_TTL_MS) {
      // Cache is stale
      return null;
    }

    return {
      music: data.music ?? [],
      books: data.books ?? [],
      videos: data.videos ?? [],
      meditation: data.meditation ?? [],
    };
  } catch (err) {
    // Network / permission error — treat as cache miss so we still work
    console.warn("Could not read recommendations cache from Firestore:", err);
    return null;
  }
}

// ─── Write ────────────────────────────────────────────────────────────────────

/**
 * Persists a fresh recommendation set for this user + mood to Firestore.
 * Uses setDoc (upsert) so stale documents are simply overwritten.
 */
export async function cacheRecommendations(
  userId: string,
  mood: string,
  data: RecommendationSet
): Promise<void> {
  try {
    const ref = doc(db, "recommendations", docId(userId, mood));
    await setDoc(ref, {
      userId,
      mood: mood.toLowerCase(),
      music: data.music ?? [],
      books: data.books ?? [],
      videos: data.videos ?? [],
      meditation: data.meditation ?? [],
      fetchedAt: serverTimestamp(),
    });
  } catch (err) {
    // Non-fatal — the app still works without caching
    console.warn("Could not write recommendations cache to Firestore:", err);
  }
}
