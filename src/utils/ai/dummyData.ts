export interface InteractionData {
    userId: string;
    mood: string;
    contentType: string; // 'Music' | 'Books' | 'Videos' | 'Meditation'
    rating: number; // 1-5
}

export const MOODS = ['Happy', 'Sad', 'Neutral', 'Anxious', 'Angry'];
export const CONTENT_TYPES = ['Music', 'Books', 'Videos', 'Meditation'];

// Weighted preferences to simulate realistic behavior
// e.g., Sad people prefer Music and Meditation more than Books
const PREFERENCES: Record<string, Record<string, number>> = {
    'Happy': { 'Music': 0.4, 'Books': 0.1, 'Videos': 0.3, 'Meditation': 0.2 },
    'Sad': { 'Music': 0.5, 'Books': 0.1, 'Videos': 0.1, 'Meditation': 0.3 },
    'Neutral': { 'Music': 0.3, 'Books': 0.3, 'Videos': 0.2, 'Meditation': 0.2 },
    'Anxious': { 'Music': 0.2, 'Books': 0.1, 'Videos': 0.1, 'Meditation': 0.6 },
    'Angry': { 'Music': 0.6, 'Books': 0.0, 'Videos': 0.1, 'Meditation': 0.3 },
};

export const generateDummyData = (count: number = 2000): InteractionData[] => {
    const data: InteractionData[] = [];

    for (let i = 0; i < count; i++) {
        const userId = `user_${Math.floor(Math.random() * 100)}`;
        const mood = MOODS[Math.floor(Math.random() * MOODS.length)];

        // Select content type based on weighted probability
        const rand = Math.random();
        let cumulative = 0;
        let selectedType = CONTENT_TYPES[0];

        for (const [type, weight] of Object.entries(PREFERENCES[mood])) {
            cumulative += weight;
            if (rand < cumulative) {
                selectedType = type;
                break;
            }
        }

        // Generate a realistic rating based on the "match"
        // Ideally, if the type matches the preference, rating is higher
        const baseRating = 3;
        const variability = Math.random() * 2; // 0 to 2
        const bonus = PREFERENCES[mood][selectedType] > 0.25 ? 1.5 : 0;

        let rating = Math.min(5, Math.floor(baseRating + variability + bonus));
        rating = Math.max(1, rating);

        data.push({ userId, mood, contentType: selectedType, rating });
    }

    return data;
};
