// src/gemini.js
import { GoogleGenerativeAI } from "@google/generative-ai";

// Securely pull the key from your .env file
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey);

export const fetchAIInsights = async (userHealthDNA, dailyLogs) => {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        // We will build out this prompt structure next
        const prompt = `Analyze this user data: ${JSON.stringify(userHealthDNA)}...`;
        
        const result = await model.generateContent(prompt);
        return result.response.text();
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "System error: Unable to contact Intelligence Hub.";
    }
};