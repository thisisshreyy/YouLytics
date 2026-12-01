import {
  OAuthStatus,
  ViewingAnalyticsResponse,
  PaginatedViewingHistory,
  ImportSummary,
  CreatorDashboardResponse,
  VideoPerformanceItem,
  AudienceReport,
  ImportedFileItem,
  SettingsInfo
} from '../types';

const API_BASE = '';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let errorDetail = `Request failed with status ${response.status}`;
    try {
      const errData = await response.json();
      if (errData.detail) errorDetail = errData.detail;
    } catch {
      // ignore
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  // Auth & OAuth
  getAuthStatus: () => fetchJson<OAuthStatus>('/auth/status'),
  
  getLoginUrl: () => fetchJson<{ authorization_url?: string; configured: boolean; message?: string }>('/auth/login'),
  
  disconnectAccount: () => fetchJson<{ status: string; message: string }>('/auth/disconnect', { method: 'POST' }),

  // Personal Viewing
  getViewingAnalytics: (startDate?: string, endDate?: string, demo?: boolean) => {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (demo !== undefined) params.append('demo', String(demo));
    const qs = params.toString();
    return fetchJson<ViewingAnalyticsResponse>(`/viewing/analytics${qs ? `?${qs}` : ''}`);
  },

  getViewingHistory: (params: {
    page?: number;
    pageSize?: number;
    search?: string;
    channel?: string;
    topic?: string;
    onlyRevisits?: boolean;
    startDate?: string;
    endDate?: string;
  }) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', String(params.page));
    if (params.pageSize) query.append('page_size', String(params.pageSize));
    if (params.search) query.append('search', params.search);
    if (params.channel) query.append('channel', params.channel);
    if (params.topic) query.append('topic', params.topic);
    if (params.onlyRevisits) query.append('only_revisits', 'true');
    if (params.startDate) query.append('start_date', params.startDate);
    if (params.endDate) query.append('end_date', params.endDate);
    return fetchJson<PaginatedViewingHistory>(`/viewing/history?${query.toString()}`);
  },

  getImportedFiles: () => fetchJson<ImportedFileItem[]>('/viewing/files'),

  uploadWatchHistory: async (file: File): Promise<ImportSummary> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${API_BASE}/viewing/import`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) {
      let err = 'Failed to upload watch history.';
      try {
        const data = await response.json();
        if (data.detail) err = data.detail;
      } catch {
        // ignore
      }
      throw new Error(err);
    }
    return response.json();
  },

  deleteImportedFile: (fileId: number) =>
    fetchJson<{ status: string; message: string }>(`/viewing/files/${fileId}`, { method: 'DELETE' }),

  clearAllViewingHistory: () =>
    fetchJson<{ status: string; message: string }>('/viewing/clear', { method: 'DELETE' }),

  // Creator Analytics
  getCreatorDashboard: (dateRange: string = '28d', demo?: boolean) => {
    const params = new URLSearchParams({ date_range: dateRange });
    if (demo !== undefined) params.append('demo', String(demo));
    return fetchJson<CreatorDashboardResponse>(`/creator/dashboard?${params.toString()}`);
  },

  getCreatorVideos: (demo?: boolean) => {
    const params = new URLSearchParams();
    if (demo !== undefined) params.append('demo', String(demo));
    const qs = params.toString();
    return fetchJson<VideoPerformanceItem[]>(`/creator/videos${qs ? `?${qs}` : ''}`);
  },

  getCreatorAudience: (dateRange: string = '28d', demo?: boolean) => {
    const params = new URLSearchParams({ date_range: dateRange });
    if (demo !== undefined) params.append('demo', String(demo));
    return fetchJson<AudienceReport>(`/creator/audience?${params.toString()}`);
  },

  // Demo Mode
  getDemoStatus: () => fetchJson<{ demo_mode: boolean }>('/demo/status'),
  
  toggleDemoMode: () => fetchJson<{ status: string; demo_mode: boolean; message: string }>('/demo/toggle', { method: 'POST' }),

  // Settings & Privacy
  getSettingsInfo: () => fetchJson<SettingsInfo>('/settings/info'),
  
  purgeAllUserData: () => fetchJson<{ status: string; message: string }>('/settings/purge-all', { method: 'DELETE' }),
};
