import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  Repeat,
  Compass,
  AlertCircle,
  ExternalLink,
  Flame,
  PieChart as PieIcon,
  BarChart2,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { ViewingAnalyticsResponse } from '../types';
import { StatCard } from '../components/common/StatCard';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';

const VIOLET_PALETTE = ['#8b5cf6', '#a78bfa', '#c4b5fd', '#6d28d9', '#4c1d95', '#7c3aed', '#5b21b6', '#3b0764'];

export const ViewingInsightsPage: React.FC = () => {
  const { isDemoMode, openImportModal } = useApp();
  const [data, setData] = useState<ViewingAnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<'all' | '365d' | '90d' | '28d' | '7d'>('all');

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        setIsLoading(true);
        let start: string | undefined = undefined;
        const now = new Date();
        if (dateFilter === '7d') {
          start = new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10);
        } else if (dateFilter === '28d') {
          start = new Date(now.getTime() - 28 * 86400000).toISOString().slice(0, 10);
        } else if (dateFilter === '90d') {
          start = new Date(now.getTime() - 90 * 86400000).toISOString().slice(0, 10);
        } else if (dateFilter === '365d') {
          start = new Date(now.getTime() - 365 * 86400000).toISOString().slice(0, 10);
        }

        const res = await api.getViewingAnalytics(start, undefined);
        if (isMounted) setData(res);
      } catch (err) {
        console.error('Failed to load viewing insights', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [dateFilter, isDemoMode]);

  if (isLoading) {
    return <LoadingSkeleton rows={4} height="h-64" />;
  }

  const summary = data?.summary;

  return (
    <div className="space-y-8">
      {/* Page Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">Personal Viewing Insights</h1>
            {data?.is_demo && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                <Sparkles size={11} /> Demo Data
              </span>
            )}
          </div>
          <p className="text-xs text-dark-textMuted">
            Aggregated patterns from your YouTube watch history
          </p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center gap-1 bg-dark-card p-1 rounded-xl border border-dark-border self-start sm:self-auto">
          {(['all', '365d', '90d', '28d', '7d'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setDateFilter(range)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                dateFilter === range
                  ? 'bg-brand-600 text-white font-semibold'
                  : 'text-dark-textMuted hover:text-white hover:bg-dark-surface'
              }`}
            >
              {range === 'all' ? 'All Time' : range.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Transparent Limitation Alert */}
      <div className="p-4 rounded-xl bg-dark-card border border-dark-border flex items-start gap-3 text-xs text-dark-textMuted">
        <AlertCircle size={16} className="text-brand-400 shrink-0 mt-0.5" />
        <div>
          <span className="text-white font-semibold block mb-0.5">Strict Data Transparency Notice</span>
          <p>{summary?.watch_duration_note}</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Events Logged"
          value={(summary?.total_events || 0).toLocaleString()}
          subtitle={summary?.first_recorded_date ? `Since ${summary.first_recorded_date}` : 'Viewing events'}
          icon={<Calendar size={16} />}
        />
        <StatCard
          title="Unique Videos"
          value={(summary?.unique_videos || 0).toLocaleString()}
          subtitle="Distinct videos opened"
          icon={<Compass size={16} />}
        />
        <StatCard
          title="Repeat Visits"
          value={(summary?.total_revisits || 0).toLocaleString()}
          subtitle="Videos watched 2+ times"
          icon={<Repeat size={16} />}
          badge={{ text: 'Loyalty', variant: 'violet' }}
        />
        <StatCard
          title="Peak Viewing Time"
          value={summary?.peak_viewing_hour !== undefined ? `${summary.peak_viewing_hour}:00` : '--'}
          subtitle={summary?.most_active_day ? `Most active on ${summary.most_active_day}s` : 'Activity hour'}
          icon={<Clock size={16} />}
        />
      </div>

      {/* Main Charts: Activity Over Time */}
      <div className="p-6 rounded-2xl bg-dark-card border border-dark-border space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Viewing Activity Over Time</h3>
            <p className="text-xs text-dark-textMuted">Daily recorded viewing events</p>
          </div>
          <span className="text-xs text-dark-textDim font-mono">
            {data?.daily_activity.length || 0} active days
          </span>
        </div>

        <div className="h-64 w-full">
          {data?.daily_activity && data.daily_activity.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.daily_activity}>
                <defs>
                  <linearGradient id="insightsGrad" x1="0" y1="0" x2="0" y2="1">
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
                  name="Events"
                  stroke="#8b5cf6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#insightsGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-dark-textDim">
              No daily activity records for this date range.
            </div>
          )}
        </div>
      </div>

      {/* Hourly and Day-of-Week Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hourly Distribution */}
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Viewing by Hour of Day
            </h3>
            <span className="text-xs text-dark-textDim">Peak: {summary?.peak_viewing_hour}:00</span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.hourly_distribution || []}>
                <XAxis dataKey="hour" stroke="#4b5563" fontSize={10} tickLine={false} />
                <YAxis stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161924',
                    borderColor: '#262a40',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  labelFormatter={(h) => `${h}:00`}
                />
                <Bar dataKey="count" name="Views" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Day-of-Week Distribution */}
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Viewing by Day of Week
            </h3>
            <span className="text-xs text-dark-textDim">Highest: {summary?.most_active_day}</span>
          </div>

          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.day_of_week_distribution || []}>
                <XAxis
                  dataKey="day_name"
                  stroke="#4b5563"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(val) => val.slice(0, 3)}
                />
                <YAxis stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161924',
                    borderColor: '#262a40',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Views" fill="#a78bfa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Topic Classification & Top Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Topic Breakdown */}
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Topic Classification
            </h3>
            <span className="text-xs text-dark-textDim">By title analysis</span>
          </div>

          <div className="h-48 w-full flex items-center justify-center">
            {data?.topic_distribution && data.topic_distribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.topic_distribution}
                    dataKey="count"
                    nameKey="topic"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {data.topic_distribution.map((_, i) => (
                      <Cell key={i} fill={VIOLET_PALETTE[i % VIOLET_PALETTE.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#161924',
                      borderColor: '#262a40',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : null}
          </div>

          {/* Legend */}
          <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
            {data?.topic_distribution.map((t, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: VIOLET_PALETTE[idx % VIOLET_PALETTE.length] }}
                  />
                  <span className="text-dark-textMuted">{t.topic}</span>
                </div>
                <span className="font-semibold text-white">{t.percentage}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Channels Table */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Top Channels Leaderboard
            </h3>
            <span className="text-xs text-dark-textDim">Ranked by view count</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-dark-border text-dark-textDim uppercase tracking-wider text-[10px]">
                  <th className="pb-2 pl-2">#</th>
                  <th className="pb-2">Channel</th>
                  <th className="pb-2 text-right">Unique Videos</th>
                  <th className="pb-2 text-right">Views</th>
                  <th className="pb-2 text-right pr-2">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/40">
                {data?.top_channels.slice(0, 8).map((ch, i) => (
                  <tr key={i} className="hover:bg-dark-surface/40 transition-colors">
                    <td className="py-2.5 pl-2 font-mono text-dark-textDim">{i + 1}</td>
                    <td className="py-2.5 font-medium text-white">
                      <div className="flex items-center gap-1.5">
                        <span>{ch.channel_name}</span>
                        {ch.channel_url && (
                          <a
                            href={ch.channel_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-dark-textDim hover:text-brand-400"
                          >
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 text-right text-dark-textMuted">{ch.unique_videos}</td>
                    <td className="py-2.5 text-right font-semibold text-white">{ch.view_count}</td>
                    <td className="py-2.5 text-right pr-2 text-brand-400 font-medium">
                      {ch.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Activity Heatmap Grid */}
      <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame size={16} className="text-amber-400" />
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Viewing Activity Heatmap
            </h3>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-dark-textDim">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded-sm bg-dark-surface border border-dark-border" />
            <span className="w-2.5 h-2.5 rounded-sm bg-brand-900" />
            <span className="w-2.5 h-2.5 rounded-sm bg-brand-700" />
            <span className="w-2.5 h-2.5 rounded-sm bg-brand-500" />
            <span className="w-2.5 h-2.5 rounded-sm bg-brand-400" />
            <span>More</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
          {data?.activity_heatmap.map((cell, idx) => {
            const colors = [
              'bg-dark-surface border-dark-border',
              'bg-brand-900 border-brand-800',
              'bg-brand-700 border-brand-600',
              'bg-brand-500 border-brand-400',
              'bg-brand-400 border-brand-300',
            ];
            return (
              <div
                key={idx}
                title={`${cell.date}: ${cell.count} views`}
                className={`w-3.5 h-3.5 rounded-sm border ${colors[cell.intensity]} cursor-pointer transition-transform hover:scale-125`}
              />
            );
          })}
        </div>
      </div>

      {/* Top Revisited Videos */}
      {data?.top_revisited_videos && data.top_revisited_videos.length > 0 && (
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Repeat size={16} className="text-brand-400" />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Most Revisited Videos
              </h3>
            </div>
            <span className="text-xs text-dark-textDim">Identified rewatches</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.top_revisited_videos.map((vid, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-dark-surface border border-dark-border flex items-start justify-between gap-3"
              >
                <div className="space-y-1 max-w-[80%]">
                  <span className="text-xs font-medium text-white line-clamp-1 block">
                    {vid.title}
                  </span>
                  <div className="text-[11px] text-dark-textDim flex items-center gap-2">
                    <span>{vid.channel_name || 'Unknown Channel'}</span>
                    <span>•</span>
                    <span>Last: {vid.last_watched.slice(0, 10)}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  <span className="text-sm font-bold text-brand-400">{vid.watch_count}x</span>
                  <span className="text-[10px] text-dark-textDim uppercase">Watched</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
