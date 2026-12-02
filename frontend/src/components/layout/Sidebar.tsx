import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  History,
  BarChart3,
  Video,
  Users2,
  Settings,
  UploadCloud,
  Sparkles,
  Eye,
  Tv,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const { openImportModal, isDemoMode, toggleDemoMode, showCreatorTools } = useApp();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
      isActive
        ? 'bg-brand-500/10 text-white border-l-2 border-brand-500 font-semibold'
        : 'text-dark-textMuted hover:text-white hover:bg-dark-card/60'
    }`;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-dark-surface border-r border-dark-border flex flex-col justify-between transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 px-6 py-5 border-b border-dark-border">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 to-brand-400 text-white shadow-md shadow-brand-500/20">
              <span className="font-bold text-sm tracking-tighter">Y</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-white flex items-center gap-1">
                You<span className="text-brand-400">lytics</span>
              </span>
              <span className="text-[10px] text-dark-textDim tracking-wider uppercase font-medium">
                Analytics Platform
              </span>
            </div>
          </div>

          {/* Nav Items */}
          <div className="flex-1 px-4 py-5 space-y-6 overflow-y-auto">
            {/* Main */}
            <div className="space-y-1">
              <NavLink to="/" end className={navLinkClass} onClick={onClose}>
                <LayoutDashboard size={16} />
                <span>Overview</span>
              </NavLink>
            </div>

            {/* Personal Viewing Section */}
            <div className="space-y-1">
              <div className="px-3 pb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-dark-textDim uppercase tracking-wider">
                <Eye size={12} className="text-brand-400" />
                <span>Personal Viewing</span>
              </div>
              <NavLink to="/viewing/history" className={navLinkClass} onClick={onClose}>
                <History size={16} />
                <span>Viewing History</span>
              </NavLink>
              <NavLink to="/viewing/insights" className={navLinkClass} onClick={onClose}>
                <BarChart3 size={16} />
                <span>Viewing Insights</span>
              </NavLink>
            </div>

            {/* Creator Intelligence Section (optional — shown when enabled or connected) */}
            {showCreatorTools && (
              <div className="space-y-1">
                <div className="px-3 pb-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-dark-textDim uppercase tracking-wider">
                  <Tv size={12} className="text-brand-400" />
                  <span>Creator Intelligence</span>
                </div>
                <NavLink to="/creator" end className={navLinkClass} onClick={onClose}>
                  <LayoutDashboard size={16} />
                  <span>Creator Dashboard</span>
                </NavLink>
                <NavLink to="/creator/videos" className={navLinkClass} onClick={onClose}>
                  <Video size={16} />
                  <span>Videos</span>
                </NavLink>
                <NavLink to="/creator/audience" className={navLinkClass} onClick={onClose}>
                  <Users2 size={16} />
                  <span>Audience</span>
                </NavLink>
              </div>
            )}

            {/* Settings */}
            <div className="space-y-1">
              <div className="px-3 pb-1.5 text-[10px] font-semibold text-dark-textDim uppercase tracking-wider">
                Preferences
              </div>
              <NavLink to="/settings" className={navLinkClass} onClick={onClose}>
                <Settings size={16} />
                <span>Settings & Privacy</span>
              </NavLink>
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="p-4 border-t border-dark-border space-y-3 bg-dark-card/30">
            {/* Import Button */}
            <button
              onClick={() => {
                onClose();
                openImportModal();
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all shadow-sm shadow-brand-600/20"
            >
              <UploadCloud size={15} />
              <span>Import Takeout</span>
            </button>

            {/* Demo Mode Toggle Card */}
            <div className="p-2.5 rounded-lg bg-dark-surface border border-dark-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className={isDemoMode ? 'text-amber-400' : 'text-dark-textDim'} />
                <div className="flex flex-col">
                  <span className="text-[11px] font-semibold text-white">Demo Mode</span>
                  <span className="text-[9px] text-dark-textDim">
                    {isDemoMode ? 'Sample analytics active' : 'Real data only'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleDemoMode}
                className={`relative inline-flex h-4 w-8 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                  isDemoMode ? 'bg-amber-500' : 'bg-dark-border'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                    isDemoMode ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
