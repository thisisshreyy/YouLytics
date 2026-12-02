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
  History,
  Tag,
  ExternalLink,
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
  const { isDemoMode, showCreatorTools, openImportModal, authStatus } = useApp();
  const [viewingData, setViewingData] = useState<ViewingAnalyticsResponse | null>(null);
  const [creatorData, setCreatorData] = useState<CreatorDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const shouldShowCreator = showCreatorTools && (Boolean(authStatus?.is_connected) || isDemoMode);

  useEffect(() => {
    let isMounted = true;
    const loadOverview = async () => {
      try {
        setIsLoading(true);
        const vPromise = api.getViewingAnalytics();
        const cPromise = shouldShowCreator ? api.getCreatorDashboard('28d') : Promise.resolve(null);
        const [vRes, cRes] = await Promise.all([vPromise, cPromise]);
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
  }, [isDemoMode, shouldShowCreator]);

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
            <h1 className="text-xl font-bold text-white tracking-tight">Personal Viewing Overview</h1>
            {viewingData?.is_demo && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                <Sparkles size={11} /> Demo Data
              </span>
            )}
          </div>
          <p className="text-xs text-dark-textMuted max-w-2xl">
            {vSummary?.first_recorded_date && vSummary?.last_recorded_date
              ? `Analyzing ${vSummary.total_events.toLocaleString()} viewing events across ${vSummary.unique_channels.toLocaleString()} channels (${vSummary.first_recorded_date} to ${vSummary.last_recorded_date}).`
              : 'Explore your personal YouTube viewing behavior from Google Takeout watch history exports.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <Link
            to="/viewing/history"
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-dark-surface hover:bg-dark-card border border-dark-border text-xs font-medium text-dark-textMuted hover:text-white transition-colors"
          >
            <History size={14} />
            <span>Browse History</span>
          </Link>
          <button
            onClick={openImportModal}
            className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all shadow-sm shadow-brand-600/20"
          >
            <UploadCloud size={14} />
            <span>Import Takeout</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: PERSONAL VIEWING EXPERIENCE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <Eye size={16} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Personal Viewing Analytics</h2>
              <p className="text-xs text-dark-textMuted">Derived from your local Google Takeout watch history</p>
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

        {/* Watch Time Limitation Notice */}
        <div className="p-3 rounded-xl bg-dark-card border border-dark-border flex items-start gap-2.5 text-xs text-dark-textMuted">
          <AlertCircle size={15} className="text-dark-textDim shrink-0 mt-0.5" />
          <p>
            <strong className="text-white">Data Integrity Note: </strong>
            Google Takeout exports record click/start events, not watch duration. Youlytics never fabricates duration multipliers.
          </p>
        </div>

        {/* Viewing KPI Grid */}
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

        {/* Viewing Activity Chart & Top Channels Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">Recent Viewing Activity</span>
              <span className="text-xs text-dark-textDim">Last 60 active days</span>
            </div>
            <div className="h-56 w-full">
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

          {/* Top Channels List */}
          <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white uppercase tracking-wider">Top Watched Channels</span>
              <Link to="/viewing/insights" className="text-xs text-brand-400 hover:underline">
                View all
              </Link>
            </div>

            <div className="space-y-3">
              {viewingData?.top_channels.slice(0, 6).map((channel, i) => (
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

        {/* Topic Breakdown & Top Revisited Videos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Topic Breakdown */}
          <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tag size={14} className="text-brand-400" />
                <span className="text-xs font-semibold text-white uppercase tracking-wider">Top Interests by Topic</span>
              </div>
              <span className="text-xs text-dark-textDim">Title classification</span>
            </div>

            <div className="space-y-2.5">
              {viewingData?.topic_distribution.slice(0, 6).map((topic, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-white font-medium">{topic.topic}</span>
                    <span className="text-dark-textMuted font-mono">
                      {topic.count.toLocaleString()} ({topic.percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-dark-surface rounded-full overflow-hidden border border-dark-border">
                    <div
                      className="h-full bg-brand-500 rounded-full"
                      style={{ width: `${Math.min(topic.percentage, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Most Revisited Videos */}
          <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Repeat size={14} className="text-brand-400" />
                <span className="text-xs font-semibold text-white uppercase tracking-wider">Most Revisited Videos</span>
              </div>
              <Link to="/viewing/history" className="text-xs text-brand-400 hover:underline">
                Explore history
              </Link>
            </div>

            <div className="space-y-2.5">
              {viewingData?.top_revisited_videos && viewingData.top_revisited_videos.length > 0 ? (
                viewingData.top_revisited_videos.slice(0, 5).map((vid, i) => (
                  <div
                    key={i}
                    className="p-2.5 rounded-xl bg-dark-surface border border-dark-border flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium text-white truncate">{vid.title}</span>
                        {vid.title_url && (
                          <a
                            href={vid.title_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-dark-textDim hover:text-brand-400 shrink-0"
                          >
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                      <span className="text-[11px] text-dark-textDim truncate block">
                        {vid.channel_name || 'Unknown Channel'}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-brand-400 shrink-0 bg-brand-500/10 border border-brand-500/20 px-2 py-0.5 rounded-md">
                      {vid.watch_count}x
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-xs text-dark-textDim">
                  No repeat video watches detected yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: CREATOR ANALYTICS EXPERIENCE (ONLY IF ENABLED & ACTIVE) */}
      {shouldShowCreator && creatorData && (
        <div className="space-y-4 pt-4 border-t border-dark-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Tv size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider">Creator Intelligence</h2>
                <p className="text-xs text-dark-textMuted">
                  {authStatus?.is_connected
                    ? `Connected: ${authStatus.connected_channel?.title || 'YouTube Channel'}`
                    : 'Demo preview via Creator Studio'}
                </p>
              </div>
            </div>
            <Link
              to="/creator"
              className="flex items-center gap-1 text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors"
            >
              <span>Creator Studio</span>
              <ArrowRight size={13} />
            </Link>
          </div>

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
              icon={<Repeat size={16} />}
            />
          </div>
        </div>
      )}
    </div>
  );
};
