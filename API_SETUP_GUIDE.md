# MoodiFy API Integration Setup Guide

This guide helps you set up the real APIs for the MoodiFy recommendation system.

## Overview

The recommendation engine integrates with four external APIs to provide mood-matched content:
- **Spotify** - Music recommendations
- **Google Books API** - Book recommendations  
- **YouTube Data API** - Videos & meditation content

## Getting API Keys

### 1. Spotify API (Music)

1. Visit [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
2. Log in or create a Spotify account (free)
3. Click "Create an App"
4. Accept the terms and create
5. You'll see **Client ID** and **Client Secret**
6. Add to `.env.local`:
   ```
   SPOTIFY_CLIENT_ID=your_client_id
   SPOTIFY_CLIENT_SECRET=your_client_secret
   ```

**Rate Limit:** 180,000 API calls/hour (generous for a university project)

### 2. Google APIs (Books & YouTube)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable these APIs:
   - **Books API v1** - for book recommendations
   - **YouTube Data API v3** - for videos & meditation
4. Go to "Credentials" → "Create Credentials" → "API Key"
5. Copy the API key
6. Add to `.env.local`:
   ```
   NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY=your_api_key
   NEXT_PUBLIC_YOUTUBE_API_KEY=your_api_key
   ```

**Rate Limits:**
- Google Books: 100 queries/second (free tier)
- YouTube Data: 10,000 units/day (free tier) - easily sufficient

## How It Works

### Mood Mapping

Each detected mood maps to specific recommendations:

| Mood      | Music                    | Books                | Videos                 | Meditation              |
|-----------|--------------------------|---------------------|------------------------|------------------------|
| Happy     | Pop, Dance               | Comedy, Humor       | Uplifting music        | Gratitude              |
| Sad       | Acoustic, Indie          | Self-help, Healing  | Comforting relaxation  | Sadness, Compassion    |
| Angry     | Metal, Punk              | Mindfulness, Calm   | Anger management       | Anger release          |
| Neutral   | Ambient, Chill           | Personal development| Lo-fi music            | Mindfulness            |
| Surprise  | Electronic, Electro-pop  | Adventure, Mystery  | Amazing facts          | Grounding              |
| Fear      | Ambient, Experimental    | Confidence, Courage | Motivation             | Anxiety relief         |
| Disgust   | Ambient, Relaxation      | Positivity, Wellness| Wellness               | Self-love, Affirmations|

### API Flow

1. User detects their mood via camera
2. Mood is passed to `/api/recommendations?mood={mood}`
3. Backend fetches from all 4 APIs in parallel
4. Results are formatted and returned to frontend
5. Frontend displays recommendations with thumbnails/previews

### Spotify Audio Features

Spotify recommendations use audio feature targets:
- **Valence** (0-1): Musical positiveness (happy vs sad)
- **Energy** (0-1): Intensity and activity level
- **Genre seeds**: Base genres matching the mood

## File Structure

```
src/
├── lib/
│   ├── spotify.ts       # Spotify API integration
│   ├── books.ts         # Google Books API integration
│   ├── youtube.ts       # YouTube API integration (videos)
│   └── meditation.ts    # YouTube API integration (meditation)
├── app/
│   ├── api/
│   │   └── recommendations/
│   │       └── route.ts # Unified API endpoint
│   └── recommendations/
│       └── page.tsx     # Recommendation UI (updated)
```

## Testing

1. Ensure `.env.local` has all API keys filled in
2. Run `npm run dev`
3. Navigate to the mood detection page
4. Detect a mood
5. You should see real recommendations from Spotify, Google Books, and YouTube

## Troubleshooting

### "Failed to fetch recommendations"
- Check `.env.local` has all API keys set (not placeholder values)
- Verify API keys are valid in their respective dashboards
- Check browser console for specific error messages

### Empty recommendations
- This can happen if API rate limits are exceeded
- Wait a few minutes and try again
- Check that mood is a recognized value

### CORS errors in browser
- API calls are server-side only (in `route.ts`)
- This should not appear; if it does, check the API route is working

## Production Considerations

- Never commit `.env.local` to version control
- Use environment-specific configurations
- Monitor API rate limits
- Consider adding result caching to reduce API calls
- Implement fallback recommendations if an API fails

## Free Tier Limits Summary

| Service      | Free Tier Limit           | Usage (typical) |
|--------------|---------------------------|-----------------|
| Spotify      | 180k calls/hour           | ~20 calls/day   |
| Google Books | 100 queries/second        | ~32 calls/day   |
| YouTube Data | 10,000 units/day          | ~240 units/day  |

All services have generous free tiers suitable for university project use.
