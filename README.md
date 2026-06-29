# DasariPDF

**Every PDF & Word tool you need — free, private, in your browser.**

DasariPDF is a free, open-source PDF and Word document toolkit that runs almost entirely client-side. Files are processed in your browser, not uploaded to a server, except for the two AI-powered features which send extracted text to the Claude API.

> ⚠️ **Project status:** This repo is in active development. The feature list below describes the full planned scope. See [Build Status](#build-status) for what's actually implemented right now.

---

## Features

### Organize
- Merge PDFs
- Split PDF / extract page ranges
- Remove pages
- Rotate pages
- Reorder pages (drag-and-drop)

### Convert
- PDF → Word
- Word → PDF
- PDF → JPG
- JPG/PNG → PDF

### Edit
- Edit PDF (text boxes, annotations)
- Add watermark
- Add page numbers
- Crop PDF
- Fill PDF forms

### Optimize
- Compress PDF

### Security
- Protect PDF (password encryption)
- Unlock PDF
- Redact PDF (permanent, flattened redaction)
- Compare PDF (diff two documents)

### AI-Powered
- AI Summarize
- AI Rewrite / Fix Grammar

All file processing happens in your browser. The only exception is the two AI tools (text sent to the Claude API) and, if applicable, Protect/Unlock PDF — see [Privacy](#privacy--security-notes) below.

---

## Tech Stack

- **Framework:** Next.js (App Router), TypeScript
- **Styling:** Tailwind CSS
- **PDF processing:** [`pdf-lib`](https://github.com/Hopding/pdf-lib), [`pdfjs-dist`](https://github.com/mozilla/pdf.js)
- **Word processing:** [`docx`](https://github.com/dolanmiu/docx), [`mammoth`](https://github.com/mwilliamson/mammoth.js)
- **AI:** Anthropic Claude API
- **Deployment:** Vercel

---

## Getting Started

```bash
git clone https://github.com/dasarijashwanth/DasariPDF.git
cd DasariPDF
npm install
```

Create a `.env.local` file in the project root for the AI features:

```bash
ANTHROPIC_API_KEY=your_api_key_here
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deployment

The app is set up to deploy on [Vercel](https://vercel.com) with no extra configuration:

1. Push this repo to your GitHub account
2. Import it into Vercel
3. Add the `ANTHROPIC_API_KEY` environment variable in your Vercel project settings
4. Deploy

---

## Privacy & Security Notes

- Every tool except AI Summarize, AI Rewrite, and (if implemented via a server step) Protect/Unlock PDF runs **entirely in your browser**. Files are never uploaded anywhere.
- AI Summarize and AI Rewrite send only the **extracted text** of your document to the Claude API to generate a result — not the original file.
- If Protect/Unlock PDF use a brief server-side step for real encryption support, this is disclosed directly on those tool pages, and files are processed in-memory without being logged or stored.
- This project does not use accounts, logins, or stored file history. Nothing you upload persists after you close the tab.

---

## Build Status

This section tracks what's actually implemented vs. planned, so contributors and users know the real state of the project.

- [ ] Project scaffold & shared components
- [ ] Organize tools (Merge, Split, Remove Pages, Rotate, Reorder)
- [ ] Convert tools (PDF↔Word, PDF→JPG, JPG→PDF)
- [ ] Edit tools (Edit PDF, Watermark, Page Numbers, Crop, Fill Forms)
- [ ] Compress PDF
- [ ] AI Summarize & AI Rewrite
- [ ] Security tools (Protect, Unlock, Redact, Compare)
- [ ] Performance pass (Web Workers, lazy loading, streaming)
- [ ] Visual polish pass (hover states, motion, component design)

_Update the checklist above as each milestone lands._

---

## Out of Scope (for now)

These are intentionally not included, since they require infrastructure beyond a client-side app:

- OCR on scanned/image-only PDFs
- E-signature workflows
- PDF/A archival conversion
- Real-time AI translation with layout preservation
- User accounts or saved file history

---

## Contributing

Issues and pull requests are welcome. If you're picking up one of the unchecked items in [Build Status](#build-status), feel free to open an issue first to avoid duplicate work.

---

## License

Add your preferred license here (e.g. MIT) — none is currently set for this repository.

---

## Author

Built by [Dasari Jashwanth](https://github.com/dasarijashwanth).
