"use client";

import { useState } from "react";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Unlock, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function UnlockPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [password, setPassword] = useState("");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  const file = files[0] || null;

  const handleUnlock = async () => {
    if (!file || !password) return;
    setLoading(true);
    setProgress(15);
    setProgressText("Reading encrypted bytes...");
    setResultBlob(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("password", password);

      setProgress(45);
      setProgressText("Verifying security handler credentials...");

      const response = await fetch("/api/pdf/unlock", {
        method: "POST",
        body: formData,
      });

      setProgress(75);
      setProgressText("Stripping password dictionaries...");

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Decryption failed. Please verify your password.");
      }

      const blob = await response.blob();
      setProgress(100);
      setProgressText("PDF successfully decrypted!");
      setResultBlob(blob);
    } catch (err: any) {
      console.error("Unlock PDF error:", err);
      alert(err.message || "Incorrect password. Could not decrypt the document.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resultBlob || !file) return;
    downloadFile(resultBlob, `unlocked_${file.name}`, "application/pdf");
  };

  return (
    <ToolPageLayout
      title="Unlock PDF"
      description="Remove passwords, restrictions, and encryption layers from your PDF document instantly. Requires the correct current password."
      category="security"
      loading={loading}
      progress={progress}
      progressText={progressText}
      success={!!resultBlob}
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          <FileDropzone
            accept="application/pdf"
            acceptLabel="Protected PDF file"
            multiple={false}
            files={files}
            onFilesSelected={setFiles}
            onClear={() => {
              setFiles([]);
              setResultBlob(null);
              setPassword("");
            }}
            loading={loading}
          />
        </div>
      }
    >
      <div className="space-y-6">
        <h3 className="text-base font-bold text-slate-900">Decryption Options</h3>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload an encrypted PDF file to begin unlocking.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Password input */}
            <div>
              <label className="font-bold text-slate-700 block mb-1">
                Enter Document Password
              </label>
              <input
                type="password"
                placeholder="Current Open or Owner Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>

            {/* Ownership Disclaimer Banner */}
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 flex gap-2.5 text-amber-800 leading-normal">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-xs">Legal Disclaimer:</span>
                <p className="text-[10px] mt-0.5 text-amber-700">
                  Please only unlock documents for which you own the copyrights or have explicit legal authorization to remove security protections.
                </p>
              </div>
            </div>

            {/* Privacy note */}
            <p className="text-[10px] text-slate-400 text-center leading-normal">
              Note: To decrypt this document in-memory, the file is processed temporarily on our server and is never saved or logged.
            </p>

            {/* Actions */}
            <div className="border-t border-slate-100 pt-4">
              {!resultBlob ? (
                <button
                  onClick={handleUnlock}
                  disabled={loading || !password}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Unlock className="w-4 h-4" />
                  {loading ? "Decrypting document..." : "Unlock PDF"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    PDF decrypted successfully!
                  </div>
                  <button
                    onClick={handleDownload}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Unlocked PDF
                  </button>
                  <button
                    onClick={() => {
                      setResultBlob(null);
                      setPassword("");
                    }}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Unlock another PDF
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolPageLayout>
  );
}
