"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";

interface DocumentPressProps {
  progress: number;
  progressText: string;
  loading: boolean;
  error?: string | null;
  success?: boolean;
}

export default function DocumentPress({
  progress,
  progressText,
  loading,
  error = null,
  success = false,
}: DocumentPressProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const isCompleted = success || progress >= 100;

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition-mechanical duration-200">
      {/* Press Visual Sandbox */}
      {!error && (loading || isCompleted) && (
        <div className="relative w-full h-32 border border-slate-250 bg-white rounded-lg overflow-hidden flex items-center justify-center shadow-inner select-none">
          {/* Grid background representing draftsman's drafting paper */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:10px_10px] opacity-60"></div>
          
          {/* Steel guides (sides) */}
          <div className="absolute left-6 inset-y-0 w-1.5 bg-slate-350 border-r border-slate-400"></div>
          <div className="absolute right-6 inset-y-0 w-1.5 bg-slate-350 border-l border-slate-400"></div>

          {/* Parallel Metal Slot (Die) */}
          <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-2 bg-slate-700 rounded-sm border-y border-slate-900 shadow-sm z-25 press-die"></div>

          {/* Document Sheet representing the file in transit */}
          <div
            className={`absolute w-36 h-20 bg-slate-50 border border-slate-300 rounded-md p-2 flex flex-col justify-between shadow-md transition-all duration-300 ${
              isCompleted ? "z-10" : "z-20"
            }`}
            style={{
              // Translate based on progress (0% -> top, 50% -> in slot, 100% -> bottom tray)
              transform: isCompleted 
                ? "translateY(24px) scale(0.98)" 
                : `translateY(${-40 + (progress / 100) * 60}px)`,
              opacity: loading || isCompleted ? 1 : 0,
              transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)"
            }}
          >
            {/* Mock text lines inside sheet */}
            <div className="space-y-1.5">
              <div className="h-1.5 w-5/6 bg-slate-300 rounded-xs"></div>
              <div className="h-1 bg-slate-250 rounded-xs"></div>
              <div className="h-1 w-4/5 bg-slate-250 rounded-xs"></div>
            </div>
            
            {/* Sheet Footer details */}
            <div className="flex justify-between items-center text-[6px] text-slate-400 font-mono">
              <span>PDF_COMP_V2</span>
              <span>{Math.round(progress)}%</span>
            </div>

            {/* Verification Seal (Stamps when completed) */}
            {isCompleted && (
              <div className="absolute inset-0 flex items-center justify-center bg-white/80 rounded-md press-seal-animation">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 drop-shadow-sm" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Progress Info and Readout */}
      {!error && (
        <div className="space-y-2">
          {/* Progress Bar */}
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-1.5 rounded-full transition-all duration-300 ${
                isCompleted ? "bg-emerald-600" : "bg-teal-600"
              }`}
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          
          {/* Status Text Labels */}
          <div className="flex justify-between items-center text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
            <span className="truncate max-w-[200px]">{progressText}</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>
      )}

      {/* Error state fallback (calm, clear styling) */}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 flex gap-2.5 text-rose-800 leading-normal">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-bold text-xs">Operation Failed</span>
            <p className="text-[10px] text-rose-700 leading-relaxed">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
