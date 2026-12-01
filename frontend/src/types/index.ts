export interface ChannelInfo {
  channel_id: string;
  title: string;
  description?: string;
  custom_url?: string;
  published_at?: string;
  thumbnail_url?: string;
  subscriber_count: number;
  view_count: number;
  video_count: number;
  hidden_subscriber_count: boolean;
  connected: boolean;
}

export interface OAuthStatus {
  is_configured: boolean;
  is_connected: boolean;
  email?: string;
  connected_channel?: ChannelInfo;
  granted_scopes: string[];
  expires_at?: string;
  demo_mode: boolean;
}

export interface TimeSeriesPoint {
  date: string;
  count: number;
}

export interface HourlyActivityPoint {
  hour: number;
  label: string;
  count: number;
}

export interface DayOfWeekPoint {
  day_index: number;
  day_name: string;
  count: number;
}

export interface TopChannelItem {
  channel_name: string;
  channel_url?: string;
  view_count: number;
  unique_videos: number;
  percentage: number;
}

export interface TopicDistributionItem {
  topic: string;
  count: number;
  percentage: number;
}

export interface RevisitVideoItem {
  video_id?: string;
  title: string;
  channel_name?: string;
  title_url?: string;
  watch_count: number;
  first_watched: string;
  last_watched: string;
}

export interface HeatmapItem {
  date: string;
  count: number;
  intensity: number;
}

export interface ViewingSummaryStats {
  total_events: number;
  unique_videos: number;
  unique_channels: number;
  first_recorded_date?: string;
  last_recorded_date?: string;
  total_revisits: number;
  most_active_day?: string;
  peak_viewing_hour?: number;
  watch_duration_available: boolean;
  watch_duration_note: string;
}

export interface ViewingAnalyticsResponse {
  summary: ViewingSummaryStats;
  daily_activity: TimeSeriesPoint[];
  monthly_activity: TimeSeriesPoint[];
  hourly_distribution: HourlyActivityPoint[];
  day_of_week_distribution: DayOfWeekPoint[];
  top_channels: TopChannelItem[];
  topic_distribution: TopicDistributionItem[];
  top_revisited_videos: RevisitVideoItem[];
  activity_heatmap: HeatmapItem[];
  is_demo: boolean;
}

export interface ViewingRecord {
  id: number;
  video_id?: string;
  title: string;
  title_url?: string;
  channel_name?: string;
  channel_url?: string;
  channel_id?: string;
  watched_at: string;
  topic_category?: string;
  is_revisit: boolean;
}

export interface PaginatedViewingHistory {
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
  items: ViewingRecord[];
}

export interface ImportSummary {
  import_file_id: number;
  filename: string;
  file_format: string;
  file_size_bytes: number;
  total_parsed: number;
  imported_records: number;
  duplicate_records: number;
  malformed_records: number;
  earliest_timestamp?: string;
  latest_timestamp?: string;
  status: string;
  error_message?: string;
}

export interface CreatorSummaryMetrics {
  views: number;
  estimated_minutes_watched: number;
  average_view_duration_seconds: number;
  subscribers_gained: number;
  subscribers_lost: number;
  net_subscribers: number;
  likes: number;
  comments: number;
  shares: number;
}

export interface CreatorTrendPoint {
  date: string;
  views: number;
  estimated_minutes_watched: number;
  subscribers_net: number;
  likes: number;
}

export interface CreatorDashboardResponse {
  channel?: ChannelInfo;
  date_range: string;
  start_date: string;
  end_date: string;
  metrics: CreatorSummaryMetrics;
  trend: CreatorTrendPoint[];
  is_demo: boolean;
  available_reports: Record<string, boolean>;
}

export interface VideoPerformanceItem {
  video_id: string;
  title: string;
  published_at: string;
  thumbnail_url?: string;
  views: number;
  estimated_minutes_watched: number;
  likes: number;
  comments: number;
  average_view_duration_seconds?: number;
}

export interface AudienceGeoItem {
  country_code: string;
  country_name: string;
  views: number;
  percentage: number;
}

export interface AudienceAgeGenderItem {
  age_group: string;
  male_percentage: number;
  female_percentage: number;
  other_percentage: number;
}

export interface DeviceCategoryItem {
  device_type: string;
  views: number;
  percentage: number;
}

export interface TrafficSourceItem {
  source_type: string;
  views: number;
  percentage: number;
}

export interface AudienceReport {
  geographic_distribution: AudienceGeoItem[];
  age_gender_distribution: AudienceAgeGenderItem[];
  device_categories: DeviceCategoryItem[];
  traffic_sources: TrafficSourceItem[];
  is_demo: boolean;
}

export interface ImportedFileItem {
  id: number;
  filename: string;
  file_format: string;
  file_size_bytes: number;
  total_records: number;
  imported_records: number;
  duplicate_records: number;
  malformed_records: number;
  earliest_timestamp?: string;
  latest_timestamp?: string;
  status: string;
  created_at: string;
}

export interface SettingsInfo {
  oauth_configured: boolean;
  account_connected: boolean;
  connected_channel_title?: string;
  connected_channel_id?: string;
  imported_records_count: number;
  imported_files_count: number;
  demo_mode_active: boolean;
  privacy: {
    third_party_ai_sharing: boolean;
    external_analytics_tracking: boolean;
    data_storage_location: string;
    personal_watch_history_api_disclaimer: string;
  };
}
