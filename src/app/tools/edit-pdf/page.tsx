"use client";

import { useState, useEffect, useRef } from "react";
import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument, renderPageToDataUrl } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Edit3, Type, Edit, CheckCircle2, RefreshCw } from "lucide-react";

interface TextAnnotation {
  id: string;
  text: string;
  x: number; // percentage from left
  y: number; // percentage from top
  fontSize: number;
}

interface StrokePoint {
  x: number; // relative to canvas width
  y: number; // relative to canvas height
}

interface DrawingStroke {
  points: StrokePoint[];
  color: string;
  thickness: number;
}

export default function EditPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  // Editor states
  const [toolMode, setToolMode] = useState<"SELECT" | "DRAW" | "TEXT">("SELECT");
  const [textAnnotations, setTextAnnotations] = useState<TextAnnotation[]>([]);
  const [strokes, setStrokes] = useState<DrawingStroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<StrokePoint[]>([]);
  const [drawColor, setDrawColor] = useState("#ff0000"); // Default red pen
  const [brushSize, setBrushSize] = useState(3);
  
  // Dimensions
  const [pdfPageSize, setPdfPageSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });

  const file = files[0] || null;
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawingRef = useRef(false);

  // Load preview and document sizes when file is selected
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      setTextAnnotations([]);
      setStrokes([]);
      setResultUrl(null);
      return;
    }

    const loadPreview = async () => {
      setRendering(true);
      try {
        const pdfDoc = await getPdfDocument(file);
        
        // Render first page at scale 1.0 for high resolution edit base
        const page = await pdfDoc.getPage(1);
        const { width, height } = page.getViewport({ scale: 1.0 });
        setPdfPageSize({ width, height });

        const url = await renderPageToDataUrl(pdfDoc, 1, 1.0);
        setPreviewUrl(url);
      } catch (err) {
        console.error("Error rendering PDF edit preview:", err);
      } finally {
        setRendering(false);
      }
    };

    loadPreview();
  }, [file]);

  // Redraw drawing strokes onto overlay canvas
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw all completed strokes
    strokes.forEach((stroke) => {
      if (stroke.points.length < 2) return;
      ctx.beginPath();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.thickness;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const start = stroke.points[0];
      ctx.moveTo(start.x * canvas.width, start.y * canvas.height);

      for (let i = 1; i < stroke.points.length; i++) {
        const p = stroke.points[i];
        ctx.lineTo(p.x * canvas.width, p.y * canvas.height);
      }
      ctx.stroke();
    });

    // Draw current active stroke
    if (currentStroke.length >= 2) {
      ctx.beginPath();
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.moveTo(currentStroke[0].x * canvas.width, currentStroke[0].y * canvas.height);
      for (let i = 1; i < currentStroke.length; i++) {
        const p = currentStroke[i];
        ctx.lineTo(p.x * canvas.width, p.y * canvas.height);
      }
      ctx.stroke();
    }
  }, [strokes, currentStroke, drawColor, brushSize]);

  // Draw handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (toolMode !== "DRAW") return;
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    
    isDrawingRef.current = true;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    
    setCurrentStroke([{ x, y }]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || toolMode !== "DRAW") return;
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    setCurrentStroke((prev) => [...prev, { x, y }]);
  };

  const handleMouseUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (currentStroke.length >= 2) {
      setStrokes((prev) => [
        ...prev,
        {
          points: currentStroke,
          color: drawColor,
          thickness: brushSize,
        },
      ]);
    }
    setCurrentStroke([]);
    setResultUrl(null);
  };

  // Add text box
  const addTextBox = () => {
    const newAnnot: TextAnnotation = {
      id: `text-${Date.now()}`,
      text: "Double click to edit",
      x: 35, // centerish
      y: 40,
      fontSize: 14,
    };
    setTextAnnotations((prev) => [...prev, newAnnot]);
    setToolMode("SELECT");
    setResultUrl(null);
  };

  const handleTextChange = (id: string, newText: string) => {
    setTextAnnotations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, text: newText } : a))
    );
    setResultUrl(null);
  };

  const deleteAnnotation = (id: string) => {
    setTextAnnotations((prev) => prev.filter((a) => a.id !== id));
    setResultUrl(null);
  };

  // Convert Hex Color to RGB components
  const hexToRgbComponents = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    return { r, g, b };
  };

  // Flatten and save annotated PDF
  const handleSave = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(20);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer);
      const pages = pdfDoc.getPages();
      const page = pages[0]; // Annotate page 1 for this toolkit scope
      const { width: pageW, height: pageH } = page.getSize();

      setProgress(50);

      // Draw annotations (Text)
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const parsedColor = hexToRgbComponents(drawColor);

      for (const annot of textAnnotations) {
        // Convert percentage positions to PDF coordinates (PDF origin is bottom-left)
        const pdfX = (annot.x / 100) * pageW;
        // Text drawing coordinate y represents the baseline of the first line of text
        const pdfY = pageH - ((annot.y / 100) * pageH) - (annot.fontSize);

        page.drawText(annot.text, {
          x: pdfX,
          y: pdfY,
          size: annot.fontSize,
          font,
          color: rgb(0, 0, 0), // Black body text
        });
      }

      setProgress(75);

      // Draw strokes (Freehand)
      for (const stroke of strokes) {
        const strokeColor = hexToRgbComponents(stroke.color);
        for (let i = 0; i < stroke.points.length - 1; i++) {
          const p1 = stroke.points[i];
          const p2 = stroke.points[i + 1];

          // Map canvas percentage to PDF point coordinates
          const x1 = p1.x * pageW;
          const y1 = pageH - (p1.y * pageH);
          const x2 = p2.x * pageW;
          const y2 = pageH - (p2.y * pageH);

          page.drawLine({
            start: { x: x1, y: y1 },
            end: { x: x2, y: y2 },
            thickness: stroke.thickness,
            color: rgb(strokeColor.r, strokeColor.g, strokeColor.b),
            opacity: 1.0,
          });
        }
      }

      setProgress(90);
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error compiling edits:", err);
      alert("Failed to compile annotations. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Edit PDF"
      description="Add freehand drawings and custom text annotations directly onto your PDF pages client-side, then flatten and save."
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
              setStrokes([]);
              setTextAnnotations([]);
              setResultUrl(null);
            }}
            loading={loading || rendering}
          />

          {rendering && (
            <div className="space-y-2 text-center py-6">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
              <p className="text-sm font-semibold text-slate-700">Loading page editor...</p>
            </div>
          )}

          {/* Interactive Workspace Area */}
          {!rendering && previewUrl && (
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="flex gap-2 p-2 border border-slate-200 rounded-xl bg-slate-50 items-center text-xs">
                <button
                  onClick={() => setToolMode("SELECT")}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                    toolMode === "SELECT" ? "bg-teal-600 text-white shadow-sm" : "hover:bg-slate-200 text-slate-650"
                  }`}
                >
                  <Type className="w-3.5 h-3.5" />
                  Text Mode
                </button>
                <button
                  onClick={() => setToolMode("DRAW")}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 transition-all ${
                    toolMode === "DRAW" ? "bg-teal-600 text-white shadow-sm" : "hover:bg-slate-200 text-slate-650"
                  }`}
                >
                  <Edit className="w-3.5 h-3.5" />
                  Pen Mode
                </button>

                <div className="h-4 w-px bg-slate-350 mx-1"></div>

                {toolMode === "DRAW" && (
                  <div className="flex items-center gap-2">
                    <label className="font-semibold text-slate-500">Color:</label>
                    <input
                      type="color"
                      value={drawColor}
                      onChange={(e) => setDrawColor(e.target.value)}
                      className="w-6 h-6 border-0 p-0 rounded-lg cursor-pointer overflow-hidden"
                    />
                    <label className="font-semibold text-slate-500">Size:</label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-16 accent-teal-600 cursor-pointer"
                    />
                  </div>
                )}
                
                <button
                  onClick={() => {
                    setStrokes([]);
                    setTextAnnotations([]);
                    setResultUrl(null);
                  }}
                  className="ml-auto text-xs font-semibold text-red-500 hover:underline"
                >
                  Clear Canvas
                </button>
              </div>

              {/* PDF & Drawings container */}
              <div
                ref={containerRef}
                className="relative border border-slate-200 rounded-xl bg-slate-100 p-4 flex items-center justify-center overflow-x-auto overflow-y-hidden"
              >
                <div className="relative shadow-lg border border-slate-200" style={{ width: pdfPageSize.width || 400, height: pdfPageSize.height || 550 }}>
                  {/* Background PDF page rendering */}
                  <img
                    src={previewUrl}
                    alt="Page preview"
                    className="absolute inset-0 w-full h-full object-contain select-none pointer-events-none"
                  />

                  {/* Drawings Overlay Canvas */}
                  <canvas
                    ref={overlayCanvasRef}
                    width={pdfPageSize.width || 400}
                    height={pdfPageSize.height || 550}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    className={`absolute inset-0 w-full h-full ${
                      toolMode === "DRAW" ? "cursor-crosshair" : "pointer-events-none"
                    }`}
                  />

                  {/* HTML Text Overlay fields */}
                  {textAnnotations.map((annot) => (
                    <div
                      key={annot.id}
                      className="absolute p-1 bg-white/95 border border-dashed border-slate-350 rounded shadow-sm text-xs flex gap-1 items-center"
                      style={{
                        left: `${annot.x}%`,
                        top: `${annot.y}%`,
                      }}
                    >
                      <input
                        type="text"
                        value={annot.text}
                        onChange={(e) => handleTextChange(annot.id, e.target.value)}
                        className="bg-transparent border-0 outline-none p-0.5 text-slate-800 focus:ring-0 w-32"
                      />
                      <button
                        onClick={() => deleteAnnotation(annot.id)}
                        className="text-slate-400 hover:text-red-500 font-bold px-1"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <h3 className="text-base font-bold text-slate-900">Editor Controls</h3>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to begin editor sessions.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <button
              onClick={addTextBox}
              disabled={loading}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2.5 font-bold text-slate-750 hover:border-teal-500 hover:text-teal-600 transition-all"
            >
              <Type className="w-4 h-4 text-teal-600" />
              Add Text Box Overlay
            </button>

            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Text blocks:</span>
                <span className="font-bold text-slate-800">{textAnnotations.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Pen drawings:</span>
                <span className="font-bold text-slate-800">{strokes.length} strokes</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleSave}
                  disabled={loading || rendering || (strokes.length === 0 && textAnnotations.length === 0)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Edit3 className="w-4 h-4" />
                  {loading ? "Compiling..." : "Flatten & Save PDF"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    PDF flattened successfully!
                  </div>
                  <a
                    href={resultUrl}
                    download={`edited_${file.name}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Edited PDF
                  </a>
                  <button
                    onClick={() => setResultUrl(null)}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Modify editor canvas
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
              <span>Rendering vectors...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
