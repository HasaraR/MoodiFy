import { getYouTubeMusicByMood } from '@/lib/youtubeMusic';
import { getBooksByMood }       from '@/lib/books';
import { getVideosByMood }      from '@/lib/youtube';
import { getMeditationByMood }  from '@/lib/meditation';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
    const mood = req.nextUrl.searchParams.get('mood') || 'neutral';

    try {
        // Fetch all in parallel for speed
        const [music, books, videos, meditation] = await Promise.all([
            getYouTubeMusicByMood(mood),
            getBooksByMood(mood),
            getVideosByMood(mood),
            getMeditationByMood(mood)
        ]);

        return NextResponse.json({ music, books, videos, meditation });
    } catch (error) {
        console.error('Error in recommendations API:', error);
        return NextResponse.json(
            { error: 'Failed to fetch recommendations' },
            { status: 500 }
        );
    }
}
