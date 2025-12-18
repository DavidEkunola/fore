
import { GoogleGenAI } from "@google/genai";
import { PredictionData } from "./types";

/**
 * Fetches an exhaustive list of football predictions and actual results.
 * Prioritizes Statarea.com for high-volume fixture lists as requested.
 */
export const fetchTodayPredictions = async (): Promise<PredictionData[]> => {
  // Creating instance here to ensure it uses the latest process.env.API_KEY
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const dateStr = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  
  const prompt = `
    Using Google Search Grounding, perform an exhaustive crawl of https://www.statarea.com/predictions to extract the COMPLETE list of ALL football matches for today (${dateStr}) and the entire current week.
    Also supplement with data from:
    - https://www.forebet.com/en/football-predictions
    - https://footystats.org/predictions

    GOAL: Retrieve a comprehensive database of at least 100-150 matches. Focus heavily on Statarea as the primary source for the full list.
    
    For each fixture, provide:
    - homeTeam, awayTeam, league, date (YYYY-MM-DD), time (HH:mm)
    - winDrawWin: (1, X, or 2)
    - htFt: (Half Time/Full Time result prediction, e.g., 1/1)
    - correctScore: (The most probable score)
    - totalCorners: (e.g., O9.5 or U10.5)
    - gg2Plus: (Prediction: "Yes" if BOTH teams are predicted to score 2 or more goals each, else "No")
    - over45: (Over 4.5 Goals prediction: Yes/No)
    - bothHalvesO15: (Both halves Over 1.5 goals: Yes/No)
    - multipleCorrectScores: (An array of 3 top probable scores)
    
    CRITICAL - ACTUAL RESULTS:
    For matches that have already concluded or are in progress, search for and include the actual results in the "actual" field:
    - actual.winDrawWin (The final 1, X, or 2)
    - actual.htFt (The final HT/FT sequence)
    - actual.correctScore (The final score line)
    - actual.totalCorners (The actual corner count)
    - actual.gg2Plus ("Yes" if both teams scored 2+ goals, else "No")
    - actual.over45 ("Yes" if total goals > 4.5, else "No")
    - actual.bothHalvesO15 ("Yes" if both halves had > 1.5 goals, else "No")

    Format: Return ONLY a valid JSON array of objects inside a markdown code block.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview", // Using Pro for more complex extraction and grounding accuracy
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1,
      },
    });

    const text = response.text || "";
    const jsonMatch = text.match(/\[\s*\{[\s\S]*\}\s*\]/);
    
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return [];
  } catch (error: any) {
    console.error("Deep Sync Error:", error);
    // Passing back the specific error message to help debug if it's an API key issue
    throw new Error(error.message || "Failed to reach sports databases. Please check your network or API configuration.");
  }
};
