"use client";

import { useState } from "react";
import { PDFDocument } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Shrink, Settings, CheckCircle2 } from "lucide-react";

export default function CompressPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [originalSize, setOriginalSize] = useState(0);
  const [compressedSize, setCompressedSize] = useState(0);

  // Settings
  const [level, setLevel] = useState<"LOW" | "RECOMMENDED" | "EXTREME">("RECOMMENDED");

  const file = files[0] || null;

  const handleCompress = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(5);
    setProgressText("Initializing optimizer...");
    setResultUrl(null);
    setOriginalSize(file.size);

    try {
      const pdfDoc = await getPdfDocument(file);
      const count = pdfDoc.numPages;
      const newPdf = await PDFDocument.create();

      // Configure compression ratios
      let scale = 1.0;
      let quality = 0.65;

      if (level === "LOW") {
        scale = 1.2;
        quality = 0.8;
      } else if (level === "EXTREME") {
        scale = 0.75;
        quality = 0.4;
      }

      setProgress(10);
      setProgressText(`Optimizing 0 of ${count} pages...`);

      for (let i = 1; i <= count; i++) {
        setProgressText(`Rasterizing page ${i} of ${count}...`);
        
        // Render PDF page to canvas
        const page = await pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale });
        
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas rendering context failed");
        
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        
        // Extract low-quality JPEG bytes
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        const base64Data = dataUrl.split(",")[1];
        const arrayBuffer = Uint8Array.from(atob(base64Data), (c) => c.charCodeAt(0)).buffer;

        // Add page to new PDF matching image sizes
        const embeddedImg = await newPdf.embedJpg(arrayBuffer);
        const newPage = newPdf.addPage([embeddedImg.width, embeddedImg.height]);
        newPage.drawImage(embeddedImg, {
          x: 0,
          y: 0,
          width: embeddedImg.width,
          height: embeddedImg.height,
        });

        setProgress(Math.round(10 + (i / count) * 80));
      }

      setProgressText("Packaging compressed PDF...");
      setProgress(95);

      const compressedBytes = await newPdf.save();
      const blob = new Blob([compressedBytes as any], { type: "application/pdf" });
      setCompressedSize(blob.size);
      
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
      setProgressText("Optimization complete!");
    } catch (err) {
      console.error("Error compressing PDF:", err);
      alert("Failed to compress PDF. Please verify the file is valid.");
    } finally {
      setLoading(false);
    }
  };

  const getSavingsPercentage = () => {
    if (originalSize === 0) return 0;
    const diff = originalSize - compressedSize;
    const pct = (diff / originalSize) * 100;
    return pct > 0 ? pct.toFixed(1) : "0";
  };

  return (
    <ToolPageLayout
      title="Compress PDF"
      description="Reduce the file size of your PDF document client-side. Choose from various compression levels optimized for web sharing."
      category="optimize"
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
              setCompressedSize(0);
            }}
            loading={loading}
          />
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Compression Level</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to select compression options.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Compression level buttons */}
            <div className="space-y-2">
              {(["LOW", "RECOMMENDED", "EXTREME"] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLevel(lvl)}
                  disabled={loading}
                  className={`w-full flex items-center justify-between p-3.5 rounded-xl border font-semibold transition-all ${
                    level === lvl
                      ? "border-teal-600 bg-teal-50/50 text-teal-900 shadow-xs"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <span className="capitalize">{lvl.toLowerCase()} Compression</span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {lvl === "LOW" && "High quality"}
                    {lvl === "RECOMMENDED" && "Good quality, smaller size"}
                    {lvl === "EXTREME" && "Lowest quality, smallest size"}
                  </span>
                </button>
              ))}
            </div>

            {/* Actions */}
            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleCompress}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Play className="w-4 h-4" />
                  {loading ? "Compressing PDF..." : "Compress PDF"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-teal-800 space-y-2">
                    <div className="font-semibold flex items-center justify-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-teal-600" />
                      Compression finished!
                    </div>
                    <div className="text-[10px] text-slate-500 border-t border-teal-100 pt-2 space-y-1">
                      <div className="flex justify-between">
                        <span>Original size:</span>
                        <span className="font-bold">{(originalSize / (1024 * 1024)).toFixed(2)} MB</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Optimized size:</span>
                        <span className="font-bold">{(compressedSize / (1024 * 1024)).toFixed(2)} MB</span>
                      </div>
                      <div className="flex justify-between text-xs font-extrabold text-emerald-700 pt-1 border-t border-teal-200/30">
                        <span>Estimated savings:</span>
                        <span>{getSavingsPercentage()}%</span>
                      </div>
                    </div>
                  </div>
                  <a
                    href={resultUrl}
                    download={`compressed_${file.name}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Compressed PDF
                  </a>
                  <button
                    onClick={() => setResultUrl(null)}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Compress again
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
