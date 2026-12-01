import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Repeat,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  UploadCloud,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { PaginatedViewingHistory, ViewingRecord } from '../types';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';

const TOPIC_OPTIONS = [
  'All Topics',
  'Tech & Programming',
  'Gaming',
  'Music',
  'Education & Science',
  'Entertainment & Comedy',
  'News & Politics',
  'Sports & Fitness',
  'Lifestyle & Travel',
];

export const ViewingHistoryPage: React.FC = () => {
  const { openImportModal, isDemoMode } = useApp();
  const [data, setData] = useState<PaginatedViewingHistory | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters state
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('All Topics');
  const [onlyRevisits, setOnlyRevisits] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchHistory = async () => {
    try {
      setIsLoading(true);
      const res = await api.getViewingHistory({
        page,
        pageSize: 30,
        search: searchTerm.trim() || undefined,
        topic: selectedTopic !== 'All Topics' ? selectedTopic : undefined,
        onlyRevisits: onlyRevisits,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setData(res);
    } catch (err) {
      console.error('Failed to load viewing history', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [page, selectedTopic, onlyRevisits, startDate, endDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchHistory();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Viewing History Explorer</h1>
          <p className="text-xs text-dark-textMuted">
            Search, filter, and inspect all records parsed from your Google Takeout exports
          </p>
        </div>

        <button
          onClick={openImportModal}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-all self-start sm:self-auto shadow-sm shadow-brand-600/20"
        >
          <UploadCloud size={14} />
          <span>Import Takeout File</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="p-4 rounded-xl bg-dark-card border border-dark-border space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-3 text-dark-textDim" />
            <input
              type="text"
              placeholder="Search title, channel name, or keyword..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-dark-surface border border-dark-border rounded-lg text-xs text-white placeholder-dark-textDim focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Topic Filter */}
            <select
              value={selectedTopic}
              onChange={(e) => {
                setSelectedTopic(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 bg-dark-surface border border-dark-border rounded-lg text-xs text-white focus:outline-none focus:border-brand-500"
            >
              {TOPIC_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {/* Revisit Toggle */}
            <button
              type="button"
              onClick={() => {
                setOnlyRevisits(!onlyRevisits);
                setPage(1);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                onlyRevisits
                  ? 'bg-brand-500/10 border-brand-500 text-brand-400'
                  : 'bg-dark-surface border-dark-border text-dark-textMuted hover:text-white'
              }`}
            >
              <Repeat size={13} />
              <span>Revisits Only</span>
            </button>

            <button
              type="submit"
              className="px-4 py-2 bg-dark-border hover:bg-dark-borderLight text-white text-xs font-medium rounded-lg transition-colors"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Results Table */}
      {isLoading ? (
        <LoadingSkeleton rows={6} height="h-64" />
      ) : data?.items && data.items.length > 0 ? (
        <div className="rounded-2xl bg-dark-card border border-dark-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-dark-border bg-dark-surface/60 text-dark-textDim uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Video Title</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Topic</th>
                  <th className="py-3 px-4">Watched Timestamp</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dark-border/40">
                {data.items.map((item) => (
                  <tr key={item.id} className="hover:bg-dark-surface/30 transition-colors">
                    <td className="py-3 px-4 font-medium text-white max-w-sm truncate">
                      {item.title}
                    </td>
                    <td className="py-3 px-4 text-dark-textMuted whitespace-nowrap">
                      {item.channel_name || 'Unknown Channel'}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-full bg-dark-surface border border-dark-border text-[11px] text-dark-textMuted">
                        {item.topic_category || 'General'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-dark-textDim whitespace-nowrap font-mono text-[11px]">
                      {item.watched_at ? item.watched_at.replace('T', ' ').slice(0, 16) : '--'}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {item.is_revisit ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-[10px] font-semibold">
                          <Repeat size={10} /> Revisit
                        </span>
                      ) : (
                        <span className="text-dark-textDim text-[11px]">First visit</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {item.title_url ? (
                        <a
                          href={item.title_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-dark-textDim hover:text-brand-400 transition-colors"
                        >
                          <span>Open</span>
                          <ExternalLink size={11} />
                        </a>
                      ) : (
                        <span className="text-dark-textDim">--</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-dark-border bg-dark-surface/40 text-xs text-dark-textMuted">
            <span>
              Showing {((page - 1) * 30) + 1} to {Math.min(page * 30, data.total)} of {data.total.toLocaleString()} records
            </span>

            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                className="p-1.5 rounded-lg border border-dark-border text-dark-textMuted hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-white font-medium">
                Page {page} of {data.total_pages || 1}
              </span>
              <button
                disabled={page >= data.total_pages}
                onClick={() => setPage((p) => Math.min(p + 1, data.total_pages))}
                className="p-1.5 rounded-lg border border-dark-border text-dark-textMuted hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<Search size={24} />}
          title="No viewing records found"
          description="We couldn't find any records matching your search or filters. Try adjusting the query, or import your Google Takeout watch history."
          actionText="Import Watch History"
          onAction={openImportModal}
        />
      )}
    </div>
  );
};
