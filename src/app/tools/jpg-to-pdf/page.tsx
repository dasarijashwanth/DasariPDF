"use client";

import { useState } from "react";
import { PDFDocument, PageSizes } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, FileImage, GripVertical, Trash2, Settings } from "lucide-react";

export default function JpgToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  // Settings
  const [pageSize, setPageSize] = useState<"A4" | "LETTER" | "FIT">("A4");
  const [orientation, setOrientation] = useState<"PORTRAIT" | "LANDSCAPE">("PORTRAIT");
  const [margin, setMargin] = useState<"NONE" | "SMALL" | "LARGE">("NONE");

  // Reordering handlers
  const handleDragStart = (idx: number) => {
    setDraggedIndex(idx);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
  };

  const handleDrop = (idx: number) => {
    if (draggedIndex === null) return;
    const reordered = [...files];
    const [removed] = reordered.splice(draggedIndex, 1);
    reordered.splice(idx, 0, removed);
    setFiles(reordered);
    setDraggedIndex(null);
  };

  const removeFile = (idx: number) => {
    const updated = [...files];
    updated.splice(idx, 1);
    setFiles(updated);
    if (updated.length === 0) {
      setResultUrl(null);
    }
  };

  // Embed images (with canvas fallback for unsupported file types in pdf-lib like WebP)
  const embedImage = async (pdfDoc: PDFDocument, file: File) => {
    const arrayBuffer = await file.arrayBuffer();
    const type = file.type;
    const name = file.name.toLowerCase();

    if (type === "image/jpeg" || name.endsWith(".jpg") || name.endsWith(".jpeg")) {
      return await pdfDoc.embedJpg(arrayBuffer);
    }
    if (type === "image/png" || name.endsWith(".png")) {
      return await pdfDoc.embedPng(arrayBuffer);
    }

    // Canvas helper to convert WebP, GIF, SVG, BMP, etc. to PNG bytes
    return new Promise<any>((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject("No canvas context");
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(async (blob) => {
          if (!blob) return reject("Blob creation failed");
          const buf = await blob.arrayBuffer();
          const pngImg = await pdfDoc.embedPng(buf);
          resolve(pngImg);
          URL.revokeObjectURL(img.src);
        }, "image/png");
      };
      img.onerror = () => reject(`Failed to load image: ${file.name}`);
    });
  };

  const handleConvert = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setProgress(10);
    setResultUrl(null);

    try {
      const pdfDoc = await PDFDocument.create();
      const total = files.length;

      // Layout calculations
      let marginSize = 0;
      if (margin === "SMALL") marginSize = 20;
      if (margin === "LARGE") marginSize = 40;

      for (let i = 0; i < total; i++) {
        const file = files[i];
        const embeddedImg = await embedImage(pdfDoc, file);
        const { width: imgWidth, height: imgHeight } = embeddedImg;

        // Page sizes
        let pageWidth = 595.27; // A4 default
        let pageHeight = 841.89;

        if (pageSize === "LETTER") {
          pageWidth = 612;
          pageHeight = 792;
        } else if (pageSize === "FIT") {
          pageWidth = imgWidth + marginSize * 2;
          pageHeight = imgHeight + marginSize * 2;
        }

        // Apply orientation (if A4 or Letter)
        if (pageSize !== "FIT" && orientation === "LANDSCAPE") {
          const temp = pageWidth;
          pageWidth = pageHeight;
          pageHeight = temp;
        }

        // Create page
        const page = pdfDoc.addPage([pageWidth, pageHeight]);

        // Fit image inside content area
        const contentWidth = pageWidth - marginSize * 2;
        const contentHeight = pageHeight - marginSize * 2;

        const widthRatio = contentWidth / imgWidth;
        const heightRatio = contentHeight / imgHeight;
        const scale = Math.min(widthRatio, heightRatio);

        const drawWidth = imgWidth * scale;
        const drawHeight = imgHeight * scale;

        // Centering math (PDF coordinates are bottom-left origin)
        const x = marginSize + (contentWidth - drawWidth) / 2;
        const y = marginSize + (contentHeight - drawHeight) / 2;

        page.drawImage(embeddedImg, {
          x,
          y,
          width: drawWidth,
          height: drawHeight,
        });

        setProgress(Math.round(10 + ((i + 1) / total) * 80));
      }

      setProgress(95);
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error creating PDF from images:", err);
      alert("Failed to build PDF. Please check that your images are valid.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="JPG to PDF"
      description="Convert images (JPG, PNG, WebP, etc.) into a clean PDF document. Reorder pages and customize margins and orientation."
      category="convert"
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          <FileDropzone
            accept="image/*"
            acceptLabel="Images (JPG, PNG, WebP)"
            multiple={true}
            files={files}
            onFilesSelected={setFiles}
            onClear={() => {
              setFiles([]);
              setResultUrl(null);
            }}
            loading={loading}
          />

          {/* Reorderable Image Previews */}
          {files.length > 0 && (
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Drag to Reorder Pages
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 p-2 border border-slate-100 rounded-xl bg-slate-50/50 max-h-60 overflow-y-auto">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    draggable={!loading}
                    onDragStart={() => handleDragStart(idx)}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={() => handleDrop(idx)}
                    className={`group relative flex flex-col items-center rounded-lg border bg-white p-2 shadow-xs transition-all ${
                      draggedIndex === idx ? "opacity-30 border-teal-500" : "hover:border-teal-400"
                    } ${!loading ? "cursor-grab active:cursor-grabbing" : ""}`}
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded bg-slate-100 border border-slate-150 flex items-center justify-center">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-full object-cover"
                        onLoad={(e) => URL.revokeObjectURL((e.target as any).src)}
                      />
                    </div>
                    <div className="w-full mt-2 flex items-center justify-between text-[10px] font-bold text-slate-650 px-1">
                      <span className="truncate max-w-[60px] sm:max-w-[80px]">
                        {file.name}
                      </span>
                      <button
                        onClick={() => removeFile(idx)}
                        disabled={loading}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Layout Settings</h3>
        </div>

        {!files.length ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload images to customize the PDF output settings.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Page Size */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Page Size</label>
              <div className="grid grid-cols-3 gap-1">
                {(["A4", "LETTER", "FIT"] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => setPageSize(sz)}
                    className={`py-1.5 rounded-lg font-bold border transition-all ${
                      pageSize === sz
                        ? "border-teal-500 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    {sz === "FIT" ? "Fit Image" : sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Page Orientation */}
            {pageSize !== "FIT" && (
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Orientation</label>
                <div className="grid grid-cols-2 gap-1">
                  {(["PORTRAIT", "LANDSCAPE"] as const).map((ort) => (
                    <button
                      key={ort}
                      onClick={() => setOrientation(ort)}
                      className={`py-1.5 rounded-lg font-bold border transition-all ${
                        orientation === ort
                          ? "border-teal-500 bg-teal-50 text-teal-700"
                          : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                      }`}
                    >
                      {ort.toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Page Margin */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Margins</label>
              <div className="grid grid-cols-3 gap-1">
                {(["NONE", "SMALL", "LARGE"] as const).map((mrg) => (
                  <button
                    key={mrg}
                    onClick={() => setMargin(mrg)}
                    className={`py-1.5 rounded-lg font-bold border transition-all ${
                      margin === mrg
                        ? "border-teal-500 bg-teal-50 text-teal-700"
                        : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                    }`}
                  >
                    {mrg.toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleConvert}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <FileImage className="w-4 h-4" />
                  {loading ? "Building PDF..." : `Convert ${files.length} Image(s)`}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800">
                    PDF built successfully!
                  </div>
                  <a
                    href={resultUrl}
                    download="images_document.pdf"
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download PDF
                  </a>
                  <button
                    onClick={() => setResultUrl(null)}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Generate another
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Progress bar */}
        {loading && (
          <div className="space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-2 dark:bg-slate-200 overflow-hidden">
              <div
                className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-medium">
              <span>Embedding frames...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
