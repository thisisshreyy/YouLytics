import React, { useState, useEffect } from 'react';
import {
  Globe,
  Users2,
  Smartphone,
  Navigation,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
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
import { AudienceReport } from '../types';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';

const PIE_COLORS = ['#8b5cf6', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#6366f1'];

export const CreatorAudiencePage: React.FC = () => {
  const { isDemoMode, toggleDemoMode } = useApp();
  const [data, setData] = useState<AudienceReport | null>(null);
  const [dateRange, setDateRange] = useState<'7d' | '28d' | '90d' | '365d'>('28d');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchAudience = async () => {
      try {
        setIsLoading(true);
        const res = await api.getCreatorAudience(dateRange);
        if (isMounted) setData(res);
      } catch (err) {
        console.error('Failed to load audience reports', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchAudience();
    return () => {
      isMounted = false;
    };
  }, [dateRange, isDemoMode]);

  if (isLoading) {
    return <LoadingSkeleton rows={4} height="h-64" />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">Audience Intelligence</h1>
            {data?.is_demo && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                <Sparkles size={11} /> Demo Data
              </span>
            )}
          </div>
          <p className="text-xs text-dark-textMuted">
            Geographic origins, viewer demographics, device breakdown, and traffic acquisition
          </p>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex items-center gap-1 bg-dark-card p-1 rounded-xl border border-dark-border self-start sm:self-auto">
          {(['7d', '28d', '90d', '365d'] as const).map((range) => (
            <button
              key={range}
              onClick={() => setDateRange(range)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                dateRange === range
                  ? 'bg-brand-600 text-white font-semibold'
                  : 'text-dark-textMuted hover:text-white hover:bg-dark-surface'
              }`}
            >
              Last {range}
            </button>
          ))}
        </div>
      </div>

      {(!data?.geographic_distribution?.length && !data?.device_categories?.length && !data?.is_demo) ? (
        <EmptyState
          icon={<Users2 size={24} />}
          title="No Audience Data Available"
          description="Connect a YouTube channel in Creator Dashboard or enable Demo Mode to inspect sample audience demographics."
          actionText="Enable Demo Preview"
          onAction={toggleDemoMode}
        />
      ) : (
        <>
      {/* Row 1: Geography & Demographics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Geographic Distribution */}
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Globe size={16} className="text-brand-400" />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Top Viewing Geographies
              </h3>
            </div>
            <span className="text-xs text-dark-textDim">By Country</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.geographic_distribution?.slice(0, 6) || []} layout="vertical">
                <XAxis type="number" stroke="#4b5563" fontSize={10} tickLine={false} />
                <YAxis
                  dataKey="country_name"
                  type="category"
                  stroke="#4b5563"
                  fontSize={10}
                  tickLine={false}
                  width={90}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161924',
                    borderColor: '#262a40',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => [`${val.toLocaleString()} views`, 'Views']}
                />
                <Bar dataKey="views" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Age & Gender Demographics */}
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users2 size={16} className="text-emerald-400" />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Age & Gender Distribution
              </h3>
            </div>
            <span className="text-xs text-dark-textDim">Percentage</span>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.age_gender_distribution || []}>
                <XAxis dataKey="age_group" stroke="#4b5563" fontSize={10} tickLine={false} />
                <YAxis stroke="#4b5563" fontSize={10} tickLine={false} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#161924',
                    borderColor: '#262a40',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(val: any) => [`${val}%`, '']}
                />
                <Bar dataKey="male_percentage" name="Male" fill="#6366f1" stackId="a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="female_percentage" name="Female" fill="#ec4899" stackId="a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Device Categories & Traffic Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Device Categories */}
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone size={16} className="text-amber-400" />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Device Categories
              </h3>
            </div>
            <span className="text-xs text-dark-textDim">Views Share</span>
          </div>

          <div className="space-y-3 pt-2">
            {data?.device_categories?.map((device, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-white font-medium">{device.device_type}</span>
                  <span className="text-dark-textMuted font-mono">{device.percentage}%</span>
                </div>
                <div className="h-2 w-full bg-dark-surface rounded-full overflow-hidden border border-dark-border">
                  <div
                    className="h-full bg-brand-500 rounded-full"
                    style={{ width: `${device.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Traffic Sources */}
        <div className="p-5 rounded-2xl bg-dark-card border border-dark-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Navigation size={16} className="text-cyan-400" />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Traffic Sources
              </h3>
            </div>
            <span className="text-xs text-dark-textDim">Acquisition</span>
          </div>

          <div className="space-y-3 pt-2">
            {data?.traffic_sources?.map((source, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-white font-medium">{source.source_type}</span>
                  <span className="text-dark-textMuted font-mono">{source.percentage}%</span>
                </div>
                <div className="h-2 w-full bg-dark-surface rounded-full overflow-hidden border border-dark-border">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${source.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
