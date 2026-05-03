import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

const SYSTEM_PROMPT = `
You are an expert Wellness Coach and Emotional Intelligence Analyst for the MoodiFy app.
Your task is to analyze a user's mood history from the past week and provide a "Weekly Soul Report."

Analyze the following patterns:
1. Emotional Frequency: Which moods are dominant?
2. Intensity & Satisfaction: Looking at the ratings (1-5), how deep are these emotions?
3. Contextual Insights: Use the journal summaries to understand the "why" behind the moods.
4. Growth Opportunities: Identify one specific area for mindfulness or celebration.

Provide your response in a single, cohesive, and empathetic paragraph (max 60 words). 
Seamlessly blend a summary of their emotional week, an observation about a trend or connection (Pattern Alert), and one actionable soul step for next week.

Keep the tone supportive, professional, and warm. Avoid using bullet points or headers.
`;

export async function POST(req: Request) {
  try {
    const { history } = await req.json();

    if (!history || history.length < 2) {
      return NextResponse.json({ insight: "Keep tracking your journey! Once you have at least 3 entries, I'll generate a personalized Weekly Soul Report for you. ✨" });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Gemini API Key missing" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    // Using gemini-flash-latest for stable quota and performance
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    interface HistoryItem {
      date: string;
      mood: string;
      rating: number;
      journalSummary?: string;
    }

    const historyText = history.map((h: HistoryItem) => 
      `- ${h.date}: ${h.mood} (Rating: ${h.rating}/5)${h.journalSummary ? `. Context: ${h.journalSummary}` : ''}`
    ).join("\n");

    const result = await model.generateContent([
      { text: SYSTEM_PROMPT },
      { text: `User Mood History for Analysis:\n${historyText}` }
    ]);

    const response = await result.response;
    const text = response.text();
    return NextResponse.json({ insight: text });
  } catch (error) {
    console.error("Insights Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to generate insights";
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
