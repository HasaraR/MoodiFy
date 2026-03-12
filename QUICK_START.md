# Quick Start: Testing the API Integration

## 🚀 In 3 Simple Steps

### Step 1: Get API Keys (15 minutes)

#### Spotify
```
1. Go to https://developer.spotify.com/dashboard
2. Log in with Spotify account (create free if needed)
3. Click "Create an App"
4. Accept terms and fill in app name
5. Copy:
   - Client ID
   - Client Secret
```

#### Google (Books + YouTube)
```
1. Go to https://console.cloud.google.com
2. Create a new project
3. Enable APIs:
   - Books API v1 (search "books")
   - YouTube Data API v3 (search "youtube")
4. Go to Credentials → Create API Key
5. Copy the API key
```

### Step 2: Update .env.local

Replace placeholders in `d:\MoodiFy\.env.local`:

```bash
SPOTIFY_CLIENT_ID=YOUR_SPOTIFY_ID_HERE
SPOTIFY_CLIENT_SECRET=YOUR_SPOTIFY_SECRET_HERE
NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY=YOUR_GOOGLE_KEY_HERE
NEXT_PUBLIC_YOUTUBE_API_KEY=YOUR_YOUTUBE_KEY_HERE
```

### Step 3: Test

```bash
# From d:\MoodiFy
npm run dev

# Open browser to http://localhost:3000
# Go to mood detection
# Detect your mood
# See real recommendations from APIs!
```

## ✅ What to Expect

### Before (Static)
- Hardcoded "Comforting Melodies", "Piano Ballads", etc.
- No images
- Dummy data

### After (Real APIs)
- ✨ Real Spotify music with album art
- ✨ Real books from Google Books
- ✨ Real YouTube videos & meditations
- ✨ Mood-matched content
- ✨ Clickable links to play/read/watch

## 🧪 Testing Checklist

After starting the dev server:

- [ ] Page loads without errors
- [ ] Mood emoji updates dynamically
- [ ] Clicking tabs switches between Music/Books/Videos/Meditation
- [ ] First load shows loading spinner for ~2-5 seconds
- [ ] Recommendations appear with images/thumbnails
- [ ] Clicking action buttons opens external links
- [ ] Different moods show different recommendations
- [ ] Clicking "Rate" navigates to feedback page

## 🐛 If Something Goes Wrong

### "Failed to fetch recommendations"
→ Check API keys in `.env.local` are filled in (not placeholder values)

### "No recommendations available for this mood"
→ API might be rate-limited or search returned no results
→ Try again in a few minutes

### 500 error
→ Check terminal for error messages
→ Verify all API keys are valid

### Images not loading
→ Check browser console (F12) for CORS errors
→ Ensure API keys are correct

## 📝 File Locations

| File | Purpose |
|------|---------|
| `src/lib/spotify.ts` | Spotify music API |
| `src/lib/books.ts` | Google Books API |
| `src/lib/youtube.ts` | YouTube videos API |
| `src/lib/meditation.ts` | YouTube meditation API |
| `src/app/api/recommendations/route.ts` | Unified endpoint |
| `src/app/recommendations/page.tsx` | UI (updated) |
| `.env.local` | API keys (update this!) |

## 🎓 How It Works (Technical)

```
User detects mood (e.g., "sad")
    ↓
Frontend calls GET /api/recommendations?mood=sad
    ↓
API route fetches from 4 services in parallel:
├─ Spotify: acoustic + indie music
├─ Google Books: self-help + healing books
├─ YouTube: comforting/relaxing videos
└─ YouTube: compassion meditation
    ↓
All results returned as JSON
    ↓
Frontend displays with images & external links
```

## 📚 For More Info

- `API_SETUP_GUIDE.md` - Detailed setup instructions
- `API_INTEGRATION_SUMMARY.md` - What was implemented
- `INTEGRATION_CHECKLIST.md` - Full implementation checklist

---

**Questions?** Check the setup guides or terminal output for error messages. API keys are free and easy to get! 🎉
