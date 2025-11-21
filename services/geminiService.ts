import { GoogleGenAI, Type, Modality } from "@google/genai";
import { HanziData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const fetchHanziDetails = async (character: string): Promise<HanziData | null> => {
  if (!character || character.length !== 1) return null;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Analyze the Chinese character: ${character}. Provide pinyin, definition (in English), a simple example sentence suitable for an elementary student, and its English translation.`,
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

// --- Audio Helpers ---

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Internal helper to play base64 raw audio
async function playRawAudio(base64Audio: string): Promise<void> {
  const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const outputNode = outputAudioContext.createGain();
  outputNode.connect(outputAudioContext.destination);

  const audioBuffer = await decodeAudioData(
    decode(base64Audio),
    outputAudioContext,
    24000,
    1,
  );

  const source = outputAudioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(outputNode);
  source.start();
}

export const playCharacterAudio = async (character: string): Promise<void> => {
  try {
    // Using Gemini TTS model
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this Chinese character clearly: ${character}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (base64Audio) {
      await playRawAudio(base64Audio);
    } else {
      throw new Error("No audio content returned from Gemini.");
    }

  } catch (error) {
    console.warn("Gemini TTS failed, falling back to browser SpeechSynthesis:", error);
    // Fallback to browser native TTS
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(character);
      utterance.lang = 'zh-CN';
      utterance.rate = 0.8; // Slightly slower for clarity
      window.speechSynthesis.speak(utterance);
    }
  }
};

export const playSentenceAudio = async (sentence: string): Promise<void> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this Chinese sentence naturally: ${sentence}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (base64Audio) {
      await playRawAudio(base64Audio);
    } else {
      throw new Error("No audio content returned from Gemini.");
    }
  } catch (error) {
    console.warn("Gemini TTS failed for sentence, falling back to browser SpeechSynthesis:", error);
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = 'zh-CN';
      utterance.rate = 0.9; 
      window.speechSynthesis.speak(utterance);
    }
  }
};

export const playEnglishSentenceAudio = async (sentence: string): Promise<void> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Read this English sentence clearly and naturally: ${sentence}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    
    if (base64Audio) {
      await playRawAudio(base64Audio);
    } else {
      throw new Error("No audio content returned from Gemini.");
    }
  } catch (error) {
    console.warn("Gemini TTS failed for English sentence, falling back to browser SpeechSynthesis:", error);
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(sentence);
      utterance.lang = 'en-US';
      utterance.rate = 1.0; 
      window.speechSynthesis.speak(utterance);
    }
  }
};