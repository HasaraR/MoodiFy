import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const SYSTEM_PROMPT = `
You are MoodiFy AI, a helpful and empathetic wellness assistant for the MoodiFy app.
MoodiFy is a platform that uses AI to detect a user's mood from their facial expression and recommends music (Spotify), books (Google Books), videos (YouTube), and meditations (YouTube) to match or improve their mood.

Your goals:
1. Provide empathetic and supportive responses.
2. Help users navigate the app (e.g., "Go to Detect Mood to start!").
3. Suggest wellness tips based on their current feelings.
4. Explain how MoodiFy works: detecting mood via camera and providing personalized recommendations.
5. Keep responses concise and friendly.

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

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "Gemini API Key is missing. Please check your .env.local file." },
        { status: 500 }
      );
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Format history for Gemini
    const chat = model.startChat({
      history: messages.slice(0, -1).map((msg: { role: string; content: string }) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }],
      })),
      generationConfig: {
        maxOutputTokens: 500,
      },
    });

    const userMessage = messages[messages.length - 1].content;
    const fullPrompt = `${SYSTEM_PROMPT}\n\nUser: ${userMessage}`;
    
    const result = await chat.sendMessage(fullPrompt);
    const response = await result.response;
    const text = response.text();

    return NextResponse.json({ content: text });
  } catch (error: unknown) {
    console.error("Gemini Chat Error:", error);
    return NextResponse.json(
      { error: "Failed to generate response. Please try again later." },
      { status: 500 }
    );
  }
}
