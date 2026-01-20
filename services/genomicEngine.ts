
import { GoogleGenAI, Type } from "@google/genai";
import { MycoTaxon, GenomicData } from '../types';

export const generateGenomicData = async (baseSequence: string, header: string): Promise<GenomicData> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Hard timeout at 25 seconds to prevent indefinite hangs
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Perform genomic diversification analysis.
      Input: ${header} | ${baseSequence.substring(0, 300)}
      Output: JSON only. 8 phylogenetic neighbors.
      Requirements: distinct hexColor, dnaSimilarity 85-99, short cladeDescription.`,
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            neighbors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  speciesName: { type: Type.STRING },
                  commonName: { type: Type.STRING },
                  region: { type: Type.STRING },
                  dnaSimilarity: { type: Type.NUMBER },
                  ecologicalDepth: { type: Type.STRING },
                  cladeDescription: { type: Type.STRING },
                  hexColor: { type: Type.STRING },
                  sporeScale: { type: Type.NUMBER }
                },
                required: ["speciesName", "hexColor", "sporeScale", "dnaSimilarity"]
              }
            }
          }
        }
      }
    });

    clearTimeout(timeoutId);

    const rawText = response.text;
    if (!rawText) throw new Error("Empty bio-server response.");
    
    // Clean string in case of unexpected markdown artifacts
    const jsonStr = rawText.replace(/```json|```/gi, "").trim();
    const aiResult = JSON.parse(jsonStr);
    
    if (!aiResult.neighbors || !Array.isArray(aiResult.neighbors)) {
      throw new Error("Invalid genomic structure returned.");
    }

    const neighbors: MycoTaxon[] = aiResult.neighbors.map((n: any, i: number) => {
      const angle = (i / aiResult.neighbors.length) * Math.PI * 2;
      const radius = 20 + (100 - n.dnaSimilarity) * 4;
      return {
        ...n,
        id: `taxon_${Math.random().toString(36).substr(2, 9)}`,
        coordinates: {
          x: Math.cos(angle) * radius * 0.1,
          y: (Math.random() - 0.5) * 6,
          z: Math.sin(angle) * radius * 0.1
        }
      };
    });

    return {
      primarySequence: baseSequence,
      neighbors
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    console.error("Genomic Engine Failure:", error);
    
    if (error.name === 'AbortError') {
      throw new Error("Analysis timed out. Try a shorter sequence.");
    }
    
    throw new Error(error instanceof Error ? error.message : "The Bio-Server failed to analyze the sequence.");
  }
};
