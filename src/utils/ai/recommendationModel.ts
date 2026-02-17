import * as tf from '@tensorflow/tfjs';
import { generateDummyData, MOODS, CONTENT_TYPES, InteractionData } from './dummyData';

export class RecommendationEngine {
    model: tf.Sequential | null = null;
    isTraining: boolean = false;

    constructor() {
        this.model = tf.sequential();
        this.model.add(tf.layers.dense({ units: 16, activation: 'relu', inputShape: [MOODS.length] }));
        this.model.add(tf.layers.dense({ units: 8, activation: 'relu' }));
        this.model.add(tf.layers.dense({ units: CONTENT_TYPES.length, activation: 'softmax' })); // Output probability for each type

        this.model.compile({
            optimizer: tf.train.adam(0.01),
            loss: 'categoricalCrossentropy',
            metrics: ['accuracy'],
        });
    }

    async train() {
        if (this.isTraining) return;
        this.isTraining = true;
        console.log('Generating dummy data...');
        const data = generateDummyData(2000);

        // Preprocessing
        const inputs: number[][] = [];
        const labels: number[][] = [];

        data.forEach(d => {
            // Input: One-hot encoded mood
            const moodIndex = MOODS.indexOf(d.mood);
            const moodVector = new Array(MOODS.length).fill(0);
            moodVector[moodIndex] = 1;
            inputs.push(moodVector);

            // Label: One-hot encoded content type (target)
            // We only care about high-rated interactions for "recommendation" training
            // Simulating: "If mood is X, user LIKED Y"
            if (d.rating >= 4) {
                const contentIndex = CONTENT_TYPES.indexOf(d.contentType);
                const contentVector = new Array(CONTENT_TYPES.length).fill(0);
                contentVector[contentIndex] = 1;
                labels.push(contentVector);
            }
        });

        if (labels.length === 0) {
            console.warn('No positive interactions to train on.');
            this.isTraining = false;
            return;
        }

        // Align inputs to match filtered labels
        // Note: The loop above pushed inputs for ALL data, but labels only for high rating. This is a bug in logic.
        // Let's fix loop to strict correspondence.
        const cleanInputs: number[][] = [];
        const cleanLabels: number[][] = [];

        data.forEach(d => {
            if (d.rating >= 4) {
                const moodIndex = MOODS.indexOf(d.mood);
                const moodVector = new Array(MOODS.length).fill(0);
                moodVector[moodIndex] = 1;
                cleanInputs.push(moodVector);

                const contentIndex = CONTENT_TYPES.indexOf(d.contentType);
                const contentVector = new Array(CONTENT_TYPES.length).fill(0);
                contentVector[contentIndex] = 1;
                cleanLabels.push(contentVector);
            }
        });

        const xs = tf.tensor2d(cleanInputs);
        const ys = tf.tensor2d(cleanLabels);

        console.log(`Training on ${cleanInputs.length} samples...`);

        await this.model!.fit(xs, ys, {
            epochs: 50,
            batchSize: 32,
            shuffle: true,
            callbacks: {
                onEpochEnd: (epoch, logs) => {
                    if (epoch % 10 === 0) console.log(`Epoch ${epoch}: loss = ${logs?.loss}`);
                }
            }
        });

        xs.dispose();
        ys.dispose();
        this.isTraining = false;
        console.log('Training complete.');
    }

    async predict(mood: string): Promise<{ type: string; score: number }[]> {
        if (!this.model) return [];

        // Fallback if not trained (simple check)
        // Ideally we save/load weights, but for this demo instant training is fine.

        const moodIndex = MOODS.indexOf(mood);
        if (moodIndex === -1) return [];

        const inputVector = new Array(MOODS.length).fill(0);
        inputVector[moodIndex] = 1;

        const inputTensor = tf.tensor2d([inputVector]);
        const prediction = this.model.predict(inputTensor) as tf.Tensor;
        const values = await prediction.data();

        inputTensor.dispose();
        prediction.dispose();

        const results = Array.from(values).map((score, index) => ({
            type: CONTENT_TYPES[index],
            score: score
        }));

        return results.sort((a, b) => b.score - a.score);
    }
}

export const aiEngine = new RecommendationEngine();
