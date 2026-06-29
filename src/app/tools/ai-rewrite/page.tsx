"use client";

import { useState, useEffect } from "react";
import mammoth from "mammoth";
import { GoogleGenerativeAI } from "@google/generative-ai";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, extractTextFromPdf } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Sparkles, Settings, Copy, Check, ShieldAlert } from "lucide-react";

export default function AiRewrite() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  
  // Text blocks
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [copied, setCopied] = useState(false);

  // Rewrite Settings
  const [rewriteOption, setRewriteOption] = useState<"GRAMMAR" | "FORMAL" | "SIMPLIFY" | "SHORTEN">("GRAMMAR");

  // Client-side API Key Fallback
  const [needsApiKey, setNeedsApiKey] = useState(false);
  const [localApiKey, setLocalApiKey] = useState("");

  const file = files[0] || null;

  // Retrieve key from sessionStorage if present
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedKey = sessionStorage.getItem("dasari_gemini_key");
      if (savedKey) {
        setLocalApiKey(savedKey);
      }
    }
  }, []);

  // Save key to session
  const saveLocalKey = (key: string) => {
    setLocalApiKey(key);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("dasari_gemini_key", key);
    }
  };

  const handleExtractText = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(20);
    setProgressText("Reading text structure...");
    setInputText("");
    setOutputText("");

    try {
      const arrayBuffer = await file.arrayBuffer();

      if (file.name.endsWith(".docx")) {
        setProgress(60);
        setProgressText("Parsing docx sentences...");
        const result = await mammoth.extractRawText({ arrayBuffer });
        setInputText(result.value);
      } else {
        setProgress(40);
        setProgressText("Loading PDF elements...");
        const pdfDoc = await getPdfDocument(file);
        
        setProgress(70);
        setProgressText("Reassembling characters...");
        const pages = await extractTextFromPdf(pdfDoc);
        setInputText(pages.join("\n\n"));
      }
      setProgress(100);
    } catch (err) {
      console.error("Text extraction failed:", err);
      alert("Failed to extract text. Make sure the document is not password protected.");
    } finally {
      setLoading(false);
      setProgress(0);
    }
  };

  const handleRewrite = async () => {
    if (!inputText.trim()) {
      alert("Please paste or extract some text to rewrite.");
      return;
    }

    setLoading(true);
    setProgress(50);
    setProgressText("Submitting to Claude...");
    setOutputText("");

    try {
      // 1. Try serverless API Route
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: inputText,
          action: "REWRITE",
          prompt: rewriteOption,
        }),
      });

      const data = await response.json();

      if (response.status === 401 && data.code === "API_KEY_MISSING") {
        if (localApiKey) {
          await runClientSideRewrite();
        } else {
          setNeedsApiKey(true);
          setProgress(0);
          setLoading(false);
        }
        return;
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed API request");
      }

      setOutputText(data.result);
      setProgress(100);
    } catch (err: any) {
      console.error("Rewrite error:", err);
      alert(`Rewrite operation failed: ${err.message}`);
    } finally {
      if (!needsApiKey) {
        setLoading(false);
      }
    }
  };

  // Client SDK direct fallback execution
  const runClientSideRewrite = async () => {
    try {
      setProgressText("Calling Gemini directly...");
      
      const genAI = new GoogleGenerativeAI(localApiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const instructions = {
        GRAMMAR: "Fix any grammar, spelling, punctuation, and wording errors while keeping the style exact.",
        FORMAL: "Rewrite this text to be formal, professional, and clear. Suitable for business reports or correspondence.",
        SIMPLIFY: "Rewrite this text to be simpler, easier to read, and clear (using simple English).",
        SHORTEN: "Shorten and condense this text, removing filler sentences and keeping only key points."
      };
      const instructionText = instructions[rewriteOption] || rewriteOption;

      const prompt = `You are a helpful document editing assistant. Rewrite the following text block based on these instructions: "${instructionText}". Return only the rewritten text, with no preamble, intros, or conversational filler.

Text to rewrite:
---
${inputText}
---`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const outputText = response.text();
      
      setOutputText(outputText);
      setProgress(100);
      setNeedsApiKey(false);
    } catch (err: any) {
      console.error("Direct API error:", err);
      alert(`Direct Gemini call failed: ${err.message}. Check your API credentials.`);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(outputText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!outputText) return;
    const baseName = file ? file.name.replace(/\.[^/.]+$/, "") : "rewritten";
    downloadFile(outputText, `${baseName}_rewritten.txt`, "text/plain");
  };

  return (
    <ToolPageLayout
      title="AI Rewrite & Grammar"
      description="Extract text from documents or paste it directly. Gemini AI will optimize, simplify, shorten, or proofread your wording instantly."
      category="ai"
      isAi={true}
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          {!inputText ? (
            /* Upload first */
            <div className="space-y-4">
              <FileDropzone
                accept="application/pdf,.docx"
                acceptLabel="PDF or Word Document (.docx)"
                multiple={false}
                files={files}
                onFilesSelected={async (f) => {
                  setFiles(f);
                  // Trigger text extraction immediately
                  setTimeout(() => handleExtractText(), 50);
                }}
                loading={loading}
              />
              <div className="text-center text-xs text-slate-400 font-semibold uppercase tracking-wider py-2">
                — OR —
              </div>
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-700 block">
                  Paste Text Directly
                </span>
                <textarea
                  placeholder="Paste your paragraph here to edit without uploading a file..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="w-full h-32 rounded-xl border border-slate-200 p-3 text-xs bg-white focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>
            </div>
          ) : (
            /* Edit block view */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Input Area */}
              <div className="space-y-2 flex flex-col">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-450 uppercase tracking-wider">
                    Text to edit
                  </span>
                  <button
                    onClick={() => {
                      setInputText("");
                      setFiles([]);
                      setOutputText("");
                    }}
                    className="text-[10px] font-bold text-red-500 hover:underline"
                  >
                    Reset Text
                  </button>
                </div>
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="flex-1 w-full min-h-[300px] max-h-[400px] rounded-xl border border-slate-205 p-4 text-xs bg-white text-slate-700 focus:ring-1 focus:ring-teal-500 focus:border-teal-500 overflow-y-auto leading-relaxed"
                />
              </div>

              {/* Output Area */}
              <div className="space-y-2 flex flex-col">
                <div className="flex justify-between items-center h-5">
                  <span className="text-xs font-bold text-slate-450 uppercase tracking-wider">
                    AI Rewritten Output
                  </span>
                  {outputText && (
                    <div className="flex gap-2">
                      <button
                        onClick={copyToClipboard}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-600 hover:underline"
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? "Copied!" : "Copy"}
                      </button>
                      <button
                        onClick={handleDownload}
                        className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-600 hover:underline"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                        Download
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex-1 min-h-[300px] max-h-[400px] rounded-xl border border-slate-205 bg-slate-50 p-4 text-xs text-slate-700 overflow-y-auto leading-relaxed whitespace-pre-wrap">
                  {outputText || (
                    <span className="text-slate-400 italic block py-4 text-center">
                      Configured rewritten block will display here after execution.
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* API Key Modal Inline Fallback */}
          {needsApiKey && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-5 space-y-4">
              <div className="flex gap-2 text-indigo-900">
                <ShieldAlert className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-sm">Gemini API Key Required</span>
                  <p className="text-xs text-indigo-700 mt-1 leading-relaxed">
                    API key is missing on the server. Please enter your personal Gemini API key (AIzaSy...) locally. Stored only in session RAM.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={localApiKey}
                  onChange={(e) => saveLocalKey(e.target.value)}
                  className="flex-1 rounded-lg border border-indigo-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <button
                  onClick={runClientSideRewrite}
                  disabled={!localApiKey}
                  className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-bold transition-all disabled:opacity-50"
                >
                  Submit & Retry
                </button>
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Rewrite Mode</h3>
        </div>

        {!inputText ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload document or paste text block to select modes.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Options group */}
            <div className="space-y-2">
              {[
                { id: "GRAMMAR", label: "Fix Grammar & Spelling", desc: "Proofread and fix wording issues" },
                { id: "FORMAL", label: "Make Formal", desc: "Change style to business professional" },
                { id: "SIMPLIFY", label: "Simplify Language", desc: "Convert text to plain English" },
                { id: "SHORTEN", label: "Shorten Block", desc: "Condense and drop wordy filler" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setRewriteOption(opt.id as any)}
                  className={`w-full text-left p-2.5 rounded-xl border font-bold transition-all ${
                    rewriteOption === opt.id
                      ? "border-indigo-500 bg-indigo-50 text-indigo-750"
                      : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span>{opt.label}</span>
                  </div>
                  <span className="font-normal text-[10px] text-slate-450 block mt-0.5">{opt.desc}</span>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <button
                onClick={handleRewrite}
                disabled={loading || !inputText.trim()}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {loading ? "Rewriting Text..." : "Rewrite Text Block"}
              </button>
            </div>
          </div>
        )}

        {/* Progress indicator */}
        {loading && (
          <div className="space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-2 dark:bg-slate-200 overflow-hidden">
              <div
                className="bg-indigo-650 h-2 rounded-full transition-all duration-300 animate-pulse"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-medium">
              <span>{progressText}</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
