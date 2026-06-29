"use client";

import { useState, useEffect } from "react";
import { PDFDocument } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, renderPageToDataUrl } from "@/utils/pdfRender";
import { Play, ArrowDown, Trash2, CheckCircle2, AlertCircle } from "lucide-react";

export default function RemovePages() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [removedPages, setRemovedPages] = useState<Set<number>>(new Set()); // 1-based page numbers
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const file = files[0] || null;

  // Load and render thumbnails when file is selected
  useEffect(() => {
    if (!file) {
      setThumbnails([]);
      setRemovedPages(new Set());
      setResultUrl(null);
      return;
    }

    const loadThumbnails = async () => {
      setRendering(true);
      setProgress(10);
      try {
        const pdfDoc = await getPdfDocument(file);
        const count = pdfDoc.numPages;
        const urls: string[] = [];

        for (let i = 1; i <= count; i++) {
          const url = await renderPageToDataUrl(pdfDoc, i, 0.25);
          urls.push(url);
          setProgress(Math.round(10 + (i / count) * 80));
        }

        setThumbnails(urls);
      } catch (err) {
        console.error("Error generating page thumbnails:", err);
        alert("Failed to render PDF page previews. You can still modify pages, but visual previews might be unavailable.");
      } finally {
        setRendering(false);
        setProgress(0);
      }
    };

    loadThumbnails();
  }, [file]);

  const togglePageRemoval = (pageIdx: number) => {
    const updated = new Set(removedPages);
    if (updated.has(pageIdx)) {
      updated.delete(pageIdx);
    } else {
      // Ensure we don't delete all pages
      if (updated.size >= thumbnails.length - 1) {
        alert("You must keep at least one page in the document.");
        return;
      }
      updated.add(pageIdx);
    }
    setRemovedPages(updated);
    setResultUrl(null);
  };

  const handleSave = async () => {
    if (!file || thumbnails.length === 0) return;
    setLoading(true);
    setProgress(20);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const originalPdf = await PDFDocument.load(buffer);
      const newPdf = await PDFDocument.create();

      setProgress(50);
      const totalPages = thumbnails.length;
      const keepIndices: number[] = [];

      for (let i = 1; i <= totalPages; i++) {
        if (!removedPages.has(i)) {
          keepIndices.push(i - 1); // 0-based
        }
      }

      const copiedPages = await newPdf.copyPages(originalPdf, keepIndices);
      copiedPages.forEach((page) => newPdf.addPage(page));

      setProgress(85);
      const newBytes = await newPdf.save();
      const blob = new Blob([newBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error creating new PDF:", err);
      alert("Failed to remove pages. Please check the file and try again.");
    } finally {
      setLoading(false);
    }
  };

  const selectAll = () => {
    setRemovedPages(new Set());
    setResultUrl(null);
  };

  return (
    <ToolPageLayout
      title="Remove PDF Pages"
      description="Delete pages from a PDF file. Select/click pages to remove them, then download the polished document."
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
            loading={loading || rendering}
          />

          {rendering && (
            <div className="space-y-2 text-center py-6">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
              <p className="text-sm font-semibold text-slate-700">Loading page previews... {progress}%</p>
            </div>
          )}

          {/* Visual page grid */}
          {!rendering && thumbnails.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Click pages to toggle removal
                </span>
                <button
                  onClick={selectAll}
                  disabled={loading}
                  className="text-xs text-teal-600 font-semibold hover:text-teal-700 transition-colors"
                >
                  Keep All Pages
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[500px] overflow-y-auto p-1.5 border border-slate-100 rounded-xl bg-slate-50/50">
                {thumbnails.map((url, idx) => {
                  const pageNum = idx + 1;
                  const isRemoved = removedPages.has(pageNum);

                  return (
                    <div
                      key={idx}
                      onClick={() => !loading && togglePageRemoval(pageNum)}
                      className={`group relative flex flex-col items-center rounded-xl border bg-white p-2 shadow-sm transition-all duration-200 cursor-pointer ${
                        isRemoved
                          ? "border-red-300 opacity-50 ring-2 ring-red-100 scale-95"
                          : "border-slate-200 hover:border-teal-400 hover:shadow-md"
                      }`}
                    >
                      {/* Page thumbnail */}
                      <div className="relative aspect-[3/4] w-full overflow-hidden rounded bg-slate-100 border border-slate-150">
                        <img
                          src={url}
                          alt={`Page ${pageNum}`}
                          className="w-full h-full object-contain"
                        />
                        {isRemoved && (
                          <div className="absolute inset-0 bg-red-500/10 flex items-center justify-center">
                            <span className="rounded-full bg-red-600 p-2 text-white shadow-md">
                              <Trash2 className="w-4 h-4" />
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Info bar */}
                      <div className="flex items-center justify-between w-full mt-2 px-1">
                        <span className="text-xs font-bold text-slate-700">
                          Page {pageNum}
                        </span>
                        {!isRemoved ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5 text-red-500" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <h3 className="text-base font-bold text-slate-900">Remove Options</h3>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to select pages for removal.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Total pages:</span>
                <span className="font-bold text-slate-800">{thumbnails.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Pages to remove:</span>
                <span className="font-bold text-red-600">{removedPages.size}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold">
                <span className="text-slate-800">Pages to keep:</span>
                <span className="text-teal-600">{thumbnails.length - removedPages.size}</span>
              </div>
            </div>

            {!resultUrl ? (
              <button
                onClick={handleSave}
                disabled={loading || rendering || thumbnails.length === 0}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01] disabled:opacity-50 disabled:pointer-events-none"
              >
                <Trash2 className="w-4 h-4" />
                {loading ? `Processing... (${progress}%)` : "Remove Selected Pages"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50 p-4 border border-teal-200 text-center text-xs text-teal-800 font-semibold">
                  Pages removed successfully!
                </div>
                <a
                  href={resultUrl}
                  download={`edited_${file.name}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01]"
                >
                  <ArrowDown className="w-4 h-4" />
                  Download Saved PDF
                </a>
                <button
                  onClick={() => setResultUrl(null)}
                  className="w-full text-xs font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                >
                  Configure again
                </button>
              </div>
            )}
          </div>
        )}

        {/* Progress bar */}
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
