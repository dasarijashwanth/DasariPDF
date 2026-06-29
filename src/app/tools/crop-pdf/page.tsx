"use client";

import { useState, useEffect } from "react";
import { PDFDocument } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, renderPageToDataUrl } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Crop, Settings, CheckCircle2 } from "lucide-react";

export default function CropPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  // Crop settings (margins in percentage)
  const [cropLeft, setCropLeft] = useState(10);
  const [cropRight, setCropRight] = useState(10);
  const [cropTop, setCropTop] = useState(10);
  const [cropBottom, setCropBottom] = useState(10);
  const [applyAll, setApplyAll] = useState(true);

  const file = files[0] || null;

  // Load preview of the first page when file is selected
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      setResultUrl(null);
      return;
    }

    const loadPreview = async () => {
      setRendering(true);
      try {
        const pdfDoc = await getPdfDocument(file);
        // Render first page at medium scale for preview
        const url = await renderPageToDataUrl(pdfDoc, 1, 0.6);
        setPreviewUrl(url);
      } catch (err) {
        console.error("Error rendering PDF crop preview:", err);
      } finally {
        setRendering(false);
      }
    };

    loadPreview();
  }, [file]);

  const handleCrop = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(20);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer);
      const pages = pdfDoc.getPages();
      const count = pages.length;

      setProgress(50);
      const cropLimit = applyAll ? count : 1;

      for (let i = 0; i < cropLimit; i++) {
        const page = pages[i];
        const { width, height } = page.getSize();

        // Calculate crop bounds in PDF points (origin is bottom-left)
        const leftPoints = width * (cropLeft / 100);
        const bottomPoints = height * (cropBottom / 100);
        const croppedWidth = width * (1 - (cropLeft + cropRight) / 100);
        const croppedHeight = height * (1 - (cropTop + cropBottom) / 100);

        // Apply crop box parameters
        page.setCropBox(leftPoints, bottomPoints, croppedWidth, croppedHeight);
      }

      setProgress(85);
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error cropping PDF:", err);
      alert("Failed to crop PDF. Verify the file is not corrupted or password protected.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Crop PDF"
      description="Visually trim PDF page margins. Set custom cuts for Left, Right, Top, and Bottom borders. Apply to one or all pages."
      category="edit"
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
              setPreviewUrl(null);
              setResultUrl(null);
            }}
            loading={loading || rendering}
          />

          {rendering && (
            <div className="space-y-2 text-center py-6">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
              <p className="text-sm font-semibold text-slate-700">Loading page layout...</p>
            </div>
          )}

          {/* Cropper preview box */}
          {!rendering && previewUrl && (
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Visual Crop Area Preview (Page 1)
              </span>
              <div className="relative border border-slate-200 rounded-xl bg-slate-100 p-4 flex items-center justify-center overflow-hidden">
                <div className="relative max-w-full max-h-[400px]">
                  <img
                    src={previewUrl}
                    alt="First page preview"
                    className="max-h-[400px] object-contain border border-slate-150"
                  />
                  {/* Crop overlay box representation */}
                  <div
                    className="absolute border-2 border-teal-500 bg-teal-500/10 pointer-events-none transition-all duration-150"
                    style={{
                      left: `${cropLeft}%`,
                      right: `${cropRight}%`,
                      top: `${cropTop}%`,
                      bottom: `${cropBottom}%`,
                    }}
                  >
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-teal-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow-sm">
                      Crop Margin
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Crop Controls</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to adjust crop sliders.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Left Margin */}
            <div className="space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span>Left Cut</span>
                <span className="text-teal-600">{cropLeft}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                value={cropLeft}
                onChange={(e) => setCropLeft(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
            </div>

            {/* Right Margin */}
            <div className="space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span>Right Cut</span>
                <span className="text-teal-600">{cropRight}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                value={cropRight}
                onChange={(e) => setCropRight(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
            </div>

            {/* Top Margin */}
            <div className="space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span>Top Cut</span>
                <span className="text-teal-600">{cropTop}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                value={cropTop}
                onChange={(e) => setCropTop(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
            </div>

            {/* Bottom Margin */}
            <div className="space-y-1">
              <div className="flex justify-between font-bold text-slate-700">
                <span>Bottom Cut</span>
                <span className="text-teal-600">{cropBottom}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="45"
                value={cropBottom}
                onChange={(e) => setCropBottom(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
            </div>

            {/* Apply targets */}
            <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
              <input
                id="apply-all"
                type="checkbox"
                checked={applyAll}
                onChange={(e) => setApplyAll(e.target.checked)}
                className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500 cursor-pointer"
              />
              <label htmlFor="apply-all" className="font-medium text-slate-700 cursor-pointer select-none">
                Apply crop to all document pages
              </label>
            </div>

            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleCrop}
                  disabled={loading || rendering}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Crop className="w-4 h-4" />
                  {loading ? "Cropping PDF..." : "Crop PDF Document"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    Margins cropped successfully!
                  </div>
                  <a
                    href={resultUrl}
                    download={`cropped_${file.name}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Cropped PDF
                  </a>
                  <button
                    onClick={() => setResultUrl(null)}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Adjust crop margins
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Progress indicator */}
        {loading && (
          <div className="space-y-1.5">
            <div className="w-full bg-slate-100 rounded-full h-2 dark:bg-slate-200 overflow-hidden">
              <div
                className="bg-teal-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-medium">
              <span>Applying bounds...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
