"use client";

import { useState } from "react";
import JSZip from "jszip";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Image as ImageIcon, CheckCircle2 } from "lucide-react";

export default function PdfToJpg() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const file = files[0] || null;

  const handleConvert = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(5);
    setProgressText("Initializing PDF engine...");
    setResultBlob(null);

    try {
      const pdfDoc = await getPdfDocument(file);
      const count = pdfDoc.numPages;
      const zip = new JSZip();
      
      setProgressText(`Processing 0 of ${count} pages...`);
      setProgress(10);

      for (let i = 1; i <= count; i++) {
        setProgressText(`Rendering page ${i} of ${count}...`);
        
        // Render page at a high quality (1.5x scale)
        const page = await pdfDoc.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Canvas context initialization failed");
        
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        
        // Convert canvas to base64 jpeg
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
        const base64Data = dataUrl.split(",")[1];
        
        // Add to ZIP
        zip.file(`page_${i}.jpg`, base64Data, { base64: true });
        
        setProgress(Math.round(10 + (i / count) * 80));
      }

      setProgressText("Compressing into ZIP archive...");
      setProgress(92);
      
      const zipBlob = await zip.generateAsync({ type: "blob" });
      setResultBlob(zipBlob);
      setProgress(100);
      setProgressText("Conversion complete!");
    } catch (err) {
      console.error("Error converting PDF to JPG:", err);
      alert("Failed to convert PDF to JPG. Please check the file and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resultBlob || !file) return;
    const baseName = file.name.replace(/\.[^/.]+$/, "");
    downloadFile(resultBlob, `${baseName}_images.zip`, "application/zip");
  };

  return (
    <ToolPageLayout
      title="PDF to JPG"
      description="Convert every PDF page into a high-quality JPG image. Download all rendered images as a single ZIP archive instantly."
      category="convert"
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
              setResultBlob(null);
            }}
            loading={loading}
          />
        </div>
      }
    >
      <div className="space-y-6">
        <h3 className="text-base font-bold text-slate-900">Conversion Settings</h3>
        
        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to begin converting to JPG.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">File name:</span>
                <span className="font-bold text-slate-800 break-all">{file.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Format:</span>
                <span className="font-bold text-teal-650">JPG (ZIP bundle)</span>
              </div>
            </div>

            {!resultBlob ? (
              <button
                onClick={handleConvert}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01] disabled:opacity-50 disabled:pointer-events-none"
              >
                <ImageIcon className="w-4 h-4" />
                {loading ? "Converting PDF..." : "Convert PDF to JPG"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50 p-4 border border-teal-200 text-center text-xs text-teal-800 font-semibold flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  ZIP created successfully!
                </div>
                <button
                  onClick={handleDownload}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 shadow-md transition-all hover:scale-[1.01]"
                >
                  <ArrowDown className="w-4 h-4" />
                  Download Images ZIP
                </button>
                <button
                  onClick={() => setResultBlob(null)}
                  className="w-full text-xs font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                >
                  Convert again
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
              <span>{progressText}</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
