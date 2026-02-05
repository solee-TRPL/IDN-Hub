
import { GoogleGenAI, Type } from "@google/genai";

// Fix: Use process.env.API_KEY directly as a named parameter per @google/genai guidelines
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateDailyQuiz = async () => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Generate a technical networking daily quiz with 3 questions. Topic: CCNA/Network Engineering. Format: JSON array of objects with id, question, options (array of 4 strings), and correctAnswer (index 0-3).",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              question: { type: Type.STRING },
              options: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING } 
              },
              correctAnswer: { type: Type.INTEGER }
            },
            required: ["id", "question", "options", "correctAnswer"]
          }
        }
      }
    });

    // Fix: Safely handle response.text which can be undefined before parsing JSON
    const text = response.text;
    return text ? JSON.parse(text) : [];
  } catch (error) {
    console.error("Error generating quiz:", error);
    return [];
  }
};

export const analyzeTalentProfile = async (profileData: any) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Evaluate this candidate for a networking role based on their ID-Points, skills, and activities. Summary must be professional for recruiters. Data: ${JSON.stringify(profileData)}`,
    });
    // Fix: Ensure a string is returned even if response.text is undefined
    return response.text || "Analisis profil tidak tersedia saat ini.";
  } catch (error) {
    return "Analisis profil tidak tersedia saat ini.";
  }
};
