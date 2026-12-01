from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class ViewingSummaryStats(BaseModel):
    total_events: int
    unique_videos: int
    unique_channels: int
    first_recorded_date: Optional[str] = None
    last_recorded_date: Optional[str] = None
    total_revisits: int
    most_active_day: Optional[str] = None
    peak_viewing_hour: Optional[int] = None
    
    # Limitations disclosure
    watch_duration_available: bool = False
    watch_duration_note: str = "Google Takeout watch history logs video click/start events, not watch duration or completion percentage. Estimated watch time is strictly unavailable to prevent misleading numbers."

class TimeSeriesPoint(BaseModel):
    date: str  # YYYY-MM-DD or YYYY-MM
    count: int

class HourlyActivityPoint(BaseModel):
    hour: int  # 0 to 23
    label: str  # e.g. "14:00" or "2 PM"
    count: int

class DayOfWeekActivityPoint(BaseModel):
    day_index: int  # 0 (Monday) to 6 (Sunday)
    day_name: str   # "Monday", "Tuesday", etc.
    count: int

class TopChannelItem(BaseModel):
    channel_name: str
    channel_url: Optional[str] = None
    view_count: int
    unique_videos: int
    percentage: float

class TopicDistributionItem(BaseModel):
    topic: str
    count: int
    percentage: float

class RevisitVideoItem(BaseModel):
    video_id: Optional[str] = None
    title: str
    channel_name: Optional[str] = None
    title_url: Optional[str] = None
    watch_count: int
    first_watched: str
    last_watched: str

class HeatmapItem(BaseModel):
    date: str  # YYYY-MM-DD
    count: int
    intensity: int  # 0 to 4

class ViewingAnalyticsResponse(BaseModel):
    summary: ViewingSummaryStats
    daily_activity: List[TimeSeriesPoint]
    monthly_activity: List[TimeSeriesPoint]
    hourly_distribution: List[HourlyActivityPoint]
    day_of_week_distribution: List[DayOfWeekActivityPoint]
    top_channels: List[TopChannelItem]
    topic_distribution: List[TopicDistributionItem]
    top_revisited_videos: List[RevisitVideoItem]
    activity_heatmap: List[HeatmapItem]
    is_demo: bool = False
