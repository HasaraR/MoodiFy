const moodToBookQuery: Record<string, string> = {
    happy:    'comedy humor feel-good',
    sad:      'self-help healing comfort',
    angry:    'mindfulness calm peace',
    neutral:  'personal development',
    surprise: 'adventure mystery thriller',
    fear:     'confidence courage motivational',
    disgust:  'positivity wellness'
};

export async function getBooksByMood(mood: string) {
    try {
        const query = moodToBookQuery[mood] || 'personal development';
        const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY;

        if (!apiKey) {
            throw new Error('Google Books API key not configured');
        }

        const res = await fetch(
            `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=8&key=${apiKey}&langRestrict=en&orderBy=relevance`
        );
        const data = await res.json();

        return data.items?.map((item: any) => ({
            id: item.id,
            title: item.volumeInfo.title,
            author: item.volumeInfo.authors?.[0] || 'Unknown',
            thumbnail: item.volumeInfo.imageLinks?.thumbnail,
            description: item.volumeInfo.description?.slice(0, 120) + '...' || 'No description available',
            previewLink: item.volumeInfo.previewLink,
            contentType: 'book'
        })) || [];
    } catch (error) {
        console.error('Error fetching books:', error);
        return [];
    }
}
