export interface Tool {
  name: string;
  slug: string;
  category: 'organize' | 'convert' | 'edit' | 'optimize' | 'security' | 'ai';
  description: string;
  iconName: string;
  href: string;
}

export const TOOLS: Tool[] = [
  // Organize
  {
    name: "Merge PDF",
    slug: "merge-pdf",
    category: "organize",
    description: "Combine multiple PDF files into one document in your preferred order.",
    iconName: "Combine",
    href: "/tools/merge-pdf",
  },
  {
    name: "Split PDF",
    slug: "split-pdf",
    category: "organize",
    description: "Extract specific page ranges or single pages from a PDF into a new file.",
    iconName: "Scissors",
    href: "/tools/split-pdf",
  },
  {
    name: "Remove Pages",
    slug: "remove-pages",
    category: "organize",
    description: "Select and delete unwanted pages from a PDF file.",
    iconName: "Trash2",
    href: "/tools/remove-pages",
  },
  {
    name: "Rotate PDF",
    slug: "rotate-pdf",
    category: "organize",
    description: "Rotate individual pages or the entire PDF document.",
    iconName: "RotateCw",
    href: "/tools/rotate-pdf",
  },
  {
    name: "Organize Pages",
    slug: "organize-pages",
    category: "organize",
    description: "Visually reorder pages, delete pages, or insert blank pages in a PDF.",
    iconName: "Grid",
    href: "/tools/organize-pages",
  },

  // Convert
  {
    name: "PDF to Word",
    slug: "pdf-to-word",
    category: "convert",
    description: "Extract text and structure from a PDF and generate a Word document (.docx).",
    iconName: "FileText",
    href: "/tools/pdf-to-word",
  },
  {
    name: "Word to PDF",
    slug: "word-to-pdf",
    category: "convert",
    description: "Convert a Word document (.docx) to a PDF file in your browser.",
    iconName: "FileSpreadsheet",
    href: "/tools/word-to-pdf",
  },
  {
    name: "PDF to JPG",
    slug: "pdf-to-jpg",
    category: "convert",
    description: "Convert PDF pages into individual JPG images and download as a ZIP.",
    iconName: "Image",
    href: "/tools/pdf-to-jpg",
  },
  {
    name: "JPG to PDF",
    slug: "jpg-to-pdf",
    category: "convert",
    description: "Convert images (JPG, PNG, WebP) into a single PDF document with custom margins.",
    iconName: "FileImage",
    href: "/tools/jpg-to-pdf",
  },

  // Edit
  {
    name: "Edit PDF",
    slug: "edit-pdf",
    category: "edit",
    description: "Add text, drawings, and shapes directly onto PDF pages and save.",
    iconName: "Edit3",
    href: "/tools/edit-pdf",
  },
  {
    name: "Add Watermark",
    slug: "add-watermark",
    category: "edit",
    description: "Overlay custom text or image watermarks onto PDF pages with formatting controls.",
    iconName: "Stamp",
    href: "/tools/add-watermark",
  },
  {
    name: "Add Page Numbers",
    slug: "add-page-numbers",
    category: "edit",
    description: "Stamp page numbers onto PDF pages with customizable alignment and formatting.",
    iconName: "Binary",
    href: "/tools/add-page-numbers",
  },
  {
    name: "Crop PDF",
    slug: "crop-pdf",
    category: "edit",
    description: "Visually crop PDF margins and apply layout cuts to pages.",
    iconName: "Crop",
    href: "/tools/crop-pdf",
  },
  {
    name: "Fill PDF Form",
    slug: "fill-pdf-form",
    category: "edit",
    description: "Detect and fill interactive AcroForm fields within a PDF document.",
    iconName: "FormInput",
    href: "/tools/fill-pdf-form",
  },

  // Optimize
  {
    name: "Compress PDF",
    slug: "compress-pdf",
    category: "optimize",
    description: "Reduce PDF size by re-encoding embedded images to a lower quality.",
    iconName: "Shrink",
    href: "/tools/compress-pdf",
  },

  // AI-Powered
  {
    name: "AI Summarize",
    slug: "ai-summarize",
    category: "ai",
    description: "Extract text from PDF/Word and generate clean Gemini-powered summaries.",
    iconName: "Brain",
    href: "/tools/ai-summarize",
  },
  {
    name: "AI Rewrite & Grammar",
    slug: "ai-rewrite",
    category: "ai",
    description: "Rewrite, shorten, simplify, or fix grammar of document text using Gemini.",
    iconName: "Sparkles",
    href: "/tools/ai-rewrite",
  },

  // PDF Security
  {
    name: "Compare PDF",
    slug: "compare-pdf",
    category: "security",
    description: "Compare two PDF documents side-by-side and highlight text diffs.",
    iconName: "Columns",
    href: "/tools/compare-pdf",
  },
  {
    name: "Protect PDF",
    slug: "protect-pdf",
    category: "security",
    description: "Encrypt your PDF document with a secure password and custom permissions.",
    iconName: "Lock",
    href: "/tools/protect-pdf",
  },
  {
    name: "Unlock PDF",
    slug: "unlock-pdf",
    category: "security",
    description: "Remove passwords, restrictions, and encryption from your PDF document.",
    iconName: "Unlock",
    href: "/tools/unlock-pdf",
  },
  {
    name: "Redact PDF",
    slug: "redact-pdf",
    category: "security",
    description: "Select and permanently black out sensitive text or images to flatten content.",
    iconName: "Eye",
    href: "/tools/redact-pdf",
  },
];

export const CATEGORIES = [
  { id: "organize", name: "Organize PDF", description: "Merge, split, rotate, and arrange pages" },
  { id: "convert", name: "Convert PDF", description: "Convert to and from PDF format" },
  { id: "edit", name: "Edit PDF", description: "Annotate, watermark, crop, and fill forms" },
  { id: "optimize", name: "Optimize PDF", description: "Compress and reduce document size" },
  { id: "security", name: "PDF Security", description: "Compare, protect, unlock, and redact PDF files" },
  { id: "ai", name: "AI Tools", description: "Summarize and rewrite documents with Gemini AI" },
] as const;
