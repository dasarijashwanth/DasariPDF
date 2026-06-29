"use client";

import { useState } from "react";
import { Document, Packer, Paragraph, TextRun } from "docx";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { getPdfDocument } from "@/utils/pdfRender";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, FileText, CheckCircle2 } from "lucide-react";

export default function PdfToWord() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const file = files[0] || null;

  const handleConvert = async () => {
    if (!file) return;
    setLoading(true);
    setProgress(10);
    setProgressText("Initializing PDF parser...");
    setResultBlob(null);

    try {
      const pdfDoc = await getPdfDocument(file);
      const numPages = pdfDoc.numPages;
      const docParagraphs: Paragraph[] = [];

      setProgress(20);
      setProgressText(`Extracting text from ${numPages} pages...`);

      // Add a header title paragraph to the Word document
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      docParagraphs.push(
        new Paragraph({
          children: [
            new TextRun({
              text: baseName,
              bold: true,
              size: 32, // 16pt
            }),
          ],
          spacing: { after: 300 },
        })
      );

      for (let i = 1; i <= numPages; i++) {
        setProgressText(`Reading page ${i} of ${numPages}...`);
        const page = await pdfDoc.getPage(i);
        const textContent = await page.getTextContent();
        
        // Group individual PDF.js text items into lines and paragraphs
        const items = textContent.items as any[];
        
        // Sort items by vertical position descending (top to bottom), and horizontal position ascending (left to right)
        // Note: transform[5] is the y-coordinate, transform[4] is the x-coordinate
        const sortedItems = [...items].sort((a, b) => {
          const yDiff = (b.transform?.[5] || 0) - (a.transform?.[5] || 0);
          if (Math.abs(yDiff) > 5) return yDiff; // Different line (5pt tolerance)
          return (a.transform?.[4] || 0) - (b.transform?.[4] || 0); // Same line, sort left-to-right
        });

        // Assemble text lines
        let pageTextLines: string[] = [];
        let currentLine = "";
        let lastY = -1;

        for (const item of sortedItems) {
          const y = item.transform?.[5] || 0;
          
          if (lastY === -1) {
            lastY = y;
            currentLine = item.str;
          } else if (Math.abs(lastY - y) > 5) {
            // New line detected
            if (currentLine.trim()) {
              pageTextLines.push(currentLine);
            }
            lastY = y;
            currentLine = item.str;
          } else {
            // Same line, append text (with spacing if needed)
            currentLine += (currentLine.endsWith(" ") || item.str.startsWith(" ") ? "" : " ") + item.str;
          }
        }
        if (currentLine.trim()) {
          pageTextLines.push(currentLine);
        }

        // Segment lines into paragraphs (grouping lines that end with a word and continue on next)
        let currentParagraphText = "";
        for (const line of pageTextLines) {
          const trimmedLine = line.trim();
          if (!trimmedLine) continue;

          if (!currentParagraphText) {
            currentParagraphText = trimmedLine;
          } else if (
            currentParagraphText.endsWith("-") || // hyphenated
            !/[.!?:]$/.test(currentParagraphText) // does not end in punctuation
          ) {
            // Merge lines
            if (currentParagraphText.endsWith("-")) {
              currentParagraphText = currentParagraphText.slice(0, -1) + trimmedLine;
            } else {
              currentParagraphText += " " + trimmedLine;
            }
          } else {
            // Write paragraph
            docParagraphs.push(
              new Paragraph({
                children: [new TextRun({ text: currentParagraphText, size: 22 })],
                spacing: { after: 150 },
              })
            );
            currentParagraphText = trimmedLine;
          }
        }
        // Write trailing paragraph
        if (currentParagraphText) {
          docParagraphs.push(
            new Paragraph({
              children: [new TextRun({ text: currentParagraphText, size: 22 })],
              spacing: { after: 150 },
            })
          );
        }

        // Page break separator
        if (i < numPages) {
          docParagraphs.push(
            new Paragraph({
              children: [new TextRun({ text: `--- Page ${i} Break ---`, color: "888888", size: 18 })],
              spacing: { before: 200, after: 200 },
            })
          );
        }

        setProgress(Math.round(20 + (i / numPages) * 60));
      }

      setProgressText("Generating Word package (.docx)...");
      setProgress(85);

      // Create document structure
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: docParagraphs,
          },
        ],
      });

      // Compile file
      const blob = await Packer.toBlob(doc);
      setResultBlob(blob);
      setProgress(100);
      setProgressText("Done!");
    } catch (err) {
      console.error("Error parsing PDF to DOCX:", err);
      alert("Failed to convert PDF to Word. Make sure the file contains extractable text elements.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resultBlob || !file) return;
    const baseName = file.name.replace(/\.[^/.]+$/, "");
    downloadFile(resultBlob, `${baseName}.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  };

  return (
    <ToolPageLayout
      title="PDF to Word"
      description="Extract text content and structure from your PDF and download it as a fully editable Microsoft Word document (.docx)."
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
            Upload a PDF file to begin converting to Word.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">File name:</span>
                <span className="font-bold text-slate-800 break-all">{file.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Output:</span>
                <span className="font-bold text-teal-650">Word Doc (.docx)</span>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 p-3.5 border border-amber-200 text-amber-800 leading-relaxed">
              <span className="font-bold block mb-1">Important formatting note:</span>
              This tool extracts text and groups it into paragraphs. Layout elements like double columns, custom text highlights, drawings, or tables will be simplified to linear text. Scanned PDFs (no text) are out of scope.
            </div>

            {!resultBlob ? (
              <button
                onClick={handleConvert}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                {loading ? "Extracting..." : "Convert PDF to Word"}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-teal-50 p-4 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                  Word document generated!
                </div>
                <button
                  onClick={handleDownload}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                >
                  <ArrowDown className="w-4 h-4" />
                  Download Word File (.docx)
                </button>
                <button
                  onClick={() => setResultBlob(null)}
                  className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                >
                  Convert another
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
