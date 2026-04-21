interface FallbackItem {
    id: string;
    title: string;
    artist?: string;
    author?: string;
    channel?: string;
    albumArt?: string;
    thumbnail?: string;
    externalUrl: string;
    contentType: string;
    description?: string;
}

export const FALLBACK_DATA: Record<string, Record<string, FallbackItem[]>> = {
    music: {
        happy: [
            { id: 'ZbZSe6N_BXs', title: 'Happy - Pharrell Williams', artist: 'Pharrell Williams', albumArt: 'https://i.ytimg.com/vi/ZbZSe6N_BXs/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=ZbZSe6N_BXs', contentType: 'music' },
            { id: '09R8_2nJtjg', title: 'Sugar - Maroon 5', artist: 'Maroon 5', albumArt: 'https://i.ytimg.com/vi/09R8_2nJtjg/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=09R8_2nJtjg', contentType: 'music' }
        ],
        sad: [
            { id: 'hLQl3WQQoQ0', title: 'Someone Like You - Adele', artist: 'Adele', albumArt: 'https://i.ytimg.com/vi/hLQl3WQQoQ0/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=hLQl3WQQoQ0', contentType: 'music' },
            { id: 'RgKAFK5djSk', title: 'See You Again - Wiz Khalifa', artist: 'Wiz Khalifa', albumArt: 'https://i.ytimg.com/vi/RgKAFK5djSk/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=RgKAFK5djSk', contentType: 'music' }
        ],
        neutral: [
            { id: 'jfKfPfyJRdk', title: 'lofi hip hop radio - beats to relax/study to', artist: 'Lofi Girl', albumArt: 'https://i.ytimg.com/vi/jfKfPfyJRdk/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk', contentType: 'music' },
            { id: 'tNkZsRW7h2c', title: 'Chill Lofi Mix', artist: 'Lofi Records', albumArt: 'https://i.ytimg.com/vi/tNkZsRW7h2c/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=tNkZsRW7h2c', contentType: 'music' }
        ],
        angry: [
            { id: 'WM8bTdBs-cw', title: 'In the End - Linkin Park', artist: 'Linkin Park', albumArt: 'https://i.ytimg.com/vi/WM8bTdBs-cw/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=WM8bTdBs-cw', contentType: 'music' }
        ],
        surprise: [
            { id: 'fRh_vgS2dFE', title: 'Surprise Electronic Mix', artist: 'Electro Mix', albumArt: 'https://i.ytimg.com/vi/fRh_vgS2dFE/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=fRh_vgS2dFE', contentType: 'music' }
        ]
    },
    videos: {
        happy: [
            { id: '5qap5aO4i9A', title: 'Life in a Day', channel: 'National Geographic', thumbnail: 'https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=5qap5aO4i9A', contentType: 'video' }
        ],
        neutral: [
            { id: '2Vv-BfVoq4g', title: 'Nature Relaxation', channel: 'Nature Relaxation', thumbnail: 'https://i.ytimg.com/vi/2Vv-BfVoq4g/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=2Vv-BfVoq4g', contentType: 'video' }
        ]
    },
    meditation: {
        neutral: [
            { id: 'inpok4MKVLM', title: '5-Minute Meditation', channel: 'Goodful', thumbnail: 'https://i.ytimg.com/vi/inpok4MKVLM/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=inpok4MKVLM', contentType: 'meditation' }
        ],
        sad: [
            { id: 'v7AYKMP6rOE', title: 'Healing Meditation', channel: 'Great Meditation', thumbnail: 'https://i.ytimg.com/vi/v7AYKMP6rOE/hqdefault.jpg', externalUrl: 'https://www.youtube.com/watch?v=v7AYKMP6rOE', contentType: 'meditation' }
        ]
    },
    books: {
        happy: [
            { id: '1', title: 'The Art of Happiness', author: 'Dalai Lama', thumbnail: 'https://books.google.com/books/content?id=v-S9_WqY4WUC&printsec=frontcover&img=1&zoom=1&source=gbs_api', description: 'A guide to living a happier life through compassion and mindfulness.', externalUrl: 'https://books.google.com', contentType: 'book' }
        ],
        neutral: [
            { id: '2', title: 'Atomic Habits', author: 'James Clear', thumbnail: 'https://books.google.com/books/content?id=XfFvDwAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api', description: 'Tiny changes, remarkable results. Build better habits every day.', externalUrl: 'https://books.google.com', contentType: 'book' }
        ]
    }
};

export function getFallback(type: string, mood: string) {
    const categories = FALLBACK_DATA[type] || {};
    return categories[mood.toLowerCase()] || categories['neutral'] || [];
}
