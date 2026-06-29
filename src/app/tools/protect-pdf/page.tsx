"use client";

import { useState } from "react";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, Lock, ShieldAlert, CheckCircle2, Settings } from "lucide-react";

export default function ProtectPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState("");
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);

  // Password Options
  const [userPassword, setUserPassword] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowModifying, setAllowModifying] = useState(true);
  const [allowCopying, setAllowCopying] = useState(true);
  const [allowFillingForms, setAllowFillingForms] = useState(true);

  const file = files[0] || null;

  const handleProtect = async () => {
    if (!file || !userPassword) return;
    setLoading(true);
    setProgress(15);
    setProgressText("Reading file bytes...");
    setResultBlob(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("userPassword", userPassword);
      formData.append("ownerPassword", ownerPassword);
      formData.append("allowPrinting", String(allowPrinting));
      formData.append("allowModifying", String(allowModifying));
      formData.append("allowCopying", String(allowCopying));
      formData.append("allowFillingForms", String(allowFillingForms));

      setProgress(45);
      setProgressText("Uploading to secure memory buffer...");

      const response = await fetch("/api/pdf/protect", {
        method: "POST",
        body: formData,
      });

      setProgress(75);
      setProgressText("Applying AES-256 standard security...");

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to protect PDF.");
      }

      const blob = await response.blob();
      setProgress(100);
      setProgressText("Encryption complete!");
      setResultBlob(blob);
    } catch (err: any) {
      console.error("Protect PDF error:", err);
      alert(err.message || "Failed to password protect the PDF.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!resultBlob || !file) return;
    downloadFile(resultBlob, `protected_${file.name}`, "application/pdf");
  };

  return (
    <ToolPageLayout
      title="Protect PDF"
      description="Encrypt your PDF document with a secure password and restrict permissions for printing, editing, and copying content."
      category="security"
      loading={loading}
      progress={progress}
      progressText={progressText}
      success={!!resultBlob}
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
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Settings className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Security Options</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to configure password options.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Passwords */}
            <div className="space-y-3">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Open Password (Required)
                </label>
                <input
                  type="password"
                  placeholder="Password required to view document"
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Permissions/Owner Password (Optional)
                </label>
                <input
                  type="password"
                  placeholder="Password required to edit permissions"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
            </div>

            {/* Permissions Checkboxes */}
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 space-y-2.5">
              <span className="font-bold text-slate-700 block mb-1">Document Permissions</span>
              
              <label className="flex items-center gap-2 text-slate-650 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowPrinting}
                  onChange={(e) => setAllowPrinting(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500 accent-teal-600"
                />
                Allow printing
              </label>

              <label className="flex items-center gap-2 text-slate-650 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowCopying}
                  onChange={(e) => setAllowCopying(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500 accent-teal-600"
                />
                Allow copying text & graphics
              </label>

              <label className="flex items-center gap-2 text-slate-650 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowModifying}
                  onChange={(e) => setAllowModifying(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500 accent-teal-600"
                />
                Allow modifications (editing)
              </label>

              <label className="flex items-center gap-2 text-slate-650 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowFillingForms}
                  onChange={(e) => setAllowFillingForms(e.target.checked)}
                  className="rounded text-teal-600 focus:ring-teal-500 accent-teal-600"
                />
                Allow form field filling
              </label>
            </div>

            {/* Important Warning Banner */}
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5 flex gap-2.5 text-rose-800 leading-normal">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">Important Security Notice:</span>
                <p className="text-[10px] mt-0.5 text-rose-700">
                  You must remember the Open Password. It cannot be recovered or reset if lost.
                </p>
              </div>
            </div>

            {/* Privacy note */}
            <p className="text-[10px] text-slate-400 text-center leading-normal">
              Note: To apply secure password standard encryption (AES-256), this file is processed temporarily in-memory on our server and is never stored or logged.
            </p>

            {/* Actions */}
            <div className="border-t border-slate-100 pt-4">
              {!resultBlob ? (
                <button
                  onClick={handleProtect}
                  disabled={loading || !userPassword}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <Lock className="w-4 h-4" />
                  {loading ? "Encrypting file..." : "Protect PDF"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    PDF encrypted successfully!
                  </div>
                  <button
                    onClick={handleDownload}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Protected PDF
                  </button>
                  <button
                    onClick={() => {
                      setResultBlob(null);
                      setUserPassword("");
                      setOwnerPassword("");
                    }}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Protect another PDF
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
