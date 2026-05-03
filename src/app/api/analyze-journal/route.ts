import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `
You are a sentiment analysis expert. Your task is to analyze a user's journal entry and determine their primary emotion.
The allowed emotions are: Happy, Sad, Angry, Neutral, Surprise, Fear, Disgust.

You must respond ONLY with a JSON object in the following format:
{
  "emotion": "Primary Emotion",
  "confidence": 0.95,
  "summary": "A brief, empathetic one-sentence summary of why you chose this emotion."
}

Do not include any other text or markdown formatting in your response.
`;

export async function POST(req: Request) {
  try {
    const { text } = await req.json();

    if (!text || text.length < 10) {
      return NextResponse.json(
        { error: "Please write a bit more to analyze your mood." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API Key is missing. Please check your .env.local file." },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    const analyzeMood = async (modelName: string) => {
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        generationConfig: { 
          responseMimeType: "application/json",
          temperature: 0.4
        }
      });

      const result = await model.generateContent([
        { text: SYSTEM_PROMPT },
        { text: `User's Journal Entry: "${text}"` }
      ]);

      const response = await result.response;
      let responseText = response.text().trim();
      
      // Clean up response text if it contains markdown code blocks
      if (responseText.startsWith('```')) {
        responseText = responseText.replace(/^```json\n?/, '').replace(/\n?```$/, '');
      }
      
      return JSON.parse(responseText);
    };

    let data;
    try {
      // Try primary model used in chat
      data = await analyzeMood("gemini-2.5-flash");
    } catch (err) {
      console.warn("Primary model failed in journal analysis, trying fallback...", err);
      // Try fallback model used in chat
      data = await analyzeMood("gemini-2.5-flash-lite");
    }

    return NextResponse.json({ success: true, ...data });
  } catch (error) {
    console.error("Journal Analysis Error:", error);
    return NextResponse.json(
      { error: "Failed to analyze journal entry. AI model might be busy." },
      { status: 500 }
    );
  }
}
