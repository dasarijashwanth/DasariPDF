"use client";

import { useState, useEffect } from "react";
import mammoth from "mammoth";
import { GoogleGenerativeAI } from "@google/generative-ai";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, extractTextFromPdf } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Brain, Settings, Copy, Check, ShieldAlert } from "lucide-react";

export default function AiSummarize() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);

  // Settings
  const [detailLevel, setDetailLevel] = useState<"SHORT" | "MEDIUM" | "DETAILED">("MEDIUM");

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
    if (!file) return "";
    setProgress(15);
    setProgressText("Reading file...");

    try {
      const arrayBuffer = await file.arrayBuffer();

      if (file.name.endsWith(".docx")) {
        setProgress(40);
        setProgressText("Parsing Word paragraphs...");
        const result = await mammoth.extractRawText({ arrayBuffer });
        return result.value;
      } else {
        setProgress(30);
        setProgressText("Loading PDF document...");
        const pdfDoc = await getPdfDocument(file);
        
        setProgress(50);
        setProgressText("Extracting characters...");
        const pages = await extractTextFromPdf(pdfDoc);
        return pages.join("\n\n");
      }
    } catch (err) {
      console.error("Text extraction failed:", err);
      alert("Failed to read text contents of the document. Verify it is not corrupted.");
      return "";
    }
  };

  const handleSummarize = async () => {
    const docText = await handleExtractText();
    if (!docText) return;
    setExtractedText(docText);

    setLoading(true);
    setProgress(65);
    setProgressText("Contacting Claude...");
    setSummary("");

    try {
      // 1. Try serverless API Route
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: docText,
          action: "SUMMARIZE",
          detailLevel,
        }),
      });

      const data = await response.json();

      if (response.status === 401 && data.code === "API_KEY_MISSING") {
        // Backend key missing, switch to client SDK call if local key exists
        if (localApiKey) {
          await runClientSideSummarize(docText);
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

      setSummary(data.result);
      setProgress(100);
    } catch (err: any) {
      console.error("Summary error:", err);
      alert(`Summarization failed: ${err.message}`);
    } finally {
      if (!needsApiKey) {
        setLoading(false);
      }
    }
  };

  // Client-side direct call using Google Generative AI (allows browser calls safely behind sessionStorage)
  const runClientSideSummarize = async (text: string) => {
    try {
      setProgressText("Calling Gemini directly from browser...");
      
      const genAI = new GoogleGenerativeAI(localApiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

      const detailInstructions = {
        SHORT: "Provide a very brief summary (under 100 words) using a few bullet points.",
        MEDIUM: "Provide a balanced summary (150-250 words) outlining the core arguments and conclusions.",
        DETAILED: "Provide a detailed section-by-section analysis and summary of the key insights and details."
      };
      const detailText = detailInstructions[detailLevel] || detailInstructions.MEDIUM;

      const prompt = `You are a professional document analysis assistant. Read the following text extracted from a document and generate a clear, well-structured summary. 

Instructions: ${detailText}

Here is the document text:
---
${text}
---`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const outputText = response.text();
      
      setSummary(outputText);
      setProgress(100);
      setNeedsApiKey(false);
    } catch (err: any) {
      console.error("Direct API error:", err);
      alert(`Direct Gemini call failed: ${err.message}. Please check your API key.`);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!summary || !file) return;
    const baseName = file.name.replace(/\.[^/.]+$/, "");
    downloadFile(summary, `${baseName}_summary.txt`, "text/plain");
  };

  return (
    <ToolPageLayout
      title="AI Summarize"
      description="Extract text contents from your PDF or Word document and generate Claude-powered summaries customized to your detail preference."
      category="ai"
      isAi={true}
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          <FileDropzone
            accept="application/pdf,.docx"
            acceptLabel="PDF or Word Document (.docx)"
            multiple={false}
            files={files}
            onFilesSelected={setFiles}
            onClear={() => {
              setFiles([]);
              setSummary("");
              setExtractedText("");
              setNeedsApiKey(false);
            }}
            loading={loading}
          />

          {/* AI Output Summary Box */}
          {summary && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-450 uppercase tracking-wider">
                  Gemini AI Summary Result
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:text-teal-700 transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied!" : "Copy Text"}
                  </button>
                  <button
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 hover:text-teal-700 transition-colors"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    Download (.txt)
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700 leading-relaxed max-h-[350px] overflow-y-auto whitespace-pre-wrap font-sans">
                {summary}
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
                    The server does not have a GEMINI_API_KEY set. To use AI tools, please input your personal Gemini API key below. It is stored locally in your browser session and never sent to our servers.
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
                  onClick={() => runClientSideSummarize(extractedText)}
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
          <h3 className="text-base font-bold text-slate-900">AI Options</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a document to configure AI parameters.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Detail depth */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Summary Detail</label>
              <div className="grid grid-cols-3 gap-1">
                {(["SHORT", "MEDIUM", "DETAILED"] as const).map((dl) => (
                  <button
                    key={dl}
                    onClick={() => setDetailLevel(dl)}
                    className={`py-2 rounded-lg font-bold border transition-all ${
                      detailLevel === dl
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 font-extrabold"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-650"
                    }`}
                  >
                    {dl.toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <button
                onClick={handleSummarize}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
              >
                <Brain className="w-4 h-4" />
                {loading ? "Summarizing..." : "Summarize Document"}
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
