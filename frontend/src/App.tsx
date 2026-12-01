import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/layout/Layout';
import { OverviewPage } from './pages/OverviewPage';
import { ViewingHistoryPage } from './pages/ViewingHistoryPage';
import { ViewingInsightsPage } from './pages/ViewingInsightsPage';
import { CreatorDashboardPage } from './pages/CreatorDashboardPage';
import { CreatorVideosPage } from './pages/CreatorVideosPage';
import { CreatorAudiencePage } from './pages/CreatorAudiencePage';
import { SettingsPage } from './pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<OverviewPage />} />
            <Route path="viewing">
              <Route path="history" element={<ViewingHistoryPage />} />
              <Route path="insights" element={<ViewingInsightsPage />} />
            </Route>
            <Route path="creator">
              <Route index element={<CreatorDashboardPage />} />
              <Route path="videos" element={<CreatorVideosPage />} />
              <Route path="audience" element={<CreatorAudiencePage />} />
            </Route>
            <Route path="settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
