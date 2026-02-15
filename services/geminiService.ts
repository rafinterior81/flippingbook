
import { GoogleGenAI, Type } from "@google/genai";

// Always use process.env.API_KEY directly as a named parameter in the constructor
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzePDFContent = async (text: string): Promise<{ title: string; summary: string }> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Analyze the following text extracted from a PDF and provide a short, engaging book title and a concise summary (max 3 sentences) suitable for a flipping book preview.\n\nText content: ${text.substring(0, 5000)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
          },
          required: ["title", "summary"]
        }
      },
    });

    // Access text as a property of the response object, not a method
    const responseText = response.text || "{}";
    return JSON.parse(responseText.trim());
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      title: "Untitled FlipBook",
      summary: "No summary available for this document."
    };
  }
};
