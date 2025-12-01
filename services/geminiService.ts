import { GoogleGenAI, Modality } from "@google/genai";

let ai: GoogleGenAI | null = null;
const audioCache = new Map<string, AudioBuffer>();

const getAI = () => {
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
  return ai;
};

// Helper to decode base64 audio string to AudioBuffer
// Updated to handle raw PCM from Gemini API which has no headers
const decodeAudioData = async (
  base64Data: string,
  audioContext: AudioContext
): Promise<AudioBuffer> => {
  const binaryString = atob(base64Data);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Gemini TTS returns raw PCM (Int16, 24kHz usually)
  const dataInt16 = new Int16Array(bytes.buffer);
  const numChannels = 1;
  const sampleRate = 24000;
  
  const frameCount = dataInt16.length / numChannels;
  const buffer = audioContext.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Convert Int16 to Float32 [-1.0, 1.0]
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }

  return buffer;
};

export const generateSpeech = async (text: string): Promise<AudioBuffer | null> => {
  // Check Cache First
  if (audioCache.has(text)) {
    // We need to clone the buffer or just return it? AudioBuffers are reusable for multiple sources.
    return audioCache.get(text)!;
  }

  try {
    const aiClient = getAI();
    const response = await aiClient.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // Cheerful female voice suitable for kids
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    // We need a temporary AudioContext to create the buffer.
    const tempCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    try {
      const buffer = await decodeAudioData(base64Audio, tempCtx);
      // Cache the result
      audioCache.set(text, buffer);
      return buffer;
    } finally {
      // Close the temporary context to free resources
      if (tempCtx.state !== 'closed') {
        await tempCtx.close();
      }
    }
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};