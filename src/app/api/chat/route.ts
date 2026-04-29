import { GoogleGenerativeAI } from "@google/generative-ai";

import { NextResponse } from "next/server";

interface ChatMessage {
  role: string;
  content: string;
}


const SYSTEM_PROMPT = `
You are MoodiFy AI, a helpful and empathetic wellness assistant for the MoodiFy app.
MoodiFy is a platform that uses AI to detect a user's mood from their facial expression and recommends music (Spotify), books (Google Books), videos (YouTube), and meditations (YouTube) to match or improve their mood.

Your goals:
1. Provide empathetic and supportive responses.
2. Help users navigate the app (e.g., "Go to Detect Mood to start!").
3. Suggest wellness tips based on their current feelings.
4. Explain how MoodiFy works: detecting mood via camera and providing personalized recommendations.
5. Keep responses concise and friendly.

Knowledge Base:
- MoodiFy - FAQs:
  - Role: Wellness assistant.
  - Features: Facial emotion recognition, Text analysis, Recommendations (Music, Books, Videos, Meditation).
  - Recommendations: Spotify (Music), Google Books (Books), YouTube (Videos/Meditation).
  - Privacy: No camera data is stored on servers; processing is local or via secure AI.
  - Navigation: Use "[Camera Access](/camera_access)" for facial detection, "[Describe Mood](/detect-mood2)" for text detection. Always provide clickable markdown links like [Camera Access](/camera_access) or [Detect Mood](/detect-mood2) when guiding the user to other sections.
  - History: Access "Mood History" to see past trends.
  - Feedback: Access "Feedback" to rate recommendations.
  - Troubleshooting: Check .env.local for API keys if errors occur. Ensure camera permission is granted in the browser.

Mood-to-Recommendation Mapping Reference:
- Happy: Pop/Dance music, Comedy books, Uplifting videos, Gratitude meditation.
- Sad: Acoustic/Indie music, Self-help books, Comforting videos, Healing meditation.
- Angry: Metal/Punk music, Mindfulness books, Calming videos, Anger release meditation.
- Neutral: Ambient music, Development books, Focus videos, Mindfulness meditation.
- Surprise: Electronic music, Adventure books, Interesting videos, Grounding meditation.
- Fear: Ambient music, Courage books, Motivational videos, Anxiety relief meditation.
- Disgust: Relaxation music, Wellness books, Positive videos, Self-love meditation.

If the user asks for recommendations, guide them to use the "Detect Mood" feature first for the best experience.
`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API Key is missing. Please check your .env.local file." },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    // Ensure history starts with a 'user' role and alternates correctly
    const history = messages.slice(0, -1)
      .filter((msg: ChatMessage, index: number) => {
        // Skip initial bot message if it's the first message
        if (index === 0 && msg.role !== "user") return false;
        return true;
      })
      .map((msg: ChatMessage) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }],
      }));

    const lastMessage = messages[messages.length - 1];
    const userMessage = lastMessage.content;

    const attemptGeneration = async (modelName: string) => {
      const model = genAI.getGenerativeModel({ 
        model: modelName,
        systemInstruction: SYSTEM_PROMPT,
      });

      const chat = model.startChat({
        history,
        generationConfig: {
          maxOutputTokens: 500,
        },
      });
      
      const result = await chat.sendMessage(userMessage);
      const response = await result.response;
      return response.text();
    };

    let text;
    try {
      text = await attemptGeneration("gemini-2.5-flash");
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.warn("Primary model failed, attempting fallback...", errorMessage);
      text = await attemptGeneration("gemini-2.5-flash-lite");
    }

    return NextResponse.json({ content: text });
  } catch (error: unknown) {
    console.error("Gemini Chat Error:", error);
    
    let isRateLimited = false;
    let errorMessage = "Failed to generate response. Please try again later.";
    
    if (error && typeof error === 'object') {
      const e = error as Record<string, unknown>;
      isRateLimited = e.status === 429 || (typeof e.message === 'string' && e.message.includes("429"));
      if (typeof e.message === 'string') errorMessage = `Failed to generate response: ${e.message}`;
    }
    
    return NextResponse.json(
      { error: isRateLimited ? "I am receiving too many requests right now. Please wait a minute and try again!" : errorMessage },
      { status: isRateLimited ? 429 : 500 }
    );
  }
}
