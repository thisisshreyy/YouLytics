import React, { useState, useEffect } from 'react';
import {
  Video,
  ThumbsUp,
  MessageSquare,
  Clock,
  ArrowUpDown,
  Search,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { VideoPerformanceItem } from '../types';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { EmptyState } from '../components/common/EmptyState';

export const CreatorVideosPage: React.FC = () => {
  const { isDemoMode } = useApp();
  const [videos, setVideos] = useState<VideoPerformanceItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'views' | 'likes' | 'comments' | 'date'>('views');

  useEffect(() => {
    let isMounted = true;
    const fetchVideos = async () => {
      try {
        setIsLoading(true);
        const res = await api.getCreatorVideos();
        if (isMounted) setVideos(res);
      } catch (err) {
        console.error('Failed to load creator videos', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchVideos();
    return () => {
      isMounted = false;
    };
  }, [isDemoMode]);

  const filteredVideos = videos
    .filter((v) => v.title.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === 'views') return b.views - a.views;
      if (sortBy === 'likes') return b.likes - a.likes;
      if (sortBy === 'comments') return b.comments - a.comments;
      if (sortBy === 'date') return new Date(b.published_at).getTime() - new Date(a.published_at).getTime();
      return 0;
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">Channel Video Performance</h1>
            {isDemoMode && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                <Sparkles size={11} /> Demo Data
              </span>
            )}
          </div>
          <p className="text-xs text-dark-textMuted">
            Granular video metrics pulled via official YouTube Data API v3
          </p>
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-dark-textDim" />
            <input
              type="text"
              placeholder="Search video title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-dark-card border border-dark-border rounded-lg text-xs text-white placeholder-dark-textDim focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex items-center gap-1 bg-dark-card p-1 rounded-lg border border-dark-border">
            <span className="text-[10px] text-dark-textDim uppercase px-2">Sort:</span>
            {(['views', 'likes', 'comments', 'date'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSortBy(s)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${
                  sortBy === s ? 'bg-brand-600 text-white font-semibold' : 'text-dark-textMuted hover:text-white'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Videos List */}
      {isLoading ? (
        <LoadingSkeleton rows={5} height="h-64" />
      ) : filteredVideos.length > 0 ? (
        <div className="space-y-3">
          {filteredVideos.map((video) => (
            <div
              key={video.video_id}
              className="p-4 rounded-xl bg-dark-card border border-dark-border hover:border-dark-borderLight transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 max-w-xl">
                {video.thumbnail_url ? (
                  <img
                    src={video.thumbnail_url}
                    alt={video.title}
                    className="w-24 h-14 rounded-lg object-cover border border-dark-border shrink-0"
                  />
                ) : (
                  <div className="w-24 h-14 rounded-lg bg-dark-surface border border-dark-border flex items-center justify-center text-dark-textDim shrink-0">
                    <Video size={20} />
                  </div>
                )}

                <div className="space-y-1">
                  <a
                    href={`https://www.youtube.com/watch?v=${video.video_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-white hover:text-brand-400 transition-colors line-clamp-1 flex items-center gap-1"
                  >
                    <span>{video.title}</span>
                    <ExternalLink size={11} className="shrink-0 text-dark-textDim" />
                  </a>
                  <div className="flex items-center gap-3 text-[11px] text-dark-textDim">
                    <span>Published: {video.published_at}</span>
                    {video.average_view_duration_seconds && (
                      <>
                        <span>•</span>
                        <span>Avg: {Math.floor(video.average_view_duration_seconds / 60)}m {Math.floor(video.average_view_duration_seconds % 60)}s</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Stats Column */}
              <div className="flex items-center gap-6 text-xs justify-between md:justify-end border-t md:border-t-0 pt-2 md:pt-0 border-dark-border/40">
                <div className="flex flex-col md:items-end">
                  <span className="font-bold text-white text-sm">{video.views.toLocaleString()}</span>
                  <span className="text-[10px] text-dark-textDim uppercase">Views</span>
                </div>

                <div className="flex flex-col md:items-end">
                  <span className="font-semibold text-white flex items-center gap-1">
                    <ThumbsUp size={12} className="text-dark-textDim" />
                    {video.likes.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-dark-textDim uppercase">Likes</span>
                </div>

                <div className="flex flex-col md:items-end">
                  <span className="font-semibold text-white flex items-center gap-1">
                    <MessageSquare size={12} className="text-dark-textDim" />
                    {video.comments.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-dark-textDim uppercase">Comments</span>
                </div>

                {video.estimated_minutes_watched > 0 && (
                  <div className="flex flex-col md:items-end">
                    <span className="font-semibold text-emerald-400">
                      {(video.estimated_minutes_watched / 60).toFixed(1)}h
                    </span>
                    <span className="text-[10px] text-dark-textDim uppercase">Watch Time</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Video size={24} />}
          title="No videos found"
          description="We couldn't find any videos matching your query, or no uploads exist for the connected channel."
        />
      )}
    </div>
  );
};
