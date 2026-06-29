import Link from "next/link";
import { ShieldCheck, Info, Heart, Terminal, Cpu, Globe, Lock } from "lucide-react";

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 space-y-16">
      {/* Page Header */}
      <div className="space-y-4 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200">
          Security & Privacy Manifesto
        </span>
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          About{" "}
          <span className="bg-gradient-to-r from-teal-600 to-emerald-600 bg-clip-text text-transparent">
            DasariPDF
          </span>
        </h1>
        <p className="text-base text-slate-500 max-w-2xl mx-auto leading-relaxed">
          A secure, client-first document processing suite engineered to execute complex file operations directly within your local browser sandbox.
        </p>
      </div>

      {/* Core Architectural Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs hover:shadow-md transition-shadow space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-50 rounded-xl border border-teal-100 text-teal-600">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Data Sovereignty</h2>
          </div>
          <p className="text-xs text-slate-550 leading-relaxed">
            Conventional web utilities require users to upload confidential files to external servers. DasariPDF reverses this paradigm: by running compilations inside the client runtime, your documents remain in your local system memory.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs hover:shadow-md transition-shadow space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-50 rounded-xl border border-teal-100 text-teal-600">
              <Lock className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Zero-Retention Policy</h2>
          </div>
          <p className="text-xs text-slate-550 leading-relaxed">
            We adhere to strict data segregation. No user documents are ever logged, cached, or analyzed. Processing occurs in isolated browser memory arrays, ensuring zero storage exposure and complete confidentiality.
          </p>
        </div>
      </div>

      {/* Processing Protocols / Exceptions Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <Info className="w-5 h-5 text-teal-600" />
          <h2 className="text-lg font-bold text-slate-900">Security & Processing Protocols</h2>
        </div>
        
        <p className="text-xs text-slate-650 leading-relaxed">
          While 95% of our document manipulations are performed locally in-browser, specific workflows require temporary server-side compute helpers or API integrations:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4.5 space-y-2">
            <div className="flex items-center gap-2 text-indigo-700 font-bold text-xs">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse inline-block"></span>
              AI Integrations (Gemini API)
            </div>
            <p className="text-[11px] text-slate-550 leading-relaxed">
              AI Summarization and Rewrite tools extract plain text from uploaded files and transmit it via encrypted TLS to the Google Gemini API. Only text is uploaded; files are never stored or used to train models.
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4.5 space-y-2">
            <div className="flex items-center gap-2 text-emerald-700 font-bold text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              Password Protect & Unlock APIs
            </div>
            <p className="text-[11px] text-slate-550 leading-relaxed">
              Standard AES-256 PDF encryption is processed temporarily in-memory on our secure serverless endpoint. The document buffers are destroyed immediately following down-streaming, leaving no permanent log or footprint.
            </p>
          </div>
        </div>
      </div>

      {/* Engineering Foundations */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-slate-900 text-center">Technical Specifications</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <Terminal className="w-6 h-6 text-teal-600" />
            <h3 className="font-bold text-slate-800 text-xs">Document Compilation</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Engineered with <code>pdf-lib</code> and <code>docx</code> to enable client-side binary buffer serialization, layout stitching, page reordering, and metadata injections.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <Cpu className="w-6 h-6 text-teal-600" />
            <h3 className="font-bold text-slate-800 text-xs">Parsing & Layout Rendering</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Utilizes <code>pdfjs-dist</code> and <code>mammoth.js</code> to extract document strings and translate layouts to responsive canvas graphics for client editing.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
            <Globe className="w-6 h-6 text-teal-600" />
            <h3 className="font-bold text-slate-800 text-xs">Edge Network Ready</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Configured with native module exclusion layers to run smoothly on edge servers and cloud providers with minimal memory footprints.
            </p>
          </div>
        </div>
      </div>

      {/* Engineering Attribution & Call to Action */}
      <div className="text-center space-y-6 pt-8 border-t border-slate-200">
        <div className="flex flex-col items-center justify-center gap-2">
          <span className="text-xs text-slate-400 font-medium">Lead Developer & Architect</span>
          <div className="inline-flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full px-4 py-1.5 shadow-2xs">
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
            <span className="text-xs font-bold text-slate-900">Jashwanth Dasari</span>
          </div>
        </div>
        <p className="text-[11px] text-slate-400 max-w-lg mx-auto leading-relaxed">
          DasariPDF is an open-source initiative designed to democratize secure document workflows. You are free to compile, modify, and deploy instances under MIT license parameters.
        </p>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 max-w-md mx-auto text-xs text-slate-650 space-y-1">
          <span className="font-bold text-slate-800 block text-center">Feedback & Support</span>
          <p className="text-[10px] text-slate-500 leading-normal text-center">
            For inquiries, updates, or to report system bugs, contact the developer at:
          </p>
          <div className="text-center mt-1.5">
            <a
              href="mailto:jashwanthdasari143@gmail.com"
              className="inline-block font-bold text-teal-600 hover:text-teal-700 hover:underline transition-colors"
            >
              jashwanthdasari143@gmail.com
            </a>
          </div>
        </div>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-8 py-3 shadow-md hover:scale-[1.01] transition-all duration-200"
          >
            Start Processing Documents
          </Link>
        </div>
      </div>
    </div>
  );
}

