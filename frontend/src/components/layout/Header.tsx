import React from 'react';
import { Menu, Sparkles, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { YoutubeIcon } from '../common/YoutubeIcon';
import { useApp } from '../../context/AppContext';
import { Link } from 'react-router-dom';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onToggleSidebar }) => {
  const { isDemoMode, toggleDemoMode, authStatus, showCreatorTools, notifications, dismissNotification } = useApp();

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-dark-bg/80 backdrop-blur-md border-b border-dark-border px-4 lg:px-8 flex items-center justify-between">
        {/* Left: Mobile Toggle & Brand indicator */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg text-dark-textMuted hover:text-white hover:bg-dark-card lg:hidden"
          >
            <Menu size={20} />
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          {/* Demo Mode Badge */}
          {isDemoMode && (
            <div
              onClick={toggleDemoMode}
              title="Click to toggle Demo Mode"
              className="cursor-pointer flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium hover:bg-amber-500/20 transition-colors"
            >
              <Sparkles size={12} />
              <span>Demo Mode</span>
            </div>
          )}

          {/* Connected YouTube Channel or Connect Button (only shown when Creator Tools enabled) */}
          {authStatus?.is_connected && authStatus.connected_channel ? (
            <Link
              to="/settings"
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border hover:border-dark-borderLight transition-colors"
            >
              {authStatus.connected_channel.thumbnail_url ? (
                <img
                  src={authStatus.connected_channel.thumbnail_url}
                  alt={authStatus.connected_channel.title}
                  className="w-5 h-5 rounded-full object-cover"
                />
              ) : (
                <YoutubeIcon size={16} className="text-red-500" />
              )}
              <span className="text-xs font-medium text-white max-w-[120px] truncate">
                {authStatus.connected_channel.title}
              </span>
              <CheckCircle2 size={13} className="text-emerald-400" />
            </Link>
          ) : showCreatorTools ? (
            <Link
              to="/creator"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-card border border-dark-border hover:border-dark-borderLight text-xs text-dark-textMuted hover:text-white transition-colors"
            >
              <YoutubeIcon size={15} className="text-dark-textDim" />
              <span className="hidden sm:inline">Connect Channel</span>
            </Link>
          ) : null}
        </div>
      </header>

      {/* Floating Notifications */}
      {notifications.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3.5 rounded-xl border text-xs shadow-lg flex items-start justify-between gap-3 animate-in slide-in-from-bottom-2 duration-200 ${
                n.type === 'success'
                  ? 'bg-dark-card border-emerald-500/30 text-emerald-300'
                  : n.type === 'error'
                  ? 'bg-dark-card border-rose-500/30 text-rose-300'
                  : 'bg-dark-card border-brand-500/30 text-brand-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {n.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
                <span>{n.message}</span>
              </div>
              <button
                onClick={() => dismissNotification(n.id)}
                className="text-dark-textDim hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};
