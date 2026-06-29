"use client";

import { useState, useEffect } from "react";
import { PDFDocument, degrees } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, renderPageToDataUrl } from "@/utils/pdfRender";
import { Play, ArrowDown, RotateCw, RotateCcw, RefreshCw } from "lucide-react";

export default function RotatePdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [pageRotations, setPageRotations] = useState<number[]>([]); // Array of degrees (0, 90, 180, 270)
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const file = files[0] || null;

  // Load and render thumbnails when file is selected
  useEffect(() => {
    if (!file) {
      setThumbnails([]);
      setPageRotations([]);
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
        const rotations: number[] = [];

        for (let i = 1; i <= count; i++) {
          const url = await renderPageToDataUrl(pdfDoc, i, 0.25);
          urls.push(url);
          
          // Get original metadata rotation if possible
          const page = await pdfDoc.getPage(i);
          // pdfjs-dist rotation is page.rotate (in degrees)
          rotations.push(page.rotate || 0);

          setProgress(Math.round(10 + (i / count) * 80));
        }

        setThumbnails(urls);
        setPageRotations(rotations);
      } catch (err) {
        console.error("Error generating page thumbnails:", err);
        alert("Failed to render PDF page previews. You can still rotate the document, but page previews might not render.");
      } finally {
        setRendering(false);
        setProgress(0);
      }
    };

    loadThumbnails();
  }, [file]);

  const rotatePage = (index: number, direction: "cw" | "ccw") => {
    const updated = [...pageRotations];
    const shift = direction === "cw" ? 90 : 270;
    updated[index] = (updated[index] + shift) % 360;
    setPageRotations(updated);
    setResultUrl(null);
  };

  const rotateAll = (angle: number) => {
    const updated = pageRotations.map((r) => (r + angle) % 360);
    setPageRotations(updated);
    setResultUrl(null);
  };

  const handleRotateSave = async () => {
    if (!file || pageRotations.length === 0) return;
    setLoading(true);
    setProgress(30);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const originalPdf = await PDFDocument.load(buffer);
      
      setProgress(60);
      const totalPages = pageRotations.length;
      const pages = originalPdf.getPages();

      for (let i = 0; i < totalPages; i++) {
        const rot = pageRotations[i];
        pages[i].setRotation(degrees(rot));
      }

      setProgress(85);
      const rotatedBytes = await originalPdf.save();
      const blob = new Blob([rotatedBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error setting PDF rotations:", err);
      alert("Failed to rotate PDF. Please check the file and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Rotate PDF"
      description="Rotate individual pages or all pages of your PDF document. Save and download the rotated document instantly."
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
                  Rotate individual pages
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => rotateAll(90)}
                    disabled={loading}
                    className="text-xs font-semibold text-teal-600 hover:text-teal-700 transition-colors flex items-center gap-1"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Rotate All CW
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6 max-h-[500px] overflow-y-auto p-2 border border-slate-100 rounded-xl bg-slate-50/50">
                {thumbnails.map((url, idx) => {
                  const pageNum = idx + 1;
                  const currentRot = pageRotations[idx] || 0;

                  return (
                    <div
                      key={idx}
                      className="group flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-all hover:border-teal-400 hover:shadow-md"
                    >
                      {/* Page thumbnail with CSS rotation */}
                      <div className="relative aspect-[3/4] w-full overflow-hidden rounded bg-slate-100 border border-slate-150 flex items-center justify-center p-1">
                        <img
                          src={url}
                          alt={`Page ${pageNum}`}
                          className="max-w-full max-h-full object-contain transition-transform duration-200"
                          style={{ transform: `rotate(${currentRot}deg)` }}
                        />
                      </div>

                      {/* Controls bar */}
                      <div className="w-full mt-3 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-750">
                          Page {pageNum} ({currentRot}°)
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => rotatePage(idx, "ccw")}
                            disabled={loading}
                            className="rounded bg-slate-100 p-1 text-slate-650 hover:bg-teal-50 hover:text-teal-600 transition-all"
                            title="Rotate Left 90°"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => rotatePage(idx, "cw")}
                            disabled={loading}
                            className="rounded bg-slate-100 p-1 text-slate-650 hover:bg-teal-50 hover:text-teal-600 transition-all"
                            title="Rotate Right 90°"
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
        <h3 className="text-base font-bold text-slate-900">Rotation Options</h3>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to select rotations.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => rotateAll(90)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-bold text-slate-750 hover:border-teal-500 hover:text-teal-600 transition-all"
              >
                <RotateCw className="w-4 h-4 text-teal-600" />
                Rotate 90° CW
              </button>
              <button
                onClick={() => rotateAll(180)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 text-xs font-bold text-slate-750 hover:border-teal-500 hover:text-teal-600 transition-all"
              >
                <RefreshCw className="w-4 h-4 text-teal-600" />
                Rotate 180°
              </button>
            </div>

            {!resultUrl ? (
              <button
                onClick={handleRotateSave}
                disabled={loading || rendering || pageRotations.length === 0}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01] disabled:opacity-50 disabled:pointer-events-none"
              >
                <Play className="w-4 h-4 fill-white" />
                {loading ? `Rotating... (${progress}%)` : "Apply Rotations"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50 p-4 border border-teal-200 text-center text-xs text-teal-800 font-semibold">
                  PDF rotated successfully!
                </div>
                <a
                  href={resultUrl}
                  download={`rotated_${file.name}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01]"
                >
                  <ArrowDown className="w-4 h-4" />
                  Download Rotated PDF
                </a>
                <button
                  onClick={() => setResultUrl(null)}
                  className="w-full text-xs font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                >
                  Rotate again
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
              <span>Writing rotation attributes...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
