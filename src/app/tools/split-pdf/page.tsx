"use client";

import { useState, useEffect } from "react";
import { PDFDocument } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Scissors, AlertCircle } from "lucide-react";

export default function SplitPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [rangeInput, setRangeInput] = useState("1");
  const [parsedPages, setParsedPages] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const file = files[0] || null;

  // Retrieve page count when file changes
  useEffect(() => {
    if (!file) {
      setPageCount(null);
      setResultUrl(null);
      return;
    }

    const loadPdfInfo = async () => {
      try {
        const buffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(buffer, { ignoreEncryption: true });
        const count = pdf.getPageCount();
        setPageCount(count);
        setRangeInput(`1-${count}`);
      } catch (err) {
        console.error("Error reading PDF:", err);
      }
    };

    loadPdfInfo();
  }, [file]);

  // Parse range strings
  useEffect(() => {
    if (!pageCount) {
      setParsedPages([]);
      return;
    }

    const pages = new Set<number>();
    const parts = rangeInput.split(",");

    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;

      if (trimmed.includes("-")) {
        const [startStr, endStr] = trimmed.split("-");
        const start = parseInt(startStr.trim(), 10);
        const end = parseInt(endStr.trim(), 10);

        if (!isNaN(start) && !isNaN(end)) {
          const from = Math.max(1, Math.min(start, pageCount));
          const to = Math.max(1, Math.min(end, pageCount));
          const min = Math.min(from, to);
          const max = Math.max(from, to);
          for (let i = min; i <= max; i++) {
            pages.add(i);
          }
        }
      } else {
        const page = parseInt(trimmed, 10);
        if (!isNaN(page) && page >= 1 && page <= pageCount) {
          pages.add(page);
        }
      }
    }

    setParsedPages(Array.from(pages).sort((a, b) => a - b));
  }, [rangeInput, pageCount]);

  const handleSplit = async () => {
    if (!file || parsedPages.length === 0) return;
    setLoading(true);
    setProgress(20);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const originalPdf = await PDFDocument.load(buffer);
      const newPdf = await PDFDocument.create();

      setProgress(50);
      // Copy pages (0-based indices)
      const pageIndices = parsedPages.map((p) => p - 1);
      const copiedPages = await newPdf.copyPages(originalPdf, pageIndices);
      copiedPages.forEach((page) => newPdf.addPage(page));

      setProgress(85);
      const newBytes = await newPdf.save();
      const blob = new Blob([newBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error splitting PDF:", err);
      alert("Failed to split PDF. Please check the file and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Split PDF"
      description="Extract specific pages or custom page ranges from your PDF into a brand new document."
      category="organize"
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          <FileDropzone
            accept="application/pdf"
            acceptLabel="PDF file"
            multiple={false}
            files={files}
            onFilesSelected={setFiles}
            onClear={() => {
              setFiles([]);
              setResultUrl(null);
            }}
            loading={loading}
          />

          {file && pageCount !== null && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <Scissors className="w-4 h-4 text-teal-600" />
                <h4 className="text-sm font-semibold text-slate-800">
                  Document Information
                </h4>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs text-slate-650">
                <div>
                  <span className="font-medium text-slate-450 block">File name:</span>
                  <span className="font-semibold text-slate-800 break-all">{file.name}</span>
                </div>
                <div>
                  <span className="font-medium text-slate-450 block">Total pages:</span>
                  <span className="font-bold text-teal-650 text-sm">{pageCount}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <h3 className="text-base font-bold text-slate-900">Split Settings</h3>
        
        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to configure split settings.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 block">
                Define Page Ranges
              </label>
              <input
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="e.g. 1-3, 5, 7-10"
                className="block w-full rounded-xl border border-slate-200 px-3 py-2.5 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500 text-sm transition-all"
              />
              <span className="text-[10px] text-slate-400 leading-normal block">
                Use commas for lists and dashes for ranges. Max pages: {pageCount}.
              </span>
            </div>

            {/* Range validation feedback */}
            {parsedPages.length > 0 ? (
              <div className="rounded-xl bg-teal-50/50 p-3.5 border border-teal-100/50 text-xs">
                <span className="font-semibold text-teal-850">
                  Extracting {parsedPages.length} page{parsedPages.length > 1 ? "s" : ""}:
                </span>
                <p className="text-teal-700 font-mono mt-1 break-all max-h-16 overflow-y-auto">
                  {parsedPages.join(", ")}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3.5 border border-amber-100 text-amber-800 text-xs">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Invalid page range. Please input a valid selection.</span>
              </div>
            )}

            {!resultUrl ? (
              <button
                onClick={handleSplit}
                disabled={loading || parsedPages.length === 0}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01] disabled:opacity-50 disabled:pointer-events-none"
              >
                <Scissors className="w-4 h-4" />
                {loading ? `Extracting... (${progress}%)` : "Split PDF"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50 p-4 border border-teal-200 text-center text-xs text-teal-800 font-semibold">
                  Split completed successfully!
                </div>
                <a
                  href={resultUrl}
                  download={`split_${file.name}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01]"
                >
                  <ArrowDown className="w-4 h-4" />
                  Download Split PDF
                </a>
                <button
                  onClick={() => setResultUrl(null)}
                  className="w-full text-xs font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                >
                  Configure new split
                </button>
              </div>
            )}
          </div>
        )}

        {/* Progress indicator */}
        {loading && (
          <div className="space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-2.5 dark:bg-slate-200 overflow-hidden">
              <div
                className="bg-teal-600 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-medium">
              <span>Generating document slices...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
