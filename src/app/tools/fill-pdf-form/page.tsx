"use client";

import { useState, useEffect } from "react";
import { PDFDocument, PDFTextField, PDFCheckBox, PDFDropdown } from "pdf-lib";
import FileDropzone from "@/components/FileDropzone";
import ToolPageLayout from "@/components/ToolPageLayout";
import { downloadFile } from "@/utils/download";
import { Play, ArrowDown, FormInput, FileCheck, CheckCircle2 } from "lucide-react";

interface FormFieldData {
  name: string;
  type: "TEXT" | "CHECKBOX" | "DROPDOWN" | "UNKNOWN";
  label: string;
  value: string | boolean;
  options?: string[]; // Choice options for dropdowns
}

export default function FillPdfForm() {
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [fields, setFields] = useState<FormFieldData[]>([]);
  const [flatten, setFlatten] = useState(true);
  const [resultUrl, setResultUrl] = useState<string | null>(null);

  const file = files[0] || null;

  // Scan PDF for form fields when loaded
  useEffect(() => {
    if (!file) {
      setFields([]);
      setResultUrl(null);
      return;
    }

    const scanFormFields = async () => {
      setScanning(true);
      try {
        const buffer = await file.arrayBuffer();
        const pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
        const form = pdfDoc.getForm();
        const pdfFields = form.getFields();

        const detectedFields: FormFieldData[] = [];

        for (const f of pdfFields) {
          const name = f.getName();
          let type: FormFieldData["type"] = "UNKNOWN";
          let val: string | boolean = "";
          let options: string[] = [];

          if (f instanceof PDFTextField) {
            type = "TEXT";
            val = f.getText() || "";
          } else if (f instanceof PDFCheckBox) {
            type = "CHECKBOX";
            val = f.isChecked();
          } else if (f instanceof PDFDropdown) {
            type = "DROPDOWN";
            val = f.getSelected()[0] || "";
            options = f.getOptions();
          }

          if (type !== "UNKNOWN") {
            detectedFields.push({
              name,
              type,
              label: name.replace(/([A-Z])/g, " $1").trim(), // Humanize name
              value: val,
              options,
            });
          }
        }

        setFields(detectedFields);
      } catch (err) {
        console.error("Error scanning PDF form fields:", err);
      } finally {
        setScanning(false);
      }
    };

    scanFormFields();
  }, [file]);

  const handleFieldChange = (name: string, value: string | boolean) => {
    setFields((prev) =>
      prev.map((f) => (f.name === name ? { ...f, value } : f))
    );
    setResultUrl(null);
  };

  const handleFillSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setResultUrl(null);

    try {
      const buffer = await file.arrayBuffer();
      const pdfDoc = await PDFDocument.load(buffer);
      const form = pdfDoc.getForm();

      // Populate values
      for (const field of fields) {
        try {
          if (field.type === "TEXT") {
            const txt = form.getTextField(field.name);
            txt.setText(field.value as string);
          } else if (field.type === "CHECKBOX") {
            const chk = form.getCheckBox(field.name);
            if (field.value === true) {
              chk.check();
            } else {
              chk.uncheck();
            }
          } else if (field.type === "DROPDOWN") {
            const drop = form.getDropdown(field.name);
            drop.select(field.value as string);
          }
        } catch (fieldErr) {
          console.warn(`Could not set field value for ${field.name}:`, fieldErr);
        }
      }

      // Flatten fields if requested
      if (flatten) {
        form.flatten();
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
    } catch (err) {
      console.error("Error saving filled PDF:", err);
      alert("Failed to fill PDF form. Make sure the file is editable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolPageLayout
      title="Fill PDF Form"
      description="Scan and fill interactive AcroForm fields (text boxes, drop-downs, and checkboxes) directly inside your browser."
      category="edit"
      fileSection={
        <div className="space-y-6 flex-1 flex flex-col justify-center">
          <FileDropzone
            accept="application/pdf"
            acceptLabel="Fillable PDF file"
            multiple={false}
            files={files}
            onFilesSelected={setFiles}
            onClear={() => {
              setFiles([]);
              setFields([]);
              setResultUrl(null);
            }}
            loading={loading || scanning}
          />

          {scanning && (
            <div className="space-y-2 text-center py-6">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto"></div>
              <p className="text-sm font-semibold text-slate-700">Scanning for fillable fields...</p>
            </div>
          )}

          {/* Form input render grid */}
          {!scanning && file && fields.length > 0 && (
            <div className="space-y-4">
              <div className="border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Fillable Document Fields
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto p-4 border border-slate-150 rounded-xl bg-slate-50/50">
                {fields.map((field) => (
                  <div key={field.name} className="space-y-1.5 text-xs">
                    <label className="font-bold text-slate-700 block truncate">
                      {field.label} <span className="text-[9px] font-mono text-slate-400">({field.name})</span>
                    </label>
                    
                    {field.type === "TEXT" && (
                      <input
                        type="text"
                        value={field.value as string}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        className="block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:ring-1 focus:ring-teal-500 focus:border-teal-500 shadow-xs"
                      />
                    )}

                    {field.type === "CHECKBOX" && (
                      <div className="flex items-center gap-2 h-9">
                        <input
                          id={`chk-${field.name}`}
                          type="checkbox"
                          checked={field.value as boolean}
                          onChange={(e) => handleFieldChange(field.name, e.target.checked)}
                          className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500 cursor-pointer"
                        />
                        <span className="text-xs text-slate-500">Yes / Active</span>
                      </div>
                    )}

                    {field.type === "DROPDOWN" && (
                      <select
                        value={field.value as string}
                        onChange={(e) => handleFieldChange(field.name, e.target.value)}
                        className="block w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-800 focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                      >
                        {field.options?.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!scanning && file && fields.length === 0 && (
            <div className="rounded-xl bg-amber-50 p-4 border border-amber-200 text-center text-xs text-amber-800 flex items-center justify-center gap-2">
              <span>No fillable AcroForm fields were detected in this PDF. Make sure it's an interactive form.</span>
            </div>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <FormInput className="w-4 h-4 text-teal-600" />
          <h3 className="text-base font-bold text-slate-900">Form Options</h3>
        </div>

        {!file ? (
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200 text-center text-xs text-slate-500">
            Upload a PDF file to begin form fill operations.
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Form settings */}
            <div className="flex items-center gap-2">
              <input
                id="flatten-form"
                type="checkbox"
                checked={flatten}
                onChange={(e) => setFlatten(e.target.checked)}
                className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500 cursor-pointer"
              />
              <label htmlFor="flatten-form" className="font-medium text-slate-700 cursor-pointer select-none">
                Flatten form fields (makes values permanent)
              </label>
            </div>

            <div className="border-t border-slate-100 pt-4">
              {!resultUrl ? (
                <button
                  onClick={handleFillSubmit}
                  disabled={loading || scanning || fields.length === 0}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 shadow-md text-sm transition-all hover:scale-[1.01] disabled:opacity-50"
                >
                  <FileCheck className="w-4 h-4" />
                  {loading ? "Saving fields..." : "Fill PDF Form"}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-teal-50 p-3.5 border border-teal-200 text-center font-semibold text-teal-800 flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    Form filled successfully!
                  </div>
                  <a
                    href={resultUrl}
                    download={`filled_${file.name}`}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white font-semibold py-3 text-sm shadow-md transition-all hover:scale-[1.01]"
                  >
                    <ArrowDown className="w-4 h-4" />
                    Download Filled PDF
                  </a>
                  <button
                    onClick={() => setResultUrl(null)}
                    className="w-full font-semibold text-slate-500 hover:text-teal-600 transition-all text-center"
                  >
                    Edit form entries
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
