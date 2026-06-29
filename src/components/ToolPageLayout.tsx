import Link from "next/link";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import DocumentPress from "@/components/DocumentPress";

interface ToolPageLayoutProps {
  title: string;
  description: string;
  category: 'organize' | 'convert' | 'edit' | 'optimize' | 'security' | 'ai';
  isAi?: boolean;
  children: React.ReactNode; // Options & Actions
  fileSection: React.ReactNode; // Dropzone, file lists, or previewers
  
  // Custom Progress Props
  loading?: boolean;
  progress?: number;
  progressText?: string;
  error?: string | null;
  success?: boolean;
}

export default function ToolPageLayout({
  title,
  description,
  category,
  isAi = false,
  children,
  fileSection,
  loading = false,
  progress = 0,
  progressText = "Processing...",
  error = null,
  success = false,
}: ToolPageLayoutProps) {
  const isServerlessSecurity = category === 'security' && (title === "Protect PDF" || title === "Unlock PDF");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 flex-1 flex flex-col">
      {/* Back button */}
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-teal-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to all tools
        </Link>
      </div>

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-8">
        <div className="space-y-2 max-w-3xl">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {description}
          </p>
        </div>

        {/* Privacy Badge */}
        <div className="shrink-0">
          {isAi ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-2.5 text-sm font-medium text-indigo-800 shadow-sm">
              <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
              <span>
                AI Powered: Extracted text is processed via Gemini.
              </span>
            </div>
          ) : isServerlessSecurity ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/50 px-4 py-2.5 text-sm font-medium text-amber-800 shadow-sm">
              <ShieldCheck className="w-4 h-4 text-amber-600 animate-pulse" />
              <span>
                In-Memory Server Helper: Transmitted via SSL, never stored.
              </span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/50 px-4 py-2.5 text-sm font-medium text-teal-800 shadow-sm">
              <ShieldCheck className="w-4 h-4 text-teal-600" />
              <span>
                Processed entirely in your browser — no server uploads.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main Workspace Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start flex-1">
        {/* Left / Center Work Area (Files drop / visual preview) */}
        <div className="lg:col-span-2 space-y-6 flex flex-col h-full">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex-1 flex flex-col justify-center min-h-[300px]">
            {fileSection}
          </div>
        </div>

        {/* Right Sidebar Control Area (Options panel & primary actions) */}
        <div className="space-y-6 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
            {children}
            
            {/* Signature Document Press Visualizer */}
            {(loading || (progress !== undefined && progress > 0) || success || error) && (
              <div className="border-t border-slate-150 pt-6">
                <DocumentPress
                  progress={progress}
                  progressText={progressText}
                  loading={loading}
                  error={error}
                  success={success}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
