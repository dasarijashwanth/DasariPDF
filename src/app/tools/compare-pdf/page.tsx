"use client";

import { useState } from "react";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, extractTextFromPdf } from "@/utils/pdfRender";
import { Play, Columns, List, RefreshCw, AlertCircle, FileText, CheckCircle2 } from "lucide-react";

interface DiffLine {
  type: "added" | "removed" | "unchanged";
  text: string;
}

export default function ComparePdf() {
  const [filesA, setFilesA] = useState<File[]>([]);
  const [filesB, setFilesB] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  
  // Results
  const [diffResult, setDiffResult] = useState<DiffLine[] | null>(null);
  const [viewMode, setViewMode] = useState<"SPLIT" | "UNIFIED">("SPLIT");

  const fileA = filesA[0] || null;
  const fileB = filesB[0] || null;

  // Simple Longest Common Subsequence (LCS) line diff algorithm
  const computeDiff = (oldLines: string[], newLines: string[]): DiffLine[] => {
    const M = oldLines.length;
    const N = newLines.length;
    
    // DP table initialization
    const dp: number[][] = Array(M + 1).fill(null).map(() => Array(N + 1).fill(0));
    
    for (let i = 1; i <= M; i++) {
      for (let j = 1; j <= N; j++) {
        if (oldLines[i - 1] === newLines[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }
    
    const result: DiffLine[] = [];
    let i = M;
    let j = N;
    
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
        result.unshift({ type: "unchanged", text: oldLines[i - 1] });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        result.unshift({ type: "added", text: newLines[j - 1] });
        j--;
      } else {
        result.unshift({ type: "removed", text: oldLines[i - 1] });
        i--;
      }
    }
    
    return result;
  };

  const handleCompare = async () => {
    if (!fileA || !fileB) return;
    setLoading(true);
    setProgress(10);
    setProgressText("Loading Document A...");
    setDiffResult(null);

    try {
      // 1. Extract text from Doc A
      const pdfDocA = await getPdfDocument(fileA);
      setProgress(30);
      setProgressText("Extracting text from Document A...");
      const pagesA = await extractTextFromPdf(pdfDocA);
      const textA = pagesA.join("\n");
      const linesA = textA.split("\n").map(l => l.trim()).filter(l => l.length > 0);

      // 2. Extract text from Doc B
      setProgress(50);
      setProgressText("Loading Document B...");
      const pdfDocB = await getPdfDocument(fileB);
      setProgress(70);
      setProgressText("Extracting text from Document B...");
      const pagesB = await extractTextFromPdf(pdfDocB);
      const textB = pagesB.join("\n");
      const linesB = textB.split("\n").map(l => l.trim()).filter(l => l.length > 0);

      // 3. Run Diff
      setProgressText("Comparing text layers...");
      setProgress(90);
      const diff = computeDiff(linesA, linesB);

      setDiffResult(diff);
      setProgress(100);
      setProgressText("Comparison complete!");
    } catch (err) {
      console.error("Error comparing PDFs:", err);
      alert("Failed to compare PDF documents. Please make sure they contain extractable text.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Compare PDF"
      description="Upload two PDF documents to compare their text contents. Highlights additions, deletions, and differences client-side instantly."
      category="security"
      loading={loading}
      progress={progress}
      progressText={progressText}
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          {!diffResult ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* File A Dropzone */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Original PDF (A)
                </span>
                <FileDropzone
                  accept="application/pdf"
                  acceptLabel="Original PDF"
                  multiple={false}
                  files={filesA}
                  onFilesSelected={setFilesA}
                  onClear={() => setFilesA([])}
                  loading={loading}
                />
              </div>

              {/* File B Dropzone */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Modified PDF (B)
                </span>
                <FileDropzone
                  accept="application/pdf"
                  acceptLabel="Modified PDF"
                  multiple={false}
                  files={filesB}
                  onFilesSelected={setFilesB}
                  onClear={() => setFilesB([])}
                  loading={loading}
                />
              </div>
            </div>
          ) : (
            /* Diff Results Workspace */
            <div className="space-y-4">
              {/* Controls bar */}
              <div className="flex justify-between items-center bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs">
                <div className="flex gap-2">
                  <button
                    onClick={() => setViewMode("SPLIT")}
                    className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                      viewMode === "SPLIT" ? "bg-teal-600 text-white shadow-xs" : "hover:bg-slate-200 text-slate-650"
                    }`}
                  >
                    <Columns className="w-3.5 h-3.5" />
                    Split View
                  </button>
                  <button
                    onClick={() => setViewMode("UNIFIED")}
                    className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                      viewMode === "UNIFIED" ? "bg-teal-600 text-white shadow-xs" : "hover:bg-slate-200 text-slate-650"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    Unified View
                  </button>
                </div>
                <button
                  onClick={() => {
                    setDiffResult(null);
                    setProgress(0);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Compare New
                </button>
              </div>

              {/* View Output panel */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-xs">
                {viewMode === "UNIFIED" ? (
                  /* Unified git-diff layout */
                  <div className="divide-y divide-slate-100 font-mono text-xs overflow-y-auto max-h-[500px]">
                    {diffResult.map((line, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 flex items-start gap-3 leading-normal ${
                          line.type === "added"
                            ? "bg-emerald-50 text-emerald-800 border-l-4 border-emerald-500"
                            : line.type === "removed"
                            ? "bg-rose-50 text-rose-800 border-l-4 border-rose-500 line-through"
                            : "text-slate-650"
                        }`}
                      >
                        <span className="select-none font-bold text-slate-400 w-4 shrink-0 text-center">
                          {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
                        </span>
                        <p className="break-all whitespace-pre-wrap">{line.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Side-by-Side split layout */
                  <div className="grid grid-cols-2 divide-x divide-slate-200 font-mono text-xs overflow-y-auto max-h-[500px] bg-slate-50">
                    {/* Document A - Original (removals and blanks for additions) */}
                    <div className="divide-y divide-slate-100/50 bg-white">
                      <div className="bg-slate-100 px-3 py-2 font-bold text-slate-700 select-none sticky top-0 border-b border-slate-200">
                        Original Document (A)
                      </div>
                      {diffResult.map((line, idx) => {
                        if (line.type === "added") {
                          // Render empty placeholder line
                          return (
                            <div key={`left-${idx}`} className="p-2.5 bg-slate-50 h-[36px] select-none border-b border-transparent">
                              &nbsp;
                            </div>
                          );
                        }
                        return (
                          <div
                            key={`left-${idx}`}
                            className={`p-2.5 border-b border-slate-100/50 min-h-[36px] ${
                              line.type === "removed" ? "bg-rose-50 text-rose-800 line-through" : "text-slate-650"
                            }`}
                          >
                            <p className="break-all whitespace-pre-wrap">{line.text}</p>
                          </div>
                        );
                      })}
                    </div>

                    {/* Document B - Modified (additions and blanks for removals) */}
                    <div className="divide-y divide-slate-100/50 bg-white">
                      <div className="bg-slate-100 px-3 py-2 font-bold text-slate-700 select-none sticky top-0 border-b border-slate-200">
                        Modified Document (B)
                      </div>
                      {diffResult.map((line, idx) => {
                        if (line.type === "removed") {
                          // Render empty placeholder line
                          return (
                            <div key={`right-${idx}`} className="p-2.5 bg-slate-50 h-[36px] select-none border-b border-transparent">
                              &nbsp;
                            </div>
                          );
                        }
                        return (
                          <div
                            key={`right-${idx}`}
                            className={`p-2.5 border-b border-slate-100/50 min-h-[36px] ${
                              line.type === "added" ? "bg-emerald-50 text-emerald-800" : "text-slate-650"
                            }`}
                          >
                            <p className="break-all whitespace-pre-wrap">{line.text}</p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-teal-600" />
          Comparison Panel
        </h3>

        {!diffResult ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-xs text-slate-500 leading-normal space-y-2">
              <div className="flex gap-2 text-slate-700 font-bold mb-1">
                <AlertCircle className="w-4 h-4 text-teal-600 shrink-0" />
                Comparison Notes:
              </div>
              <p>• Extractable text layers are required. Scanned images with no OCR layers will not produce text results.</p>
              <p>• Differences are calculated line-by-line using a LCS matching algorithm.</p>
            </div>

            <button
              onClick={handleCompare}
              disabled={loading || !fileA || !fileB}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              {loading ? "Extracting & Diffing..." : "Compare Documents"}
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 space-y-2">
              <div className="text-teal-850 font-bold flex items-center gap-1.5 mb-1.5">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                Documents Compared!
              </div>
              <div className="space-y-1 text-[11px] text-teal-700 border-t border-teal-200/50 pt-2">
                <div className="flex justify-between">
                  <span>Lines added (+):</span>
                  <span className="font-bold text-emerald-700">
                    {diffResult.filter(l => l.type === "added").length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Lines removed (-):</span>
                  <span className="font-bold text-rose-700">
                    {diffResult.filter(l => l.type === "removed").length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Lines unchanged:</span>
                  <span className="font-bold">
                    {diffResult.filter(l => l.type === "unchanged").length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
