import { GoogleGenAI, Type } from "@google/genai";
import { Campaign, AiRecommendation } from "../types";

// NOTE: In a production app, the API Key should be handled securely (e.g., via backend proxy).
// Since this is a client-side demo, we use the environment variable.
const apiKey = process.env.API_KEY || ''; 
const ai = new GoogleGenAI({ apiKey });

export const analyzePerformance = async (campaigns: Campaign[]): Promise<AiRecommendation[]> => {
  if (!apiKey) {
    return [{
      title: "API Key Missing",
      description: "Please configure your Gemini API Key to receive insights.",
      severity: "high",
      action: "Check Config"
    }];
  }

  const model = "gemini-3-flash-preview";

  const prompt = `
    You are an expert Senior Media Buyer for Meta Ads (Facebook/Instagram).
    Analyze the following campaign performance data JSON.
    Provide 3 high-impact, actionable recommendations to improve ROI.
    
    Focus on:
    1. Identifying low-performing campaigns (high CPA/CPC, low CTR).
    2. Scaling winners.
    3. Creative fatigue indications (high frequency, dropping CTR).

    Data: ${JSON.stringify(campaigns.map(c => ({ 
      name: c.name, 
      status: c.status, 
      objective: c.objective,
      metrics: c.insights 
    })))}
  `;

  try {
    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              severity: { type: Type.STRING, enum: ["high", "medium", "low"] },
              action: { type: Type.STRING }
            },
            required: ["title", "description", "severity", "action"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    
    return JSON.parse(text) as AiRecommendation[];

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return [{
      title: "Analysis Failed",
      description: "Could not generate insights at this time.",
      severity: "low",
      action: "Retry"
    }];
  }
};
