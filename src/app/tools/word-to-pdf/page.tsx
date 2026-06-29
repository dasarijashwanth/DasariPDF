"use client";

import { useState } from "react";
import mammoth from "mammoth";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, FileText, CheckCircle2 } from "lucide-react";

export default function WordToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const file = files[0] || null;

  // Simple line wrap calculator
  const wrapText = (text: string, maxWidth: number, font: any, fontSize: number): string[] => {
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = "";

    for (const word of words) {
      if (!word) continue;
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const testWidth = font.widthOfTextAtSize(testLine, fontSize);
      if (testWidth > maxWidth) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
    return lines;
  };

  const handleConvert = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(15);
    setProgressText("Reading Word file structure...");
    setResultUrl(null);

    try {
      const arrayBuffer = await file.arrayBuffer();
      
      setProgress(40);
      setProgressText("Parsing text contents...");
      
      // Use mammoth to extract plain text
      const result = await mammoth.extractRawText({ arrayBuffer });
      const rawText = result.value;
      const paragraphs = rawText.split(/\n\n+/);

      setProgress(60);
      setProgressText("Creating PDF layout...");

      // Set up PDF Document
      const pdfDoc = await PDFDocument.create();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      
      const A4_WIDTH = 595.27;
      const A4_HEIGHT = 841.89;
      const MARGIN = 50;
      const MAX_CONTENT_WIDTH = A4_WIDTH - MARGIN * 2;
      
      let page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
      let yCoordinate = A4_HEIGHT - MARGIN;

      const titleFontSize = 18;
      const bodyFontSize = 10;
      const leading = 15; // spacing between lines

      // Write Document Title (File Name) at top
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      page.drawText(baseName, {
        x: MARGIN,
        y: yCoordinate,
        size: titleFontSize,
        font: boldFont,
        color: rgb(15/255, 23/255, 42/255),
      });
      yCoordinate -= 35; // margin after title

      for (let i = 0; i < paragraphs.length; i++) {
        const paragraph = paragraphs[i].trim();
        if (!paragraph) continue;

        // Wrap the paragraph text
        const lines = wrapText(paragraph, MAX_CONTENT_WIDTH, font, bodyFontSize);

        for (const line of lines) {
          // If we overflow the page height, create a new page
          if (yCoordinate < MARGIN + 20) {
            page = pdfDoc.addPage([A4_WIDTH, A4_HEIGHT]);
            yCoordinate = A4_HEIGHT - MARGIN;
          }

          page.drawText(line, {
            x: MARGIN,
            y: yCoordinate,
            size: bodyFontSize,
            font,
            color: rgb(51/255, 65/255, 85/255),
          });
          yCoordinate -= leading;
        }

        // Add paragraph spacing
        yCoordinate -= 8;
      }

      setProgress(90);
      setProgressText("Saving PDF...");
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setProgress(100);
      setProgressText("Done!");
    } catch (err) {
      console.error("Error converting DOCX to PDF:", err);
      alert("Failed to convert Word to PDF. Please ensure this is a valid .docx file.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Word to PDF"
      description="Convert Microsoft Word documents (.docx) to PDF format in your browser. Keeps your text searchable and private."
      category="convert"
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          <FileDropzone
            accept=".docx"
            acceptLabel="Word Document (.docx)"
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
        <h3 className="text-base font-bold text-slate-900">Conversion Settings</h3>
        
        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a Word file to begin converting to PDF.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">File name:</span>
                <span className="font-bold text-slate-800 break-all">{file.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Output format:</span>
                <span className="font-bold text-teal-650">PDF (Searchable)</span>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 p-3.5 border border-amber-200 text-amber-800 text-[11px] leading-relaxed">
              <span className="font-bold block mb-1">Conversion Note:</span>
              Word document parsing layout is best-effort. Rich tables, custom borders, and dynamic headers will render as standard structural paragraphs.
            </div>

            {!resultUrl ? (
              <button
                onClick={handleConvert}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                {loading ? "Parsing Word file..." : "Convert Word to PDF"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  PDF generated!
                </div>
                <a
                  href={resultUrl}
                  download={`${file.name.replace(/\.[^/.]+$/, "")}.pdf`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                >
                  <ArrowDown className="w-4 h-4" />
                  Download PDF
                </a>
                <button
                  onClick={() => setResultUrl(null)}
                  className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                >
                  Convert again
                </button>
              </div>
            )}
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
              <span>{progressText}</span>
              <span>{progress}%</span>
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
