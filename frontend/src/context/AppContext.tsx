import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { OAuthStatus } from '../types';
import { api } from '../services/api';

interface Notification {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextType {
  isDemoMode: boolean;
  toggleDemoMode: () => Promise<void>;
  showCreatorTools: boolean;
  toggleCreatorTools: () => void;
  authStatus: OAuthStatus | null;
  isLoadingAuth: boolean;
  refreshAuthStatus: () => Promise<void>;
  isImportModalOpen: boolean;
  openImportModal: () => void;
  closeImportModal: () => void;
  notifications: Notification[];
  showNotification: (type: 'success' | 'error' | 'info', message: string) => void;
  dismissNotification: (id: string) => void;
}

const CREATOR_TOOLS_KEY = 'youlytics_show_creator';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [showCreatorTools, setShowCreatorTools] = useState<boolean>(() => {
    try {
      return localStorage.getItem(CREATOR_TOOLS_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [authStatus, setAuthStatus] = useState<OAuthStatus | null>(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setNotifications((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      dismissNotification(id);
    }, 5000);
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const refreshAuthStatus = async () => {
    try {
      setIsLoadingAuth(true);
      const status = await api.getAuthStatus();
      setAuthStatus(status);
      setIsDemoMode(status.demo_mode);
      if (status.is_connected) {
        setShowCreatorTools(true);
      }
    } catch {
      setIsDemoMode(true);
    } finally {
      setIsLoadingAuth(false);
    }
  };

  useEffect(() => {
    refreshAuthStatus();
  }, []);

  const toggleDemoMode = async () => {
    try {
      const res = await api.toggleDemoMode();
      setIsDemoMode(res.demo_mode);
      showNotification('info', res.message);
    } catch {
      setIsDemoMode((prev) => !prev);
      showNotification('info', `Demo mode toggled to ${!isDemoMode ? 'Active' : 'Inactive'}`);
    }
  };

  const toggleCreatorTools = () => {
    setShowCreatorTools((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(CREATOR_TOOLS_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      showNotification(
        'info',
        next ? 'Creator Studio tools enabled in sidebar.' : 'Creator Studio tools hidden. Focused on Personal Viewing.'
      );
      return next;
    });
  };

  return (
    <AppContext.Provider
      value={{
        isDemoMode,
        toggleDemoMode,
        showCreatorTools,
        toggleCreatorTools,
        authStatus,
        isLoadingAuth,
        refreshAuthStatus,
        isImportModalOpen,
        openImportModal: () => setIsImportModalOpen(true),
        closeImportModal: () => setIsImportModalOpen(false),
        notifications,
        showNotification,
        dismissNotification,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
