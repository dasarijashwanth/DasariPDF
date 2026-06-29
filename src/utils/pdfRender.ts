import type * as PdfJsType from "pdfjs-dist";

/**
 * Helper to dynamically load pdfjs-dist client-side only
 */
async function loadPdfJs(): Promise<typeof PdfJsType> {
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined" && !pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  }
  return pdfjs;
}

/**
 * Loads a PDF document from a File object
 */
export async function getPdfDocument(file: File): Promise<PdfJsType.PDFDocumentProxy> {
  const pdfjs = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  return pdfjs.getDocument({ data: arrayBuffer }).promise;
}

/**
 * Renders a PDF page to a canvas and returns its dataURL as a JPEG
 */
export async function renderPageToDataUrl(
  pdfDoc: PdfJsType.PDFDocumentProxy,
  pageNumber: number,
  scale = 0.5
): Promise<string> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Could not create 2D context for canvas");
  }
  
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  
  const renderContext = {
    canvasContext: context,
    viewport: viewport,
    canvas: canvas,
  };
  
  await page.render(renderContext).promise;
  const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
  return dataUrl;
}

/**
 * Extracts plain text from all pages in a PDF document
 */
export async function extractTextFromPdf(pdfDoc: PdfJsType.PDFDocumentProxy): Promise<string[]> {
  const pageTexts: string[] = [];
  const numPages = pdfDoc.numPages;
  
  for (let i = 1; i <= numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(" ");
    pageTexts.push(pageText);
  }
  
  return pageTexts;
}
