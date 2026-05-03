import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `
You are a wellness coach and data analyst. You will be provided with a user's mood history for the past week.
Analyze the patterns and provide:
1. A summary of their emotional week.
2. Observations about any trends (e.g., "You seem happier on weekends").
3. Actionable advice for the upcoming week based on their moods.

Keep the response concise (max 3-4 sentences) and empathetic.
Format the response as a simple string.
`;

export async function POST(req: Request) {
  try {
    const { history } = await req.json();

    if (!history || history.length === 0) {
      return NextResponse.json({ insight: "Track more moods to see your weekly insights!" });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Gemini API Key missing" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    interface HistoryItem {
      date: string;
      mood: string;
    }

    const historyText = history.map((h: HistoryItem) => `${h.date}: ${h.mood}`).join("\n");

    const result = await model.generateContent([
      { text: SYSTEM_PROMPT },
      { text: `User Mood History:\n${historyText}` }
    ]);

    const response = await result.response;
    return NextResponse.json({ insight: response.text() });
  } catch (error) {
    console.error("Insights Error:", error);
    return NextResponse.json({ error: "Failed to generate insights" }, { status: 500 });
  }
}
