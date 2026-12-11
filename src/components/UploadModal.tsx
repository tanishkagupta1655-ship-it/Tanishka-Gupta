import React, { useRef, useState } from 'react';
import { FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { DatasetMetadata } from '../types/hr';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFileSelected: (file: File) => Promise<void>;
  onResetBuiltIn: () => void;
  datasetMeta: DatasetMetadata;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onFileSelected,
  onResetBuiltIn,
  datasetMeta,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFiles = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsParsing(true);
    try {
      await onFileSelected(file);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to parse the selected file.'
      );
    } finally {
      setIsParsing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070B16]/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#151E3B]/95 backdrop-blur-xl border border-white/[0.14] shadow-[0_24px_60px_rgba(4,8,20,0.65)] overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h3
              id="upload-modal-title"
              className="text-base font-bold text-white"
            >
              Upload HR Attrition Dataset
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Supports .xlsx, .xls, and .csv files. Replaces built-in data across all charts and insights.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="p-2 rounded-xl text-[#94A3B8] hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              void handleFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            className={`rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-150 ${
              isDragging
                ? 'border-[#60A5FA] bg-[#3563F6]/15'
                : 'border-white/[0.16] bg-white/[0.03] hover:border-[#60A5FA]/60 hover:bg-white/[0.06]'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => void handleFiles(e.target.files)}
            />
            <div className="mx-auto w-11 h-11 rounded-xl bg-[#3563F6]/20 border border-[#60A5FA]/30 text-[#60A5FA] flex items-center justify-center mb-3">
              {isParsing ? (
                <FileSpreadsheet className="w-5 h-5" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <div className="text-sm font-semibold text-white">
              {isParsing
                ? 'Reading workbook and calculating metrics...'
                : 'Click to browse or drag & drop your Excel / CSV file'}
            </div>
            <div className="text-xs text-[#94A3B8] mt-1.5">
              For workbooks, <span className="font-mono text-[#E8E9FF]">Employee_Data</span> and{' '}
              <span className="font-mono text-[#E8E9FF]">Data_Dictionary</span> sheets are automatically detected.
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-[#FB7185]/35 bg-[#FB7185]/12 px-3.5 py-2.5 text-xs text-[#FDA4AF]">
              {errorMsg}
            </div>
          )}

          <div className="rounded-xl bg-white/[0.04] border border-white/[0.08] px-4 py-3 flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <div className="text-[#94A3B8]">Active dataset</div>
              <div className="font-medium text-white truncate">
                {datasetMeta.sourceName} ({datasetMeta.recordCount.toLocaleString()} rows)
              </div>
            </div>
            {!datasetMeta.isBuiltIn && (
              <button
                type="button"
                onClick={() => {
                  onResetBuiltIn();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.14] bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#60A5FA]" />
                Restore Built-in Data
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
