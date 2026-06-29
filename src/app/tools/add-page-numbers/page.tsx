"use client";

import { useState } from "react";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Binary, Settings, CheckCircle2 } from "lucide-react";

export default function AddPageNumbers() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  // Settings
  const [format, setFormat] = useState<"SIMPLE" | "PAGE_X" | "PAGE_X_OF_Y" | "SLASH">("PAGE_X");
  const [position, setPosition] = useState<"BOTTOM_CENTER" | "BOTTOM_LEFT" | "BOTTOM_RIGHT" | "TOP_CENTER" | "TOP_LEFT" | "TOP_RIGHT">("BOTTOM_CENTER");
  const [startNum, setStartNum] = useState(1);
  const [fontSize, setFontSize] = useState(10);
  const [color, setColor] = useState("#000000"); // Black default
  const [skipFirstPage, setSkipFirstPage] = useState(true);

  const file = files[0] || null;

  const hexToRgb = (hex: string) => {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (_, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result
      ? {
          r: parseInt(result[1], 16) / 255,
          g: parseInt(result[2], 16) / 255,
          b: parseInt(result[3], 16) / 255,
        }
      : { r: 0, g: 0, b: 0 };
  };

  const handleApply = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(20);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer);
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const pages = pdfDoc.getPages();
      const totalPages = pages.length;

      setProgress(50);
      const parsedColor = hexToRgb(color);

      for (let i = 0; i < totalPages; i++) {
        // Skip first page if option checked (highly common for report cover pages!)
        if (i === 0 && skipFirstPage) continue;

        const page = pages[i];
        const { width: pageWidth, height: pageHeight } = page.getSize();
        
        // Calculate page index display
        const displayPageNum = startNum + (skipFirstPage ? i - 1 : i);
        
        // Format text string
        let text = String(displayPageNum);
        if (format === "PAGE_X") {
          text = `Page ${displayPageNum}`;
        } else if (format === "PAGE_X_OF_Y") {
          const totalCount = skipFirstPage ? totalPages - 1 : totalPages;
          text = `Page ${displayPageNum} of ${totalCount}`;
        } else if (format === "SLASH") {
          const totalCount = skipFirstPage ? totalPages - 1 : totalPages;
          text = `${displayPageNum}/${totalCount}`;
        }

        const textWidth = font.widthOfTextAtSize(text, fontSize);
        const textHeight = font.sizeAtHeight(fontSize);

        // Alignment coordinate offsets
        let x = pageWidth / 2 - textWidth / 2; // Default center
        let y = 30; // Default bottom margin

        // Position alignment
        if (position === "BOTTOM_LEFT") {
          x = 40;
        } else if (position === "BOTTOM_RIGHT") {
          x = pageWidth - textWidth - 40;
        } else if (position === "TOP_CENTER") {
          y = pageHeight - 35;
        } else if (position === "TOP_LEFT") {
          x = 40;
          y = pageHeight - 35;
        } else if (position === "TOP_RIGHT") {
          x = pageWidth - textWidth - 40;
          y = pageHeight - 35;
        }

        page.drawText(text, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(parsedColor.r, parsedColor.g, parsedColor.b),
        });
      }

      setProgress(85);
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error adding page numbers:", err);
      alert("Failed to stamp page numbers. Please verify the PDF is valid.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Add Page Numbers"
      description="Insert styled page numbers onto PDF pages. Choose custom numbering offsets, format structures, and layout alignments."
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
              setResultUrl(null);
            }}
            loading={loading}
          />
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Number Settings</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to configure numbering layout.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Number format selection */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Display Format</label>
              <select
                value={format}
                onChange={(e: any) => setFormat(e.target.value)}
                className="block w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-700 focus:ring-1 focus:ring-teal-500"
              >
                <option value="SIMPLE">1, 2, 3... (Simple)</option>
                <option value="PAGE_X">Page 1, Page 2...</option>
                <option value="PAGE_X_OF_Y">Page 1 of 5, Page 2 of 5...</option>
                <option value="SLASH">1/5, 2/5...</option>
              </select>
            </div>

            {/* Position Anchor */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Position Placement</label>
              <select
                value={position}
                onChange={(e: any) => setPosition(e.target.value)}
                className="block w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-700 focus:ring-1 focus:ring-teal-500"
              >
                <option value="BOTTOM_CENTER">Bottom Center</option>
                <option value="BOTTOM_LEFT">Bottom Left</option>
                <option value="BOTTOM_RIGHT">Bottom Right</option>
                <option value="TOP_CENTER">Top Center</option>
                <option value="TOP_LEFT">Top Left</option>
                <option value="TOP_RIGHT">Top Right</option>
              </select>
            </div>

            {/* Starting page index */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Start Number</label>
                <input
                  type="number"
                  min="1"
                  value={startNum}
                  onChange={(e) => setStartNum(Math.max(1, Number(e.target.value)))}
                  className="block w-full rounded-lg border border-slate-200 p-2 text-xs focus:ring-1 focus:ring-teal-500"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Font Size ({fontSize}pt)</label>
                <input
                  type="number"
                  min="6"
                  max="36"
                  value={fontSize}
                  onChange={(e) => setFontSize(Math.min(36, Math.max(6, Number(e.target.value))))}
                  className="block w-full rounded-lg border border-slate-200 p-2 text-xs focus:ring-1 focus:ring-teal-500"
                />
              </div>
            </div>

            {/* Styling color */}
            <div className="space-y-1">
              <label className="font-bold text-slate-700">Number Color</label>
              <div className="flex gap-2 items-center">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-8 h-8 p-0 rounded-lg border-0 cursor-pointer overflow-hidden"
                />
                <span className="font-mono text-slate-500">{color}</span>
              </div>
            </div>

            {/* Skip first page (Cover page skip) */}
            <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
              <input
                id="skip-first"
                type="checkbox"
                checked={skipFirstPage}
                onChange={(e) => setSkipFirstPage(e.target.checked)}
                className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500 cursor-pointer"
              />
              <label htmlFor="skip-first" className="font-medium text-slate-700 cursor-pointer select-none">
                Skip first page (e.g. Cover page)
              </label>
            </div>

            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleApply}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Binary className="w-4 h-4" />
                  {loading ? "Adding Numbers..." : "Apply Page Numbers"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    Page numbers stamped successfully!
                  </div>
                  <a
                    href={resultUrl}
                    download={`numbered_${file.name}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Numbered PDF
                  </a>
                  <button
                    onClick={() => setResultUrl(null)}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Modify settings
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
              <span>Applying page indices...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
