"use client";

import { useState, useEffect, useRef } from "react";
import { PDFDocument } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Eye, ShieldAlert, CheckCircle2, RefreshCw, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";

interface RedactionBox {
  id: string;
  x: number;      // left percentage (0 to 1)
  y: number;      // top percentage (0 to 1)
  width: number;  // width percentage (0 to 1)
  height: number; // height percentage (0 to 1)
}

// Maps pageIndex (0-based) to list of redaction boxes
type RedactionState = Record<number, RedactionBox[]>;

export default function RedactPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  // PDF Document details
  const [totalPages, setTotalPages] = useState(0);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [pdfPageSize, setPdfPageSize] = useState({ width: 0, height: 0 });
  const [pagePreviewUrl, setPagePreviewUrl] = useState<string | null>(null);

  // Redaction boxes state
  const [redactions, setRedactions] = useState<RedactionState>({});
  const [activeRect, setActiveRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const file = files[0] || null;
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const startPosRef = useRef({ x: 0, y: 0 });

  // Load PDF and Page 1 preview
  useEffect(() => {
    if (!file) {
      setTotalPages(0);
      setCurrentPageIndex(0);
      setPagePreviewUrl(null);
      setRedactions({});
      setResultUrl(null);
      return;
    }

    const loadPdfDetails = async () => {
      setRendering(true);
      setProgressText("Loading PDF pages...");
      try {
        const pdfDoc = await getPdfDocument(file);
        setTotalPages(pdfDoc.numPages);
        await loadPagePreview(pdfDoc, 0);
      } catch (err) {
        console.error("Error loading PDF details:", err);
        alert("Failed to load PDF file.");
      } finally {
        setRendering(false);
      }
    };

    loadPdfDetails();
  }, [file]);

  // Load preview for a specific page index
  const loadPagePreview = async (pdfDoc: any, pageIndex: number) => {
    setRendering(true);
    try {
      const page = await pdfDoc.getPage(pageIndex + 1);
      const viewport = page.getViewport({ scale: 1.0 });
      setPdfPageSize({ width: viewport.width, height: viewport.height });

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas context creation failed");

      canvas.width = viewport.width;
      canvas.height = viewport.height;

      await page.render({ canvasContext: context, viewport, canvas }).promise;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      setPagePreviewUrl(dataUrl);
    } catch (err) {
      console.error("Error loading page preview:", err);
    } finally {
      setRendering(false);
    }
  };

  // Switch page index
  const handlePageChange = async (newIdx: number) => {
    if (newIdx < 0 || newIdx >= totalPages) return;
    setCurrentPageIndex(newIdx);
    try {
      const pdfDoc = await getPdfDocument(file);
      await loadPagePreview(pdfDoc, newIdx);
    } catch (err) {
      console.error("Error changing page:", err);
    }
  };

  // Draw redaction rectangle overlay
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw saved redactions for current page
    const pageRedactions = redactions[currentPageIndex] || [];
    ctx.fillStyle = "rgba(0, 0, 0, 0.92)"; // Dark solid redaction mask
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 1;

    pageRedactions.forEach((box) => {
      ctx.fillRect(
        box.x * canvas.width,
        box.y * canvas.height,
        box.width * canvas.width,
        box.height * canvas.height
      );
      ctx.strokeRect(
        box.x * canvas.width,
        box.y * canvas.height,
        box.width * canvas.width,
        box.height * canvas.height
      );
    });

    // Draw active rectangle
    if (activeRect) {
      ctx.fillStyle = "rgba(239, 68, 68, 0.4)"; // Red translucent preview
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 1.5;
      ctx.fillRect(activeRect.x, activeRect.y, activeRect.w, activeRect.h);
      ctx.strokeRect(activeRect.x, activeRect.y, activeRect.w, activeRect.h);
    }
  }, [redactions, currentPageIndex, activeRect]);

  // Canvas Mouse events
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    isDrawingRef.current = true;
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    startPosRef.current = { x: clientX, y: clientY };
    setActiveRect({ x: clientX, y: clientY, w: 0, h: 0 });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeRect) return;
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;

    const w = clientX - startPosRef.current.x;
    const h = clientY - startPosRef.current.y;

    setActiveRect({
      x: w < 0 ? clientX : startPosRef.current.x,
      y: h < 0 ? clientY : startPosRef.current.y,
      w: Math.abs(w),
      h: Math.abs(h),
    });
  };

  const handleMouseUp = () => {
    if (!isDrawingRef.current || !activeRect) return;
    isDrawingRef.current = false;

    // Only save if it has a non-trivial size (e.g. > 5px width/height)
    if (activeRect.w > 5 && activeRect.h > 5) {
      const canvas = overlayCanvasRef.current;
      if (canvas) {
        const newBox: RedactionBox = {
          id: `redact-${Date.now()}`,
          x: activeRect.x / canvas.width,
          y: activeRect.y / canvas.height,
          width: activeRect.w / canvas.width,
          height: activeRect.h / canvas.height,
        };

        setRedactions((prev) => ({
          ...prev,
          [currentPageIndex]: [...(prev[currentPageIndex] || []), newBox],
        }));
      }
    }

    setActiveRect(null);
    setResultUrl(null);
  };

  const deleteRedactionBox = (boxId: string) => {
    setRedactions((prev) => {
      const currentList = prev[currentPageIndex] || [];
      return {
        ...prev,
        [currentPageIndex]: currentList.filter((b) => b.id !== boxId),
      };
    });
    setResultUrl(null);
  };

  const clearAllPageRedactions = () => {
    setRedactions((prev) => ({
      ...prev,
      [currentPageIndex]: [],
    }));
    setResultUrl(null);
  };

  // Compile Redacted PDF Client-Side
  const handleExport = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(5);
    setProgressText("Initializing PDF compiler...");
    setResultUrl(null);

    try {
      const pdfDoc = await getPdfDocument(file);
      const originalBytes = await file.arrayBuffer();
      const originalPdf = await PDFDocument.load(originalBytes);
      const outputPdf = await PDFDocument.create();

      const total = originalPdf.getPageCount();

      for (let i = 0; i < total; i++) {
        setProgressText(`Processing page ${i + 1} of ${total}...`);
        setProgress(Math.round(5 + (i / total) * 90));

        const pageBoxes = redactions[i] || [];

        if (pageBoxes.length > 0) {
          // RASTERIZE PAGE: Paint solid black overlay boxes and convert to image
          const page = await pdfDoc.getPage(i + 1);
          // Render at 1.5x resolution for clean print quality
          const viewport = page.getViewport({ scale: 1.5 });

          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Could not create 2D canvas context");

          canvas.width = viewport.width;
          canvas.height = viewport.height;

          // Render underlying PDF
          await page.render({ canvasContext: context, viewport, canvas }).promise;

          // Paint solid black boxes
          context.fillStyle = "#000000";
          context.strokeStyle = "#000000";
          pageBoxes.forEach((box) => {
            context.fillRect(
              box.x * canvas.width,
              box.y * canvas.height,
              box.width * canvas.width,
              box.height * canvas.height
            );
          });

          // Convert canvas to image bytes (JPEG)
          const imgDataUrl = canvas.toDataURL("image/jpeg", 0.9);
          const base64Data = imgDataUrl.split(",")[1];
          const arrayBuffer = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0)).buffer;

          // Embed flattened image as a new page, replacing vector page
          const embeddedImg = await outputPdf.embedJpg(arrayBuffer);
          const newPage = outputPdf.addPage([embeddedImg.width, embeddedImg.height]);
          newPage.drawImage(embeddedImg, {
            x: 0,
            y: 0,
            width: embeddedImg.width,
            height: embeddedImg.height,
          });
        } else {
          // COPY PAGE DIRECTLY: Page has no redactions, keep it vector and sharp
          const [copiedPage] = await outputPdf.copyPages(originalPdf, [i]);
          outputPdf.addPage(copiedPage);
        }
      }

      setProgressText("Packaging flattened PDF...");
      setProgress(95);

      const finalBytes = await outputPdf.save();
      const blob = new Blob([finalBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);

      setProgress(100);
      setProgressText("Redaction complete!");
    } catch (err) {
      console.error("Redaction compilation error:", err);
      alert("Failed to redact and save PDF. Verify the document is not corrupted.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Redact PDF"
      description="Select and permanently black out sensitive information (text or images) client-side. The underlying characters are completely removed from the file."
      category="security"
      loading={loading}
      progress={progress}
      progressText={progressText}
      success={!!resultUrl}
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

          {rendering && !pagePreviewUrl && (
            <div className="space-y-2 text-center py-6">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
              <p className="text-sm font-semibold text-slate-700">Loading document pages...</p>
            </div>
          )}

          {/* Interactive Redactor canvas container */}
          {!rendering && pagePreviewUrl && (
            <div className="space-y-4">
              {/* Pagination toolbar */}
              <div className="flex justify-between items-center bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPageIndex - 1)}
                    disabled={currentPageIndex === 0}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-semibold text-slate-700">
                    Page {currentPageIndex + 1} of {totalPages}
                  </span>
                  <button
                    onClick={() => handlePageChange(currentPageIndex + 1)}
                    disabled={currentPageIndex === totalPages - 1}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={clearAllPageRedactions}
                  disabled={(redactions[currentPageIndex] || []).length === 0}
                  className="font-bold text-red-500 hover:underline disabled:opacity-55"
                >
                  Clear Page Redactions
                </button>
              </div>

              {/* Renders image page with overlay canvas */}
              <div className="relative border border-slate-200 rounded-xl bg-slate-100 p-4 flex items-center justify-center overflow-auto max-h-[500px]">
                <div
                  className="relative shadow-lg border border-slate-200 bg-white select-none"
                  style={{ width: pdfPageSize.width || 400, height: pdfPageSize.height || 550 }}
                >
                  {/* Page JPEG preview */}
                  <img
                    src={pagePreviewUrl}
                    alt={`Page ${currentPageIndex + 1}`}
                    className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
                  />

                  {/* Redaction editor canvas */}
                  <canvas
                    ref={overlayCanvasRef}
                    width={pdfPageSize.width || 400}
                    height={pdfPageSize.height || 550}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    className="absolute inset-0 w-full h-full cursor-crosshair"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Eye className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Redactions Grid</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to begin drawing redactions.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* List of active redaction boxes on current page */}
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2.5">
              <span className="font-bold text-slate-700 block mb-1">
                Page {currentPageIndex + 1} Redaction Masks
              </span>
              
              {(redactions[currentPageIndex] || []).length === 0 ? (
                <p className="text-slate-450 italic text-center py-2">
                  Click and drag on the document page to cover sensitive text/images with black boxes.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
                  {(redactions[currentPageIndex] || []).map((box, idx) => (
                    <div
                      key={box.id}
                      className="flex justify-between items-center p-2 rounded-lg bg-white border border-slate-200 text-[10px]"
                    >
                      <span className="font-medium text-slate-700">
                        Mask #{idx + 1} (x: {Math.round(box.x * 100)}%, y: {Math.round(box.y * 100)}%)
                      </span>
                      <button
                        onClick={() => deleteRedactionBox(box.id)}
                        className="text-red-500 hover:text-red-700 font-bold"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Warning banner */}
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 flex gap-2.5 text-indigo-800 leading-normal">
              <ShieldAlert className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Permanent Redaction:</span>
                <p className="text-[10px] mt-0.5 text-indigo-700">
                  Redacted pages are rasterized to flat images. Text inside the black blocks cannot be highlighted or extracted, and other text on those pages also becomes non-selectable.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleExport}
                  disabled={loading || Object.keys(redactions).every((k) => (redactions[Number(k)] || []).length === 0)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  {loading ? "Flattening & Processing..." : "Redact & Save PDF"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    Document redacted successfully!
                  </div>
                  <a
                    href={resultUrl}
                    download={`redacted_${file.name}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Redacted PDF
                  </a>
                  <button
                    onClick={() => {
                      setResultUrl(null);
                    }}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Adjust redaction layout
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
