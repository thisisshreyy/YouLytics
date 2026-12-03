import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Clock,
  ThumbsUp,
  Users2,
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

export const CreatorDashboardPage: React.FC = () => {
  const { authStatus, isDemoMode, refreshAuthStatus, showNotification } = useApp();
  const [data, setData] = useState<CreatorDashboardResponse | null>(null);
  const [dateRange, setDateRange] = useState<'7d' | '28d' | '90d' | '365d'>('28d');
  const [isLoading, setIsLoading] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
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
        setAuthError(
          res.message ||
            'Google OAuth is not configured on the backend. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env'
        );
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
      showNotification('info', 'Disconnected Google account.');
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
              Authenticate with Google to pull verified metrics via the YouTube Data API v3 and YouTube Analytics API using read-only scopes.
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
            <span className="font-semibold block">Authorization Note</span>
            <span>{authError}</span>
          </div>
        </div>
      )}

      {/* Channel Header Profile Card */}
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

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Views Chart */}
        <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Daily Views Trend</h3>
              <p className="text-xs text-dark-textMuted">Channel views over time</p>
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

        {/* Daily Watch Time & Subscriber Growth */}
        <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Watch Time &amp; Engagement</h3>
              <p className="text-xs text-dark-textMuted">Estimated minutes watched per day</p>
            </div>
            <span className="text-xs text-dark-textDim font-mono">Minutes / day</span>
          </div>

          <div className="h-64 w-full">
            {data?.trend && data.trend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.trend}>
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
                  <Bar
                    dataKey="estimated_minutes_watched"
                    name="Minutes Watched"
                    fill="#8b5cf6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-dark-textDim">
                No watch-time data available for this range.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
