import React, { useState, useRef } from 'react';
import { X, UploadCloud, CheckCircle2, AlertTriangle, FileText, ExternalLink, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { ImportSummary } from '../../types';

export const TakeoutImportModal: React.FC = () => {
  const { isImportModalOpen, closeImportModal, showNotification } = useApp();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isImportModalOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const name = file.name.toLowerCase();
      if (!name.endsWith('.json') && !name.endsWith('.html') && !name.endsWith('.htm')) {
        setError('Please upload a valid watch-history JSON or HTML file exported from Google Takeout.');
        setSelectedFile(null);
        return;
      }
      setSelectedFile(file);
      setError(null);
      setSummary(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const name = file.name.toLowerCase();
      if (!name.endsWith('.json') && !name.endsWith('.html') && !name.endsWith('.htm')) {
        setError('Please upload a valid watch-history JSON or HTML file exported from Google Takeout.');
        return;
      }
      setSelectedFile(file);
      setError(null);
      setSummary(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setError(null);

    try {
      const result = await api.uploadWatchHistory(selectedFile);
      setSummary(result);
      showNotification(
        'success',
        `Successfully imported ${result.imported_records.toLocaleString()} new viewing records!`
      );
    } catch (err: any) {
      setError(err.message || 'An error occurred while parsing the file.');
    } finally {
      setIsUploading(false);
    }
  };

  const resetState = () => {
    setSelectedFile(null);
    setSummary(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-dark-surface border border-dark-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-border bg-dark-card/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <UploadCloud size={20} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Import YouTube Watch History</h2>
              <p className="text-xs text-dark-textMuted">Parse your personal viewing history exported from Google Takeout</p>
            </div>
          </div>
          <button
            onClick={() => {
              resetState();
              closeImportModal();
            }}
            className="p-1.5 rounded-lg text-dark-textMuted hover:text-white hover:bg-dark-card transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Instructions Box */}
          <div className="p-4 rounded-xl bg-dark-card border border-dark-border space-y-2.5 text-xs text-dark-textMuted">
            <div className="flex items-center justify-between text-white font-medium">
              <span className="flex items-center gap-1.5 text-xs text-brand-400 uppercase tracking-wider font-semibold">
                How to export from Google Takeout
              </span>
              <a
                href="https://takeout.google.com"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-brand-400 hover:text-brand-300 transition-colors"
              >
                Open Google Takeout <ExternalLink size={12} />
              </a>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-dark-textMuted">
              <li>Visit <strong>Google Takeout</strong> and click <em>Deselect all</em>.</li>
              <li>Scroll down to check only <strong>YouTube and YouTube Music</strong>.</li>
              <li>Click <em>Multiple formats</em> and choose <strong>JSON</strong> (or HTML).</li>
              <li>Click <em>All YouTube data included</em>, deselect all, and check only <strong>history</strong>.</li>
              <li>Generate the archive, download it, and upload <code className="text-brand-300">watch-history.json</code> below.</li>
            </ol>
            <div className="pt-1 text-[11px] text-dark-textDim">
              * Your file is processed entirely in your local database. It is never transmitted to external AI or telemetry services.
            </div>
          </div>

          {/* Upload Dropzone */}
          {!summary ? (
            <div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl cursor-pointer transition-all ${
                  selectedFile
                    ? 'border-brand-500/50 bg-brand-500/5'
                    : 'border-dark-border hover:border-dark-borderLight hover:bg-dark-card/40'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".json,.html,.htm"
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="flex flex-col items-center text-center">
                    <FileText size={36} className="text-brand-400 mb-2" />
                    <span className="text-sm font-semibold text-white">{selectedFile.name}</span>
                    <span className="text-xs text-dark-textMuted mt-1">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        resetState();
                      }}
                      className="text-xs text-rose-400 hover:underline mt-2"
                    >
                      Choose a different file
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center">
                    <UploadCloud size={36} className="text-dark-textDim mb-2" />
                    <span className="text-sm font-medium text-white">Click or drag & drop watch-history.json</span>
                    <span className="text-xs text-dark-textMuted mt-1">Supports JSON and HTML formats up to 500MB</span>
                  </div>
                )}
              </div>

              {error && (
                <div className="flex items-center gap-2 mt-3 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                  <AlertTriangle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          ) : (
            /* Import Summary Card */
            <div className="p-5 rounded-xl bg-dark-card border border-dark-border space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <CheckCircle2 size={18} />
                <span>Import Completed Successfully</span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-dark-surface border border-dark-border">
                  <span className="text-[11px] text-dark-textDim uppercase tracking-wider block">Total Parsed</span>
                  <span className="text-lg font-bold text-white">{summary.total_parsed.toLocaleString()}</span>
                </div>
                <div className="p-3 rounded-lg bg-dark-surface border border-dark-border">
                  <span className="text-[11px] text-dark-textDim uppercase tracking-wider block">New Records</span>
                  <span className="text-lg font-bold text-emerald-400">{summary.imported_records.toLocaleString()}</span>
                </div>
                <div className="p-3 rounded-lg bg-dark-surface border border-dark-border">
                  <span className="text-[11px] text-dark-textDim uppercase tracking-wider block">Duplicates Skipped</span>
                  <span className="text-lg font-bold text-dark-textMuted">{summary.duplicate_records.toLocaleString()}</span>
                </div>
                <div className="p-3 rounded-lg bg-dark-surface border border-dark-border">
                  <span className="text-[11px] text-dark-textDim uppercase tracking-wider block">Malformed / Ads</span>
                  <span className="text-lg font-bold text-amber-400">{summary.malformed_records.toLocaleString()}</span>
                </div>
              </div>

              {summary.earliest_timestamp && summary.latest_timestamp && (
                <div className="text-xs text-dark-textMuted bg-dark-surface p-3 rounded-lg border border-dark-border flex justify-between">
                  <span>Earliest: <strong className="text-white">{summary.earliest_timestamp.slice(0, 10)}</strong></span>
                  <span>Latest: <strong className="text-white">{summary.latest_timestamp.slice(0, 10)}</strong></span>
                </div>
              )}

              <p className="text-xs text-dark-textDim">
                * Repeat uploads are safely deduplicated. Existing records were not duplicated.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-dark-border bg-dark-card/50">
          <button
            type="button"
            onClick={() => {
              resetState();
              closeImportModal();
            }}
            className="px-4 py-2 text-xs font-medium text-dark-textMuted hover:text-white rounded-lg transition-colors"
          >
            {summary ? 'Close' : 'Cancel'}
          </button>

          {!summary ? (
            <button
              type="button"
              disabled={!selectedFile || isUploading}
              onClick={handleUpload}
              className={`flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold text-white transition-all ${
                selectedFile && !isUploading
                  ? 'bg-brand-600 hover:bg-brand-500 shadow-md shadow-brand-600/20'
                  : 'bg-dark-border text-dark-textDim cursor-not-allowed'
              }`}
            >
              {isUploading ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Processing Records...</span>
                </>
              ) : (
                <>
                  <UploadCloud size={14} />
                  <span>Start Import</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                resetState();
                closeImportModal();
                window.location.reload();
              }}
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-brand-600 hover:bg-brand-500 text-white transition-colors"
            >
              View Updated Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
