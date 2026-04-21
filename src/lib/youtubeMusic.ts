import { getFallback } from './fallbackData';

interface YouTubeVideo {
    id: { videoId: string };
    snippet: {
        title: string;
        channelTitle: string;
        thumbnails: { high?: { url: string }, medium?: { url: string } };
    };
}

interface YouTubeResponse {
    items?: YouTubeVideo[];
}

const moodToYouTubeMusicQuery: Record<string, string> = {
    happy: 'happy pop dance music official audio',
    sad: 'acoustic indie relaxing music sad mood official audio',
    angry: 'metal punk rock aggressive music official',
    neutral: 'ambient chill lofi music mix',
    surprise: 'electronic electro-pop up-tempo music',
    fear: 'ambient experimental calming music',
    disgust: 'ambient relaxation healing music'
};

export async function getYouTubeMusicByMood(mood: string) {
    try {
        const query = moodToYouTubeMusicQuery[mood] || 'chill music official audio';
        const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY;

        if (!apiKey) {
            console.warn('YouTube API key not configured, using fallback');
            return getFallback('music', mood);
        }

        const res = await fetch(
            `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=8&videoCategoryId=10&key=${apiKey}`
        );

        if (!res.ok) {
            const errorBody = await res.text();
            console.warn(`YouTube Music API error (${res.status}), using fallback.`, errorBody);
            return getFallback('music', mood);
        }

        const data = (await res.json()) as YouTubeResponse;

        return data.items?.map((item: YouTubeVideo) => ({
            id: item.id.videoId,
            title: item.snippet.title.replace(/&quot;|&amp;|&apos;|&#39;/g, "'"), // basic decoding
            artist: item.snippet.channelTitle,
            albumArt: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url,
            previewUrl: null,
            externalUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
            contentType: 'music'
        })) || getFallback('music', mood);
    } catch (error) {
        console.error('Error fetching YouTube music, returning fallback:', error);
        return getFallback('music', mood);
    }
}
