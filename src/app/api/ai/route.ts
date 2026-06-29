import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    const { text, prompt, action, detailLevel } = await req.json();

    if (!text) {
      return NextResponse.json({ error: "Text content is required" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { 
          error: "Gemini API key is missing on the server.", 
          code: "API_KEY_MISSING" 
        }, 
        { status: 401 }
      );
    }

    // Initialize Gemini client
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    let finalPrompt = "";
    
    if (action === "SUMMARIZE") {
      const detailInstructions = {
        SHORT: "Provide a very brief summary (under 100 words) using a few bullet points.",
        MEDIUM: "Provide a balanced summary (150-250 words) outlining the core arguments and conclusions.",
        DETAILED: "Provide a detailed section-by-section analysis and summary of the key insights and details."
      };
      const detailText = detailInstructions[detailLevel as "SHORT" | "MEDIUM" | "DETAILED"] || detailInstructions.MEDIUM;

      finalPrompt = `You are a professional document analysis assistant. Read the following text extracted from a document and generate a clear, well-structured summary. 

Instructions: ${detailText}

Here is the document text:
---
${text}
---`;
    } else if (action === "REWRITE") {
      const instructions = {
        GRAMMAR: "Fix any grammar, spelling, punctuation, and wording errors while keeping the style exact.",
        FORMAL: "Rewrite this text to be formal, professional, and clear. Suitable for business reports or correspondence.",
        SIMPLIFY: "Rewrite this text to be simpler, easier to read, and clear (using simple English).",
        SHORTEN: "Shorten and condense this text, removing filler sentences and keeping only key points."
      };
      const instructionText = instructions[prompt as "GRAMMAR" | "FORMAL" | "SIMPLIFY" | "SHORTEN"] || prompt;

      finalPrompt = `You are a helpful document editing assistant. Rewrite the following text block based on these instructions: "${instructionText}". Return only the rewritten text, with no preamble, intros, or conversational filler.

Text to rewrite:
---
${text}
---`;
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const result = await model.generateContent(finalPrompt);
    const response = await result.response;
    const outputText = response.text();

    return NextResponse.json({ result: outputText });
  } catch (error: any) {
    console.error("Error in Gemini Serverless Route:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error during Gemini processing" }, 
      { status: 500 }
    );
  }
}
