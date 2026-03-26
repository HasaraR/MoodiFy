// Type definitions
interface SpotifyTrack {
    id: string;
    name: string;
    artists: Array<{ name: string }>;
    album: { images: Array<{ url: string }> };
    preview_url: string | null;
    external_urls: { spotify: string };
}

interface SpotifyResponse {
    tracks: {
        items: SpotifyTrack[];
    };
}

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;

// Removed unused SpotifyParams and moodToSpotifyParams

const moodToGenres: Record<string, string> = {
    happy: 'pop,dance',
    sad: 'acoustic,indie',
    angry: 'metal,punk',
    neutral: 'ambient,chill',
    surprise: 'electronic,electro-pop',
    fear: 'ambient,experimental',
    disgust: 'ambient,relaxation'
};

// Get access token (server-side only — keeps secret safe)
async function getSpotifyToken(): Promise<string> {
    const res = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': 'Basic ' + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64')
        },
        body: 'grant_type=client_credentials'
    });
    if (!res.ok) {
        const errorBody = await res.text();
        throw new Error(`Spotify token error: ${res.status} ${res.statusText} - ${errorBody}`);
    }

    const data = await res.json();
    if (!data.access_token) {
        throw new Error('Spotify token response missing access_token');
    }
    return data.access_token;
}

export async function getMusicByMood(mood: string) {
    try {
        if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
            throw new Error('Spotify API credentials not configured');
        }

        const token = await getSpotifyToken();
        const genres = moodToGenres[mood] || moodToGenres.neutral;

        const genreQuery = genres.split(',').map(g => `genre:${g}`).join(' OR ');

        // Using search API as recommendations API is restricted/deprecated
        const query = new URLSearchParams({
            q: genreQuery,
            type: 'track',
            limit: '8',
        });

        const res = await fetch(
            `https://api.spotify.com/v1/search?${query}`,
            { headers: { Authorization: `Bearer ${token}` } }
        );

        if (!res.ok) {
            const errorBody = await res.text();
            throw new Error(`Spotify search error: ${res.status} ${res.statusText} - ${errorBody}`);
        }

        const data = (await res.json()) as SpotifyResponse;

        return data.tracks.items.map((track: SpotifyTrack) => ({
            id: track.id,
            title: track.name,
            artist: track.artists[0].name,
            albumArt: track.album.images[0]?.url,
            previewUrl: track.preview_url,
            externalUrl: track.external_urls.spotify,
            contentType: 'music'
        }));
    } catch (error) {
        console.error('Error fetching music from Spotify:', error);
        return [];
    }
}
