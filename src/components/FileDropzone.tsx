"use client";

import { useState, useRef, DragEvent, ChangeEvent } from "react";
import { UploadCloud, File, AlertTriangle, Lock, X, CheckCircle2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";

interface FileDropzoneProps {
  accept: string;
  acceptLabel: string;
  multiple?: boolean;
  maxSizeMB?: number;
  onFilesSelected: (files: File[]) => void;
  onClear?: () => void;
  files: File[];
  loading?: boolean;
}

export default function FileDropzone({
  accept,
  acceptLabel,
  multiple = false,
  maxSizeMB = 50,
  onFilesSelected,
  onClear,
  files,
  loading = false,
}: FileDropzoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const checkFileRestrictions = async (fileList: FileList | File[]): Promise<File[]> => {
    setError(null);
    setWarnings([]);
    const validFiles: File[] = [];
    const newWarnings: string[] = [];

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];

      // Check size
      const sizeMB = file.size / (1024 * 1024);
      if (sizeMB > maxSizeMB) {
        newWarnings.push(`${file.name} is large (${sizeMB.toFixed(1)}MB). Processing may take longer.`);
      }

      // Check PDF password protection
      if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
        try {
          const buffer = await file.arrayBuffer();
          // Try loading the PDF with pdf-lib (it throws on password-protected files)
          await PDFDocument.load(buffer, { ignoreEncryption: false });
        } catch (err: any) {
          const errMsg = err?.message || "";
          if (
            errMsg.includes("password") || 
            errMsg.includes("encrypt") || 
            errMsg.includes("decrypt") ||
            errMsg.includes("Password")
          ) {
            setError(`"${file.name}" is password-protected. This tool cannot process encrypted PDFs yet.`);
            return [];
          }
        }
      }

      validFiles.push(file);
    }

    if (newWarnings.length > 0) {
      setWarnings(newWarnings);
    }

    return validFiles;
  };

  const handleDrag = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const processFiles = async (selectedFileList: FileList | File[]) => {
    if (selectedFileList.length === 0) return;
    
    // Respect multiple flag
    let filesToProcess = Array.from(selectedFileList);
    if (!multiple) {
      filesToProcess = [filesToProcess[0]];
    }

    const verifiedFiles = await checkFileRestrictions(filesToProcess);
    if (verifiedFiles.length > 0) {
      setShowSuccessOverlay(true);
      setTimeout(() => {
        onFilesSelected(multiple ? [...files, ...verifiedFiles] : verifiedFiles);
        setShowSuccessOverlay(false);
      }, 600);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFiles(e.dataTransfer.files);
    }
  };

  const handleChange = async (e: ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      await processFiles(e.target.files);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const removeFile = (index: number) => {
    const updated = [...files];
    updated.splice(index, 1);
    onFilesSelected(updated);
    if (updated.length === 0 && onClear) {
      onClear();
    }
  };

  return (
    <div className="w-full space-y-4">
      {/* Success Stamp Animation */}
      {showSuccessOverlay ? (
        <div className="flex flex-col items-center justify-center border-2 border-emerald-500 bg-emerald-50/20 rounded-2xl p-10 min-h-[190px] transition-mechanical">
          <div className="rounded-full bg-emerald-100 p-4 text-emerald-600 mb-3 shadow-xs press-seal-animation">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-sm font-bold text-slate-800 text-center font-heading">
            Files Accepted & Verified
          </p>
        </div>
      ) : files.length === 0 ? (
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={onButtonClick}
          className={`group flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 cursor-pointer transition-mechanical duration-200 ${
            isDragActive
              ? "border-teal-600 bg-teal-50/30 scale-[1.005]"
              : "border-slate-300 hover:border-teal-650 hover:bg-slate-50/30"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept={accept}
            multiple={multiple}
            onChange={handleChange}
            disabled={loading}
          />
          <div className={`rounded-xl bg-teal-50 p-4 text-teal-600 mb-4 shadow-sm transition-mechanical duration-200 ${
            isDragActive ? "translate-y-1 bg-teal-100" : "group-hover:translate-y-1"
          }`}>
            <UploadCloud className="w-8 h-8" />
          </div>
          <p className="text-base font-semibold text-slate-850 text-center leading-normal">
            Drag & drop your {multiple ? "files" : "file"} here, or <span className="text-teal-600 underline">browse</span>
          </p>
          <p className="text-xs text-slate-400 mt-2 text-center">
            Supports {acceptLabel}
          </p>
        </div>
      ) : (
        /* File List Preview */
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3 transition-mechanical">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h4 className="text-sm font-semibold text-slate-800">
              Selected File{multiple ? "s" : ""} ({files.length})
            </h4>
            {onClear && (
              <button
                onClick={onClear}
                disabled={loading}
                className="text-xs font-medium text-slate-500 hover:text-red-500 transition-colors disabled:opacity-50"
              >
                Clear All
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between rounded-lg bg-slate-50 p-2.5 border border-slate-150"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <File className="w-4 h-4 text-teal-600 shrink-0" />
                  <span className="text-sm font-medium text-slate-700 truncate max-w-[200px] sm:max-w-md">
                    {file.name}
                  </span>
                  <span className="text-xs text-slate-400 shrink-0">
                    ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                  </span>
                </div>
                <button
                  onClick={() => removeFile(idx)}
                  disabled={loading}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-all disabled:opacity-50"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Errors and Warnings */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3.5 border border-red-200 text-red-800 text-sm">
          <Lock className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <div className="font-medium">{error}</div>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3.5 border border-amber-200 text-amber-800 text-sm">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold block">File size warning:</span>
            {warnings.map((w, idx) => (
              <div key={idx} className="text-xs leading-normal">{w}</div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
