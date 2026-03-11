// YouTube is easiest; Calm/Insight Timer don't have free public APIs

const moodToMeditationQuery: Record<string, string> = {
    happy:    'gratitude meditation joy',
    sad:      'guided meditation sadness healing compassion',
    angry:    'anger release meditation breathing exercise',
    neutral:  'mindfulness meditation beginner',
    surprise: 'grounding meditation 5 minutes',
    fear:     'anxiety relief meditation calm',
    disgust:  'self-love meditation positive affirmations'
};

export async function getMeditationByMood(mood: string) {
    try {
        const query = moodToMeditationQuery[mood] || 'guided meditation';
        const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;

        if (!apiKey) {
            throw new Error('YouTube API key not configured');
        }

        const res = await fetch(
            `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=8&videoDuration=medium&key=${apiKey}&safeSearch=strict`
        );
        const data = await res.json();

        return data.items?.map((item: any) => ({
            id: item.id.videoId,
            title: item.snippet.title,
            channel: item.snippet.channelTitle,
            thumbnail: item.snippet.thumbnails.medium?.url,
            externalUrl: `https://www.youtube.com/watch?v=${item.id.videoId}`,
            contentType: 'meditation'
        })) || [];
    } catch (error) {
        console.error('Error fetching meditation content:', error);
        return [];
    }
}
