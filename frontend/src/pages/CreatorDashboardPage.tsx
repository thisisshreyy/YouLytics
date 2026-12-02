import React, { useState, useEffect } from 'react';
import {
  Tv,
  TrendingUp,
  Clock,
  ThumbsUp,
  MessageSquare,
  Share2,
  Users2,
  ExternalLink,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { YoutubeIcon } from '../components/common/YoutubeIcon';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { CreatorDashboardResponse } from '../types';
import { StatCard } from '../components/common/StatCard';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';

export const CreatorDashboardPage: React.FC = () => {
  const { authStatus, isDemoMode, toggleDemoMode, refreshAuthStatus, showNotification } = useApp();
  const [data, setData] = useState<CreatorDashboardResponse | null>(null);
  const [dateRange, setDateRange] = useState<'7d' | '28d' | '90d' | '365d'>('28d');
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    // Check URL search params for OAuth callback status
    const params = new URLSearchParams(window.location.search);
    if (params.get('oauth_error')) {
      setAuthError(`OAuth authorization error: ${params.get('oauth_error')}`);
    }
  }, []);

  const fetchCreatorData = async () => {
    try {
      setIsLoading(true);
      const res = await api.getCreatorDashboard(dateRange);
      setData(res);
    } catch (err) {
      console.error('Failed to load creator dashboard', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCreatorData();
  }, [dateRange, isDemoMode, authStatus?.is_connected]);

  const handleConnectGoogle = async () => {
    try {
      setIsConnecting(true);
      const res = await api.getLoginUrl();
      if (res.authorization_url) {
        window.location.href = res.authorization_url;
      } else {
        setAuthError(res.message || 'Google OAuth is not configured on the backend. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to backend/.env');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Failed to initiate Google OAuth flow.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await api.disconnectAccount();
      await refreshAuthStatus();
      showNotification('info', 'Disconnected Google account. You can connect a different account now.');
      fetchCreatorData();
    } catch (err: any) {
      showNotification('error', err.message || 'Failed to disconnect account.');
    }
  };

  if (isLoading) {
    return <LoadingSkeleton rows={4} height="h-64" />;
  }

  const channel = data?.channel;
  const metrics = data?.metrics;

  return (
    <div className="space-y-8">
      {/* OAuth Banner if not connected */}
      {!authStatus?.is_connected && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-red-950/20 via-dark-card to-dark-surface border border-red-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <YoutubeIcon size={20} className="text-red-500" />
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Connect YouTube Channel
              </h2>
              {data?.is_demo && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                  <Sparkles size={10} /> Demo Preview Active
                </span>
              )}
            </div>
            <p className="text-xs text-dark-textMuted max-w-xl">
              Authenticate with Google to pull verified, official metrics via the YouTube Data API v3 and YouTube Analytics API. We use strict read-only permissions (<code className="text-dark-textDim">youtube.readonly</code>, <code className="text-dark-textDim">yt-analytics.readonly</code>).
            </p>
          </div>

          <button
            onClick={handleConnectGoogle}
            disabled={isConnecting}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-all shadow-md shadow-red-600/20 self-start md:self-auto disabled:opacity-50"
          >
            {isConnecting ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : (
              <YoutubeIcon size={15} />
            )}
            <span>Connect with Google</span>
          </button>
        </div>
      )}

      {authError && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs flex items-start gap-3">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-400" />
          <div className="space-y-1">
            <span className="font-semibold block">Configuration Note</span>
            <span>{authError}</span>
            <div className="text-[11px] text-dark-textMuted">
              You can explore all creator dashboards immediately in Demo Mode. To connect real channels, configure your Google Cloud credentials in <code className="text-white">backend/.env</code>.
            </div>
          </div>
        </div>
      )}

      {/* Channel Header Profile Card or Disconnected Empty State */}
      {!channel && !data?.is_demo ? (
        <EmptyState
          icon={<YoutubeIcon size={26} className="text-red-500" />}
          title="No Creator Channel Connected"
          description="Creator Studio is only needed if you publish videos to a YouTube channel. If you only want insights on videos you watch, use Personal Viewing in the sidebar."
          actionText="Enable Demo Preview"
          onAction={toggleDemoMode}
        />
      ) : (
        <>
      {channel && (
        <div className="p-6 rounded-2xl bg-dark-card border border-dark-border flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {channel.thumbnail_url ? (
              <img
                src={channel.thumbnail_url}
                alt={channel.title}
                className="w-16 h-16 rounded-2xl object-cover border border-dark-border"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-dark-surface border border-dark-border flex items-center justify-center text-red-500">
                <YoutubeIcon size={32} />
              </div>
            )}
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-white tracking-tight">{channel.title}</h2>
                <CheckCircle2 size={16} className="text-emerald-400" />
                {authStatus?.is_connected && authStatus?.email && authStatus.email !== 'local_user@youlytics.app' && (
                  <span className="text-[11px] font-mono text-dark-textMuted bg-dark-surface border border-dark-border px-2 py-0.5 rounded-full">
                    {authStatus.email}
                  </span>
                )}
              </div>
              <p className="text-xs text-dark-textMuted max-w-lg line-clamp-1">
                {channel.custom_url || `@${channel.title.toLowerCase().replace(/\s+/g, '')}`}
                {channel.description && ` • ${channel.description}`}
              </p>
              <div className="flex items-center gap-4 pt-1 text-xs text-dark-textDim">
                <span>
                  <strong className="text-white">{(channel.subscriber_count || 0).toLocaleString()}</strong> Subscribers
                </span>
                <span>•</span>
                <span>
                  <strong className="text-white">{(channel.view_count || 0).toLocaleString()}</strong> Total Lifetime Views
                </span>
                <span>•</span>
                <span>
                  <strong className="text-white">{(channel.video_count || 0).toLocaleString()}</strong> Uploads
                </span>
              </div>
            </div>
          </div>

          {/* Date Range Tabs + Switch Account */}
          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            {authStatus?.is_connected && (
              <button
                onClick={handleDisconnect}
                className="px-3 py-1.5 rounded-xl bg-dark-surface hover:bg-dark-border border border-dark-border text-xs font-medium text-dark-textMuted hover:text-white transition-colors"
              >
                Switch / Disconnect
              </button>
            )}
            <div className="flex items-center gap-1 bg-dark-surface p-1 rounded-xl border border-dark-border">
              {(['7d', '28d', '90d', '365d'] as const).map((range) => (
                <button
                  key={range}
                  onClick={() => setDateRange(range)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    dateRange === range
                      ? 'bg-brand-600 text-white font-semibold'
                      : 'text-dark-textMuted hover:text-white hover:bg-dark-card'
                  }`}
                >
                  Last {range}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Verified Views"
          value={(metrics?.views || 0).toLocaleString()}
          subtitle={`Over last ${dateRange}`}
          icon={<TrendingUp size={16} />}
        />
        <StatCard
          title="Watch Time (Hours)"
          value={((metrics?.estimated_minutes_watched || 0) / 60).toFixed(1)}
          subtitle={`Avg duration: ${Math.floor((metrics?.average_view_duration_seconds || 0) / 60)}m ${Math.floor((metrics?.average_view_duration_seconds || 0) % 60)}s`}
          icon={<Clock size={16} />}
          badge={{ text: 'Engagement', variant: 'emerald' }}
        />
        <StatCard
          title="Net Subscribers"
          value={`${(metrics?.net_subscribers || 0) > 0 ? '+' : ''}${(metrics?.net_subscribers || 0).toLocaleString()}`}
          subtitle={`+${(metrics?.subscribers_gained || 0).toLocaleString()} / -${(metrics?.subscribers_lost || 0).toLocaleString()}`}
          icon={<Users2 size={16} />}
          badge={{ text: 'Growth', variant: 'violet' }}
        />
        <StatCard
          title="Total Likes & Interactions"
          value={(metrics?.likes || 0).toLocaleString()}
          subtitle={`${(metrics?.comments || 0).toLocaleString()} comments, ${(metrics?.shares || 0).toLocaleString()} shares`}
          icon={<ThumbsUp size={16} />}
        />
      </div>

      {/* Performance Trend Chart */}
      <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Daily Performance Trend</h3>
            <p className="text-xs text-dark-textMuted">Views and watch time over time</p>
          </div>
          <span className="text-xs text-dark-textDim font-mono">
            {data?.start_date} to {data?.end_date}
          </span>
        </div>

        <div className="h-64 w-full">
          {data?.trend && data.trend.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="date"
                  stroke="#4b5563"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(val) => val.slice(5)}
                />
                <YAxis stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161924',
                    borderColor: '#262a40',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  labelStyle={{ color: '#9ca3af' }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Views"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#viewsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-dark-textDim">
              No trend data available for this range.
            </div>
          )}
        </div>
      </div>
        </>
      )}
    </div>
  );
};
