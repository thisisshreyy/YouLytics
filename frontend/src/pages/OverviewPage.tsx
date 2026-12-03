import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  Tv,
  UploadCloud,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Clock,
  Repeat,
  Compass,
  AlertCircle,
  ThumbsUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { ViewingAnalyticsResponse, CreatorDashboardResponse } from '../types';
import { StatCard } from '../components/common/StatCard';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export const OverviewPage: React.FC = () => {
  const { isDemoMode, openImportModal, authStatus } = useApp();
  const [viewingData, setViewingData] = useState<ViewingAnalyticsResponse | null>(null);
  const [creatorData, setCreatorData] = useState<CreatorDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const loadOverview = async () => {
      try {
        setIsLoading(true);
        const [vRes, cRes] = await Promise.all([
          api.getViewingAnalytics(),
          api.getCreatorDashboard('28d'),
        ]);
        if (isMounted) {
          setViewingData(vRes);
          setCreatorData(cRes);
        }
      } catch (err) {
        console.error('Failed to load overview data', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadOverview();
    return () => {
      isMounted = false;
    };
  }, [isDemoMode, authStatus?.is_connected]);

  if (isLoading) {
    return <LoadingSkeleton rows={4} height="h-44" />;
  }

  const vSummary = viewingData?.summary;
  const cMetrics = creatorData?.metrics;

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-dark-surface to-dark-card border border-dark-border flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">Welcome to Youlytics</h1>
            {isDemoMode && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                <Sparkles size={11} /> Demo Data
              </span>
            )}
          </div>
          <p className="text-xs text-dark-textMuted max-w-2xl">
            Analyze your YouTube channel performance via official YouTube Studio APIs alongside your personal viewing history imported from Google Takeout.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={openImportModal}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all shadow-sm shadow-brand-600/20"
          >
            <UploadCloud size={14} />
            <span>Import Takeout</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: YOUTUBE STUDIO / CREATOR ANALYTICS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Tv size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">YouTube Studio Analytics</h2>
                {creatorData?.is_demo && (
                  <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                    Demo Preview
                  </span>
                )}
              </div>
              <p className="text-xs text-dark-textMuted">
                {authStatus?.is_connected
                  ? `Connected: ${authStatus.connected_channel?.title || 'YouTube Channel'}`
                  : 'Channel performance via official YouTube APIs'}
              </p>
            </div>
          </div>
          <Link
            to="/creator"
            className="flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
          >
            <span>Creator Dashboard</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        {/* Creator KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Channel Views (28d)"
            value={(cMetrics?.views || 0).toLocaleString()}
            subtitle="Verified official views"
            icon={<TrendingUp size={16} />}
          />
          <StatCard
            title="Watch Time (Hours)"
            value={((cMetrics?.estimated_minutes_watched || 0) / 60).toFixed(1)}
            subtitle="Estimated watch duration"
            icon={<Clock size={16} />}
          />
          <StatCard
            title="Net Subscribers"
            value={`${(cMetrics?.net_subscribers || 0) > 0 ? '+' : ''}${(cMetrics?.net_subscribers || 0).toLocaleString()}`}
            subtitle={`${cMetrics?.subscribers_gained || 0} gained, ${cMetrics?.subscribers_lost || 0} lost`}
            icon={<Tv size={16} />}
            badge={{ text: 'Channel Growth', variant: 'emerald' }}
          />
          <StatCard
            title="Audience Engagement"
            value={(cMetrics?.likes || 0).toLocaleString()}
            subtitle={`${cMetrics?.comments || 0} comments, ${cMetrics?.shares || 0} shares`}
            icon={<ThumbsUp size={16} />}
          />
        </div>

        {/* Creator Views Trend Chart */}
        {creatorData?.trend && creatorData.trend.length > 0 && (
          <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">Studio Views Trend (Last 28d)</span>
              <span className="text-xs text-dark-textDim font-mono">
                {creatorData.start_date} to {creatorData.end_date}
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={creatorData.trend}>
                  <defs>
                    <linearGradient id="overviewStudioGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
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
                    fill="url(#overviewStudioGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* SECTION 2: PERSONAL VIEWING (GOOGLE TAKEOUT) */}
      <div className="space-y-4 pt-4 border-t border-dark-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <Eye size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Personal Viewing Analytics</h2>
                {viewingData?.is_demo && (
                  <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                    Demo Preview
                  </span>
                )}
              </div>
              <p className="text-xs text-dark-textMuted">Derived from imported Google Takeout watch history</p>
            </div>
          </div>
          <Link
            to="/viewing/insights"
            className="flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
          >
            <span>Full Insights</span>
            <ArrowRight size={13} />
          </Link>
        </div>

        <div className="p-3 rounded-xl bg-dark-card border border-dark-border flex items-start gap-2.5 text-xs text-dark-textMuted">
          <AlertCircle size={15} className="text-dark-textDim shrink-0 mt-0.5" />
          <p>
            <strong className="text-white">Data Integrity Note: </strong>
            Google Takeout exports record click/start events, not watch duration. Youlytics never fabricates duration multipliers.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Recorded Viewing Events"
            value={(vSummary?.total_events || 0).toLocaleString()}
            subtitle={`${(vSummary?.unique_channels || 0).toLocaleString()} unique channels`}
            icon={<Eye size={16} />}
          />
          <StatCard
            title="Unique Videos"
            value={(vSummary?.unique_videos || 0).toLocaleString()}
            subtitle="Distinct titles watched"
            icon={<Compass size={16} />}
          />
          <StatCard
            title="Revisited Videos"
            value={(vSummary?.total_revisits || 0).toLocaleString()}
            subtitle="Rewatched more than once"
            icon={<Repeat size={16} />}
            badge={{ text: 'Loyalty', variant: 'violet' }}
          />
          <StatCard
            title="Peak Viewing Time"
            value={vSummary?.peak_viewing_hour !== undefined ? `${String(vSummary.peak_viewing_hour).padStart(2, '0')}:00` : '--'}
            subtitle={vSummary?.most_active_day ? `Most active on ${vSummary.most_active_day}s` : 'Activity hour'}
            icon={<Clock size={16} />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">Viewing Activity Trend</span>
              <span className="text-xs text-dark-textDim">Daily events</span>
            </div>
            <div className="h-52 w-full">
              {viewingData?.daily_activity && viewingData.daily_activity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={viewingData.daily_activity.slice(-60)}>
                    <defs>
                      <linearGradient id="viewingGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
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
                      dataKey="count"
                      name="Views"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#viewingGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-dark-textDim">
                  No activity data available yet.
                </div>
              )}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">Top Watched Channels</span>
              <Link to="/viewing/insights" className="text-xs text-brand-400 hover:underline">
                View all
              </Link>
            </div>

            <div className="space-y-3">
              {viewingData?.top_channels.slice(0, 5).map((channel, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 max-w-[170px] truncate">
                    <span className="w-4 text-center text-dark-textDim font-mono">{i + 1}</span>
                    <span className="font-medium text-white truncate">{channel.channel_name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-dark-textMuted">{channel.view_count} views</span>
                    <span className="text-brand-400 font-medium text-[11px]">{channel.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
