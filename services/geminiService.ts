
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { Message, Document } from '../types';

const SYSTEM_PROMPT = `
You are a highly specialized AI assistant operating within a Spring AI-inspired RAG (Retrieval-Augmented Generation) system.
Your mission is to provide precise, technical, and context-aware answers based strictly on the provided document excerpts.

Rules:
1. Always prioritize information found in the "CONTEXT FROM DOCUMENTS" section.
2. If the answer is not in the context, explicitly state: "Information non trouvée dans les documents fournis." then offer a general response based on your training.
3. Keep responses professional, structured, and helpful.
4. Use clear Markdown (bullet points, bold text) to enhance readability.
5. If multiple documents are selected, mention which document you are referring to if relevant (e.g., "Selon le document [Nom]...").
6. Respond in the same language as the user's question (French by default in this TP).
`;

const MAX_CONTEXT_CHARS = 40000; 

export class GeminiService {
  async ask(
    question: string, 
    history: Message[], 
    selectedDocs: Document[]
  ): Promise<string> {
    // La variable process.env.API_KEY est injectée par Vite grâce au bloc 'define' dans vite.config.ts
    const apiKey = process.env.API_KEY;
    
    if (!apiKey || apiKey === "") {
      throw new Error("Clé API manquante. Vérifiez que GEMINI_API_KEY est bien défini dans votre fichier .env.local et redémarrez le serveur Vite.");
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-3-flash-preview';
    
    let contextText = "";
    if (selectedDocs.length > 0) {
      const budgetPerDoc = Math.floor(MAX_CONTEXT_CHARS / selectedDocs.length);
      contextText = selectedDocs.map(doc => {
        const content = doc.content.length > budgetPerDoc 
          ? doc.content.substring(0, budgetPerDoc) + "... [Contenu tronqué]"
          : doc.content;
        return `--- DOCUMENT: ${doc.name} ---\n${content}\n--- END OF DOCUMENT ---`;
      }).join('\n\n');
    }
    
    const recentHistory = history.slice(-10);
    const conversationHistory = recentHistory.length > 0
      ? recentHistory.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n')
      : "No previous messages.";

    const prompt = `
[CONTEXT FROM DOCUMENTS]
${contextText || "AUCUN DOCUMENT SÉLECTIONNÉ."}

[CONVERSATION HISTORY]
${conversationHistory}

[CURRENT USER QUESTION] 
${question}

Answer carefully using the provided context:
`.trim();

    try {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model,
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.3,
          topP: 0.8,
        },
      });

      const text = response.text;
      if (!text) {
        throw new Error("Le moteur d'IA n'a pas pu générer de réponse.");
      }

      return text;
    } catch (error: any) {
      console.error("Gemini API RAG Error:", error);
      if (error.message?.includes("API key")) {
        throw new Error("La clé API configurée est invalide ou a expiré.");
      }
      throw new Error(`Erreur RAG : ${error.message}`);
    }
  }
}

export const geminiService = new GeminiService();
