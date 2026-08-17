// src/gemini.js
import { GoogleGenerativeAI } from "@google/generative-ai";

// Securely pull the key from your .env file
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

// Fail gracefully if the key is missing (helpful for deployment debugging)
if (!apiKey) {
  console.error("SYSTEM ALERT: VITE_GEMINI_API_KEY is missing or undefined.");
}

const genAI = new GoogleGenerativeAI(apiKey);

export const fetchAIInsights = async (userHealthDNA, dailyLogs) => {
    // If the key is missing, don't even try to ping the API
    if (!apiKey) return "CONNECTION ERROR: API Key missing. Check Vercel Environment Variables.";

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-3.6-flash" });
        
        // Tactical prompt structure mirroring your Intelligence Hub persona
        const prompt = `
          System Context: You are the icelog AI, a relentless, highly tactical fitness intelligence agent.
          
          User Baseline (Health DNA):
          ${JSON.stringify(userHealthDNA, null, 2)}
          
          Recent Telemetry (Daily Logs):
          ${JSON.stringify(dailyLogs, null, 2)}
          
          Instructions: 
          1. Analyze the recent telemetry against the user's baseline.
          2. Provide brief, sharp, highly optimized advice. 
          3. Do not use excessive markdown formatting like asterisks or hashtags. 
          4. Keep it tactical and actionable.
        `;
        
        const result = await model.generateContent(prompt);
        return result.response.text();
        
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "CONNECTION ERROR: Unable to contact Intelligence Hub. Verify network and telemetry.";
    }
};