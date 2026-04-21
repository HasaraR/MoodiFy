import { getFallback } from './fallbackData';

// Type definitions
interface YouTubeVideo {
    id: { videoId: string };
    snippet: {
        title: string;
        channelTitle: string;
        thumbnails: { medium?: { url: string } };
    };
}

interface YouTubeResponse {
    items?: YouTubeVideo[];
}

const moodToYouTubeQuery: Record<string, string> = {
    happy: 'happy uplifting music playlist',
    sad: 'comforting relaxing music sad mood',
    angry: 'calm down anger management meditation',
    neutral: 'focus productivity lo-fi music',
    surprise: 'amazing facts interesting videos',
    fear: 'overcoming fear motivation',
    disgust: 'positivity feel better wellness'
};

export async function getVideosByMood(mood: string) {
    try {
        const query = moodToYouTubeQuery[mood] || 'wellness';
        const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;

        if (!apiKey) {
            console.warn('YouTube API key not configured, using fallback');
            return getFallback('videos', mood);
        }

        const res = await fetch(
            `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=8&videoCategoryId=10&key=${apiKey}&safeSearch=strict`
        );

        if (!res.ok) {
            const errorBody = await res.text();
            console.warn(`YouTube Video API error (${res.status}), using fallback.`, errorBody);
            return getFallback('videos', mood);
        }

        const data = (await res.json()) as YouTubeResponse;

        return data.items?.map((item: YouTubeVideo) => ({
            id: item.id.videoId,
            title: item.snippet.title,
            channel: item.snippet.channelTitle,
            thumbnail: item.snippet.thumbnails.medium?.url,
            externalUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
            contentType: 'video'
        })) || getFallback('videos', mood);
    } catch (error) {
        console.error('Error fetching videos, returning fallback:', error);
        return getFallback('videos', mood);
    }
}
