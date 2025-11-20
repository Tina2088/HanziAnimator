import { GoogleGenAI, Type } from "@google/genai";
import { HanziData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fetchHanziDetails = async (character: string): Promise<HanziData | null> => {
  if (!character || character.length !== 1) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Analyze the Chinese character: ${character}. Provide pinyin, definition, a simple example sentence suitable for an elementary student, and its English translation.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            character: { type: Type.STRING },
            pinyin: { type: Type.STRING },
            definition: { type: Type.STRING },
            exampleSentence: { type: Type.STRING },
            exampleSentenceEn: { type: Type.STRING },
          },
          required: ["character", "pinyin", "definition", "exampleSentence", "exampleSentenceEn"],
        },
      },
    });

    const text = response.text;
    if (!text) return null;
    return JSON.parse(text) as HanziData;
  } catch (error) {
    console.error("Error fetching Hanzi details:", error);
    // Return a fallback minimal object if API fails so the app doesn't crash
    return {
      character: character,
      pinyin: '...',
      definition: 'Definition unavailable',
      exampleSentence: '',
      exampleSentenceEn: ''
    };
  }
};