# Task Plan

## 1. Fix Spotify Recommendations API Error (404)
- [x] Replace deprecated `GET /v1/recommendations` endpoint with `GET /v1/search` in `src/lib/spotify.ts`
- [x] Update track parsing logic to match the search endpoint's response format (`data.tracks.items`)
- [x] Adjust the search query to use genres dynamically based on the detected mood.

## 2. Fix Gemini Chat Error (404)
- [x] Investigate `models/gemini-1.5-flash is not found for API version v1beta`
- [x] Implement the correct model identity/initialization for `gemini-1.5-flash` in `src/app/api/chat/route.ts`
