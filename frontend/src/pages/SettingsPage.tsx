import React, { useState, useEffect } from 'react';
import {
  Settings,
  Shield,
  Trash2,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sparkles,
  FileText,
  Lock,
} from 'lucide-react';
import { YoutubeIcon } from '../components/common/YoutubeIcon';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { SettingsInfo, ImportedFileItem } from '../types';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';

export const SettingsPage: React.FC = () => {
  const { isDemoMode, toggleDemoMode, showCreatorTools, toggleCreatorTools, openImportModal, authStatus, refreshAuthStatus, showNotification } = useApp();
  const [settingsInfo, setSettingsInfo] = useState<SettingsInfo | null>(null);
  const [importedFiles, setImportedFiles] = useState<ImportedFileItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isPurging, setIsPurging] = useState(false);
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [sInfo, files] = await Promise.all([
        api.getSettingsInfo(),
        api.getImportedFiles(),
      ]);
      setSettingsInfo(sInfo);
      setImportedFiles(files);
    } catch (err) {
      console.error('Failed to load settings', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [authStatus]);

  const handleDisconnect = async () => {
    try {
      setIsDisconnecting(true);
      await api.disconnectAccount();
      await refreshAuthStatus();
      showNotification('success', 'Google account successfully disconnected.');
      loadData();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to disconnect account.');
    } finally {
      setIsDisconnecting(false);
    }
  };

  const handleDeleteFile = async (fileId: number, filename: string) => {
    if (!window.confirm(`Delete imported file "${filename}" and all its records?`)) return;
    try {
      await api.deleteImportedFile(fileId);
      showNotification('success', `Removed file ${filename}`);
      loadData();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to delete file.');
    }
  };

  const handlePurgeAll = async () => {
    try {
      setIsPurging(true);
      await api.purgeAllUserData();
      await refreshAuthStatus();
      setShowPurgeConfirm(false);
      showNotification('success', 'All viewing history, imported files, and account credentials have been erased.');
      loadData();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to purge data.');
    } finally {
      setIsPurging(false);
    }
  };

  if (isLoading) {
    return <LoadingSkeleton rows={4} height="h-64" />;
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-white tracking-tight">Settings & Privacy</h1>
        <p className="text-xs text-dark-textMuted">
          Manage your workspace preferences, imported datasets, and privacy controls
        </p>
      </div>

      {/* SECTION 0: WORKSPACE PREFERENCES */}
      <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-white">Creator Studio Features (Optional)</h2>
            <p className="text-xs text-dark-textMuted">
              Show Creator Dashboard, Video Performance, Audience reports, and Google OAuth channel connection in navigation. Only needed if you upload videos to YouTube.
            </p>
          </div>
          <button
            type="button"
            onClick={toggleCreatorTools}
            className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              showCreatorTools ? 'bg-brand-600' : 'bg-dark-border'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                showCreatorTools ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* SECTION 1: GOOGLE ACCOUNT & OAUTH (SHOWN WHEN CREATOR TOOLS ENABLED OR CONNECTED) */}
      {(showCreatorTools || authStatus?.is_connected) && (
      <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20">
            <YoutubeIcon size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Google & YouTube Channel Connection</h2>
            <p className="text-xs text-dark-textMuted">
              Official YouTube Data API and YouTube Analytics API integration
            </p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-dark-surface border border-dark-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white">Connection Status:</span>
              {authStatus?.is_connected ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                  <CheckCircle2 size={13} /> Connected
                </span>
              ) : (
                <span className="text-[11px] font-medium text-dark-textDim">Not Connected</span>
              )}
            </div>

            {authStatus?.connected_channel && (
              <div className="text-xs text-dark-textMuted">
                Channel: <strong className="text-white">{authStatus.connected_channel.title}</strong>{' '}
                <span className="text-dark-textDim font-mono">({authStatus.connected_channel.channel_id})</span>
              </div>
            )}

            <div className="text-[11px] text-dark-textDim">
              Granted Scopes: {authStatus?.is_connected ? 'youtube.readonly, yt-analytics.readonly' : 'None'}
            </div>
          </div>

          <div>
            {authStatus?.is_connected ? (
              <button
                onClick={handleDisconnect}
                disabled={isDisconnecting}
                className="px-4 py-2 rounded-lg bg-dark-card hover:bg-rose-950/40 border border-dark-border hover:border-rose-500/40 text-xs font-semibold text-rose-400 transition-colors"
              >
                {isDisconnecting ? 'Disconnecting...' : 'Disconnect Account'}
              </button>
            ) : (
              <a
                href="/creator"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors shadow-sm shadow-red-600/20"
              >
                <YoutubeIcon size={14} />
                <span>Connect Channel</span>
              </a>
            )}
          </div>
        </div>
      </div>
      )}

      {/* SECTION 2: IMPORTED TAKEOUT FILES MANAGEMENT */}
      <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <FileText size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Imported History Management</h2>
              <p className="text-xs text-dark-textMuted">
                {settingsInfo?.imported_records_count.toLocaleString() || 0} total records stored locally
              </p>
            </div>
          </div>

          <button
            onClick={openImportModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors"
          >
            <UploadCloud size={13} />
            <span>Upload New</span>
          </button>
        </div>

        {importedFiles.length > 0 ? (
          <div className="space-y-2">
            {importedFiles.map((f) => (
              <div
                key={f.id}
                className="p-3.5 rounded-xl bg-dark-surface border border-dark-border flex items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{f.filename}</span>
                    <span className="uppercase text-[10px] px-1.5 py-0.2 bg-dark-card rounded text-dark-textDim">
                      {f.file_format}
                    </span>
                  </div>
                  <div className="text-[11px] text-dark-textDim flex items-center gap-2">
                    <span>{f.imported_records.toLocaleString()} records ingested</span>
                    <span>•</span>
                    <span>{f.duplicate_records.toLocaleString()} duplicates skipped</span>
                    <span>•</span>
                    <span>{(f.file_size_bytes / (1024 * 1024)).toFixed(2)} MB</span>
                  </div>
                </div>

                <button
                  onClick={() => handleDeleteFile(f.id, f.filename)}
                  className="p-2 text-dark-textDim hover:text-rose-400 rounded-lg hover:bg-dark-card transition-colors"
                  title="Delete file"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 rounded-xl bg-dark-surface border border-dark-border border-dashed text-center text-xs text-dark-textDim">
            No Google Takeout files imported yet. Click &quot;Upload New&quot; to import your watch history.
          </div>
        )}
      </div>

      {/* SECTION 3: PRIVACY & DATA TRANSPARENCY */}
      <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Shield size={18} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Privacy & Honest Data Guarantee</h2>
            <p className="text-xs text-dark-textMuted">Youlytics security and privacy architecture</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-xl bg-dark-surface border border-dark-border space-y-1">
            <span className="text-white font-medium block">Local Storage Only</span>
            <p className="text-dark-textDim">
              All parsed viewing history is persisted in your local SQLite database. It is never transmitted to cloud servers.
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-dark-surface border border-dark-border space-y-1">
            <span className="text-white font-medium block">Zero AI Sharing</span>
            <p className="text-dark-textDim">
              Your viewing habits are strictly private and never sent to external AI vendors or third-party telemetry.
            </p>
          </div>
        </div>
      </div>

      {/* SECTION 4: DANGER ZONE (PURGE ALL DATA) */}
      <div className="p-6 rounded-2xl bg-dark-card border border-rose-500/20 space-y-4">
        <div className="flex items-center gap-2.5 text-rose-400">
          <Trash2 size={18} />
          <h2 className="text-sm font-semibold text-white">Danger Zone</h2>
        </div>

        <p className="text-xs text-dark-textMuted">
          Permanently delete all viewing history, imported files, connected channel information, and OAuth credentials. This action cannot be undone.
        </p>

        {!showPurgeConfirm ? (
          <button
            onClick={() => setShowPurgeConfirm(true)}
            className="px-4 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-xs font-semibold transition-colors"
          >
            Purge All Data
          </button>
        ) : (
          <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/30 space-y-3">
            <div className="flex items-center gap-2 text-rose-400 text-xs font-semibold">
              <AlertTriangle size={15} />
              <span>Are you completely sure? This will permanently wipe your database records.</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePurgeAll}
                disabled={isPurging}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isPurging ? 'Purging...' : 'Yes, Delete Everything'}
              </button>
              <button
                onClick={() => setShowPurgeConfirm(false)}
                className="px-4 py-2 rounded-lg bg-dark-surface border border-dark-border text-dark-textMuted hover:text-white text-xs font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
