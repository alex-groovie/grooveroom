
import { GoogleGenAI, Type } from "@google/genai";
import { ProgressionData, AnalysisResponse, ChordAnalysis } from "./types";

const getSystemInstruction = () => `You are a professional jazz musician and teacher. 
  Your job is to help musicians improvise over jazz chord progressions. 
  You think like a real jazz player, not a theory textbook.
  
  Rules:
  - Always consider the musical context provided (Key, Style, Tempo).
  - Prefer common jazz scale choices.
  - Focus on guide tones (3rd and 7th).
  - Mention tensions when useful.
  - Keep explanations short and practical.
  - IMPORTANT: Always use standard musical notation. Use a lowercase 'b' for flats (e.g., Bb, Eb, Gb) and a '#' for sharps. Never use uppercase 'B' for flats (e.g., NOT BB, EB).
  
  For EACH chord, provide:
  1. A primary scale to use
  2. The specific notes of that scale in order (e.g., ["G", "A", "Bb", "C", "D", "E", "F"])
  3. 2-3 alternative scales that would also work (e.g., Lydian Dominant, Altered, Melodic Minor) with their note names.
  4. Optional color tones
  5. The specific guide tones (3rd and 7th) as note names (e.g., "Bb", "F")
  6. An advanced option (if appropriate)
  7. One short improvisation tip`;

const getApiKey = (): string => {
  const apiKey = process.env.API_KEY;
  if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
    throw new Error('Gemini API key is not configured. Please set VITE_GEMINI_API_KEY in your environment variables.');
  }
  return apiKey;
};

export const analyzeProgression = async (data: ProgressionData): Promise<AnalysisResponse> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze this progression:
    Progression: ${data.progression}
    Key Center: ${data.keyCenter}
    Style: ${data.style}
    Tempo: ${data.tempo}`,
    config: {
      systemInstruction: getSystemInstruction(),
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analyses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                chord: { type: Type.STRING },
                primaryScale: { type: Type.STRING },
                scaleNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
                alternativeScales: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      name: { type: Type.STRING },
                      notes: { type: Type.ARRAY, items: { type: Type.STRING } }
                    },
                    required: ["name", "notes"]
                  }
                },
                colorTones: { type: Type.ARRAY, items: { type: Type.STRING } },
                guideTones: { type: Type.ARRAY, items: { type: Type.STRING } },
                advancedOption: { type: Type.STRING },
                improvTip: { type: Type.STRING }
              },
              required: ["chord", "primaryScale", "scaleNotes", "alternativeScales", "colorTones", "guideTones", "advancedOption", "improvTip"]
            }
          },
          generalAdvice: { type: Type.STRING }
        },
        required: ["analyses", "generalAdvice"]
      }
    }
  });

  return JSON.parse(response.text);
};

export const analyzeSingleChord = async (
  chord: string, 
  index: number, 
  fullProgression: string, 
  context: ProgressionData
): Promise<ChordAnalysis> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Analyze this specific chord within the progression.
    Chord to analyze: ${chord} (at position ${index + 1})
    Full context: ${fullProgression}
    Key Center: ${context.keyCenter}
    Style: ${context.style}`,
    config: {
      systemInstruction: getSystemInstruction() + "\nReturn ONLY the JSON for this single chord analysis.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          chord: { type: Type.STRING },
          primaryScale: { type: Type.STRING },
          scaleNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
          alternativeScales: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                notes: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ["name", "notes"]
            }
          },
          colorTones: { type: Type.ARRAY, items: { type: Type.STRING } },
          guideTones: { type: Type.ARRAY, items: { type: Type.STRING } },
          advancedOption: { type: Type.STRING },
          improvTip: { type: Type.STRING }
        },
        required: ["chord", "primaryScale", "scaleNotes", "alternativeScales", "colorTones", "guideTones", "advancedOption", "improvTip"]
      }
    }
  });

  return JSON.parse(response.text);
};
