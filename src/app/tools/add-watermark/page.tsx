"use client";

import { useState } from "react";
import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Stamp, Settings, CheckCircle2 } from "lucide-react";

export default function AddWatermark() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  // Watermark Settings
  const [type, setType] = useState<"TEXT" | "IMAGE">("TEXT");
  const [watermarkText, setWatermarkText] = useState("CONFIDENTIAL");
  const [textSize, setTextSize] = useState(48);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(45);
  const [color, setColor] = useState("#ff0000"); // Red default
  const [position, setPosition] = useState<"CENTER" | "TOP_LEFT" | "TOP_RIGHT" | "BOTTOM_LEFT" | "BOTTOM_RIGHT">("CENTER");

  // Image watermark state
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageScale, setImageScale] = useState(30); // scale percentage relative to page width

  const file = files[0] || null;

  // Convert hex color to rgb [0, 1]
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
      : { r: 1, g: 0, b: 0 };
  };

  // Embed image helper (supporting canvas fallback for WebP/others)
  const embedWatermarkImage = async (pdfDoc: PDFDocument, imgFile: File) => {
    const arrayBuffer = await imgFile.arrayBuffer();
    const name = imgFile.name.toLowerCase();

    if (imgFile.type === "image/jpeg" || name.endsWith(".jpg") || name.endsWith(".jpeg")) {
      return await pdfDoc.embedJpg(arrayBuffer);
    }
    if (imgFile.type === "image/png" || name.endsWith(".png")) {
      return await pdfDoc.embedPng(arrayBuffer);
    }

    // Fallback Canvas parser
    return new Promise<any>((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(imgFile);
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
      img.onerror = () => reject(`Failed to load watermark image`);
    });
  };

  const handleApply = async () => {
    if (!file) return;
    if (type === "IMAGE" && !imageFile) {
      alert("Please upload a watermark image first.");
      return;
    }

    setLoading(true);
    setProgress(15);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer);
      const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const pages = pdfDoc.getPages();
      const total = pages.length;

      setProgress(40);

      // Prepare image if needed
      let embeddedImage: any = null;
      if (type === "IMAGE" && imageFile) {
        embeddedImage = await embedWatermarkImage(pdfDoc, imageFile);
      }

      const parsedColor = hexToRgb(color);

      for (let i = 0; i < total; i++) {
        const page = pages[i];
        const { width: pageWidth, height: pageHeight } = page.getSize();

        if (type === "TEXT") {
          // Calculate text dimensions for centering alignment offset
          const textWidth = font.widthOfTextAtSize(watermarkText, textSize);
          const textHeight = font.sizeAtHeight(textSize);

          // Standard placement logic
          let x = pageWidth / 2;
          let y = pageHeight / 2;

          if (position === "CENTER") {
            x = (pageWidth - textWidth) / 2;
            y = (pageHeight - textHeight) / 2;
          } else if (position === "TOP_LEFT") {
            x = 40;
            y = pageHeight - 60;
          } else if (position === "TOP_RIGHT") {
            x = pageWidth - textWidth - 40;
            y = pageHeight - 60;
          } else if (position === "BOTTOM_LEFT") {
            x = 40;
            y = 40;
          } else if (position === "BOTTOM_RIGHT") {
            x = pageWidth - textWidth - 40;
            y = 40;
          }

          page.drawText(watermarkText, {
            x,
            y,
            size: textSize,
            font,
            color: rgb(parsedColor.r, parsedColor.g, parsedColor.b),
            opacity: opacity,
            rotate: degrees(rotation),
          });
        } else if (type === "IMAGE" && embeddedImage) {
          // Scaling calculation relative to page size
          const scaleRatio = (pageWidth * (imageScale / 100)) / embeddedImage.width;
          const drawWidth = embeddedImage.width * scaleRatio;
          const drawHeight = embeddedImage.height * scaleRatio;

          let x = (pageWidth - drawWidth) / 2;
          let y = (pageHeight - drawHeight) / 2;

          if (position === "TOP_LEFT") {
            x = 40;
            y = pageHeight - drawHeight - 40;
          } else if (position === "TOP_RIGHT") {
            x = pageWidth - drawWidth - 40;
            y = pageHeight - drawHeight - 40;
          } else if (position === "BOTTOM_LEFT") {
            x = 40;
            y = 40;
          } else if (position === "BOTTOM_RIGHT") {
            x = pageWidth - drawWidth - 40;
            y = 40;
          }

          page.drawImage(embeddedImage, {
            x,
            y,
            width: drawWidth,
            height: drawHeight,
            opacity: opacity,
          });
        }

        setProgress(Math.round(40 + ((i + 1) / total) * 50));
      }

      setProgress(95);
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
    } catch (err) {
      console.error("Error applying watermark:", err);
      alert("Failed to apply watermark. Please check the files and settings.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Add Watermark"
      description="Add text or image watermarks onto PDF pages with custom transparency, rotation, sizing, and position anchors."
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

          {type === "IMAGE" && file && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                Watermark Image Upload
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-550 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
              />
              {imageFile && (
                <p className="text-[11px] text-slate-500 truncate font-semibold">
                  Selected watermark: {imageFile.name} ({(imageFile.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Watermark Controls</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to begin watermarking.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Watermark Type Selector */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setType("TEXT")}
                className={`py-2 rounded-lg font-bold border transition-all ${
                  type === "TEXT"
                    ? "border-teal-500 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                }`}
              >
                Text Watermark
              </button>
              <button
                onClick={() => setType("IMAGE")}
                className={`py-2 rounded-lg font-bold border transition-all ${
                  type === "IMAGE"
                    ? "border-teal-500 bg-teal-50 text-teal-700"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                }`}
              >
                Image Watermark
              </button>
            </div>

            {/* Position Anchor */}
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Anchor Alignment</label>
              <select
                value={position}
                onChange={(e: any) => setPosition(e.target.value)}
                className="block w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
              >
                <option value="CENTER">Center</option>
                <option value="TOP_LEFT">Top Left</option>
                <option value="TOP_RIGHT">Top Right</option>
                <option value="BOTTOM_LEFT">Bottom Left</option>
                <option value="BOTTOM_RIGHT">Bottom Right</option>
              </select>
            </div>

            {type === "TEXT" ? (
              /* Text controls */
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Watermark Text</label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="block w-full rounded-lg border border-slate-200 p-2 text-xs focus:ring-1 focus:ring-teal-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Font Size ({textSize}pt)</label>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={textSize}
                      onChange={(e) => setTextSize(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Rotation ({rotation}°)</label>
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      value={rotation}
                      onChange={(e) => setRotation(Number(e.target.value))}
                      className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Text Color</label>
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
              </div>
            ) : (
              /* Image scale control */
              <div className="space-y-3 border-t border-slate-100 pt-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Watermark Scale ({imageScale}%)</label>
                  <input
                    type="range"
                    min="5"
                    max="90"
                    value={imageScale}
                    onChange={(e) => setImageScale(Number(e.target.value))}
                    className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
                  />
                </div>
              </div>
            )}

            {/* Opacity Control */}
            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <label className="font-bold text-slate-700">Opacity ({(opacity * 100).toFixed(0)}%)</label>
              <input
                type="range"
                min="0.05"
                max="1.0"
                step="0.05"
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
              />
            </div>

            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleApply}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Stamp className="w-4 h-4" />
                  {loading ? "Watermarking..." : "Apply Watermark"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    Watermark added!
                  </div>
                  <a
                    href={resultUrl}
                    download={`watermarked_${file.name}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Watermarked PDF
                  </a>
                  <button
                    onClick={() => setResultUrl(null)}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Add another watermark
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
              <span>Rendering canvas stamp...</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
