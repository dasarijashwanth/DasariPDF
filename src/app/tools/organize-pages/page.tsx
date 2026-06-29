"use client";

import { useState, useEffect } from "react";
import { PDFDocument } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, renderPageToDataUrl } from "@/utils/pdfRender";
import { Play, ArrowDown, Trash2, Plus, Grid, File } from "lucide-react";

interface PageItem {
  id: string;
  type: "original" | "blank";
  originalIndex?: number; // 0-based index
  thumbnailUrl?: string;
}

export default function OrganizePages() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pages, setPages] = useState<PageItem[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const file = files[0] || null;

  // Load and render pages when file is selected
  useEffect(() => {
    if (!file) {
      setPages([]);
      setResultUrl(null);
      return;
    }

    const loadPages = async () => {
      setRendering(true);
      setProgress(10);
      try {
        const pdfDoc = await getPdfDocument(file);
        const count = pdfDoc.numPages;
        const items: PageItem[] = [];

        for (let i = 1; i <= count; i++) {
          const url = await renderPageToDataUrl(pdfDoc, i, 0.2);
          items.push({
            id: `orig-${i - 1}-${Date.now()}`,
            type: "original",
            originalIndex: i - 1,
            thumbnailUrl: url,
          });
          setProgress(Math.round(10 + (i / count) * 80));
        }

        setPages(items);
      } catch (err) {
        console.error("Error reading PDF pages:", err);
        alert("Failed to render page previews. Check if the PDF file is valid.");
      } finally {
        setRendering(false);
        setProgress(0);
      }
    };

    loadPages();
  }, [file]);

  const deletePage = (index: number) => {
    if (pages.length <= 1) {
      alert("You must keep at least one page in the document.");
      return;
    }
    const updated = [...pages];
    updated.splice(index, 1);
    setPages(updated);
    setResultUrl(null);
  };

  const addBlankPage = () => {
    const updated = [...pages];
    updated.push({
      id: `blank-${Date.now()}-${Math.random()}`,
      type: "blank",
    });
    setPages(updated);
    setResultUrl(null);
  };

  const handleDragStart = (idx: number) => {
    setDraggedIndex(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
  };

  const handleDrop = (idx: number) => {
    if (draggedIndex === null) return;
    const reordered = [...pages];
    const [removed] = reordered.splice(draggedIndex, 1);
    reordered.splice(idx, 0, removed);
    setPages(reordered);
    setDraggedIndex(null);
  };

  const handleSave = async () => {
    if (!file || pages.length === 0) return;
    setLoading(true);
    setProgress(20);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const originalPdf = await PDFDocument.load(buffer);
      const newPdf = await PDFDocument.create();

      setProgress(40);
      const total = pages.length;

      for (let i = 0; i < total; i++) {
        const item = pages[i];
        if (item.type === "original" && item.originalIndex !== undefined) {
          const copied = await newPdf.copyPages(originalPdf, [item.originalIndex]);
          newPdf.addPage(copied[0]);
        } else {
          // Standard A4 page size in PDF points: 595.27 x 841.89
          newPdf.addPage([595.27, 841.89]);
        }

        setProgress(Math.round(40 + (i + 1) / total * 50));
      }

      setProgress(95);
      const compiledBytes = await newPdf.save();
      const blob = new Blob([compiledBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error organizing PDF pages:", err);
      alert("Failed to compile organized pages. Try again with a different PDF.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Organize / Reorder Pages"
      description="Rearrange document pages. Drag and drop thumbnails to reorder, delete pages, or insert new blank pages instantly."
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
              <p className="text-sm font-semibold text-slate-700">Loading document pages... {progress}%</p>
            </div>
          )}

          {/* Draggable grid layout */}
          {!rendering && pages.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Drag pages to reorder
                </span>
                <button
                  onClick={addBlankPage}
                  disabled={loading}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Insert Blank Page
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 max-h-[500px] overflow-y-auto p-2 border border-slate-100 rounded-xl bg-slate-50/50">
                {pages.map((item, idx) => {
                  const isBlank = item.type === "blank";

                  return (
                    <div
                      key={item.id}
                      draggable={!loading}
                      onDragStart={() => handleDragStart(idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={() => handleDrop(idx)}
                      className={`group relative flex flex-col items-center rounded-xl border p-2 bg-white shadow-sm transition-all duration-200 ${
                        draggedIndex === idx ? "opacity-30 border-teal-500" : "hover:border-teal-400 hover:shadow-md"
                      } ${!loading ? "cursor-grab active:cursor-grabbing" : ""}`}
                    >
                      {/* Page Frame */}
                      <div className="relative aspect-[3/4] w-full overflow-hidden rounded bg-slate-100 border border-slate-150 flex items-center justify-center">
                        {isBlank ? (
                          <div className="absolute inset-0 bg-white border-2 border-slate-200 border-dashed m-1.5 flex flex-col items-center justify-center text-slate-400">
                            <File className="w-6 h-6 stroke-1.5" />
                            <span className="text-[10px] font-semibold mt-1">Blank Page</span>
                          </div>
                        ) : (
                          <img
                            src={item.thumbnailUrl}
                            alt={`Page index ${idx}`}
                            className="w-full h-full object-contain"
                          />
                        )}
                      </div>

                      {/* Header/Controls */}
                      <div className="w-full mt-2.5 flex items-center justify-between px-1">
                        <span className="text-[11px] font-bold text-slate-700">
                          Pos {idx + 1} {isBlank ? "(Blank)" : `(Orig ${item.originalIndex! + 1})`}
                        </span>
                        <button
                          onClick={() => deletePage(idx)}
                          disabled={loading}
                          className="rounded bg-slate-50 p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                          title="Delete Page"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
        <h3 className="text-base font-bold text-slate-900">Organize Options</h3>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to reorder and configure pages.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Original pages:</span>
                <span className="font-bold text-slate-800">
                  {pages.filter((p) => p.type === "original").length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Blank pages added:</span>
                <span className="font-bold text-teal-650">
                  {pages.filter((p) => p.type === "blank").length}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold">
                <span className="text-slate-800">Total output pages:</span>
                <span className="text-teal-650">{pages.length}</span>
              </div>
            </div>

            <button
              onClick={addBlankPage}
              disabled={loading || rendering}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-750 hover:border-teal-500 hover:text-teal-600 transition-all"
            >
              <Plus className="w-4 h-4 text-teal-600" />
              Add Blank Page to End
            </button>

            {!resultUrl ? (
              <button
                onClick={handleSave}
                disabled={loading || rendering || pages.length === 0}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01] disabled:opacity-50 disabled:pointer-events-none"
              >
                <Grid className="w-4 h-4" />
                {loading ? `Compiling... (${progress}%)` : "Compile & Save PDF"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50 p-4 border border-teal-200 text-center text-xs text-teal-800 font-semibold">
                  Document organized successfully!
                </div>
                <a
                  href={resultUrl}
                  download={`organized_${file.name}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01]"
                >
                  <ArrowDown className="w-4 h-4" />
                  Download Organized PDF
                </a>
                <button
                  onClick={() => setResultUrl(null)}
                  className="w-full text-xs font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                >
                  Make further edits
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
              <span>Arranging layout nodes...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
